"use client";

import { ArrowRight, ChevronDown } from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { tx, useLocale } from "@/lib/client/locale";

const LaptopScreenDashboard = dynamic(
  () => import("./LaptopScreenDashboard").then((module) => module.LaptopScreenDashboard),
  { ssr: false, loading: () => null },
);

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
const SKY_BLUR_MASK = "linear-gradient(180deg, black 0%, black 36%, transparent 56%)";
const SCENE_TOP_BIAS = 0.2;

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
  const sceneTop = (stageHeight - PHOTO.height * fit) * SCENE_TOP_BIAS;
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
  const { locale } = useLocale();
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const depthBlurRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const screenContentRef = useRef<HTMLDivElement>(null);
  const staticPreviewRef = useRef<HTMLDivElement>(null);
  const screenRequestedRef = useRef(false);
  const [showScreen, setShowScreen] = useState(false);
  const [showStaticPreview, setShowStaticPreview] = useState(false);

  useEffect(() => {
    const preview = staticPreviewRef.current;
    if (!preview) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || entry.boundingClientRect.width === 0) return;
        setShowStaticPreview(true);
        observer.disconnect();
      },
      { rootMargin: "200px 0px" },
    );
    observer.observe(preview);
    return () => observer.disconnect();
  }, []);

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

    const motion = window.matchMedia(
      "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
    );
    const parts = { stage, scene, screen, screenContent };
    let layout = layoutStage(parts);
    let frame = 0;

    const render = () => {
      frame = 0;
      if (!motion.matches) {
        copy.style.removeProperty("opacity");
        copy.style.removeProperty("transform");
        copy.style.removeProperty("visibility");
        scrim.style.removeProperty("opacity");
        scene.style.transform = "none";
        depthBlur.style.opacity = "0";
        screen.style.opacity = "0";
        return;
      }

      const travel = track.offsetHeight - stage.offsetHeight;
      const progress =
        travel > 0 ? clamp01((layout.stickyTop - track.getBoundingClientRect().top) / travel) : 0;

      if (progress > ZOOM_START && !screenRequestedRef.current) {
        screenRequestedRef.current = true;
        setShowScreen(true);
      }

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
      if (motion.matches && frame === 0) frame = requestAnimationFrame(render);
    };

    const relayout = () => {
      layout = layoutStage(parts);
      render();
    };

    const resizeObserver = new ResizeObserver(relayout);
    resizeObserver.observe(stage);
    window.addEventListener("scroll", schedule, { passive: true });
    motion.addEventListener("change", relayout);
    render();

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("scroll", schedule);
      motion.removeEventListener("change", relayout);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section
      ref={trackRef}
      aria-labelledby="hero-title"
      className="relative -mt-[72px] w-full lg:h-[320svh] motion-reduce:lg:h-auto"
    >
      <div
        ref={stageRef}
        className="hero-stage relative top-0 h-svh min-h-[620px] w-full overflow-hidden bg-[#1b1830] lg:sticky motion-reduce:lg:relative"
      >
        <div ref={sceneRef} aria-hidden="true" className="hero-scene will-change-transform">
          <Image
            src="/images/hero-rooftop-desk.webp"
            alt=""
            fill
            loading="eager"
            fetchPriority="high"
            sizes="100vw"
            className="select-none object-cover"
          />
          <div
            className="absolute inset-0"
            style={{ maskImage: SKY_BLUR_MASK, WebkitMaskImage: SKY_BLUR_MASK }}
          >
            <Image
              src="/images/hero-rooftop-desk-blur.webp"
              alt=""
              fill
              loading="lazy"
              fetchPriority="low"
              sizes="50vw"
              className="select-none object-cover"
            />
          </div>
          <div
            ref={depthBlurRef}
            className="absolute inset-0 opacity-0"
            style={{ maskImage: DEPTH_BLUR_MASK, WebkitMaskImage: DEPTH_BLUR_MASK }}
          >
            {showScreen ? (
              <Image
                src="/images/hero-rooftop-desk-blur.webp"
                alt=""
                fill
                loading="lazy"
                fetchPriority="low"
                sizes="50vw"
                className="select-none object-cover"
              />
            ) : null}
          </div>
        </div>

        <div
          ref={scrimRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_42%_at_50%_30%,rgba(18,16,34,0.5),rgba(18,16,34,0)_72%),linear-gradient(180deg,rgba(18,16,34,0.55)_0%,rgba(18,16,34,0.2)_40%,rgba(18,16,34,0)_58%,rgba(18,16,34,0.35)_100%)]"
        >
          <div className="absolute inset-x-0 bottom-6 flex flex-col items-center gap-1 text-xs font-medium tracking-wide text-white/75 motion-reduce:hidden">
            <span>{tx(locale, "Gulir untuk masuk", "Scroll to explore")}</span>
            <ChevronDown className="h-4 w-4 animate-bounce" />
          </div>
        </div>

        <div
          ref={screenRef}
          aria-hidden="true"
          className="pointer-events-none absolute hidden origin-center overflow-hidden bg-canvas opacity-0 lg:block motion-reduce:lg:hidden"
        >
          <div ref={screenContentRef} className="absolute">
            {showScreen ? <LaptopScreenDashboard embedded /> : null}
          </div>
        </div>

        <div
          ref={copyRef}
          className="relative z-10 mx-auto flex max-w-3xl flex-col items-center px-4 pt-[calc(72px+clamp(20px,5vh,64px))] text-center text-white sm:px-6"
        >
          <h1
            id="hero-title"
            className="text-[clamp(32px,4.4vw,56px)] font-medium leading-[1.1] tracking-[-0.02em] [text-shadow:0_2px_20px_rgba(18,16,34,0.5)]"
          >
            {tx(locale, "Bangun bisnis Anda ", "Build your business ")}{" "}
            <span className="block text-[#d6dbff]">
              {tx(locale, "dengan langkah pasti.", "with clear, measured steps.")}
            </span>
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-[1.55] text-white/90 [text-shadow:0_1px_10px_rgba(18,16,34,0.6)] sm:text-lg">
            {tx(
              locale,
              "Pilih lokasi atau niche marketplace, hitung modal dan balik modal, susun strategi AI, sampai siapkan izin usaha. Semua dalam satu rencana bisnis berbasis data.",
              "Pick a location or marketplace niche, calculate capital and break-even, build AI strategy, and prepare permits. All in one data-driven business plan.",
            )}
          </p>

          <div className="mt-7 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
            {isAuthenticated ? (
              <Link
                prefetch={false}
                href="/dashboard"
                className="mercury-btn-primary inline-flex h-12 w-full items-center justify-center gap-2 rounded-4xl px-7 text-sm font-medium shadow-lg shadow-accent/25 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft sm:w-auto"
              >
                <span>{tx(locale, "Buka Dashboard", "Open Dashboard")}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  prefetch={false}
                  href="/daftar"
                  className="mercury-btn-primary inline-flex h-12 w-full items-center justify-center gap-2 rounded-4xl px-7 text-sm font-medium shadow-lg shadow-accent/25 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft sm:w-auto"
                >
                  <span>{tx(locale, "Buat Akun Gratis", "Create Free Account")}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  prefetch={false}
                  href="/masuk"
                  className="inline-flex h-12 w-full items-center justify-center rounded-4xl border border-white/25 bg-white/10 px-7 text-sm font-medium text-white backdrop-blur-[20px] transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft sm:w-auto"
                >
                  {tx(locale, "Masuk", "Sign In")}
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
      <div
        ref={staticPreviewRef}
        className="min-h-64 bg-canvas px-4 py-8 sm:px-6 lg:hidden motion-reduce:lg:block"
      >
        {showStaticPreview ? <LaptopScreenDashboard /> : null}
      </div>
    </section>
  );
}
