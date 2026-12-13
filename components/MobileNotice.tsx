"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

type SplashBoot = {
  gone: boolean;
};

function splashGone() {
  if (typeof window === "undefined") return false;
  return Boolean((window as Window & { __eddenSplash?: SplashBoot }).__eddenSplash?.gone);
}

export default function MobileNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const maybeShow = () => {
      if (window.innerWidth < 768) setVisible(true);
    };
    if (splashGone()) {
      maybeShow();
      return;
    }
    window.addEventListener("edden-splash-gone", maybeShow);
    return () => window.removeEventListener("edden-splash-gone", maybeShow);
  }, []);

  if (!visible) return null;

  return (
    <div className="mobile-notice" role="dialog" aria-modal="true" aria-labelledby="mobile-notice-copy">
      <div className="mobile-notice-card">
        <div className="mobile-notice-logo">
          <Image
            src="/edden-logo.png"
            alt="Edden"
            width={945}
            height={647}
            unoptimized
            className="mobile-notice-logo-img"
          />
        </div>
        <p id="mobile-notice-copy">
          For the best experience with the 3D siting workspace and panels, open Edden D2S on a desktop or personal computer.
        </p>
        <button type="button" className="mobile-notice-continue" onClick={() => setVisible(false)}>
          Continue anyway
        </button>
      </div>
    </div>
  );
}
