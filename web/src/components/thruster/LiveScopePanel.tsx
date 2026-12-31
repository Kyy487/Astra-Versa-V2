import type { TestTarget } from "../../types";

export interface ScopeSample {
  t: number;
  pwm: number | null;
  thrust: number;
}

export interface LastTestRun {
  target: TestTarget;
  thrust: number;
  duration: number;
  status: "SELESAI" | "DIHENTIKAN";
}

export interface LiveScopePanelProps {
  lastRun: LastTestRun | null;
  samples: ScopeSample[];
  testing: boolean;
}

const TARGET_SHORT: Record<TestTarget, string> = {
  seeder: "CH9",
  motor_1: "M1",
  motor_2: "M2",
  motor_3: "M3",
  motor_4: "M4",
  all_motors: "M1-M4",
};

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function LiveScopePanel({ lastRun, samples, testing }: LiveScopePanelProps) {
  const hasData = samples.length >= 2;
  const w = 420;
  const h = 112;
  const pad = { l: 30, r: 24, t: 10, b: 14 };
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;

  const minT = hasData ? samples[0].t : 0;
  const maxT = hasData ? samples[samples.length - 1].t : 1;
  const spanT = Math.max(0.5, maxT - minT);

  const xFor = (t: number) => pad.l + ((t - minT) / spanT) * iw;
  const yPct = (v: number) => pad.t + (1 - clamp(v, 0, 100) / 100) * ih;

  const buildPath = (vals: (number | null)[]) => {
    let d = "";
    let open = false;
    vals.forEach((v, i) => {
      if (v === null || !Number.isFinite(v)) {
        open = false;
        return;
      }
      const x = xFor(samples[i].t);
      const y = yPct(v);
      d += `${open ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)} `;
      open = true;
    });
    return d.trim();
  };

  const thrustPath = hasData ? buildPath(samples.map((s) => s.thrust)) : "";
  const pwmPath = hasData
    ? buildPath(
        samples.map((s) =>
          s.pwm === null ? null : ((clamp(s.pwm, 1000, 2000) - 1000) / 1000) * 100,
        ),
      )
    : "";

  return (
    <article className="thr-panel thr-scope-panel" aria-label="Hasil uji dan live scope">
      <div className="thr-panel-head">
        <h2>HASIL UJI &amp; LIVE SCOPE</h2>
        {testing ? <span className="thr-pill gcs-mono-num is-warn">LIVE</span> : null}
      </div>

      {/* 4 Compact Result Boxes */}
      <div className="thr-result-4">
        <div className="thr-res-box">
          <span className="ov-metric-k">TARGET:</span>
          <strong className="gcs-mono-num">{lastRun ? TARGET_SHORT[lastRun.target] : "--"}</strong>
        </div>
        <div className="thr-res-box">
          <span className="ov-metric-k">THRUST:</span>
          <strong className="gcs-mono-num">{lastRun ? `${Math.round(lastRun.thrust)}%` : "--"}</strong>
        </div>
        <div className="thr-res-box">
          <span className="ov-metric-k">DURASI:</span>
          <strong className="gcs-mono-num">{lastRun ? `${lastRun.duration.toFixed(1)}s` : "--"}</strong>
        </div>
        <div className="thr-res-box">
          <span className="ov-metric-k">STATUS:</span>
          <strong className={`gcs-mono-num${lastRun?.status === "DIHENTIKAN" ? " is-bad" : ""}`}>
            {lastRun ? lastRun.status : "--"}
          </strong>
        </div>
      </div>

      {/* Scope Subheader + Legend */}
      <div className="thr-scope-head">
        <span className="thr-scope-title">Grafik Live Scope (PWM / Output)</span>
        <div className="thr-scope-legend gcs-mono-num" aria-hidden="true">
          <span><i className="is-pwm" />PWM</span>
          <span><i className="is-thr" />Thrust (%)</span>
          <span><i className="is-st" />Status</span>
        </div>
      </div>

      {/* Real-Time Scope Canvas */}
      <div className="thr-scope-canvas">
        {!hasData ? (
          <div className="thr-scope-empty">
            <svg viewBox={`0 0 ${w} ${h}`} className="thr-scope-grid-bg" aria-hidden="true">
              {[0.25, 0.5, 0.75].map((t) => (
                <line
                  key={t}
                  x1="0"
                  y1={h * t}
                  x2={w}
                  y2={h * t}
                  stroke="rgba(255,255,255,0.05)"
                  strokeDasharray="3 4"
                />
              ))}
            </svg>
            <span className="thr-scope-empty-pill gcs-mono-num">Belum ada data telemetri</span>
          </div>
        ) : (
          <svg viewBox={`0 0 ${w} ${h}`} className="thr-scope-svg" role="img" aria-label="Grafik Live Scope PWM dan thrust">
            {[0, 50, 100].map((p) => {
              const y = yPct(p);
              const pwmLbl = 1000 + p * 10;
              return (
                <g key={p}>
                  <line x1={pad.l} y1={y} x2={w - pad.r} y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                  <text x={pad.l - 4} y={y + 3} textAnchor="end" fontSize="7" fill="#63636A" fontFamily="JetBrains Mono, monospace">
                    {pwmLbl}
                  </text>
                  <text x={w - pad.r + 4} y={y + 3} textAnchor="start" fontSize="7" fill="#63636A" fontFamily="JetBrains Mono, monospace">
                    {p}%
                  </text>
                </g>
              );
            })}
            {pwmPath ? (
              <path d={pwmPath} fill="none" stroke="rgba(244,244,246,0.75)" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
            ) : null}
            {thrustPath ? (
              <path d={thrustPath} fill="none" stroke="#E61919" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            ) : null}
          </svg>
        )}
      </div>
    </article>
  );
}
