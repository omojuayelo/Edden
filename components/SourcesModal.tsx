"use client";

import { X } from "lucide-react";
import { SOURCE_SECTIONS } from "@/data/sources";

interface SourcesModalProps {
  open: boolean;
  onClose: () => void;
}

export default function SourcesModal({ open, onClose }: SourcesModalProps) {
  if (!open) return null;

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sources-title"
        className="glass-panel flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
          <h2 id="sources-title" className="font-mono text-sm tracking-[0.18em] text-cyan-100">
            SOURCES & LIMITATIONS
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-300 hover:bg-white/10"
            aria-label="Close sources"
          >
            <X size={18} />
          </button>
        </div>
        <div className="space-y-5 overflow-y-auto px-5 py-4 text-sm leading-6 text-slate-200">
          {SOURCE_SECTIONS.map((section) => (
            <section key={section.title}>
              <h3 className="mb-2 font-mono text-xs tracking-[0.16em] text-amber-200">
                {section.title.toUpperCase()}
              </h3>
              <ul className="space-y-2">
                {section.body.map((paragraph) => (
                  <li key={paragraph}>{paragraph}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
