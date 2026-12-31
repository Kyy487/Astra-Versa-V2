import { ACTS, DRONE_HOTSPOTS, MISSION_WAYPOINTS } from '../../data/content';
import { useMissionStore } from '../../store/useMissionStore';
import { resolveAct4WpIndex } from '../../utils/act4FlightRoute';
import { playHotspotBlip, playStageBlip } from '../../utils/tacticalAudio';
import { TeamSection } from './TeamSection';

const ACT1_PHASES = [
  {
    tag: 'FASE 01 / JL. PH. H. MUSTOFA',
    title: 'Astra Versa: Divisi Drone Rakitan Itenas Bandung',
    caption:
      'Menyusuri koridor Jl. PH. H. Mustofa menuju gerbang utama dan plaza penanda Institut Teknologi Nasional.',
  },
  {
    tag: 'FASE 02 / GERBANG UTAMA & FASAD ORANYE',
    title: 'Gerbang Utama & Gedung Fasad Oranye Itenas',
    caption:
      'Melewati dinding "It\'s A Good Start", menara oranye ikonik Elektro, dan gedung Rektorat Itenas.',
  },
  {
    tag: 'FASE 03 / OVERVIEW KAMPUS ITENAS',
    title: 'Kompleks Kampus Menuju Markas Lab I-Will',
    caption:
      'Menyapu GSG Itenas, Cafetaria beratap limas, dan jajaran fakultas menuju Gedung Sistem Informatika.',
  },
] as const;

export function NarrativeOverlay() {
  const activeAct = useMissionStore((s) => s.activeAct);
  const scrollProgress = useMissionStore((s) => s.scrollProgress);
  const selectedHotspotId = useMissionStore((s) => s.selectedHotspotId);
  const setSelectedHotspotId = useMissionStore((s) => s.setSelectedHotspotId);
  const jumpToAct = useMissionStore((s) => s.jumpToAct);

  const selectedHotspot =
    DRONE_HOTSPOTS.find((h) => h.id === selectedHotspotId) ?? DRONE_HOTSPOTS[0];

  const act1PhaseIdx = scrollProgress < 0.06 ? 0 : scrollProgress < 0.13 ? 1 : 2;
  const act1Phase = ACT1_PHASES[act1PhaseIdx];

  const activeWpIdx = resolveAct4WpIndex(scrollProgress);
  const activeWp = MISSION_WAYPOINTS[activeWpIdx] ?? MISSION_WAYPOINTS[0];

  return (
    <main className="pointer-events-none relative z-30 w-full">
      {/*
        BABAK 1 (0% - 20%): Full-Screen Cinematic Caption at bottom-center freeing 85-90% of viewport.
        No bulky left card blocking Jl. PH. H. Mustofa, Plaza Signage, or Orange Facade Tower.
      */}
      {activeAct === 0 && (
        <div
          data-act1-caption
          className="pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent px-4 pt-12 pb-16 sm:px-64 sm:pb-4"
        >
          <div className="mx-auto max-w-xl text-center">
            <div className="font-hud text-[10px] font-medium tracking-widest text-amber-300">
              {act1Phase.tag}
            </div>
            <h1 className="font-display mt-0.5 text-base font-bold leading-snug tracking-tight text-slate-50 sm:text-xl">
              {act1Phase.title}
            </h1>
            <p className="mt-0.5 text-[11px] leading-snug text-slate-300 sm:text-xs">
              {act1Phase.caption}
            </p>
          </div>
        </div>
      )}

      {/*
        BABAK 4 (58% - 80%): Full-Screen Cinematic Waypoint Narrative over bottom scrim
        with responsive safe margins clearing bottom-left StageNavigator & bottom-right readout.
      */}
      {activeAct === 3 && (
        <div
          data-act4-caption
          className="pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-slate-950/92 via-slate-950/50 to-transparent px-6 pt-12 pb-20 sm:pr-[180px] sm:pb-5 sm:pl-[256px] lg:px-[264px]"
        >
          <div className="mx-auto w-full max-w-xl text-center">
            <div className="font-hud flex flex-wrap items-center justify-center gap-1.5 text-[10px] tracking-widest">
              {MISSION_WAYPOINTS.map((wp, idx) => {
                const isCurrent = idx === activeWpIdx;
                const isDone = idx < activeWpIdx;
                return (
                  <span
                    key={wp.id}
                    className={`border px-2 py-0.5 transition-colors ${
                      isCurrent
                        ? 'border-amber-400/90 bg-amber-500/15 font-semibold text-amber-200'
                        : isDone
                          ? 'border-cyan-400/60 bg-cyan-500/10 text-cyan-200'
                          : 'border-slate-700/70 bg-slate-950/50 text-slate-400'
                    }`}
                  >
                    {wp.code}
                  </span>
                );
              })}
            </div>
            <h2
              id="act-4-heading"
              className="font-display mt-1.5 text-base font-bold leading-snug tracking-tight text-slate-50 sm:text-xl"
            >
              {activeWp.code} / {activeWp.label}
            </h2>
            <p className="mt-0.5 break-words text-[11px] leading-snug text-slate-300 sm:text-xs">
              {activeWp.action}
            </p>
          </div>
        </div>
      )}

      {/*
        Soft directional left gradient backdrop for Acts 2-3 only
        (Acts 1 & 4 stay >85% unobstructed full-screen cinematic!).
      */}
      {(activeAct === 1 || activeAct === 2) && (
        <div
          className="pointer-events-none fixed inset-y-0 left-0 z-30 w-full max-w-[460px] bg-gradient-to-r from-[#070a12]/96 via-[#070a12]/84 to-transparent"
          aria-hidden="true"
        />
      )}

      {/*
        FIXED SAFE-ZONE EDITORIAL SLOT (Acts 2 and 3):
        Anchored at top-24 left-6 with minimal 1px vertical hairline & viewfinder ticks,
        preserving generous vertical breathing room above bottom-left StageNavigator.
      */}
      {(activeAct === 1 || activeAct === 2) && (
        <div
          data-narrative-card
          className="pointer-events-auto fixed top-20 left-3 z-40 w-[calc(100vw-1.5rem)] max-w-[380px] sm:top-24 sm:left-6"
        >
          {/* BABAK 2 (20% - 38%): Lab I-Will */}
          {activeAct === 1 && (
            <article
              aria-labelledby="act-2-heading"
              className="viewfinder-ticks border-l border-slate-500/45 py-2 pr-3 pl-4"
            >
              <div className="font-hud text-[10px] font-medium tracking-widest text-amber-300">
                BABAK {ACTS[1].code} / RADAR LOCK: WAY/120624409
              </div>
              <h2
                id="act-2-heading"
                className="font-display mt-1.5 text-xl font-bold leading-tight tracking-tight text-slate-50 sm:text-2xl"
              >
                {ACTS[1].title}
              </h2>
              <div className="font-hud mt-1 text-[10px] font-semibold leading-snug tracking-wide text-amber-200/95">
                Innovative Working-space Integrated Living Laboratory
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-[13px]">
                {ACTS[1].summary}
              </p>

              <dl className="font-hud mt-3 grid grid-cols-2 gap-3 border-y border-slate-700/60 py-2 text-[10px]">
                <div>
                  <dt className="text-slate-400">OBJEK PETA</dt>
                  <dd className="mt-0.5 font-medium text-slate-100">Sistem Informatika</dd>
                </div>
                <div>
                  <dt className="text-slate-400">STRUKTUR OSM</dt>
                  <dd className="mt-0.5 font-medium text-amber-200">4 Lantai (15.2 M)</dd>
                </div>
              </dl>

              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => {
                    playStageBlip();
                    jumpToAct(2);
                  }}
                  className="font-hud min-h-[36px] border border-slate-400/70 bg-slate-100/8 px-3 py-1.5 text-[11px] font-semibold tracking-wider text-slate-100 transition-colors hover:border-amber-400 hover:text-amber-200"
                >
                  INSPEKSI UNIT DRONE
                </button>
              </div>
            </article>
          )}

          {/* BABAK 3 (38% - 58%): Divisi Drone Astra Versa */}
          {activeAct === 2 && (
            <article
              aria-labelledby="act-3-heading"
              className="viewfinder-ticks border-l border-slate-500/45 py-2 pr-3 pl-4"
            >
              <div className="font-hud text-[10px] font-medium tracking-widest text-amber-300">
                BABAK {ACTS[2].code} / STUDIO INSPEKSI SUBSISTEM
              </div>
              <h2
                id="act-3-heading"
                className="font-display mt-1 text-xl font-bold leading-tight tracking-tight text-slate-50 sm:text-2xl"
              >
                {ACTS[2].title}
              </h2>

              <div
                className="mt-3 grid grid-cols-2 gap-1.5"
                role="tablist"
                aria-label="Hotspot komponen drone Astra Versa"
              >
                {DRONE_HOTSPOTS.map((hs) => {
                  const active = hs.id === selectedHotspot.id;
                  return (
                    <button
                      key={hs.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        playHotspotBlip();
                        setSelectedHotspotId(hs.id);
                      }}
                      className={`font-hud min-h-[38px] border-l-2 px-2.5 py-1.5 text-left text-[10px] transition-colors ${
                        active
                          ? 'border-amber-400 bg-slate-100/10 text-slate-50'
                          : 'border-slate-700 bg-slate-900/45 text-slate-300 hover:border-slate-400 hover:text-slate-100'
                      }`}
                    >
                      <span
                        className={`block text-[9px] tracking-widest ${
                          active ? 'text-amber-300' : 'text-slate-400'
                        }`}
                      >
                        {hs.code}
                      </span>
                      <span className="mt-0.5 block font-semibold leading-tight">
                        {hs.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div role="tabpanel" className="mt-3 border-t border-slate-700/60 pt-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold text-slate-50">
                    {selectedHotspot.name}
                  </h3>
                  <span className="font-hud text-[9px] tracking-wider text-amber-300">
                    {selectedHotspot.subsystem}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-snug text-slate-300">
                  {selectedHotspot.summary}
                </p>
                <ul className="mt-2 space-y-0.5 text-[11px] leading-snug text-slate-300">
                  {selectedHotspot.specs.slice(0, 2).map((spec) => (
                    <li key={spec} className="flex items-start gap-1.5">
                      <span className="font-hud text-amber-400" aria-hidden="true">
                        /
                      </span>
                      <span>{spec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          )}
        </div>
      )}

      {/* BABAK 5 (82% - 100%): Team Roster over calm matte charcoal vignette backdrop */}
      {activeAct === 4 && (
        <div
          data-team-overlay
          className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center bg-[#070a12]/78 px-3 pt-20 pb-20 backdrop-blur-sm sm:pr-6 sm:pl-[248px]"
        >
          <TeamSection />
        </div>
      )}

      {/* Scroll-track height bands driving Lenis + GSAP ScrollTrigger 0.0 -> 1.0 */}
      <div aria-hidden="true">
        <section id="act-1" className="h-[115vh]" />
        <section id="act-2" className="h-[115vh]" />
        <section id="act-3" className="h-[115vh]" />
        <section id="act-4" className="h-[125vh]" />
        <section id="act-5" className="h-[100vh]" />
      </div>
    </main>
  );
}
