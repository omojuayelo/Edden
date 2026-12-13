"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

type SplashBoot = {
  gone: boolean;
};

function splashGone() {
  if (typeof window === "undefined") return false;
  return Boolean((window as Window & { __eddenSplash?: SplashBoot }).__eddenSplash?.gone);
}

export default function MobileNotice() {
  const [ready, setReady] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const continueRef = useRef<HTMLButtonElement | null>(null);
  const visible = ready && narrow && !dismissed;

  useEffect(() => {
    const syncWidth = () => setNarrow(window.innerWidth < 768);
    const markReady = () => {
      syncWidth();
      setReady(true);
    };
    syncWidth();
    window.addEventListener("resize", syncWidth);
    if (splashGone()) {
      markReady();
      return () => window.removeEventListener("resize", syncWidth);
    }
    window.addEventListener("edden-splash-gone", markReady);
    return () => {
      window.removeEventListener("resize", syncWidth);
      window.removeEventListener("edden-splash-gone", markReady);
    };
  }, []);

  useEffect(() => {
    if (!visible) return;
    const workspace = document.querySelector("main");
    workspace?.setAttribute("inert", "");
    continueRef.current?.focus();
    const keepFocus = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      event.preventDefault();
      continueRef.current?.focus();
    };
    window.addEventListener("keydown", keepFocus);
    return () => {
      workspace?.removeAttribute("inert");
      window.removeEventListener("keydown", keepFocus);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="mobile-notice" role="dialog" aria-modal="true" aria-labelledby="mobile-notice-copy">
      <div className="mobile-notice-card">
        <Image
          src="/edden-logo.png"
          alt="Edden"
          width={945}
          height={647}
          unoptimized
          className="mobile-notice-logo-img"
        />
        <p id="mobile-notice-copy">
          For the best experience with the 3D siting workspace and panels, open Edden D2S on a desktop or personal computer.
        </p>
        <button
          ref={continueRef}
          type="button"
          className="mobile-notice-continue"
          onClick={() => setDismissed(true)}
        >
          Continue anyway
        </button>
      </div>
    </div>
  );
}
