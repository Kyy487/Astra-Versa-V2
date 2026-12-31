import { Link } from "react-router-dom";
import type { DroneStatus } from "../../types";

export interface PowercellPanelProps {
  status: DroneStatus | null;
}

const BATTERY_CFG_KEY = "astra.battery.config.v1";

function readProfileCapacityMah(): number | null {
  try {
    const raw = localStorage.getItem(BATTERY_CFG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { capacity_mah?: unknown };
    const cap = Number(parsed?.capacity_mah);
    return Number.isFinite(cap) && cap > 0 ? Math.round(cap) : null;
  } catch {
    return null;
  }
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function fmtFlightMinutes(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes) || minutes < 0) {
    return "--";
  }
  const totalSec = Math.round(minutes * 60);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function PowercellPanel({ status }: PowercellPanelProps) {
  const battery = status?.battery ?? null;
  const pctRaw = battery?.remaining_percent ?? status?.power?.remaining_percent ?? null;
  const pct = pctRaw !== null && Number.isFinite(pctRaw) ? clamp(pctRaw, 0, 100) : null;

  const liveCapacity =
    typeof battery?.capacity_mah === "number" && Number.isFinite(battery.capacity_mah) && battery.capacity_mah > 0
      ? Math.round(battery.capacity_mah)
      : null;
  const capacityMah = liveCapacity ?? readProfileCapacityMah();

  const voltage = status?.voltage ?? null;
  const current = status?.current ?? null;
  const estMinutes = battery?.estimated_minutes_left ?? null;
  const tempC = status?.power?.temperature_c ?? null;

  const badge =
    pct === null
      ? { label: "STANDBY", cls: "is-standby" }
      : battery?.low || pct <= 20
        ? { label: "KRITIS", cls: "is-critical" }
        : pct <= 40
          ? { label: "WASPADA", cls: "is-warn" }
          : { label: "OPTIMAL", cls: "is-optimal" };

  const r = 42;
  const circumference = 2 * Math.PI * r;
  const arcLen = circumference * 0.75;
  const activeLen = pct === null ? 0 : (pct / 100) * arcLen;

  return (
    <article className="ov-panel ov-power-panel" aria-label="Modul daya powercell">
      <div className="ov-panel-head">
        <h2>MODUL DAYA // POWERCELL</h2>
        <Link to="/battery" className="ov-panel-link" aria-label="Detail baterai dan daya">
          DETAIL
        </Link>
      </div>

      <div className="ov-power-body">
        {/* Left: Circular Arc Gauge */}
        <div className="ov-power-gauge">
          <svg viewBox="0 0 112 104" className="ov-power-svg" aria-label={`Baterai ${pct === null ? "standby" : `${Math.round(pct)} persen`}`}>
            <circle
              cx="56"
              cy="56"
              r={r}
              fill="none"
              stroke="rgba(255, 255, 255, 0.09)"
              strokeWidth="6.5"
              strokeDasharray={`${arcLen} ${circumference}`}
              strokeLinecap="round"
              transform="rotate(135 56 56)"
            />
            <circle
              cx="56"
              cy="56"
              r={r}
              fill="none"
              stroke={badge.cls === "is-warn" ? "#F59E0B" : "#E61919"}
              strokeWidth="6.5"
              strokeDasharray={`${activeLen} ${circumference}`}
              strokeLinecap="round"
              transform="rotate(135 56 56)"
              className="ov-power-arc"
            />
          </svg>

          <div className="ov-power-center">
            <span className="ov-power-cap gcs-mono-num">
              {capacityMah !== null ? `${capacityMah} mAh` : "-- mAh"}
            </span>
            <div className="ov-power-cell-box">
              <strong className="gcs-mono-num">
                {pct === null ? "--%" : `${Math.round(pct)}%`}
              </strong>
              <span className="ov-power-cell-cap" aria-hidden="true" />
            </div>
            <span className={`ov-power-badge ${badge.cls}`}>{badge.label}</span>
          </div>
        </div>

        {/* Right: 2x2 Telemetry Grid with dimmed units on fallback */}
        <div className="ov-power-grid">
          <div className="ov-power-metric">
            <span className="ov-metric-k">TEGANGAN</span>
            <strong className="gcs-mono-num">
              {voltage === null ? "--" : voltage.toFixed(1)}
              <small className={voltage === null ? "is-dim" : undefined}> V</small>
            </strong>
          </div>

          <div className="ov-power-metric">
            <span className="ov-metric-k">ARUS</span>
            <strong className="gcs-mono-num">
              {current === null ? "--" : current.toFixed(1)}
              <small className={current === null ? "is-dim" : undefined}> A</small>
            </strong>
          </div>

          <div className="ov-power-metric">
            <span className="ov-metric-k">SISA TERBANG</span>
            <strong className="gcs-mono-num">
              {fmtFlightMinutes(estMinutes)}
              <small className={estMinutes === null ? "is-dim" : undefined}> min</small>
            </strong>
          </div>

          <div className="ov-power-metric">
            <span className="ov-metric-k">SUHU</span>
            <strong className="gcs-mono-num">
              {tempC === null ? "--" : tempC.toFixed(1)}
              <small className={tempC === null ? "is-dim" : undefined}> °C</small>
            </strong>
          </div>
        </div>
      </div>
    </article>
  );
}
