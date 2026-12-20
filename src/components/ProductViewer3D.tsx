"use client";

import type * as T from "three";
import { useEffect, useRef, useState } from "react";

/**
 * An interactive 3D model for a product page. Each category has its own model:
 * a colour cube for LUTs, sliders for presets, glowing orbs for overlays, an equaliser for sound, stacked frames for templates.
 * Drag to rotate (with momentum). It idles slowly, pauses off screen and shows a message without WebGL.
 */
export default function ProductViewer3D({ kind }: { kind: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let stop = () => {};
    let dead = false;

    (async () => {
      try {
        const THREE = await import("three");
        const { RoundedBoxGeometry } = await import("three/examples/jsm/geometries/RoundedBoxGeometry.js");
        if (dead) return;
        const YELLOW = 0xffd60a, ORANGE = 0xff6a00, WHITE = 0xffffff;

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.domElement.setAttribute("aria-hidden", "true");
        el.appendChild(renderer.domElement);
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
        camera.position.set(0, 1.5, 9.8); camera.lookAt(0, -0.15, 0);
        scene.add(new THREE.AmbientLight(0xffffff, 0.9));
        const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-3, 5, 5); scene.add(key);
        const warm = new THREE.PointLight(ORANGE, 55, 20); warm.position.set(4, -1, 3); scene.add(warm);
        const rim = new THREE.PointLight(YELLOW, 40, 20); rim.position.set(-4, 2, -3); scene.add(rim);

        const std = (color: number, o: T.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.25, ...o });
        const world = new THREE.Group(); scene.add(world);
        const model = new THREE.Group(); model.position.y = 0.35; world.add(model);

        // Platform.
        const plat = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.75, 0.16, 64), std(0x151515, { metalness: 0.6, roughness: 0.4 })); plat.position.y = -1.95; world.add(plat);
        const platRing = new THREE.Mesh(new THREE.TorusGeometry(2.62, 0.03, 8, 128), new THREE.MeshBasicMaterial({ color: YELLOW })); platRing.rotation.x = Math.PI / 2; platRing.position.y = -1.87; world.add(platRing);
        const platRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.012, 8, 128), new THREE.MeshBasicMaterial({ color: ORANGE })); platRing2.rotation.x = Math.PI / 2; platRing2.position.y = -1.86; world.add(platRing2);

        let update: (t: number) => void = () => {};
        const dummy = new THREE.Object3D();

        if (kind === "luts") {
          // A colour cube: this is what a 3D LUT is, a lattice of colours.
          const n = 5, geo = new THREE.BoxGeometry(0.36, 0.36, 0.36);
          const inst = new THREE.InstancedMesh(geo, std(WHITE, { roughness: 0.3 }), n * n * n);
          const col = new THREE.Color(); let k = 0;
          for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let l = 0; l < n; l++) {
            col.setRGB(Math.min(1, (i / (n - 1)) * 1.05 + 0.04), j / (n - 1), (l / (n - 1)) * 0.9 + 0.02, THREE.SRGBColorSpace); inst.setColorAt(k++, col);
          }
          model.add(inst);
          update = (t) => {
            let q = 0;
            for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let l = 0; l < n; l++) {
              dummy.position.set((i - 2) * 0.5, (j - 2) * 0.5, (l - 2) * 0.5);
              dummy.scale.setScalar(0.72 + 0.28 * Math.sin(t * 2 + (i + j + l) * 0.8)); dummy.updateMatrix(); inst.setMatrixAt(q++, dummy.matrix);
            }
            inst.instanceMatrix.needsUpdate = true;
          };
        } else if (kind === "presets") {
          const knobs: T.Mesh[] = [];
          for (let i = 0; i < 5; i++) {
            const x = (i - 2) * 0.8;
            const track = new THREE.Mesh(new THREE.BoxGeometry(0.07, 3.1, 0.07), std(0x3a3a3a)); track.position.set(x, 0, 0); model.add(track);
            const knob = new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 24), std(i % 2 ? ORANGE : YELLOW, { emissive: i % 2 ? ORANGE : YELLOW, emissiveIntensity: 0.5 }));
            knob.position.x = x; model.add(knob); knobs.push(knob);
            const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.12), std(WHITE)); cap.position.set(x, -1.62, 0); model.add(cap);
          }
          update = (t) => knobs.forEach((k, i) => { k.position.y = Math.sin(t * 1.2 + i * 1.7) * 1.1; });
        } else if (kind === "overlays") {
          const orbs: T.Mesh[] = [];
          [[-0.6, 0.3, ORANGE], [0.5, -0.1, YELLOW], [0.05, 0.7, WHITE]].forEach(([x, y, c], i) => {
            const m = new THREE.Mesh(new THREE.SphereGeometry(1.05 - i * 0.12, 48, 32), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
            m.position.set(x, y, i * 0.2 - 0.2); model.add(m); orbs.push(m);
          });
          const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(1.9, 1), new THREE.MeshBasicMaterial({ color: WHITE, wireframe: true, transparent: true, opacity: 0.18 })); model.add(wire);
          update = (t) => { orbs.forEach((o, i) => o.scale.setScalar(1 + Math.sin(t * 1.5 + i * 2) * 0.12)); wire.rotation.y = t * 0.3; wire.rotation.x = t * 0.2; };
        } else if (kind === "sound") {
          const n = 23, geo = new THREE.BoxGeometry(0.14, 1, 0.14);
          const inst = new THREE.InstancedMesh(geo, std(WHITE, { emissive: 0x332200, emissiveIntensity: 0.6 }), n);
          const colA = new THREE.Color(YELLOW), colB = new THREE.Color(ORANGE), col = new THREE.Color();
          for (let i = 0; i < n; i++) inst.setColorAt(i, col.copy(colA).lerp(colB, Math.abs(i - 11) / 11));
          model.add(inst);
          update = (t) => {
            for (let i = 0; i < n; i++) {
              const h = 0.35 + Math.abs(Math.sin(t * 2.2 + i * 0.55)) * 2.2 * (0.55 + 0.45 * Math.cos((i - 11) * 0.18));
              dummy.position.set((i - 11) * 0.22, h / 2 - 1.2, 0); dummy.scale.set(1, h, 1); dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix);
            }
            inst.instanceMatrix.needsUpdate = true;
          };
        } else if (kind === "templates") {
          const frames: T.Group[] = [];
          const geo = new RoundedBoxGeometry(3.1, 1.9, 0.06, 3, 0.05), edge = new THREE.EdgesGeometry(geo);
          [0, 1, 2].forEach((i) => {
            const g = new THREE.Group();
            g.add(new THREE.Mesh(geo, std(i === 2 ? 0x1b1b1b : 0x111111, { transparent: true, opacity: i === 2 ? 1 : 0.8 })));
            g.add(new THREE.LineSegments(edge, new THREE.LineBasicMaterial({ color: [ORANGE, WHITE, YELLOW][i] })));
            if (i === 2) {
              const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.18, 0.04), std(WHITE, { emissive: WHITE, emissiveIntensity: 0.3 })); b1.position.set(-0.5, 0.1, 0.06);
              const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.12, 0.04), std(YELLOW, { emissive: YELLOW, emissiveIntensity: 0.6 })); b2.position.set(-0.85, -0.2, 0.06);
              g.add(b1, b2);
            }
            model.add(g); frames.push(g);
          });
          update = (t) => frames.forEach((f, i) => { f.position.z = (i - 1) * (0.7 + Math.sin(t * 1.1) * 0.25); f.position.y = Math.sin(t * 1.2 + i) * 0.08; f.rotation.z = (i - 1) * 0.05; });
        } else {
          const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.0, 0.32, 160, 24), std(YELLOW, { emissive: YELLOW, emissiveIntensity: 0.25 })); model.add(knot);
          update = (t) => { knot.rotation.x = t * 0.3; };
        }

        const size = () => {
          const w = el.clientWidth || 400, h = el.clientHeight || 400;
          renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
        };
        size();
        const ro = new ResizeObserver(size); ro.observe(el);

        const spin = { yaw: 0.5, pitch: 0.05, v: 0, dragging: false, x: 0, y: 0, last: 0 };
        const onDown = (e: PointerEvent) => { spin.dragging = true; spin.x = e.clientX; spin.y = e.clientY; spin.last = performance.now(); el.setPointerCapture(e.pointerId); el.classList.add("grabbing"); };
        const onMove = (e: PointerEvent) => {
          if (!spin.dragging) return;
          const dx = e.clientX - spin.x, dy = e.clientY - spin.y; spin.x = e.clientX; spin.y = e.clientY; spin.last = performance.now();
          spin.yaw += dx * 0.01; spin.v = dx * 0.01; spin.pitch = Math.max(-0.6, Math.min(0.6, spin.pitch + dy * 0.005));
        };
        const onUp = (e: PointerEvent) => { spin.dragging = false; spin.last = performance.now(); el.classList.remove("grabbing"); if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId); };
        el.addEventListener("pointerdown", onDown); el.addEventListener("pointermove", onMove); el.addEventListener("pointerup", onUp);

        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let visible = true, raf = 0;
        const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0 }); io.observe(el);
        const clock = new THREE.Clock();
        const frame = () => {
          const t = clock.getElapsedTime();
          const idle = performance.now() - spin.last > 2500;
          if (!spin.dragging) { spin.yaw += spin.v + (idle ? 0.004 : 0); spin.v *= 0.95; spin.pitch *= 0.985; }
          world.rotation.y = spin.yaw; world.rotation.x = spin.pitch;
          model.position.y = 0.35 + Math.sin(t * 1.1) * 0.08;
          platRing2.rotation.z = t * 0.4;
          update(t);
          renderer.render(scene, camera);
        };
        if (still) frame();
        else { const loop = () => { raf = requestAnimationFrame(loop); if (visible) frame(); }; loop(); }

        stop = () => {
          cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
          el.removeEventListener("pointerdown", onDown); el.removeEventListener("pointermove", onMove); el.removeEventListener("pointerup", onUp);
          scene.traverse((o) => {
            const m = o as T.Mesh;
            if (m.geometry) m.geometry.dispose();
            const mt = m.material as T.Material | T.Material[] | undefined;
            if (Array.isArray(mt)) mt.forEach((x) => x.dispose()); else mt?.dispose();
          });
          renderer.dispose(); renderer.domElement.remove();
        };
        if (dead) stop();
      } catch {
        if (!dead) setFailed(true);
      }
    })();

    return () => { dead = true; stop(); };
  }, [kind]);

  if (failed) return <div className="viewer-fallback">3D view is not supported in this browser.</div>;
  return <div ref={host} className="viewer-gl" role="img" aria-label="Interactive 3D model. Drag to rotate." />;
}
