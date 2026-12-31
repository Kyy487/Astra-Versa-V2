import type { CSSProperties, FormEvent } from "react";

export type DropConfigSyncState = "local" | "synced" | "saving" | "error";

export interface DropperParameterPanelProps {
  thrustPercent: number;
  durationSec: number;
  syncState: DropConfigSyncState;
  saving: boolean;
  onChangeThrust: (val: number) => void;
  onChangeDuration: (val: number) => void;
  onSubmit: (event: FormEvent) => void;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function DropperParameterPanel({
  thrustPercent,
  durationSec,
  syncState,
  saving,
  onChangeThrust,
  onChangeDuration,
  onSubmit,
}: DropperParameterPanelProps) {
  const pct = clamp(Math.round(thrustPercent), 0, 100);

  const syncTag =
    syncState === "synced"
      ? { label: "TERSINKRON", cls: "is-ok" }
      : syncState === "saving"
        ? { label: "MENYIMPAN...", cls: "is-warn" }
        : syncState === "error"
          ? { label: "GAGAL SINKRON", cls: "is-bad" }
          : { label: "LOKAL", cls: "is-muted" };

  return (
    <article className="drp-panel drp-param-panel" aria-label="Setelan parameter dropper">
      <div className="drp-panel-head">
        <h2>SETELAN PARAMETER DROPPER</h2>
        <span className={`drp-sync-tag gcs-mono-num ${syncTag.cls}`}>{syncTag.label}</span>
      </div>

      <form className="drp-param-form" onSubmit={onSubmit}>
        {/* Row 1: Thrust Dropper Slider */}
        <div className="drp-slider-block">
          <div className="drp-slider-top">
            <label htmlFor="drp-thrust-range" className="drp-param-label">
              Thrust Dropper
            </label>
            <strong className="drp-thrust-val gcs-mono-num">{pct}%</strong>
          </div>

          <input
            id="drp-thrust-range"
            type="range"
            min={0}
            max={100}
            step={1}
            value={pct}
            className="drp-slider"
            style={{ "--val": `${pct}%` } as CSSProperties}
            onChange={(e) => onChangeThrust(Number(e.target.value))}
          />

          <div className="drp-slider-scale gcs-mono-num" aria-hidden="true">
            <span>0%</span>
            <span>25%</span>
            <span>50%</span>
            <span>75%</span>
            <span>100%</span>
          </div>
        </div>

        {/* Row 2: Duration Stepper + Save Button */}
        <div className="drp-param-bottom">
          <div className="drp-dur-group">
            <label htmlFor="drp-dur-input" className="drp-param-label">
              Durasi Buka:
            </label>
            <div className="drp-stepper">
              <button
                type="button"
                className="drp-step-btn"
                aria-label="Kurangi durasi buka"
                onClick={() => onChangeDuration(clamp(Number((durationSec - 0.1).toFixed(1)), 0.1, 10))}
              >
                &minus;
              </button>
              <input
                id="drp-dur-input"
                type="number"
                min={0.1}
                max={10}
                step={0.1}
                className="drp-step-input gcs-mono-num"
                value={durationSec}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isFinite(n)) onChangeDuration(clamp(n, 0.1, 10));
                }}
              />
              <button
                type="button"
                className="drp-step-btn"
                aria-label="Tambah durasi buka"
                onClick={() => onChangeDuration(clamp(Number((durationSec + 0.1).toFixed(1)), 0.1, 10))}
              >
                +
              </button>
            </div>
            <span className="drp-dur-unit">detik</span>
          </div>

          <button
            type="submit"
            className="drp-white-btn drp-save-btn"
            disabled={saving}
          >
            {saving ? "MENYIMPAN..." : "SIMPAN SETELAN"}
          </button>
        </div>
      </form>
    </article>
  );
}
