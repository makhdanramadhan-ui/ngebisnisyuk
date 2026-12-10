"use client";

import { ArrowRight, ChevronDown, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { LaptopScreenDashboard } from "./LaptopScreenDashboard";

const PHOTO = { width: 1717, height: 916 } as const;
const SCREEN = { x: 750, y: 539, width: 218, height: 123 } as const;
const SCREEN_CENTER_PCT = {
  x: ((SCREEN.x + SCREEN.width / 2) / PHOTO.width) * 100,
  y: ((SCREEN.y + SCREEN.height / 2) / PHOTO.height) * 100,
};

const COPY_FADE_END = 0.16;
const ZOOM_START = 0.04;
const ZOOM_END = 0.8;
const SCREEN_FADE_START = 0.22;
const SCREEN_FADE_LENGTH = 0.3;
const NAVBAR_HEIGHT = 72;

const DEPTH_BLUR_MASK = `radial-gradient(ellipse 22% 30% at ${SCREEN_CENTER_PCT.x}% ${SCREEN_CENTER_PCT.y}%, transparent 35%, black 100%)`;

type StageLayout = {
  stageWidth: number;
  stageHeight: number;
  stickyTop: number;
  screenCenterX: number;
  screenCenterY: number;
  offsetX: number;
  offsetY: number;
  maxZoom: number;
};

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

type StageParts = {
  stage: HTMLElement;
  scene: HTMLElement;
  screen: HTMLElement;
  screenContent: HTMLElement;
};

function setBox(element: HTMLElement, left: number, top: number, width: number, height: number) {
  element.style.left = `${left}px`;
  element.style.top = `${top}px`;
  element.style.width = `${width}px`;
  element.style.height = `${height}px`;
}

function layoutStage({ stage, scene, screen, screenContent }: StageParts): StageLayout {
  const stageWidth = stage.clientWidth;
  const stageHeight = stage.clientHeight;
  const fit = Math.max(stageWidth / PHOTO.width, stageHeight / PHOTO.height);
  const sceneLeft = (stageWidth - PHOTO.width * fit) / 2;
  const sceneTop = (stageHeight - PHOTO.height * fit) / 2;
  const originX = (SCREEN.x + SCREEN.width / 2) * fit;
  const originY = (SCREEN.y + SCREEN.height / 2) * fit;
  const maxZoom = Math.max(stageWidth / (SCREEN.width * fit), stageHeight / (SCREEN.height * fit));
  const screenWidth = SCREEN.width * fit * maxZoom;
  const screenHeight = SCREEN.height * fit * maxZoom;

  setBox(scene, sceneLeft, sceneTop, PHOTO.width * fit, PHOTO.height * fit);
  scene.style.transformOrigin = `${originX}px ${originY}px`;
  setBox(
    screen,
    (stageWidth - screenWidth) / 2,
    (stageHeight - screenHeight) / 2,
    screenWidth,
    screenHeight,
  );
  setBox(
    screenContent,
    (screenWidth - stageWidth) / 2,
    (screenHeight - stageHeight) / 2 + NAVBAR_HEIGHT,
    stageWidth,
    stageHeight - NAVBAR_HEIGHT,
  );

  const screenCenterX = sceneLeft + originX;
  const screenCenterY = sceneTop + originY;
  return {
    stageWidth,
    stageHeight,
    stickyTop: parseFloat(getComputedStyle(stage).top) || 0,
    screenCenterX,
    screenCenterY,
    offsetX: stageWidth / 2 - screenCenterX,
    offsetY: stageHeight / 2 - screenCenterY,
    maxZoom,
  };
}

type HeroLaptopZoomProps = {
  isAuthenticated: boolean;
};

export function HeroLaptopZoom({ isAuthenticated }: HeroLaptopZoomProps) {
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const depthBlurRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const screenContentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    const scene = sceneRef.current;
    const depthBlur = depthBlurRef.current;
    const copy = copyRef.current;
    const scrim = scrimRef.current;
    const screen = screenRef.current;
    const screenContent = screenContentRef.current;
    if (!track || !stage || !scene || !depthBlur || !copy || !scrim || !screen || !screenContent) {
      return;
    }

    const animated = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const parts = { stage, scene, screen, screenContent };
    let layout = layoutStage(parts);
    let frame = 0;

    const render = () => {
      frame = 0;
      const travel = track.offsetHeight - stage.offsetHeight;
      const progress =
        travel > 0 ? clamp01((layout.stickyTop - track.getBoundingClientRect().top) / travel) : 0;

      const copyOpacity = 1 - clamp01(progress / COPY_FADE_END);
      copy.style.opacity = `${copyOpacity}`;
      copy.style.transform = `translate3d(0, ${-48 * (1 - copyOpacity)}px, 0)`;
      copy.style.visibility = copyOpacity === 0 ? "hidden" : "visible";
      scrim.style.opacity = `${copyOpacity}`;

      const zoom = easeInOutCubic(clamp01((progress - ZOOM_START) / (ZOOM_END - ZOOM_START)));
      const scale = layout.maxZoom ** zoom;
      const travelRatio = layout.maxZoom > 1 ? (scale - 1) / (layout.maxZoom - 1) : 0;
      const shiftX = layout.offsetX * travelRatio;
      const shiftY = layout.offsetY * travelRatio;
      scene.style.transform = `translate3d(${shiftX}px, ${shiftY}px, 0) scale(${scale})`;
      depthBlur.style.opacity = `${clamp01(zoom * 1.8)}`;

      const screenX = layout.screenCenterX + shiftX - layout.stageWidth / 2;
      const screenY = layout.screenCenterY + shiftY - layout.stageHeight / 2;
      screen.style.transform = `translate3d(${screenX}px, ${screenY}px, 0) scale(${scale / layout.maxZoom})`;
      screen.style.opacity = `${clamp01((zoom - SCREEN_FADE_START) / SCREEN_FADE_LENGTH)}`;
    };

    const schedule = () => {
      if (frame === 0) frame = requestAnimationFrame(render);
    };

    const relayout = () => {
      layout = layoutStage(parts);
      if (animated) render();
    };

    const resizeObserver = new ResizeObserver(relayout);
    resizeObserver.observe(stage);
    if (animated) window.addEventListener("scroll", schedule, { passive: true });

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section
      ref={trackRef}
      aria-labelledby="hero-title"
      className="relative -mt-[72px] h-[320svh] w-full motion-reduce:h-auto"
    >
      <div
        ref={stageRef}
        className="sticky top-0 h-svh min-h-[620px] w-full overflow-hidden bg-[#1b1830] motion-reduce:relative"
      >
        <div ref={sceneRef} aria-hidden="true" className="absolute will-change-transform">
          <Image
            src="/images/hero-rooftop-desk.webp"
            alt=""
            fill
            preload
            sizes="100vw"
            className="select-none object-cover"
          />
          <div
            ref={depthBlurRef}
            className="absolute inset-0 opacity-0"
            style={{ maskImage: DEPTH_BLUR_MASK, WebkitMaskImage: DEPTH_BLUR_MASK }}
          >
            <Image
              src="/images/hero-rooftop-desk-blur.webp"
              alt=""
              fill
              sizes="50vw"
              className="select-none object-cover"
            />
          </div>
        </div>

        <div
          ref={scrimRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(18,16,34,0.62)_0%,rgba(18,16,34,0.28)_38%,rgba(18,16,34,0)_58%,rgba(18,16,34,0.35)_100%)]"
        >
          <div className="absolute inset-x-0 bottom-6 flex flex-col items-center gap-1 text-xs font-medium tracking-wide text-white/75 motion-reduce:hidden">
            <span>Gulir untuk masuk</span>
            <ChevronDown className="h-4 w-4 animate-bounce" />
          </div>
        </div>

        <div
          ref={screenRef}
          aria-hidden="true"
          className="pointer-events-none absolute origin-center overflow-hidden bg-canvas opacity-0 motion-reduce:hidden"
        >
          <div ref={screenContentRef} className="absolute">
            <LaptopScreenDashboard />
          </div>
        </div>

        <div
          ref={copyRef}
          className="relative z-10 mx-auto flex max-w-3xl flex-col items-center px-4 pt-[calc(72px+clamp(40px,9vh,96px))] text-center text-white sm:px-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-medium tracking-wide backdrop-blur-[20px]">
            <Sparkles className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
            <span>Siap Membantu Bisnis Impianmu</span>
          </div>

          <h1
            id="hero-title"
            className="mt-6 text-[clamp(34px,5vw,64px)] font-medium leading-[1.08] tracking-[-0.02em] [text-shadow:0_2px_24px_rgba(18,16,34,0.45)]"
          >
            Bangun bisnis Anda <span className="text-[#c9cfff]">dengan langkah pasti.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-[1.6] text-white/85 [text-shadow:0_1px_12px_rgba(18,16,34,0.5)] sm:text-lg">
            Mulai dari memilih lokasi potensial, menghitung modal dan balik modal, menyusun strategi
            AI, hingga menyiapkan izin usaha—semua dalam satu rencana bisnis berbasis data.
          </p>

          <div className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
            {isAuthenticated ? (
              <Link
                href="/dashboard"
                className="mercury-btn-primary inline-flex h-12 w-full items-center justify-center gap-2 rounded-4xl px-7 text-sm font-medium shadow-lg shadow-accent/25 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft sm:w-auto"
              >
                <span>Buka Dashboard</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  href="/daftar"
                  className="mercury-btn-primary inline-flex h-12 w-full items-center justify-center gap-2 rounded-4xl px-7 text-sm font-medium shadow-lg shadow-accent/25 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft sm:w-auto"
                >
                  <span>Buat Akun Gratis</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/masuk"
                  className="inline-flex h-12 w-full items-center justify-center rounded-4xl border border-white/25 bg-white/10 px-7 text-sm font-medium text-white backdrop-blur-[20px] transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft sm:w-auto"
                >
                  Masuk
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
