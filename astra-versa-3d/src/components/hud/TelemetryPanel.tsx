import { useMissionStore } from '../../store/useMissionStore';

export function TelemetryPanel() {
  const telemetry = useMissionStore((s) => s.telemetry);
  const isInterior = useMissionStore(
    (s) => s.scrollProgress >= 0.185 && s.scrollProgress <= 0.382
  );

  return (
    <aside
      aria-label="Telemetri kamera UAV"
      className={`font-hud border-r-2 py-1 pr-3 pl-5 text-right text-[11px] leading-relaxed text-slate-200 transition-colors ${
        isInterior
          ? 'border border-slate-700/60 border-r-amber-400/80 bg-slate-950/65 backdrop-blur-sm'
          : 'border-slate-600/70 bg-gradient-to-l from-[#07090e]/80 to-transparent'
      }`}
    >
      <div className="flex items-center justify-end gap-3 sm:gap-4">
        <div>
          <span className="text-slate-400">ALT </span>
          <span className="font-semibold text-slate-100">{telemetry.alt}M</span>
        </div>
        <div>
          <span className="text-slate-400">HDG </span>
          <span className="font-semibold text-slate-100">
            {String(telemetry.hdg).padStart(3, '0')}°
          </span>
        </div>
        <div className="hidden sm:block">
          <span className="text-slate-400">SPD </span>
          <span className="font-semibold text-slate-100">{telemetry.spd}M/S</span>
        </div>
      </div>

      <div className="mt-0.5 text-[10px] tracking-wider text-slate-400">
        {telemetry.lat.toFixed(4)}, {telemetry.lon.toFixed(4)}
      </div>

      <div className="mt-0.5 flex items-center justify-end gap-1.5 text-[10px] font-semibold tracking-widest">
        <span className="inline-block h-1.5 w-1.5 bg-amber-400" aria-hidden="true" />
        <span className="text-amber-300">{telemetry.status}</span>
      </div>
    </aside>
  );
}
