import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CommandShell } from "../components/layout/CommandShell";
import { LiveScopePanel, type LastTestRun, type ScopeSample } from "../components/thruster/LiveScopePanel";
import { MotorDiagnosticsPanel, type ThrusterExportKind } from "../components/thruster/MotorDiagnosticsPanel";
import { MotorRadialStrip } from "../components/thruster/MotorRadialStrip";
import { SequentialTimelineBar } from "../components/thruster/SequentialTimelineBar";
import { ThrusterConfigPanel } from "../components/thruster/ThrusterConfigPanel";
import { ThrusterRigViewport } from "../components/thruster/ThrusterRigViewport";
import { useToast } from "../components/ui/Toast";
import { useDroneStore } from "../store/droneStore";
import type { TestTarget, ThrusterStopResponse, ThrusterTestResponse } from "../types";
import {
  DEFAULT_TEST_DURATION_S,
  DEFAULT_TEST_THRUST_PERCENT,
  MAX_DURATION_S,
  MOTOR_TEST_MAX_PERCENT,
} from "../utils/constants";
import "../styles/overview.css";
import "../styles/thruster-page.css";

type TestPhase = "idle" | "running" | "stopped" | "done";

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function isMotorTarget(target: TestTarget): boolean {
  return target !== "seeder";
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ThrusterTestPage() {
  const client = useDroneStore((s) => s.client);
  const backendOnline = useDroneStore((s) => s.backendOnline);
  const status = useDroneStore((s) => s.status);
  const send = useDroneStore((s) => s.send);
  const { push: toast } = useToast();

  const [target, setTarget] = useState<TestTarget>("motor_1");
  const [thrust, setThrust] = useState(DEFAULT_TEST_THRUST_PERCENT);
  const [duration, setDuration] = useState(DEFAULT_TEST_DURATION_S);
  const [propsRemoved, setPropsRemoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [testPhase, setTestPhase] = useState<TestPhase>("idle");
  const [remainingS, setRemainingS] = useState(0);
  const [sessionSamples, setSessionSamples] = useState<ScopeSample[]>([]);
  const [lastRun, setLastRun] = useState<LastTestRun | null>(null);
  const [completedTargets, setCompletedTargets] = useState<Set<string>>(() => new Set());

  const timerRef = useRef<number | null>(null);
  const sampleRef = useRef<number | null>(null);
  const endAtRef = useRef<number>(0);
  const startedAtRef = useRef<number>(0);
  const thrustRef = useRef<number>(DEFAULT_TEST_THRUST_PERCENT);
  const targetRef = useRef<TestTarget>("motor_1");
  const motorsRef = useRef<{ id: number; percent: number; pwm: number | null; hasData: boolean }[]>([]);

  const armed = Boolean(status?.armed);
  const motorMode = isMotorTarget(target);
  const maxThrust = motorMode ? MOTOR_TEST_MAX_PERCENT : 100;
  const testing = testPhase === "running";

  useEffect(() => {
    thrustRef.current = thrust;
  }, [thrust]);

  useEffect(() => {
    targetRef.current = target;
  }, [target]);

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (sampleRef.current !== null) {
      window.clearInterval(sampleRef.current);
      sampleRef.current = null;
    }
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const motors = useMemo(() => {
    const src = status?.motors ?? [];
    return [1, 2, 3, 4].map((id) => {
      const row = src.find((m) => m.id === id);
      const pwm = row && typeof row.pwm === "number" ? row.pwm : null;
      const percent =
        row && typeof row.percent === "number"
          ? row.percent
          : pwm === null
            ? 0
            : ((clamp(pwm, 1000, 2000) - 1000) / 1000) * 100;
      return { id, percent, pwm, hasData: Boolean(row) };
    });
  }, [status?.motors]);

  useEffect(() => {
    motorsRef.current = motors;
  }, [motors]);

  const selectTarget = useCallback((next: TestTarget) => {
    setTarget(next);
    if (isMotorTarget(next)) {
      setThrust((v) => clamp(v, 0, MOTOR_TEST_MAX_PERCENT));
    }
  }, []);

  const pushSample = useCallback(() => {
    const now = performance.now();
    const t = (now - startedAtRef.current) / 1000;
    const tgt = targetRef.current;
    const list = motorsRef.current;
    let pwm: number | null = null;
    if (tgt.startsWith("motor_")) {
      const id = Number(tgt.split("_")[1]);
      pwm = list.find((m) => m.id === id)?.pwm ?? null;
    } else {
      const vals = list.map((m) => m.pwm).filter((v): v is number => typeof v === "number");
      pwm = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    }
    setSessionSamples((prev) => {
      const next = [...prev, { t, pwm, thrust: thrustRef.current }];
      return next.length > 240 ? next.slice(next.length - 240) : next;
    });
  }, []);

  const startRecording = useCallback(
    (safeDuration: number) => {
      clearTimers();
      const now = performance.now();
      startedAtRef.current = now;
      endAtRef.current = now + safeDuration * 1000;
      setSessionSamples([{ t: 0, pwm: null, thrust: thrustRef.current }]);
      setRemainingS(safeDuration);
      sampleRef.current = window.setInterval(pushSample, 200);
      timerRef.current = window.setInterval(() => {
        const left = Math.max(0, (endAtRef.current - performance.now()) / 1000);
        setRemainingS(left);
        if (left <= 0.05) {
          clearTimers();
          setTestPhase("done");
          setRemainingS(0);
          const finishedTarget = targetRef.current;
          setLastRun({
            target: finishedTarget,
            thrust: thrustRef.current,
            duration: safeDuration,
            status: "SELESAI",
          });
          setCompletedTargets((prev) => {
            const next = new Set(prev);
            if (finishedTarget === "all_motors") {
              ["motor_1", "motor_2", "motor_3", "motor_4"].forEach((k) => next.add(k));
            } else {
              next.add(finishedTarget);
            }
            return next;
          });
        }
      }, 100);
    },
    [clearTimers, pushSample],
  );

  // Interlock state evaluation
  const interlock: { tone: "locked" | "warn" | "ready"; text: string; canRun: boolean } =
    !client || !backendOnline
      ? {
          tone: "locked",
          text: "SAFETY INTERLOCK: BACKEND/MQTT OFFLINE · EKSEKUSI DIKUNCI",
          canRun: false,
        }
      : testing || busy
        ? {
            tone: "warn",
            text: `PENGUJIAN SEDANG BERJALAN · SISA ${remainingS.toFixed(1)} DETIK`,
            canRun: false,
          }
        : motorMode && armed
          ? {
              tone: "locked",
              text: "DRONE ARMED: DISARM PIXHAWK SEBELUM UJI MOTOR",
              canRun: false,
            }
          : !propsRemoved
            ? {
                tone: "warn",
                text: "CENTANG KONFIRMASI 'PROPS LEPAS' DI PANEL KANAN SEBELUM TES",
                canRun: false,
              }
            : {
                tone: "ready",
                text: "INTERLOCK AMAN · PROPS TERKONFIRMASI LEPAS · SIAP UJI",
                canRun: true,
              };

  const canStop = Boolean(client && backendOnline);

  async function runTest() {
    if (!interlock.canRun) return;
    const safeThrust = clamp(thrust, 0, maxThrust);
    const safeDuration = clamp(duration, 0.1, MAX_DURATION_S);
    const payload = { target, thrust_percent: safeThrust, duration_s: safeDuration };

    setBusy(true);
    setTestPhase("running");
    startRecording(safeDuration);
    try {
      await send<ThrusterTestResponse>("thruster-test", payload);
      toast("Perintah tes thruster terkirim. Aktuator berhenti otomatis sesuai durasi.", "ok");
    } catch (err) {
      clearTimers();
      setTestPhase("idle");
      setRemainingS(0);
      toast(`Tes gagal: ${err instanceof Error ? err.message : String(err)}`, "error");
    } finally {
      setBusy(false);
    }
  }

  async function stopTest() {
    if (!client || !backendOnline) return;
    clearTimers();
    if (testing) {
      setTestPhase("stopped");
      setLastRun({
        target,
        thrust: clamp(thrust, 0, maxThrust),
        duration: clamp(duration, 0.1, MAX_DURATION_S),
        status: "DIHENTIKAN",
      });
    }
    setRemainingS(0);
    try {
      const res = await send<ThrusterStopResponse>("thruster-stop");
      toast(
        res.stopped
          ? "Stop terkirim. Timer dibatalkan dan servo di-reset ke PWM minimum."
          : "PERINGATAN: Stop gagal terkirim ke Pixhawk. Putuskan daya manual!",
        res.stopped ? "ok" : "error",
      );
    } catch (err) {
      toast(
        `PERINGATAN: Stop gagal (${err instanceof Error ? err.message : String(err)}). Putuskan daya manual!`,
        "error",
      );
    }
  }

  function handleCalibrateEsc() {
    toast(
      "Kalibrasi ESC dilakukan melalui Pixhawk / Mission Planner (backend hanya mendukung tes propulsi & stop).",
      "info",
    );
  }

  function handleResetFault() {
    clearTimers();
    setTestPhase("idle");
    setRemainingS(0);
    setSessionSamples([]);
    setLastRun(null);
    setCompletedTargets(new Set());
    toast("Status sesi pengujian & grafik Live Scope direset.", "info");
  }

  function handleExportLog(kind: ThrusterExportKind) {
    if (sessionSamples.length === 0 && !lastRun) {
      toast("Belum ada log sesi pengujian untuk diekspor.", "info");
      return;
    }
    if (kind === "csv") {
      const rows = [["time_s", "pwm", "thrust_percent"]];
      sessionSamples.forEach((s) => {
        rows.push([s.t.toFixed(2), s.pwm === null ? "" : String(Math.round(s.pwm)), String(s.thrust)]);
      });
      const csv = rows.map((r) => r.join(",")).join("\n");
      downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8;" }), `astra-thruster-log-${Date.now()}.csv`);
    } else {
      downloadBlob(
        new Blob([JSON.stringify({ lastRun, samples: sessionSamples }, null, 2)], { type: "application/json" }),
        `astra-thruster-log-${Date.now()}.json`,
      );
    }
    toast(`Log tes thruster diekspor (${kind.toUpperCase()}).`, "ok");
  }

  return (
    <CommandShell
      contextTitle="Tes Thruster & Propulsi"
      contextSub="TES THRUSTER & PROPULSI // DIAGNOSTIC DYNO-DECK · ITENAS BANDUNG"
      mainClassName="command-main--thruster"
    >
      <div className="thr-page">
        {/* Left Column (~27%): Konfigurasi & Parameter Tes */}
        <div className="thr-col thr-col-left">
          <ThrusterConfigPanel
            target={target}
            onSelectTarget={selectTarget}
            thrust={thrust}
            maxThrust={maxThrust}
            onChangeThrust={setThrust}
            duration={duration}
            onChangeDuration={setDuration}
            backendOnline={backendOnline}
            armed={armed}
            propsRemoved={propsRemoved}
            testing={testing}
            busy={busy}
            remainingS={remainingS}
            canRun={interlock.canRun}
            canStop={canStop}
            interlockMessage={interlock.text}
            interlockTone={interlock.tone}
            onRunTest={() => void runTest()}
            onStopTest={() => void stopTest()}
          />
        </div>

        {/* Center Column (~43%): Timeline + Hardware Rig + 4 Radial Gauges */}
        <div className="thr-col thr-col-center">
          <SequentialTimelineBar
            selected={target}
            testing={testing}
            completedTargets={completedTargets}
            onSelect={selectTarget}
          />
          <ThrusterRigViewport
            selected={target}
            testing={testing}
            motors={motors}
            onSelect={selectTarget}
          />
          <MotorRadialStrip
            motors={motors}
            selected={target}
            testing={testing}
            onSelect={selectTarget}
          />
        </div>

        {/* Right Column (~30%): Live Scope + Diagnostics Matrix */}
        <div className="thr-col thr-col-right">
          <LiveScopePanel
            lastRun={lastRun}
            samples={sessionSamples}
            testing={testing}
          />
          <MotorDiagnosticsPanel
            status={status}
            backendOnline={backendOnline}
            motors={motors}
            selectedTarget={target}
            testing={testing}
            propsRemoved={propsRemoved}
            onTogglePropsRemoved={() => setPropsRemoved((v) => !v)}
            canExport={sessionSamples.length > 0 || lastRun !== null}
            onExportLog={handleExportLog}
            onCalibrateEsc={handleCalibrateEsc}
            onResetFault={handleResetFault}
          />
        </div>
      </div>
    </CommandShell>
  );
}
