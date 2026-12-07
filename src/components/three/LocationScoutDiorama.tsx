"use client";

import { MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { CATEGORY_META } from "@/lib/client/constants";
import type { BusinessCategory } from "@/lib/scoring/types";
import { buildStorefrontGroup, disposeObject3D } from "./storefrontGeometry";

const CLOTH_COLORS = [
  0x5266eb, 0x188554, 0x007f95, 0xc45000, 0xd03275, 0x8971b8, 0x77c599, 0xa38131,
];

type Walker = {
  obj: THREE.Object3D;
  axis: "x" | "z";
  base: number;
  range: number;
  speed: number;
  phase: number;
};

function makePerson(seed: number): THREE.Group {
  const group = new THREE.Group();
  const shirt = new THREE.MeshStandardMaterial({
    color: CLOTH_COLORS[seed % CLOTH_COLORS.length],
    roughness: 0.75,
    metalness: 0.05,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf2c9a0, roughness: 0.7 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2b2b3a, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x2b2233, roughness: 0.9 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.3, 4, 10), shirt);
  torso.position.y = 0.5;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), skinMat);
  head.position.y = 0.74;
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat,
  );
  hair.position.y = 0.74;
  const legGeo = new THREE.CapsuleGeometry(0.042, 0.24, 3, 6);
  const legL = new THREE.Mesh(legGeo, pantsMat);
  legL.position.set(-0.055, 0.2, 0);
  const legR = new THREE.Mesh(legGeo, pantsMat);
  legR.position.set(0.055, 0.2, 0);
  group.add(torso, head, hair, legL, legR);
  return group;
}

export function LocationScoutDiorama() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      const id = window.requestAnimationFrame(() => setWebglFallback(true));
      return () => window.cancelAnimationFrame(id);
    }

    // Mobile stability guardrails (design.md §10.7)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = false;
    renderer.setClearColor(0x000000, 0);

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 320;
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(4.2, 3.4, 4.8);
    camera.lookAt(0, 0.8, 0);

    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    const keyLight = new THREE.DirectionalLight(0xf4f5f9, 1.2);
    keyLight.position.set(5, 8, 4);
    const fillLight = new THREE.DirectionalLight(0x9cb4e8, 0.5);
    fillLight.position.set(-6, 4, -4);
    const beaconLight = new THREE.PointLight(0x5266eb, 1.4, 12, 2);
    beaconLight.position.set(0, 2.1, 0);
    scene.add(ambient, keyLight, fillLight, beaconLight);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const walkers: Walker[] = [];

    // Ground plate
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 3.4, 0.18, 56),
      new THREE.MeshStandardMaterial({ color: 0x26232e, roughness: 0.95 }),
    );
    ground.position.y = -0.09;
    worldGroup.add(ground);

    // Crossing roads
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x33303a, roughness: 0.9 });
    const roadX = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.04, 0.9), roadMat);
    roadX.position.set(0, 0.02, 0);
    const roadZ = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 6.6), roadMat);
    roadZ.position.set(0, 0.02, 0);
    worldGroup.add(roadX, roadZ);

    // Center plaza + target highlight disc
    const plaza = new THREE.Mesh(
      new THREE.CircleGeometry(1.05, 40),
      new THREE.MeshStandardMaterial({ color: 0x2c2b38, roughness: 0.9 }),
    );
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = 0.03;
    worldGroup.add(plaza);

    const targetDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.8, 40),
      new THREE.MeshBasicMaterial({
        color: 0x5266eb,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }),
    );
    targetDisc.rotation.x = -Math.PI / 2;
    targetDisc.position.y = 0.035;
    worldGroup.add(targetDisc);

    // Surrounding neighborhood blocks
    const blockData: Array<[number, number, number, number]> = [
      [1.5, 1.5, 0.7, 0.62],
      [-1.55, 1.5, 0.8, 0.88],
      [1.6, -1.5, 0.9, 0.66],
      [-1.6, -1.55, 0.7, 0.78],
      [2.35, 0.2, 0.56, 0.5],
      [-2.35, 0.3, 0.6, 0.58],
      [0.8, 2.4, 0.6, 0.5],
      [-0.85, 2.45, 0.55, 0.46],
    ];
    for (const [x, z, w, h] of blockData) {
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, w),
        new THREE.MeshStandardMaterial({ color: 0x3a3a4d, roughness: 0.9, metalness: 0.02 }),
      );
      block.position.set(x, h / 2, z);
      worldGroup.add(block);
    }

    // Competitor pins around the target (8-sector palette)
    const competitorCats: BusinessCategory[] = [
      "kuliner",
      "kafe",
      "laundry",
      "apotek",
      "barbershop",
      "fotokopi",
      "bengkel",
    ];
    const pinLayout: Array<[number, number]> = [
      [0.7, 1.5],
      [1.6, 2.1],
      [2.5, 1.85],
      [3.4, 2.35],
      [4.3, 1.7],
      [5.2, 2.2],
      [5.9, 1.9],
    ];
    pinLayout.forEach(([angle, dist], i) => {
      const cat = competitorCats[i % competitorCats.length];
      const color = new THREE.Color(CATEGORY_META[cat].color);
      const pin = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 12, 12),
        new THREE.MeshStandardMaterial({ color, roughness: 0.4, emissive: color, emissiveIntensity: 0.15 }),
      );
      pin.position.set(Math.cos(angle) * dist, 0.2, Math.sin(angle) * dist);
      worldGroup.add(pin);
    });

    // Center target storefront (minimarket uses indigo accent = "your business")
    const storefront = buildStorefrontGroup("minimarket");
    worldGroup.add(storefront);

    // Beacon above the storefront
    const beaconPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8),
      new THREE.MeshStandardMaterial({ color: 0x9cb4e8, roughness: 0.6 }),
    );
    beaconPole.position.set(0, 1.75, 0);
    const beaconBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0x9cb4e8,
        emissive: 0x5266eb,
        emissiveIntensity: 1,
        roughness: 0.35,
      }),
    );
    beaconBall.position.set(0, 2.2, 0);
    worldGroup.add(beaconPole, beaconBall);

    // Radius rings (0.5 / 1 / 2 km)
    const ringDefs: Array<{ radius: number; opacity: number }> = [
      { radius: 1.1, opacity: 0.6 },
      { radius: 1.75, opacity: 0.4 },
      { radius: 2.4, opacity: 0.25 },
    ];
    const rings: Array<{ mesh: THREE.Mesh; base: number; phase: number }> = [];
    ringDefs.forEach(({ radius, opacity }, i) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(radius - 0.035, radius, 64),
        new THREE.MeshBasicMaterial({
          color: 0x5266eb,
          side: THREE.DoubleSide,
          transparent: true,
          opacity,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.05;
      worldGroup.add(ring);
      rings.push({ mesh: ring, base: radius, phase: i * 1.1 });
    });

    // Radar sweep wedge
    const radar = new THREE.Mesh(
      new THREE.CircleGeometry(2.4, 48, 0, Math.PI * 0.42),
      new THREE.MeshBasicMaterial({
        color: 0x5266eb,
        transparent: true,
        opacity: 0.1,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    radar.rotation.x = -Math.PI / 2;
    radar.position.y = 0.045;
    worldGroup.add(radar);

    // Customers walking along the roads
    const walkerA = makePerson(1);
    walkerA.position.set(-0.6, 0, 0.5);
    worldGroup.add(walkerA);
    walkers.push({ obj: walkerA, axis: "x", base: -0.6, range: 1.5, speed: 0.5, phase: 0 });

    const walkerB = makePerson(3);
    walkerB.position.set(0.5, 0, 1.2);
    worldGroup.add(walkerB);
    walkers.push({ obj: walkerB, axis: "z", base: 1.2, range: 1.6, speed: 0.42, phase: 1.7 });

    const walkerC = makePerson(5);
    walkerC.position.set(1.4, 0, -0.5);
    worldGroup.add(walkerC);
    walkers.push({ obj: walkerC, axis: "x", base: 1.4, range: 1.2, speed: 0.36, phase: 3.1 });

    // Idle customers near the storefront
    const idleFigures: Array<{ obj: THREE.Object3D; phase: number }> = [];
    const idleLayout: Array<[number, number, number]> = [
      [0.85, 0.7, 2],
      [-0.75, 0.85, 4],
      [0.2, 1.05, 6],
    ];
    for (const [x, z, seed] of idleLayout) {
      const figure = makePerson(seed);
      figure.position.set(x, 0, z);
      figure.rotation.y = Math.atan2(-x, -z);
      worldGroup.add(figure);
      idleFigures.push({ obj: figure, phase: seed * 0.6 });
    }

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId: number | null = null;
    let isVisible = true;
    let isTabActive = !document.hidden;
    let elapsed = 0;
    let lastTime = performance.now();

    const renderFrame = () => {
      if (!renderer) return;
      renderer.render(scene, camera);
    };

    const tick = (now: number) => {
      if (!isVisible || !isTabActive || prefersReducedMotion) {
        rafId = null;
        return;
      }
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      for (const walker of walkers) {
        const t = elapsed * walker.speed + walker.phase;
        const offset = Math.sin(t) * walker.range;
        const velocity = Math.cos(t);
        if (walker.axis === "x") {
          walker.obj.position.x = walker.base + offset;
          walker.obj.rotation.y = velocity >= 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          walker.obj.position.z = walker.base + offset;
          walker.obj.rotation.y = velocity >= 0 ? 0 : Math.PI;
        }
      }

      for (const figure of idleFigures) {
        figure.obj.position.y = Math.sin(elapsed * 1.2 + figure.phase) * 0.01;
      }

      for (const ring of rings) {
        const pulse = 1 + Math.sin(elapsed * 1.4 + ring.phase) * 0.03;
        ring.mesh.scale.set(pulse, pulse, 1);
      }

      radar.rotation.z = elapsed * 0.6;
      beaconBall.position.y = 2.2 + Math.sin(elapsed * 1.6) * 0.06;
      beaconLight.intensity = 1.3 + Math.sin(elapsed * 2) * 0.35;
      worldGroup.rotation.y = Math.sin(elapsed * 0.2) * 0.08;

      renderFrame();
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (prefersReducedMotion) {
        renderFrame();
        return;
      }
      if (rafId === null && isVisible && isTabActive) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible) {
          startLoop();
        } else if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      },
      { threshold: 0.05 },
    );
    observer.observe(container);

    const handleVisibility = () => {
      isTabActive = !document.hidden;
      if (isTabActive) {
        startLoop();
      } else if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    const handleResize = () => {
      if (!renderer || !container) return;
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 320;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderFrame();
    };
    window.addEventListener("resize", handleResize);

    renderFrame();
    startLoop();

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("resize", handleResize);
      disposeObject3D(worldGroup);
      renderer?.dispose();
      if (container) container.innerHTML = "";
    };
  }, []);

  return (
    <div className="mercury-card relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#232334] to-[#1A1A26] p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-[#272735]/90 px-3 py-1 text-xs font-medium text-[#F4F5F9]">
          <span className="h-2 w-2 rounded-full bg-[#5266EB]" />
          <span>Analisis Lokasi</span>
        </div>
        <span className="rounded-full bg-[#5266EB]/20 px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums text-[#9CB4E8]">
          Radius 1 km
        </span>
      </div>

      <div className="relative">
        {webglFallback ? (
          <div className="flex h-[280px] flex-col items-center justify-center gap-3 text-center sm:h-[340px] lg:h-[420px]">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#5266EB]/15 text-[#9CB4E8]">
              <MapPin className="h-8 w-8" aria-hidden="true" />
            </span>
            <p className="text-xs text-[#C3C3CC]">Ilustrasi peta potensi & kompetitor di sekitar lokasi</p>
          </div>
        ) : (
          <div
            ref={containerRef}
            aria-label="Diorama 3D peta potensi lokasi dan kompetitor di sekitar calon tempat usaha"
            className="h-[280px] w-full sm:h-[340px] lg:h-[420px]"
          />
        )}

        <div className="pointer-events-none absolute right-2 top-2 inline-flex items-center gap-1.5 rounded-full border border-[#77C599]/30 bg-[#188554]/20 px-3 py-1 text-[11px] font-medium text-[#77C599] backdrop-blur-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-[#77C599]" />
          <span>Skor 82 · Berpeluang</span>
        </div>
      </div>
    </div>
  );
}
