export type EvidenceBadge = "CITED BASELINE" | "MODELED ESTIMATE";

export type CoolingType = "Evaporative" | "Liquid" | "Closed-Loop" | "Air-Cooled";
export type WaterSource = "Private Borehole" | "Municipal" | "Reclaimed";

export type SiteKind = "preset" | "candidate" | "custom" | "benchmark";

export interface FacilityParams {
  itLoadMw: number;
  pue: number;
  gridPct: number;
  dieselPct: number;
  gasPct: number;
  solarPct: number;
  cooling: CoolingType;
  waterSource: WaterSource;
}

export interface SiteRecord {
  id: string;
  name: string;
  shortName: string;
  kind: SiteKind;
  country: "Nigeria" | "South Africa" | "Other";
  stateOrProvince: string;
  lat: number;
  lng: number;
  designItMw: number | null;
  designNote: string;
  coordinateNote: string;
  populationDensityPerKm2: number;
  waterStressIndex: number;
  solarGhiKwhM2Year: number;
  solarPvoutKwhKwpYear: number;
  solarSource: string;
  laws: string[];
  defaultParams: FacilityParams;
}

export interface WeatherReading {
  temperatureC: number;
  humidityPct: number;
  observedAt: string;
  timezone: string;
  sourceUrl: string;
}

export interface ScoreReason {
  id: string;
  label: string;
  delta: number;
  detail: string;
  badge: EvidenceBadge;
}

export interface RegulatoryCheck {
  id: string;
  title: string;
  status: "pass" | "attention" | "flag";
  detail: string;
  badge: EvidenceBadge;
}

export interface AutoSelectScore {
  siteId: string;
  name: string;
  total: number;
  parts: { label: string; points: number; note: string }[];
}

export interface SimulationResult {
  totalPowerMw: number;
  gridPowerMw: number;
  dieselPowerMw: number;
  gasPowerMw: number;
  solarPowerMw: number;
  onsiteGenerationMw: number;
  gridShareOfBaselinePct: number | null;
  wueLPerKwh: number;
  dailyWaterL: number;
  annualWaterL: number;
  equivalentPeople: number;
  equivalentHouseholds: number;
  annualCo2Tonnes: number;
  annualNoxTonnes: number;
  aquiferStressIndex: number;
  civicBacklashRisk: number;
  rightToBuildScore: number;
  reasons: ScoreReason[];
  checks: RegulatoryCheck[];
  severity: "low" | "moderate" | "high";
  cleared: boolean;
}

export interface BriefPayload {
  generatedAt: string;
  site: SiteRecord;
  params: FacilityParams;
  weather: WeatherReading | null;
  result: SimulationResult;
}
