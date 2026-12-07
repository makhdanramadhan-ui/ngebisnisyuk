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
};

export function HeroRadiusDiorama({ category, radiusKm }: HeroRadiusDioramaProps) {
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

    // Mobile stability guardrails (design.md §10.7)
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
    const frustum = 4.6;
    const camera = new THREE.OrthographicCamera(
      (-frustum * aspect) / 2,
      (frustum * aspect) / 2,
      frustum / 2,
      -frustum / 2,
      0.1,
      40,
    );
    camera.position.set(5.5, 5.2, 5.5);
    camera.lookAt(0, 0.35, 0);

    // Calm studio lighting
    const ambient = new THREE.AmbientLight(0xffffff, 1.35);
    const keyLight = new THREE.DirectionalLight(0xf4f5f9, 1.25);
    keyLight.position.set(5, 8, 4);
    const fillLight = new THREE.DirectionalLight(0x9cb4e8, 0.45);
    fillLight.position.set(-6, 4, -4);
    scene.add(ambient, keyLight, fillLight);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // Ground city-block tile
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xf4f5f9,
      roughness: 0.95,
      metalness: 0,
    });
    const ground = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.95, 0.14, 36), groundMat);
    ground.position.y = -0.07;
    worldGroup.add(ground);

    // Subtle surrounding context blocks
    const blockMat = new THREE.MeshStandardMaterial({
      color: 0xededf3,
      roughness: 0.9,
      metalness: 0.02,
    });
    const blockCoords: Array<[number, number, number, number, number]> = [
      [-1.75, 0.25, -1.2, 0.72, 0.5],
      [1.75, 0.32, -1.0, 0.68, 0.64],
      [-1.55, 0.2, 1.35, 0.62, 0.4],
      [1.65, 0.26, 1.25, 0.7, 0.52],
    ];
    for (const [x, y, z, w, h] of blockCoords) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), blockMat);
      b.position.set(x, y, z);
      worldGroup.add(b);
    }

    // Center storefront
    const storefront = buildStorefrontGroup(category);
    worldGroup.add(storefront);

    // Radius radar ring scaled to 0.5 / 1 / 2 km
    const ringRadius = radiusKm === 0.5 ? 1.45 : radiusKm === 1 ? 1.95 : 2.45;
    const ringGeo = new THREE.RingGeometry(ringRadius - 0.05, ringRadius, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x5266eb,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
    });
    const radarRing = new THREE.Mesh(ringGeo, ringMat);
    radarRing.rotation.x = -Math.PI / 2;
    radarRing.position.y = 0.02;
    worldGroup.add(radarRing);

    const fillDiscGeo = new THREE.CircleGeometry(ringRadius, 48);
    const fillDiscMat = new THREE.MeshBasicMaterial({
      color: 0x5266eb,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
    });
    const fillDisc = new THREE.Mesh(fillDiscGeo, fillDiscMat);
    fillDisc.rotation.x = -Math.PI / 2;
    fillDisc.position.y = 0.015;
    worldGroup.add(fillDisc);

    // Surrounding competitor accent pins
    const pinColors = [0xd03275, 0xa38131, 0x007f95, 0x188554, 0xc45000];
    const pinAngles = [0.4, 1.65, 2.8, 4.1, 5.3];
    pinAngles.forEach((angle, i) => {
      const dist = ringRadius * (0.58 + (i % 2) * 0.25);
      const pin = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 12, 12),
        new THREE.MeshStandardMaterial({ color: pinColors[i % pinColors.length], roughness: 0.4 }),
      );
      pin.position.set(Math.cos(angle) * dist, 0.22, Math.sin(angle) * dist);
      worldGroup.add(pin);
    });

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

      worldGroup.rotation.y = Math.sin(elapsed * 0.35) * 0.32;
      const pulse = 1 + Math.sin(elapsed * 2.1) * 0.025;
      radarRing.scale.set(pulse, pulse, 1);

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

    // Initial frame + loop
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
  }, [category, radiusKm]);

  return (
    <div className="mercury-card relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#FFFFFF] to-[#F4F5F9] p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-[#1E1E2A] shadow-xs ring-1 ring-[#70739324]">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: meta.color }} />
          <span>{meta.label}</span>
        </div>
        <span className="rounded-full bg-[#5266EB1A] px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums text-[#5266EB]">
          Radius {radiusKm} km
        </span>
      </div>

      {webglFallback ? (
        <div className="flex h-[220px] flex-col items-center justify-center gap-3 text-center sm:h-[250px]">
          <span
            className="flex h-16 w-16 items-center justify-center rounded-2xl shadow-sm"
            style={{ backgroundColor: meta.softBg, color: meta.color }}
          >
            <CategoryIcon category={category} className="h-8 w-8" />
          </span>
          <p className="text-xs text-[#535461]">
            Pratinjau zona {meta.label} · radius {radiusKm} km
          </p>
        </div>
      ) : (
        <div
          ref={containerRef}
          aria-label={`Diorama 3D radius ${radiusKm} km untuk kategori ${meta.label}`}
          className="h-[220px] w-full sm:h-[250px]"
        />
      )}
    </div>
  );
}
