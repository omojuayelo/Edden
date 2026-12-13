# Edden D2S Platform P.1.0

**Govern the change, shape the future.**

Live: [https://edden-d2s-platform.vercel.app/](https://edden-d2s-platform.vercel.app/)

Edden D2S is a pre-construction screening twin for AI data-centre siting, starting with Nigeria. This repository is the Blind Spot Hackathon submission for the “After the headlines” brief: look past announcement-scale campus stories and test whether a proposed site can actually sit on a constrained grid, groundwater-dependent water system, and thin public monitoring stack.

The product name in the app is **EDDEN // D2S P.1.0**. The splash uses the motto above. The codebase and the current README do not expand the letters D2S; the working description used by the app is pre-construction digital-twin screening for data-centre siting.

## Problem and research grounding

Enoch Oluwafemi Iwala’s September 2026 Pioneer Academics paper frames the Nigeria problem this build is meant to screen: large data-centre plans are arriving faster than public power, water, and filing systems can absorb them. P.1.0 turns that framing into a rules-based pre-construction check. It does not claim to have solved the underlying infrastructure gap.

Context the product is built around:

- Nigeria’s grid is screened against a **4,274 MW** P.1.0 baseline. The Sources & Limitations modal records that this exact figure was **not** verified as a 2026 NERC available-capacity statistic. The closest verified match found for the build is NERC’s January 2024 operational factsheet, reported as average hourly generation of **4,274.80 MWh/h**. Later 2026 NERC factsheets move by month, so the constant is a screening denominator, not a live grid reading.
- About **87 million** people in Nigeria remain without electricity, a World Bank / ESMAP access figure used as research context in the Pioneer thesis. P.1.0 does not ingest a live access feed and does not display that headcount as a site score.
- FAO AQUASTAT’s 2016 Nigeria profile states that **59 percent** of water demand is expected to come from groundwater. The build treats that as a **cited baseline**, not a 2026 FAO update.
- NITDA’s **National Artificial Intelligence Strategy (19 September 2025)** is cited for clean-energy cluster language and a national-grid dependence ceiling. The research thesis treats the strategy’s limited treatment of data-centre water demand as a policy gap. No enacted Nigerian instrument titled “Green AI Policy Framework” was verified for this build.
- **Electricity Act 2023 s. 63** is the captive / unlicensed generation screen: generation up to 1 MW at a site without a licence, with NERC still administering a captive-power path above that.
- **LASWARCO** powers under **Lagos State EMPL 2017 s. 313**, together with borehole sinking and operation language in s. 312, are the Lagos filing context. The thesis flags borehole **monitoring** gaps: P.1.0 has no live borehole telemetry and cannot close that enforcement gap.
- **BusinessDay, 29 November 2026**, reported that INFRAGORA named Lagos Free Zone as the first AFRIDATA Nigeria site, with up to 100 MW across Lagos Free Zone and Asaba.
- The **South African Human Rights Commission 2026** data-centre investigation, including the Cape Town Equinix disclosure fight, is used as a rights-risk precedent. It is not a Nigerian site survey.

Every in-app readout is badged **CITED BASELINE** or **MODELED ESTIMATE**. Formulas, unverified citations, and modeled assumptions are listed in the Sources & Limitations modal.

## How it works

1. **Site.** On the MapLibre globe, pick a curated preset (including INFRAGORA Lagos Free Zone, INFRAGORA Asaba, and the Cape Town SAHRC benchmark), drop a pin, or use **Auto-Select Lowest-Disruption Site**.
2. **Facility and weather.** Set IT load, PUE, power mix, cooling, and water source, or upload a JSON/CSV spec. Samples: `public/edden-sample-spec.json` and `public/edden-sample-spec.csv`. Live temperature and humidity come from keyless Open-Meteo. If that request fails, the engine uses fallback ambient conditions and badges the weather term as modeled.
3. **Right-to-Build Score.** The assessment returns a 0–100 score with itemized reasons, human-scale impacts (daily water, household equivalents, CO2, NOx, aquifer stress, civic backlash), and map overlays for footprint, aquifer rings, and emissions dispersion. Overlay geometry is a screening aid, not a plume or drawdown model.
4. **Threshold Gate.** A score of **70 or higher** unlocks the pre-filing checklist and a Feasibility Brief. A lower score lists the reasons, offers a **Green Redesign** preview, and can produce a local field-review handoff. The handoff stays in the browser; no external service is contacted.

Map tiles are keyless Esri World Imagery and OpenFreeMap. No paid API keys are required.

## Honest limitations

P.1.0 is a **deterministic, rules-based** pre-construction screen. It is not a black-box machine-learning model, and it is not an AI permit engine.

- The only live environmental feed today is Open-Meteo weather at the selected coordinate.
- Grid share, aquifer stress, civic backlash, household equivalents, and air-quality / emissions figures use cited baselines and modeled estimates. Real-time public telemetry for Nigeria’s grid, aquifers, and local air quality is not available in this release.
- The product does **not** replace field hydrogeology, a borehole census, or a formal EIA.
- The workspace is **desktop-first**. The globe, HUD, and Threshold Gate are built for a laptop or larger display. On viewports under 768px, after the splash, a notice recommends opening Edden D2S on a desktop or personal computer. Continue anyway still lets the workspace be inspected. This is not a mobile redesign.

## AI tools disclosure

Cursor / Grok Build was used for code generation, UI iteration, and pull-request polish.

Problem framing, the September 2026 Pioneer Academics research thesis, domain citations, and product design direction are by Enoch Oluwafemi Iwala(`omojuayelo`).

## Quick local setup

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run build
```

`npm start` serves the production build.
