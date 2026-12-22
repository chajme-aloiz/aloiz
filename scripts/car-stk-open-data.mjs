import { createClient } from "@supabase/supabase-js";
import { request } from "node:https";
import { createInterface } from "node:readline";
import { createGunzip } from "node:zlib";
import { pathToFileURL } from "node:url";

const HOST = "download.dataovozidlech.cz";
const SOURCES = {
  vehicles: {
    route: "/vypiszregistru/vypisvozidel",
    requiredHeaders: [["PCV", "PČV"], ["VIN"]],
  },
  inspections: {
    route: "/vypiszregistru/technickeprohlidky",
    // Ministerstvo v této sadě stav tachometru nezveřejňuje (sloupce: PČV, Typ, Stav, Kód STK,
    // Název STK, Platnost od, Platnost do, Číslo protokolu, Aktuální; ověřeno na výpisu 2. 12. 2026).
    // Kilometry jsou veřejně jen na kontrolatachometru.cz, ta nemá rozhraní pro aplikace.
    requiredHeaders: [
      ["PCV", "PČV"],
      ["PLATNOSTOD"],
    ],
  },
};
const PAGE_SIZE = 1000;
const OPEN_DATA_PROVIDER = "mdcr_open_data";
const API_PROVIDER = "dataovozidlech.cz";
const VIN_PATTERN = /^[A-HJ-NPR-Z0-9]{17}$/i;
const API_URL = "https://api.dataovozidlech.cz/api/vehicletechnicaldata/v2";
// Evidenční kontrola (přepis, dovoz) není technická prohlídka a platnost STK neurčuje.
const SKIPPED_TYPES = new Set(["E"]);
const STATE_NAMES = { A: "způsobilé", B: "částečně způsobilé", C: "nezpůsobilé" };

export function canonicalizeHeader(value) {
  return String(value || "")
    .replace(/^\uFEFF/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "");
}

export function parseCsvLine(line) {
  const values = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"') {
      if (quoted && line[index + 1] === '"') {
        value += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === "," && !quoted) {
      values.push(value);
      value = "";
    } else {
      value += character;
    }
  }
  values.push(value);
  return values;
}

export function makeHeaderMap(headers) {
  return new Map(headers.map((header, index) => [canonicalizeHeader(header), index]));
}

function firstValue(values, headerMap, names) {
  for (const name of names) {
    const index = headerMap.get(canonicalizeHeader(name));
    if (index === undefined) continue;
    const value = String(values[index] ?? "").trim();
    if (value) return value;
  }
  return "";
}

export function normalizeDate(value) {
  const text = String(value || "").trim();
  if (!text) return null;
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const czech = text.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})\.?$/);
  const parts = iso
    ? [Number(iso[1]), Number(iso[2]), Number(iso[3])]
    : czech
      ? [Number(czech[3]), Number(czech[2]), Number(czech[1])]
      : null;
  if (!parts) return null;
  const [year, month, day] = parts;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.toISOString().slice(0, 10);
}

export function parseOdometer(value) {
  const text = String(value ?? "").trim().replace(/\s+/g, "");
  if (!text) return null;
  const digits = /^\d{1,3}(?:[.,]\d{3})+$/.test(text) ? text.replace(/[.,]/g, "") : text;
  if (!/^\d+$/.test(digits)) return null;
  const odometer = Number(digits);
  return Number.isSafeInteger(odometer) ? odometer : null;
}

export function normalizeInspectionRecord(values, headerMap) {
  const pcv = firstValue(values, headerMap, ["PCV", "PČV", "PČV vozidla"]);
  const validFrom = normalizeDate(firstValue(values, headerMap, [
    "DATUMKONTROLY",
    "DATUMPROHLIDKY",
    "PLATNOSTOD",
  ]));
  const validUntil = normalizeDate(firstValue(values, headerMap, ["PLATNOSTDO"]));
  const odometer = parseOdometer(firstValue(values, headerMap, [
    "STAVTACHOMETRU",
    "STAVTACHOMETRUKM",
    "STAVKM",
    "STAVKILOMETRU",
    "TACHOMETR",
    "KM",
  ]));
  if (!pcv || !validFrom) return null;
  const typeText = firstValue(values, headerMap, ["TYP", "TYPPROHLIDKY"]);
  const type = typeText.match(/^\s*([A-Z])\b/i)?.[1]?.toUpperCase() || "";
  if (SKIPPED_TYPES.has(type)) return null;
  const protocolNumber = firstValue(values, headerMap, ["CISLOPROTOKOLU", "PROTOKOL"]);
  const state = firstValue(values, headerMap, ["STAV"]).toUpperCase();
  const station = firstValue(values, headerMap, ["NAZEVSTK"]);
  const current = /^(true|1|ano)$/i.test(firstValue(values, headerMap, ["AKTUALNI"]));
  return {
    pcv,
    validFrom,
    validUntil,
    odometer,
    protocolNumber,
    type,
    typeName: typeText.replace(/^\s*[A-Z]\s*-\s*/i, "").trim(),
    state: STATE_NAMES[state] ? state : "",
    station,
    current,
  };
}

export function inspectionTitle(record) {
  if (record.type === "P" && record.validUntil) return `Platnost STK do ${record.validUntil} (registr)`;
  const name = record.typeName ? `STK – ${record.typeName.toLowerCase()}` : "STK";
  return `${name} (registr)`;
}

export function inspectionNote(record) {
  return [
    record.state ? `Výsledek: ${STATE_NAMES[record.state]}.` : "",
    record.station ? `Stanice: ${record.station}.` : "",
    "Automaticky načteno z otevřených dat Ministerstva dopravy.",
  ].filter(Boolean).join(" ");
}

export function apiPcv(payload) {
  if (!payload || typeof payload !== "object") return "";
  const data = payload.Data;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") return "";
  for (const key of ["PCV", "Pcv", "pcv", "PČV"]) {
    const value = String(row[key] ?? "").trim();
    if (/^\d+$/.test(value)) return value;
  }
  return "";
}

export function inspectionKey(record) {
  return [
    record.pcv,
    record.protocolNumber,
    record.validFrom,
    record.validUntil,
  ].join("|");
}

function parseDispositionFilename(header) {
  const value = String(header || "");
  const encoded = value.match(/filename\*=UTF-8''([^;]+)/i);
  if (encoded) return decodeURIComponent(encoded[1].replace(/"/g, ""));
  return value.match(/filename="?([^";]+)"?/i)?.[1]?.replace(/"/g, "") || null;
}

function datasetDate(filename) {
  const match = String(filename || "").match(/(\d{4})(\d{2})(\d{2})/);
  return match ? `${match[1]}-${match[2]}-${match[3]}` : null;
}

function requestRemote(method, path, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = request({
      hostname: HOST,
      method,
      path,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; Aloiz open data importer)", ...headers },
    }, resolve);
    req.setTimeout(300_000, () => req.destroy(new Error(`Open-data request timed out: ${method} ${path}`)));
    req.on("error", reject);
    req.end();
  });
}

async function drain(response) {
  for await (const _chunk of response) {}
}

async function getRenToken() {
  const response = await requestRemote("GET", "/", { Accept: "text/html" });
  const token = response.headers._ren;
  await drain(response);
  if (response.statusCode < 200 || response.statusCode >= 300 || !token) {
    throw new Error("Could not obtain open-data download token.");
  }
  return Array.isArray(token) ? token[0] : token;
}

async function getDatasetMetadata(source, token) {
  const response = await requestRemote("HEAD", source.route, { Accept: "text/csv", _ren: token });
  const filename = parseDispositionFilename(response.headers["content-disposition"]);
  await drain(response);
  if (response.statusCode < 200 || response.statusCode >= 300 || !filename) {
    throw new Error(`Could not resolve open-data dataset metadata for ${source.route}.`);
  }
  return { filename, datasetDate: datasetDate(filename) };
}

async function openCsv(source, metadata, token) {
  const response = await requestRemote("GET", source.route, {
    Accept: "text/csv",
    "Accept-Encoding": "identity",
    _ren: token,
  });
  if (response.statusCode < 200 || response.statusCode >= 300) {
    await drain(response);
    throw new Error(`Open-data download failed with HTTP ${response.statusCode} for ${source.route}.`);
  }
  if (!metadata.filename.toLowerCase().endsWith(".gz")) return response;
  const gunzip = createGunzip();
  response.on("error", (error) => gunzip.destroy(error));
  gunzip.on("close", () => {
    if (!response.destroyed) response.destroy();
  });
  return response.pipe(gunzip);
}

export async function scanCsvStream(input, source, onRecord, linePrefilter = null) {
  try {
    return await scanLines(input, source, onRecord, linePrefilter);
  } finally {
    // Po chybě (např. změněné sloupce) jinak stahování běží dál a proces visí do vypršení limitu.
    if (!input.destroyed) input.destroy();
  }
}

async function scanLines(input, source, onRecord, linePrefilter) {
  input.setEncoding("utf8");
  const lines = createInterface({ input, crlfDelay: Infinity });
  let headerMap = null;
  let count = 0;
  for await (const line of lines) {
    if (!headerMap) {
      headerMap = makeHeaderMap(parseCsvLine(line));
      const missing = source.requiredHeaders
        .filter((aliases) => !aliases.some((alias) => headerMap.has(canonicalizeHeader(alias))))
        .map((aliases) => aliases[0]);
      if (missing.length) {
        throw new Error(`Open-data CSV is missing required columns (${missing.join(", ")}): ${source.route}.`);
      }
      continue;
    }
    if (!line) continue;
    count += 1;
    if (linePrefilter && !linePrefilter(line)) continue;
    const shouldContinue = await onRecord(parseCsvLine(line), headerMap);
    if (count % 5_000_000 === 0) {
      console.log(`[car-stk-open-data] ${source.route} rows=${count}`);
    }
    if (shouldContinue === false) {
      lines.close();
      input.destroy();
      break;
    }
  }
  if (!headerMap) throw new Error(`Open-data CSV was empty: ${source.route}.`);
  if (!count) throw new Error(`Open-data CSV contained no records: ${source.route}.`);
  return count;
}

async function scanCsv(source, metadata, token, onRecord, linePrefilter) {
  return scanCsvStream(await openCsv(source, metadata, token), source, onRecord, linePrefilter);
}

// PČV je v souboru prohlídek první sloupec; řádky cizích aut se tak přeskočí bez rozkládání.
export function firstColumnIn(set) {
  return (line) => {
    const comma = line.indexOf(",");
    const first = (comma < 0 ? line : line.slice(0, comma)).replace(/^\uFEFF/, "").replace(/"/g, "");
    return set.has(first);
  };
}

async function loadCars(db) {
  const cars = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await db.from("cars")
      .select("id,user_id,family_id,vin,stk_until,registry_pcv")
      .eq("registry_country", "CZ")
      .neq("vin", "")
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(`Could not load cars for STK import: ${error.message}`);
    const rows = data || [];
    cars.push(...rows.filter((car) => VIN_PATTERN.test(car.vin || "")));
    if (rows.length < PAGE_SIZE) break;
  }
  return cars;
}

async function loadImportState(db) {
  const { data, error } = await db.from("car_registry_open_data_state").select("source,filename,dataset_date,imported_at");
  if (error) throw new Error(`Could not load open-data import state: ${error.message}`);
  return new Map((data || []).map((row) => [row.source, row]));
}

async function saveImportState(db, source, metadata) {
  const { error } = await db.from("car_registry_open_data_state").upsert({
    source,
    filename: metadata.filename,
    dataset_date: metadata.datasetDate,
    imported_at: new Date().toISOString(),
  });
  if (error) throw new Error(`Could not save ${source} import state: ${error.message}`);
}

// Rychlá cesta: PČV z API Datové kostky (pár vteřin na auto místo ~3,5 h procházení výpisu vozidel).
async function mapPcvFromApi(db, cars, apiKey) {
  let mapped = 0;
  let failed = 0;
  for (const car of cars) {
    if (car.registry_pcv) continue;
    try {
      const url = new URL(API_URL);
      url.searchParams.set("vin", car.vin.toUpperCase());
      const response = await fetch(url, {
        headers: { api_key: apiKey, accept: "application/json" },
        signal: AbortSignal.timeout(15_000),
      });
      if (response.status === 401 || response.status === 403) {
        console.log("[car-stk-open-data] API key rejected; falling back to vehicle file");
        return { mapped, changed: mapped > 0 };
      }
      if (!response.ok) { failed += 1; continue; }
      const pcv = apiPcv(await response.json());
      if (!pcv) { failed += 1; continue; }
      const { error } = await db.from("cars").update({ registry_pcv: pcv }).eq("id", car.id);
      if (error) throw new Error(`Could not save vehicle registry mapping: ${error.message}`);
      car.registry_pcv = pcv;
      mapped += 1;
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("Could not save")) throw error;
      failed += 1;
    }
  }
  console.log(`[car-stk-open-data] API mapping mapped=${mapped} failed=${failed}`);
  return { mapped, changed: mapped > 0 };
}

async function importVehicleMappings(db, cars, metadata, token) {
  const carsByVin = new Map();
  for (const car of cars) {
    if (!car.registry_pcv) {
      const vin = car.vin.toUpperCase();
      if (!carsByVin.has(vin)) carsByVin.set(vin, []);
      carsByVin.get(vin).push(car);
    }
  }
  if (!carsByVin.size) return { scanned: false, changed: false };

  const pendingVins = new Set(carsByVin.keys());
  let mapped = 0;
  let changed = false;
  const rows = await scanCsv(SOURCES.vehicles, metadata, token, async (values, headers) => {
    const vin = firstValue(values, headers, ["VIN"]).toUpperCase();
    if (!pendingVins.has(vin)) return;
    const pcv = firstValue(values, headers, ["PCV", "PČV"]);
    if (!pcv) return;
    const matches = carsByVin.get(vin) || [];
    const changedCars = matches.filter((car) => car.registry_pcv !== pcv);
    const results = await Promise.all(changedCars.map((car) =>
      db.from("cars").update({ registry_pcv: pcv }).eq("id", car.id)));
    const failed = results.find((result) => result.error);
    if (failed?.error) throw new Error(`Could not save vehicle registry mapping: ${failed.error.message}`);
    for (const car of matches) car.registry_pcv = pcv;
    pendingVins.delete(vin);
    mapped += matches.length;
    changed ||= changedCars.length > 0;
    return pendingVins.size > 0;
  });
  console.log(`[car-stk-open-data] vehicle mapping scan rows=${rows} mapped=${mapped} unmatched=${pendingVins.size}`);
  return { scanned: true, changed };
}

function chunks(items, size) {
  const result = [];
  for (let index = 0; index < items.length; index += size) result.push(items.slice(index, index + size));
  return result;
}

async function loadExistingStkLogs(db, carIds) {
  const logs = [];
  for (const ids of chunks(carIds, 100)) {
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await db.from("car_log")
        .select("id,car_id,day,km,title,info")
        .in("car_id", ids)
        .eq("kind", "stk")
        .range(from, from + PAGE_SIZE - 1);
      if (error) throw new Error(`Could not load existing STK logs: ${error.message}`);
      const rows = data || [];
      logs.push(...rows);
      if (rows.length < PAGE_SIZE) break;
    }
  }
  return logs;
}

function infoObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

async function saveInspections(db, cars, records, metadata) {
  const carByPcv = new Map();
  for (const car of cars) {
    if (!car.registry_pcv) continue;
    if (!carByPcv.has(car.registry_pcv)) carByPcv.set(car.registry_pcv, []);
    carByPcv.get(car.registry_pcv).push(car);
  }

  const existing = await loadExistingStkLogs(db, cars.map((car) => car.id));
  const byExternalKey = new Map();
  const legacyByValidity = new Map();
  // Protokol STK vyfocený uživatelem (AI ho zapíše i s km) = tatáž prohlídka, nezakládat druhý záznam.
  const manualByDay = new Map();
  for (const log of existing) {
    const info = infoObject(log.info);
    if (!info.openDataKey && !info.provider && log.day) {
      const key = `${log.car_id}|${log.day}`;
      if (!manualByDay.has(key)) manualByDay.set(key, log);
    }
    if (info.openDataKey) byExternalKey.set(`${log.car_id}|${info.openDataKey}`, log);
    if (info.provider === API_PROVIDER && info.validUntil) {
      const key = `${log.car_id}|${info.validUntil}`;
      if (!legacyByValidity.has(key)) legacyByValidity.set(key, log);
    }
  }

  const updates = [];
  const inserts = [];
  const stkUpdates = new Map();
  const usedLegacy = new Set();
  for (const record of records.values()) {
    for (const car of carByPcv.get(record.pcv) || []) {
      const key = inspectionKey(record);
      const externalKey = `${car.id}|${key}`;
      let prior = byExternalKey.get(externalKey);
      if (!prior && record.validUntil) {
        const legacyKey = `${car.id}|${record.validUntil}`;
        const legacy = legacyByValidity.get(legacyKey);
        if (legacy && !usedLegacy.has(legacy.id)) {
          prior = legacy;
          usedLegacy.add(legacy.id);
        }
      }
      if (!prior) {
        const manual = manualByDay.get(`${car.id}|${record.validFrom}`);
        if (manual && !usedLegacy.has(manual.id)) {
          prior = manual;
          usedLegacy.add(manual.id);
        }
      }
      const priorInfo = infoObject(prior?.info);
      const info = {
        ...priorInfo,
        ...(priorInfo.provider ? {} : { provider: OPEN_DATA_PROVIDER }),
        openDataProvider: OPEN_DATA_PROVIDER,
        openDataKey: key,
        pcv: record.pcv,
        validUntil: record.validUntil,
        protocolNumber: record.protocolNumber || null,
        inspectionType: record.type || null,
        inspectionState: record.state || null,
        station: record.station || null,
        inspectionDataset: metadata.filename,
      };
      if (prior) {
        // Kilometry v otevřených datech nejsou: ručně nebo z fotky zapsané km nepřepisovat.
        const patch = { day: record.validFrom, info };
        if (record.odometer !== null) patch.km = record.odometer;
        if (prior.day !== patch.day || (patch.km !== undefined && prior.km !== patch.km) ||
            priorInfo.openDataKey !== key || priorInfo.inspectionDataset !== metadata.filename) {
          updates.push({ id: prior.id, patch });
        }
        byExternalKey.set(externalKey, { ...prior, ...patch });
      } else {
        inserts.push({
          user_id: car.user_id,
          family_id: car.family_id,
          car_id: car.id,
          kind: "stk",
          day: record.validFrom,
          km: record.odometer,
          title: inspectionTitle(record),
          note: inspectionNote(record),
          info,
        });
      }
      // Záloha, když API Datové kostky neodpovídá: platnost z aktuální pravidelné prohlídky.
      if (record.current && record.type === "P" && record.validUntil &&
          (!car.stk_until || record.validUntil > car.stk_until)) {
        car.stk_until = record.validUntil;
        stkUpdates.set(car.id, record.validUntil);
      }
    }
  }

  for (const batch of chunks(updates, 100)) {
    const results = await Promise.all(batch.map(({ id, patch }) =>
      db.from("car_log").update(patch).eq("id", id)));
    const failed = results.find((result) => result.error);
    if (failed?.error) throw new Error(`Could not update STK log: ${failed.error.message}`);
  }
  for (const batch of chunks(inserts, 100)) {
    const { error } = await db.from("car_log").insert(batch);
    if (error) throw new Error(`Could not save STK records: ${error.message}`);
  }
  for (const [id, stkUntil] of stkUpdates) {
    const { error } = await db.from("cars").update({ stk_until: stkUntil }).eq("id", id);
    if (error) throw new Error(`Could not update STK validity: ${error.message}`);
  }
  console.log(`[car-stk-open-data] stk validity updated=${stkUpdates.size}`);
  console.log(`[car-stk-open-data] inspections saved=${inserts.length + updates.length} inserted=${inserts.length} updated=${updates.length}`);
}

// Auta, kterým PČV doplnila aplikace (API) až po posledním importu, zatím nemají historii prohlídek.
// Ty se dohledají v posledním výpisu při nejbližším týdenním běhu, ať se nečeká na nový měsíc.
const NEW_CAR_SCAN_GAP = 6 * 24 * 60 * 60 * 1000;
async function carsWaitingForHistory(db, cars) {
  const mapped = cars.filter((car) => car.registry_pcv);
  if (!mapped.length) return 0;
  const logs = await loadExistingStkLogs(db, mapped.map((car) => car.id));
  const done = new Set(logs.filter((log) => infoObject(log.info).openDataKey).map((log) => log.car_id));
  return mapped.filter((car) => !done.has(car.id)).length;
}

async function importInspections(db, cars, metadata, token) {
  const carByPcv = new Set();
  for (const car of cars) {
    if (car.registry_pcv) carByPcv.add(car.registry_pcv);
  }
  if (!carByPcv.size) {
    console.log("[car-stk-open-data] no PČV mappings; skipping inspections file");
    return 0;
  }
  const records = new Map();
  let scanned = 0;
  let matched = 0;
  const flush = async () => {
    if (!records.size) return;
    await saveInspections(db, cars, records, metadata);
    matched += records.size;
    records.clear();
  };
  const rowCount = await scanCsv(SOURCES.inspections, metadata, token, (values, headers) => {
    const record = normalizeInspectionRecord(values, headers);
    if (record && carByPcv.has(record.pcv)) records.set(inspectionKey(record), record);
    scanned += 1;
    if (scanned % 5_000 === 0) return flush();
  }, firstColumnIn(carByPcv));
  await flush();
  console.log(`[car-stk-open-data] inspection scan rows=${rowCount} matching=${matched}`);
  return rowCount;
}

async function main() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in GitHub Actions secrets.");
  }
  const db = createClient(url, serviceKey, { auth: { persistSession: false } });
  const cars = await loadCars(db);
  if (!cars.length) {
    console.log("[car-stk-open-data] no Czech cars with valid VINs; nothing to import");
    return;
  }

  const token = await getRenToken();
  const [vehicleMetadata, inspectionMetadata, state] = await Promise.all([
    getDatasetMetadata(SOURCES.vehicles, token),
    getDatasetMetadata(SOURCES.inspections, token),
    loadImportState(db),
  ]);
  const force = process.env.OPEN_DATA_IMPORT_FORCE === "true";
  const inspectionVersionChanged = state.get("inspections")?.filename !== inspectionMetadata.filename;
  let mapping = { scanned: false, changed: false };
  const apiKey = process.env.DATAOVOZIDLECH_API_KEY;
  if (apiKey && cars.some((car) => !car.registry_pcv)) {
    mapping.changed = (await mapPcvFromApi(db, cars, apiKey)).changed;
  }
  // Procházení celého výpisu vozidel (~18 mil. řádků, přes 3 hodiny) jen bez klíče k API.
  // Když API VIN nezná, nezná ho ani výpis (oboje je z téhož registru).
  if (!apiKey && cars.some((car) => !car.registry_pcv)) {
    const scanned = await importVehicleMappings(db, cars, vehicleMetadata, token);
    mapping = { scanned: scanned.scanned, changed: mapping.changed || scanned.changed };
  }
  if (mapping.scanned) await saveImportState(db, "vehicles", vehicleMetadata);

  const waiting = await carsWaitingForHistory(db, cars);
  const lastImport = Date.parse(state.get("inspections")?.imported_at || "") || 0;
  const newCarsDue = waiting > 0 && Date.now() - lastImport >= NEW_CAR_SCAN_GAP;
  if (waiting) console.log(`[car-stk-open-data] cars without inspection history=${waiting} due=${newCarsDue}`);

  if (force || inspectionVersionChanged || mapping.changed || newCarsDue) {
    await importInspections(db, cars, inspectionMetadata, token);
    await saveImportState(db, "inspections", inspectionMetadata);
  } else {
    console.log("[car-stk-open-data] inspection dataset unchanged; skipping full scan");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error("[car-stk-open-data] failed", error instanceof Error ? error.message : error);
    // Otevřené stahování by jinak drželo proces naživu až do limitu workflow (stalo se 19. 12.).
    process.exit(1);
  }).then(() => process.exit(process.exitCode || 0));
}
