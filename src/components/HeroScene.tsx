"use client";

import type * as T from "three";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Cat = { slug: string; name: string };

/**
 * The 3D hero, built with three.js: a glowing film reel, a strip of frames, an energy halo and a scrolling grid floor.
 * Interactive: drag to spin it (it keeps its momentum), hover a floating cube to see its category, click it to open that category.
 * It follows the pointer, pauses off screen, draws one still frame for reduced-motion users,
 * and quietly shows nothing if the browser has no WebGL.
 */
export default function HeroScene({ cats }: { cats: Cat[] }) {
  const box = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const go = useRef((slug: string) => router.push(`/shop?cat=${slug}`));
  go.current = (slug: string) => router.push(`/shop?cat=${slug}`);
  const catList = useRef(cats.slice(0, 6));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = box.current, tipEl = tip.current;
    if (!host || !tipEl) return;
    let stop = () => {};
    let dead = false;

    (async () => {
      try {
        const THREE = await import("three");
        const { RoundedBoxGeometry } = await import("three/examples/jsm/geometries/RoundedBoxGeometry.js");
        const { EffectComposer } = await import("three/examples/jsm/postprocessing/EffectComposer.js");
        const { RenderPass } = await import("three/examples/jsm/postprocessing/RenderPass.js");
        const { UnrealBloomPass } = await import("three/examples/jsm/postprocessing/UnrealBloomPass.js");
        const { OutputPass } = await import("three/examples/jsm/postprocessing/OutputPass.js");
        if (dead) return;

        const YELLOW = 0xffd60a, ORANGE = 0xff6a00, WHITE = 0xffffff, BLACK = 0x0a0a0a;
        const small = window.innerWidth < 700;
        const renderer = new THREE.WebGLRenderer({ antialias: !small, powerPreference: "high-performance" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
        renderer.setClearColor(0x000000, 1);
        renderer.domElement.setAttribute("aria-hidden", "true");
        host.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        scene.fog = new THREE.Fog(0x000000, 9, 24);
        const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);

        scene.add(new THREE.AmbientLight(0xffffff, 0.8));
        const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-4, 5, 6); scene.add(key);
        const warm = new THREE.PointLight(ORANGE, 70, 24); warm.position.set(5, -3, 4); scene.add(warm);
        const rim = new THREE.PointLight(YELLOW, 50, 22); rim.position.set(-5, 2, -3); scene.add(rim);

        const mat = (color: number, rough = 0.38, metal = 0.25) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
        const root = new THREE.Group(); scene.add(root);

        // Reel: a yellow disc with six real holes, orange hub, white rim rings.
        const R = 1.55, depth = 0.3;
        const shape = new THREE.Shape(); shape.absarc(0, 0, R, 0, Math.PI * 2, false);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2, h = new THREE.Path();
          h.absarc(Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0.31, 0, Math.PI * 2, true); shape.holes.push(h);
        }
        const hub = new THREE.Path(); hub.absarc(0, 0, 0.2, 0, Math.PI * 2, true); shape.holes.push(hub);
        const discGeo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 3, curveSegments: 56 });
        discGeo.translate(0, 0, -depth / 2);
        const reel = new THREE.Group(); reel.add(new THREE.Mesh(discGeo, mat(YELLOW, 0.32, 0.3)));
        for (const z of [depth / 2 + 0.05, -depth / 2 - 0.05]) {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(R - 0.04, 0.035, 12, 96), new THREE.MeshBasicMaterial({ color: WHITE })); ring.position.z = z; reel.add(ring);
          const hubRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.07, 16, 48), new THREE.MeshStandardMaterial({ color: ORANGE, emissive: ORANGE, emissiveIntensity: 0.6, roughness: 0.35 })); hubRing.position.z = z; reel.add(hubRing);
        }
        const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, depth + 0.5, 32), mat(BLACK, 0.5, 0.6)); axle.rotation.x = Math.PI / 2; reel.add(axle);
        root.add(reel);

        // Film strip.
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-3.1, -1.7, 0.6), new THREE.Vector3(-1.5, -2.1, 1.2), new THREE.Vector3(0.4, -1.7, 1.7),
          new THREE.Vector3(2.0, -0.7, 1.5), new THREE.Vector3(2.9, 0.8, 0.9), new THREE.Vector3(2.5, 2.1, 0.2),
        ]);
        const frameGeo = new THREE.BoxGeometry(0.62, 0.44, 0.04), edgeGeo = new THREE.EdgesGeometry(frameGeo);
        const N = 15, up = new THREE.Vector3(0, 0, 1);
        const frames: T.Group[] = [];
        for (let i = 0; i < N; i++) {
          const t = i / (N - 1), pos = curve.getPointAt(t), tan = curve.getTangentAt(t).normalize();
          const side = new THREE.Vector3().crossVectors(up, tan).normalize(), nrm = new THREE.Vector3().crossVectors(tan, side).normalize();
          const f = new THREE.Group();
          f.add(new THREE.Mesh(frameGeo, mat(i % 4 === 0 ? ORANGE : 0x161616, 0.5, 0.1)));
          f.add(new THREE.LineSegments(edgeGeo, new THREE.LineBasicMaterial({ color: i % 4 === 0 ? YELLOW : WHITE })));
          f.position.copy(pos); f.setRotationFromMatrix(new THREE.Matrix4().makeBasis(tan, side, nrm));
          root.add(f); frames.push(f);
        }

        // Energy halo: wireframe icosahedron and two thin rings.
        const halo = new THREE.Mesh(new THREE.IcosahedronGeometry(4.1, 1), new THREE.MeshBasicMaterial({ color: YELLOW, wireframe: true, transparent: true, opacity: 0.07 }));
        root.add(halo);
        const ringA = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.014, 8, 160), new THREE.MeshBasicMaterial({ color: ORANGE })); ringA.rotation.x = Math.PI / 2.3; root.add(ringA);
        const ringB = new THREE.Mesh(new THREE.TorusGeometry(3.95, 0.01, 8, 160), new THREE.MeshBasicMaterial({ color: WHITE, transparent: true, opacity: 0.55 })); ringB.rotation.set(Math.PI / 3, 0.6, 0); root.add(ringB);

        // Scrolling grid floor.
        const grid = new THREE.GridHelper(44, 44, ORANGE, 0x303030);
        (grid.material as T.LineBasicMaterial).transparent = true; (grid.material as T.LineBasicMaterial).opacity = 0.6;
        grid.position.y = -2.9; scene.add(grid);

        // Category cubes: hover for the name, click to open the category.
        const cubeGeo = new RoundedBoxGeometry(0.62, 0.62, 0.62, 4, 0.09), cubeEdge = new THREE.EdgesGeometry(cubeGeo);
        const palette = [YELLOW, ORANGE, WHITE, YELLOW, ORANGE, WHITE];
        const cubes = catList.current.map((c, i) => {
          const color = palette[i % palette.length];
          const m = new THREE.Mesh(cubeGeo, new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.2, emissive: color, emissiveIntensity: 0.22 }));
          m.add(new THREE.LineSegments(cubeEdge, new THREE.LineBasicMaterial({ color: WHITE })));
          root.add(m);
          return { m, cat: c, a0: (i / Math.max(1, catList.current.length)) * Math.PI * 2, s: 1 };
        });

        // Sparks.
        const pts = new Float32Array(220 * 3);
        for (let i = 0; i < 220; i++) { const r = 3 + Math.random() * 4; const a = Math.random() * Math.PI * 2, b = (Math.random() - 0.5) * 5; pts.set([Math.cos(a) * r, b, Math.sin(a) * r - 1], i * 3); }
        const sparkGeo = new THREE.BufferGeometry(); sparkGeo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
        const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: YELLOW, size: 0.055, transparent: true, opacity: 0.85 })); scene.add(sparks);

        // Post-processing: bloom makes the yellow and orange glow.
        const composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));
        const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), small ? 0.45 : 0.6, 0.55, 1.05);
        composer.addPass(bloom);
        composer.addPass(new OutputPass());

        let W = 400, H = 400;
        const size = () => {
          W = host.clientWidth || 400; H = host.clientHeight || 400;
          renderer.setSize(W, H, false); composer.setSize(W, H); camera.aspect = W / H; camera.updateProjectionMatrix();
        };
        size();
        const ro = new ResizeObserver(size); ro.observe(host);

        // Pointer: parallax, hover, drag with momentum, click.
        const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
        const spin = { yaw: 0, pitch: 0, vyaw: 0, dragging: false, lastX: 0, lastY: 0, moved: 0 };
        const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
        let hover = -1, inside = false, pressed = -1;
        const onWinMove = (e: PointerEvent) => { const r = host.getBoundingClientRect(); mouse.tx = ((e.clientX - r.left) / r.width - 0.5) * 2; mouse.ty = ((e.clientY - r.top) / r.height - 0.5) * 2; };
        const onMove = (e: PointerEvent) => {
          const r = host.getBoundingClientRect();
          ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
          inside = true;
          if (spin.dragging) {
            const dx = e.clientX - spin.lastX, dy = e.clientY - spin.lastY;
            spin.yaw += dx * 0.01; spin.vyaw = dx * 0.01; spin.pitch = Math.max(-0.7, Math.min(0.7, spin.pitch + dy * 0.006));
            spin.moved += Math.abs(dx) + Math.abs(dy); spin.lastX = e.clientX; spin.lastY = e.clientY;
          }
        };
        const onDown = (e: PointerEvent) => { pressed = hover; spin.dragging = true; spin.lastX = e.clientX; spin.lastY = e.clientY; spin.moved = 0; host.setPointerCapture(e.pointerId); host.classList.add("grabbing"); };
        const onUp = (e: PointerEvent) => {
          spin.dragging = false; host.classList.remove("grabbing");
          if (host.hasPointerCapture(e.pointerId)) host.releasePointerCapture(e.pointerId);
          if (spin.moved < 6 && pressed >= 0) go.current(cubes[pressed].cat.slug);
          pressed = -1;
        };
        const onLeave = () => { inside = false; hover = -1; };
        window.addEventListener("pointermove", onWinMove, { passive: true });
        host.addEventListener("pointermove", onMove);
        host.addEventListener("pointerdown", onDown);
        host.addEventListener("pointerup", onUp);
        host.addEventListener("pointerleave", onLeave);

        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let visible = true, raf = 0;
        const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0 }); io.observe(host);
        const clock = new THREE.Clock();
        const v = new THREE.Vector3();

        const frame = () => {
          const t = clock.getElapsedTime();
          const intro = Math.min(1, t / 1.6), ease = 1 - Math.pow(1 - intro, 3);
          camera.position.set(0, 0.1, 11.3 + (1 - ease) * 6); camera.lookAt(0, 0, 0);
          mouse.x += (mouse.tx - mouse.x) * 0.06; mouse.y += (mouse.ty - mouse.y) * 0.06;
          if (!spin.dragging) { spin.yaw += spin.vyaw; spin.vyaw *= 0.95; spin.pitch *= 0.97; }
          root.rotation.y = -0.55 + Math.sin(t * 0.35) * 0.22 + mouse.x * 0.4 + spin.yaw;
          root.rotation.x = 0.12 + mouse.y * 0.2 + spin.pitch;
          root.position.y = Math.sin(t * 0.9) * 0.12;
          reel.rotation.z -= 0.006 + Math.abs(spin.vyaw) * 1.6;
          halo.rotation.y = t * 0.08; halo.rotation.x = t * 0.05;
          ringA.rotation.z = t * 0.5; ringB.rotation.z = -t * 0.35;
          grid.position.z = (t * 0.7) % 1;
          frames.forEach((f, i) => { f.position.y += Math.sin(t * 1.4 + i * 0.5) * 0.0016; });
          sparks.rotation.y = t * 0.04;
          bloom.strength = (small ? 0.45 : 0.6) + Math.sin(t * 1.2) * 0.08;

          // Hover test.
          let h = -1;
          if (inside && !spin.dragging) { ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(cubes.map((c) => c.m), false)[0]; if (hit) h = cubes.findIndex((c) => c.m === hit.object); }
          hover = h;
          host.style.cursor = h >= 0 ? "pointer" : spin.dragging ? "grabbing" : "grab";

          cubes.forEach((c, i) => {
            const a = c.a0 + t * 0.2;
            c.m.position.set(Math.cos(a) * 3.5, Math.sin(t * 0.8 + i * 1.3) * 0.7 + (i % 2 ? 0.9 : -0.5), Math.sin(a) * 3.5);
            c.m.rotation.x = t * (0.4 + i * 0.07); c.m.rotation.y = t * (0.55 + i * 0.05);
            const target = i === h ? 1.45 : 1; c.s += (target - c.s) * 0.18; c.m.scale.setScalar(c.s);
            (c.m.material as T.MeshStandardMaterial).emissiveIntensity = i === h ? 1.3 : 0.22;
          });

          if (h >= 0) {
            cubes[h].m.getWorldPosition(v); v.project(camera);
            tipEl.textContent = `${cubes[h].cat.name} \u2192`;
            const tw = tipEl.offsetWidth || 120, px = Math.max(tw / 2 + 4, Math.min(W - tw / 2 - 4, (v.x * 0.5 + 0.5) * W));
            tipEl.style.transform = `translate(${px}px, ${(-v.y * 0.5 + 0.5) * H}px) translate(-50%, -150%)`;
            tipEl.hidden = false;
          } else tipEl.hidden = true;

          composer.render();
        };
        if (still) frame();
        else { const loop = () => { raf = requestAnimationFrame(loop); if (visible) frame(); }; loop(); }

        stop = () => {
          cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
          window.removeEventListener("pointermove", onWinMove);
          host.removeEventListener("pointermove", onMove); host.removeEventListener("pointerdown", onDown);
          host.removeEventListener("pointerup", onUp); host.removeEventListener("pointerleave", onLeave);
          scene.traverse((o) => {
            const m = o as T.Mesh;
            if (m.geometry) m.geometry.dispose();
            const mt = m.material as T.Material | T.Material[] | undefined;
            if (Array.isArray(mt)) mt.forEach((x) => x.dispose()); else mt?.dispose();
          });
          composer.dispose(); renderer.dispose(); renderer.domElement.remove();
        };
        if (dead) stop();
      } catch {
        if (!dead) setFailed(true);
      }
    })();

    return () => { dead = true; stop(); };
  }, []);

  if (failed) return null;
  return (
    <div className="scene" role="group" aria-label="Interactive 3D film reel. Drag to spin it. Each floating cube opens a category.">
      <div ref={box} className="scene-gl" />
      <div ref={tip} className="scene-tip" hidden />
      <i className="hud tl" /><i className="hud tr" /><i className="hud bl" /><i className="hud br" />
      <span className="hud-txt top">CUTBIN // ASSET CORE</span>
      <span className="hud-txt bot">DRAG TO SPIN &middot; CLICK A CUBE</span>
    </div>
  );
}
