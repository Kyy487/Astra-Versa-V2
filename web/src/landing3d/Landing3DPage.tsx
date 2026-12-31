import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { ACTS } from "./data/content";
import { useMissionStore } from "./store/useMissionStore";
import { unlockTacticalAudio } from "./utils/tacticalAudio";
import { AstraVersaCanvas } from "./components/scene/AstraVersaCanvas";
import { TacticalHUD } from "./components/hud/TacticalHUD";
import { NarrativeOverlay } from "./components/hud/NarrativeOverlay";
import { TeamMemberModal } from "./components/hud/TeamMemberModal";
import { LoadingScreen } from "./components/ui/LoadingScreen";
import "./landing3d.css";

gsap.registerPlugin(ScrollTrigger);

export default function Landing3DPage() {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const mapLoadState = useMissionStore((s) => s.mapLoadState);
  const mapError = useMissionStore((s) => s.mapError);
  const retryMapLoad = useMissionStore((s) => s.retryMapLoad);
  const selectedMemberId = useMissionStore((s) => s.selectedMemberId);
  const splashActive = useMissionStore((s) => s.splashActive);

  // Enable full-document scroll mode exclusively while on Landing3DPage
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("astra3d-mode");
    window.scrollTo(0, 0);
    return () => {
      html.classList.remove("astra3d-mode", "astra3d-locked");
      window.scrollTo(0, 0);
    };
  }, []);

  // Automatically unlock Web Audio API ambient + subtle tactical blips on first user gesture
  useEffect(() => {
    const handleUnlock = () => {
      unlockTacticalAudio();
    };
    const events: (keyof WindowEventMap)[] = ["pointerdown", "wheel", "keydown", "touchstart"];
    events.forEach((ev) => window.addEventListener(ev, handleUnlock, { once: true, passive: true }));
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, handleUnlock));
    };
  }, []);

  // Initialize Lenis smooth scrolling + GSAP ScrollTrigger 0.0..1.0 progress sync
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return undefined;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = new Lenis({
      duration: prefersReduced ? 0.01 : 1.15,
      smoothWheel: !prefersReduced,
      wheelMultiplier: 0.95,
    });
    lenisRef.current = lenis;

    if (useMissionStore.getState().splashActive) {
      lenis.stop();
    }

    const onLenisScroll = () => {
      ScrollTrigger.update();
    };
    lenis.on("scroll", onLenisScroll);

    const tickerFn = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(0);

    const trigger = ScrollTrigger.create({
      trigger: container,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        useMissionStore.getState().setScrollProgress(self.progress);
      },
    });

    const jumpHandler = (actIndex: number) => {
      const act = ACTS[actIndex];
      if (!act) return;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const targetY = Math.round(act.jumpProgress * maxScroll);
      if (prefersReduced) {
        window.scrollTo({ top: targetY, behavior: "auto" });
      } else {
        lenis.scrollTo(targetY, { duration: 1.1 });
      }
    };

    useMissionStore.getState().registerJumpHandler(jumpHandler);

    return () => {
      useMissionStore.getState().registerJumpHandler(null);
      trigger.kill();
      gsap.ticker.remove(tickerFn);
      lenis.off("scroll", onLenisScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Lock page scroll & Lenis cleanly while LoadingScreen or Team Member Modal is active
  useEffect(() => {
    const html = document.documentElement;
    const locked = splashActive || Boolean(selectedMemberId);
    if (locked) {
      html.classList.add("astra3d-locked");
      lenisRef.current?.stop();
      return () => {
        html.classList.remove("astra3d-locked");
        lenisRef.current?.start();
      };
    }
    html.classList.remove("astra3d-locked");
    lenisRef.current?.start();
    return undefined;
  }, [splashActive, selectedMemberId]);

  return (
    <div
      ref={scrollContainerRef}
      className="astra3d-root relative min-h-screen w-full bg-[#07090e] text-slate-100"
    >
      {/* Persistent 3D Aerospace Scene Canvas */}
      <AstraVersaCanvas />

      {/* Clean Lab Splash Loading Screen */}
      <LoadingScreen />

      {/* Runtime Map Error Banner */}
      {!splashActive && mapLoadState === "error" && (
        <div
          role="alert"
          className="font-hud fixed top-20 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 border border-amber-400/80 bg-[#1a1106]/95 px-4 py-2.5 text-xs text-amber-100"
        >
          <span>Peta Itenas gagal dimuat: {mapError ?? "Kesalahan jaringan"}.</span>
          <button
            type="button"
            onClick={retryMapLoad}
            className="border border-amber-300 px-2.5 py-1 font-semibold text-amber-200 hover:bg-amber-900/60"
          >
            MUAT ULANG
          </button>
        </div>
      )}

      {/* Fixed Real-time Editorial Avionics HUD */}
      <TacticalHUD />

      {/* 5-Act Editorial Scrollytelling Narrative & Act 5 Team Roster */}
      <NarrativeOverlay />

      {/* Act 5 Single-Screen Glassmorphism Team Member Modal */}
      <TeamMemberModal />
    </div>
  );
}
