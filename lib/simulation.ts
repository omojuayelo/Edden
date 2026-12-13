import {
  FAO_GROUNDWATER_RELIANCE,
  GRID_BASELINE_MW,
  HOUSEHOLD_LITRES_PER_PERSON_DAY,
  MODELED_HOUSEHOLD_SIZE,
  isLagos,
} from "@/data/sites";
import type {
  AutoSelectScore,
  FacilityParams,
  RegulatoryCheck,
  ScoreReason,
  SimulationResult,
  SiteRecord,
  WeatherReading,
} from "@/lib/types";

/** Screening WUE, litres per kWh of IT energy. Modeled, not a measured facility WUE. */
export const WUE_L_PER_KWH: Record<FacilityParams["cooling"], number> = {
  Evaporative: 1.8,
  Liquid: 0.45,
  "Air-Cooled": 0.22,
  "Closed-Loop": 0.08,
};

const TEMP_SENSITIVITY: Record<FacilityParams["cooling"], number> = {
  Evaporative: 0.035,
  Liquid: 0.015,
  "Air-Cooled": 0.02,
  "Closed-Loop": 0.008,
};

/** Modeled combustion / grid factors. Not a NERC or IPCC official inventory for Nigeria. */
export const CO2_KG_PER_KWH = {
  grid: 0.41,
  diesel: 0.78,
  gas: 0.42,
  solar: 0.045,
} as const;

export const NOX_G_PER_KWH = {
  grid: 0.25,
  diesel: 4.2,
  gas: 0.35,
  solar: 0.01,
} as const;

const HOURS_PER_YEAR = 8760;
const FALLBACK_TEMP_C = 28;
const FALLBACK_HUMIDITY = 75;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function adjustedWue(
  cooling: FacilityParams["cooling"],
  temperatureC: number,
  humidityPct: number,
): number {
  const base = WUE_L_PER_KWH[cooling];
  const heat = 1 + Math.max(0, temperatureC - 24) * TEMP_SENSITIVITY[cooling];
  const humidity =
    cooling === "Evaporative" ? 1 + Math.max(0, humidityPct - 70) * 0.0015 : 1;
  return base * heat * humidity;
}

function sourceGroundwaterShare(source: FacilityParams["waterSource"]): number {
  if (source === "Private Borehole") return 1;
  if (source === "Municipal") return FAO_GROUNDWATER_RELIANCE;
  return 0.15;
}

export function scoreAutoCandidates(sites: SiteRecord[]): AutoSelectScore[] {
  return sites
    .map((site) => {
      const waterPoints = round((100 - site.waterStressIndex) * 0.35, 1);
      const densityPoints = round(clamp(30 - site.populationDensityPerKm2 / 80, 0, 30), 1);
      const solarPoints = round(clamp((site.solarGhiKwhM2Year - 1600) / 20, 0, 25), 1);
      const legalPoints = isLagos(site.lat, site.lng) ? 4 : 10;
      const total = round(waterPoints + densityPoints + solarPoints + legalPoints, 1);
      return {
        siteId: site.id,
        name: site.name,
        total,
        parts: [
          {
            label: "Lower water stress",
            points: waterPoints,
            note: `Modeled water-stress index ${site.waterStressIndex}/100. Points = (100 − index) × 0.35.`,
          },
          {
            label: "Lower population density",
            points: densityPoints,
            note: `Modeled density ${site.populationDensityPerKm2} people/km². Points = clamp(30 − density/80, 0, 30).`,
          },
          {
            label: "Higher solar resource",
            points: solarPoints,
            note: `Cited Global Solar Atlas GHI ${site.solarGhiKwhM2Year.toFixed(0)} kWh/m²·year. Points = clamp((GHI − 1600) / 20, 0, 25).`,
          },
          {
            label: "Permitting simplicity",
            points: legalPoints,
            note: isLagos(site.lat, site.lng)
              ? "Lagos pins receive 4 points because LASWARCO groundwater rules add a filing step."
              : "Non-Lagos Nigerian pins receive 10 points because the Lagos borehole overlay does not apply.",
          },
        ],
      };
    })
    .sort((a, b) => b.total - a.total);
}

export function runSimulation(
  site: SiteRecord,
  params: FacilityParams,
  weather: WeatherReading | null,
): SimulationResult {
  const temperatureC = weather?.temperatureC ?? FALLBACK_TEMP_C;
  const humidityPct = weather?.humidityPct ?? FALLBACK_HUMIDITY;
  const weatherBadge = weather ? "CITED BASELINE" : "MODELED ESTIMATE";

  const totalPowerMw = params.itLoadMw * params.pue;
  const gridPowerMw = totalPowerMw * (params.gridPct / 100);
  const dieselPowerMw = totalPowerMw * (params.dieselPct / 100);
  const gasPowerMw = totalPowerMw * (params.gasPct / 100);
  const solarPowerMw = totalPowerMw * (params.solarPct / 100);
  const onsiteGenerationMw = dieselPowerMw + gasPowerMw + solarPowerMw;
  const gridShareOfBaselinePct =
    site.country === "Nigeria" && params.gridPct > 0
      ? (gridPowerMw / GRID_BASELINE_MW) * 100
      : null;

  const wue = adjustedWue(params.cooling, temperatureC, humidityPct);
  const dailyWaterL = params.itLoadMw * 1000 * 24 * wue;
  const annualWaterL = dailyWaterL * 365;
  const equivalentPeople = dailyWaterL / HOUSEHOLD_LITRES_PER_PERSON_DAY;
  const equivalentHouseholds = equivalentPeople / MODELED_HOUSEHOLD_SIZE;

  const annualKwh = (mw: number) => mw * 1000 * HOURS_PER_YEAR;
  const annualCo2Tonnes =
    (annualKwh(gridPowerMw) * CO2_KG_PER_KWH.grid +
      annualKwh(dieselPowerMw) * CO2_KG_PER_KWH.diesel +
      annualKwh(gasPowerMw) * CO2_KG_PER_KWH.gas +
      annualKwh(solarPowerMw) * CO2_KG_PER_KWH.solar) /
    1000;
  const annualNoxTonnes =
    (annualKwh(gridPowerMw) * NOX_G_PER_KWH.grid +
      annualKwh(dieselPowerMw) * NOX_G_PER_KWH.diesel +
      annualKwh(gasPowerMw) * NOX_G_PER_KWH.gas +
      annualKwh(solarPowerMw) * NOX_G_PER_KWH.solar) /
    1_000_000;

  const groundwaterShare = sourceGroundwaterShare(params.waterSource);
  const drawPressure = clamp(equivalentHouseholds / 250, 0, 35);
  const densityPressure = clamp(site.populationDensityPerKm2 / 400, 0, 18);
  const heatPressure = Math.max(0, temperatureC - 28) * 0.9;
  const coolingPressure = params.cooling === "Evaporative" ? 10 : params.cooling === "Closed-Loop" ? 0 : 4;
  const aquiferStressIndex = round(
    clamp(
      site.waterStressIndex * 0.35 +
        drawPressure * groundwaterShare +
        densityPressure +
        heatPressure +
        coolingPressure,
      0,
      100,
    ),
    1,
  );

  const gridPressure =
    gridShareOfBaselinePct === null ? params.gridPct * 0.15 : Math.min(30, gridShareOfBaselinePct * 12);
  const civicBacklashRisk = round(
    clamp(
      aquiferStressIndex * 0.42 +
        gridPressure +
        params.dieselPct * 0.28 +
        clamp(site.populationDensityPerKm2 / 250, 0, 18) +
        (site.kind === "benchmark" ? 10 : 0) +
        (isLagos(site.lat, site.lng) && params.waterSource === "Private Borehole" ? 8 : 0),
      0,
      100,
    ),
    1,
  );

  const reasons: ScoreReason[] = [];
  let score = 100;

  const apply = (reason: ScoreReason) => {
    score += reason.delta;
    reasons.push(reason);
  };

  if (gridShareOfBaselinePct !== null) {
    if (gridShareOfBaselinePct >= 2) {
      apply({
        id: "grid-high",
        label: "Grid draw is large relative to the screening baseline",
        delta: -18,
        detail: `${gridPowerMw.toFixed(1)} MW is ${gridShareOfBaselinePct.toFixed(2)}% of the 4,274 MW P.1.0 grid baseline.`,
        badge: "MODELED ESTIMATE",
      });
    } else if (gridShareOfBaselinePct >= 1) {
      apply({
        id: "grid-mid",
        label: "Grid draw exceeds 1% of the screening baseline",
        delta: -10,
        detail: `${gridPowerMw.toFixed(1)} MW is ${gridShareOfBaselinePct.toFixed(2)}% of 4,274 MW.`,
        badge: "MODELED ESTIMATE",
      });
    } else if (gridShareOfBaselinePct >= 0.35) {
      apply({
        id: "grid-low",
        label: "Grid draw is material but below 1% of the screening baseline",
        delta: -4,
        detail: `${gridPowerMw.toFixed(1)} MW is ${gridShareOfBaselinePct.toFixed(2)}% of 4,274 MW.`,
        badge: "MODELED ESTIMATE",
      });
    } else {
      apply({
        id: "grid-ok",
        label: "Grid draw stays a small share of the screening baseline",
        delta: 0,
        detail: `${gridPowerMw.toFixed(1)} MW is ${gridShareOfBaselinePct.toFixed(2)}% of 4,274 MW.`,
        badge: "MODELED ESTIMATE",
      });
    }
  } else if (site.country !== "Nigeria") {
    apply({
      id: "grid-na",
      label: "Nigeria grid-share test is not applied outside Nigeria",
      delta: 0,
      detail: "The 4,274 MW baseline is a Nigeria screening constant.",
      badge: "MODELED ESTIMATE",
    });
  }

  if (params.dieselPct >= 40) {
    apply({
      id: "diesel-high",
      label: "Diesel share is 40% or more",
      delta: -16,
      detail: "High diesel share raises local NOx and backup-combustion exposure.",
      badge: "MODELED ESTIMATE",
    });
  } else if (params.dieselPct >= 20) {
    apply({
      id: "diesel-mid",
      label: "Diesel share is 20% or more",
      delta: -8,
      detail: "Diesel remains a material share of the facility power mix.",
      badge: "MODELED ESTIMATE",
    });
  } else if (params.dieselPct >= 10) {
    apply({
      id: "diesel-low",
      label: "Diesel share is 10% or more",
      delta: -3,
      detail: "A limited diesel share is still counted in the score.",
      badge: "MODELED ESTIMATE",
    });
  }

  if (params.pue >= 1.7) {
    apply({
      id: "pue-high",
      label: "PUE is 1.70 or higher",
      delta: -10,
      detail: `Total facility power is IT load × PUE = ${totalPowerMw.toFixed(1)} MW.`,
      badge: "MODELED ESTIMATE",
    });
  } else if (params.pue >= 1.5) {
    apply({
      id: "pue-mid",
      label: "PUE is 1.50 or higher",
      delta: -6,
      detail: `Total facility power is ${totalPowerMw.toFixed(1)} MW.`,
      badge: "MODELED ESTIMATE",
    });
  } else if (params.pue >= 1.35) {
    apply({
      id: "pue-low",
      label: "PUE is 1.35 or higher",
      delta: -2,
      detail: `Total facility power is ${totalPowerMw.toFixed(1)} MW.`,
      badge: "MODELED ESTIMATE",
    });
  } else if (params.pue <= 1.25) {
    apply({
      id: "pue-good",
      label: "PUE is 1.25 or lower",
      delta: 2,
      detail: "A tight PUE reduces both power and cooling load in this screen.",
      badge: "MODELED ESTIMATE",
    });
  }

  if (aquiferStressIndex >= 75) {
    apply({
      id: "aquifer-high",
      label: "Aquifer stress index is high",
      delta: -18,
      detail: `Modeled index ${aquiferStressIndex.toFixed(1)}/100, combining site water stress, draw, density, heat, and cooling.`,
      badge: "MODELED ESTIMATE",
    });
  } else if (aquiferStressIndex >= 55) {
    apply({
      id: "aquifer-mid",
      label: "Aquifer stress index is elevated",
      delta: -10,
      detail: `Modeled index ${aquiferStressIndex.toFixed(1)}/100.`,
      badge: "MODELED ESTIMATE",
    });
  } else if (aquiferStressIndex >= 40) {
    apply({
      id: "aquifer-low",
      label: "Aquifer stress index is moderate",
      delta: -4,
      detail: `Modeled index ${aquiferStressIndex.toFixed(1)}/100.`,
      badge: "MODELED ESTIMATE",
    });
  } else {
    apply({
      id: "aquifer-ok",
      label: "Aquifer stress index is comparatively low",
      delta: 0,
      detail: `Modeled index ${aquiferStressIndex.toFixed(1)}/100.`,
      badge: "MODELED ESTIMATE",
    });
  }

  if (civicBacklashRisk >= 70) {
    apply({
      id: "civic-high",
      label: "Civic backlash risk is high",
      delta: -12,
      detail:
        "Benchmarked against the SAHRC 2026 inquiry pattern: dense urban siting, groundwater dependence, and undisclosed water or power figures raise rights-risk in this screen.",
      badge: "MODELED ESTIMATE",
    });
  } else if (civicBacklashRisk >= 50) {
    apply({
      id: "civic-mid",
      label: "Civic backlash risk is elevated",
      delta: -6,
      detail: `Modeled civic risk ${civicBacklashRisk.toFixed(1)}/100.`,
      badge: "MODELED ESTIMATE",
    });
  }

  if (params.cooling === "Evaporative") {
    apply({
      id: "cool-evap",
      label: "Evaporative cooling raises consumptive water use",
      delta: -6,
      detail: `Screening WUE starts at ${WUE_L_PER_KWH.Evaporative} L/kWh of IT energy before the live-temperature adjustment.`,
      badge: "MODELED ESTIMATE",
    });
  } else if (params.cooling === "Closed-Loop") {
    apply({
      id: "cool-closed",
      label: "Closed-loop cooling limits consumptive water use",
      delta: 3,
      detail: `Screening WUE starts at ${WUE_L_PER_KWH["Closed-Loop"]} L/kWh of IT energy.`,
      badge: "MODELED ESTIMATE",
    });
  }

  if (params.waterSource === "Private Borehole" && site.waterStressIndex >= 60) {
    apply({
      id: "borehole-stress",
      label: "Private borehole on a water-stressed site",
      delta: -6,
      detail: "Groundwater abstraction is scored more heavily where the modeled site water-stress index is 60 or higher.",
      badge: "MODELED ESTIMATE",
    });
  }
  if (params.waterSource === "Reclaimed") {
    apply({
      id: "reclaimed",
      label: "Reclaimed water reduces freshwater competition",
      delta: 3,
      detail: "Reclaimed supply is treated as a lower-disruption source in this screen.",
      badge: "MODELED ESTIMATE",
    });
  }

  if (params.gridPct >= 50 && site.country === "Nigeria") {
    apply({
      id: "nais-grid",
      label: "Grid share is 50% or more",
      delta: -5,
      detail:
        "NITDA’s 2025 National AI Strategy says AI clusters should keep national-grid dependence below 50% of the power needed. This screen uses that sentence as a Green AI analogue, not as a statute.",
      badge: "MODELED ESTIMATE",
    });
  }

  const checks = regulatoryChecks(site, params, onsiteGenerationMw);
  for (const check of checks) {
    if (check.status === "flag") {
      apply({
        id: `check-${check.id}`,
        label: check.title,
        delta: -4,
        detail: check.detail,
        badge: check.badge,
      });
    } else if (check.status === "attention") {
      apply({
        id: `check-${check.id}`,
        label: check.title,
        delta: -2,
        detail: check.detail,
        badge: check.badge,
      });
    }
  }

  if (!weather) {
    apply({
      id: "weather-fallback",
      label: "Live weather was unavailable",
      delta: 0,
      detail: `Water and heat terms used fallback ambient conditions of ${FALLBACK_TEMP_C}°C and ${FALLBACK_HUMIDITY}% humidity.`,
      badge: "MODELED ESTIMATE",
    });
  } else {
    reasons.push({
      id: "weather-live",
      label: "Live Open-Meteo ambient conditions applied",
      delta: 0,
      detail: `${temperatureC.toFixed(1)}°C and ${humidityPct.toFixed(0)}% humidity at ${weather.observedAt} (${weather.timezone}).`,
      badge: weatherBadge,
    });
  }

  const rightToBuildScore = clamp(Math.round(score), 0, 100);
  const severity: SimulationResult["severity"] =
    rightToBuildScore >= 70 && aquiferStressIndex < 55
      ? "low"
      : rightToBuildScore >= 55
        ? "moderate"
        : "high";

  return {
    totalPowerMw: round(totalPowerMw, 2),
    gridPowerMw: round(gridPowerMw, 2),
    dieselPowerMw: round(dieselPowerMw, 2),
    gasPowerMw: round(gasPowerMw, 2),
    solarPowerMw: round(solarPowerMw, 2),
    onsiteGenerationMw: round(onsiteGenerationMw, 2),
    gridShareOfBaselinePct:
      gridShareOfBaselinePct === null ? null : round(gridShareOfBaselinePct, 3),
    wueLPerKwh: round(wue, 3),
    dailyWaterL: round(dailyWaterL, 0),
    annualWaterL: round(annualWaterL, 0),
    equivalentPeople: round(equivalentPeople, 0),
    equivalentHouseholds: round(equivalentHouseholds, 0),
    annualCo2Tonnes: round(annualCo2Tonnes, 0),
    annualNoxTonnes: round(annualNoxTonnes, 2),
    aquiferStressIndex,
    civicBacklashRisk,
    rightToBuildScore,
    reasons,
    checks,
    severity,
    cleared: rightToBuildScore >= 70,
  };
}

function regulatoryChecks(
  site: SiteRecord,
  params: FacilityParams,
  onsiteGenerationMw: number,
): RegulatoryCheck[] {
  const lagos = site.country === "Nigeria" && isLagos(site.lat, site.lng);
  const checks: RegulatoryCheck[] = [];

  if (site.country !== "Nigeria") {
    const outsideNote =
      site.kind === "benchmark"
        ? "Cape Town benchmark pin"
        : site.country === "South Africa"
          ? "South African pin"
          : "pin outside Nigeria and South Africa";
    checks.push({
      id: "laswarco",
      title: "LASWARCO / EMPL 2017",
      status: "pass",
      detail: `Lagos water-sector rules are not applied to this ${outsideNote}.`,
      badge: "CITED BASELINE",
    });
    checks.push({
      id: "eia",
      title: "Nigeria EIA Act (Decree 86)",
      status: "pass",
      detail:
        site.kind === "benchmark"
          ? "The Nigerian EIA Act is not applied outside Nigeria. The Cape Town pin is a SAHRC precedent screen only."
          : site.country === "South Africa"
            ? "The Nigerian EIA Act is not applied to this South African pin. The Cape Town SAHRC screen applies only to the benchmark site."
            : "The Nigerian EIA Act is not applied to a pin outside Nigeria.",
      badge: "CITED BASELINE",
    });
    checks.push({
      id: "electricity",
      title: "Electricity Act 2023 s. 63",
      status: "pass",
      detail:
        site.kind === "benchmark"
          ? "Nigerian generation licensing is not applied to the Cape Town benchmark."
          : site.country === "South Africa"
            ? "Nigerian generation licensing is not applied to this South African pin."
            : "Nigerian generation licensing is not applied to a pin outside Nigeria.",
      badge: "CITED BASELINE",
    });
    checks.push({
      id: "green-ai",
      title: "Green AI screening analogue",
      status: params.gridPct >= 50 || params.dieselPct >= 30 ? "attention" : "pass",
      detail:
        "No enacted Nigerian instrument titled “Green AI Policy Framework” was verified. This check uses NITDA National AI Strategy 2025 language on clean energy and grid dependence as a screening analogue.",
      badge: "MODELED ESTIMATE",
    });
    return checks;
  }

  if (lagos && params.waterSource !== "Reclaimed") {
    checks.push({
      id: "laswarco",
      title: "LASWARCO / EMPL 2017 pre-filing",
      status: params.waterSource === "Private Borehole" ? "flag" : "attention",
      detail:
        "EMPL 2017 s. 313(1) empowers LASWARCO to regulate abstraction and groundwater-affecting water activity. s. 312(1)(xviii) covers sinking and operation of boreholes. Non-domestic abstraction is a pre-filing item, not an automatic refusal.",
      badge: "CITED BASELINE",
    });
  } else if (lagos) {
    checks.push({
      id: "laswarco",
      title: "LASWARCO / EMPL 2017 pre-filing",
      status: "attention",
      detail:
        "Reclaimed supply lowers freshwater abstraction, but Lagos water-sector activity can still require LASWARCO attention under EMPL 2017.",
      badge: "CITED BASELINE",
    });
  } else {
    checks.push({
      id: "laswarco",
      title: "LASWARCO / EMPL 2017",
      status: "pass",
      detail: "This pin is outside the Lagos screening box, so LASWARCO’s Lagos mandate is not applied.",
      badge: "MODELED ESTIMATE",
    });
  }

  checks.push({
    id: "eia",
    title: "Nigeria EIA Act (Decree 86)",
    status: params.itLoadMw >= 5 ? "attention" : "pass",
    detail:
      params.itLoadMw >= 5
        ? "EIA Act s. 2 requires prior consideration of environmental effects, and an assessment where a project is likely to significantly affect the environment. P.1.0 treats IT load of 5 MW or more as a screening trigger for EIA notification. That 5 MW trigger is a modeled threshold, not a published data-centre schedule in the Act."
        : "IT load is below the P.1.0 5 MW screening trigger. The Act still requires prior consideration of environmental effects.",
    badge: params.itLoadMw >= 5 ? "MODELED ESTIMATE" : "CITED BASELINE",
  });

  checks.push({
    id: "electricity",
    title: "Electricity Act 2023 s. 63",
    status: onsiteGenerationMw > 1 ? "attention" : "pass",
    detail:
      onsiteGenerationMw > 1
        ? `On-site generation is ${onsiteGenerationMw.toFixed(1)} MW. s. 63(2) allows generation up to 1 MW at a site without a licence. Captive generation is excluded from the generation-licence ban, and NERC still administers a captive-power permit path for larger self-supply plants.`
        : "On-site generation is at or below the 1 MW licence-free band in s. 63(2).",
    badge: "CITED BASELINE",
  });

  const greenFail = params.pue > 1.5 || params.dieselPct > 20 || params.solarPct < 20 || params.gridPct >= 50;
  checks.push({
    id: "green-ai",
    title: "Green AI screening analogue",
    status: greenFail ? "attention" : "pass",
    detail: greenFail
      ? "Screen fails one or more P.1.0 green checks: PUE ≤ 1.50, diesel ≤ 20%, solar+battery ≥ 20%, and grid share below 50%. These numeric gates are modeled. They are not quoted from an enacted Green AI Policy Framework."
      : "Screen meets the P.1.0 green checks for PUE, diesel, solar share, and grid dependence. The checks are modeled analogues of NITDA 2025 clean-energy language.",
    badge: "MODELED ESTIMATE",
  });

  return checks;
}

export function formatLitres(value: number): string {
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)} billion L`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)} million L`;
  return `${Math.round(value).toLocaleString("en-NG")} L`;
}
