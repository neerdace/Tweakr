"use client";

import { useState } from "react";
import ProductViewer3D from "./ProductViewer3D";

/** Switches between the interactive 3D model and the product's picture (children). */
export default function ProductMedia({ kind, hasImage, children }: { kind: string; hasImage: boolean; children: React.ReactNode }) {
  const [mode, setMode] = useState<"3d" | "img">(hasImage ? "img" : "3d");
  return (
    <div className="media">
      <div className="view-toggle" role="group" aria-label="Choose view">
        <button type="button" className={mode === "3d" ? "on" : ""} aria-pressed={mode === "3d"} onClick={() => setMode("3d")}>3D</button>
        <button type="button" className={mode === "img" ? "on" : ""} aria-pressed={mode === "img"} onClick={() => setMode("img")}>{hasImage ? "Preview" : "Art"}</button>
      </div>
      {mode === "3d" ? (
        <div className="pimg viewer"><ProductViewer3D kind={kind} /><i className="hud tl" /><i className="hud tr" /><i className="hud bl" /><i className="hud br" /><span className="hud-txt bot">DRAG TO ROTATE</span></div>
      ) : null}
      <div hidden={mode === "3d"}>{children}</div>
    </div>
  );
}
