import { useMemo, useState } from "react";
import type { TelemetrySample } from "../../types";

type TimeWindowKey = "1m" | "5m" | "10m";

export interface MultiTracePowerScopeProps {
  history: TelemetrySample[];
  cells: number;
}

const WINDOW_SECONDS: Record<TimeWindowKey, number> = {
  "1m": 60,
  "5m": 300,
  "10m": 600,
};

const X_TICKS: Record<TimeWindowKey, string[]> = {
  "1m": ["0s", "10s", "20s", "30s", "40s", "50s", "1m"],
  "5m": ["0s", "1m", "2m", "3m", "4m", "5m"],
  "10m": ["0s", "1m", "2m", "3m", "4m", "5m", "6m", "7m", "8m", "9m", "10m"],
};

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) {
    return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)} L ${(points[0].x + 0.1).toFixed(1)} ${points[0].y.toFixed(1)}`;
  }
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const cur = points[i];
    const midX = (prev.x + cur.x) / 2;
    const midY = (prev.y + cur.y) / 2;
    d += ` Q ${prev.x.toFixed(1)} ${prev.y.toFixed(1)}, ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

function buildAreaPath(linePath: string, points: { x: number; y: number }[], bottomY: number): string {
  if (!linePath || points.length < 2) return "";
  return `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${bottomY} L ${points[0].x.toFixed(1)} ${bottomY} Z`;
}

/**
 * Independent per-trace Y mapper with guaranteed top (18%) and bottom (16%) padding.
 * Prevents flat or near-max traces from sticking to the ceiling or floor of the scope.
 */
function mapBandY(
  value: number,
  minVal: number,
  maxVal: number,
  topY: number,
  bottomY: number,
  fallbackRatio: number,
): number {
  const span = maxVal - minVal;
  const norm = span > 1e-4 ? clamp((value - minVal) / span, 0, 1) : fallbackRatio;
  return bottomY - norm * (bottomY - topY);
}

export function MultiTracePowerScope({ history, cells }: MultiTracePowerScopeProps) {
  const [windowKey, setWindowKey] = useState<TimeWindowKey>("10m");
  const [showBattery, setShowBattery] = useState(true);
  const [showVoltage, setShowVoltage] = useState(true);
  const [showCurrent, setShowCurrent] = useState(true);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const windowMs = WINDOW_SECONDS[windowKey] * 1000;
  const ticks = X_TICKS[windowKey];

  const scopedSamples = useMemo(() => {
    if (history.length === 0) return [];
    const latestTime = history[history.length - 1].time;
    const cutoff = latestTime - windowMs;
    const filtered = history.filter((s) => s.time >= cutoff);
    if (filtered.length <= 160) return filtered;
    const step = Math.ceil(filtered.length / 160);
    return filtered.filter((_, i) => i % step === 0 || i === filtered.length - 1);
  }, [history, windowMs]);

  const hasData = scopedSamples.some(
    (s) =>
      typeof s.battery === "number" ||
      (typeof s.voltage === "number" && s.voltage > 0) ||
      typeof s.current === "number",
  );

  // Scope coordinate space with explicit 18% top / 16% bottom safe padding
  const W = 1000;
  const H = 120;
  const SAFE_TOP = H * 0.18; // 21.6
  const SAFE_BOTTOM = H * 0.84; // 100.8

  const traces = useMemo(() => {
    if (!hasData || scopedSamples.length === 0) {
      return {
        bat: "",
        batArea: "",
        volt: "",
        voltArea: "",
        amp: "",
        ampArea: "",
        points: [] as {
          x: number;
          batY: number | null;
          voltY: number | null;
          ampY: number | null;
          sample: TelemetrySample;
        }[],
      };
    }

    const endT = scopedSamples[scopedSamples.length - 1].time;
    const startT = Math.min(scopedSamples[0].time, endT - Math.min(windowMs, 10000));
    const spanT = Math.max(1000, endT - startT);

    // Compute per-trace dynamic bounds so traces sit in cleanly separated bands
    const batVals = scopedSamples
      .map((s) => s.battery)
      .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
    const voltVals = scopedSamples
      .map((s) => s.voltage)
      .filter((v): v is number => typeof v === "number" && Number.isFinite(v) && v > 0);
    const ampVals = scopedSamples
      .map((s) => s.current)
      .filter((v): v is number => typeof v === "number" && Number.isFinite(v))
      .map((v) => Math.max(0, v));

    const batMinRaw = batVals.length > 0 ? Math.min(...batVals) : 0;
    const batMaxRaw = batVals.length > 0 ? Math.max(...batVals) : 100;
    const batPad = Math.max(4, (batMaxRaw - batMinRaw) * 0.35);
    const batLo = Math.max(0, batMinRaw - batPad);
    const batHi = Math.min(100, batMaxRaw + batPad);

    const nominalHalf = Math.max(0.45, cells * 0.08);
    const voltMinRaw = voltVals.length > 0 ? Math.min(...voltVals) : cells * 3.3;
    const voltMaxRaw = voltVals.length > 0 ? Math.max(...voltVals) : cells * 4.2;
    const voltPad = Math.max(nominalHalf, (voltMaxRaw - voltMinRaw) * 0.4);
    const voltLo = Math.max(0, voltMinRaw - voltPad);
    const voltHi = voltMaxRaw + voltPad;

    const ampMaxRaw = ampVals.length > 0 ? Math.max(...ampVals) : 10;
    const ampLo = 0;
    const ampHi = Math.max(ampMaxRaw * 1.4, 8);

    // Distinct visual lanes inside [SAFE_TOP .. SAFE_BOTTOM]
    const batTop = SAFE_TOP;
    const batBottom = SAFE_TOP + (SAFE_BOTTOM - SAFE_TOP) * 0.56;
    const voltTop = SAFE_TOP + (SAFE_BOTTOM - SAFE_TOP) * 0.24;
    const voltBottom = SAFE_TOP + (SAFE_BOTTOM - SAFE_TOP) * 0.78;
    const ampTop = SAFE_TOP + (SAFE_BOTTOM - SAFE_TOP) * 0.36;
    const ampBottom = SAFE_BOTTOM;

    const batPts: { x: number; y: number }[] = [];
    const voltPts: { x: number; y: number }[] = [];
    const ampPts: { x: number; y: number }[] = [];
    const allPoints: {
      x: number;
      batY: number | null;
      voltY: number | null;
      ampY: number | null;
      sample: TelemetrySample;
    }[] = [];

    scopedSamples.forEach((s, idx) => {
      const x =
        scopedSamples.length === 1
          ? W * 0.5
          : clamp(((s.time - startT) / spanT) * W, 0, W);

      let batY: number | null = null;
      let voltY: number | null = null;
      let ampY: number | null = null;

      if (typeof s.battery === "number" && Number.isFinite(s.battery)) {
        batY = mapBandY(s.battery, batLo, batHi, batTop, batBottom, 0.72);
        batPts.push({ x, y: batY });
      }
      if (typeof s.voltage === "number" && Number.isFinite(s.voltage) && s.voltage > 0) {
        voltY = mapBandY(s.voltage, voltLo, voltHi, voltTop, voltBottom, 0.52);
        voltPts.push({ x, y: voltY });
      }
      if (typeof s.current === "number" && Number.isFinite(s.current)) {
        const clampedAmp = Math.max(0, s.current);
        ampY = mapBandY(clampedAmp, ampLo, ampHi, ampTop, ampBottom, 0.14);
        ampPts.push({ x, y: ampY });
      }

      // Guard against identical X coordinates on burst samples
      if (idx === 0 || x >= allPoints[allPoints.length - 1].x) {
        allPoints.push({ x, batY, voltY, ampY, sample: s });
      }
    });

    const batPath = buildSmoothPath(batPts);
    const voltPath = buildSmoothPath(voltPts);
    const ampPath = buildSmoothPath(ampPts);

    return {
      bat: batPath,
      batArea: buildAreaPath(batPath, batPts, H),
      volt: voltPath,
      voltArea: buildAreaPath(voltPath, voltPts, H),
      amp: ampPath,
      ampArea: buildAreaPath(ampPath, ampPts, H),
      points: allPoints,
    };
  }, [cells, hasData, scopedSamples, windowMs, SAFE_TOP, SAFE_BOTTOM]);

  const hovered = hoverIdx != null ? traces.points[hoverIdx] : null;

  return (
    <section className="spm-scope" aria-label="Riwayat Daya Historis Multi-Trace Power Scope">
      <div className="spm-scope-head">
        <h2 className="spm-scope-title">RIWAYAT DAYA HISTORIS // MULTI-TRACE POWER SCOPE</h2>

        <div className="spm-scope-controls">
          <div className="spm-legend-group" role="group" aria-label="Toggle trace grafik">
            <button
              type="button"
              className={`spm-legend-pill${showBattery ? " is-active" : ""}`}
              aria-pressed={showBattery}
              onClick={() => setShowBattery((v) => !v)}
            >
              <span className="spm-legend-dot is-bat" aria-hidden="true" />
              <span>BATERAI (%)</span>
            </button>
            <button
              type="button"
              className={`spm-legend-pill${showVoltage ? " is-active" : ""}`}
              aria-pressed={showVoltage}
              onClick={() => setShowVoltage((v) => !v)}
            >
              <span className="spm-legend-dot is-volt" aria-hidden="true" />
              <span>TEGANGAN (V)</span>
            </button>
            <button
              type="button"
              className={`spm-legend-pill${showCurrent ? " is-active" : ""}`}
              aria-pressed={showCurrent}
              onClick={() => setShowCurrent((v) => !v)}
            >
              <span className="spm-legend-dot is-amp" aria-hidden="true" />
              <span>ARUS (A)</span>
            </button>
          </div>

          <div className="spm-range-seg" role="group" aria-label="Rentang waktu grafik">
            {(["1m", "5m", "10m"] as TimeWindowKey[]).map((key) => (
              <button
                key={key}
                type="button"
                className={`spm-range-btn gcs-mono-num${windowKey === key ? " is-active" : ""}`}
                aria-pressed={windowKey === key}
                onClick={() => {
                  setWindowKey(key);
                  setHoverIdx(null);
                }}
              >
                {key}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        className="spm-scope-canvas"
        onMouseLeave={() => setHoverIdx(null)}
        onMouseMove={(e) => {
          if (!hasData || traces.points.length === 0) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const relX = clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1) * W;
          let nearest = 0;
          let bestDist = Infinity;
          for (let i = 0; i < traces.points.length; i += 1) {
            const dist = Math.abs(traces.points[i].x - relX);
            if (dist < bestDist) {
              bestDist = dist;
              nearest = i;
            }
          }
          setHoverIdx(nearest);
        }}
      >
        <svg
          className="spm-scope-svg"
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="spmBatFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(244, 244, 246, 0.14)" />
              <stop offset="100%" stopColor="rgba(244, 244, 246, 0)" />
            </linearGradient>
            <linearGradient id="spmVoltFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(161, 161, 170, 0.11)" />
              <stop offset="100%" stopColor="rgba(161, 161, 170, 0)" />
            </linearGradient>
            <linearGradient id="spmAmpFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(230, 25, 25, 0.16)" />
              <stop offset="100%" stopColor="rgba(230, 25, 25, 0)" />
            </linearGradient>
            <linearGradient id="spmStandbyFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(244, 244, 246, 0.08)" />
              <stop offset="100%" stopColor="rgba(244, 244, 246, 0)" />
            </linearGradient>
          </defs>

          {/* Horizontal reference gridlines */}
          {[0.2, 0.4, 0.6, 0.8].map((ratio) => (
            <line
              key={ratio}
              x1={0}
              y1={H * ratio}
              x2={W}
              y2={H * ratio}
              stroke="rgba(255, 255, 255, 0.06)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          ))}

          {/* Vertical time-tick gridlines */}
          {ticks.map((_, idx) => {
            const x = ticks.length > 1 ? (idx / (ticks.length - 1)) * W : 0;
            return (
              <line
                key={idx}
                x1={x}
                y1={0}
                x2={x}
                y2={H}
                stroke="rgba(255, 255, 255, 0.06)"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
            );
          })}

          {hasData ? (
            <>
              {showBattery && traces.batArea ? (
                <path d={traces.batArea} fill="url(#spmBatFill)" />
              ) : null}
              {showVoltage && traces.voltArea ? (
                <path d={traces.voltArea} fill="url(#spmVoltFill)" />
              ) : null}
              {showCurrent && traces.ampArea ? (
                <path d={traces.ampArea} fill="url(#spmAmpFill)" />
              ) : null}

              {showVoltage && traces.volt ? (
                <path
                  d={traces.volt}
                  fill="none"
                  stroke="#A1A1AA"
                  strokeWidth="1.6"
                  vectorEffect="non-scaling-stroke"
                />
              ) : null}
              {showCurrent && traces.amp ? (
                <path
                  d={traces.amp}
                  fill="none"
                  stroke="#E61919"
                  strokeWidth="1.7"
                  vectorEffect="non-scaling-stroke"
                />
              ) : null}
              {showBattery && traces.bat ? (
                <path
                  d={traces.bat}
                  fill="none"
                  stroke="#F4F4F6"
                  strokeWidth="1.85"
                  vectorEffect="non-scaling-stroke"
                />
              ) : null}

              {hovered ? (
                <g>
                  <line
                    x1={hovered.x}
                    y1={0}
                    x2={hovered.x}
                    y2={H}
                    stroke="rgba(244, 244, 246, 0.32)"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                    vectorEffect="non-scaling-stroke"
                  />
                  {showBattery && hovered.batY != null ? (
                    <circle cx={hovered.x} cy={hovered.batY} r="3.2" fill="#F4F4F6" />
                  ) : null}
                  {showVoltage && hovered.voltY != null ? (
                    <circle cx={hovered.x} cy={hovered.voltY} r="3" fill="#A1A1AA" />
                  ) : null}
                  {showCurrent && hovered.ampY != null ? (
                    <circle cx={hovered.x} cy={hovered.ampY} r="3" fill="#E61919" />
                  ) : null}
                </g>
              ) : null}
            </>
          ) : (
            /* Ultra-faint oscilloscope reference baseline when standby/no samples */
            <g opacity="0.16">
              <path
                d="M 0 72 C 110 70, 210 28, 320 40 C 440 54, 560 88, 690 52 C 810 22, 910 56, 1000 50 L 1000 120 L 0 120 Z"
                fill="url(#spmStandbyFill)"
              />
              <path
                d="M 0 72 C 110 70, 210 28, 320 40 C 440 54, 560 88, 690 52 C 810 22, 910 56, 1000 50"
                fill="none"
                stroke="#F4F4F6"
                strokeWidth="1.4"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d="M 0 88 C 140 82, 260 58, 410 66 C 550 74, 670 94, 820 74 C 900 64, 960 72, 1000 70"
                fill="none"
                stroke="#A1A1AA"
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          )}
        </svg>

        {!hasData ? (
          <div className="spm-scope-empty" role="status">
            <span>Menunggu data telemetri real-time</span>
            <span className="spm-scope-empty-sub">Belum ada data</span>
          </div>
        ) : hovered ? (
          <div className="spm-scope-tooltip gcs-mono-num">
            <span>
              {new Date(hovered.sample.time).toLocaleTimeString("id-ID", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: false,
              })}
            </span>
            {showBattery ? (
              <span>
                BAT: {typeof hovered.sample.battery === "number" ? `${Math.round(hovered.sample.battery)}%` : "--%"}
              </span>
            ) : null}
            {showVoltage ? (
              <span>
                V: {typeof hovered.sample.voltage === "number" ? `${hovered.sample.voltage.toFixed(2)}V` : "-- V"}
              </span>
            ) : null}
            {showCurrent ? (
              <span className="is-amp">
                A: {typeof hovered.sample.current === "number" ? `${hovered.sample.current.toFixed(1)}A` : "-- A"}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="spm-scope-axis gcs-mono-num" aria-hidden="true">
        {ticks.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
    </section>
  );
}
