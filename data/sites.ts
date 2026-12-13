import type { FacilityParams, SiteRecord } from "@/lib/types";

export const GRID_BASELINE_MW = 4274;
export const HOUSEHOLD_LITRES_PER_PERSON_DAY = 100;
export const MODELED_HOUSEHOLD_SIZE = 5;
export const FAO_GROUNDWATER_RELIANCE = 0.59;

const lagosLaws = [
  "Lagos State Environmental Management and Protection Law 2017, including LASWARCO powers in ss. 312–313.",
  "Environmental Impact Assessment Act, Cap. E12 LFN 2004 (originally Decree No. 86 of 1992).",
  "Electricity Act 2023 s. 63.",
  "NITDA National Artificial Intelligence Strategy (19 September 2025) clean-energy cluster language, used here as the Green AI screening analogue.",
];

const nigeriaLaws = [
  "Environmental Impact Assessment Act, Cap. E12 LFN 2004 (originally Decree No. 86 of 1992).",
  "Electricity Act 2023 s. 63. State electricity laws may also apply where a state regulator is in place.",
  "NITDA National Artificial Intelligence Strategy (19 September 2025) clean-energy cluster language, used here as the Green AI screening analogue.",
];

const hybridDefault = (itLoadMw: number): FacilityParams => ({
  itLoadMw,
  pue: 1.45,
  gridPct: 20,
  dieselPct: 15,
  gasPct: 40,
  solarPct: 25,
  cooling: "Liquid",
  waterSource: "Municipal",
});

const stressedDefault = (itLoadMw: number): FacilityParams => ({
  itLoadMw,
  pue: 1.62,
  gridPct: 35,
  dieselPct: 40,
  gasPct: 15,
  solarPct: 10,
  cooling: "Evaporative",
  waterSource: "Private Borehole",
});

export const PRESET_SITES: SiteRecord[] = [
  {
    id: "infragora-lfz",
    name: "INFRAGORA Lagos Free Zone",
    shortName: "LFZ AFRIDATA",
    kind: "preset",
    country: "Nigeria",
    stateOrProvince: "Lagos",
    lat: 6.433,
    lng: 3.963,
    designItMw: 100,
    designNote:
      "BusinessDay, 29 November 2026: INFRAGORA named Lagos Free Zone as the first AFRIDATA Nigeria site, with up to 100 MW across Lagos Free Zone and Asaba. The 100 MW figure is the combined campus plan reported for both sites, used here as the Lagos screening load.",
    coordinateNote:
      "Screening pin supplied for P.1.0. A public gazetteer places Lagos Free Zone near 6.4336, 3.9958. This pin is not a surveyed parcel.",
    populationDensityPerKm2: 420,
    waterStressIndex: 62,
    solarGhiKwhM2Year: 1748.48,
    solarPvoutKwhKwpYear: 1402.86,
    solarSource:
      "Global Solar Atlas long-term annual GHI at 6.433, 3.963: 1,748.48 kWh/m²·year (Solargis / World Bank / ESMAP, data version 2.2.68, updated 1 April 2026).",
    laws: lagosLaws,
    defaultParams: stressedDefault(100),
  },
  {
    id: "infragora-asaba",
    name: "INFRAGORA Asaba, Delta State",
    shortName: "Asaba AFRIDATA",
    kind: "preset",
    country: "Nigeria",
    stateOrProvince: "Delta",
    lat: 6.205,
    lng: 6.728,
    designItMw: 50,
    designNote:
      "BusinessDay, 29 November 2026: the second AFRIDATA campus is planned for Asaba, Delta State, as a regional disaster-recovery centre. 50 MW is the P.1.0 screening split of the reported up-to-100 MW two-campus plan; the article does not publish a separate Asaba MW figure.",
    coordinateNote:
      "Screening pin supplied for P.1.0 at Asaba. Not a surveyed parcel.",
    populationDensityPerKm2: 780,
    waterStressIndex: 38,
    solarGhiKwhM2Year: 1747.33,
    solarPvoutKwhKwpYear: 1388.14,
    solarSource:
      "Global Solar Atlas long-term annual GHI at 6.205, 6.728: 1,747.33 kWh/m²·year (Solargis / World Bank / ESMAP, data version 2.2.68, updated 1 April 2026).",
    laws: nigeriaLaws,
    defaultParams: hybridDefault(50),
  },
  {
    id: "nxtra-eko",
    name: "Airtel Nxtra Eko Atlantic",
    shortName: "Nxtra Eko Atlantic",
    kind: "preset",
    country: "Nigeria",
    stateOrProvince: "Lagos",
    lat: 6.412,
    lng: 3.413,
    designItMw: 38,
    designNote:
      "Airtel Africa states that a 38 MW hyperscale Nxtra facility is under construction in Eko Atlantic City, Lagos. BusinessDay, 2 February 2026, reports the same 38 MW planned load.",
    coordinateNote:
      "Screening pin supplied for P.1.0. A public gazetteer places Eko Atlantic near 6.4167, 3.4217. This pin is not a surveyed parcel.",
    populationDensityPerKm2: 6200,
    waterStressIndex: 71,
    solarGhiKwhM2Year: 1782.67,
    solarPvoutKwhKwpYear: 1425.02,
    solarSource:
      "Global Solar Atlas long-term annual GHI at 6.412, 3.413: 1,782.67 kWh/m²·year (Solargis / World Bank / ESMAP, data version 2.2.68, updated 1 April 2026).",
    laws: lagosLaws,
    defaultParams: stressedDefault(38),
  },
  {
    id: "mtn-ikeja",
    name: "MTN Ikeja, Lagos",
    shortName: "MTN Ikeja",
    kind: "preset",
    country: "Nigeria",
    stateOrProvince: "Lagos",
    lat: 6.601,
    lng: 3.351,
    designItMw: 9,
    designNote:
      "MTN Nigeria, 4 July 2025: the Sifiso Dabengwa data centre in Ikeja is a 9 MW facility, with Phase 1 at 4.5 MW unveiled on 1 July 2025.",
    coordinateNote:
      "Screening pin supplied for P.1.0 in Ikeja. Not a surveyed parcel of the MTN campus.",
    populationDensityPerKm2: 12500,
    waterStressIndex: 74,
    solarGhiKwhM2Year: 1613.41,
    solarPvoutKwhKwpYear: 1288.17,
    solarSource:
      "Global Solar Atlas long-term annual GHI at 6.601, 3.351: 1,613.41 kWh/m²·year (Solargis / World Bank / ESMAP, data version 2.2.68, updated 1 April 2026).",
    laws: lagosLaws,
    defaultParams: {
      itLoadMw: 9,
      pue: 1.4,
      gridPct: 45,
      dieselPct: 35,
      gasPct: 15,
      solarPct: 5,
      cooling: "Air-Cooled",
      waterSource: "Municipal",
    },
  },
  {
    id: "kasi-lekki",
    name: "Kasi Cloud Lekki",
    shortName: "Kasi Lekki",
    kind: "preset",
    country: "Nigeria",
    stateOrProvince: "Lagos",
    lat: 6.469,
    lng: 3.585,
    designItMw: 100,
    designNote:
      "NSIA, 19 May 2026: Kasi Cloud commissioned the Lekki campus in Maiyegun, designed to scale to about 100 MW. NSIA describes hybrid gas, solar, and battery, and a PUE target of ≤1.6.",
    coordinateNote:
      "Screening pin supplied for P.1.0. Baxtel lists the Kasi Lekki LOS campus near 6.4278, 3.5099. This pin is not a surveyed parcel.",
    populationDensityPerKm2: 3100,
    waterStressIndex: 66,
    solarGhiKwhM2Year: 1749.48,
    solarPvoutKwhKwpYear: 1399.48,
    solarSource:
      "Global Solar Atlas long-term annual GHI at 6.469, 3.585: 1,749.48 kWh/m²·year (Solargis / World Bank / ESMAP, data version 2.2.68, updated 1 April 2026).",
    laws: lagosLaws,
    defaultParams: {
      itLoadMw: 100,
      pue: 1.55,
      gridPct: 25,
      dieselPct: 5,
      gasPct: 40,
      solarPct: 30,
      cooling: "Liquid",
      waterSource: "Municipal",
    },
  },
  {
    id: "cape-town-equinix",
    name: "Cape Town Equinix Benchmark",
    shortName: "Cape Town SAHRC",
    kind: "benchmark",
    country: "South Africa",
    stateOrProvince: "Western Cape",
    lat: -33.924,
    lng: 18.424,
    designItMw: null,
    designNote:
      "SAHRC opened a 2026 investigation into data-centre expansion. Civil-society submissions describe an April 2026 objection to Equinix’s proposed King Air Industria facilities in Cape Town, approved by the Municipal Planning Tribunal on 14 July 2026 without published water or electricity figures. P.1.0 uses this as a rights-precedent benchmark, not as a Nigerian site.",
    coordinateNote:
      "City-centre benchmark pin supplied for P.1.0 (−33.924, 18.424). It is not a surveyed King Air Industria parcel.",
    populationDensityPerKm2: 4800,
    waterStressIndex: 82,
    solarGhiKwhM2Year: 1925.91,
    solarPvoutKwhKwpYear: 1740.96,
    solarSource:
      "Global Solar Atlas long-term annual GHI at −33.924, 18.424: 1,925.91 kWh/m²·year (Solargis / World Bank / ESMAP, data version 2.2.68, updated 1 April 2026).",
    laws: [
      "South African Human Rights Commission 2026 data-centre investigation (precedent only; Nigerian statutes do not apply).",
      "Screening still reports Nigerian EIA / Electricity Act checks as not applicable outside Nigeria.",
    ],
    defaultParams: stressedDefault(40),
  },
];

export const AUTO_CANDIDATES: SiteRecord[] = [
  {
    id: "kano-solar",
    name: "Kano Solar Industrial Zone",
    shortName: "Kano Solar",
    kind: "candidate",
    country: "Nigeria",
    stateOrProvince: "Kano",
    lat: 12.002,
    lng: 8.592,
    designItMw: 40,
    designNote:
      "P.1.0 screening candidate, not an announced data-centre award. Chosen for higher solar resource and lower coastal urban density than the Lagos presets.",
    coordinateNote:
      "Illustrative industrial-zone pin for screening. Not a surveyed parcel.",
    populationDensityPerKm2: 540,
    waterStressIndex: 68,
    solarGhiKwhM2Year: 2144.48,
    solarPvoutKwhKwpYear: 1713.51,
    solarSource:
      "Global Solar Atlas long-term annual GHI at 12.002, 8.592: 2,144.48 kWh/m²·year (Solargis / World Bank / ESMAP, data version 2.2.68, updated 1 April 2026).",
    laws: nigeriaLaws,
    defaultParams: {
      itLoadMw: 40,
      pue: 1.35,
      gridPct: 10,
      dieselPct: 5,
      gasPct: 25,
      solarPct: 60,
      cooling: "Closed-Loop",
      waterSource: "Reclaimed",
    },
  },
  {
    id: "ogun-corridor",
    name: "Ogun Industrial Corridor",
    shortName: "Ogun Corridor",
    kind: "candidate",
    country: "Nigeria",
    stateOrProvince: "Ogun",
    lat: 6.85,
    lng: 3.35,
    designItMw: 40,
    designNote:
      "P.1.0 screening candidate along the Ogun industrial belt, outside the densest Lagos cores. Not an announced award.",
    coordinateNote:
      "Illustrative corridor pin for screening. Not a surveyed parcel.",
    populationDensityPerKm2: 890,
    waterStressIndex: 48,
    solarGhiKwhM2Year: 1660.24,
    solarPvoutKwhKwpYear: 1324.01,
    solarSource:
      "Global Solar Atlas long-term annual GHI at 6.850, 3.350: 1,660.24 kWh/m²·year (Solargis / World Bank / ESMAP, data version 2.2.68, updated 1 April 2026).",
    laws: nigeriaLaws,
    defaultParams: {
      itLoadMw: 40,
      pue: 1.32,
      gridPct: 15,
      dieselPct: 5,
      gasPct: 25,
      solarPct: 55,
      cooling: "Closed-Loop",
      waterSource: "Reclaimed",
    },
  },
  {
    id: "abuja-periphery",
    name: "Abuja Periphery",
    shortName: "Abuja Periphery",
    kind: "candidate",
    country: "Nigeria",
    stateOrProvince: "FCT",
    lat: 8.98,
    lng: 7.38,
    designItMw: 30,
    designNote:
      "P.1.0 screening candidate on the Abuja industrial fringe. Not an announced award.",
    coordinateNote:
      "Illustrative periphery pin for screening. Not a surveyed parcel.",
    populationDensityPerKm2: 360,
    waterStressIndex: 44,
    solarGhiKwhM2Year: 1898.16,
    solarPvoutKwhKwpYear: 1517.18,
    solarSource:
      "Global Solar Atlas long-term annual GHI at 8.980, 7.380: 1,898.16 kWh/m²·year (Solargis / World Bank / ESMAP, data version 2.2.68, updated 1 April 2026).",
    laws: nigeriaLaws,
    defaultParams: {
      itLoadMw: 30,
      pue: 1.3,
      gridPct: 15,
      dieselPct: 5,
      gasPct: 20,
      solarPct: 60,
      cooling: "Closed-Loop",
      waterSource: "Municipal",
    },
  },
];

export const ALL_SITES: SiteRecord[] = [...PRESET_SITES, ...AUTO_CANDIDATES];

export function siteById(id: string): SiteRecord | undefined {
  return ALL_SITES.find((site) => site.id === id);
}

function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * sinLng * sinLng;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function isLagos(lat: number, lng: number): boolean {
  return lat >= 6.35 && lat <= 6.72 && lng >= 2.7 && lng <= 4.4;
}

export function customSiteFromPin(lat: number, lng: number): SiteRecord {
  const nearest = ALL_SITES.reduce((best, site) => {
    const dist = haversineKm(lat, lng, site.lat, site.lng);
    return dist < best.dist ? { site, dist } : best;
  }, { site: ALL_SITES[0], dist: Number.POSITIVE_INFINITY });

  const lagos = isLagos(lat, lng);
  const inNigeria = lat > 4 && lat < 14 && lng > 2.5 && lng < 15;
  const inSouthAfrica = lat >= -35 && lat <= -22 && lng >= 16 && lng <= 33;
  const country: SiteRecord["country"] = inNigeria
    ? "Nigeria"
    : inSouthAfrica
      ? "South Africa"
      : "Other";

  return {
    id: `pin-${lat.toFixed(4)}-${lng.toFixed(4)}`,
    name: `Dropped pin ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    shortName: "Dropped pin",
    kind: "custom",
    country,
    stateOrProvince: lagos
      ? "Lagos"
      : inNigeria
        ? "Unspecified Nigerian location"
        : inSouthAfrica
          ? "Unspecified South African location"
          : "Outside Nigeria and South Africa",
    lat,
    lng,
    designItMw: 20,
    designNote:
      "Custom map pin. Default IT load is a modeled 20 MW screening case. Density, water stress, and solar are copied from the nearest curated site and labeled modeled for this coordinate.",
    coordinateNote: "User-dropped map coordinate. Not a surveyed parcel.",
    populationDensityPerKm2: nearest.site.populationDensityPerKm2,
    waterStressIndex: nearest.site.waterStressIndex,
    solarGhiKwhM2Year: nearest.site.solarGhiKwhM2Year,
    solarPvoutKwhKwpYear: nearest.site.solarPvoutKwhKwpYear,
    solarSource: `Nearest curated solar proxy: ${nearest.site.name}. ${nearest.site.solarSource}`,
    laws: lagos
      ? lagosLaws
      : country === "Nigeria"
        ? nigeriaLaws
        : country === "South Africa"
          ? PRESET_SITES[5].laws
          : ["No Nigerian or South African screening statute is applied to this pin."],
    defaultParams: {
      ...nearest.site.defaultParams,
      itLoadMw: 20,
    },
  };
}

export const GREEN_REDESIGN: Pick<
  FacilityParams,
  "pue" | "gridPct" | "dieselPct" | "gasPct" | "solarPct" | "cooling"
> = {
  pue: 1.25,
  gridPct: 15,
  dieselPct: 5,
  gasPct: 25,
  solarPct: 55,
  cooling: "Closed-Loop",
};
