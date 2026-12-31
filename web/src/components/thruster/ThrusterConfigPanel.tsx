import { useState, type CSSProperties } from "react";
import type { TestTarget } from "../../types";
import { MAX_DURATION_S } from "../../utils/constants";

export interface ThrusterConfigPanelProps {
  target: TestTarget;
  onSelectTarget: (target: TestTarget) => void;
  thrust: number;
  maxThrust: number;
  onChangeThrust: (val: number) => void;
  duration: number;
  onChangeDuration: (val: number) => void;
  backendOnline: boolean;
  armed: boolean;
  propsRemoved: boolean;
  testing: boolean;
  busy: boolean;
  remainingS: number;
  canRun: boolean;
  canStop: boolean;
  interlockMessage: string;
  interlockTone: "locked" | "warn" | "ready";
  onRunTest: () => void;
  onStopTest: () => void;
}

const TARGET_CARDS: { value: TestTarget; label: string; sub: string; kind: "seeder" | "motor" | "all" }[] = [
  { value: "seeder", label: "Seeder (Servo)", sub: "CH9", kind: "seeder" },
  { value: "motor_1", label: "Motor 1", sub: "Depan-Kanan", kind: "motor" },
  { value: "motor_2", label: "Motor 2", sub: "Belakang-Kiri", kind: "motor" },
  { value: "motor_3", label: "Motor 3", sub: "Depan-Kiri", kind: "motor" },
  { value: "motor_4", label: "Motor 4", sub: "Belakang-Kanan", kind: "motor" },
  { value: "all_motors", label: "Semua Motor", sub: "Berurutan", kind: "all" },
];

const THRUST_PRESETS = [10, 20, 30];
const DURATION_PRESETS = [1, 2, 5, 10];

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function TargetGlyph({ kind }: { kind: "seeder" | "motor" | "all" }) {
  if (kind === "seeder") {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M19.1 4.9 17 7M7 17l-2.1 2.1" />
      </svg>
    );
  }
  if (kind === "all") {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="2.2" />
        <path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.5 5.5a9 9 0 0 0 0 13M18.5 5.5a9 9 0 0 1 0 13" />
      </svg>
    );
  }
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="2.2" />
      <path d="M12 10C12 6 15 3 17.5 4.5S16 10 14 11M14 12c4 0 7 3 5.5 5.5S14 16 13 14M12 14c0 4-3 7-5.5 5.5S8 14 10 13M10 12c-4 0-7-3-5.5-5.5S10 8 11 10" />
    </svg>
  );
}

export function ThrusterConfigPanel({
  target,
  onSelectTarget,
  thrust,
  maxThrust,
  onChangeThrust,
  duration,
  onChangeDuration,
  backendOnline,
  armed,
  propsRemoved,
  testing,
  busy,
  remainingS,
  canRun,
  canStop,
  interlockMessage,
  interlockTone,
  onRunTest,
  onStopTest,
}: ThrusterConfigPanelProps) {
  const [durEditing, setDurEditing] = useState(false);
  const [durDraft, setDurDraft] = useState("");
  const safeThrust = clamp(Math.round(thrust), 0, maxThrust);
  const sliderPct = maxThrust > 0 ? (safeThrust / maxThrust) * 100 : 0;
  // Dial needle sweeps -135° (0%) to +135° (100% of maxThrust)
  const knobAngle = -135 + (sliderPct / 100) * 270;

  const headerPill = !backendOnline
    ? { label: "TERKUNCI", cls: "is-locked" }
    : testing
      ? { label: "MENGUJI", cls: "is-warn" }
      : canRun
        ? { label: "SIAP", cls: "is-ready" }
        : { label: "TERKUNCI", cls: "is-locked" };

  const execStatus = testing
    ? `${remainingS.toFixed(1)}s`
    : "STANDBY";
  const izinLabel = !backendOnline
    ? "OFFLINE"
    : armed && target !== "seeder"
      ? "ARMED"
      : !propsRemoved && target !== "seeder"
        ? "PROPS"
        : "SIAP";

  return (
    <article className="thr-panel thr-config-panel" aria-label="Konfigurasi dan parameter tes thruster">
      <div className="thr-panel-head">
        <h2>KONFIGURASI &amp; PARAMETER TES</h2>
        <span className={`thr-pill gcs-mono-num ${headerPill.cls}`}>{headerPill.label}</span>
      </div>

      {/* Section 1: Target Pengujian (2x3 selectable cards) */}
      <section className="thr-sec" aria-label="Target pengujian">
        <span className="thr-sec-title">Target Pengujian</span>
        <div className="thr-target-grid" role="radiogroup" aria-label="Pilih target pengujian">
          {TARGET_CARDS.map((item) => {
            const active = target === item.value;
            return (
              <button
                key={item.value}
                type="button"
                role="radio"
                aria-checked={active}
                className={`thr-target-card${active ? " is-selected" : ""}`}
                onClick={() => onSelectTarget(item.value)}
              >
                <span className="thr-target-glyph">
                  <TargetGlyph kind={item.kind} />
                </span>
                <span className="thr-target-copy">
                  <strong>{item.label}</strong>
                  <small>{item.sub}</small>
                </span>
                <span className={`thr-radio${active ? " is-on" : ""}`} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 2: Daya Dorong / Thrust + Visual Dial */}
      <section className="thr-sec" aria-label="Daya dorong thrust">
        <div className="thr-sec-row">
          <span className="thr-sec-title">Daya Dorong / Thrust (Maks {maxThrust}%)</span>
        </div>

        <div className="thr-thrust-row">
          {/* Matte Dark Rotary Dial Knob synced with thrust */}
          <div className="thr-knob-wrap" aria-hidden="true">
            <svg width="56" height="56" viewBox="0 0 56 56" className="thr-knob-svg">
              <circle cx="28" cy="28" r="24" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2.5" strokeDasharray="113 151" transform="rotate(135 28 28)" strokeLinecap="round" />
              <circle
                cx="28"
                cy="28"
                r="24"
                fill="none"
                stroke="#E61919"
                strokeWidth="2.5"
                strokeDasharray={`${(sliderPct / 100) * 113} 151`}
                transform="rotate(135 28 28)"
                strokeLinecap="round"
              />
              <circle cx="28" cy="28" r="18" fill="#141417" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" />
              <g style={{ transform: `rotate(${knobAngle}deg)`, transformOrigin: "28px 28px", transition: "transform 120ms ease-out" }}>
                <line x1="28" y1="28" x2="28" y2="14" stroke="#F4F4F6" strokeWidth="2" strokeLinecap="round" />
                <circle cx="28" cy="14" r="1.6" fill="#E61919" />
              </g>
              <circle cx="28" cy="28" r="3" fill="#27272A" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
            </svg>
          </div>

          <div className="thr-thrust-controls">
            <div className="thr-thrust-top">
              <strong className="thr-thrust-pct gcs-mono-num">{safeThrust}%</strong>
              <input
                type="range"
                min={0}
                max={maxThrust}
                step={1}
                value={safeThrust}
                aria-label="Persentase daya dorong thrust"
                className="thr-range"
                style={{ "--val": `${sliderPct}%` } as CSSProperties}
                onChange={(e) => onChangeThrust(clamp(Number(e.target.value), 0, maxThrust))}
              />
            </div>

            <div className="thr-preset-3" role="group" aria-label="Preset daya dorong">
              {THRUST_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`thr-preset-btn gcs-mono-num${safeThrust === p ? " is-active" : ""}`}
                  disabled={p > maxThrust}
                  onClick={() => onChangeThrust(p)}
                >
                  {p}%
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Durasi Pengujian */}
      <section className="thr-sec" aria-label="Durasi pengujian">
        <div className="thr-sec-row">
          <span className="thr-sec-title">Durasi Pengujian</span>
          <span className="thr-sec-hint gcs-mono-num">Rentang aman 0.1 - {MAX_DURATION_S} detik</span>
        </div>

        <div className="thr-dur-row">
          <div className="thr-stepper">
            <button
              type="button"
              className="thr-step-btn"
              aria-label="Kurangi durasi"
              onClick={() => onChangeDuration(clamp(Number((duration - 0.5).toFixed(1)), 0.1, MAX_DURATION_S))}
            >
              &minus;
            </button>
            <input
              type="text"
              inputMode="decimal"
              value={durEditing ? durDraft : `${duration.toFixed(1)}s`}
              aria-label="Durasi pengujian dalam detik"
              className="thr-step-input gcs-mono-num"
              onFocus={() => {
                setDurEditing(true);
                setDurDraft(duration.toFixed(1));
              }}
              onChange={(e) => {
                const raw = e.target.value;
                setDurDraft(raw);
                const parsed = Number(raw.replace(/s$/i, "").trim());
                if (Number.isFinite(parsed) && parsed >= 0.1) {
                  onChangeDuration(clamp(Number(parsed.toFixed(1)), 0.1, MAX_DURATION_S));
                }
              }}
              onBlur={() => setDurEditing(false)}
            />
            <button
              type="button"
              className="thr-step-btn"
              aria-label="Tambah durasi"
              onClick={() => onChangeDuration(clamp(Number((duration + 0.5).toFixed(1)), 0.1, MAX_DURATION_S))}
            >
              +
            </button>
          </div>

          <div className="thr-preset-4" role="group" aria-label="Preset durasi">
            {DURATION_PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                className={`thr-preset-btn gcs-mono-num${Number(duration) === p ? " is-active" : ""}`}
                onClick={() => onChangeDuration(p)}
              >
                {p}s
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: Kontrol Eksekusi (Modul Interlock Keamanan) */}
      <section className="thr-sec thr-sec-exec" aria-label="Kontrol eksekusi dan interlock keamanan">
        <div className="thr-sec-row">
          <span className="thr-sec-title">Kontrol Eksekusi</span>
          <span className="thr-sec-hint">Modul Interlock Keamanan</span>
        </div>

        <div className={`thr-interlock is-${interlockTone}`} role="status" aria-live="polite">
          <i aria-hidden="true" />
          <span>{interlockMessage}</span>
        </div>

        <div className="thr-exec-stack">
          <button
            type="button"
            className="thr-btn-run"
            disabled={!canRun || busy}
            onClick={onRunTest}
          >
            <svg width="11" height="11" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <polygon points="3,2 14,8 3,14" />
            </svg>
            <span>{testing ? `MENGUJI (${remainingS.toFixed(1)}s)...` : "JALANKAN TES THRUSTER"}</span>
          </button>

          <button
            type="button"
            className="thr-btn-stop"
            disabled={!canStop}
            onClick={onStopTest}
          >
            <svg width="11" height="11" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <rect x="3" y="3" width="10" height="10" rx="1.5" />
            </svg>
            <span>HENTIKAN TES</span>
          </button>
        </div>

        <div className="thr-exec-foot gcs-mono-num">
          <span>BATAS THRUST: <strong>{maxThrust}%</strong></span>
          <span>STATUS: <strong>{execStatus}</strong></span>
          <span>IZIN: <strong className={canRun ? "is-ok" : "is-bad"}>{izinLabel}</strong></span>
        </div>
      </section>
    </article>
  );
}
