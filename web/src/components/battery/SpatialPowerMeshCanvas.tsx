import type { DroneStatus } from "../../types";
import { PowercellMeshViewport } from "./PowercellMeshViewport";

export interface SpatialPowerMeshCanvasProps {
  status: DroneStatus | null;
  backendOnline: boolean;
  cells: number;
  capacityMah: number;
  minSafePercent: number;
  cellVoltages: (number | null)[];
  hasRealPerCell: boolean;
  cellDeltaV: number | null;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function fmtInt(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

export function SpatialPowerMeshCanvas({
  status,
  backendOnline,
  cells,
  capacityMah,
  minSafePercent,
  cellVoltages,
  hasRealPerCell,
  cellDeltaV,
}: SpatialPowerMeshCanvasProps) {
  const battery = status?.battery ?? null;
  const power = status?.power ?? null;

  const rawPct =
    typeof battery?.remaining_percent === "number"
      ? battery.remaining_percent
      : typeof power?.remaining_percent === "number"
        ? power.remaining_percent
        : null;
  const pct = rawPct != null && Number.isFinite(rawPct) ? clamp(rawPct, 0, 100) : null;

  const voltage =
    typeof status?.voltage === "number" && Number.isFinite(status.voltage) && status.voltage > 0
      ? status.voltage
      : null;
  const current =
    typeof status?.current === "number" && Number.isFinite(status.current)
      ? status.current
      : null;
  const powerW = voltage != null && current != null ? voltage * current : null;
  const estMin =
    typeof battery?.estimated_minutes_left === "number" && Number.isFinite(battery.estimated_minutes_left)
      ? battery.estimated_minutes_left
      : null;

  const usedMah =
    typeof battery?.used_mah === "number" && Number.isFinite(battery.used_mah)
      ? Math.max(0, battery.used_mah)
      : null;
  const remainingMah =
    typeof battery?.remaining_mah === "number" && Number.isFinite(battery.remaining_mah)
      ? Math.max(0, battery.remaining_mah)
      : usedMah != null
        ? Math.max(0, capacityMah - usedMah)
        : null;

  const hasCycleData = usedMah != null || pct != null;
  const usedRatio =
    usedMah != null && capacityMah > 0
      ? clamp(usedMah / capacityMah, 0, 1)
      : pct != null
        ? clamp((100 - pct) / 100, 0, 1)
        : 0;
  const usedPercent = Math.round(usedRatio * 100);

  // Per-cell voltage sanity validation (standard LiPo safe window: 3.30 V - 4.25 V)
  const validCells = cellVoltages.filter(
    (v): v is number => typeof v === "number" && Number.isFinite(v) && v > 0,
  );
  const minCellV = validCells.length > 0 ? Math.min(...validCells) : null;
  const maxCellV = validCells.length > 0 ? Math.max(...validCells) : null;
  const hasCellAnomaly =
    (minCellV != null && minCellV < 3.3) || (maxCellV != null && maxCellV > 4.25);
  const hasCellWarn =
    !hasCellAnomaly &&
    ((minCellV != null && minCellV < 3.55) || (cellDeltaV != null && cellDeltaV > 0.08));

  const warnThreshold = Math.min(95, minSafePercent + 10);
  const isLowSoc = (pct != null && pct <= minSafePercent) || battery?.low === true;
  const isCritical = isLowSoc || hasCellAnomaly;
  const isWarn = !isCritical && ((pct != null && pct <= warnThreshold) || hasCellWarn);

  const statusPill =
    !backendOnline || (pct == null && voltage == null)
      ? { tone: "standby", label: "STANDBY" }
      : hasCellAnomaly
        ? { tone: "critical", label: "KRITIS / CEK SEL" }
        : isLowSoc
          ? { tone: "critical", label: "KRITIS" }
          : isWarn
            ? { tone: "warn", label: "WASPADA" }
            : { tone: "ok", label: "AMAN / OPTIMAL" };

  // Dual-ring aviation SOC gauge geometry (generous 120px inner open circle for zero clipping)
  const size = 160;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = 76;
  const innerR = 64;
  const innerCirc = 2 * Math.PI * innerR;
  const fillFraction = pct != null ? pct / 100 : 0;
  const dashOffset = innerCirc * (1 - fillFraction);
  const activeStroke = isCritical ? "#E61919" : "#F4F4F6";

  const currentTag =
    current == null
      ? "(Standby)"
      : Math.abs(current) < 0.35
        ? "(Idle)"
        : "(Beban)";

  const cellRows = Array.from({ length: Math.max(1, cells) }, (_, idx) => {
    const val = cellVoltages[idx] ?? null;
    return { id: `C${idx + 1}`, val };
  });

  // Ensure a tiny visible sliver if used > 0 mAh so consumed ratio is legible
  const fillWidthPct = !hasCycleData
    ? 0
    : usedRatio > 0 && usedRatio < 0.03
      ? 3
      : Math.round(usedRatio * 1000) / 10;

  return (
    <section className="spm-stage" aria-label="Spatial Power-Mesh Canvas">
      {/* Subtle architectural grid & micro-crosshairs background */}
      <div className="spm-stage-grid" aria-hidden="true" />
      <svg className="spm-stage-marks" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
        <g stroke="rgba(244, 244, 246, 0.2)" strokeWidth="1">
          <line x1="255" y1="92" x2="255" y2="108" />
          <line x1="247" y1="100" x2="263" y2="100" />
          <line x1="948" y1="312" x2="948" y2="328" />
          <line x1="940" y1="320" x2="956" y2="320" />
          <line x1="818" y1="538" x2="818" y2="554" />
          <line x1="810" y1="546" x2="826" y2="546" />
        </g>
      </svg>

      {/* Top-center hardware eyebrow */}
      <div className="spm-stage-eyebrow">
        3D SPATIAL POWER-MESH &amp; CELL TOPOLOGY // HARDWARE RIG
      </div>

      {/* Left Floating HUD Cluster */}
      <aside className="spm-hud-left" aria-label="Diagnosa Kapasitas dan Balance Sel">
        <h1 className="spm-title">
          DIAGNOSA KAPASITAS
          <br />
          &amp; BALANCE SEL
        </h1>

        <div className="spm-ring-wrap">
          <svg
            className="spm-ring-svg"
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label={pct != null ? `Kapasitas baterai ${Math.round(pct)} persen` : "Kapasitas baterai standby"}
          >
            {/* Outer hairline technical ring */}
            <circle
              cx={cx}
              cy={cy}
              r={outerR}
              fill="none"
              stroke="rgba(255, 255, 255, 0.14)"
              strokeWidth="1"
            />
            {/* Main track ring */}
            <circle
              cx={cx}
              cy={cy}
              r={innerR}
              fill="none"
              stroke="rgba(255, 255, 255, 0.09)"
              strokeWidth="7.5"
            />
            {/* Active SOC arc */}
            {pct != null ? (
              <circle
                cx={cx}
                cy={cy}
                r={innerR}
                fill="none"
                stroke={activeStroke}
                strokeWidth="7.5"
                strokeLinecap="round"
                strokeDasharray={innerCirc}
                strokeDashoffset={dashOffset}
                transform={`rotate(-90 ${cx} ${cy})`}
                className="spm-ring-arc"
              />
            ) : null}
          </svg>

          <div className="spm-ring-center">
            <svg
              className="spm-ring-bat-ico"
              width="16"
              height="10"
              viewBox="0 0 24 13"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="1"
                y="1"
                width="19"
                height="11"
                rx="2"
                stroke={isCritical ? "#E61919" : "#A1A1AA"}
                strokeWidth="1.6"
              />
              <path
                d="M22 4.2v4.6"
                stroke={isCritical ? "#E61919" : "#A1A1AA"}
                strokeWidth="2"
                strokeLinecap="round"
              />
              <rect
                x="3.5"
                y="3.5"
                width={pct != null ? Math.max(2, Math.round((pct / 100) * 14)) : 4}
                height="6"
                rx="0.8"
                fill={pct == null ? "rgba(161,161,170,0.3)" : isCritical ? "#E61919" : "#F4F4F6"}
              />
            </svg>
            <span className={`spm-ring-pct gcs-mono-num${pct == null ? " is-empty" : ""}`}>
              {pct != null ? `${Math.round(pct)}%` : "--%"}
            </span>
            <span className="spm-ring-cap gcs-mono-num">
              [{capacityMah > 0 ? `${capacityMah} mAh` : "-- mAh"}]
            </span>
          </div>
        </div>

        <div className={`spm-status-pill is-${statusPill.tone}`}>
          <span className="spm-status-dot" aria-hidden="true" />
          <span>{statusPill.label}</span>
        </div>

        {/* Cell Balance Grid */}
        <div className="spm-balance-block">
          <div className="spm-balance-head gcs-mono-num">
            <span>Cell Delta Balance:</span>
            <strong className={cellDeltaV == null ? "is-muted" : cellDeltaV > 0.08 ? "is-danger" : ""}>
              {cellDeltaV != null ? `${cellDeltaV.toFixed(2)} V` : "-- V"}
            </strong>
          </div>
          <div className={`spm-cell-chips${cellRows.length > 6 ? " is-scroll" : ""}`}>
            {cellRows.map((c) => {
              const hasVal = c.val != null && Number.isFinite(c.val) && c.val > 0;
              const isOut = hasVal && (c.val! < 3.3 || c.val! > 4.25);
              return (
                <div key={c.id} className={`spm-cell-chip gcs-mono-num${isOut ? " is-danger" : ""}`}>
                  <span className="spm-cell-chip-k">{c.id}:</span>
                  <span className={hasVal ? "spm-cell-chip-v" : "spm-cell-chip-v is-muted"}>
                    {hasVal ? `${!hasRealPerCell ? "~" : ""}${c.val!.toFixed(2)}V` : "-- V"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Cycle Consumption Full-Width Track */}
        <div className="spm-cycle-block">
          <div className="spm-cycle-head">
            <span className="spm-cycle-label">KONSUMSI SIKLUS</span>
            <span className="spm-cycle-pct gcs-mono-num">
              {hasCycleData ? `${usedPercent}%` : "--%"}
            </span>
          </div>
          <div
            className="spm-cycle-track"
            role="progressbar"
            aria-label="Persentase konsumsi siklus baterai"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={usedPercent}
          >
            <div
              className={`spm-cycle-fill${isCritical ? " is-danger" : ""}`}
              style={{ width: `${fillWidthPct}%` }}
            />
          </div>
          <div className="spm-cycle-meta gcs-mono-num">
            <span>
              Terpakai: <strong>{usedMah != null ? `${fmtInt(usedMah)} mAh` : "-- mAh"}</strong>
            </span>
            <span className="spm-cycle-sep">|</span>
            <span>
              Tersisa: <strong>{remainingMah != null ? `${fmtInt(remainingMah)} mAh` : "-- mAh"}</strong>
            </span>
          </div>
        </div>
      </aside>

      {/* Center Isometric Mesh Rig */}
      <PowercellMeshViewport
        cells={cells}
        cellVoltages={cellVoltages}
        isEstimatedCells={!hasRealPerCell && voltage != null}
        lowBattery={isCritical}
      />

      {/* Top-Right Open Telemetry HUD */}
      <aside className="spm-hud-right" aria-label="Telemetri Daya Utama">
        <div className="spm-telemetry-grid">
          <div className="spm-stat">
            <span className="spm-stat-k">TEGANGAN TOTAL:</span>
            <div className="spm-stat-v gcs-mono-num">
              <strong className={voltage == null ? "is-muted" : ""}>
                {voltage != null ? voltage.toFixed(2) : "--"}
              </strong>
              <span className="spm-stat-u">V</span>
              <span className="spm-stat-sub">({cells}S)</span>
            </div>
          </div>

          <div className="spm-stat">
            <span className="spm-stat-k">DAYA AKTIF:</span>
            <div className="spm-stat-v gcs-mono-num">
              <strong className={powerW == null ? "is-muted" : ""}>
                {powerW != null ? powerW.toFixed(1) : "--"}
              </strong>
              <span className="spm-stat-u">W</span>
            </div>
          </div>

          <div className="spm-stat">
            <span className="spm-stat-k">ARUS SAAT INI:</span>
            <div className="spm-stat-v gcs-mono-num">
              <strong className={current == null ? "is-muted" : ""}>
                {current != null ? current.toFixed(1) : "--"}
              </strong>
              <span className="spm-stat-u">A</span>
              <span className="spm-stat-sub">{currentTag}</span>
            </div>
          </div>

          <div className="spm-stat">
            <span className="spm-stat-k">ESTIMASI SISA WAKTU:</span>
            <div className="spm-stat-v gcs-mono-num">
              <strong className={estMin == null ? "is-muted" : ""}>
                {estMin != null ? estMin.toFixed(1) : "--"}
              </strong>
              <span className="spm-stat-u">MIN</span>
            </div>
            <span className="spm-stat-note gcs-mono-num">
              (Hingga Batas {minSafePercent}%)
            </span>
          </div>
        </div>

        <div className={`spm-low-note${isCritical ? " is-active" : ""}`}>
          <span>Peringatan Low Battery:</span>
          <strong className="gcs-mono-num">Batas Aman {minSafePercent}%</strong>
        </div>
      </aside>
    </section>
  );
}
