"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { SelectedCompetitor } from "@/components/report/CompetitorMap";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { CATEGORY_META } from "@/lib/client/constants";
import { formatNumber } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";
import { buildStorefrontGroup, disposeObject3D } from "./storefrontGeometry";

type CompetitorSpotlight3DProps = {
  competitor: SelectedCompetitor;
  radiusKm: number;
  onClose: () => void;
};

export function CompetitorSpotlight3D({
  competitor,
  radiusKm,
  onClose,
}: CompetitorSpotlight3DProps) {
  const { locale } = useLocale();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);

  const meta = CATEGORY_META[competitor.category];
  const distanceFactor = Math.max(0, 1 - competitor.distanceKm / Math.max(radiusKm, 0.1));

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

    const width = container.clientWidth || 220;
    const height = container.clientHeight || 150;
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const aspect = width / height;
    const frustum = 3.2;
    const camera = new THREE.OrthographicCamera(
      (-frustum * aspect) / 2,
      (frustum * aspect) / 2,
      frustum / 2,
      -frustum / 2,
      0.1,
      30,
    );
    camera.position.set(4.2, 3.6, 4.2);
    camera.lookAt(0, 0.45, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 1.4));
    const key = new THREE.DirectionalLight(0xffffff, 1.15);
    key.position.set(4, 6, 3);
    scene.add(key);

    const root = new THREE.Group();
    const storefront = buildStorefrontGroup(competitor.category);
    root.add(storefront);

    // Distance tether line visualizing proximity to target location
    const tetherLen = Math.max(0.55, Math.min(1.6, (competitor.distanceKm / radiusKm) * 1.6));
    const tetherGeo = new THREE.BoxGeometry(tetherLen, 0.04, 0.04);
    const tetherMat = new THREE.MeshBasicMaterial({ color: 0x4f7df0 });
    const tether = new THREE.Mesh(tetherGeo, tetherMat);
    tether.position.set(-0.9 - tetherLen / 2, 0.08, 0);
    root.add(tether);

    const targetPin = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0x4f7df0 }),
    );
    targetPin.position.set(-0.9 - tetherLen, 0.14, 0);
    root.add(targetPin);

    scene.add(root);

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId: number | null = null;
    let isVisible = true;
    let isTabActive = !document.hidden;
    let elapsed = 0;
    let lastTime = performance.now();

    const renderFrame = () => renderer?.render(scene, camera);

    const tick = (now: number) => {
      if (!isVisible || !isTabActive || prefersReducedMotion) {
        rafId = null;
        return;
      }
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;
      storefront.rotation.y = Math.sin(elapsed * 0.6) * 0.4;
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
        if (isVisible) startLoop();
        else if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      },
      { threshold: 0.05 },
    );
    observer.observe(container);

    const onVisibility = () => {
      isTabActive = !document.hidden;
      if (isTabActive) startLoop();
      else if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    renderFrame();
    startLoop();

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      disposeObject3D(root);
      renderer?.dispose();
      if (container) container.innerHTML = "";
    };
  }, [competitor.category, competitor.distanceKm, competitor.id, radiusKm]);

  return (
    <div className="mercury-card rounded-2xl p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-full px-2.5 py-0.5 text-[11px] font-medium text-white"
            style={{ backgroundColor: meta.color }}
          >
            {meta.label}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
              competitor.isManual ? "bg-accent text-white" : "bg-raised text-muted"
            }`}
          >
            {competitor.isManual
              ? tx(locale, "Kompetitor Manual", "Manual Competitor")
              : tx(locale, "Data OSM", "OSM Data")}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={tx(locale, "Tutup spotlight kompetitor", "Close competitor spotlight")}
          className="rounded-full p-1 text-muted hover:bg-line/10"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
        <div className="rounded-2xl bg-raised sm:col-span-5">
          {webglFallback ? (
            <div className="flex h-[140px] items-center justify-center">
              <span
                className="flex h-12 w-12 items-center justify-center rounded-xl"
                style={{ backgroundColor: `${meta.color}26`, color: meta.color }}
              >
                <CategoryIcon category={competitor.category} className="h-6 w-6" />
              </span>
            </div>
          ) : (
            <div ref={containerRef} className="h-[140px] w-full" />
          )}
        </div>

        <div className="space-y-2 sm:col-span-7">
          <h4 className="text-base font-medium text-strong">
            {competitor.name || tx(locale, `${meta.label} tanpa nama`, `${meta.label} (unnamed)`)}
          </h4>
          <p className="font-mono text-xs text-muted tabular-nums">
            {competitor.lat.toFixed(5)}, {competitor.lng.toFixed(5)}
          </p>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="rounded-xl bg-raised px-3 py-2">
              <p className="text-[11px] text-muted">
                {tx(locale, "Jarak Haversine", "Haversine Distance")}
              </p>
              <p className="text-sm font-medium tabular-nums text-strong">
                {formatNumber(competitor.distanceKm, 2, locale)} km
              </p>
            </div>
            <div className="rounded-xl bg-raised px-3 py-2">
              <p className="text-[11px] text-muted">
                {tx(locale, "Bobot Persaingan f(d)", "Competition Weight f(d)")}
              </p>
              <p className="text-sm font-medium tabular-nums text-accent-soft">
                {formatNumber(distanceFactor, 2, locale)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
