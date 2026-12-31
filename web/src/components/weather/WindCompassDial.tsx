import type { BmkgSlot } from "../../api/bmkg";
import { fmtSlotClock, fmtSlotDay } from "../../utils/weather";
import {
  MAX_SAFE_WIND_KMH,
  normalizeDeg,
  overallLevel,
  riskLabelFlight,
  windCardinalEn,
  windCardinalLongId,
} from "./weatherMetrics";

export interface WindCompassDialProps {
  slot: BmkgSlot | null;
  loading: boolean;
}

const MAJOR_DEGREES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
const MINOR_DEGREES = Array.from({ length: 36 }, (_, i) => i * 10).filter((d) => d % 30 !== 0);

const CARDINAL_LABELS: { deg: number; text: string }[] = [
  { deg: 0, text: "N" },
  { deg: 90, text: "E" },
  { deg: 180, text: "S" },
  { deg: 270, text: "W" },
];

const DEGREE_LABELS = [30, 60, 120, 150, 210, 240, 300, 330];

export function WindCompassDial({ slot, loading }: WindCompassDialProps) {
  const windSpeed = typeof slot?.ws === "number" && Number.isFinite(slot.ws) ? slot.ws : null;
  const windDeg = normalizeDeg(slot?.wd_deg);
  const cardinalEn = windCardinalEn(slot);
  const cardinalId = windCardinalLongId(slot);
  const temp = typeof slot?.t === "number" && Number.isFinite(slot.t) ? slot.t : null;
  const hum = typeof slot?.hu === "number" && Number.isFinite(slot.hu) ? slot.hu : null;
  const desc = slot?.weather_desc ?? (loading ? "Memuat data..." : "Menunggu data BMKG");
  const clock = fmtSlotClock(slot);
  const day = fmtSlotDay(slot);

  const hasSlot = Boolean(slot);
  const risk = hasSlot ? overallLevel(slot) : null;
  const pillTone = risk == null ? "standby" : risk;
  const pillLabel = risk == null ? "MENUNGGU DATA BMKG" : riskLabelFlight(risk);

  const cx = 120;
  const cy = 120;
  const outerR = 104;
  const innerR = 80;
  const degLabelR = 92;

  return (
    <div className="wx-compass-col">
      <div className="wx-compass-wrap">
        <svg
          className="wx-compass-svg"
          viewBox="0 0 240 240"
          role="img"
          aria-label={
            windSpeed != null && windDeg != null
              ? `Kompas arah angin ${cardinalId} ${windDeg} derajat, kecepatan ${windSpeed.toFixed(1)} kilometer per jam`
              : "Kompas arah angin standby"
          }
        >
          {/* Outer hairline & technical concentric rings */}
          <circle cx={cx} cy={cy} r={outerR} fill="rgba(12, 12, 14, 0.72)" stroke="rgba(255, 255, 255, 0.14)" strokeWidth="1.2" />
          <circle cx={cx} cy={cy} r={innerR} fill="none" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="1" />
          <circle cx={cx} cy={cy} r={54} fill="none" stroke="rgba(255, 255, 255, 0.05)" strokeWidth="1" strokeDasharray="3 4" />

          {/* Subtle N-S & E-W center hairlines */}
          <line x1={cx} y1={cy - innerR + 6} x2={cx} y2={cy + innerR - 6} stroke="rgba(255, 255, 255, 0.05)" strokeWidth="1" />
          <line x1={cx - innerR + 6} y1={cy} x2={cx + innerR - 6} y2={cy} stroke="rgba(255, 255, 255, 0.05)" strokeWidth="1" />

          {/* Minor 10-degree ticks */}
          {MINOR_DEGREES.map((deg) => {
            const rad = ((deg - 90) * Math.PI) / 180;
            const r1 = outerR - 4.5;
            const r2 = outerR;
            return (
              <line
                key={`m-${deg}`}
                x1={cx + r1 * Math.cos(rad)}
                y1={cy + r1 * Math.sin(rad)}
                x2={cx + r2 * Math.cos(rad)}
                y2={cy + r2 * Math.sin(rad)}
                stroke="rgba(255, 255, 255, 0.14)"
                strokeWidth="0.9"
              />
            );
          })}

          {/* Major 30-degree ticks */}
          {MAJOR_DEGREES.map((deg) => {
            const rad = ((deg - 90) * Math.PI) / 180;
            const isCardinal = deg % 90 === 0;
            const r1 = isCardinal ? outerR - 9 : outerR - 6.5;
            const r2 = outerR;
            return (
              <line
                key={`M-${deg}`}
                x1={cx + r1 * Math.cos(rad)}
                y1={cy + r1 * Math.sin(rad)}
                x2={cx + r2 * Math.cos(rad)}
                y2={cy + r2 * Math.sin(rad)}
                stroke={isCardinal ? "rgba(244, 244, 246, 0.55)" : "rgba(255, 255, 255, 0.28)"}
                strokeWidth={isCardinal ? "1.5" : "1.1"}
              />
            );
          })}

          {/* Cardinal markers (N, E, S, W) — upright & crisp */}
          {CARDINAL_LABELS.map((c) => {
            const rad = ((c.deg - 90) * Math.PI) / 180;
            const x = cx + degLabelR * Math.cos(rad);
            const y = cy + degLabelR * Math.sin(rad);
            return (
              <text
                key={c.text}
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="11"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
                fill={c.text === "N" ? "#E61919" : "#F4F4F6"}
              >
                {c.text}
              </text>
            );
          })}

          {/* Accurate upright degree numbers (30, 60, 120, 150, 210, 240, 300, 330) */}
          {DEGREE_LABELS.map((deg) => {
            const rad = ((deg - 90) * Math.PI) / 180;
            const x = cx + degLabelR * Math.cos(rad);
            const y = cy + degLabelR * Math.sin(rad);
            return (
              <text
                key={deg}
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="8.5"
                fontWeight="500"
                fontFamily="JetBrains Mono, monospace"
                fill="#71717A"
              >
                {deg}
              </text>
            );
          })}

          {/* Rotating wind vector arrow (points along actual wind bearing) */}
          {windDeg != null ? (
            <g
              className="wx-compass-needle"
              style={{
                transformOrigin: `${cx}px ${cy}px`,
                transform: `rotate(${windDeg}deg)`,
              }}
            >
              {/* Subtle tail counter-weight */}
              <line
                x1={cx}
                y1={cy + 20}
                x2={cx}
                y2={cy - 54}
                stroke="#F4F4F6"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              {/* Crisp solid arrowhead */}
              <polygon
                points={`${cx},${cy - 70} ${cx - 6.5},${cy - 52} ${cx + 6.5},${cy - 52}`}
                fill="#F4F4F6"
              />
              {/* Outer bearing pointer pip on track */}
              <circle cx={cx} cy={cy - innerR} r="3" fill="#E61919" />
              <circle cx={cx} cy={cy} r="4.5" fill="#050505" stroke="#F4F4F6" strokeWidth="2.2" />
            </g>
          ) : (
            <circle cx={cx} cy={cy} r="4" fill="#050505" stroke="#63636A" strokeWidth="1.8" />
          )}
        </svg>

        {/* Precision telemetry readout anchored cleanly below center hub */}
        <div className="wx-compass-readout gcs-mono-num">
          <div className="wx-compass-primary">
            <span>{windDeg != null ? `${cardinalEn} ${windDeg}°` : "--°"}</span>
            <span className="wx-sep">&middot;</span>
            <strong className={windSpeed == null ? "is-muted" : ""}>
              {windSpeed != null ? `${windSpeed.toFixed(1)} km/jam` : "-- km/jam"}
            </strong>
          </div>
          <div className="wx-compass-sub">
            Arah: {windDeg != null ? `${cardinalId} (${windDeg}°)` : "--"}
          </div>
          <div className="wx-compass-limit">
            Ambang Batas: &lt; {MAX_SAFE_WIND_KMH} km/jam
          </div>
        </div>
      </div>

      {/* Centered Temperature & Flight Risk Summary below dial */}
      <div className="wx-summary-block">
        <div className="wx-temp-line gcs-mono-num">
          <strong className={temp == null ? "is-muted" : ""}>
            {temp != null ? `${Math.round(temp)}°C` : "--°C"}
          </strong>
          <span className="wx-temp-dot" aria-hidden="true">&middot;</span>
          <span className="wx-temp-desc">{desc}</span>
        </div>

        <div className={`wx-status-pill is-${pillTone} gcs-mono-num`}>
          <span className="wx-status-dot" aria-hidden="true" />
          <span>{pillLabel}</span>
          {hasSlot ? (
            <>
              <span className="wx-pill-sep">&middot;</span>
              <span>KELEMBAPAN {hum != null ? `${Math.round(hum)}%` : "--%"}</span>
              <span className="wx-pill-sep">&middot;</span>
              <span>
                {clock} WIB ({day})
              </span>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
