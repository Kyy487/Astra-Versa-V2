import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Cog, Fan, Gauge, Play, Square } from "lucide-react";
import { CommandShell } from "../components/layout/CommandShell";
import { ThrusterTestStand3D } from "../components/thruster/ThrusterTestStand3D";
import { useDroneStore } from "../store/droneStore";
import { MOTOR_TEST_MAX_PERCENT, MAX_DURATION_S, DEFAULT_TEST_DURATION_S, DEFAULT_TEST_THRUST_PERCENT } from "../utils/constants";
import type { TestTarget, ThrusterStopResponse, ThrusterTestResponse } from "../types";
import "../styles/thruster-page.css";

type TestPhase = "idle" | "running" | "stopped" | "done";
type Notice = { tone: "ok" | "warn" | "danger"; text: string } | null;
type Sample = { t: number; pwm: number | null; thrust: number };

const TARGETS: { value: TestTarget; label: string; sub: string; icon: "seeder" | "m1" | "m2" | "m3" | "m4" | "all" }[] = [
  { value: "seeder", label: "Seeder (Servo)", sub: "CH9", icon: "seeder" },
  { value: "motor_1", label: "Motor 1", sub: "Depan-Kanan", icon: "m1" },
  { value: "motor_2", label: "Motor 2", sub: "Belakang-Kiri", icon: "m2" },
  { value: "motor_3", label: "Motor 3", sub: "Depan-Kiri", icon: "m3" },
  { value: "motor_4", label: "Motor 4", sub: "Belakang-Kanan", icon: "m4" },
  { value: "all_motors", label: "Semua Motor", sub: "Berurutan", icon: "all" },
];
const THRUST_PRESETS = [10, 20, 30];
const DURATION_PRESETS = [1, 2, 5, 10];

function targetLabel(target: TestTarget): string { return TARGETS.find((t) => t.value === target)?.label ?? target; }
function isMotorTarget(target: TestTarget): boolean { return target !== "seeder"; }
function clamp(n: number, min: number, max: number): number { return Math.min(max, Math.max(min, n)); }
function fmt(v: number, digits = 0): string { return Number.isFinite(v) ? v.toFixed(digits) : "--"; }

function TargetIcon({ kind }: { kind: (typeof TARGETS)[number]["icon"] }) {
  const common = { size: 16, strokeWidth: 1.8 } as const;
  if (kind === "seeder") return <Cog {...common} />;
  if (kind === "all") return <Gauge {...common} />;
  return <Fan {...common} />;
}

function RadialGauge({ id, percent, pwm }: { id: number; percent: number; pwm: number | null }) {
  const r = 28; const c = 2 * Math.PI * r; const arc = c * 0.75; const pct = clamp(percent, 0, 100);
  const dash = (pct / 100) * arc;
  return (
    <div className="thr-gauge-card">
      <svg viewBox="0 0 72 72" className="thr-gauge-svg" aria-label={`Gauge motor ${id}`}>
        <circle className="thr-gauge-track" cx="36" cy="36" r={r} fill="none" stroke="#e6ece7" strokeWidth="7" strokeDasharray={`${arc} ${c}`} strokeLinecap="round" transform="rotate(135 36 36)" />
        <circle className="thr-gauge-active" cx="36" cy="36" r={r} fill="none" stroke="#6f8f72" strokeWidth="7" strokeDasharray={`${dash} ${c - dash}`} strokeLinecap="round" transform="rotate(135 36 36)" />
        <text className="thr-gauge-pct" x="36" y="35" textAnchor="middle" fontSize="11" fontWeight="700" fill="#2f3f35">{fmt(pct, 0)}%</text>
        <text className="thr-gauge-id" x="36" y="46" textAnchor="middle" fontSize="6.5" fill="#64748b">M{id}</text>
      </svg>
      <div className="thr-gauge-meta"><span className="thr-dot" aria-hidden="true" /> PWM {pwm == null ? "--" : Math.round(pwm)}</div>
    </div>
  );
}

function LiveScopeChart({ samples }: { samples: Sample[] }) {
  const w = 520; const h = 190; const pad = { l: 40, r: 34, t: 10, b: 24 };
  const iw = w - pad.l - pad.r; const ih = h - pad.t - pad.b;
  const hasData = samples.length >= 2;
  const maxT = hasData ? samples[samples.length - 1].t : 1;
  const minT = hasData ? samples[0].t : 0;
  const spanT = Math.max(1, maxT - minT);
  const xFor = (t: number) => pad.l + ((t - minT) / spanT) * iw;
  const yPct = (v: number) => pad.t + (1 - clamp(v, 0, 100) / 100) * ih;
  const pts = (vals: (number | null)[]) => {
    let d = ""; let open = false;
    vals.forEach((v, i) => {
      if (v == null || !Number.isFinite(v)) { open = false; return; }
      const x = xFor(samples[i].t); const y = yPct(v);
      d += `${open ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)} `; open = true;
    });
    return d.trim();
  };
  const thrustPath = hasData ? pts(samples.map((s) => s.thrust)) : "";
  const pwmPath = hasData ? pts(samples.map((s) => s.pwm == null ? null : ((clamp(s.pwm, 1000, 2000) - 1000) / 1000) * 100)) : "";

  return (
    <div className="thr-scope">
      <svg viewBox={`0 0 ${w} ${h}`} className="thr-scope-svg" role="img" aria-label="Grafik Live Scope PWM dan thrust">
        {[0, 25, 50, 75, 100].map((p) => {
          const y = yPct(p);
          const pwmLabel = Math.round(1000 + (p / 100) * 1000);
          return (
            <g key={p}>
              <line x1={pad.l} y1={y} x2={w - pad.r} y2={y} stroke="#dbe6de" strokeDasharray="4 4" strokeWidth="1" />
              <text x={pad.l - 6} y={y + 3} textAnchor="end" fontSize="8" fill="#64748B">{pwmLabel}</text>
              <text x={w - pad.r + 6} y={y + 3} textAnchor="start" fontSize="8" fill="#94A3B8">{p}%</text>
            </g>
          );
        })}
        <line x1={pad.l} y1={pad.t} x2={pad.l} y2={pad.t + ih} stroke="#cfdad2" />
        <line x1={w - pad.r} y1={pad.t} x2={w - pad.r} y2={pad.t + ih} stroke="#e5ebe6" />
        <line x1={pad.l} y1={pad.t + ih} x2={w - pad.r} y2={pad.t + ih} stroke="#cfdad2" />
        <text x={pad.l} y={h - 4} textAnchor="start" fontSize="7.5" fill="#94A3B8">PWM</text>
        <text x={w - pad.r} y={h - 4} textAnchor="end" fontSize="7.5" fill="#94A3B8">Thrust</text>
        {!hasData ? (
          <text x={w / 2} y={h / 2} textAnchor="middle" fontSize="11" fill="#64748b">Belum ada rekaman sesi tes</text>
        ) : (
          <>
            {pwmPath ? <path d={pwmPath} fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /> : null}
            {thrustPath ? <path d={thrustPath} fill="none" stroke="#6f8f72" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" /> : null}
          </>
        )}
      </svg>
      <div className="thr-scope-legend">
        <span><i style={{ background: "#94a3b8" }} /> PWM</span>
        <span><i style={{ background: "#6f8f72" }} /> Thrust (%)</span>
        <span><i style={{ background: "#cbd5e1" }} /> Status</span>
      </div>
    </div>
  );
}

export function ThrusterTestPage() {
  const client = useDroneStore((s) => s.client);
  const backendOnline = useDroneStore((s) => s.backendOnline);
  const status = useDroneStore((s) => s.status);
  const send = useDroneStore((s) => s.send);

  const [target, setTarget] = useState<TestTarget>("all_motors");
  const [thrust, setThrust] = useState(DEFAULT_TEST_THRUST_PERCENT);
  const [duration, setDuration] = useState(DEFAULT_TEST_DURATION_S);
  const [busy, setBusy] = useState(false);
  const [testPhase, setTestPhase] = useState<TestPhase>("idle");
  const [remainingS, setRemainingS] = useState(0);
  const [notice, setNotice] = useState<Notice>(null);
  const [sessionSamples, setSessionSamples] = useState<Sample[]>([]);
  const [lastRun, setLastRun] = useState<{ target: TestTarget; thrust: number; duration: number; status: "SELESAI" | "DIHENTIKAN" } | null>(null);

  const timerRef = useRef<number | null>(null);
  const sampleRef = useRef<number | null>(null);
  const endAtRef = useRef<number>(0);
  const startedAtRef = useRef<number>(0);
  const thrustRef = useRef<number>(DEFAULT_TEST_THRUST_PERCENT);
  const targetRef = useRef<TestTarget>("all_motors");

  const armed = Boolean(status?.armed);
  const motorMode = isMotorTarget(target);
  const maxThrust = motorMode ? MOTOR_TEST_MAX_PERCENT : 100;
  const testing = testPhase === "running";

  useEffect(() => { thrustRef.current = thrust; }, [thrust]);
  useEffect(() => { targetRef.current = target; }, [target]);

  const clearTimers = () => {
    if (timerRef.current) { window.clearInterval(timerRef.current); timerRef.current = null; }
    if (sampleRef.current) { window.clearInterval(sampleRef.current); sampleRef.current = null; }
  };
  useEffect(() => () => { clearTimers(); }, []);

  const motors = useMemo(() => {
    const src = status?.motors ?? [];
    return [1, 2, 3, 4].map((id) => {
      const row = src.find((m) => m.id === id);
      const pwm = row && typeof row.pwm === "number" ? row.pwm : null;
      const percent = row && typeof row.percent === "number" ? row.percent : (pwm == null ? 0 : ((clamp(pwm, 1000, 2000) - 1000) / 1000) * 100);
      return { id, percent, pwm, hasData: Boolean(row) };
    });
  }, [status?.motors]);

  function pushSample() {
    const now = performance.now();
    const t = (now - startedAtRef.current) / 1000;
    const tgt = targetRef.current;
    let pwm: number | null = null;
    if (tgt === "all_motors") {
      const vals = motors.map((m) => m.pwm).filter((v): v is number => typeof v === "number");
      pwm = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    } else if (tgt.startsWith("motor_")) {
      const id = Number(tgt.split("_")[1]);
      pwm = motors.find((m) => m.id === id)?.pwm ?? null;
    } else {
      const vals = motors.map((m) => m.pwm).filter((v): v is number => typeof v === "number");
      pwm = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    }
    setSessionSamples((prev) => {
      const next = [...prev, { t, pwm, thrust: thrustRef.current }];
      return next.length > 240 ? next.slice(next.length - 240) : next;
    });
  }

  function startRecording() {
    clearTimers();
    const now = performance.now();
    startedAtRef.current = now;
    endAtRef.current = now + clamp(duration, 0.1, MAX_DURATION_S) * 1000;
    setSessionSamples([{ t: 0, pwm: null, thrust: thrustRef.current }]);
    setRemainingS(clamp(duration, 0.1, MAX_DURATION_S));
    sampleRef.current = window.setInterval(() => { pushSample(); }, 250);
    timerRef.current = window.setInterval(() => {
      const left = Math.max(0, (endAtRef.current - performance.now()) / 1000);
      setRemainingS(left);
      if (left <= 0.05) {
        clearTimers();
        setTestPhase("done");
        setRemainingS(0);
        setLastRun({ target: targetRef.current, thrust: thrustRef.current, duration: clamp(duration, 0.1, MAX_DURATION_S), status: "SELESAI" });
      }
    }, 100);
  }

  function selectTarget(next: TestTarget) {
    setTarget(next);
    if (isMotorTarget(next)) setThrust((v) => clamp(v, 0, MOTOR_TEST_MAX_PERCENT));
  }

  const disableReason = !client || !backendOnline
    ? "Backend/MQTT offline"
    : busy || testing
      ? "Pengujian sedang berjalan"
      : motorMode && armed
        ? "Drone armed: disarm dulu sebelum uji motor (drone_armed)"
        : null;
  const canRun = !disableReason;
  const canStop = Boolean(client && backendOnline);

  async function runTest() {
    if (!canRun) return;
    const payload = { target, thrust_percent: clamp(thrust, 0, maxThrust), duration_s: clamp(duration, 0.1, MAX_DURATION_S) };
    setBusy(true);
    setNotice(null);
    setTestPhase("running");
    startRecording();
    try {
      await send<ThrusterTestResponse>("thruster-test", payload);
      setNotice({ tone: "ok", text: "Perintah tes terkirim. Aktuator berhenti otomatis sesuai durasi." });
    } catch (err) {
      clearTimers();
      setTestPhase("idle");
      setRemainingS(0);
      setNotice({ tone: "danger", text: `Tes gagal: ${err instanceof Error ? err.message : String(err)}` });
    } finally {
      setBusy(false);
    }
  }

  async function runStop() {
    if (!client || !backendOnline) return;
    clearTimers();
    if (testing) {
      setTestPhase("stopped");
      setLastRun({ target, thrust: clamp(thrust, 0, maxThrust), duration: clamp(duration, 0.1, MAX_DURATION_S), status: "DIHENTIKAN" });
    }
    setRemainingS(0);
    setNotice(null);
    try {
      const res = await send<ThrusterStopResponse>("thruster-stop");
      setNotice(res.stopped
        ? { tone: "ok", text: "Stop terkirim. Timer dibatalkan dan servo di-reset ke PWM minimum." }
        : { tone: "danger", text: "PERINGATAN: Stop gagal terkirim ke Pixhawk. Putuskan daya manual!" });
    } catch (err) {
      setNotice({ tone: "danger", text: `PERINGATAN: Stop gagal (${err instanceof Error ? err.message : String(err)}). Putuskan daya manual!` });
    }
  }

  const statusBadge = !client || !backendOnline
    ? { cls: "is-bad", text: <>&bull; TERKUNCI</> }
    : testing
      ? { cls: "is-warn", text: <>&bull; MENGUJI</> }
      : motorMode && armed
        ? { cls: "is-bad", text: <>&bull; TERKUNCI</> }
        : { cls: "is-ok", text: <>&bull; SIAP UJI</> };

  const execStatus = testing ? `Sisa ${remainingS.toFixed(1)} dtk` : testPhase === "stopped" ? "Dihentikan" : testPhase === "done" ? "Selesai" : "Standby";
  const izinText = canRun ? "Siap Dijalankan" : (disableReason ?? "Terkunci");
  const lastStatus = lastRun ? (lastRun.status === "SELESAI" ? { cls: "is-ok", text: <>&bull; SELESAI</> } : { cls: "is-bad", text: <>&bull; DIHENTIKAN</> }) : { cls: "is-muted", text: <>BELUM ADA</> };

  return (
    <CommandShell
      contextTitle="Tes Thruster & Propulsi"
      contextSub={<>Pengujian Aktuator &amp; Kalibrasi Propulsi &middot; Hardware Rig &amp; Telemetri</>}
      mainClassName="command-main--thruster"
    >
      <div className="thruster-ops thruster-ops-v2">
        <section className="thruster-col" aria-label="Konfigurasi dan parameter tes">
          <article className="thruster-card thruster-card-config">
            <div className="thruster-card-head">
              <div className="thr-head-left" aria-hidden="true" />
              <h2>Konfigurasi &amp; Parameter Tes</h2>
              <div className="thr-head-right"><span className={`thruster-badge ${statusBadge.cls}`}>{statusBadge.text}</span></div>
            </div>

            <div className="thr-block">
              <span className="thr-label">Target Pengujian</span>
              <div className="thr-target-grid" role="radiogroup" aria-label="Target pengujian">
                {TARGETS.map((t) => {
                  const active = target === t.value;
                  return (
                    <button key={t.value} type="button" role="radio" aria-checked={active} className={`thr-target ${active ? "active" : ""}`} onClick={() => selectTarget(t.value)}>
                      <span className="thr-target-icon"><TargetIcon kind={t.icon} /></span>
                      <span className="thr-target-text">
                        <strong>{t.label}</strong>
                        <small>{t.sub}</small>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="thr-block">
              <div className="thr-field-top">
                <label className="thr-label" htmlFor="thr-thrust">Daya Dorong / Thrust</label>
                <div className="thr-thrust-input-wrap">
                  <input id="thr-thrust-num" className="thr-input thr-input-pct" type="number" min={0} max={maxThrust} step={1} value={Math.round(Math.min(thrust, maxThrust))} onChange={(e) => setThrust(clamp(Number(e.target.value) || 0, 0, maxThrust))} aria-label="Thrust persen" />
                  <span className="thr-pct">%</span>
                </div>
              </div>
              <input id="thr-thrust" className="thr-range" type="range" min={0} max={maxThrust} step={1} value={Math.min(thrust, maxThrust)} onChange={(e) => setThrust(clamp(Number(e.target.value), 0, maxThrust))} />
              <p className="thr-help">Batas thrust target aktif: maks {maxThrust}%.</p>
              <div className="thr-preset-row" aria-label="Preset thrust">
                {THRUST_PRESETS.map((p) => (
                  <button key={p} type="button" className={`thr-preset ${Math.round(thrust) === p ? "active" : ""}`} disabled={p > maxThrust} onClick={() => setThrust(p)}>{p}%</button>
                ))}
              </div>
            </div>

            <div className="thr-block">
              <div className="thr-field-top">
                <label className="thr-label" htmlFor="thr-duration">Durasi Pengujian</label>
                <span className="thr-help-inline">Rentang aman 0.1 - 10 detik</span>
              </div>
              <div className="thr-stepper-row">
                <div className="thr-stepper">
                  <button type="button" className="thr-step-btn" aria-label="Kurangi durasi" onClick={() => setDuration((v) => Math.round(clamp(v - 1, 0.1, MAX_DURATION_S) * 10) / 10)}>-</button>
                  <input id="thr-duration" className="thr-input thr-input-step" type="number" min={0.1} max={MAX_DURATION_S} step={0.1} value={duration} onChange={(e) => setDuration(Math.round(clamp(Number(e.target.value) || 0.1, 0.1, MAX_DURATION_S) * 10) / 10)} />
                  <button type="button" className="thr-step-btn" aria-label="Tambah durasi" onClick={() => setDuration((v) => Math.round(clamp(v + 1, 0.1, MAX_DURATION_S) * 10) / 10)}>+</button>
                  <span className="thr-step-unit">detik</span>
                </div>
              </div>
              <div className="thr-preset-row" aria-label="Preset durasi">
                {DURATION_PRESETS.map((p) => (
                  <button key={p} type="button" className={`thr-preset ${Number(duration) === p ? "active" : ""}`} onClick={() => setDuration(p)}>{p}s</button>
                ))}
              </div>
            </div>

            <div className="thr-action-wrap thr-action-split">
              <button type="button" className="thr-btn-run" disabled={!canRun} onClick={() => void runTest()}>
                <Play size={14} />
                <span>{testing ? "MENGUJI..." : "Jalankan Tes Thruster"}</span>
              </button>
              <button type="button" className="thr-btn-stop" disabled={!canStop} onClick={() => void runStop()}>
                <Square size={13} />
                <span>Hentikan</span>
              </button>
            </div>
            {notice ? <p className={`thr-feedback ${notice.tone}`}>{notice.text}</p> : null}

            <div className="thr-guardrail">
              <div className="thr-guard-row"><span>Batas Thrust</span><strong>Maks {maxThrust}%</strong></div>
              <div className="thr-guard-row"><span>Status Eksekusi</span><strong>{execStatus}</strong></div>
              <div className="thr-guard-row"><span>Izin Eksekusi</span><strong className={canRun ? "ok" : "warn"}>{izinText}</strong></div>
            </div>
          </article>
        </section>

        <section className="thruster-col" aria-label="Visualisasi unit dan telemetri real-time">
          <article className="thruster-card thruster-card-visual">
            <div className="thruster-card-head">
              <div className="thr-head-left" aria-hidden="true" />
              <h2>Visualisasi Unit &amp; Telemetri Real-Time</h2>
              <div className="thr-head-right"><span className="thruster-badge is-neutral">&bull; HARDWARE RIG</span></div>
            </div>

            <div className="thr-stand-stage">
              <div className="thr-stand-canvas">
                <ThrusterTestStand3D selected={target} testing={testing} onSelect={selectTarget} motors={motors} />
              </div>
              <div className="thr-stand-caption">
                <span>Astra Versa Test Bench</span>
                <span className="thr-sep">&middot;</span>
                <span>{targetLabel(target)}</span>
                <span className="thr-sep">&middot;</span>
                <span>{testing ? "Pengujian aktif" : "Platform siap"}</span>
              </div>
            </div>

            <div className="thr-gauge-row">
              {motors.map((m) => <RadialGauge key={m.id} id={m.id} percent={m.percent} pwm={m.pwm} />)}
            </div>
          </article>
        </section>

        <section className="thruster-col thruster-col-right" aria-label="Hasil uji dan prosedur">
          <article className="thruster-card thruster-card-scope">
            <div className="thruster-card-head">
              <div className="thr-head-left" aria-hidden="true" />
              <h2>Hasil Uji &amp; Live Scope</h2>
              <div className="thr-head-right"><span className="thruster-badge is-neutral">&bull; LIVE SCOPE</span></div>
            </div>
            <div className="thr-result-strip">
              <div className="thr-result-item"><span>TARGET</span><strong>{lastRun ? targetLabel(lastRun.target) : "--"}</strong></div>
              <div className="thr-result-item"><span>THRUST</span><strong>{lastRun ? `${fmt(lastRun.thrust, 0)}%` : "--"}</strong></div>
              <div className="thr-result-item"><span>DURASI</span><strong>{lastRun ? `${fmt(lastRun.duration, 1)} dtk` : "--"}</strong></div>
              <div className="thr-result-item"><span>STATUS</span><strong className={lastRun?.status === "DIHENTIKAN" ? "is-bad-text" : ""}>{lastRun ? lastRun.status : "--"}</strong></div>
            </div>
            <div className="thr-scope-panel">
              <div className="thr-scope-panel-head">
                <span className="thr-scope-panel-title">Grafik Live Scope (PWM / Output)</span>
                <span className={`thruster-badge ${lastStatus.cls}`}>{lastStatus.text}</span>
              </div>
              <div className="thr-scope-wrap">
                <LiveScopeChart samples={sessionSamples} />
              </div>
            </div>
          </article>

          <article className="thruster-card thruster-card-procedure">
            <div className="thruster-card-head">
              <div className="thr-head-left" aria-hidden="true" />
              <h2>Prosedur Keselamatan Uji</h2>
              <div className="thr-head-right"><span className="thruster-badge is-neutral">&bull; 4 SYARAT</span></div>
            </div>
            <ul className="thr-proc-list">
              <li><CheckCircle2 size={16} className="ok" /><div className="thr-proc-copy"><strong>Lepas baling-baling sebelum uji motor 1-4</strong><span>Wajib untuk semua tes motor penggerak</span></div></li>
              <li><CheckCircle2 size={16} className="ok" /><div className="thr-proc-copy"><strong>Status drone wajib Disarmed sebelum uji motor</strong><span>Sistem menolak uji motor saat drone masih Armed</span></div></li>
              <li><CheckCircle2 size={16} className="ok" /><div className="thr-proc-copy"><strong>Uji seeder tidak mengurangi stok benih</strong><span>Tes seeder hanya menggerakkan servo tanpa mencatat drop</span></div></li>
              <li><AlertTriangle size={16} className="warn" /><div className="thr-proc-copy"><strong>Tekan Hentikan jika putaran abnormal</strong><span>Tombol Hentikan membatalkan timer &amp; reset ke PWM minimum</span></div></li>
            </ul>
          </article>
        </section>
      </div>
    </CommandShell>
  );
}
