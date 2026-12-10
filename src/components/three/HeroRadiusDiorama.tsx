"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { CATEGORY_META } from "@/lib/client/constants";
import type { BusinessCategory } from "@/lib/scoring/types";
import { buildStorefrontGroup, disposeObject3D } from "./storefrontGeometry";

type HeroRadiusDioramaProps = {
  category: BusinessCategory;
  radiusKm: 0.5 | 1 | 2;
  embedded?: boolean;
};

export function HeroRadiusDiorama({
  category,
  radiusKm,
  embedded = false,
}: HeroRadiusDioramaProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);

  const meta = CATEGORY_META[category];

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

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = false;
    renderer.setClearColor(0x000000, 0);

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 280;
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const aspect = width / height;
    const frustum = 4.5;
    const camera = new THREE.OrthographicCamera(
      (-frustum * aspect) / 2,
      (frustum * aspect) / 2,
      frustum / 2,
      -frustum / 2,
      0.1,
      40,
    );
    camera.position.set(5.5, 5.1, 5.5);
    camera.lookAt(0, 0.3, 0);

    const ambient = new THREE.AmbientLight(0xffffff, 1.45);
    const keyLight = new THREE.DirectionalLight(0xf4f5f9, 1.35);
    keyLight.position.set(5, 8, 4);
    const rimLight = new THREE.DirectionalLight(0x5266eb, 0.85);
    rimLight.position.set(-6, 4, -5);
    scene.add(ambient, keyLight, rimLight);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x2a2b3d,
      roughness: 0.88,
      metalness: 0.08,
    });
    const ground = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.0, 0.16, 48), groundMat);
    ground.position.y = -0.08;
    worldGroup.add(ground);

    const rimMat = new THREE.MeshBasicMaterial({
      color: 0x5266eb,
      transparent: true,
      opacity: 0.25,
    });
    const baseRim = new THREE.Mesh(new THREE.RingGeometry(2.82, 2.9, 48), rimMat);
    baseRim.rotation.x = -Math.PI / 2;
    baseRim.position.y = 0.005;
    worldGroup.add(baseRim);

    const blockMat = new THREE.MeshStandardMaterial({
      color: 0x383a52,
      roughness: 0.85,
      metalness: 0.08,
    });
    const blockCoords: Array<[number, number, number, number, number]> = [
      [-1.75, 0.25, -1.2, 0.72, 0.5],
      [1.75, 0.34, -1.0, 0.68, 0.68],
      [-1.55, 0.2, 1.35, 0.62, 0.4],
      [1.65, 0.26, 1.25, 0.7, 0.52],
    ];
    for (const [x, y, z, w, h] of blockCoords) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), blockMat);
      b.position.set(x, y, z);
      worldGroup.add(b);
    }

    const storefront = buildStorefrontGroup(category);
    worldGroup.add(storefront);

    const ringRadius = radiusKm === 0.5 ? 1.45 : radiusKm === 1 ? 1.95 : 2.45;
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x5266eb,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8,
    });
    const radarRing = new THREE.Mesh(
      new THREE.RingGeometry(ringRadius - 0.055, ringRadius, 64),
      ringMat,
    );
    radarRing.rotation.x = -Math.PI / 2;
    radarRing.position.y = 0.02;
    worldGroup.add(radarRing);

    const pulseRingMat = new THREE.MeshBasicMaterial({
      color: 0x9cb4e8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
    });
    const pulseRing = new THREE.Mesh(
      new THREE.RingGeometry(ringRadius * 0.45, ringRadius * 0.5, 64),
      pulseRingMat,
    );
    pulseRing.rotation.x = -Math.PI / 2;
    pulseRing.position.y = 0.025;
    worldGroup.add(pulseRing);

    const fillDiscMat = new THREE.MeshBasicMaterial({
      color: 0x5266eb,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
    });
    const fillDisc = new THREE.Mesh(new THREE.CircleGeometry(ringRadius, 64), fillDiscMat);
    fillDisc.rotation.x = -Math.PI / 2;
    fillDisc.position.y = 0.015;
    worldGroup.add(fillDisc);

    const pinColors = [0xd03275, 0x77c599, 0x77becf, 0xfc9b6f, 0x9cb4e8];
    const pinAngles = [0.4, 1.65, 2.8, 4.1, 5.3];
    const pins: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];
    pinAngles.forEach((angle, i) => {
      const dist = ringRadius * (0.58 + (i % 2) * 0.25);
      const pin = new THREE.Mesh(
        new THREE.SphereGeometry(0.115, 16, 16),
        new THREE.MeshStandardMaterial({
          color: pinColors[i % pinColors.length],
          roughness: 0.3,
          metalness: 0.15,
        }),
      );
      const baseY = 0.24;
      pin.position.set(Math.cos(angle) * dist, baseY, Math.sin(angle) * dist);
      worldGroup.add(pin);
      pins.push({ mesh: pin, baseY, phase: i * 1.1 });
    });

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId: number | null = null;
    let isVisible = true;
    let isTabActive = !document.hidden;
    let elapsed = 0;
    let lastTime = performance.now();
    let isDragging = false;
    let dragStartX = 0;
    let targetRotY = 0;
    let currentRotY = 0;
    let targetTiltX = 0;
    let currentTiltX = 0;

    const handlePointerDown = (event: PointerEvent) => {
      isDragging = true;
      dragStartX = event.clientX;
      container.setPointerCapture?.(event.pointerId);
    };

    const handlePointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (isDragging) {
        const dx = event.clientX - dragStartX;
        dragStartX = event.clientX;
        targetRotY += dx * 0.012;
      } else if (rect.width > 0 && rect.height > 0) {
        const ny = (event.clientY - rect.top) / rect.height - 0.5;
        targetTiltX = ny * 0.18;
      }
    };

    const handlePointerUp = () => {
      isDragging = false;
    };

    const handlePointerLeave = () => {
      isDragging = false;
      targetTiltX = 0;
    };

    container.addEventListener("pointerdown", handlePointerDown);
    container.addEventListener("pointermove", handlePointerMove);
    container.addEventListener("pointerup", handlePointerUp);
    container.addEventListener("pointerleave", handlePointerLeave);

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

      if (!isDragging) {
        targetRotY += dt * 0.22;
      }
      currentRotY += (targetRotY - currentRotY) * 0.09;
      currentTiltX += (targetTiltX - currentTiltX) * 0.09;
      worldGroup.rotation.y = currentRotY;
      worldGroup.rotation.x = currentTiltX;

      const sonar = (elapsed * 0.55) % 1;
      const sonarScale = 0.55 + sonar * 1.45;
      pulseRing.scale.set(sonarScale, sonarScale, 1);
      pulseRingMat.opacity = (1 - sonar) * 0.45;

      for (const item of pins) {
        item.mesh.position.y = item.baseY + Math.sin(elapsed * 2.4 + item.phase) * 0.07;
      }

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
      const h = container.clientHeight || 280;
      const nextAspect = w / h;
      camera.left = (-frustum * nextAspect) / 2;
      camera.right = (frustum * nextAspect) / 2;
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
      container.removeEventListener("pointerdown", handlePointerDown);
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerup", handlePointerUp);
      container.removeEventListener("pointerleave", handlePointerLeave);
      disposeObject3D(worldGroup);
      renderer?.dispose();
      if (container) container.innerHTML = "";
    };
  }, [category, radiusKm]);

  const canvasView = webglFallback ? (
    <div className="flex h-[240px] flex-col items-center justify-center gap-3 text-center sm:h-[280px]">
      <span
        className="flex h-16 w-16 items-center justify-center rounded-2xl shadow-sm"
        style={{ backgroundColor: `${meta.color}26`, color: meta.color }}
      >
        <CategoryIcon category={category} className="h-8 w-8" />
      </span>
      <p className="text-xs text-muted">
        Pratinjau zona {meta.label} · radius {radiusKm} km
      </p>
    </div>
  ) : (
    <div
      ref={containerRef}
      aria-label={`Diorama 3D interaktif radius ${radiusKm} km untuk kategori ${meta.label}`}
      className="h-[240px] w-full cursor-grab touch-none active:cursor-grabbing sm:h-[280px]"
    />
  );

  if (embedded) {
    return canvasView;
  }

  return (
    <div className="mercury-card relative overflow-hidden rounded-3xl bg-gradient-to-b from-surface-2 to-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-line/12 bg-raised/90 px-3 py-1 text-xs font-medium text-strong">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: meta.color }} />
          <span>{meta.label}</span>
        </div>
        <span className="rounded-full bg-accent/20 px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums text-accent-soft">
          Radius {radiusKm} km
        </span>
      </div>
      {canvasView}
    </div>
  );
}
