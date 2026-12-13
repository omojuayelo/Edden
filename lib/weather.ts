import type { WeatherReading } from "@/lib/types";

interface OpenMeteoCurrent {
  time: string;
  temperature_2m: number;
  relative_humidity_2m: number;
}

interface OpenMeteoResponse {
  timezone: string;
  current: OpenMeteoCurrent;
}

export function openMeteoUrl(lat: number, lng: number): string {
  const params = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lng.toFixed(4),
    current: "temperature_2m,relative_humidity_2m",
    timezone: "auto",
  });
  return `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
}

export async function fetchOpenMeteo(lat: number, lng: number): Promise<WeatherReading> {
  const sourceUrl = openMeteoUrl(lat, lng);
  const response = await fetch(sourceUrl);
  if (!response.ok) {
    throw new Error(`Open-Meteo returned ${response.status}`);
  }
  const data = (await response.json()) as OpenMeteoResponse;
  if (
    typeof data.current?.temperature_2m !== "number" ||
    typeof data.current?.relative_humidity_2m !== "number"
  ) {
    throw new Error("Open-Meteo response missing current temperature or humidity");
  }
  return {
    temperatureC: data.current.temperature_2m,
    humidityPct: data.current.relative_humidity_2m,
    observedAt: data.current.time,
    timezone: data.timezone,
    sourceUrl,
  };
}
