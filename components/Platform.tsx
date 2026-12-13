"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileUp,
  Radar,
  ShieldAlert,
} from "lucide-react";
import Image from "next/image";
import GuidedTour, { type TourStep } from "@/components/GuidedTour";
import MapCanvas, { type MapCanvasHandle } from "@/components/MapCanvas";
import SourcesModal from "@/components/SourcesModal";
import {
  AUTO_CANDIDATES,
  GREEN_REDESIGN,
  PRESET_SITES,
  customSiteFromPin,
} from "@/data/sites";
import { buildOverlays } from "@/lib/overlays";
import {
  downloadText,
  mixSum,
  parseSpecText,
  sampleSpecCsv,
  sampleSpecJson,
  validateParams,
} from "@/lib/spec";
import { formatLitres, runSimulation, scoreAutoCandidates } from "@/lib/simulation";
import type {
  AutoSelectScore,
  BriefPayload,
  CoolingType,
  EvidenceBadge,
  FacilityParams,
  SimulationResult,
  SiteRecord,
  WaterSource,
  WeatherReading,
} from "@/lib/types";
import { fetchOpenMeteo } from "@/lib/weather";

type Step = 1 | 2 | 3 | 4;

const COOLING: CoolingType[] = ["Evaporative", "Liquid", "Closed-Loop", "Air-Cooled"];
const WATER: WaterSource[] = ["Private Borehole", "Municipal", "Reclaimed"];

function Badge({ kind }: { kind: EvidenceBadge }) {
  const cited = kind === "CITED BASELINE";
  return (
    <span
      className={`rounded px-1.5 py-0.5 font-mono text-[10px] tracking-wide ${
        cited ? "bg-cyan-400/15 text-cyan-200" : "bg-amber-400/15 text-amber-200"
      }`}
    >
      {kind}
    </span>
  );
}

function formatCoord(lat: number, lng: number): string {
  const ns = lat >= 0 ? "N" : "S";
  const ew = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(4)}°${ns}  ${Math.abs(lng).toFixed(4)}°${ew}`;
}

export default function Platform() {
  const mapRef = useRef<MapCanvasHandle | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const weatherRequestRef = useRef(0);
  const [pointer, setPointer] = useState({ lat: 9.2, lng: 8.2 });
  const [step, setStep] = useState<Step>(1);
  const [site, setSite] = useState<SiteRecord | null>(null);
  const [params, setParams] = useState<FacilityParams | null>(null);
  const [weather, setWeather] = useState<WeatherReading | null>(null);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [autoScores, setAutoScores] = useState<AutoSelectScore[] | null>(null);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [paramError, setParamError] = useState<string | null>(null);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const [handoffOpen, setHandoffOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [redesignPreview, setRedesignPreview] = useState(false);
  const [paramsBeforePreview, setParamsBeforePreview] = useState<FacilityParams | null>(null);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState<TourStep>(1);

  const mixTotal = params ? mixSum(params) : 0;
  const closeTour = useCallback(() => setTourOpen(false), []);
  const siteHighlight = tourOpen && (tourStep === 1 || (tourStep === 2 && !(step >= 2 && params && site)) || (tourStep === 3) || (tourStep === 4 && !(step === 4 && result)));
  const facilityHighlight = tourOpen && tourStep === 2 && step >= 2 && Boolean(params && site);
  const gateHighlight = tourOpen && tourStep === 4 && step === 4 && Boolean(result);
  const sourcesHighlight = tourOpen && tourStep === 5;

  const selectSite = useCallback(async (next: SiteRecord) => {
    mapRef.current?.cancelPendingClick();
    const requestId = weatherRequestRef.current + 1;
    weatherRequestRef.current = requestId;
    setSite(next);
    setParams({ ...next.defaultParams });
    setUploadNote(null);
    setParamError(null);
    setResult(null);
    setRedesignPreview(false);
    setParamsBeforePreview(null);
    setHandoffOpen(false);
    setWeather(null);
    setWeatherError(null);
    setWeatherLoading(true);
    setStep(2);
    setPointer({ lat: next.lat, lng: next.lng });
    mapRef.current?.setPin(next.lng, next.lat);
    mapRef.current?.clearOverlays();
    mapRef.current?.flyToSite(next.lng, next.lat);
    try {
      const reading = await fetchOpenMeteo(next.lat, next.lng);
      if (weatherRequestRef.current !== requestId) return;
      setWeather(reading);
    } catch (error) {
      if (weatherRequestRef.current !== requestId) return;
      setWeatherError(error instanceof Error ? error.message : "Open-Meteo request failed");
    } finally {
      if (weatherRequestRef.current === requestId) setWeatherLoading(false);
    }
  }, []);

  const onMapClick = useCallback(
    (lng: number, lat: number) => {
      setAutoScores(null);
      void selectSite(customSiteFromPin(lat, lng));
    },
    [selectSite],
  );

  const runAutoSelect = () => {
    const scores = scoreAutoCandidates(AUTO_CANDIDATES);
    setAutoScores(scores);
    const winner = AUTO_CANDIDATES.find((candidate) => candidate.id === scores[0]?.siteId);
    if (winner) void selectSite(winner);
  };

  const invalidateAssessment = () => {
    mapRef.current?.cancelPendingClick();
    setResult(null);
    setRedesignPreview(false);
    setParamsBeforePreview(null);
    setHandoffOpen(false);
    mapRef.current?.clearOverlays();
    setStep((current) => (current === 4 ? 3 : current));
  };

  const updateParam = <K extends keyof FacilityParams>(key: K, value: FacilityParams[K]) => {
    setParams((current) => (current ? { ...current, [key]: value } : current));
    setParamError(null);
    invalidateAssessment();
  };

  const applyParams = (next: FacilityParams, note: string) => {
    const error = validateParams(next);
    if (error) {
      setParamError(error);
      return;
    }
    setParams(next);
    setUploadNote(note);
    setParamError(null);
    invalidateAssessment();
  };

  const onUpload = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = parseSpecText(text, file.name);
      applyParams(parsed, `Loaded ${file.name}`);
    } catch (error) {
      setParamError(error instanceof Error ? error.message : "Could not read the spec file.");
    }
  };

  const runAssessment = (nextParams = params) => {
    mapRef.current?.cancelPendingClick();
    if (!site || !nextParams || weatherLoading) return;
    const error = validateParams(nextParams);
    if (error) {
      setParamError(error);
      setStep(2);
      return;
    }
    const simulation = runSimulation(site, nextParams, weather);
    setResult(simulation);
    setStep(4);
    mapRef.current?.setOverlays(buildOverlays(site, simulation), simulation.severity);
  };

  const previewGreen = () => {
    if (!site || !params || weatherLoading) return;
    if (!redesignPreview) setParamsBeforePreview({ ...params });
    const next: FacilityParams = {
      ...params,
      ...GREEN_REDESIGN,
      pue: Math.min(params.pue, GREEN_REDESIGN.pue),
    };
    setParams(next);
    setRedesignPreview(true);
    runAssessment(next);
  };

  const restoreParams = () => {
    if (!paramsBeforePreview) return;
    const restored = { ...paramsBeforePreview };
    setParams(restored);
    setParamsBeforePreview(null);
    setRedesignPreview(false);
    runAssessment(restored);
  };

  const briefText = useMemo(() => {
    if (!site || !params || !result) return "";
    const lines = [
      "EDDEN // D2S P.1.0 FEASIBILITY BRIEF",
      `Generated: ${new Date().toISOString()}`,
      "",
      `Site: ${site.name}`,
      `Coordinates: ${site.lat}, ${site.lng}`,
      `Right to Build Score: ${result.rightToBuildScore}/100`,
      `Gate: ${result.cleared ? "Cleared for Next Step" : "Below Right-to-Build Threshold"}`,
      "",
      "Facility",
      `IT Load: ${params.itLoadMw} MW`,
      `PUE: ${params.pue}`,
      `Power mix: Grid ${params.gridPct}% / Diesel ${params.dieselPct}% / Gas ${params.gasPct}% / Solar+Battery ${params.solarPct}%`,
      `Cooling: ${params.cooling}`,
      `Water source: ${params.waterSource}`,
      "",
      "Modeled results",
      `Total power: ${result.totalPowerMw} MW`,
      `Daily water: ${formatLitres(result.dailyWaterL)}`,
      `Annual water: ${formatLitres(result.annualWaterL)}`,
      `Equivalent households: ${result.equivalentHouseholds}`,
      `Annual CO2: ${result.annualCo2Tonnes} t`,
      `Annual NOx: ${result.annualNoxTonnes} t`,
      `Aquifer stress: ${result.aquiferStressIndex}`,
      `Civic backlash: ${result.civicBacklashRisk}`,
      "",
      "Reasons",
      ...result.reasons.map((reason) => `- ${reason.label}: ${reason.detail} [${reason.badge}]`),
      "",
      "Regulatory checks",
      ...result.checks.map((check) => `- ${check.title} (${check.status}): ${check.detail}`),
      "",
      "Limitation: parametric pre-construction screen. No live borehole telemetry.",
    ];
    return lines.join("\n");
  }, [params, result, site]);

  const exportBrief = () => {
    if (!site || !params || !result) return;
    const payload: BriefPayload = {
      generatedAt: new Date().toISOString(),
      site,
      params,
      weather,
      result,
    };
    localStorage.setItem("edden-brief", JSON.stringify(payload));
    window.open("/brief", "_blank", "noopener,noreferrer");
  };

  const handoffText = useMemo(() => {
    if (!site || !result) return "";
    const flags = Array.from(
      new Set([
        ...result.reasons.filter((reason) => reason.delta < 0).map((reason) => reason.label),
        ...result.checks.filter((check) => check.status !== "pass").map((check) => check.title),
      ]),
    );
    return [
      "EDDEN CONSULTANCY & FIELD REVIEW REQUEST",
      `Site: ${site.name}`,
      `Pin: ${site.lat}, ${site.lng}`,
      `Score: ${result.rightToBuildScore}/100`,
      "",
      "Red flags for on-ground hydrogeological and EIA assessment:",
      ...(flags.length ? flags.map((flag) => `- ${flag}`) : ["- No scored red flags."]),
      "",
      "Requested field work: borehole census, aquifer yield and drawdown, EIA screening, and LASWARCO / state water filing where applicable.",
      "This handoff is a local summary. No external service is contacted.",
    ].join("\n");
  }, [result, site]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#07090c] text-slate-100">
      <MapCanvas
        ref={mapRef}
        onMapClick={onMapClick}
        onPointerMove={(lng, lat) => setPointer({ lat, lng })}
      />
      <div className="reticle" aria-hidden="true" />

      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between p-4">
        <div className="glass-panel pointer-events-auto flex items-center gap-2.5 px-3 py-2">
          <Image
            src="/edden-logo.png"
            alt="Edden"
            width={945}
            height={647}
            unoptimized
            priority
            className="h-9 w-auto shrink-0 bg-transparent"
          />
          <div>
            <p className="font-mono text-xs tracking-[0.18em] text-cyan-100">D2S P.1.0</p>
            <p className="mt-1 font-mono text-[11px] text-slate-300" data-hud-coords>
              {formatCoord(pointer.lat, pointer.lng)}
            </p>
          </div>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (tourOpen) return;
              setTourStep(1);
              setTourOpen(true);
            }}
            aria-expanded={tourOpen}
            aria-controls="guided-tour-card"
            className="glass-panel px-3 py-2 font-mono text-[11px] tracking-[0.12em] text-emerald-100 hover:bg-emerald-400/10"
          >
            Guided Tour
          </button>
          <button
            type="button"
            data-tour-target="sources"
            onClick={() => setSourcesOpen(true)}
            className={`glass-panel px-3 py-2 font-mono text-[11px] tracking-[0.14em] text-slate-100 hover:bg-white/10 ${
              sourcesHighlight ? "tour-highlight" : ""
            }`}
          >
            SOURCES & LIMITATIONS
          </button>
        </div>
      </header>

      <aside
        data-tour-target="site"
        className={`absolute top-24 left-4 z-20 w-[min(92vw,380px)] max-xl:right-4 max-xl:w-auto ${
          siteHighlight ? "tour-highlight" : ""
        }`}
      >
        <div className={`glass-panel flex flex-col overflow-hidden ${step === 4 ? "max-h-[min(42vh,calc(100vh-24rem))] max-xl:max-h-[28vh]" : "max-h-[calc(100vh-8rem)] max-xl:max-h-[34vh]"}`}>
          <div className="hud-scroll min-h-0 flex-1 overflow-y-auto p-4">
          <p className="font-mono text-[11px] tracking-[0.18em] text-slate-400">STEP {step} / 4</p>
          {step === 1 && (
            <div className="mt-2 space-y-3">
              <h1 className="text-lg font-medium">Site Selection</h1>
              <p className="text-sm leading-6 text-slate-300">
                Click the map to drop a pin, choose a curated site, or auto-select a lower-disruption candidate.
              </p>
              <button
                type="button"
                onClick={() => {
                  mapRef.current?.cancelPendingClick();
                  runAutoSelect();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-300/90 px-3 py-2 text-sm font-medium text-slate-950"
              >
                <Radar size={16} />
                Auto-Select Lowest-Disruption Site
              </button>
              <div className="space-y-2">
                {PRESET_SITES.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setAutoScores(null);
                      void selectSite(preset);
                    }}
                    className="w-full rounded-lg border border-white/10 px-3 py-2 text-left hover:bg-white/5"
                  >
                    <span className="block text-sm">{preset.name}</span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {preset.lat.toFixed(3)}, {preset.lng.toFixed(3)}
                      {preset.designItMw ? ` · ${preset.designItMw} MW` : " · SAHRC 2026"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step >= 2 && site && (
            <div className="mt-2 space-y-3">
              <h1 className="text-lg font-medium">{site.shortName}</h1>
              <p className="font-mono text-[11px] text-slate-400">
                {site.lat.toFixed(4)}, {site.lng.toFixed(4)} · {site.stateOrProvince}
              </p>
              <p className="text-xs leading-5 text-slate-300">{site.designNote}</p>
              <div className="rounded-lg border border-white/10 p-3">
                <div className="mb-1 flex items-center justify-between">
                  <span className="font-mono text-[11px] tracking-wide text-slate-400">OPEN-METEO</span>
                  <Badge kind={weather ? "CITED BASELINE" : "MODELED ESTIMATE"} />
                </div>
                {weatherLoading && <p className="text-sm text-slate-300">Fetching live temperature and humidity…</p>}
                {weather && (
                  <p className="font-mono text-sm">
                    {weather.temperatureC.toFixed(1)}°C · {weather.humidityPct.toFixed(0)}% RH
                  </p>
                )}
                {weatherError && (
                  <p className="text-sm text-amber-200">
                    Live weather unavailable. Assessment will use fallback ambient conditions.
                  </p>
                )}
              </div>
              <dl className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg border border-white/10 p-2">
                  <dt className="text-slate-400">Water stress</dt>
                  <dd className="font-mono">{site.waterStressIndex}/100</dd>
                  <Badge kind="MODELED ESTIMATE" />
                </div>
                <div className="rounded-lg border border-white/10 p-2">
                  <dt className="text-slate-400">Solar GHI</dt>
                  <dd className="font-mono">{site.solarGhiKwhM2Year.toFixed(0)} kWh/m²·y</dd>
                  <Badge kind={site.kind === "custom" ? "MODELED ESTIMATE" : "CITED BASELINE"} />
                </div>
              </dl>
              {autoScores && (
                <div className="rounded-lg border border-white/10 p-3">
                  <p className="font-mono text-[11px] tracking-wide text-slate-400">AUTO-SELECT SCORES</p>
                  <ul className="mt-2 space-y-2">
                    {autoScores.map((score) => (
                      <li key={score.siteId} className="text-xs">
                        <div className="flex justify-between font-mono">
                          <span>{score.name}</span>
                          <span>{score.total.toFixed(1)}</span>
                        </div>
                        <ul className="mt-1 text-slate-400">
                          {score.parts.map((part) => (
                            <li key={part.label}>
                              {part.label}: {part.points.toFixed(1)}
                            </li>
                          ))}
                        </ul>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {weatherLoading && (
                <p className="text-xs text-amber-200">Assessment waits until the Open-Meteo request for this pin settles.</p>
              )}
            </div>
          )}
          </div>
          {step >= 2 && site && (
            <div className="space-y-2 border-t border-white/10 p-3">
              {step === 2 && (
                <button
                  type="button"
                  disabled={weatherLoading}
                  onClick={() => {
                    mapRef.current?.cancelPendingClick();
                    setStep(3);
                  }}
                  className="w-full rounded-lg bg-cyan-300/90 px-3 py-2 text-sm font-medium text-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Continue to assessment
                </button>
              )}
              {step >= 3 && (
                <button
                  type="button"
                  disabled={weatherLoading}
                  onClick={() => runAssessment()}
                  className="w-full rounded-lg bg-cyan-300/90 px-3 py-2 text-sm font-medium text-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {step === 4 && result ? "Re-run Assessment" : "Run Assessment"}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  mapRef.current?.cancelPendingClick();
                  weatherRequestRef.current += 1;
                  setWeatherLoading(false);
                  setStep(1);
                  setSite(null);
                  setResult(null);
                  setAutoScores(null);
                  mapRef.current?.clearPin();
                  mapRef.current?.clearOverlays();
                  setPointer({ lat: 9.2, lng: 8.2 });
                  mapRef.current?.flyHome();
                }}
                className="w-full rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-200"
              >
                Reset site
              </button>
            </div>
          )}
        </div>
      </aside>

      {step >= 2 && params && site && (
        <aside
          data-tour-target="facility"
          className={`absolute top-24 right-4 z-20 w-[min(92vw,400px)] max-xl:top-[calc(34vh+7.5rem)] max-xl:left-4 max-xl:right-4 max-xl:w-auto ${
            facilityHighlight ? "tour-highlight" : ""
          }`}
        >
          <div className={`glass-panel hud-scroll overflow-y-auto p-4 ${step === 4 ? "max-h-[min(42vh,calc(100vh-24rem))] max-xl:max-h-[22vh]" : "max-h-[calc(100vh-8rem)] max-xl:max-h-[calc(100vh-34vh-8.5rem)]"}`}>
            <p className="font-mono text-[11px] tracking-[0.18em] text-slate-400">FACILITY PARAMETERS</p>
            <div className="mt-3 space-y-3">
              <label className="block text-xs text-slate-300">
                IT Load (MW)
                <input
                  type="number"
                  min={0.1}
                  step={0.1}
                  value={params.itLoadMw}
                  onChange={(event) => updateParam("itLoadMw", Number(event.target.value))}
                  className="mt-1 w-full rounded-md border border-white/10 bg-black/30 px-2 py-1.5 font-mono text-sm"
                />
              </label>
              <label className="block text-xs text-slate-300">
                PUE {params.pue.toFixed(2)}
                <input
                  type="range"
                  min={1.1}
                  max={2}
                  step={0.01}
                  value={params.pue}
                  onChange={(event) => updateParam("pue", Number(event.target.value))}
                  className="mt-1 w-full"
                />
              </label>
              {(
                [
                  ["gridPct", "Grid %"],
                  ["dieselPct", "Diesel %"],
                  ["gasPct", "Natural Gas %"],
                  ["solarPct", "Solar+Battery %"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="block text-xs text-slate-300">
                  {label}
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={params[key]}
                    onChange={(event) => updateParam(key, Number(event.target.value))}
                    className="mt-1 w-full rounded-md border border-white/10 bg-black/30 px-2 py-1.5 font-mono text-sm"
                  />
                </label>
              ))}
              <p className={`font-mono text-xs ${Math.abs(mixTotal - 100) < 0.05 ? "text-emerald-300" : "text-amber-200"}`}>
                Mix sum {mixTotal.toFixed(1)}%
              </p>
              <label className="block text-xs text-slate-300">
                Cooling Type
                <select
                  value={params.cooling}
                  onChange={(event) => updateParam("cooling", event.target.value as CoolingType)}
                  className="mt-1 w-full rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-sm"
                >
                  {COOLING.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label className="block text-xs text-slate-300">
                Water Source
                <select
                  value={params.waterSource}
                  onChange={(event) => updateParam("waterSource", event.target.value as WaterSource)}
                  className="mt-1 w-full rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-sm"
                >
                  {WATER.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm"
                >
                  <FileUp size={15} />
                  Upload JSON/CSV Spec
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".json,.csv,application/json,text/csv"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void onUpload(file);
                    event.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    downloadText("edden-sample-spec.json", sampleSpecJson(), "application/json");
                  }}
                  className="flex items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm"
                >
                  <Download size={15} />
                  Download Sample JSON
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadText("edden-sample-spec.csv", sampleSpecCsv(), "text/csv");
                  }}
                  className="flex items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm"
                >
                  <Download size={15} />
                  Download Sample CSV
                </button>
                <button
                  type="button"
                  onClick={() => applyParams({ ...site.defaultParams }, `Loaded preset for ${site.shortName}`)}
                  className="rounded-lg border border-white/10 px-3 py-2 text-sm"
                >
                  Load Site Preset
                </button>
              </div>
              {uploadNote && <p className="text-xs text-cyan-200">{uploadNote}</p>}
              {paramError && <p className="text-xs text-amber-200">{paramError}</p>}
            </div>

            {result && (
              <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
                <p className="font-mono text-[11px] tracking-[0.18em] text-slate-400">ASSESSMENT</p>
                <Readout label="Total power" value={`${result.totalPowerMw.toFixed(1)} MW`} badge="MODELED ESTIMATE" />
                <Readout
                  label="Grid share of 4,274 MW baseline"
                  value={
                    result.gridShareOfBaselinePct === null
                      ? "Not applied"
                      : `${result.gridShareOfBaselinePct.toFixed(2)}%`
                  }
                  badge="MODELED ESTIMATE"
                />
                <Readout label="Daily water" value={formatLitres(result.dailyWaterL)} badge="MODELED ESTIMATE" />
                <Readout label="Annual water" value={formatLitres(result.annualWaterL)} badge="MODELED ESTIMATE" />
                <Readout
                  label="Household equivalent"
                  value={`${result.equivalentHouseholds.toLocaleString("en-NG")} households`}
                  badge="MODELED ESTIMATE"
                />
                <Readout label="Annual CO2" value={`${result.annualCo2Tonnes.toLocaleString("en-NG")} t`} badge="MODELED ESTIMATE" />
                <Readout label="Annual NOx" value={`${result.annualNoxTonnes.toFixed(2)} t`} badge="MODELED ESTIMATE" />
                <Readout label="Aquifer stress" value={`${result.aquiferStressIndex}/100`} badge="MODELED ESTIMATE" />
                <Readout label="Civic backlash" value={`${result.civicBacklashRisk}/100`} badge="MODELED ESTIMATE" />
                <div className="space-y-2">
                  {result.checks.map((check) => (
                    <div key={check.id} className="rounded-lg border border-white/10 p-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs">{check.title}</p>
                        <Badge kind={check.badge} />
                      </div>
                      <p className="mt-1 text-[11px] leading-5 text-slate-400">{check.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      )}

      {step === 4 && result && site && params && (
        <section
          data-threshold-gate
          data-tour-target="gate"
          className={`absolute bottom-[5.5rem] left-1/2 z-30 flex max-h-[min(22rem,calc(100vh-12rem))] w-[min(34rem,calc(100vw-2rem))] -translate-x-1/2 flex-col overflow-hidden xl:w-[min(36rem,calc(100vw-52rem))] max-xl:max-h-[min(14.5rem,calc(100vh-21.25rem))] max-sm:bottom-[6.5rem] max-sm:max-h-[min(20rem,calc(100vh-28rem))] ${
            gateHighlight ? "tour-highlight" : ""
          }`}
        >
          <div className="glass-panel flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="shrink-0 p-3 pb-2 max-xl:p-2 max-xl:pb-2">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] tracking-[0.18em] text-slate-400">THRESHOLD GATE</p>
                  <h2 className="mt-1 text-lg leading-tight max-xl:mt-0.5 max-xl:text-base">
                    {result.cleared ? "Cleared for Next Step" : "Below Right-to-Build Threshold"}
                  </h2>
                  <p className="font-mono text-sm text-cyan-100">Score {result.rightToBuildScore}/100</p>
                  {redesignPreview && (
                    <p className="mt-1 text-xs text-amber-200">Green redesign preview is live on the score and map.</p>
                  )}
                </div>
                {result.cleared ? <CheckCircle2 className="text-emerald-300" /> : <ShieldAlert className="text-amber-300" />}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 max-xl:mt-2 max-xl:gap-1.5">
                <div className="rounded-lg border border-white/10 px-2 py-1.5">
                  <p className="text-[10px] text-slate-400">Daily water draw</p>
                  <p className="font-mono text-xs">{formatLitres(result.dailyWaterL)}</p>
                </div>
                <div className="rounded-lg border border-white/10 px-2 py-1.5">
                  <p className="text-[10px] text-slate-400">Nigerian households</p>
                  <p className="font-mono text-xs">{result.equivalentHouseholds.toLocaleString("en-NG")}</p>
                </div>
                <div className="rounded-lg border border-white/10 px-2 py-1.5">
                  <p className="text-[10px] text-slate-400">Annual CO2</p>
                  <p className="font-mono text-xs">{result.annualCo2Tonnes.toLocaleString("en-NG")} t</p>
                </div>
                <div className="rounded-lg border border-white/10 px-2 py-1.5">
                  <p className="text-[10px] text-slate-400">Share of 4,274 MW grid</p>
                  <p className="font-mono text-xs">
                    {result.gridShareOfBaselinePct === null
                      ? "n/a"
                      : `${result.gridShareOfBaselinePct.toFixed(2)}%`}
                  </p>
                </div>
              </div>
              <div data-gate-actions className="mt-3 flex flex-wrap gap-2 max-xl:mt-2 max-xl:gap-1.5">
                {!result.cleared && (
                  <button
                    type="button"
                    onClick={() => {
                      mapRef.current?.cancelPendingClick();
                      previewGreen();
                    }}
                    className="rounded-lg bg-cyan-300 px-3 py-2 text-sm font-medium text-slate-950 max-xl:px-2.5 max-xl:py-1.5 max-xl:text-xs"
                  >
                    Preview Green Redesign
                  </button>
                )}
                {!result.cleared && (
                  <button
                    type="button"
                    onClick={() => setHandoffOpen((open) => !open)}
                    className="rounded-lg border border-white/15 px-3 py-2 text-sm max-xl:px-2.5 max-xl:py-1.5 max-xl:text-xs"
                  >
                    Request Edden Consultancy & Field Review
                  </button>
                )}
                <button
                  type="button"
                  onClick={exportBrief}
                  className={`rounded-lg px-3 py-2 text-sm max-xl:px-2.5 max-xl:py-1.5 max-xl:text-xs ${
                    result.cleared
                      ? "bg-emerald-300 font-medium text-slate-950"
                      : "border border-white/15"
                  }`}
                >
                  Export Feasibility Brief
                </button>
                {redesignPreview && paramsBeforePreview && (
                  <button
                    type="button"
                    onClick={() => {
                      mapRef.current?.cancelPendingClick();
                      restoreParams();
                    }}
                    className="rounded-lg border border-white/15 px-3 py-2 text-sm max-xl:px-2.5 max-xl:py-1.5 max-xl:text-xs"
                  >
                    Restore previous parameters
                  </button>
                )}
              </div>
            </div>
            <div className="hud-scroll min-h-0 flex-1 overflow-y-auto px-3 pb-3">
              {result.cleared ? (
                <div className="space-y-2">
                  <p className="text-xs text-slate-300">
                    {site.country === "Nigeria"
                      ? "Next step unlocked: Green AI screening analogue and EIA / LASWARCO pre-filing checklist."
                      : site.kind === "benchmark"
                        ? "Next step unlocked: South African benchmark disclosure checklist. Nigerian filing steps are not applied."
                        : site.country === "South Africa"
                          ? "Next step unlocked: South African disclosure checklist. Nigerian filing steps are not applied, and this pin is not the Cape Town benchmark."
                          : "Next step unlocked: local disclosure checklist. Nigerian and South African filing steps are not applied to this pin."}
                  </p>
                  <ul className="list-disc space-y-1 pl-4 text-xs text-slate-300">
                    {site.country === "Nigeria" ? (
                      <>
                        <li>File EIA notification under the EIA Act before construction.</li>
                        <li>If the pin is in Lagos and water is abstracted, open a LASWARCO / EMPL 2017 pre-filing pack.</li>
                        <li>If on-site generation exceeds 1 MW, prepare the Electricity Act s. 63 and NERC captive-power path.</li>
                      </>
                    ) : site.kind === "benchmark" ? (
                      <>
                        <li>Treat the SAHRC 2026 data-centre inquiry as the rights-risk precedent for this benchmark.</li>
                        <li>Disclose water, power, cooling, and emissions figures before any municipal approval step.</li>
                      </>
                    ) : site.country === "South Africa" ? (
                      <>
                        <li>Confirm the local South African environmental and municipal rules for this pin.</li>
                        <li>Do not treat the Cape Town benchmark checklist as the filing path for a different South African coordinate.</li>
                      </>
                    ) : (
                      <>
                        <li>Confirm the host country’s environmental and generation rules before any filing.</li>
                        <li>Do not treat Nigerian EIA, LASWARCO, or Electricity Act steps as the local checklist.</li>
                      </>
                    )}
                    <li>Keep a written water, power, cooling, and emissions disclosure for community review.</li>
                  </ul>
                </div>
              ) : null}
              <ul className="mt-3 space-y-1 text-xs leading-5 text-slate-300">
                {result.reasons
                  .filter((reason) => (result.cleared ? reason.delta >= 0 : reason.delta < 0))
                  .slice(0, 8)
                  .map((reason) => (
                    <li key={reason.id}>
                      {reason.delta === 0 ? reason.label : `${reason.delta} · ${reason.label}`}
                    </li>
                  ))}
              </ul>
              {handoffOpen && (
                <div className="mt-3 rounded-lg border border-white/10 p-3">
                  <pre className="hud-scroll max-h-32 overflow-auto font-mono text-[11px] whitespace-pre-wrap text-slate-300">
                    {handoffText}
                  </pre>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(handoffText);
                        setCopied(true);
                      }}
                      className="flex items-center gap-1 rounded-md border border-white/10 px-2 py-1 text-xs"
                    >
                      <ClipboardCopy size={13} />
                      {copied ? "Copied" : "Copy summary"}
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadText("edden-field-review.txt", handoffText, "text/plain")}
                      className="rounded-md border border-white/10 px-2 py-1 text-xs"
                    >
                      Download summary
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      <GuidedTour
        open={tourOpen}
        onClose={closeTour}
        onStepChange={setTourStep}
        liftAboveGate={step === 4 && Boolean(result)}
        sourcesOpen={sourcesOpen}
      />
      <SourcesModal open={sourcesOpen} onClose={() => setSourcesOpen(false)} />
    </main>
  );
}

function Readout({
  label,
  value,
  badge,
}: {
  label: string;
  value: string;
  badge: EvidenceBadge;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-[11px] text-slate-400">{label}</p>
        <p className="font-mono text-sm">{value}</p>
      </div>
      <Badge kind={badge} />
    </div>
  );
}
