"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

type OrbitalRadar3DProps = {
  className?: string;
};

export function OrbitalRadar3D({ className }: OrbitalRadar3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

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
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    const width = container.clientWidth || 480;
    const height = container.clientHeight || 360;
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0.35, 5.4);

    const globeGroup = new THREE.Group();
    globeGroup.rotation.z = 0.18;
    globeGroup.rotation.x = 0.22;
    scene.add(globeGroup);

    const radius = 1.45;

    const coreGeo = new THREE.SphereGeometry(radius * 0.985, 36, 36);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x171724,
      transparent: true,
      opacity: 0.72,
    });
    globeGroup.add(new THREE.Mesh(coreGeo, coreMat));

    const lineMat = new THREE.LineBasicMaterial({
      color: 0x9cb4e8,
      transparent: true,
      opacity: 0.28,
    });

    const accentLineMat = new THREE.LineBasicMaterial({
      color: 0x5266eb,
      transparent: true,
      opacity: 0.6,
    });

    const ringPoints = (r: number, segments = 96) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= segments; i++) {
        const a = (i / segments) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
      }
      return pts;
    };

    const latitudes = [-0.85, -0.45, 0, 0.45, 0.85];
    for (const lat of latitudes) {
      const r = Math.cos(lat) * radius;
      const y = Math.sin(lat) * radius;
      const geo = new THREE.BufferGeometry().setFromPoints(ringPoints(r));
      const loop = new THREE.Line(geo, lat === 0 ? accentLineMat : lineMat);
      loop.position.y = y;
      globeGroup.add(loop);
    }

    const meridianCount = 6;
    for (let i = 0; i < meridianCount; i++) {
      const geo = new THREE.BufferGeometry().setFromPoints(ringPoints(radius));
      const meridian = new THREE.Line(geo, lineMat);
      meridian.rotation.z = Math.PI / 2;
      meridian.rotation.y = (i / meridianCount) * Math.PI;
      globeGroup.add(meridian);
    }

    const outerHaloGeo = new THREE.BufferGeometry().setFromPoints(ringPoints(radius * 1.32, 128));
    const outerHaloMat = new THREE.LineBasicMaterial({
      color: 0x5266eb,
      transparent: true,
      opacity: 0.35,
    });
    const outerHalo = new THREE.Line(outerHaloGeo, outerHaloMat);
    outerHalo.rotation.x = 0.25;
    globeGroup.add(outerHalo);

    const pulseGeo = new THREE.BufferGeometry().setFromPoints(ringPoints(radius * 1.05, 128));
    const pulseMat = new THREE.LineBasicMaterial({
      color: 0x9cb4e8,
      transparent: true,
      opacity: 0.45,
    });
    const pulseRing = new THREE.Line(pulseGeo, pulseMat);
    globeGroup.add(pulseRing);

    const nodeCoords: Array<[number, number, number]> = [
      [0.35, 0.5, 0x77c599],
      [-0.25, 1.9, 0x5266eb],
      [0.65, 3.1, 0x9cb4e8],
      [-0.5, 4.3, 0x77becf],
      [0.15, 5.4, 0xfc92b4],
      [-0.1, 0.9, 0x77c599],
    ];

    const nodes: Array<{ mesh: THREE.Mesh; baseScale: number; phase: number }> = [];
    for (let i = 0; i < nodeCoords.length; i++) {
      const [lat, lon, hex] = nodeCoords[i];
      const x = radius * Math.cos(lat) * Math.cos(lon);
      const y = radius * Math.sin(lat);
      const z = radius * Math.cos(lat) * Math.sin(lon);

      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 16, 16),
        new THREE.MeshBasicMaterial({ color: hex }),
      );
      dot.position.set(x, y, z);
      globeGroup.add(dot);
      nodes.push({ mesh: dot, baseScale: 1, phase: i * 1.05 });

      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.065, 0.09, 24),
        new THREE.MeshBasicMaterial({
          color: hex,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.5,
        }),
      );
      halo.position.set(x * 1.01, y * 1.01, z * 1.01);
      halo.lookAt(x * 2, y * 2, z * 2);
      globeGroup.add(halo);
    }

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId: number | null = null;
    let isVisible = true;
    let isTabActive = !document.hidden;
    let elapsed = 0;
    let lastTime = performance.now();
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let targetRotY = 0.4;
    let currentRotY = 0.4;
    let targetRotX = 0.22;
    let currentRotX = 0.22;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      container.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isDragging) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        targetRotY += dx * 0.008;
        targetRotX = Math.max(-0.65, Math.min(0.65, targetRotX + dy * 0.006));
      } else {
        const rect = container.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          targetRotX = 0.22 + ny * 0.2;
        }
      }
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    container.addEventListener("pointerdown", onPointerDown);
    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerup", onPointerUp);
    container.addEventListener("pointerleave", onPointerUp);

    const renderFrame = () => {
      renderer?.render(scene, camera);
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
        targetRotY += dt * 0.16;
      }
      currentRotY += (targetRotY - currentRotY) * 0.08;
      currentRotX += (targetRotX - currentRotX) * 0.08;
      globeGroup.rotation.y = currentRotY;
      globeGroup.rotation.x = currentRotX;

      const sonar = (elapsed * 0.35) % 1;
      const scale = 1 + sonar * 0.42;
      pulseRing.scale.set(scale, scale, scale);
      pulseMat.opacity = (1 - sonar) * 0.38;

      for (const n of nodes) {
        const s = n.baseScale + Math.sin(elapsed * 2.2 + n.phase) * 0.18;
        n.mesh.scale.set(s, s, s);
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

    const onResize = () => {
      if (!renderer || !container) return;
      const w = container.clientWidth || 480;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderFrame();
    };
    window.addEventListener("resize", onResize);

    renderFrame();
    startLoop();

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", onResize);
      container.removeEventListener("pointerdown", onPointerDown);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerup", onPointerUp);
      container.removeEventListener("pointerleave", onPointerUp);
      globeGroup.traverse((obj) => {
        const mesh = obj as THREE.Mesh | THREE.Line;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
        else mesh.material?.dispose();
      });
      renderer?.dispose();
      container.innerHTML = "";
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-label="Globe radar 3D interaktif pemetaan peluang lokasi"
      className={className}
    />
  );
}
