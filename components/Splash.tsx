"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import Image from "next/image";

const HOLD_MS = 1800;
const FADE_MS = 420;

type SplashPhase = "visible" | "fading" | "gone";

type SplashBoot = {
  dismissed: boolean;
  gone: boolean;
  dismiss: () => void;
};

function bootState(): SplashBoot | null {
  if (typeof window === "undefined") return null;
  return (window as Window & { __eddenSplash?: SplashBoot }).__eddenSplash ?? null;
}

function phaseFromBoot(): SplashPhase {
  const boot = bootState();
  if (!boot) return "visible";
  if (boot.gone) return "gone";
  if (boot.dismissed) return "fading";
  return "visible";
}

export default function Splash() {
  const [phase, setPhase] = useState<SplashPhase>("visible");

  useLayoutEffect(() => {
    setPhase(phaseFromBoot());
    const sync = () => setPhase(phaseFromBoot());
    window.addEventListener("edden-splash-gone", sync);
    window.addEventListener("edden-splash-dismiss", sync);
    return () => {
      window.removeEventListener("edden-splash-gone", sync);
      window.removeEventListener("edden-splash-dismiss", sync);
    };
  }, []);

  useEffect(() => {
    if (phase !== "visible") return;
    const hold = window.setTimeout(() => {
      const boot = bootState();
      if (boot) boot.dismiss();
      else setPhase((current) => (current === "visible" ? "fading" : current));
    }, HOLD_MS);
    return () => window.clearTimeout(hold);
  }, [phase]);

  useEffect(() => {
    if (phase !== "fading") return;
    if (bootState()) return;
    const done = window.setTimeout(() => setPhase("gone"), FADE_MS);
    return () => window.clearTimeout(done);
  }, [phase]);

  useEffect(() => {
    if (phase === "gone") return;
    const dismiss = () => {
      const boot = bootState();
      if (boot) {
        boot.dismiss();
        return;
      }
      setPhase((current) => (current === "gone" ? current : "fading"));
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  if (phase === "gone") return null;

  return (
    <div
      id="edden-splash"
      className={`splash-screen ${phase === "fading" ? "splash-screen-fade" : ""}`}
      role="presentation"
      suppressHydrationWarning
      onClick={() => {
        const boot = bootState();
        if (boot) boot.dismiss();
        else setPhase("fading");
      }}
    >
      <div className="splash-mark">
        <div className="splash-logo-wrap">
          <Image
            src="/edden-logo.png"
            alt="Edden"
            width={945}
            height={647}
            unoptimized
            priority
            className="splash-logo"
          />
        </div>
        <p className="splash-eyebrow">D2S PLATFORM P.1.0</p>
        <p className="splash-motto">Govern the change, shape the future.</p>
      </div>
    </div>
  );
}
