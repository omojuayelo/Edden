"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { X } from "lucide-react";

export type TourStep = 1 | 2 | 3 | 4 | 5;

type DockBox = {
  top: number;
  left: number;
  width: number;
};

const STEPS: { title: string; body: string }[] = [
  {
    title: "Pick a Site (or Auto-Select)",
    body: "Explore the 3D Africa globe, pick a real Nigerian data center preset (like Lagos Free Zone, Lekki, Ikeja, or Asaba), or click Auto-Select to find the lowest-disruption site.",
  },
  {
    title: "Live Weather & Facility Specs",
    body: "Live temperature and humidity load automatically from Open-Meteo for your coordinates. Adjust power, cooling, and water parameters—or upload a JSON/CSV spec.",
  },
  {
    title: "Right-to-Build Score & Impact",
    body: "Run an assessment to see a deterministic, auditable 0–100 Right-to-Build Score, 3D map overlays, and human-scale community impacts.",
  },
  {
    title: "Threshold Gate & Green Redesign",
    body: "Scores under 70 explain exact failure reasons and let you preview a one-click Green Redesign. Scores of 70+ unlock the EIA/LASWARCO pre-filing checklist and printable Feasibility Brief.",
  },
  {
    title: "Sources & Honest Limitations",
    body: "Only weather is live today; grid, aquifer, and emissions metrics rely on cited public baselines (NERC, World Bank/ESMAP, FAO, LASWARCO) as a pre-construction screening prototype. Open Sources & Limitations anytime to inspect every source.",
  },
];

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

function rectOf(el: Element | null): DOMRect | null {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return null;
  return rect;
}

function intersectionArea(a: DOMRect, b: DOMRect): number {
  const width = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
  const height = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  return width * height;
}

function boxRect(box: DockBox, height: number): DOMRect {
  return new DOMRect(box.left, box.top, box.width, height);
}

function measureHeight(card: HTMLElement, width: number): number {
  const previous = card.style.width;
  card.style.width = `${width}px`;
  const height = card.offsetHeight;
  card.style.width = previous;
  return height;
}

function chooseDock(card: HTMLElement): DockBox {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = 16;
  const gap = 8;
  const fullWidth = Math.min(416, vw - margin * 2);
  const header = rectOf(document.querySelector("main > header"));
  const site = rectOf(document.querySelector('[data-tour-target="site"]'));
  const facility = rectOf(document.querySelector('[data-tour-target="facility"]'));
  const gate = rectOf(document.querySelector("[data-threshold-gate]"));
  const blockers = [header, site, facility, gate].filter((rect): rect is DOMRect => Boolean(rect));
  const controls = [...document.querySelectorAll("button, select, input, textarea, a[href]")].filter(
    (el) => !el.closest("#guided-tour-card"),
  );

  const sideLimit = (side: "left" | "right") => {
    const edges = [site, facility, gate].filter((rect): rect is DOMRect => Boolean(rect));
    if (side === "left") {
      const boundary = edges
        .map((rect) => rect.left)
        .filter((left) => left > vw * 0.28)
        .sort((a, b) => a - b)[0];
      const maxRight = boundary ? boundary - gap : vw - margin;
      return Math.min(fullWidth, Math.max(220, maxRight - margin));
    }
    const boundary = edges
      .map((rect) => rect.right)
      .filter((right) => right < vw * 0.72)
      .sort((a, b) => b - a)[0];
    const minLeft = boundary ? boundary + gap : margin;
    return Math.min(fullWidth, Math.max(220, vw - margin - minLeft));
  };

  const candidates: { box: DockBox; height: number }[] = [];
  const add = (left: number, top: number, width: number) => {
    const height = measureHeight(card, width);
    candidates.push({
      box: { left: Math.round(left), top: Math.round(top), width: Math.round(width) },
      height,
    });
  };

  const bottomTop = (height: number) => vh - margin - height;
  add((vw - fullWidth) / 2, bottomTop(measureHeight(card, fullWidth)), fullWidth);
  const headerBottom = header ? header.bottom + gap : 76;
  add((vw - fullWidth) / 2, headerBottom, fullWidth);

  const leftWidth = sideLimit("left");
  add(margin, bottomTop(measureHeight(card, leftWidth)), leftWidth);
  const rightWidth = sideLimit("right");
  add(vw - margin - rightWidth, bottomTop(measureHeight(card, rightWidth)), rightWidth);

  const score = (box: DockBox, height: number) => {
    const rect = boxRect(box, height);
    let covered = 0;
    for (const control of controls) {
      const controlRect = rectOf(control);
      if (controlRect && intersectionArea(rect, controlRect) > 0) covered += 1;
    }
    let area = 0;
    for (const blocker of blockers) area += intersectionArea(rect, blocker);
    return { covered, area };
  };

  let best = candidates[0];
  let bestScore = score(best.box, best.height);
  for (const candidate of candidates.slice(1)) {
    const next = score(candidate.box, candidate.height);
    if (next.covered < bestScore.covered || (next.covered === bestScore.covered && next.area < bestScore.area)) {
      best = candidate;
      bestScore = next;
    }
  }

  if (bestScore.covered > 0) {
    const height = measureHeight(card, fullWidth);
    const minTop = Math.ceil((header?.bottom ?? 72) + gap);
    const maxTop = vh - margin - height;
    for (let top = minTop; top <= maxTop; top += 8) {
      for (let left = margin; left <= vw - margin - fullWidth; left += 12) {
        const box = { top, left, width: fullWidth };
        const next = score(box, height);
        if (next.covered < bestScore.covered || (next.covered === bestScore.covered && next.area < bestScore.area)) {
          best = { box, height };
          bestScore = next;
        }
      }
    }
  }
  return best.box;
}

export default function GuidedTour({
  open,
  onClose,
  onStepChange,
  liftAboveGate,
  sourcesOpen,
}: {
  open: boolean;
  onClose: () => void;
  onStepChange: (step: TourStep) => void;
  liftAboveGate: boolean;
  sourcesOpen: boolean;
}) {
  const [step, setStep] = useState<TourStep>(1);
  const [wasOpen, setWasOpen] = useState(false);
  const [dock, setDock] = useState<DockBox | null>(null);

  if (open && !wasOpen) {
    setWasOpen(true);
    setStep(1);
  } else if (!open && wasOpen) {
    setWasOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    onStepChange(1);
  }, [open, onStepChange]);

  useLayoutEffect(() => {
    if (!open) return;
    const card = document.getElementById("guided-tour-card");
    if (!card) return;

    const place = () => {
      const next = chooseDock(card);
      setDock((current) =>
        current && current.top === next.top && current.left === next.left && current.width === next.width
          ? current
          : next,
      );
    };

    place();
    const main = document.querySelector("main");
    const resize = new ResizeObserver(place);
    resize.observe(document.documentElement);
    if (main) {
      for (const child of main.children) resize.observe(child);
    }
    const mutation = new MutationObserver(() => {
      if (main) {
        for (const child of main.children) resize.observe(child);
      }
      place();
    });
    if (main) mutation.observe(main, { childList: true });
    window.addEventListener("resize", place);
    return () => {
      resize.disconnect();
      mutation.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [open, step, liftAboveGate, sourcesOpen]);

  useEffect(() => {
    if (!open || sourcesOpen) return;

    const go = (next: TourStep) => {
      setStep(next);
      onStepChange(next);
    };

    const onKey = (event: KeyboardEvent) => {
      const typing = isTypingTarget(event.target) || isTypingTarget(document.activeElement);
      if (event.key === "Escape") {
        if (typing) return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (typing) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        event.stopPropagation();
        if (step >= 5) onClose();
        else go((step + 1) as TourStep);
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        event.stopPropagation();
        if (step > 1) go((step - 1) as TourStep);
      }
    };

    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, onClose, onStepChange, sourcesOpen, step]);

  if (!open) return null;

  const copy = STEPS[step - 1];
  const last = step === 5;
  const width = dock?.width ?? Math.min(416, typeof window === "undefined" ? 416 : window.innerWidth - 32);
  const left = dock?.left ?? Math.max(16, (typeof window === "undefined" ? width : window.innerWidth - width) / 2);
  const top =
    dock?.top ??
    Math.max(16, (typeof window === "undefined" ? 720 : window.innerHeight) - 16 - 188);

  const move = (next: TourStep) => {
    setStep(next);
    onStepChange(next);
  };

  return (
    <div
      className="pointer-events-none absolute z-[36]"
      style={{ top, left, width }}
    >
      <div
        id="guided-tour-card"
        role="dialog"
        aria-modal="false"
        aria-labelledby="guided-tour-title"
        aria-describedby="guided-tour-body"
        className="guided-tour-card glass-panel pointer-events-none w-full p-3.5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="inline-flex rounded-full border border-emerald-300/30 bg-emerald-400/10 px-2 py-0.5 font-mono text-[10px] tracking-[0.14em] text-emerald-100">
              STEP {step} OF 5
            </p>
            <h2 id="guided-tour-title" className="mt-2 text-sm font-medium text-slate-50">
              {copy.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pointer-events-auto rounded-md p-1 text-slate-300 hover:bg-white/10"
            aria-label="Close guided tour"
          >
            <X size={16} />
          </button>
        </div>
        <p id="guided-tour-body" className="mt-2 text-[13px] leading-5 text-slate-300">
          {copy.body}
        </p>
        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {STEPS.map((_, index) => {
              const n = (index + 1) as TourStep;
              return (
                <span
                  key={n}
                  className={`h-1.5 w-1.5 rounded-full ${
                    n === step ? "bg-emerald-300" : "bg-slate-500/70"
                  }`}
                />
              );
            })}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => move((step - 1) as TourStep)}
              disabled={step === 1}
              className="pointer-events-auto rounded-md border border-white/12 px-2.5 py-1 text-xs text-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => {
                if (last) onClose();
                else move((step + 1) as TourStep);
              }}
              className="pointer-events-auto rounded-md bg-emerald-300/90 px-2.5 py-1 text-xs font-medium text-slate-950"
            >
              {last ? "Finish" : "Next"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
