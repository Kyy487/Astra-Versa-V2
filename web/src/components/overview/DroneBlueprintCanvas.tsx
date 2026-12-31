import { useState } from "react";
import { Link } from "react-router-dom";
import type { DroneStatus } from "../../types";

export interface DroneBlueprintCanvasProps {
  status: DroneStatus | null;
  seederActive: boolean;
}

interface MotorCallout {
  id: number;
  label: string;
  positionLabel: string;
  // Coordinates in the shared 2000x1500 (4:3) PNG space locked directly to each red motor hub
  linePoints: string;
  hubX: number;
  hubY: number;
  tagClass: string;
}

// Exact red-motor centroids from uav-016-blueprint.png (2000x1500):
// M3 (Depan-Kiri · CW):      (275, 428)  -> left-most red motor
// M1 (Depan-Kanan · CCW):    (1052, 249) -> rear-top red motor (near GPS mast)
// M2 (Belakang-Kiri · CCW):  (759, 695)  -> front-center largest red motor
// M4 (Belakang-Kanan · CW):  (1694, 443) -> right-most red motor
const MOTOR_CALLOUTS: MotorCallout[] = [
  {
    id: 3,
    label: "M3",
    positionLabel: "Depan-Kiri · CW",
    linePoints: "40,205 165,205 275,428",
    hubX: 275,
    hubY: 428,
    tagClass: "is-m3",
  },
  {
    id: 1,
    label: "M1",
    positionLabel: "Depan-Kanan · CCW",
    linePoints: "2020,95 1185,95 1052,249",
    hubX: 1052,
    hubY: 249,
    tagClass: "is-m1",
  },
  {
    id: 2,
    label: "M2",
    positionLabel: "Belakang-Kiri · CCW",
    linePoints: "40,1175 495,1175 759,695",
    hubX: 759,
    hubY: 695,
    tagClass: "is-m2",
  },
  {
    id: 4,
    label: "M4",
    positionLabel: "Belakang-Kanan · CW",
    linePoints: "2020,1175 1840,1175 1840,565 1694,443",
    hubX: 1694,
    hubY: 443,
    tagClass: "is-m4",
  },
];

function FallbackQuadBlueprintSvg() {
  return (
    <svg
      className="ov-blueprint-fallback"
      viewBox="0 0 440 300"
      fill="none"
      role="img"
      aria-label="Blueprint skematik Quadcopter UAV-016"
    >
      <line x1="92" y1="82" x2="348" y2="218" stroke="rgba(244,244,246,0.45)" strokeWidth="4" />
      <line x1="348" y1="82" x2="92" y2="218" stroke="rgba(244,244,246,0.45)" strokeWidth="4" />
      <polygon
        points="220,108 262,130 262,170 220,192 178,170 178,130"
        fill="#0E0E10"
        stroke="rgba(244,244,246,0.65)"
        strokeWidth="1.5"
      />
      <rect x="200" y="138" width="40" height="24" rx="4" stroke="#E61919" strokeWidth="1.2" />
      {[
        { cx: 92, cy: 82 },
        { cx: 348, cy: 82 },
        { cx: 92, cy: 218 },
        { cx: 348, cy: 218 },
      ].map((m, idx) => (
        <g key={idx}>
          <circle cx={m.cx} cy={m.cy} r="30" stroke="rgba(244,244,246,0.22)" strokeDasharray="4 4" />
          <circle cx={m.cx} cy={m.cy} r="10" fill="#0E0E10" stroke="#F4F4F6" strokeWidth="1.5" />
          <circle cx={m.cx} cy={m.cy} r="3" fill="#E61919" />
        </g>
      ))}
    </svg>
  );
}

export function DroneBlueprintCanvas({ status, seederActive }: DroneBlueprintCanvasProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const lat = status?.lat ?? null;
  const lon = status?.lon ?? null;
  const hasGps = lat !== null && lon !== null && Number.isFinite(lat) && Number.isFinite(lon);

  const motorsById = new Map((status?.motors ?? []).map((m) => [m.id, m]));

  const ch9 = status?.servo?.channels?.find((c) => c.channel === 9);
  const servoActive = Boolean(ch9 && ch9.pwm > 1150);
  const isSeederHot = seederActive || servoActive;

  return (
    <article className="ov-panel ov-blueprint-panel" aria-label="Drone blueprint canvas UAV-016">
      <div className="ov-panel-head">
        <h2>DRONE BLUEPRINT CANVAS // UAV-016</h2>
        <span className="ov-panel-tag">QUAD-X · 4 MOTOR</span>
      </div>

      <div className="ov-blueprint-stage">
        {/* Ultra-subtle technical coordinate grid */}
        <div className="ov-blueprint-grid" aria-hidden="true" />

        {/* Concentric Signal Red Radar Rings centered on drone core */}
        <svg className="ov-blueprint-radar" viewBox="0 0 600 380" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          <circle cx="300" cy="190" r="66" fill="none" stroke="rgba(230, 25, 25, 0.24)" strokeWidth="1" />
          <circle cx="300" cy="190" r="122" fill="none" stroke="rgba(230, 25, 25, 0.16)" strokeWidth="1" />
          <circle cx="300" cy="190" r="176" fill="none" stroke="rgba(230, 25, 25, 0.11)" strokeWidth="1" />
          <line x1="300" y1="10" x2="300" y2="370" stroke="rgba(255, 255, 255, 0.04)" strokeWidth="1" />
          <line x1="48" y1="190" x2="552" y2="190" stroke="rgba(255, 255, 255, 0.04)" strokeWidth="1" />
        </svg>

        {/* Compact Top-Left Coordinate Overlay (2 tight rows so M3 stays >= 20px clear) */}
        <div className="ov-blueprint-coords gcs-mono-num" aria-label="Koordinat GPS drone">
          <div className="ov-blueprint-coord-line">
            <span>LAT</span>
            <strong>{hasGps ? lat.toFixed(5) : "--"}</strong>
            <span className="ov-coord-sep" aria-hidden="true">·</span>
            <span>LON</span>
            <strong>{hasGps ? lon.toFixed(5) : "--"}</strong>
          </div>
          {!hasGps ? <span className="ov-blueprint-nogps">GPS STANDBY</span> : null}
        </div>

        {/* Shared 4:3 Aspect-Ratio Wrapper locking PNG + SVG Leader Lines + Callouts */}
        <div className="ov-drone-figure">
          {imgFailed ? (
            <FallbackQuadBlueprintSvg />
          ) : (
            <img
              src="/assets/uav-016-blueprint.png?v=2"
              alt="Quadcopter UAV-016 Astra Versa blueprint"
              width={2000}
              height={1500}
              fetchPriority="high"
              decoding="async"
              className="ov-drone-img"
              onError={() => setImgFailed(true)}
            />
          )}

          {/* SVG Leader Lines in the exact same 2000x1500 4:3 coordinate space as the PNG */}
          {!imgFailed ? (
            <svg
              className="ov-blueprint-leaders"
              viewBox="0 0 2000 1500"
              overflow="visible"
              aria-hidden="true"
            >
              {MOTOR_CALLOUTS.map((m) => {
                const motor = motorsById.get(m.id);
                const active = Boolean(motor && motor.percent > 5);
                return (
                  <g key={`leader-${m.id}`}>
                    <polyline
                      points={m.linePoints}
                      fill="none"
                      stroke={active ? "rgba(230, 25, 25, 0.72)" : "rgba(244, 244, 246, 0.28)"}
                      strokeWidth="1.15"
                      vectorEffect="non-scaling-stroke"
                    />
                    <circle
                      cx={m.hubX}
                      cy={m.hubY}
                      r="12"
                      fill="#E61919"
                      stroke="#F4F4F6"
                      strokeWidth="1.4"
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                );
              })}
            </svg>
          ) : null}

          {/* 4 Quad-X Motor Callout Badges locked to the shared 4:3 wrapper */}
          {MOTOR_CALLOUTS.map((m) => {
            const motor = motorsById.get(m.id);
            const pctText = motor ? `${Math.round(motor.percent)}%` : "--";
            const active = Boolean(motor && motor.percent > 5);
            return (
              <Link
                key={m.id}
                to="/thruster"
                className={`ov-motor-callout ${m.tagClass}${active ? " is-active" : ""}`}
                title={`Buka Tes Thruster untuk ${m.label} (${m.positionLabel})`}
              >
                <span className="ov-motor-callout-top">
                  <strong className="gcs-mono-num">{m.label}</strong>
                  <span className="ov-motor-pct gcs-mono-num">{pctText}</span>
                </span>
                <span className="ov-motor-callout-sub">{m.positionLabel}</span>
              </Link>
            );
          })}
        </div>

        {/* Belly Seeder Status Micro-Indicator */}
        <Link
          to="/drop"
          className={`ov-seeder-callout${isSeederHot ? " is-hot" : ""}`}
          title="Status dropper benih: klik untuk membuka Penaburan Benih"
        >
          <i className="ov-seeder-dot" aria-hidden="true" />
          <span className="gcs-mono-num">
            SEEDER: {isSeederHot ? "AKTIF" : "STANDBY"}
          </span>
        </Link>
      </div>
    </article>
  );
}
