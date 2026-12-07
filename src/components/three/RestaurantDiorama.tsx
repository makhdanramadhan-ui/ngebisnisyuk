"use client";

import { UtensilsCrossed } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { disposeObject3D } from "./storefrontGeometry";

const CLOTH_COLORS = [
  0x5266eb, 0x188554, 0x007f95, 0xc45000, 0xd03275, 0x8971b8, 0x77c599, 0xa38131,
];

type IdleFigure = {
  obj: THREE.Object3D;
  baseY: number;
  phase: number;
  amp: number;
  speed: number;
};

type Walker = {
  obj: THREE.Object3D;
  baseX: number;
  range: number;
  speed: number;
  phase: number;
};

function makePerson(seed: number, seated: boolean): THREE.Group {
  const group = new THREE.Group();

  const shirt = new THREE.MeshStandardMaterial({
    color: CLOTH_COLORS[seed % CLOTH_COLORS.length],
    roughness: 0.75,
    metalness: 0.05,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf2c9a0, roughness: 0.7 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2b2b3a, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x2b2233, roughness: 0.9 });

  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.12, seated ? 0.24 : 0.32, 4, 10),
    shirt,
  );
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), skinMat);
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.106, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat,
  );

  if (seated) {
    torso.position.y = 0.36;
    head.position.y = 0.58;
    hair.position.y = 0.58;
    const thighGeo = new THREE.CapsuleGeometry(0.05, 0.16, 3, 6);
    const thighL = new THREE.Mesh(thighGeo, pantsMat);
    thighL.rotation.x = Math.PI / 2;
    thighL.position.set(-0.07, 0.24, 0.12);
    const thighR = new THREE.Mesh(thighGeo, pantsMat);
    thighR.rotation.x = Math.PI / 2;
    thighR.position.set(0.07, 0.24, 0.12);
    group.add(torso, head, hair, thighL, thighR);
  } else {
    torso.position.y = 0.5;
    head.position.y = 0.76;
    hair.position.y = 0.76;
    const legGeo = new THREE.CapsuleGeometry(0.045, 0.24, 3, 6);
    const legL = new THREE.Mesh(legGeo, pantsMat);
    legL.position.set(-0.06, 0.2, 0);
    const legR = new THREE.Mesh(legGeo, pantsMat);
    legR.position.set(0.06, 0.2, 0);
    group.add(torso, head, hair, legL, legR);
  }

  return group;
}

function makeStool(): THREE.Group {
  const group = new THREE.Group();
  const seat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.04, 12),
    new THREE.MeshStandardMaterial({ color: 0x3a3a4d, roughness: 0.7 }),
  );
  seat.position.y = 0.24;
  const leg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.24, 8),
    new THREE.MeshStandardMaterial({ color: 0x272735, roughness: 0.8 }),
  );
  leg.position.y = 0.12;
  group.add(seat, leg);
  return group;
}

function buildRestaurantBuilding() {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1ede6, roughness: 0.9 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xe4ded4, roughness: 0.85 });
  const warmMat = new THREE.MeshStandardMaterial({ color: 0xc45000, roughness: 0.6 });
  const signMat = new THREE.MeshStandardMaterial({
    color: 0xfc9b6f,
    emissive: 0xff8a3d,
    emissiveIntensity: 0.9,
    roughness: 0.5,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xffcaa0,
    emissive: 0xffa24d,
    emissiveIntensity: 1,
    roughness: 0.4,
  });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x5a3d2b, roughness: 0.7 });

  const W = 3.2;
  const H = 1.5;
  const D = 1.6;

  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), wallMat);
  body.position.y = H / 2;
  group.add(body);

  const parapet = new THREE.Mesh(new THREE.BoxGeometry(W + 0.16, 0.16, D + 0.16), trimMat);
  parapet.position.y = H + 0.06;
  group.add(parapet);

  const win = new THREE.Mesh(new THREE.BoxGeometry(W * 0.72, H * 0.42, 0.06), windowMat);
  win.position.set(-0.18, H * 0.5, D / 2 + 0.01);
  group.add(win);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.5, H * 0.7, 0.06), doorMat);
  door.position.set(W * 0.32, H * 0.35, D / 2 + 0.02);
  group.add(door);

  const awning = new THREE.Mesh(new THREE.BoxGeometry(W * 0.92, 0.16, 0.5), warmMat);
  awning.position.set(0, H * 0.82, D / 2 + 0.22);
  awning.rotation.x = 0.18;
  group.add(awning);

  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.42, 0.14), signMat);
  sign.position.set(0, H + 0.42, D / 2 - 0.1);
  group.add(sign);

  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.06), trimMat);
  postL.position.set(-0.7, H + 0.25, D / 2 - 0.1);
  const postR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.06), trimMat);
  postR.position.set(0.7, H + 0.25, D / 2 - 0.1);
  group.add(postL, postR);

  return { group, windowMat };
}

export function RestaurantDiorama() {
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
    camera.position.set(3.6, 2.6, 4.7);
    camera.lookAt(0, 0.55, -0.35);

    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    const keyLight = new THREE.DirectionalLight(0xfff1e0, 1.25);
    keyLight.position.set(4, 7, 5);
    const fillLight = new THREE.DirectionalLight(0x9cb4e8, 0.5);
    fillLight.position.set(-5, 3, -4);
    const warmLight = new THREE.PointLight(0xffb27a, 1.1, 14, 2);
    warmLight.position.set(0, 1.4, 0.2);
    scene.add(ambient, keyLight, fillLight, warmLight);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const idleFigures: IdleFigure[] = [];
    const walkers: Walker[] = [];

    // Ground plate
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(3.3, 3.3, 0.18, 48),
      new THREE.MeshStandardMaterial({ color: 0x26232e, roughness: 0.95 }),
    );
    ground.position.set(0, -0.09, -0.4);
    worldGroup.add(ground);

    // Warm plaza floor patch in front of the restaurant
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.1, 0.06, 40),
      new THREE.MeshStandardMaterial({ color: 0x2f2a33, roughness: 0.95 }),
    );
    plaza.position.set(0, 0.02, 0.2);
    worldGroup.add(plaza);

    // Restaurant building
    const { group: restaurant, windowMat } = buildRestaurantBuilding();
    restaurant.position.set(0, 0, -1.7);
    worldGroup.add(restaurant);

    // String lights across the front
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xffe0b0,
      emissive: 0xffb066,
      emissiveIntensity: 1.2,
      roughness: 0.4,
    });
    const wirePoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 7; i += 1) {
      const t = i / 7;
      const x = -1.7 + t * 3.4;
      const sag = Math.sin(t * Math.PI) * 0.12;
      const y = 1.62 - sag;
      const z = -0.8;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), bulbMat);
      bulb.position.set(x, y, z);
      worldGroup.add(bulb);
      wirePoints.push(new THREE.Vector3(x, y + 0.04, z));
    }
    const wire = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(wirePoints),
      new THREE.LineBasicMaterial({ color: 0x3a3a4d }),
    );
    worldGroup.add(wire);

    // Counter + server
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.5, 0.5),
      new THREE.MeshStandardMaterial({ color: 0x8a6a3f, roughness: 0.75 }),
    );
    counter.position.set(-1.9, 0.25, -0.5);
    worldGroup.add(counter);

    const server = makePerson(0, false);
    server.position.set(-1.9, 0, -0.8);
    server.rotation.y = Math.PI;
    worldGroup.add(server);
    idleFigures.push({ obj: server, baseY: 0, phase: 0.5, amp: 0.018, speed: 1 });

    // Outdoor tables with seated guests
    function placeTable(
      x: number,
      z: number,
      seats: Array<{ angle: number; seed: number }>,
    ): void {
      const tableGroup = new THREE.Group();
      const top = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.34, 0.05, 22),
        new THREE.MeshStandardMaterial({ color: 0x8a6a3f, roughness: 0.75 }),
      );
      top.position.y = 0.5;
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 0.5, 10),
        new THREE.MeshStandardMaterial({ color: 0x3a3a4d, roughness: 0.8 }),
      );
      leg.position.y = 0.25;
      tableGroup.add(top, leg);

      for (const { angle, seed } of seats) {
        const r = 0.52;
        const sx = Math.cos(angle) * r;
        const sz = Math.sin(angle) * r;
        const stool = makeStool();
        stool.position.set(sx, 0, sz);
        tableGroup.add(stool);

        const person = makePerson(seed, true);
        person.position.set(sx, 0, sz);
        person.rotation.y = -angle + Math.PI / 2;
        tableGroup.add(person);
        idleFigures.push({ obj: person, baseY: 0, phase: seed * 0.7, amp: 0.014, speed: 1.3 });
      }

      tableGroup.position.set(x, 0, z);
      worldGroup.add(tableGroup);
    }

    placeTable(-1.15, 0.25, [
      { angle: 0.4, seed: 0 },
      { angle: 2.2, seed: 1 },
      { angle: 4.4, seed: 2 },
    ]);
    placeTable(0.2, 1.05, [
      { angle: 1.0, seed: 3 },
      { angle: 3.5, seed: 4 },
    ]);
    placeTable(1.35, 0.35, [
      { angle: 0.7, seed: 5 },
      { angle: 2.9, seed: 6 },
      { angle: 5.1, seed: 7 },
    ]);

    // Standing guests near the counter
    const guestA = makePerson(2, false);
    guestA.position.set(-1.35, 0, 0.45);
    guestA.rotation.y = 0.4;
    worldGroup.add(guestA);
    idleFigures.push({ obj: guestA, baseY: 0, phase: 1.1, amp: 0.02, speed: 1.1 });

    const guestB = makePerson(4, false);
    guestB.position.set(-1.0, 0, 1.1);
    guestB.rotation.y = -0.6;
    worldGroup.add(guestB);
    idleFigures.push({ obj: guestB, baseY: 0, phase: 2.3, amp: 0.02, speed: 1.25 });

    // Strolling guests (walk across the plaza)
    const walkerA = makePerson(6, false);
    walkerA.position.set(-0.4, 0, 1.6);
    worldGroup.add(walkerA);
    walkers.push({ obj: walkerA, baseX: -0.4, range: 1.1, speed: 0.45, phase: 0 });

    const walkerB = makePerson(7, false);
    walkerB.position.set(0.5, 0, 1.85);
    worldGroup.add(walkerB);
    walkers.push({ obj: walkerB, baseX: 0.5, range: 0.9, speed: 0.38, phase: 2.1 });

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

      for (const figure of idleFigures) {
        figure.obj.position.y =
          figure.baseY + Math.sin(elapsed * figure.speed + figure.phase) * figure.amp;
      }
      for (const walker of walkers) {
        const t = elapsed * walker.speed + walker.phase;
        walker.obj.position.x = walker.baseX + Math.sin(t) * walker.range;
        walker.obj.rotation.y = Math.cos(t) >= 0 ? Math.PI / 2 : -Math.PI / 2;
      }

      worldGroup.rotation.y = Math.sin(elapsed * 0.22) * 0.1;
      windowMat.emissiveIntensity = 0.85 + Math.sin(elapsed * 1.6) * 0.16;
      warmLight.intensity = 1.05 + Math.sin(elapsed * 1.6) * 0.16;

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
          <span className="h-2 w-2 rounded-full bg-[#FC9B6F]" />
          <span>Rumah Makan</span>
        </div>
        <span className="rounded-full bg-[#5266EB]/20 px-2.5 py-1 font-mono text-[11px] font-medium text-[#9CB4E8]">
          Ramai pengunjung
        </span>
      </div>

      {webglFallback ? (
        <div className="flex h-[280px] flex-col items-center justify-center gap-3 text-center sm:h-[340px] lg:h-[420px]">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FC9B6F]/15 text-[#FC9B6F]">
            <UtensilsCrossed className="h-8 w-8" aria-hidden="true" />
          </span>
          <p className="text-xs text-[#C3C3CC]">Ilustrasi suasana rumah makan yang ramai pengunjung</p>
        </div>
      ) : (
        <div
          ref={containerRef}
          aria-label="Diorama 3D rumah makan yang ramai pengunjung"
          className="h-[280px] w-full sm:h-[340px] lg:h-[420px]"
        />
      )}
    </div>
  );
}
