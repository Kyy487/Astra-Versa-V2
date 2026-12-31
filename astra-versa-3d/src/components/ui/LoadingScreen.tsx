import { useEffect, useRef, useState } from 'react';
import { useProgress } from '@react-three/drei';
import { useMissionStore } from '../../store/useMissionStore';

function getBootStatusLabel(pct: number): string {
  if (pct >= 100) return 'SYSTEM READY';
  if (pct >= 66) return 'ASSEMBLING LANDMARKS & LAB I-WILL...';
  if (pct >= 31) return 'LOADING GEOJSON ITENAS BANDUNG...';
  return 'INITIALIZING 3D ENGINE...';
}

export function LoadingScreen() {
  const mapLoadState = useMissionStore((s) => s.mapLoadState);
  const mapError = useMissionStore((s) => s.mapError);
  const retryMapLoad = useMissionStore((s) => s.retryMapLoad);
  const canvasCreated = useMissionStore((s) => s.canvasCreated);
  const firstFrameReady = useMissionStore((s) => s.firstFrameReady);
  const setSplashActive = useMissionStore((s) => s.setSplashActive);

  const { active: dreiActive, progress: dreiProgress, total: dreiTotal } = useProgress();

  const [displayProgress, setDisplayProgress] = useState(0);
  const [isExiting, setIsExiting] = useState(false);
  const [unmounted, setUnmounted] = useState(false);

  const currentRef = useRef(0);
  const targetRef = useRef(26);
  const completionTriggeredRef = useRef(false);

  // Compute real boot target progress from WebGL Canvas, Drei Asset Loader, GeoJSON fetch & GPU first-frame paint
  useEffect(() => {
    if (mapLoadState === 'error') {
      targetRef.current = Math.max(currentRef.current, 54);
      return;
    }

    let nextTarget = 26;
    if (canvasCreated) {
      nextTarget = 46;
    }
    if (dreiTotal > 0) {
      nextTarget = Math.max(nextTarget, 34 + (dreiProgress / 100) * 32);
    }
    if (mapLoadState === 'ready') {
      nextTarget = Math.max(nextTarget, 84);
    }
    if (canvasCreated && mapLoadState === 'ready' && firstFrameReady && !dreiActive) {
      nextTarget = 100;
    }

    targetRef.current = Math.max(targetRef.current, nextTarget);
  }, [canvasCreated, dreiActive, dreiProgress, dreiTotal, firstFrameReady, mapLoadState]);

  // Smooth RAF progress easing (never jumps harshly 0 -> 100)
  useEffect(() => {
    if (unmounted) return undefined;

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.06);
      lastTime = now;

      const target = targetRef.current;
      const diff = target - currentRef.current;

      if (diff > 0.02) {
        // Capped smooth ramp so progress visibly glides through 0-30%, 31-65%, 66-95%, 100%
        const maxRate = target >= 100 ? 64 : 46;
        const delta = Math.min(diff, Math.max(diff * 4.2, 16) * dt, maxRate * dt);
        currentRef.current = Math.min(100, currentRef.current + delta);
        setDisplayProgress(currentRef.current);
      } else if (target >= 100 && currentRef.current < 100) {
        currentRef.current = 100;
        setDisplayProgress(100);
      }

      if (currentRef.current < 100) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [unmounted]);

  // Hold cleanly for 450ms at 100% ("SYSTEM READY"), then fade out over 700ms and unmount
  useEffect(() => {
    if (displayProgress < 100 || completionTriggeredRef.current) return undefined;
    completionTriggeredRef.current = true;

    let unmountTimer = 0;
    const holdTimer = window.setTimeout(() => {
      setIsExiting(true);
      unmountTimer = window.setTimeout(() => {
        setSplashActive(false);
        setUnmounted(true);
      }, 700);
    }, 450);

    return () => {
      window.clearTimeout(holdTimer);
      window.clearTimeout(unmountTimer);
    };
  }, [displayProgress, setSplashActive]);

  // Block accidental wheel / touch scroll while splash overlay is active
  useEffect(() => {
    if (unmounted) return undefined;

    window.scrollTo(0, 0);
    const blockScroll = (ev: Event) => {
      ev.preventDefault();
    };
    window.addEventListener('wheel', blockScroll, { passive: false });
    window.addEventListener('touchmove', blockScroll, { passive: false });
    return () => {
      window.removeEventListener('wheel', blockScroll);
      window.removeEventListener('touchmove', blockScroll);
    };
  }, [unmounted]);

  if (unmounted) return null;

  const pct = Math.min(100, Math.round(displayProgress));
  const statusText = getBootStatusLabel(pct);
  const isReady = pct >= 100;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Memuat aplikasi Astra Versa ${pct} persen`}
      style={{
        background:
          'radial-gradient(circle at 50% 45%, #111622 0%, #0b0f19 52%, #07090f 100%)',
      }}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-6 select-none transition-all duration-700 ease-out ${
        isExiting ? 'pointer-events-none scale-[1.02] opacity-0' : 'scale-100 opacity-100'
      }`}
    >
      {/* Lightweight Inline SVG Architectural Blueprint Layer (fine grid + subtle perspective drafting lines) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="splash-blueprint-drift pointer-events-none absolute inset-0 h-full w-full text-sky-100"
      >
        <defs>
          <pattern id="splash-grid-minor" width="48" height="48" patternUnits="userSpaceOnUse">
            <path
              d="M 48 0 L 0 0 0 48"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.55"
              strokeOpacity="0.45"
            />
          </pattern>
          <pattern id="splash-grid-major" width="192" height="192" patternUnits="userSpaceOnUse">
            <rect width="192" height="192" fill="url(#splash-grid-minor)" />
            <path
              d="M 192 0 L 0 0 0 192"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeOpacity="0.7"
            />
          </pattern>
        </defs>

        <rect width="1440" height="900" fill="url(#splash-grid-major)" />

        {/* Subtle Architectural Elevation & Horizon Perspective Lines */}
        <g stroke="currentColor" fill="none" strokeOpacity="0.55">
          {/* Horizon datum */}
          <line x1="0" y1="620" x2="1440" y2="620" strokeWidth="0.9" strokeDasharray="6 8" />
          {/* Perspective sightlines converging gently behind centerpiece */}
          <line x1="720" y1="420" x2="0" y2="860" strokeWidth="0.65" />
          <line x1="720" y1="420" x2="1440" y2="860" strokeWidth="0.65" />
          <line x1="720" y1="420" x2="180" y2="0" strokeWidth="0.5" strokeDasharray="4 10" />
          <line x1="720" y1="420" x2="1260" y2="0" strokeWidth="0.5" strokeDasharray="4 10" />

          {/* Minimalist architectural building elevation outlines left & right */}
          <path d="M 96 620 L 96 470 L 240 470 L 240 620" strokeWidth="0.9" />
          <path d="M 136 470 L 136 410 L 210 410 L 210 470" strokeWidth="0.75" />
          <path d="M 272 620 L 272 520 L 418 520 L 418 620" strokeWidth="0.75" />
          <path d="M 1030 620 L 1030 505 L 1164 465 L 1296 505 L 1296 620" strokeWidth="0.9" />
          <line x1="1030" y1="505" x2="1296" y2="505" strokeWidth="0.6" />
          <line x1="1164" y1="465" x2="1164" y2="620" strokeWidth="0.5" strokeDasharray="3 5" />

          {/* Subtle UAV orbital calibration rings around centerpiece */}
          <circle cx="720" cy="400" r="245" strokeWidth="0.65" strokeDasharray="3 9" />
          <circle cx="720" cy="400" r="340" strokeWidth="0.45" strokeDasharray="2 12" />
          {/* Corner architectural crop registration ticks */}
          <path d="M 48 84 L 48 48 L 84 48" strokeWidth="1.1" />
          <path d="M 1392 84 L 1392 48 L 1356 48" strokeWidth="1.1" />
          <path d="M 48 816 L 48 852 L 84 852" strokeWidth="1.1" />
          <path d="M 1392 816 L 1392 852 L 1356 852" strokeWidth="1.1" />
        </g>
      </svg>

      {/* Soft Warm Orange-Amber Ambient Glow Behind Central Logo */}
      <div
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(circle, rgba(249, 115, 22, 0.13) 0%, rgba(249, 115, 22, 0.04) 45%, transparent 72%)',
        }}
        className="pointer-events-none absolute top-1/2 left-1/2 h-[440px] w-[440px] -translate-x-1/2 -translate-y-[58%] rounded-full blur-2xl"
      />

      {/* Centerpiece Stack */}
      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center text-center">
        {/* Official Dark-Mode Lab I-Will Logo */}
        <div className="mb-7 flex items-center justify-center">
          <img
            src="/textures/logo-iwill-dark.png"
            alt="Logo Lab I-Will Itenas Bandung"
            width={126}
            height={89}
            decoding="sync"
            fetchPriority="high"
            className="splash-logo-breathe h-auto w-[114px] select-none md:w-[128px]"
          />
        </div>

        {/* Main Display Title */}
        <h1 className="font-display pl-[0.25em] text-3xl font-bold tracking-[0.25em] text-white uppercase md:text-5xl">
          ASTRA VERSA
        </h1>

        {/* Official Lab I-Will Identity Subtitle */}
        <p className="font-hud mt-3.5 max-w-xl text-[10px] leading-relaxed tracking-[0.22em] text-slate-300/80 uppercase sm:text-[11px] md:text-xs">
          INNOVATIVE WORKING-SPACE INTEGRATED LIVING LABORATORY
        </p>

        {/* Minimal Divider & Lab Badge */}
        <div className="mt-4 flex items-center gap-3">
          <span className="h-px w-8 bg-white/15" aria-hidden="true" />
          <span className="font-hud rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[10px] font-medium tracking-[0.2em] text-amber-200/90 uppercase">
            LAB I-WILL • ITENAS BANDUNG
          </span>
          <span className="h-px w-8 bg-white/15" aria-hidden="true" />
        </div>

        {/* Sleek Minimalist Progress Bar + Live Boot Telemetry */}
        <div className="mt-10 w-full max-w-md">
          <div className="relative h-[2.5px] w-full overflow-visible bg-white/10">
            <div
              style={{ width: `${displayProgress}%` }}
              className="relative h-full bg-gradient-to-r from-amber-500 via-orange-400 to-amber-200"
            >
              {/* Subtle glowing tip orb at leading edge */}
              <span
                aria-hidden="true"
                className="absolute top-1/2 right-0 h-2 w-2 translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-100 shadow-[0_0_12px_3px_rgba(251,146,60,0.85)]"
              />
            </div>
          </div>

          <div className="font-hud mt-3 flex items-center justify-between gap-3 text-[11px] tracking-wider">
            <span
              className={`truncate transition-colors duration-300 ${
                isReady ? 'font-semibold text-amber-200' : 'text-slate-300/80'
              }`}
            >
              {statusText}
            </span>
            <span className="shrink-0 font-semibold text-slate-100 tabular-nums">{pct}%</span>
          </div>

          {/* Inline Graceful Retry if GeoJSON Network Load Fails */}
          {mapLoadState === 'error' && (
            <div className="font-hud mt-5 flex items-center justify-center gap-3 border border-amber-400/50 bg-amber-950/40 px-3.5 py-2 text-[11px] text-amber-100">
              <span>Gagal memuat peta: {mapError ?? 'Kesalahan jaringan'}</span>
              <button
                type="button"
                onClick={retryMapLoad}
                className="border border-amber-300/80 px-2.5 py-0.5 font-semibold text-amber-200 transition-colors hover:bg-amber-400/20"
              >
                MUAT ULANG
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Corner Avionics Metadata (Seamless Continuity with Main HUD) */}
      <div className="font-hud pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between px-4 py-4 text-[10px] tracking-[0.18em] text-slate-400/80 uppercase sm:px-6 sm:py-5">
        <span>LAB I-WILL // DIVISI DRONE RAKITAN</span>
        <span className="hidden sm:inline">-6.8981, 107.6354 • BANDUNG</span>
      </div>
    </div>
  );
}
