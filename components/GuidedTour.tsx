"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

export type TourStep = 1 | 2 | 3 | 4 | 5;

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

  useEffect(() => {
    if (!open || sourcesOpen) return;

    const go = (next: TourStep) => {
      setStep(next);
      onStepChange(next);
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (isTypingTarget(event.target)) return;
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

  const move = (next: TourStep) => {
    setStep(next);
    onStepChange(next);
  };

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 z-[36] flex justify-center px-4 ${
        liftAboveGate ? "top-[4.75rem]" : "bottom-4"
      }`}
    >
      <div
        id="guided-tour-card"
        role="dialog"
        aria-modal="false"
        aria-labelledby="guided-tour-title"
        aria-describedby="guided-tour-body"
        className={`guided-tour-card glass-panel pointer-events-auto w-[min(26rem,calc(100vw-2rem))] ${
          liftAboveGate ? "p-3" : "p-3.5"
        }`}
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
            className="rounded-md p-1 text-slate-300 hover:bg-white/10"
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
              className="rounded-md border border-white/12 px-2.5 py-1 text-xs text-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => {
                if (last) onClose();
                else move((step + 1) as TourStep);
              }}
              className="rounded-md bg-emerald-300/90 px-2.5 py-1 text-xs font-medium text-slate-950"
            >
              {last ? "Finish" : "Next"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
