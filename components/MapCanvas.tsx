"use client";

import { useEffect, useImperativeHandle, useRef, forwardRef } from "react";
import {
  AttributionControl,
  Map,
  Marker,
  setWorkerUrl,
  type GeoJSONSource,
  type Map as MapLibreMap,
  type StyleSpecification,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { OverlayBundle } from "@/lib/overlays";
import { severityColor } from "@/lib/overlays";
import type { SimulationResult } from "@/lib/types";

export interface MapCanvasHandle {
  flyHome: () => void;
  flyToSite: (lng: number, lat: number) => void;
  setPin: (lng: number, lat: number) => void;
  clearPin: () => void;
  setOverlays: (bundle: OverlayBundle, severity: SimulationResult["severity"]) => void;
  clearOverlays: () => void;
  cancelPendingClick: () => void;
}

interface MapCanvasProps {
  onMapClick: (lng: number, lat: number) => void;
  onPointerMove: (lng: number, lat: number) => void;
}

const HOME = { center: [8.2, 9.2] as [number, number], zoom: 3.8, pitch: 28, bearing: 0 };

const STYLE: StyleSpecification = {
  version: 8 as const,
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: {
    esri: {
      type: "raster" as const,
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
      maxzoom: 19,
      attribution:
        "Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community",
    },
    places: {
      type: "raster" as const,
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
      // Zoom 16 tiles over several Nigerian pins are blank. Keep the last labeled level and scale it.
      maxzoom: 15,
      attribution: "Labels © Esri, HERE, Garmin, © OpenStreetMap contributors, and the GIS user community",
    },
    openfreemap: {
      type: "vector" as const,
      url: "https://tiles.openfreemap.org/planet",
      attribution: "© OpenFreeMap © OpenStreetMap contributors",
    },
  },
  layers: [
    { id: "esri", type: "raster" as const, source: "esri" },
    {
      id: "buildings-3d",
      type: "fill-extrusion" as const,
      source: "openfreemap",
      "source-layer": "building",
      minzoom: 14,
      filter: ["!=", ["get", "hide_3d"], true],
      paint: {
        "fill-extrusion-color": "#e7e5e4",
        "fill-extrusion-opacity": 0.62,
        "fill-extrusion-height": ["coalesce", ["get", "render_height"], 6],
        "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
      },
    },
    {
      id: "buildings-outline",
      type: "line" as const,
      source: "openfreemap",
      "source-layer": "building",
      minzoom: 14,
      paint: {
        "line-color": "#f8fafc",
        "line-width": 0.8,
        "line-opacity": 0.85,
      },
    },
    {
      id: "places",
      type: "raster" as const,
      source: "places",
      paint: { "raster-opacity": 0.95 },
    },
    {
      id: "local-places",
      type: "symbol" as const,
      source: "openfreemap",
      "source-layer": "place",
      minzoom: 10,
      filter: ["in", ["get", "class"], ["literal", ["city", "town", "village", "suburb", "neighbourhood"]]],
      layout: {
        "text-field": ["coalesce", ["get", "name:en"], ["get", "name"]],
        "text-font": ["Noto Sans Regular"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 10, 13, 15, 17],
        "text-padding": 4,
        "text-max-width": 8,
      },
      paint: {
        "text-color": "#f8fafc",
        "text-halo-color": "#020617",
        "text-halo-width": 1.4,
      },
    },
    {
      id: "road-names",
      type: "symbol",
      source: "openfreemap",
      "source-layer": "transportation_name",
      minzoom: 13,
      layout: {
        "symbol-placement": "line",
        "text-field": ["coalesce", ["get", "name:en"], ["get", "name"]],
        "text-font": ["Noto Sans Regular"],
        "text-size": 16,
        "text-max-angle": 30,
      },
      paint: {
        "text-color": "#f8fafc",
        "text-halo-color": "#020617",
        "text-halo-width": 1.3,
      },
    },
  ],
};

function emptyCollection(): GeoJSON.FeatureCollection {
  return { type: "FeatureCollection", features: [] };
}

const MapCanvas = forwardRef<MapCanvasHandle, MapCanvasProps>(function MapCanvas(
  { onMapClick, onPointerMove },
  ref,
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const pulseRef = useRef<number | null>(null);
  const clickRef = useRef(onMapClick);
  const moveRef = useRef(onPointerMove);
  const cancelClickRef = useRef<() => void>(() => {});
  const hudLockRef = useRef(false);
  const flySeqRef = useRef(0);
  clickRef.current = onMapClick;
  moveRef.current = onPointerMove;

  const emitHud = (lng: number, lat: number) => {
    moveRef.current(lng, lat);
  };

  const snapHudTo = (lng: number, lat: number) => {
    hudLockRef.current = true;
    emitHud(lng, lat);
  };

  const releaseHudLock = () => {
    hudLockRef.current = false;
    const map = mapRef.current;
    if (!map) return;
    const center = map.getCenter();
    emitHud(center.lng, center.lat);
  };

  const flyWithHudSnap = (
    lng: number,
    lat: number,
    options: { zoom: number; pitch: number; bearing: number; duration: number },
  ) => {
    const map = mapRef.current;
    if (!map) return;
    const seq = flySeqRef.current + 1;
    flySeqRef.current = seq;
    snapHudTo(lng, lat);
    // flyTo interrupts the current camera movement and delivers that movement's
    // moveend before this flight starts. Keep the snap until this flight ends.
    let started = false;
    const onStart = () => {
      if (seq !== flySeqRef.current) {
        map.off("movestart", onStart);
        map.off("moveend", onEnd);
        return;
      }
      started = true;
      map.off("movestart", onStart);
    };
    const onEnd = () => {
      if (seq !== flySeqRef.current) {
        map.off("moveend", onEnd);
        map.off("movestart", onStart);
        return;
      }
      if (!started) return;
      map.off("moveend", onEnd);
      releaseHudLock();
    };
    map.on("movestart", onStart);
    map.on("moveend", onEnd);
    map.flyTo({
      center: [lng, lat],
      zoom: options.zoom,
      pitch: options.pitch,
      bearing: options.bearing,
      duration: options.duration,
      essential: true,
    });
  };

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    setWorkerUrl("/maplibre-gl-worker.mjs");

    const map = new Map({
      container: containerRef.current,
      style: STYLE,
      center: HOME.center,
      zoom: HOME.zoom,
      pitch: HOME.pitch,
      bearing: HOME.bearing,
      attributionControl: false,
      maxPitch: 70,
    });
    map.addControl(new AttributionControl({ compact: true }), "bottom-right");
    mapRef.current = map;

    const stopPulse = () => {
      if (pulseRef.current !== null) {
        cancelAnimationFrame(pulseRef.current);
        pulseRef.current = null;
      }
    };

    map.on("load", () => {
      try {
        map.setProjection({ type: "globe" });
      } catch {
        // Globe is optional; pitch still gives a 3D ground view.
      }
      map.addSource("footprint", { type: "geojson", data: emptyCollection() });
      map.addSource("aquifer", { type: "geojson", data: emptyCollection() });
      map.addSource("emissions", { type: "geojson", data: emptyCollection() });
      map.addLayer({
        id: "emissions-fill",
        type: "fill",
        source: "emissions",
        paint: { "fill-color": "#f87171", "fill-opacity": 0.16 },
      });
      map.addLayer({
        id: "emissions-line",
        type: "line",
        source: "emissions",
        paint: { "line-color": "#f87171", "line-width": 1.2, "line-opacity": 0.8 },
      });
      map.addLayer({
        id: "aquifer-fill",
        type: "fill",
        source: "aquifer",
        paint: { "fill-color": "#38bdf8", "fill-opacity": 0.14 },
      });
      map.addLayer({
        id: "aquifer-line",
        type: "line",
        source: "aquifer",
        paint: { "line-color": "#7dd3fc", "line-width": 1.4, "line-opacity": 0.85 },
      });
      map.addLayer({
        id: "footprint-fill",
        type: "fill",
        source: "footprint",
        paint: { "fill-color": "#34d399", "fill-opacity": 0.28 },
      });
      map.addLayer({
        id: "footprint-line",
        type: "line",
        source: "footprint",
        paint: { "line-color": "#ecfdf5", "line-width": 2 },
      });
    });

    let clickTimer: number | null = null;
    const cancelPendingClick = () => {
      if (clickTimer !== null) {
        window.clearTimeout(clickTimer);
        clickTimer = null;
      }
    };
    cancelClickRef.current = cancelPendingClick;

    map.on("click", (event) => {
      cancelPendingClick();
      if (event.originalEvent.detail > 1) return;
      const { lng, lat } = event.lngLat;
      clickTimer = window.setTimeout(() => {
        clickTimer = null;
        clickRef.current(lng, lat);
      }, 500);
    });
    map.on("dblclick", () => {
      cancelPendingClick();
    });
    map.on("mousemove", (event) => {
      if (hudLockRef.current) return;
      emitHud(event.lngLat.lng, event.lngLat.lat);
    });
    map.on("move", () => {
      if (hudLockRef.current) return;
      const center = map.getCenter();
      emitHud(center.lng, center.lat);
    });

    return () => {
      cancelPendingClick();
      cancelClickRef.current = () => {};
      stopPulse();
      markerRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useImperativeHandle(ref, () => ({
    flyHome: () => {
      flyWithHudSnap(HOME.center[0], HOME.center[1], {
        zoom: HOME.zoom,
        pitch: HOME.pitch,
        bearing: HOME.bearing,
        duration: 1800,
      });
    },
    flyToSite: (lng, lat) => {
      flyWithHudSnap(lng, lat, {
        zoom: 15.5,
        pitch: 60,
        bearing: -20,
        duration: 2800,
      });
    },
    setPin: (lng, lat) => {
      const map = mapRef.current;
      if (!map) return;
      markerRef.current?.remove();
      const el = document.createElement("div");
      el.className = "edden-pin";
      markerRef.current = new Marker({ element: el }).setLngLat([lng, lat]).addTo(map);
    },
    clearPin: () => {
      markerRef.current?.remove();
      markerRef.current = null;
    },
    setOverlays: (bundle, severity) => {
      const map = mapRef.current;
      if (!map || !map.getSource("footprint")) return;
      const color = severityColor(severity);
      (map.getSource("footprint") as GeoJSONSource).setData(bundle.footprint);
      (map.getSource("aquifer") as GeoJSONSource).setData(bundle.aquifer);
      (map.getSource("emissions") as GeoJSONSource).setData(bundle.emissions);
      map.setPaintProperty("footprint-fill", "fill-color", color);
      map.setPaintProperty("emissions-fill", "fill-color", color);
      map.setPaintProperty("emissions-line", "line-color", color);
      if (pulseRef.current !== null) cancelAnimationFrame(pulseRef.current);
      const started = performance.now();
      const pulse = (now: number) => {
        const wave = 0.1 + 0.16 * (0.5 + 0.5 * Math.sin((now - started) / 420));
        if (map.getLayer("aquifer-fill")) {
          map.setPaintProperty("aquifer-fill", "fill-opacity", wave);
        }
        pulseRef.current = requestAnimationFrame(pulse);
      };
      pulseRef.current = requestAnimationFrame(pulse);
    },
    cancelPendingClick: () => {
      cancelClickRef.current();
    },
    clearOverlays: () => {
      const map = mapRef.current;
      if (!map) return;
      if (pulseRef.current !== null) {
        cancelAnimationFrame(pulseRef.current);
        pulseRef.current = null;
      }
      if (map.getSource("footprint")) {
        (map.getSource("footprint") as GeoJSONSource).setData(emptyCollection());
        (map.getSource("aquifer") as GeoJSONSource).setData(emptyCollection());
        (map.getSource("emissions") as GeoJSONSource).setData(emptyCollection());
      }
    },
  }));

  return <div ref={containerRef} className="absolute inset-0" />;
});

export default MapCanvas;
