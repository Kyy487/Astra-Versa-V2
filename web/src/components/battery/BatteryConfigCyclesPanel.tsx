import type { FormEvent } from "react";

export interface BatteryCycleRecord {
  id: number;
  no: number;
  at: number;
  cells: number;
  capacityMah: number;
  usedMah: number | null;
  voltage?: number | null;
}

export interface BatteryConfigCyclesPanelProps {
  capacityMah: number;
  cells: number;
  minSafePercent: number;
  backendOnline: boolean;
  armed: boolean;
  saving: boolean;
  canSave: boolean;
  saveMsg: string | null;
  saveError: boolean;
  cycles: BatteryCycleRecord[];
  onChangeCapacity: (val: number) => void;
  onChangeCells: (val: number) => void;
  onChangeMinSafe: (val: number) => void;
  onSubmit: (e: FormEvent) => void;
}

const CAP_PRESETS = [
  { value: 3300, label: "3300" },
  { value: 5200, label: "5200" },
  { value: 10000, label: "10000 mAh" },
] as const;

function fmtCycleClock(ts: number): string {
  return new Date(ts)
    .toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false })
    .replace(":", ".");
}

export function BatteryConfigCyclesPanel({
  capacityMah,
  cells,
  minSafePercent,
  backendOnline,
  armed,
  saving,
  canSave,
  saveMsg,
  saveError,
  cycles,
  onChangeCapacity,
  onChangeCells,
  onChangeMinSafe,
  onSubmit,
}: BatteryConfigCyclesPanelProps) {
  const locked = !backendOnline || armed;

  const interlockText = !backendOnline
    ? "Backend/MQTT offline. Eksekusi dikunci."
    : armed
      ? "Drone ARMED. Disarm sebelum simpan & reset siklus."
      : "Sistem siap. Simpan profil akan me-reset mAh terpakai.";

  return (
    <aside className="spm-right-rail" aria-label="Konfigurasi Keamanan dan Riwayat Siklus Baterai">
      {/* Top Section: Safety & Battery Config */}
      <form className="spm-cfg-section" onSubmit={onSubmit}>
        <div className="spm-cfg-head">
          <h2 className="spm-cfg-title">
            KEAMANAN &amp; KONFIGURASI
            <br />
            BATERAI
          </h2>
          <span className={`spm-lock-pill${locked ? " is-locked" : " is-ready"}`}>
            {locked ? "TERKUNCI" : "SIAP"}
          </span>
        </div>

        {/* Capacity Presets + Input */}
        <div className="spm-field">
          <label className="spm-field-label" htmlFor="spm-cap-input">
            Kapasitas Baterai (mAh)
          </label>
          <div className="spm-preset-row" role="group" aria-label="Preset kapasitas baterai">
            {CAP_PRESETS.map((p) => (
              <button
                key={p.value}
                type="button"
                className={`spm-preset-chip gcs-mono-num${capacityMah === p.value ? " is-active" : ""}`}
                aria-pressed={capacityMah === p.value}
                onClick={() => onChangeCapacity(p.value)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="spm-cap-input-wrap">
            <input
              id="spm-cap-input"
              className="spm-cap-input gcs-mono-num"
              type="number"
              min={500}
              max={60000}
              step={100}
              inputMode="numeric"
              value={capacityMah}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isFinite(n)) onChangeCapacity(n);
              }}
            />
            <span className="spm-cap-suffix gcs-mono-num">mAh</span>
          </div>
        </div>

        {/* Cells Stepper */}
        <div className="spm-field">
          <label className="spm-field-label" htmlFor="spm-cells-input">
            Jumlah Sel (S)
          </label>
          <div className="spm-stepper">
            <button
              type="button"
              className="spm-step-btn"
              aria-label="Kurangi jumlah sel"
              disabled={cells <= 2}
              onClick={() => onChangeCells(cells - 1)}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M2.5 6h7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
            <input
              id="spm-cells-input"
              className="spm-step-input gcs-mono-num"
              type="number"
              min={2}
              max={12}
              step={1}
              inputMode="numeric"
              value={cells}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isFinite(n)) onChangeCells(n);
              }}
            />
            <button
              type="button"
              className="spm-step-btn"
              aria-label="Tambah jumlah sel"
              disabled={cells >= 12}
              onClick={() => onChangeCells(cells + 1)}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M6 2.5v7M2.5 6h7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>

        {/* Safe Threshold Stepper */}
        <div className="spm-field">
          <label className="spm-field-label" htmlFor="spm-safe-input">
            Batas Aman (%)
          </label>
          <div className="spm-stepper">
            <button
              type="button"
              className="spm-step-btn"
              aria-label="Kurangi batas aman"
              disabled={minSafePercent <= 5}
              onClick={() => onChangeMinSafe(minSafePercent - 1)}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M2.5 6h7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
            <input
              id="spm-safe-input"
              className="spm-step-input gcs-mono-num"
              type="number"
              min={5}
              max={80}
              step={1}
              inputMode="numeric"
              value={minSafePercent}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isFinite(n)) onChangeMinSafe(n);
              }}
            />
            <button
              type="button"
              className="spm-step-btn"
              aria-label="Tambah batas aman"
              disabled={minSafePercent >= 80}
              onClick={() => onChangeMinSafe(minSafePercent + 1)}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M6 2.5v7M2.5 6h7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>

        {/* Interlock Banner */}
        <div className={`spm-interlock${locked ? " is-locked" : " is-ready"}`} role="status">
          <span className="spm-interlock-dot" aria-hidden="true" />
          <span>{interlockText}</span>
        </div>

        {/* Save & Reset Cycle Action */}
        <button
          type="submit"
          className={`spm-save-btn${canSave ? " is-ready" : ""}`}
          disabled={!canSave}
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path
              d="M3.2 8.4 6.5 11.7 12.8 4.8"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>{saving ? "MENYIMPAN..." : "SIMPAN & RESET SIKLUS"}</span>
        </button>

        {saveMsg ? (
          <p className={`spm-save-msg${saveError ? " is-error" : ""}`}>{saveMsg}</p>
        ) : null}
      </form>

      {/* Bottom Section: Battery Cycle History */}
      <section className="spm-cycles-section" aria-label="Riwayat Siklus Baterai">
        <div className="spm-cycles-head">
          <h3 className="spm-cycles-title gcs-mono-num">
            RIWAYAT SIKLUS BATERAI // {cycles.length} SIKLUS
          </h3>
        </div>

        {cycles.length > 0 ? (
          <ul className="spm-cycles-list">
            {cycles.map((c) => {
              const hasVolt = typeof c.voltage === "number" && Number.isFinite(c.voltage) && c.voltage > 0;
              const hasUsed = typeof c.usedMah === "number" && Number.isFinite(c.usedMah);
              return (
                <li key={c.id} className="spm-cycle-row">
                  <div className="spm-cycle-left">
                    <div className="spm-cycle-main gcs-mono-num">
                      <span className="spm-cycle-no">#{c.no}</span>
                      <span className="spm-cycle-dot" aria-hidden="true">&middot;</span>
                      <span className={`spm-cycle-volt${!hasVolt ? " is-muted" : ""}`}>
                        {hasVolt ? `${c.voltage!.toFixed(2)} V` : "-- V"}
                      </span>
                    </div>
                    <div className="spm-cycle-sub gcs-mono-num">
                      {c.cells}S {c.capacityMah} mAh &middot; {fmtCycleClock(c.at)}
                    </div>
                  </div>

                  <div className="spm-cycle-right">
                    <span className="spm-cycle-used-k">Terpakai</span>
                    <span className={`spm-cycle-used-v gcs-mono-num${!hasUsed ? " is-muted" : ""}`}>
                      {hasUsed ? `${Math.round(c.usedMah!)} mAh` : "-- mAh"}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="spm-cycles-empty">
            Belum ada riwayat siklus terekam
          </div>
        )}
      </section>
    </aside>
  );
}
