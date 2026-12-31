import { useEffect, useRef, useState } from "react";
import type { DroneStatus, TestTarget } from "../../types";

export type ThrusterExportKind = "csv" | "json";

export interface MotorDiagnosticsPanelProps {
  status: DroneStatus | null;
  backendOnline: boolean;
  motors: { id: number; percent: number; pwm: number | null; hasData: boolean }[];
  selectedTarget: TestTarget;
  testing: boolean;
  propsRemoved: boolean;
  onTogglePropsRemoved: () => void;
  canExport: boolean;
  onExportLog: (kind: ThrusterExportKind) => void;
  onCalibrateEsc: () => void;
  onResetFault: () => void;
}

const MATRIX_ROWS: { key: string; target: TestTarget; motorId: number | null; label: string }[] = [
  { key: "m1", target: "motor_1", motorId: 1, label: "M1 (Dep-Kan)" },
  { key: "m2", target: "motor_2", motorId: 2, label: "M2 (Bel-Kir)" },
  { key: "m3", target: "motor_3", motorId: 3, label: "M3 (Dep-Kir)" },
  { key: "m4", target: "motor_4", motorId: 4, label: "M4 (Bel-Kan)" },
  { key: "seeder", target: "seeder", motorId: null, label: "SEEDER (CH9)" },
];

export function MotorDiagnosticsPanel({
  status,
  backendOnline,
  motors,
  selectedTarget,
  testing,
  propsRemoved,
  onTogglePropsRemoved,
  canExport,
  onExportLog,
  onCalibrateEsc,
  onResetFault,
}: MotorDiagnosticsPanelProps) {
  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!exportOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!exportRef.current?.contains(e.target as Node)) setExportOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExportOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [exportOpen]);

  const pixhawkOnline = Boolean(backendOnline && status?.connected);
  const armed = status?.armed === true;
  const voltage = status?.voltage ?? null;
  const linkedMotorsCount = motors.filter((m) => m.hasData).length;
  const ch9 = status?.servo?.channels?.find((c) => c.channel === 9) ?? null;

  const armState = !pixhawkOnline
    ? { text: "OFFLINE", tone: "is-off" }
    : armed
      ? { text: "ARMED", tone: "is-warn" }
      : { text: "DISARMED", tone: "is-ok" };

  const escState = !pixhawkOnline
    ? { text: "OFFLINE", tone: "is-off" }
    : linkedMotorsCount > 0
      ? { text: `${linkedMotorsCount}/4 Linked`, tone: "is-ok" }
      : { text: "STANDBY", tone: "is-off" };

  const servoState = !pixhawkOnline
    ? { text: "OFFLINE", tone: "is-off" }
    : ch9
      ? { text: "Linked", tone: "is-ok" }
      : { text: "STANDBY", tone: "is-off" };

  const byId = new Map(motors.map((m) => [m.id, m]));

  return (
    <article className="thr-panel thr-diag-panel" aria-label="Diagnostik dan kesehatan motor">
      <div className="thr-panel-head">
        <h2>DIAGNOSTIK &amp; KESEHATAN MOTOR</h2>
      </div>

      {/* Top Action Bar */}
      <div className="thr-diag-actions">
        <button
          type="button"
          className="thr-diag-btn"
          disabled={!pixhawkOnline}
          onClick={onCalibrateEsc}
          title={pixhawkOnline ? "Informasi kalibrasi ESC Pixhawk" : "Backend/Pixhawk offline"}
        >
          KALIBRASI ESC
        </button>

        <button
          type="button"
          className="thr-diag-btn"
          disabled={!pixhawkOnline && !canExport}
          onClick={onResetFault}
          title={
            pixhawkOnline || canExport
              ? "Bersihkan status sesi & riwayat scope lokal"
              : "Backend/Pixhawk offline"
          }
        >
          RESET FAULT
        </button>

        <div className="thr-export-wrap" ref={exportRef}>
          <button
            type="button"
            className="thr-diag-btn"
            aria-haspopup="menu"
            aria-expanded={exportOpen}
            disabled={!canExport}
            onClick={() => setExportOpen((v) => !v)}
            title={canExport ? "Ekspor log pengujian" : "Belum ada log sesi untuk diekspor"}
          >
            EKSPOR LOG &#9662;
          </button>
          {exportOpen ? (
            <div className="thr-export-menu" role="menu" aria-label="Format ekspor log">
              <button
                type="button"
                className="thr-export-item"
                role="menuitem"
                onClick={() => {
                  setExportOpen(false);
                  onExportLog("csv");
                }}
              >
                Ekspor CSV
              </button>
              <button
                type="button"
                className="thr-export-item"
                role="menuitem"
                onClick={() => {
                  setExportOpen(false);
                  onExportLog("json");
                }}
              >
                Ekspor JSON
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {/* PRE-TEST READINESS CHECK */}
      <section className="thr-readiness" aria-label="Pemeriksaan kesiapan pra-tes">
        <span className="thr-sub-label">PRE-TEST READINESS CHECK</span>

        <div className="thr-ready-grid gcs-mono-num">
          <div className="thr-ready-item">
            <span className="thr-ready-k">
              <i className={`thr-dot ${armState.tone}`} aria-hidden="true" />
              STATUS ARM
            </span>
            <strong className={armState.tone}>{armState.text}</strong>
          </div>

          <div className="thr-ready-item">
            <span className="thr-ready-k">TEGANGAN BUS</span>
            <strong>
              {voltage !== null && Number.isFinite(voltage) ? voltage.toFixed(1) : "--"}
              <small className={voltage === null ? "is-dim" : undefined}> V</small>
            </strong>
          </div>

          <div className="thr-ready-item">
            <span className="thr-ready-k">
              <i className={`thr-dot ${escState.tone}`} aria-hidden="true" />
              ESC TELEMETRY
            </span>
            <strong className={escState.tone}>{escState.text}</strong>
          </div>

          <div className="thr-ready-item">
            <span className="thr-ready-k">
              <i className={`thr-dot ${servoState.tone}`} aria-hidden="true" />
              SERVO CH9
            </span>
            <strong className={servoState.tone}>{servoState.text}</strong>
          </div>
        </div>

        {/* Interactive Safety Gate Toggle: KONFIRMASI BALING-BALING */}
        <div className="thr-props-gate">
          <div className="thr-props-copy">
            <span className="thr-ready-k">
              <i className={`thr-dot ${propsRemoved ? "is-ok" : "is-bad"}`} aria-hidden="true" />
              KONFIRMASI BALING-BALING
            </span>
            <small>{propsRemoved ? "Terverifikasi lepas" : "Wajib Terlepas sebelum tes motor"}</small>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={propsRemoved}
            className={`thr-props-toggle gcs-mono-num${propsRemoved ? " is-checked" : ""}`}
            onClick={onTogglePropsRemoved}
          >
            <span className="thr-props-box" aria-hidden="true">
              {propsRemoved ? (
                <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                  <path d="M2.2 6.2 4.8 8.8 9.8 3.2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : null}
            </span>
            <span>PROPS LEPAS</span>
          </button>
        </div>
      </section>

      {/* ESC & MOTOR HEALTH MATRIX */}
      <section className="thr-matrix-sec" aria-label="Matriks kesehatan ESC dan motor">
        <span className="thr-sub-label">ESC &amp; MOTOR HEALTH MATRIX</span>

        <div className="thr-matrix-wrap">
          <table className="thr-matrix-table gcs-mono-num">
            <thead>
              <tr>
                <th>MOTOR</th>
                <th>ARUS</th>
                <th>SUHU</th>
                <th>PWM</th>
                <th className="is-right">STATUS</th>
              </tr>
            </thead>
            <tbody>
              {MATRIX_ROWS.map((row) => {
                const m = row.motorId !== null ? byId.get(row.motorId) : null;
                const pwmVal =
                  row.motorId !== null
                    ? m?.pwm != null
                      ? String(Math.round(m.pwm))
                      : "--"
                    : ch9
                      ? String(Math.round(ch9.pwm))
                      : "--";

                const isTargeted =
                  selectedTarget === row.target ||
                  (selectedTarget === "all_motors" && row.motorId !== null);
                const isRunning = testing && isTargeted;

                const rowStatus = !pixhawkOnline
                  ? { text: "OFFLINE", cls: "is-off" }
                  : isRunning
                    ? { text: "TESTING", cls: "is-warn" }
                    : armed && row.motorId !== null
                      ? { text: "ARMED", cls: "is-warn" }
                      : (row.motorId !== null ? m?.hasData : Boolean(ch9))
                        ? { text: "READY", cls: "is-ok" }
                        : { text: "STANDBY", cls: "is-off" };

                return (
                  <tr key={row.key} className={isTargeted ? "is-target" : undefined}>
                    <td className="thr-m-name">{row.label}</td>
                    <td className="is-dim">-- A</td>
                    <td className="is-dim">-- °C</td>
                    <td>{pwmVal}</td>
                    <td className={`is-right thr-m-status ${rowStatus.cls}`}>{rowStatus.text}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </article>
  );
}
