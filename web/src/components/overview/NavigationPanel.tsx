import type { DroneStatus } from "../../types";

export type FlightModeOption = "AUTO MISSION" | "LOITER" | "LAND";

const FLIGHT_MODES: { id: FlightModeOption; match: string[] }[] = [
  { id: "AUTO MISSION", match: ["AUTO", "AUTO MISSION", "MISSION"] },
  { id: "LOITER", match: ["LOITER", "POSHOLD"] },
  { id: "LAND", match: ["LAND", "RTL"] },
];

const CARDINALS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;

function cardinalFromDeg(deg: number | null | undefined): string {
  if (deg === null || deg === undefined || !Number.isFinite(deg)) return "";
  const norm = ((deg % 360) + 360) % 360;
  return CARDINALS[Math.round(norm / 45) % 8];
}

function fmtVal(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "--";
  return value.toFixed(digits);
}

function normalizeHeading(deg: number | null | undefined): number | null {
  if (deg === null || deg === undefined || !Number.isFinite(deg)) return null;
  return ((deg % 360) + 360) % 360;
}

export interface NavigationPanelProps {
  status: DroneStatus | null;
  backendOnline: boolean;
  onSelectMode: (mode: FlightModeOption) => void;
}

export function NavigationPanel({ status, backendOnline, onSelectMode }: NavigationPanelProps) {
  const pixhawkOnline = Boolean(backendOnline && status?.connected);
  const rawMode = status?.mode?.trim().toUpperCase() ?? null;
  const matchedOption = rawMode
    ? FLIGHT_MODES.find((m) => m.match.includes(rawMode))?.id ?? null
    : null;

  const alt = status?.alt ?? null;
  const speed = status?.speed ?? null;
  const yaw = status?.yaw ?? null;
  const pitch = status?.pitch ?? null;
  const roll = status?.roll ?? null;
  const headingNorm = normalizeHeading(status?.nav?.heading_deg ?? yaw);
  const headingCardinal = cardinalFromDeg(headingNorm);

  return (
    <article className="ov-panel ov-nav-panel" aria-label="Navigasi dan kinematika">
      <div className="ov-panel-head">
        <h2>NAVIGASI &amp; KINEMATIKA</h2>
        {rawMode && !matchedOption ? (
          <span className="ov-panel-tag">{rawMode}</span>
        ) : !pixhawkOnline ? (
          <span className="ov-panel-tag is-muted">TERKUNCI</span>
        ) : null}
      </div>

      <div className="ov-mode-row" role="group" aria-label="Mode terbang UAV">
        {FLIGHT_MODES.map((m) => {
          const isActive = matchedOption === m.id;
          return (
            <button
              key={m.id}
              type="button"
              className={`ov-mode-pill${isActive ? " is-active" : ""}`}
              disabled={!pixhawkOnline}
              aria-pressed={isActive}
              title={
                pixhawkOnline
                  ? `Mode ${m.id}`
                  : "Backend atau Pixhawk offline: kontrol mode terbang terkunci"
              }
              onClick={() => onSelectMode(m.id)}
            >
              {m.id}
            </button>
          );
        })}
      </div>

      <div className="ov-nav-grid">
        <div className="ov-metric-cell">
          <span className="ov-metric-k">ALTITUDE</span>
          <strong className="ov-metric-v gcs-mono-num">
            {fmtVal(alt, 1)}
            {alt !== null ? <small> M</small> : null}
          </strong>
          <span className="ov-metric-sub">Ketinggian</span>
        </div>

        <div className="ov-metric-cell">
          <span className="ov-metric-k">GROUND SPEED</span>
          <strong className="ov-metric-v gcs-mono-num">
            {fmtVal(speed, 1)}
            {speed !== null ? <small> M/S</small> : null}
          </strong>
          <span className="ov-metric-sub">Kecepatan</span>
        </div>

        <div className="ov-metric-cell">
          <span className="ov-metric-k">HEADING</span>
          <strong className="ov-metric-v gcs-mono-num">
            {headingNorm === null ? "--" : `${Math.round(headingNorm)}°`}
            {headingCardinal ? <small> {headingCardinal}</small> : null}
          </strong>
          <span className="ov-metric-sub">Arah</span>
        </div>

        <div className="ov-metric-cell ov-metric-cell--compact">
          <span className="ov-metric-k">YAW</span>
          <strong className="ov-metric-v gcs-mono-num">
            {yaw === null ? "--" : `${fmtVal(yaw, 1)}°`}
          </strong>
        </div>

        <div className="ov-metric-cell ov-metric-cell--compact">
          <span className="ov-metric-k">PITCH</span>
          <strong className="ov-metric-v gcs-mono-num">
            {pitch === null ? "--" : `${fmtVal(pitch, 1)}°`}
          </strong>
        </div>

        <div className="ov-metric-cell ov-metric-cell--compact">
          <span className="ov-metric-k">ROLL</span>
          <strong className="ov-metric-v gcs-mono-num">
            {roll === null ? "--" : `${fmtVal(roll, 1)}°`}
          </strong>
        </div>
      </div>
    </article>
  );
}
