# Edden D2S Platform P.1.0

Pre-construction screening twin for AI data-centre siting, starting with Nigeria. The app is a Next.js App Router project with a MapLibre globe, keyless Esri World Imagery, and keyless Open-Meteo weather. No paid API keys are required.

## Local run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Production check:

```bash
npm run build
npm start
```

## Vercel

1. Import `omojuayelo/Edden` in Vercel, or connect this repository and deploy.
2. Framework preset: Next.js. Build command: `npm run build`. Output: Next.js default.
3. Leave environment variables empty. Map tiles and the Open-Meteo forecast need no keys.
4. Deploy. One-click import from GitHub is enough for a working deployment.

## Flow

1. Select a curated site, drop a pin, or auto-select a lower-disruption candidate.
2. Set facility parameters, or upload a JSON/CSV spec. Sample files live in `public/edden-sample-spec.json` and `public/edden-sample-spec.csv`.
3. Run the assessment to draw footprint, aquifer, and emissions overlays.
4. Read the Right to Build gate. Scores of 70 or higher unlock the pre-filing checklist and feasibility brief. Lower scores offer a green-redesign preview and a local field-review handoff.

Sources, formulas, and citations that could not be verified are documented in the **Sources & Limitations** modal.
