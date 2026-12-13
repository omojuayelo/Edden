import type { CoolingType, FacilityParams, WaterSource } from "@/lib/types";

const COOLING: CoolingType[] = ["Evaporative", "Liquid", "Closed-Loop", "Air-Cooled"];
const WATER: WaterSource[] = ["Private Borehole", "Municipal", "Reclaimed"];

export const SAMPLE_SPEC: FacilityParams = {
  itLoadMw: 24,
  pue: 1.28,
  gridPct: 15,
  dieselPct: 5,
  gasPct: 25,
  solarPct: 55,
  cooling: "Closed-Loop",
  waterSource: "Reclaimed",
};

export function mixSum(params: Pick<FacilityParams, "gridPct" | "dieselPct" | "gasPct" | "solarPct">): number {
  return params.gridPct + params.dieselPct + params.gasPct + params.solarPct;
}

export function validateParams(params: FacilityParams): string | null {
  if (!(params.itLoadMw > 0) || params.itLoadMw > 500) {
    return "IT Load must be between 0 and 500 MW.";
  }
  if (params.pue < 1.1 || params.pue > 2) {
    return "PUE must be between 1.1 and 2.0.";
  }
  const shares = [params.gridPct, params.dieselPct, params.gasPct, params.solarPct];
  if (shares.some((value) => value < 0 || value > 100)) {
    return "Each power-mix share must be between 0 and 100.";
  }
  if (Math.abs(mixSum(params) - 100) > 0.05) {
    return `Power mix must sum to 100%. Current sum is ${mixSum(params).toFixed(1)}%.`;
  }
  if (!COOLING.includes(params.cooling)) {
    return "Cooling type is not recognised.";
  }
  if (!WATER.includes(params.waterSource)) {
    return "Water source is not recognised.";
  }
  return null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function asCooling(value: unknown): CoolingType | null {
  if (typeof value !== "string") return null;
  const normalised = value.trim().toLowerCase().replace(/[_\s]+/g, "-");
  const match = COOLING.find((item) => item.toLowerCase() === normalised);
  return match ?? null;
}

function asWater(value: unknown): WaterSource | null {
  if (typeof value !== "string") return null;
  const normalised = value.trim().toLowerCase();
  return WATER.find((item) => item.toLowerCase() === normalised) ?? null;
}

export function paramsFromUnknown(input: unknown): FacilityParams {
  if (!input || typeof input !== "object") {
    throw new Error("Spec must be a JSON object or a CSV row.");
  }
  const row = input as Record<string, unknown>;
  const itLoadMw = asNumber(row.itLoadMw ?? row.it_load_mw ?? row.itLoad);
  const pue = asNumber(row.pue);
  const gridPct = asNumber(row.gridPct ?? row.grid_pct ?? row.grid);
  const dieselPct = asNumber(row.dieselPct ?? row.diesel_pct ?? row.diesel);
  const gasPct = asNumber(row.gasPct ?? row.gas_pct ?? row.gas ?? row.naturalGasPct);
  const solarPct = asNumber(row.solarPct ?? row.solar_pct ?? row.solar ?? row.solarBatteryPct);
  const cooling = asCooling(row.cooling ?? row.coolingType);
  const waterSource = asWater(row.waterSource ?? row.water_source ?? row.water);

  if (
    itLoadMw === null ||
    pue === null ||
    gridPct === null ||
    dieselPct === null ||
    gasPct === null ||
    solarPct === null ||
    !cooling ||
    !waterSource
  ) {
    throw new Error(
      "Spec is missing required fields: itLoadMw, pue, gridPct, dieselPct, gasPct, solarPct, cooling, waterSource.",
    );
  }

  const params: FacilityParams = {
    itLoadMw,
    pue,
    gridPct,
    dieselPct,
    gasPct,
    solarPct,
    cooling,
    waterSource,
  };
  const error = validateParams(params);
  if (error) throw new Error(error);
  return params;
}

export function parseSpecText(text: string, filename: string): FacilityParams {
  const trimmed = text.trim();
  if (!trimmed) throw new Error("The uploaded file is empty.");
  if (filename.toLowerCase().endsWith(".csv") || (!trimmed.startsWith("{") && trimmed.includes(","))) {
    return parseCsv(trimmed);
  }
  return paramsFromUnknown(JSON.parse(trimmed) as unknown);
}

function parseCsv(text: string): FacilityParams {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    throw new Error("CSV must include a header row and one data row.");
  }
  const headers = splitCsvLine(lines[0]).map((header) => header.trim());
  const values = splitCsvLine(lines[1]);
  const row: Record<string, string> = {};
  headers.forEach((header, index) => {
    row[header] = values[index] ?? "";
  });
  return paramsFromUnknown(row);
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      cells.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current);
  return cells;
}

export function sampleSpecJson(): string {
  return `${JSON.stringify(SAMPLE_SPEC, null, 2)}\n`;
}

export function sampleSpecCsv(): string {
  return [
    "itLoadMw,pue,gridPct,dieselPct,gasPct,solarPct,cooling,waterSource",
    `${SAMPLE_SPEC.itLoadMw},${SAMPLE_SPEC.pue},${SAMPLE_SPEC.gridPct},${SAMPLE_SPEC.dieselPct},${SAMPLE_SPEC.gasPct},${SAMPLE_SPEC.solarPct},${SAMPLE_SPEC.cooling},${SAMPLE_SPEC.waterSource}`,
    "",
  ].join("\n");
}

export function downloadText(filename: string, text: string, mime: string): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
