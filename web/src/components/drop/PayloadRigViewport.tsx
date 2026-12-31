import { useState } from "react";

export interface PayloadRigViewportProps {
  servoChannel: number;
  thrustPercent: number;
  durationSec: number;
  rotorState: "AKTIF" | "STANDBY" | "OFFLINE";
}

function FallbackHopperSvg() {
  return (
    <svg
      className="drp-rig-fallback"
      viewBox="0 0 240 240"
      fill="none"
      role="img"
      aria-label="Blueprint skematik rotary chamber dropper"
    >
      <polygon points="56,34 184,34 146,112 94,112" stroke="rgba(244,244,246,0.55)" strokeWidth="1.5" />
      <rect x="88" y="112" width="64" height="54" rx="4" stroke="rgba(244,244,246,0.45)" strokeWidth="1.5" />
      <circle cx="120" cy="148" r="14" stroke="#E61919" strokeWidth="1.8" />
      <ellipse cx="120" cy="196" rx="44" ry="14" stroke="rgba(244,244,246,0.45)" strokeWidth="1.4" />
      <circle cx="120" cy="196" r="6" fill="#E61919" />
    </svg>
  );
}

/**
 * Modular instrumentation viewport for the rotary seeder hopper.
 * Designed as an isolated drop-in slot so a 3D (.glb) viewer can replace the
 * static blueprint image later without modifying the surrounding panel layout.
 */
export function PayloadRigViewport({
  servoChannel,
  thrustPercent,
  durationSec,
  rotorState,
}: PayloadRigViewportProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const isActive = rotorState === "AKTIF";

  return (
    <div className="drp-rig-stage" aria-label="Visualisasi instrumen hopper dan servo dropper">
      <div className="drp-rig-grid" aria-hidden="true" />

      {/* Shared 1:1 Aspect-Ratio Wrapper locking 2000x2000 PNG + SVG Leader Lines + Callouts */}
      <div className="drp-rig-figure">
        {imgFailed ? (
          <FallbackHopperSvg />
        ) : (
          <img
            src="/assets/seeder-hopper-blueprint.png"
            alt="Rotary chamber seeder hopper UAV-016"
            width={2000}
            height={2000}
            fetchPriority="high"
            decoding="async"
            className="drp-rig-img"
            onError={() => setImgFailed(true)}
          />
        )}

        {!imgFailed ? (
          <svg
            className="drp-rig-leaders"
            viewBox="0 0 2000 2000"
            overflow="visible"
            aria-hidden="true"
          >
            {/* THRUST SET (top-left) -> upper chamber throat */}
            <polyline
              points="-220,185 430,185 720,990"
              fill="none"
              stroke="rgba(244, 244, 246, 0.28)"
              strokeWidth="1.1"
              vectorEffect="non-scaling-stroke"
            />
            <circle cx="720" cy="990" r="14" fill="#050505" stroke="#F4F4F6" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />

            {/* CHANNEL CH9 SERVO (top-right) -> servo actuator housing */}
            <polyline
              points="2220,185 1620,185 1320,1320"
              fill="none"
              stroke="rgba(244, 244, 246, 0.28)"
              strokeWidth="1.1"
              vectorEffect="non-scaling-stroke"
            />
            <circle cx="1320" cy="1320" r="14" fill="#050505" stroke="#F4F4F6" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />

            {/* DURASI BUKA (bottom-left) -> red shaft coupling (51.1%, 72.5%) */}
            <polyline
              points="-220,1450 1018,1450"
              fill="none"
              stroke="rgba(244, 244, 246, 0.28)"
              strokeWidth="1.1"
              vectorEffect="non-scaling-stroke"
            />
            <circle cx="1018" cy="1450" r="15" fill="#E61919" stroke="#F4F4F6" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />

            {/* STATUS ROTOR (bottom-right) -> red rotary disc hub (50.0%, 81.8%) */}
            <polyline
              points="2220,1636 1000,1636"
              fill="none"
              stroke={isActive ? "rgba(230, 25, 25, 0.8)" : "rgba(244, 244, 246, 0.28)"}
              strokeWidth="1.15"
              vectorEffect="non-scaling-stroke"
            />
            <circle cx="1000" cy="1636" r="15" fill="#E61919" stroke="#F4F4F6" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
          </svg>
        ) : null}

        {/* 4 Real-Data Callout Badges (zero fictional sensors) */}
        <div className="drp-callout is-tl">
          <span className="drp-callout-k">THRUST SET</span>
          <strong className="gcs-mono-num">{Math.round(thrustPercent)}%</strong>
        </div>

        <div className="drp-callout is-tr">
          <span className="drp-callout-k">CHANNEL</span>
          <strong className="gcs-mono-num">CH{servoChannel} SERVO</strong>
        </div>

        <div className="drp-callout is-bl">
          <span className="drp-callout-k">DURASI BUKA</span>
          <strong className="gcs-mono-num">{durationSec.toFixed(1)}s</strong>
        </div>

        <div className={`drp-callout is-br${isActive ? " is-active" : ""}`}>
          <span className="drp-callout-k">STATUS ROTOR</span>
          <strong className="gcs-mono-num">
            <i className="drp-rotor-dot" aria-hidden="true" />
            {rotorState}
          </strong>
        </div>
      </div>
    </div>
  );
}
