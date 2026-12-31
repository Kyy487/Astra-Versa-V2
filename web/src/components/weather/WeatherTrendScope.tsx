import { useMemo, useState } from "react";
import type { BmkgSlot } from "../../api/bmkg";
import { fmtSlotClock } from "../../utils/weather";
import { MAX_SAFE_WIND_KMH } from "./weatherMetrics";

export interface TrendEntry {
  slot: BmkgSlot;
  index: number;
}

export interface WeatherTrendScopeProps {
  entries: TrendEntry[];
  selectedSlotIndex: number;
  onSelectSlot: (index: number) => void;
}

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

export function WeatherTrendScope({
  entries,
  selectedSlotIndex,
  onSelectSlot,
}: WeatherTrendScopeProps) {
  const [showTemp, setShowTemp] = useState(true);
  const [showWind, setShowWind] = useState(true);
  const [showHum, setShowHum] = useState(true);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const W = 1000;
  const H = 120;
  const PAD_X = 16;
  const INNER_W = W - PAD_X * 2;
  const SAFE_TOP = H * 0.18; // 18% top padding
  const SAFE_BOTTOM = H * 0.84; // 16% bottom padding
  const SAFE_SPAN = SAFE_BOTTOM - SAFE_TOP;

  const hasData = entries.length > 0;

  const computed = useMemo(() => {
    if (!hasData) {
      return {
        tempLine: "",
        tempArea: "",
        windLine: "",
        windArea: "",
        humLine: "",
        humArea: "",
        windLimitY: SAFE_TOP + SAFE_SPAN * 0.22,
        points: [] as {
          x: number;
          tempY: number | null;
          windY: number | null;
          humY: number | null;
          entry: TrendEntry;
        }[],
      };
    }

    const temps = entries
      .map((e) => e.slot.t)
      .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
    const winds = entries
      .map((e) => e.slot.ws)
      .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
    const hums = entries
      .map((e) => e.slot.hu)
      .filter((v): v is number => typeof v === "number" && Number.isFinite(v));

    // Per-trace Y bounds with generous vertical padding so curves stay separated cleanly
    const tMinRaw = temps.length ? Math.min(...temps) : 18;
    const tMaxRaw = temps.length ? Math.max(...temps) : 32;
    const tPad = Math.max(2, (tMaxRaw - tMinRaw) * 0.3);
    const tLo = tMinRaw - tPad;
    const tHi = tMaxRaw + tPad;

    const wLo = 0;
    const wHi = Math.max(MAX_SAFE_WIND_KMH * 1.15, ...(winds.length ? winds.map((w) => w * 1.2) : [0]));

    const hMinRaw = hums.length ? Math.min(...hums) : 40;
    const hMaxRaw = hums.length ? Math.max(...hums) : 100;
    const hPad = Math.max(8, (hMaxRaw - hMinRaw) * 0.3);
    const hLo = Math.max(0, hMinRaw - hPad);
    const hHi = Math.min(100, hMaxRaw + hPad);

    const tempTop = SAFE_TOP;
    const tempBot = SAFE_TOP + SAFE_SPAN * 0.68;
    const humTop = SAFE_TOP + SAFE_SPAN * 0.08;
    const humBot = SAFE_TOP + SAFE_SPAN * 0.78;
    const windTop = SAFE_TOP + SAFE_SPAN * 0.06;
    const windBot = SAFE_BOTTOM;

    const tempPts: { x: number; y: number }[] = [];
    const windPts: { x: number; y: number }[] = [];
    const humPts: { x: number; y: number }[] = [];
    const allPts: {
      x: number;
      tempY: number | null;
      windY: number | null;
      humY: number | null;
      entry: TrendEntry;
    }[] = [];

    const count = entries.length;
    entries.forEach((entry, i) => {
      const x = count === 1 ? W * 0.5 : PAD_X + (i / (count - 1)) * INNER_W;

      let tempY: number | null = null;
      let windY: number | null = null;
      let humY: number | null = null;

      if (typeof entry.slot.t === "number" && Number.isFinite(entry.slot.t)) {
        tempY = mapBandY(entry.slot.t, tLo, tHi, tempTop, tempBot, 0.55);
        tempPts.push({ x, y: tempY });
      }
      if (typeof entry.slot.ws === "number" && Number.isFinite(entry.slot.ws)) {
        windY = mapBandY(Math.max(0, entry.slot.ws), wLo, wHi, windTop, windBot, 0.25);
        windPts.push({ x, y: windY });
      }
      if (typeof entry.slot.hu === "number" && Number.isFinite(entry.slot.hu)) {
        humY = mapBandY(entry.slot.hu, hLo, hHi, humTop, humBot, 0.6);
        humPts.push({ x, y: humY });
      }

      allPts.push({ x, tempY, windY, humY, entry });
    });

    const tempLine = buildSmoothPath(tempPts);
    const windLine = buildSmoothPath(windPts);
    const humLine = buildSmoothPath(humPts);
    const windLimitY = mapBandY(MAX_SAFE_WIND_KMH, wLo, wHi, windTop, windBot, 0.8);

    return {
      tempLine,
      tempArea: buildAreaPath(tempLine, tempPts, H),
      windLine,
      windArea: buildAreaPath(windLine, windPts, H),
      humLine,
      humArea: buildAreaPath(humLine, humPts, H),
      windLimitY,
      points: allPts,
    };
  }, [entries, hasData, INNER_W, SAFE_BOTTOM, SAFE_SPAN, SAFE_TOP]);

  const hovered = hoverIdx != null ? computed.points[hoverIdx] : null;
  const selectedPoint = computed.points.find((p) => p.entry.index === selectedSlotIndex) ?? null;

  return (
    <section className="wx-scope" aria-label="Grafik tren 24 jam meteorologi">
      <div className="wx-scope-head">
        <h2 className="wx-scope-title">GRAFIK TREN 24J // METEOROLOGI</h2>

        <div className="wx-scope-controls">
          <div className="wx-legend-group" role="group" aria-label="Toggle trace grafik cuaca">
            <button
              type="button"
              className={`wx-legend-pill${showTemp ? " is-active" : ""}`}
              aria-pressed={showTemp}
              onClick={() => setShowTemp((v) => !v)}
            >
              <span className="wx-legend-dot is-temp" aria-hidden="true" />
              <span>SUHU (°C)</span>
            </button>
            <button
              type="button"
              className={`wx-legend-pill${showWind ? " is-active" : ""}`}
              aria-pressed={showWind}
              onClick={() => setShowWind((v) => !v)}
            >
              <span className="wx-legend-dot is-wind" aria-hidden="true" />
              <span>ANGIN (km/j)</span>
            </button>
            <button
              type="button"
              className={`wx-legend-pill${showHum ? " is-active" : ""}`}
              aria-pressed={showHum}
              onClick={() => setShowHum((v) => !v)}
            >
              <span className="wx-legend-dot is-hum" aria-hidden="true" />
              <span>KELEMBAPAN (%)</span>
            </button>
          </div>

          <span className="wx-range-badge gcs-mono-num">24J</span>
        </div>
      </div>

      <div
        className="wx-scope-canvas"
        onMouseLeave={() => setHoverIdx(null)}
        onMouseMove={(e) => {
          if (!hasData || computed.points.length === 0) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const relX = clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1) * W;
          let nearest = 0;
          let bestDist = Infinity;
          for (let i = 0; i < computed.points.length; i += 1) {
            const dist = Math.abs(computed.points[i].x - relX);
            if (dist < bestDist) {
              bestDist = dist;
              nearest = i;
            }
          }
          setHoverIdx(nearest);
        }}
        onClick={() => {
          if (hovered) onSelectSlot(hovered.entry.index);
        }}
      >
        <svg
          className="wx-scope-svg"
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="wxTempFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(56, 189, 248, 0.14)" />
              <stop offset="100%" stopColor="rgba(56, 189, 248, 0)" />
            </linearGradient>
            <linearGradient id="wxWindFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(245, 158, 11, 0.14)" />
              <stop offset="100%" stopColor="rgba(245, 158, 11, 0)" />
            </linearGradient>
            <linearGradient id="wxHumFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(129, 140, 248, 0.12)" />
              <stop offset="100%" stopColor="rgba(129, 140, 248, 0)" />
            </linearGradient>
          </defs>

          {/* Horizontal subtle gridlines */}
          {[0.2, 0.4, 0.6, 0.8].map((r) => (
            <line
              key={r}
              x1={0}
              y1={H * r}
              x2={W}
              y2={H * r}
              stroke="rgba(255, 255, 255, 0.06)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          ))}

          {/* Vertical slot gridlines */}
          {(hasData ? computed.points : Array.from({ length: 8 }, (_, i) => ({ x: PAD_X + (i / 7) * INNER_W }))).map(
            (p, idx) => (
              <line
                key={idx}
                x1={p.x}
                y1={0}
                x2={p.x}
                y2={H}
                stroke="rgba(255, 255, 255, 0.06)"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
            ),
          )}

          {/* Horizontal dashed signal-red MAX SAFE WIND threshold line */}
          <line
            x1={0}
            y1={computed.windLimitY}
            x2={W}
            y2={computed.windLimitY}
            stroke="#E61919"
            strokeOpacity="0.68"
            strokeWidth="1.2"
            strokeDasharray="5 5"
            vectorEffect="non-scaling-stroke"
          />

          {hasData ? (
            <>
              {/* Selected slot vertical indicator */}
              {selectedPoint ? (
                <line
                  x1={selectedPoint.x}
                  y1={0}
                  x2={selectedPoint.x}
                  y2={H}
                  stroke="rgba(244, 244, 246, 0.24)"
                  strokeWidth="1.2"
                  vectorEffect="non-scaling-stroke"
                />
              ) : null}

              {/* Soft transparent fills */}
              {showHum && computed.humArea ? <path d={computed.humArea} fill="url(#wxHumFill)" /> : null}
              {showTemp && computed.tempArea ? <path d={computed.tempArea} fill="url(#wxTempFill)" /> : null}
              {showWind && computed.windArea ? <path d={computed.windArea} fill="url(#wxWindFill)" /> : null}

              {/* Smooth curves */}
              {showHum && computed.humLine ? (
                <path
                  d={computed.humLine}
                  fill="none"
                  stroke="#818CF8"
                  strokeWidth="1.6"
                  vectorEffect="non-scaling-stroke"
                />
              ) : null}
              {showTemp && computed.tempLine ? (
                <path
                  d={computed.tempLine}
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="1.75"
                  vectorEffect="non-scaling-stroke"
                />
              ) : null}
              {showWind && computed.windLine ? (
                <path
                  d={computed.windLine}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="1.7"
                  vectorEffect="non-scaling-stroke"
                />
              ) : null}

              {/* Hover crosshair & data markers */}
              {hovered ? (
                <g>
                  <line
                    x1={hovered.x}
                    y1={0}
                    x2={hovered.x}
                    y2={H}
                    stroke="rgba(244, 244, 246, 0.36)"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                    vectorEffect="non-scaling-stroke"
                  />
                  {showTemp && hovered.tempY != null ? (
                    <circle cx={hovered.x} cy={hovered.tempY} r="3.2" fill="#38BDF8" />
                  ) : null}
                  {showWind && hovered.windY != null ? (
                    <circle cx={hovered.x} cy={hovered.windY} r="3.2" fill="#F59E0B" />
                  ) : null}
                  {showHum && hovered.humY != null ? (
                    <circle cx={hovered.x} cy={hovered.humY} r="3.2" fill="#818CF8" />
                  ) : null}
                </g>
              ) : null}
            </>
          ) : null}
        </svg>

        {/* Micro threshold pill aligned cleanly above the red dashed wind line */}
        <span
          className="wx-wind-limit-tag gcs-mono-num"
          style={{ top: `${clamp((computed.windLimitY / H) * 100, 14, 82)}%` }}
        >
          {MAX_SAFE_WIND_KMH} km/jam MAX SAFE WIND
        </span>

        {!hasData ? (
          <div className="wx-scope-empty" role="status">
            <span>Menunggu data prakiraan 24 jam BMKG</span>
          </div>
        ) : hovered ? (
          <div className="wx-scope-tooltip gcs-mono-num">
            <span>{fmtSlotClock(hovered.entry.slot)} WIB</span>
            {showTemp ? (
              <span className="is-temp">
                {typeof hovered.entry.slot.t === "number" ? `${Math.round(hovered.entry.slot.t)}°C` : "--°C"}
              </span>
            ) : null}
            {showWind ? (
              <span className="is-wind">
                {typeof hovered.entry.slot.ws === "number" ? `${hovered.entry.slot.ws.toFixed(1)} km/j` : "-- km/j"}
              </span>
            ) : null}
            {showHum ? (
              <span className="is-hum">
                {typeof hovered.entry.slot.hu === "number" ? `${Math.round(hovered.entry.slot.hu)}%` : "--%"}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* X-Axis Forecast Clocks */}
      <div className="wx-scope-axis gcs-mono-num" aria-hidden="true">
        {hasData
          ? entries.map((e) => (
              <span
                key={e.index}
                className={e.index === selectedSlotIndex ? "is-selected" : ""}
              >
                {fmtSlotClock(e.slot)}
              </span>
            ))
          : ["00:00", "03:00", "06:00", "09:00", "12:00", "15:00", "18:00", "21:00"].map((t) => (
              <span key={t}>{t}</span>
            ))}
      </div>
    </section>
  );
}
