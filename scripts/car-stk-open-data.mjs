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
    requiredHeaders: [
      ["PCV", "PČV"],
      ["PLATNOSTOD"],
      ["STAVTACHOMETRU", "STAVTACHOMETRUKM", "STAVKM", "STAVKILOMETRU", "TACHOMETR", "KM"],
    ],
  },
};
const PAGE_SIZE = 1000;
const OPEN_DATA_PROVIDER = "mdcr_open_data";
const API_PROVIDER = "dataovozidlech.cz";
const VIN_PATTERN = /^[A-HJ-NPR-Z0-9]{17}$/i;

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
  if (!pcv || !validFrom || odometer === null) return null;
  const protocolNumber = firstValue(values, headerMap, ["CISLOPROTOKOLU", "PROTOKOL"]);
  return { pcv, validFrom, validUntil, odometer, protocolNumber };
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

export async function scanCsvStream(input, source, onRecord) {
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
    const shouldContinue = await onRecord(parseCsvLine(line), headerMap);
    count += 1;
    if (count > 0 && count % 5_000_000 === 0) {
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

async function scanCsv(source, metadata, token, onRecord) {
  return scanCsvStream(await openCsv(source, metadata, token), source, onRecord);
}

async function loadCars(db) {
  const cars = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await db.from("cars")
      .select("id,user_id,family_id,vin,registry_pcv")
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
  const { data, error } = await db.from("car_registry_open_data_state").select("source,filename,dataset_date");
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

async function importVehicleMappings(db, cars, metadata, token, scanAll) {
  const carsByVin = new Map();
  for (const car of cars) {
    if (scanAll || !car.registry_pcv) {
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
  for (const log of existing) {
    const info = infoObject(log.info);
    if (info.openDataKey) byExternalKey.set(`${log.car_id}|${info.openDataKey}`, log);
    if (info.provider === API_PROVIDER && info.validUntil) {
      const key = `${log.car_id}|${info.validUntil}`;
      if (!legacyByValidity.has(key)) legacyByValidity.set(key, log);
    }
  }

  const updates = [];
  const inserts = [];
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
      const priorInfo = infoObject(prior?.info);
      const info = {
        ...priorInfo,
        ...(priorInfo.provider ? {} : { provider: OPEN_DATA_PROVIDER }),
        openDataProvider: OPEN_DATA_PROVIDER,
        openDataKey: key,
        pcv: record.pcv,
        validUntil: record.validUntil,
        protocolNumber: record.protocolNumber || null,
        inspectionDataset: metadata.filename,
      };
      if (prior) {
        const patch = { day: record.validFrom, km: record.odometer, info };
        if (prior.day !== patch.day || prior.km !== patch.km || priorInfo.openDataKey !== key ||
            priorInfo.inspectionDataset !== metadata.filename) {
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
          title: record.validUntil
            ? `Platnost STK do ${record.validUntil} (registr)`
            : "STK (registr)",
          note: "Automaticky načteno z otevřených dat Ministerstva dopravy.",
          info,
        });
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
  console.log(`[car-stk-open-data] inspections saved=${inserts.length + updates.length} inserted=${inserts.length} updated=${updates.length}`);
}

async function importInspections(db, cars, metadata, token) {
  const carByPcv = new Map();
  for (const car of cars) {
    if (car.registry_pcv) carByPcv.set(car.registry_pcv, true);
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
    if (scanned % 500_000 === 0) return flush();
  });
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
  const vehicleVersionChanged = state.get("vehicles")?.filename !== vehicleMetadata.filename;
  const inspectionVersionChanged = state.get("inspections")?.filename !== inspectionMetadata.filename;
  const mappingNeeded = force || vehicleVersionChanged || cars.some((car) => !car.registry_pcv);
  const mapping = mappingNeeded
    ? await importVehicleMappings(db, cars, vehicleMetadata, token, force || vehicleVersionChanged)
    : { scanned: false, changed: false };
  if (mapping.scanned) await saveImportState(db, "vehicles", vehicleMetadata);

  if (force || inspectionVersionChanged || mapping.changed) {
    await importInspections(db, cars, inspectionMetadata, token);
    await saveImportState(db, "inspections", inspectionMetadata);
  } else {
    console.log("[car-stk-open-data] inspection dataset unchanged; skipping full scan");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error("[car-stk-open-data] failed", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
