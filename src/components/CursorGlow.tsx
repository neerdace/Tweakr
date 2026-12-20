"use client";

import { useEffect } from "react";

/** A soft yellow spotlight that follows the mouse across the page. Does nothing on touch screens. */
export default function CursorGlow() {
  useEffect(() => {
    if (window.matchMedia("(hover: none)").matches) return;
    const root = document.documentElement;
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { root.style.setProperty("--cx", `${e.clientX}px`); root.style.setProperty("--cy", `${e.clientY}px`); });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => { window.removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);
  return null;
}
