"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { formatLitres } from "@/lib/simulation";
import type { BriefPayload } from "@/lib/types";

export default function BriefPage() {
  const [payload, setPayload] = useState<BriefPayload | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem("edden-brief");
    if (!raw) {
      setMissing(true);
      return;
    }
    try {
      setPayload(JSON.parse(raw) as BriefPayload);
    } catch {
      setMissing(true);
    }
  }, []);

  if (missing) {
    return (
      <main className="min-h-screen bg-white p-8 text-slate-900">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-2xl font-semibold">No feasibility brief is stored</h1>
          <p className="mt-2">Run an assessment in the platform, then use Export Feasibility Brief.</p>
        </div>
      </main>
    );
  }

  if (!payload) {
    return <main className="min-h-screen bg-white p-8 text-slate-700">Preparing brief…</main>;
  }

  const { site, params, weather, result } = payload;

  return (
    <main className="min-h-screen bg-white p-8 text-slate-900 print:p-0">
      <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Image
            src="/edden-logo.png"
            alt="Edden"
            width={945}
            height={647}
            unoptimized
            priority
            className="h-14 w-auto"
          />
          <div>
            <p className="font-mono text-xs tracking-[0.18em] text-slate-700">D2S P.1.0</p>
            <h1 className="text-3xl font-semibold">Feasibility Brief</h1>
          </div>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-md bg-slate-900 px-3 py-2 text-sm text-white print:hidden"
        >
          Print / Save PDF
        </button>
      </div>
      <p className="mt-1 text-sm text-slate-600">Generated {payload.generatedAt}</p>
      <p className="mt-4 text-sm">
        Parametric pre-construction screen. Not a permit, EIA, or hydrogeological survey. No live borehole telemetry.
      </p>

      <section className="mt-6">
        <h2 className="text-lg font-semibold">Site</h2>
        <p>{site.name}</p>
        <p className="font-mono text-sm">
          {site.lat}, {site.lng} · {site.stateOrProvince}, {site.country}
        </p>
        <p className="mt-2 text-sm">{site.designNote}</p>
        <p className="mt-2 text-sm">
          Open-Meteo:{" "}
          {weather
            ? `${weather.temperatureC.toFixed(1)}°C, ${weather.humidityPct.toFixed(0)}% RH at ${weather.observedAt}`
            : "unavailable; fallback ambient conditions used"}
        </p>
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-semibold">Facility parameters</h2>
        <ul className="mt-2 list-disc pl-5 text-sm">
          <li>IT Load: {params.itLoadMw} MW</li>
          <li>PUE: {params.pue}</li>
          <li>
            Power mix: Grid {params.gridPct}% · Diesel {params.dieselPct}% · Gas {params.gasPct}% · Solar+Battery{" "}
            {params.solarPct}%
          </li>
          <li>Cooling: {params.cooling}</li>
          <li>Water source: {params.waterSource}</li>
        </ul>
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-semibold">
          Right to Build Score: {result.rightToBuildScore}/100 —{" "}
          {result.cleared ? "Cleared for Next Step" : "Below Right-to-Build Threshold"}
        </h2>
        <ul className="mt-2 list-disc pl-5 text-sm">
          <li>Total power: {result.totalPowerMw} MW (modeled)</li>
          <li>
            Grid share of 4,274 MW baseline:{" "}
            {result.gridShareOfBaselinePct === null ? "not applied" : `${result.gridShareOfBaselinePct}%`}
          </li>
          <li>Daily water: {formatLitres(result.dailyWaterL)} (modeled)</li>
          <li>Annual water: {formatLitres(result.annualWaterL)} (modeled)</li>
          <li>Equivalent households: {result.equivalentHouseholds} (modeled)</li>
          <li>Annual CO2: {result.annualCo2Tonnes} t (modeled)</li>
          <li>Annual NOx: {result.annualNoxTonnes} t (modeled)</li>
          <li>Aquifer stress: {result.aquiferStressIndex}/100 (modeled)</li>
          <li>Civic backlash: {result.civicBacklashRisk}/100 (modeled)</li>
        </ul>
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-semibold">Itemized reasons</h2>
        <ul className="mt-2 space-y-2 text-sm">
          {result.reasons.map((reason) => (
            <li key={reason.id}>
              <strong>
                {reason.delta} · {reason.label}
              </strong>
              <span className="block text-slate-600">
                {reason.detail} [{reason.badge}]
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-semibold">Regulatory checks</h2>
        <ul className="mt-2 space-y-2 text-sm">
          {result.checks.map((check) => (
            <li key={check.id}>
              <strong>
                {check.title} · {check.status}
              </strong>
              <span className="block text-slate-600">{check.detail}</span>
            </li>
          ))}
        </ul>
      </section>
      </div>
    </main>
  );
}
