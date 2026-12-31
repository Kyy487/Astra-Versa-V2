import { Link } from 'react-router-dom';
import { ACTS } from '../../data/content';
import { useMissionStore } from '../../store/useMissionStore';
import { playStageBlip } from '../../utils/tacticalAudio';
import { CompassTape } from './CompassTape';
import { TelemetryPanel } from './TelemetryPanel';
import { StageNavigator } from './StageNavigator';

export function TacticalHUD() {
  const activeAct = useMissionStore((s) => s.activeAct);
  const scrollProgress = useMissionStore((s) => s.scrollProgress);
  const jumpToAct = useMissionStore((s) => s.jumpToAct);

  const actDef = ACTS[activeAct] ?? ACTS[0];
  const pct = Math.round(scrollProgress * 100);
  const isInterior = scrollProgress >= 0.185 && scrollProgress <= 0.382;

  // Brief tactical scanline/optical shutter transition at zone cuts:
  //  - 0.182..0.204 entering Lab I-Will Interior
  //  - 0.372..0.388 exiting Lab I-Will into Act 3 Drone Studio
  //  - 0.570..0.586 launching Act 4 Campus Waypoint Mission
  const enterPulse =
    scrollProgress >= 0.182 && scrollProgress <= 0.204
      ? Math.sin(((scrollProgress - 0.182) / 0.022) * Math.PI)
      : 0;
  const exitPulse =
    scrollProgress >= 0.372 && scrollProgress <= 0.388
      ? Math.sin(((scrollProgress - 0.372) / 0.016) * Math.PI)
      : 0;
  const launchPulse =
    scrollProgress >= 0.564 && scrollProgress <= 0.578
      ? Math.sin(((scrollProgress - 0.564) / 0.014) * Math.PI)
      : 0;
  const shutterIntensity = Math.max(enterPulse, exitPulse, launchPulse);
  const shutterLabel =
    launchPulse >= enterPulse && launchPulse >= exitPulse
      ? 'MISSION LINK // LAUNCHING WAYPOINT RUN'
      : enterPulse >= exitPulse
        ? 'OPTICAL LINK // ENTERING LAB I-WILL'
        : 'STUDIO LINK // ASTRA VERSA AIRFRAME';

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between p-3 sm:p-6">
      {/* Tactical Optical Transition Shutter + Scanline Sweep during Outdoor <-> Lab I-Will Cut */}
      {shutterIntensity > 0.02 && (
        <div
          aria-hidden="true"
          style={{ opacity: shutterIntensity }}
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#060911]/92"
        >
          <div
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(148,163,184,0.18) 0px, rgba(148,163,184,0.18) 1px, transparent 1px, transparent 4px)',
            }}
          />
          <div className="font-hud relative border-x border-amber-400/80 px-5 py-2 text-[11px] font-semibold tracking-[0.26em] text-amber-200">
            {shutterLabel}
          </div>
        </div>
      )}
      {/* Top Bar: Callsign (top-left) | Compass Tape (top-center) | Telemetry (top-right) */}
      <div className="grid grid-cols-[1fr_auto] items-start gap-2 sm:grid-cols-[1fr_auto_1fr]">
        <header className="flex items-start">
          <button
            type="button"
            onClick={() => {
              playStageBlip();
              jumpToAct(0);
            }}
            className={`pointer-events-auto border-l-2 border-amber-400/90 py-1 pr-5 pl-3 text-left transition-colors hover:border-slate-100 ${
              isInterior
                ? 'bg-slate-950/65 backdrop-blur-sm'
                : 'bg-gradient-to-r from-[#07090e]/80 to-transparent'
            }`}
            aria-label="Astra Versa, kembali ke Babak 1"
          >
            <div className="font-hud text-xs font-semibold tracking-widest text-slate-100">
              ASTRA VERSA
            </div>
            <div className="font-hud mt-0.5 text-[10px] tracking-wider text-slate-400">
              LAB I-WILL / ITENAS BANDUNG
            </div>
          </button>
        </header>

        <div className="hidden justify-center sm:flex">
          <CompassTape />
        </div>

        <div className="flex justify-end">
          <TelemetryPanel />
        </div>
      </div>

      {/* Ultra-minimalist drone viewfinder crosshair reticle (opacity-15, Acts 1-4) */}
      {activeAct <= 3 && (
        <div
          className="pointer-events-none fixed top-1/2 left-1/2 hidden h-28 w-28 -translate-x-1/2 -translate-y-1/2 opacity-15 sm:block"
          aria-hidden="true"
        >
          <span className="absolute top-0 left-0 h-2.5 w-2.5 border-t border-l border-slate-200" />
          <span className="absolute top-0 right-0 h-2.5 w-2.5 border-t border-r border-slate-200" />
          <span className="absolute bottom-0 left-0 h-2.5 w-2.5 border-b border-l border-slate-200" />
          <span className="absolute right-0 bottom-0 h-2.5 w-2.5 border-r border-b border-slate-200" />
          <span className="absolute top-1/2 left-3 h-px w-6 -translate-y-1/2 bg-slate-200" />
          <span className="absolute top-1/2 right-3 h-px w-6 -translate-y-1/2 bg-slate-200" />
          <span className="absolute top-3 left-1/2 h-6 w-px -translate-x-1/2 bg-slate-200" />
          <span className="absolute bottom-3 left-1/2 h-6 w-px -translate-x-1/2 bg-slate-200" />
          <span className="absolute top-1/2 left-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 bg-amber-300" />
        </div>
      )}

      {/* Bottom Bar: 5-Stage Navigator (bottom-left) | GCS CTA + Sector & Progress Readout (bottom-right) */}
      <div className="flex items-end justify-between gap-2">
        <StageNavigator />

        <div className="flex flex-col items-end gap-2">
          <Link
            to="/dashboard"
            onClick={() => playStageBlip()}
            className="font-hud pointer-events-auto inline-flex items-center gap-2 border border-amber-400/85 bg-[#0a0e18]/90 px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] text-amber-200 backdrop-blur-sm transition-colors hover:border-slate-100 hover:bg-amber-400/15 hover:text-slate-50"
          >
            <span className="inline-block h-1.5 w-1.5 bg-[#E61919]" aria-hidden="true" />
            <span>BUKA GCS / DASHBOARD</span>
            <span aria-hidden="true">&rarr;</span>
          </Link>

          <div
            className={`flex flex-col items-end gap-1 transition-colors ${
              isInterior
                ? 'border border-slate-700/60 bg-slate-950/65 px-3 py-1.5 backdrop-blur-sm'
                : ''
            }`}
          >
            <div
              className={`font-hud hidden text-[10px] tracking-widest lg:block ${
                isInterior ? 'text-slate-200' : 'text-slate-400'
              }`}
            >
              {actDef.sector}
            </div>
            <div
              className="font-hud border-r-2 border-amber-400/80 pr-2.5 text-xs font-semibold tracking-widest text-slate-100"
              aria-label={`Progres scroll misi ${pct} persen`}
            >
              {String(pct).padStart(2, '0')}%
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
