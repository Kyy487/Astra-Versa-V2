import { useState } from "react";
import type { TestTarget } from "../../types";

export interface ThrusterRigViewportProps {
  selected: TestTarget;
  testing: boolean;
  motors: { id: number; percent: number; pwm: number | null; hasData: boolean }[];
  onSelect: (target: TestTarget) => void;
}

interface RigMotorNode {
  id: number;
  target: TestTarget;
  label: string;
  sub: string;
  spin: "CW" | "CCW";
  // Exact red motor hub coordinates in shared 2000x1500 (4:3) PNG space
  hubX: number;
  hubY: number;
  linePoints: string;
  tagClass: string;
}

const RIG_MOTORS: RigMotorNode[] = [
  {
    id: 3,
    target: "motor_3",
    label: "M3 (CW)",
    sub: "Depan-Kiri",
    spin: "CW",
    hubX: 275,
    hubY: 428,
    linePoints: "40,185 165,185 275,428",
    tagClass: "is-m3",
  },
  {
    id: 1,
    target: "motor_1",
    label: "M1 (CCW)",
    sub: "Depan-Kanan",
    spin: "CCW",
    hubX: 1052,
    hubY: 249,
    linePoints: "2020,95 1185,95 1052,249",
    tagClass: "is-m1",
  },
  {
    id: 2,
    target: "motor_2",
    label: "M2 (CCW)",
    sub: "Belakang-Kiri",
    spin: "CCW",
    hubX: 759,
    hubY: 695,
    linePoints: "40,1150 500,1150 759,695",
    tagClass: "is-m2",
  },
  {
    id: 4,
    target: "motor_4",
    label: "M4 (CW)",
    sub: "Belakang-Kanan",
    spin: "CW",
    hubX: 1694,
    hubY: 443,
    linePoints: "2020,1150 1840,1150 1840,565 1694,443",
    tagClass: "is-m4",
  },
];

/**
 * Modular diagnostic hardware rig viewport.
 * Isolates the static blueprint + SVG overlay inside a shared 4:3 wrapper so it
 * can be swapped with a 3D (.glb) viewer later without touching surrounding layout.
 */
export function ThrusterRigViewport({
  selected,
  testing,
  motors,
  onSelect,
}: ThrusterRigViewportProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const motorMap = new Map(motors.map((m) => [m.id, m]));

  const isMotorHighlighted = (target: TestTarget) =>
    selected === "all_motors" || selected === target;
  const isSeederHighlighted = selected === "seeder";

  return (
    <article className="thr-panel thr-rig-panel" aria-label="Visualisasi unit dan hardware rig">
      <div className="thr-panel-head">
        <h2>VISUALISASI UNIT &amp; TELEMETRI REAL-TIME // HARDWARE RIG</h2>
      </div>

      <div className="thr-rig-stage">
        <div className="thr-rig-grid" aria-hidden="true" />

        {/* Shared 4:3 wrapper locking PNG + Dyno Bench SVG + Leader Lines + Spin Rings */}
        <div className="thr-rig-figure">
          {/* Geometric Dyno Test Bench Platform SVG beneath landing gear */}
          <svg
            className="thr-dyno-bench-svg"
            viewBox="0 0 2000 1500"
            overflow="visible"
            aria-hidden="true"
          >
            {/* Isometric test bench base plate beneath skids */}
            <polygon
              points="350,1040 1280,820 1760,1115 890,1455"
              fill="rgba(255, 255, 255, 0.025)"
              stroke="rgba(244, 244, 246, 0.16)"
              strokeWidth="1.2"
              vectorEffect="non-scaling-stroke"
            />
            <polygon
              points="350,1075 890,1490 1760,1150 1760,1115 890,1455 350,1040"
              fill="rgba(255, 255, 255, 0.015)"
              stroke="rgba(244, 244, 246, 0.12)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
            {/* Bench load cell mount center */}
            <ellipse
              cx="1030"
              cy="1120"
              rx="145"
              ry="72"
              fill="none"
              stroke="rgba(230, 25, 25, 0.25)"
              strokeWidth="1.2"
              strokeDasharray="6 5"
              vectorEffect="non-scaling-stroke"
            />
            {/* Bench corner bolt marks */}
            {[
              [425, 1055],
              [1270, 865],
              [1685, 1118],
              [895, 1410],
            ].map(([bx, by], i) => (
              <circle
                key={i}
                cx={bx}
                cy={by}
                r="14"
                fill="#050505"
                stroke="rgba(244,244,246,0.22)"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>

          {!imgFailed ? (
            <img
              src="/assets/uav-016-blueprint.png?v=2"
              alt="Hardware rig quadcopter UAV-016"
              width={2000}
              height={1500}
              fetchPriority="high"
              decoding="async"
              className="thr-rig-img"
              onError={() => setImgFailed(true)}
            />
          ) : null}

          {/* Exact Leader Lines + Animated CW/CCW Spin Rings on 4 Motor Hubs + Seeder */}
          <svg
            className="thr-rig-overlay-svg"
            viewBox="0 0 2000 1500"
            overflow="visible"
            aria-hidden="true"
          >
            {RIG_MOTORS.map((m) => {
              const highlighted = isMotorHighlighted(m.target);
              const liveMotor = motorMap.get(m.id);
              const spinning =
                (highlighted && testing) || Boolean(liveMotor && liveMotor.hasData && liveMotor.percent > 5);
              return (
                <g key={`rig-m-${m.id}`}>
                  <polyline
                    points={m.linePoints}
                    fill="none"
                    stroke={highlighted ? "rgba(230, 25, 25, 0.78)" : "rgba(244, 244, 246, 0.24)"}
                    strokeWidth={highlighted ? "1.4" : "1.05"}
                    vectorEffect="non-scaling-stroke"
                  />

                  {/* Spin Ring + Direction Arc around Motor Hub */}
                  {highlighted || spinning ? (
                    <g
                      className={spinning ? (m.spin === "CW" ? "thr-spin-cw" : "thr-spin-ccw") : undefined}
                      style={{ transformOrigin: `${m.hubX}px ${m.hubY}px` }}
                    >
                      <circle
                        cx={m.hubX}
                        cy={m.hubY}
                        r="84"
                        fill="rgba(230, 25, 25, 0.08)"
                        stroke="#E61919"
                        strokeWidth="1.6"
                        strokeDasharray="16 10"
                        vectorEffect="non-scaling-stroke"
                      />
                    </g>
                  ) : null}

                  <circle
                    cx={m.hubX}
                    cy={m.hubY}
                    r="13"
                    fill="#E61919"
                    stroke="#F4F4F6"
                    strokeWidth="1.4"
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
              );
            })}

            {/* Seeder CH9 Leader Line to Belly Dropper Cylinder (960, 880) */}
            <g>
              <polyline
                points="1000,1360 960,880"
                fill="none"
                stroke={isSeederHighlighted ? "rgba(230, 25, 25, 0.85)" : "rgba(244, 244, 246, 0.24)"}
                strokeWidth={isSeederHighlighted ? "1.4" : "1.05"}
                vectorEffect="non-scaling-stroke"
              />
              {isSeederHighlighted ? (
                <circle
                  cx="960"
                  cy="880"
                  r="64"
                  fill="rgba(230, 25, 25, 0.1)"
                  stroke="#E61919"
                  strokeWidth="1.4"
                  strokeDasharray="8 6"
                  vectorEffect="non-scaling-stroke"
                />
              ) : null}
              <circle
                cx="960"
                cy="880"
                r="13"
                fill={isSeederHighlighted ? "#E61919" : "#050505"}
                stroke="#F4F4F6"
                strokeWidth="1.4"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          </svg>

          {/* 4 Clickable Motor Callout Badges */}
          {RIG_MOTORS.map((m) => {
            const highlighted = isMotorHighlighted(m.target);
            const liveMotor = motorMap.get(m.id);
            return (
              <button
                key={m.id}
                type="button"
                className={`thr-rig-callout ${m.tagClass}${highlighted ? " is-selected" : ""}${highlighted && testing ? " is-testing" : ""}`}
                onClick={() => onSelect(m.target)}
                title={`Pilih ${m.label} (${m.sub})`}
              >
                <span className="thr-rc-top">
                  <strong className="gcs-mono-num">{m.label}</strong>
                  <span className="gcs-mono-num">
                    {liveMotor?.hasData ? `${Math.round(liveMotor.percent)}%` : "--%"}
                  </span>
                </span>
                <span className="thr-rc-sub">{m.sub}</span>
              </button>
            );
          })}

          {/* Clickable Seeder CH9 Callout */}
          <button
            type="button"
            className={`thr-rig-seeder${isSeederHighlighted ? " is-selected" : ""}${isSeederHighlighted && testing ? " is-testing" : ""}`}
            onClick={() => onSelect("seeder")}
            title="Pilih Seeder (CH9)"
          >
            <i aria-hidden="true" />
            <span className="gcs-mono-num">SEEDER (CH9)</span>
          </button>
        </div>

        <span className="thr-rig-caption gcs-mono-num">
          Astra Versa Test Bench · Konfigurasi Quad-X + Seeder CH9
        </span>
      </div>
    </article>
  );
}
