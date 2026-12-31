import { useState } from "react";
import type { BmkgSlot } from "../../api/bmkg";
import {
  humidityLevel,
  humidityStateNote,
  rainDisplayValue,
  rainLevel,
  thunderLabel,
  thunderLevel,
} from "./weatherMetrics";

export interface WeatherRigViewportProps {
  slot: BmkgSlot | null;
}

interface RigCallout {
  id: string;
  label: string;
  value: string;
  tone?: "normal" | "warn" | "bad" | "muted";
  /** Anchor coordinate on the 2000x2000 weather station rig */
  anchorX: number;
  anchorY: number;
  /** Elbow x coordinate before right label column */
  elbowX: number;
  /** Horizontal Y line for label row (ordered top-to-bottom for zero intersections) */
  rowY: number;
}

/**
 * Modular Weather Station CAD Rig Viewport.
 * Wraps the 2000x2000 transparent rig PNG and locked SVG leader-line / wind-flow overlay
 * inside a shared aspect-ratio container so a .glb 3D model can swap in cleanly later.
 */
export function WeatherRigViewport({ slot }: WeatherRigViewportProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const temp = typeof slot?.t === "number" && Number.isFinite(slot.t) ? slot.t : null;
  const hum = typeof slot?.hu === "number" && Number.isFinite(slot.hu) ? slot.hu : null;
  const cloud = typeof slot?.tcc === "number" && Number.isFinite(slot.tcc) ? slot.tcc : null;

  const humRisk = humidityLevel(hum);
  const rainRisk = rainLevel(slot);
  const thRisk = thunderLevel(slot);
  const humNote = humidityStateNote(hum);
  const rainValStr = rainDisplayValue(slot);

  // Ordered vertically by physical sensor Y-position on weather-station-rig.png (ZERO line crossings)
  const callouts: RigCallout[] = [
    {
      id: "cloud",
      label: "TUTUPAN AWAN:",
      value: cloud != null ? `${Math.round(cloud)}%` : "--%",
      tone: cloud == null ? "muted" : "normal",
      anchorX: 1385,
      anchorY: 625,
      elbowX: 1690,
      rowY: 540,
    },
    {
      id: "temp",
      label: "SUHU SENSOR:",
      value: temp != null ? `${Math.round(temp)}°C` : "--°C",
      tone: temp == null ? "muted" : "normal",
      anchorX: 785,
      anchorY: 880,
      elbowX: 1690,
      rowY: 830,
    },
    {
      id: "hum",
      label: "KELEMBAPAN:",
      value: hum != null ? `${Math.round(hum)}%${humNote ? ` (${humNote})` : ""}` : "--%",
      tone: hum == null ? "muted" : humRisk === "bad" ? "bad" : humRisk === "warn" ? "warn" : "normal",
      anchorX: 1110,
      anchorY: 1055,
      elbowX: 1690,
      rowY: 1075,
    },
    {
      id: "rain",
      label: "CURAH HUJAN:",
      value: rainValStr,
      tone: !slot ? "muted" : rainRisk === "bad" ? "bad" : rainRisk === "warn" ? "warn" : "normal",
      anchorX: 1455,
      anchorY: 1295,
      elbowX: 1690,
      rowY: 1315,
    },
    {
      id: "thunder",
      label: "POTENSI PETIR:",
      value: slot ? thunderLabel(slot) : "--",
      tone: !slot ? "muted" : thRisk === "bad" ? "bad" : "normal",
      anchorX: 985,
      anchorY: 1565,
      elbowX: 1690,
      rowY: 1565,
    },
  ];

  // Shared 2760x2000 coordinate frame: rig image sits at x: 0..1920, right callout column at x: 1850..2740
  const VB_W = 2760;
  const VB_H = 2000;
  const LINE_END_X = 1830;

  return (
    <div className="wx-rig-stage" aria-label="Instrumen stasiun cuaca CAD">
      <div className="wx-rig-frame">
        {/* CAD Weather Station Blueprint PNG anchored in left 69.5% of shared wrapper */}
        <div className="wx-rig-img-box">
          {!imgFailed ? (
            <img
              src="/assets/weather-station-rig.png"
              alt="Astra Versa Weather Station Sensor Rig"
              className="wx-rig-img"
              draggable={false}
              onError={() => setImgFailed(true)}
            />
          ) : (
            <svg className="wx-rig-img" viewBox="0 0 2000 2000" fill="none" aria-label="Fallback rig cuaca">
              <line x1="1000" y1="300" x2="1000" y2="1950" stroke="rgba(244,244,246,0.3)" strokeWidth="20" />
              <line x1="550" y1="550" x2="1450" y2="550" stroke="rgba(244,244,246,0.3)" strokeWidth="14" />
              <rect x="760" y="1350" width="480" height="420" rx="20" stroke="rgba(244,244,246,0.3)" strokeWidth="10" />
            </svg>
          )}
        </div>

        {/* Locked SVG overlay: 3 red wind-flow curves + 5 precision non-crossing leader lines */}
        <svg
          className="wx-rig-overlay"
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          preserveAspectRatio="xMidYMid meet"
          aria-hidden="true"
        >
          {/* 3 dynamic signal-red wind flow curves around upper cup anemometer */}
          <g fill="none" stroke="#E61919" strokeLinecap="round" opacity="0.68">
            <path
              d="M 240 245 C 430 165, 650 185, 860 275 C 1020 345, 1180 375, 1380 330"
              strokeWidth="4.2"
            />
            <path
              d="M 290 365 C 470 305, 665 320, 845 390 C 995 450, 1150 475, 1315 445"
              strokeWidth="3.2"
              opacity="0.82"
            />
            <path
              d="M 355 470 C 515 425, 675 435, 830 495 C 950 540, 1085 555, 1225 535"
              strokeWidth="2.4"
              opacity="0.55"
            />
            {/* Small aerodynamic arrowhead tips on primary flow line */}
            <polyline points="1355,318 1382,329 1360,348" strokeWidth="3.6" />
            <polyline points="1295,436 1317,445 1299,460" strokeWidth="2.8" opacity="0.82" />
          </g>

          {/* Subtle CAD vertical crosshair reference */}
          <g stroke="rgba(244, 244, 246, 0.16)" strokeWidth="2.5">
            <line x1="250" y1="1680" x2="295" y2="1680" />
            <line x1="272" y1="1658" x2="272" y2="1702" />
          </g>

          {/* 5 non-crossing callout leader lines */}
          {callouts.map((c) => {
            // Convert 2000x2000 image X into 2760-wide wrapper (image occupies 0..1920 -> scale 0.96)
            const scale = 1920 / 2000;
            const ax = c.anchorX * scale;
            const ay = c.anchorY * scale + 40;
            const stroke =
              c.tone === "bad"
                ? "rgba(230, 25, 25, 0.78)"
                : c.tone === "warn"
                  ? "rgba(245, 158, 11, 0.65)"
                  : "rgba(244, 244, 246, 0.36)";
            const dotFill =
              c.tone === "bad" ? "#E61919" : c.tone === "warn" ? "#F59E0B" : "#F4F4F6";
            return (
              <g key={c.id}>
                <polyline
                  points={`${ax.toFixed(0)},${ay.toFixed(0)} ${c.elbowX},${c.rowY} ${LINE_END_X},${c.rowY}`}
                  fill="none"
                  stroke={stroke}
                  strokeWidth="2.8"
                />
                <circle
                  cx={ax}
                  cy={ay}
                  r="8"
                  fill={dotFill}
                  stroke="#050505"
                  strokeWidth="3.2"
                />
              </g>
            );
          })}
        </svg>

        {/* 5 Crisp Right-Column Callout Readouts */}
        {callouts.map((c) => (
          <div
            key={c.id}
            className={`wx-rig-callout gcs-mono-num is-${c.tone ?? "normal"}`}
            style={{
              left: `${((LINE_END_X + 30) / VB_W) * 100}%`,
              top: `${(c.rowY / VB_H) * 100}%`,
            }}
          >
            <span className="wx-rig-callout-k">{c.label}</span>
            <strong className="wx-rig-callout-v">{c.value}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
