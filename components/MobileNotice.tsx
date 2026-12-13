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

function restoreWorkspaceFocus(previous: HTMLElement | null) {
  const main = document.querySelector("main");
  if (previous && previous !== document.body && previous.isConnected && main?.contains(previous)) {
    previous.focus({ preventScroll: true });
    if (document.activeElement === previous) return;
  }
  const next = main?.querySelector<HTMLElement>(
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
  );
  next?.focus({ preventScroll: true });
}

export default function MobileNotice() {
  const [ready, setReady] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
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
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    workspace?.setAttribute("inert", "");
    if (cardRef.current) cardRef.current.scrollTop = 0;
    const overlay = dialogRef.current;
    if (overlay) overlay.scrollTop = 0;
    dialogRef.current?.focus({ preventScroll: true });

    const scrollCard = (event: KeyboardEvent) => {
      const card = cardRef.current;
      if (!card) return;
      const page = Math.max(40, card.clientHeight - 24);
      if (event.key === "ArrowDown") card.scrollTop += 48;
      else if (event.key === "ArrowUp") card.scrollTop -= 48;
      else if (event.key === "PageDown") card.scrollTop += page;
      else if (event.key === "PageUp") card.scrollTop -= page;
      else if (event.key === "Home") card.scrollTop = 0;
      else if (event.key === "End") card.scrollTop = card.scrollHeight;
      else return false;
      return true;
    };

    const keepFocus = (event: KeyboardEvent) => {
      const dialog = dialogRef.current;
      const card = cardRef.current;
      const button = continueRef.current;
      if (!dialog || !card || !button) return;

      if (event.key === "Tab") {
        event.preventDefault();
        const order: HTMLElement[] = [dialog, card, button];
        const index = order.indexOf(document.activeElement as HTMLElement);
        const next = event.shiftKey
          ? order[(index <= 0 ? order.length : index) - 1]
          : order[(index + 1) % order.length];
        next.focus({ preventScroll: true });
        if (next === button) button.scrollIntoView({ block: "nearest" });
        return;
      }

      const scrollKeys = event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "PageDown" || event.key === "PageUp" || event.key === "Home" || event.key === "End";
      const spaceScrolls = event.key === " " && document.activeElement !== button;
      if (!scrollKeys && !spaceScrolls) return;
      if (spaceScrolls) {
        card.scrollTop += event.shiftKey ? -Math.max(40, card.clientHeight - 24) : Math.max(40, card.clientHeight - 24);
        event.preventDefault();
        return;
      }
      if (scrollCard(event)) event.preventDefault();
    };

    window.addEventListener("keydown", keepFocus);
    return () => {
      workspace?.removeAttribute("inert");
      window.removeEventListener("keydown", keepFocus);
      restoreWorkspaceFocus(previous);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      ref={dialogRef}
      className="mobile-notice"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-notice-copy"
      tabIndex={-1}
    >
      <div ref={cardRef} className="mobile-notice-card" tabIndex={0}>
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
