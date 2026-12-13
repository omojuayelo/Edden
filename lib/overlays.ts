import type { SimulationResult, SiteRecord } from "@/lib/types";

export interface OverlayBundle {
  footprint: GeoJSON.FeatureCollection;
  aquifer: GeoJSON.FeatureCollection;
  emissions: GeoJSON.FeatureCollection;
}

const METRES_PER_DEG_LAT = 111_320;

function offset(
  lat: number,
  lng: number,
  eastM: number,
  northM: number,
): [number, number] {
  const dLat = northM / METRES_PER_DEG_LAT;
  const dLng = eastM / (METRES_PER_DEG_LAT * Math.cos((lat * Math.PI) / 180));
  return [lng + dLng, lat + dLat];
}

function ring(lat: number, lng: number, radiusM: number, steps = 64): [number, number][] {
  const coords: [number, number][] = [];
  for (let i = 0; i <= steps; i += 1) {
    const angle = (i / steps) * Math.PI * 2;
    coords.push(offset(lat, lng, Math.cos(angle) * radiusM, Math.sin(angle) * radiusM));
  }
  return coords;
}

function ellipse(
  lat: number,
  lng: number,
  radiusEastM: number,
  radiusNorthM: number,
  bearingDeg: number,
  steps = 64,
): [number, number][] {
  const bearing = (bearingDeg * Math.PI) / 180;
  const coords: [number, number][] = [];
  for (let i = 0; i <= steps; i += 1) {
    const angle = (i / steps) * Math.PI * 2;
    const x = Math.cos(angle) * radiusEastM;
    const y = Math.sin(angle) * radiusNorthM;
    const east = x * Math.cos(bearing) - y * Math.sin(bearing);
    const north = x * Math.sin(bearing) + y * Math.cos(bearing);
    coords.push(offset(lat, lng, east, north));
  }
  return coords;
}

export function severityColor(severity: SimulationResult["severity"]): string {
  if (severity === "low") return "#34d399";
  if (severity === "moderate") return "#fbbf24";
  return "#f87171";
}

export function buildOverlays(site: SiteRecord, result: SimulationResult): OverlayBundle {
  const areaM2 = Math.max(8_000, result.totalPowerMw * 800);
  const half = Math.sqrt(areaM2) / 2;
  const footprintRing: [number, number][] = [
    offset(site.lat, site.lng, -half, -half),
    offset(site.lat, site.lng, half, -half),
    offset(site.lat, site.lng, half, half),
    offset(site.lat, site.lng, -half, half),
    offset(site.lat, site.lng, -half, -half),
  ];

  const scale = 0.7 + result.aquiferStressIndex / 80;
  const radii = [180, 380, 680].map((radius) => radius * scale);
  const color = severityColor(result.severity);

  const aquiferFeatures: GeoJSON.Feature[] = radii.map((radius, index) => ({
    type: "Feature",
    properties: { kind: "aquifer", ring: index + 1, color },
    geometry: { type: "Polygon", coordinates: [ring(site.lat, site.lng, radius)] },
  }));

  const dispersion = 260 + Math.min(640, result.annualNoxTonnes * 0.12 + result.dieselPowerMw * 3.5);
  const emissionsRing = ellipse(site.lat, site.lng, dispersion * 1.35, dispersion * 0.72, 225);

  return {
    footprint: {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: { kind: "footprint", color },
          geometry: { type: "Polygon", coordinates: [footprintRing] },
        },
      ],
    },
    aquifer: { type: "FeatureCollection", features: aquiferFeatures },
    emissions: {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: { kind: "emissions", color },
          geometry: { type: "Polygon", coordinates: [emissionsRing] },
        },
      ],
    },
  };
}
