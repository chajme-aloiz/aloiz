import type { SupabaseClient } from "@supabase/supabase-js";

const API_URL = "https://api.dataovozidlech.cz/api/vehicletechnicaldata/v2";
const PROVIDER = "dataovozidlech.cz";
const DAY = 24 * 60 * 60 * 1000;
const RETRY = 30 * 60 * 1000;
const BATCH_SIZE = 5;

type Vehicle = {
  id: string;
  user_id: string;
  family_id: string | null;
  vin: string;
  model: string;
  stk_until: string | null;
  registry_country: string;
  registry_checked_at: string | null;
  registry_attempted_at: string | null;
};

type RegistryVehicle = Record<string, unknown>;

export class CarRegistryError extends Error {
  constructor(readonly code: string, readonly status: number) {
    super(code);
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

function cleanText(value: unknown): string {
  return typeof value === "string" ? value.trim().slice(0, 100) : "";
}

function parseDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const czech = value.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})\.?$/);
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

function addYears(value: string, years: number): string {
  const [year, month, day] = value.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year + years, month, 0)).getUTCDate();
  return new Date(Date.UTC(year + years, month - 1, Math.min(day, lastDay))).toISOString().slice(0, 10);
}

function inspectionDate(vehicle: RegistryVehicle, validUntil: string): string {
  for (const key of ["DatumPosledniTechnickeProhlidky", "DatumPosledniPravidelneTechnickeProhlidky", "DatumTechnickeProhlidky", "DatumProhlidky", "PravidelnaTechnickaProhlidkaOd"]) {
    const date = parseDate(vehicle[key]);
    if (date) return date;
  }
  // The registry's validity date follows a two-year period after a regular inspection.
  return addYears(validUntil, -2);
}

/** Nové auto ještě na žádné prohlídce nebylo: první platnost STK běží od první registrace (osobní auto 4 roky, malý přívěs 6 let). */
export function neverInspected(vehicle: RegistryVehicle, validUntil: string): boolean {
  const first = parseDate(vehicle.DatumPrvniRegistrace) || parseDate(vehicle.DatumPrvniRegistraceVCr);
  if (!first) return false;
  return [4, 6].some((years) => Math.abs(Date.parse(addYears(first, years)) - Date.parse(validUntil)) <= 31 * DAY);
}

function apiVehicle(payload: unknown): RegistryVehicle | null {
  if (!isRecord(payload) || !("Data" in payload)) return null;
  const data = payload.Data;
  const row = Array.isArray(data) ? data[0] : data;
  return isRecord(row) ? row : null;
}

function registryPcv(vehicle: RegistryVehicle): string {
  for (const key of ["PCV", "Pcv", "pcv", "PČV"]) {
    const value = String(vehicle[key] ?? "").trim();
    if (/^\d+$/.test(value)) return value;
  }
  return "";
}

export async function syncCarRegistry(db: SupabaseClient, car: Vehicle) {
  if (car.registry_country !== "CZ") return { status: "unsupported" as const };
  if (!/^[A-HJ-NPR-Z0-9]{17}$/i.test(car.vin || "")) {
    throw new CarRegistryError("invalid_vin", 400);
  }
  if (!process.env.DATAOVOZIDLECH_API_KEY) return { status: "not_configured" as const };

  const attemptedAt = new Date();
  const started = await db.from("cars").update({
    registry_attempted_at: attemptedAt.toISOString(),
    registry_status: "syncing",
  }).eq("id", car.id);
  if (started.error) throw new CarRegistryError("save_failed", 500);

  try {
    const url = new URL(API_URL);
    url.searchParams.set("vin", car.vin.toUpperCase());
    const response = await fetch(url, {
      headers: { api_key: process.env.DATAOVOZIDLECH_API_KEY, accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 401 || response.status === 403) throw new CarRegistryError("api_key_invalid", 502);
    if (response.status === 404) {
      const missing = await db.from("cars").update({
        registry_checked_at: attemptedAt.toISOString(),
        registry_status: "not_found",
      }).eq("id", car.id);
      if (missing.error) throw new CarRegistryError("save_failed", 500);
      return { status: "not_found" as const, checkedAt: attemptedAt.toISOString() };
    }
    if (response.status === 429) throw new CarRegistryError("rate_limited", 429);
    if (!response.ok) throw new CarRegistryError("provider_failed", 502);

    let payload: unknown;
    try { payload = await response.json(); }
    catch { throw new CarRegistryError("invalid_response", 502); }
    const vehicle = apiVehicle(payload);
    if (!vehicle) {
      const missing = await db.from("cars").update({
        registry_checked_at: attemptedAt.toISOString(),
        registry_status: "not_found",
      }).eq("id", car.id);
      if (missing.error) throw new CarRegistryError("save_failed", 500);
      return { status: "not_found" as const, checkedAt: attemptedAt.toISOString() };
    }

    const stkUntil = parseDate(vehicle.PravidelnaTechnickaProhlidkaDo);
    const stkDay = stkUntil ? inspectionDate(vehicle, stkUntil) : null;
    const brand = cleanText(vehicle.TovarniZnacka);
    const modelName = cleanText(vehicle.ObchodniOznaceni);
    const model = [brand, modelName].filter(Boolean).join(" ");
    const changed = !!stkUntil && stkUntil !== car.stk_until;
    let log = null;

    if (stkUntil && !neverInspected(vehicle, stkUntil)) {
      const info = { provider: PROVIDER, validUntil: stkUntil };
      const prior = await db.from("car_log").select("id,day").eq("car_id", car.id).eq("kind", "stk")
        .contains("info", info).maybeSingle();
      if (prior.error) throw new CarRegistryError("save_failed", 500);
      if (prior.data && prior.data.day !== stkDay) {
        const updated = await db.from("car_log").update({ day: stkDay }).eq("id", prior.data.id).select("*").single();
        if (updated.error) throw new CarRegistryError("save_failed", 500);
        log = updated.data;
      } else if (!prior.data) {
        const inserted = await db.from("car_log").insert({
          user_id: car.user_id,
          family_id: car.family_id,
          car_id: car.id,
          kind: "stk",
          day: stkDay,
          title: `Platnost STK do ${stkUntil} (registr)`,
          note: "Automaticky načteno z Registru silničních vozidel podle VIN.",
          info: { ...info, observedAt: attemptedAt.toISOString() },
        }).select("*").single();
        if (inserted.error) throw new CarRegistryError("save_failed", 500);
        log = inserted.data;
      }
    }

    const patch: Record<string, unknown> = {
      registry_checked_at: attemptedAt.toISOString(),
      registry_status: "synced",
    };
    if (stkUntil) patch.stk_until = stkUntil;
    // PČV = klíč k otevřeným datům prohlídek; import (scripts/car-stk-open-data.mjs) pak nemusí hodiny hledat VIN ve výpisu vozidel.
    const pcv = registryPcv(vehicle);
    if (pcv) patch.registry_pcv = pcv;
    if (model && !car.model) patch.model = model;
    const saved = await db.from("cars").update(patch).eq("id", car.id);
    if (saved.error) throw new CarRegistryError("save_failed", 500);
    return {
      status: "synced" as const,
      stkUntil,
      model: model && !car.model ? model : "",
      changed,
      checkedAt: attemptedAt.toISOString(),
      log,
    };
  } catch (error) {
    const marked = await db.from("cars").update({ registry_status: "error" }).eq("id", car.id);
    if (marked.error) console.error("car registry status update failed", marked.error.message);
    if (error instanceof CarRegistryError) throw error;
    console.error("car registry request failed", error instanceof Error ? error.message : "unknown error");
    throw new CarRegistryError("provider_failed", 502);
  }
}

export async function syncDueCarRegistry(db: SupabaseClient) {
  if (!process.env.DATAOVOZIDLECH_API_KEY) return { checked: 0, skipped: "not_configured" as const };
  const now = Date.now();
  const due: Vehicle[] = [];
  for (let from = 0; due.length < BATCH_SIZE; from += 500) {
    const { data, error } = await db.from("cars")
      .select("id,user_id,family_id,vin,model,stk_until,registry_country,registry_checked_at,registry_attempted_at")
      .eq("registry_country", "CZ")
      .neq("vin", "")
      .order("registry_attempted_at", { ascending: true, nullsFirst: true })
      .range(from, from + 499);
    if (error) throw new Error(`car registry load failed: ${error.message}`);
    const rows = (data || []) as Vehicle[];
    due.push(...rows.filter((car) => {
      if (!/^[A-HJ-NPR-Z0-9]{17}$/i.test(car.vin || "")) return false;
      const checkedAt = car.registry_checked_at ? Date.parse(car.registry_checked_at) : 0;
      const attemptedAt = car.registry_attempted_at ? Date.parse(car.registry_attempted_at) : 0;
      return now - checkedAt >= DAY && now - attemptedAt >= RETRY;
    }).slice(0, BATCH_SIZE - due.length));
    if (due.length >= BATCH_SIZE || rows.length < 500) break;
  }

  let checked = 0, failed = 0;
  for (const car of due) {
    try {
      await syncCarRegistry(db, car);
      checked++;
    } catch (error) {
      failed++;
      console.error("car registry sync failed", car.id, error instanceof Error ? error.message : "unknown error");
    }
  }
  return { checked, failed };
}
