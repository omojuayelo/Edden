export interface SourceSection {
  title: string;
  body: string[];
}

export const SOURCE_SECTIONS: SourceSection[] = [
  {
    title: "What P.1.0 is",
    body: [
      "Edden D2S P.1.0 is a parametric pre-construction screening model. It is not a permit, an EIA, a hydrogeological survey, or a live digital twin of a built facility.",
      "There is no live borehole telemetry in this release. Aquifer stress, civic backlash, household equivalents, footprint area, and dispersion geometry are modeled estimates.",
      "Every readout is badged CITED BASELINE or MODELED ESTIMATE. A cited baseline is a published figure or legal citation that this build could check. A modeled estimate is a screening assumption documented here.",
    ],
  },
  {
    title: "Formulas",
    body: [
      "Total Power (MW) = IT Load (MW) × PUE.",
      "Grid power (MW) = Total Power × Grid share. If the pin is in Nigeria and grid share is above zero, grid share of baseline (%) = grid power / 4,274 × 100.",
      "Facility energy is screened at continuous operation: annual kWh = MW × 1,000 × 8,760. That duty cycle is a modeled assumption.",
      "WUE starts from cooling type: Evaporative 1.80, Liquid 0.45, Air-Cooled 0.22, Closed-Loop 0.08 litres per kWh of IT energy. These WUE values are modeled screening factors.",
      "Temperature adjustment: WUE × (1 + max(0, T − 24) × cooling sensitivity). Sensitivities: Evaporative 0.035, Liquid 0.015, Air-Cooled 0.020, Closed-Loop 0.008 per °C. Evaporative WUE is then multiplied by 1 + 0.0015 × max(0, humidity − 70).",
      "Daily water (L) = IT Load (MW) × 1,000 × 24 × adjusted WUE. Annual water = daily × 365.",
      "Equivalent people = daily water / 100 L per person per day. Equivalent households = people / 5. The 100 L figure is the product household rule. The household size of 5 is a modeled assumption.",
      "Annual CO2 (tonnes) uses modeled factors in kg/kWh: grid 0.41, diesel 0.78, natural gas 0.42, solar+battery 0.045. Annual NOx (tonnes) uses g/kWh: grid 0.25, diesel 4.2, gas 0.35, solar 0.01. These are screening factors, not a NERC emissions inventory.",
      "Aquifer Stress Index = clamp(site water-stress × 0.35 + draw pressure × groundwater share + density pressure + heat pressure + cooling pressure, 0, 100). Private borehole share = 1.0. Municipal share = 0.59, using the FAO groundwater-demand fraction as a national proxy. Reclaimed share = 0.15.",
      "Civic Backlash Risk combines aquifer stress, grid pressure, diesel share, population density, a Cape Town precedent uplift, and a Lagos borehole uplift. The SAHRC 2026 inquiry is the rights benchmark, not a numeric Nigerian index.",
      "Right to Build Score starts at 100 and applies the itemized deltas shown after a run. Pass threshold is 70.",
      "Auto-Select scores three candidates on lower water stress, lower modeled density, higher Global Solar Atlas GHI, and whether the pin sits outside the Lagos screening box. The highest total wins. Ties keep the first sorted site.",
    ],
  },
  {
    title: "NERC grid baseline",
    body: [
      "P.1.0 uses 4,274 MW as the fixed Nigeria grid screening denominator because that is the product baseline for this release.",
      "The exact 4,274 MW figure was not verified as a 2026 NERC available-capacity statistic. The closest verified match is NERC’s January 2024 operational factsheet, reported as average hourly generation of 4,274.80 MWh/h, with average available capacity of 4,459.41 MW that month.",
      "Verified 2026 NERC figures differ by month. Examples: February 2026 factsheet, average available capacity 4,384 MW; April 2026, 4,286 MW; 2026 Q2 quarterly report, average available generation capacity 4,454.17 MW; October 2026 factsheet, 4,744 MW. The NERC factsheet index also lists a November 2026 average available capacity of 4,077 MW.",
      "Because the monthly series moves, the 4,274 MW constant is labeled as the P.1.0 screening baseline, not as a live grid reading.",
    ],
  },
  {
    title: "FAO groundwater reliance",
    body: [
      "FAO AQUASTAT Country Profile – Nigeria (2016) states: “About 41 percent of the water demand is expected to be met from surface water source and 59 percent from groundwater source.”",
      "A FAO document dated 2026 that restates the 59 percent figure was not located. Climate Scorecard, 23 June 2026, repeats that approximately 59 percent of freshwater abstractions come from groundwater and cites FAO AQUASTAT.",
      "P.1.0 therefore treats 59 percent as a CITED BASELINE from the 2016 FAO profile, not as a 2026 FAO update.",
    ],
  },
  {
    title: "World Bank / ESMAP solar",
    body: [
      "Site solar values are long-term annual GHI and PVOUT from the Global Solar Atlas API (Solargis, for the World Bank Group, funded by ESMAP), data version 2.2.68, updated 1 April 2026, queried at each screening coordinate on 13 December 2026.",
      "These are coordinate-level climate averages. They are not parcel measurements and they are not a plant-design yield study.",
    ],
  },
  {
    title: "LASWARCO / EMPL 2017",
    body: [
      "Lagos State Environmental Management and Protection Law 2017. Section 313(1) sets LASWARCO’s powers, including regulating water abstraction and activities that affect groundwater quality. Section 312(1)(xvii)–(xviii) covers approval of groundwater abstraction and regulation of borehole sinking and operation.",
      "Leadership reported in December 2024 that LASWARCO relies on EMPL 2017 s. 313(1)(h)–(i) for abstraction and supply regulation. P.1.0 cites those sections as the filing context. It does not decide whether a specific borehole needs a licence.",
      "The Lagos screening box used to apply LASWARCO checks is a modeled bounding box, not an official cadastral boundary.",
    ],
  },
  {
    title: "Nigeria EIA Act",
    body: [
      "Environmental Impact Assessment Act, Cap. E12, Laws of the Federation of Nigeria 2004, originally Decree No. 86 of 1992, commenced 10 December 1992. Section 2 requires prior consideration of environmental effects and an assessment where a project is likely to significantly affect the environment.",
      "The Federal Ministry of Environment EIA Division describes its mandate as implementing EIA Act No. 86 of 1992.",
      "The 5 MW screening trigger used in P.1.0 is a modeled convenience. The Act text reviewed for this build does not publish a data-centre megawatt schedule.",
    ],
  },
  {
    title: "Electricity Act 2023 s. 63",
    body: [
      "Section 63(1) restricts unlicensed generation, excluding captive generation. Section 63(2)(a) allows generation not exceeding 1 MW in aggregate at a site without a licence, or such other capacity as the Commission may determine.",
      "NERC publishes a captive-power permit route and lists EIA approval among captive-permit application requirements. P.1.0 flags on-site generation above 1 MW as a permit-path item. It does not determine the licence a specific project must hold.",
      "The statutory text was checked against a public reprint of Electricity Act 2023 s. 63. The official gazette PDF was not opened in this build.",
    ],
  },
  {
    title: "Green AI Policy Framework",
    body: [
      "No enacted Nigerian statute or regulation titled “Green AI Policy Framework” was verified for this build.",
      "Closest official text located: NITDA National Artificial Intelligence Strategy, 19 September 2025. It calls for AI clusters powered by clean or sustainable energy and for keeping dependence on the national grid below 50 percent of the power needed for each cluster.",
      "University of Ilorin Millennium Fellows are described by UN Academic Impact in 2026 as building what they call a green AI policy framework. That is a student fellowship project, not an enacted government framework.",
      "P.1.0 therefore labels Green AI checks as a modeled screening analogue. The numeric gates (PUE, diesel share, solar share) are product assumptions.",
    ],
  },
  {
    title: "SAHRC 2026",
    body: [
      "The South African Human Rights Commission opened a 2026 investigation into data-centre expansion, including electricity, water, and community impacts. Business Day, 12 December 2026, reported that the commission was considering subpoenas for outstanding government information.",
      "Foxglove’s August 2026 submission states that Housing Assembly and Foxglove objected in April 2026 to Equinix’s proposed King Air Industria facilities in Cape Town, and that the Municipal Planning Tribunal approved the application on 14 July 2026 despite missing water and electricity figures.",
      "P.1.0 uses that sequence as a civic-risk precedent. The Cape Town pin is a city-centre benchmark, not a surveyed Equinix parcel. South African household-equivalent figures in those submissions are not reused as Nigerian household counts.",
    ],
  },
  {
    title: "BusinessDay and facility notes",
    body: [
      "BusinessDay, 29 November 2026, “INFRAGORA picks Lagos Free Zone as site for $1bn data center”: Lagos Free Zone named as the first AFRIDATA site; up to 100 MW across Lagos Free Zone and Asaba; dedicated independent power of up to 200 MW discussed by the companies.",
      "BusinessDay, 2 February 2026, reports Airtel’s 38 MW Nxtra facility at Eko Atlantic. Airtel Africa’s data-centre page also states the 38 MW Eko Atlantic facility.",
      "MTN Nigeria, 4 July 2025, states a 9 MW Ikeja data centre, with Phase 1 at 4.5 MW.",
      "NSIA, 19 May 2026, states the Kasi Lekki campus is designed to scale to about 100 MW, with hybrid gas, solar, and battery, and a PUE target of ≤1.6.",
      "Default facility parameters in the app are modeled screening cases so the product can be exercised. They are not disclosed designs, except where a cited source states a public target such as Kasi’s PUE ≤1.6.",
    ],
  },
  {
    title: "Coordinates, density, and water stress",
    body: [
      "Preset coordinates are the P.1.0 screening pins named in the product brief. Public gazetteers differ slightly for Lagos Free Zone, Eko Atlantic, and the Kasi Lekki campus. Those differences are noted on each site and are not treated as survey errors to be silently overwritten.",
      "Population density and water-stress index values on each site card are modeled screening indices for relative comparison. They are not census counts and they are not a published local water-stress atlas extract.",
      "Auto-Select candidate pins for Kano Solar Industrial Zone, Ogun Industrial Corridor, and Abuja Periphery are illustrative screening locations, not announced awards.",
    ],
  },
  {
    title: "Live services and map tiles",
    body: [
      "Temperature and humidity come from the keyless Open-Meteo forecast API at the selected coordinate. If the request fails, the engine uses 28°C and 75% humidity and badges the weather term as modeled.",
      "Basemap tiles are Esri World Imagery: https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}. Attribution: Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community.",
      "Country, state, and place labels, plus administrative boundaries, come from the keyless Esri World Boundaries and Places reference tiles: https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}. Attribution: Esri, HERE, Garmin, © OpenStreetMap contributors, and the GIS user community. Those labels are third-party cartography, not a field survey. The map keeps zoom 15 reference tiles and scales them at the ground camera, because some Nigerian zoom-16 label tiles are blank.",
      "Building outlines and extruded buildings come from the keyless OpenFreeMap planet tiles, https://tiles.openfreemap.org/planet, built from OpenStreetMap. Attribution: © OpenFreeMap © OpenStreetMap contributors. Where OpenStreetMap has a render height, that height is used. Where it does not, the extrusion uses a modeled 6 m screening height. The extrusion is a reading aid, not a measured building model.",
      "From zoom 10, local city, town, village, suburb, and neighbourhood names are also drawn from the OpenFreeMap place layer so a ground view can still name the place when a label tile is sparse. From zoom 13, road names from the same OpenFreeMap tiles are drawn along the road. State and region names come from the Esri reference tiles, so they are not drawn a second time from OpenFreeMap. These names are third-party map data.",
      "No paid API key is required. Mapbox and MapTiler keys are not used.",
    ],
  },
  {
    title: "Map overlays",
    body: [
      "Facility footprint is a square whose area is max(8,000 m², total power MW × 800 m²). That area rule is modeled.",
      "Aquifer rings are three circles scaled by the aquifer stress index. Emissions dispersion is a local ellipse stretched on a 225° bearing and sized so it remains visible in the ground view. Both geometries are visual screening aids, not plume or drawdown models.",
      "Colour follows severity: low, moderate, or high, derived from the Right to Build Score and aquifer index.",
    ],
  },
];
