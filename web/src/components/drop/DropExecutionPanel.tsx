import type { KeyboardEvent, PointerEvent } from "react";
import type { DroneStatus } from "../../types";

export interface DropExecutionPanelProps {
  status: DroneStatus | null;
  backendOnline: boolean;
  canDrop: boolean;
  dropDisabledReason: string;
  dropHold: number;
  dropBusy: boolean;
  stopBusy: boolean;
  canStop: boolean;
  dropsCount: number;
  onStartHold: () => void;
  onCancelHold: () => void;
  onStopThruster: () => void;
}

export function DropExecutionPanel({
  status,
  backendOnline,
  canDrop,
  dropDisabledReason,
  dropHold,
  dropBusy,
  stopBusy,
  canStop,
  dropsCount,
  onStartHold,
  onCancelHold,
  onStopThruster,
}: DropExecutionPanelProps) {
  const armed = status?.armed === true;
  const seedRemaining = status?.seed?.remaining ?? null;
  const ch9 = status?.servo?.channels?.find((c) => c.channel === 9);

  const interlock = !backendOnline
    ? { cls: "is-locked", text: "Backend/MQTT offline. Eksekusi dikunci." }
    : (seedRemaining ?? 0) <= 0
      ? { cls: "is-locked", text: "Muatan benih kosong. Isi ulang sebelum menabur." }
      : dropBusy
        ? { cls: "is-warn", text: "Mengirim perintah eksekusi drop ke servo CH9..." }
        : { cls: "is-ready", text: "Sistem siap. Tahan tombol 1.5s untuk menabur." };

  const modeText = status?.mode ?? "--";
  const statusText = !backendOnline ? "OFFLINE" : armed ? "ARMED" : "STANDBY";
  const pwmOrVoltLabel = ch9 ? "PWM CH9" : "VOLTASE";
  const hasVoltage = status?.voltage != null && Number.isFinite(status.voltage);
  const pwmOrVoltValue = ch9
    ? String(ch9.pwm)
    : hasVoltage
      ? (status!.voltage as number).toFixed(1)
      : "--";
  const pwmOrVoltUnit = ch9 ? " µs" : " V";
  const pwmOrVoltEmpty = !ch9 && !hasVoltage;

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !canDrop) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    onStartHold();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (!event.repeat) onStartHold();
    } else if (event.key === "Escape") {
      onCancelHold();
    }
  }

  function handleKeyUp(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      onCancelHold();
    }
  }

  return (
    <article className="drp-panel drp-exec-panel" aria-label="Kontrol eksekusi drop">
      <div className="drp-panel-head">
        <h2>KONTROL EKSEKUSI DROP</h2>
        <span className={`drp-sync-tag gcs-mono-num ${armed ? "is-warn" : "is-muted"}`}>
          {armed ? "ARMED" : "DISARMED"}
        </span>
      </div>

      <div className="drp-exec-split">
        {/* Left: Interlock Banner + 2 Action Buttons in 1 Line */}
        <div className="drp-exec-left">
          <div className={`drp-interlock ${interlock.cls}`} role="status" aria-live="polite">
            <i aria-hidden="true" />
            <span>{interlock.text}</span>
          </div>

          <div className="drp-exec-actions">
            <button
              type="button"
              className={`ov-drop-hold-btn drp-exec-hold-btn${dropHold > 0 ? " is-holding" : ""}`}
              disabled={!canDrop}
              aria-label="Tahan 1,5 detik untuk drop benih"
              title={dropDisabledReason || "Tahan 1,5 detik (atau Space) untuk menabur benih"}
              onPointerDown={handlePointerDown}
              onPointerUp={onCancelHold}
              onPointerLeave={onCancelHold}
              onPointerCancel={onCancelHold}
              onBlur={onCancelHold}
              onKeyDown={handleKeyDown}
              onKeyUp={handleKeyUp}
            >
              <span
                className="ov-drop-hold-fill"
                style={{ transform: `scaleX(${dropHold})` }}
                aria-hidden="true"
              />
              <span className="ov-drop-hold-label">
                {dropBusy
                  ? "MENGIRIM DROP..."
                  : dropHold > 0
                    ? `MENAHAN ${Math.round(dropHold * 100)}%`
                    : "TAHAN 1.5s UNTUK DROP BENIH"}
              </span>
            </button>

            <button
              type="button"
              className="drp-stop-btn"
              disabled={!canStop || stopBusy}
              onClick={onStopThruster}
              title={!canStop ? "Backend/MQTT offline" : "Hentikan thruster dan reset servo dropper"}
            >
              <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <rect x="3" y="3" width="10" height="10" rx="1.5" />
              </svg>
              <span>{stopBusy ? "STOP..." : "STOP THRUSTER"}</span>
            </button>
          </div>
        </div>

        {/* Right: 2x2 Actuator Telemetry */}
        <div className="drp-exec-telemetry">
          <div className="drp-tele-cell">
            <span className="ov-metric-k">MODE</span>
            <strong className="gcs-mono-num">{modeText}</strong>
          </div>
          <div className="drp-tele-cell">
            <span className="ov-metric-k">STATUS</span>
            <strong className="gcs-mono-num">{statusText}</strong>
          </div>
          <div className="drp-tele-cell">
            <span className="ov-metric-k">{pwmOrVoltLabel}</span>
            <strong className="gcs-mono-num">
              {pwmOrVoltValue}
              <small className={pwmOrVoltEmpty ? "is-dim" : undefined}>{pwmOrVoltUnit}</small>
            </strong>
          </div>
          <div className="drp-tele-cell">
            <span className="ov-metric-k">TOTAL DROP</span>
            <strong className="gcs-mono-num">{dropsCount}</strong>
          </div>
        </div>
      </div>
    </article>
  );
}
