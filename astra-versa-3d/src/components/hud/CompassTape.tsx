import { useMissionStore } from '../../store/useMissionStore';

const PIXELS_PER_DEGREE = 2.4;
const TICK_STEP = 15;

const CARDINALS: Record<number, string> = {
  0: 'N',
  45: 'NE',
  90: 'E',
  135: 'SE',
  180: 'S',
  225: 'SW',
  270: 'W',
  315: 'NW',
};

const TICKS: { deg: number; label: string; isCardinal: boolean }[] = [];
for (let d = -180; d <= 540; d += TICK_STEP) {
  const normalized = ((d % 360) + 360) % 360;
  const cardinal = CARDINALS[normalized];
  TICKS.push({
    deg: d,
    label: cardinal ?? (normalized % 30 === 0 ? String(normalized).padStart(3, '0') : ''),
    isCardinal: Boolean(cardinal),
  });
}

export function CompassTape() {
  const heading = useMissionStore((s) => s.telemetry.hdg);
  const isInterior = useMissionStore(
    (s) => s.scrollProgress >= 0.185 && s.scrollProgress <= 0.382
  );

  return (
    <div
      className={`font-hud hidden flex-col items-center transition-colors sm:flex ${
        isInterior
          ? 'border border-slate-700/60 bg-slate-950/65 px-2.5 py-1.5 backdrop-blur-sm'
          : ''
      }`}
      aria-label={`Kompas arah kamera ${heading} derajat`}
    >
      <div
        className={`relative h-7 w-52 overflow-hidden border-b border-slate-700/70 md:w-72 ${
          isInterior ? 'bg-slate-950/40' : 'bg-[#07090e]/55'
        }`}
      >
        {/* Center amber index tick */}
        <div
          className="absolute top-0 left-1/2 z-10 h-2.5 w-px -translate-x-1/2 bg-amber-400"
          aria-hidden="true"
        />

        {/* Sliding degree ticks */}
        <div
          className="absolute inset-y-0 left-1/2 will-change-transform"
          style={{
            transform: `translateX(${-heading * PIXELS_PER_DEGREE}px)`,
          }}
        >
          {TICKS.map((tick) => (
            <div
              key={tick.deg}
              className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
              style={{ left: `${tick.deg * PIXELS_PER_DEGREE}px` }}
            >
              <span
                className={`block w-px ${
                  tick.isCardinal ? 'h-2 bg-slate-200' : 'h-1.5 bg-slate-600'
                }`}
              />
              {tick.label && (
                <span
                  className={`mt-0.5 text-[9px] leading-none tracking-wider ${
                    tick.isCardinal ? 'font-semibold text-slate-100' : 'text-slate-400'
                  }`}
                >
                  {tick.label}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Numeric heading readout directly beneath reticle */}
      <div className="mt-1 text-[10px] font-semibold tracking-widest text-amber-300">
        {String(heading).padStart(3, '0')}°
      </div>
    </div>
  );
}
