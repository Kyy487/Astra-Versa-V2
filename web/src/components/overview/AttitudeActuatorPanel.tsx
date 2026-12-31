import type { DroneStatus } from "../../types";

export interface AttitudeActuatorPanelProps {
  status: DroneStatus | null;
  backendOnline: boolean;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function normalizeDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function azimuthLabel(deg: number): string {
  const norm = normalizeDeg(deg);
  if (norm === 0) return "0";
  return String(norm);
}

export function AttitudeActuatorPanel({ status, backendOnline }: AttitudeActuatorPanelProps) {
  const roll = status?.roll ?? 0;
  const pitch = status?.pitch ?? 0;
  const hasAttitude = status?.roll != null || status?.pitch != null;
  const headingRaw = status?.nav?.heading_deg ?? status?.yaw ?? null;
  const heading = headingRaw !== null && Number.isFinite(headingRaw) ? normalizeDeg(headingRaw) : 0;

  // Pitch shift: +/- 30 deg -> +/- 28px vertical translation
  const pitchOffset = clamp(pitch, -30, 30) * 0.92;
  const rollAngle = clamp(roll, -60, 60);

  // Build valid 0..359 sliding compass ticks around current heading (-75° .. +75°)
  const startTick = Math.floor((heading - 75) / 5) * 5;
  const endTick = Math.ceil((heading + 75) / 5) * 5;
  const compassTicks: { deg: number; xPct: number; major: boolean; label: string | null }[] = [];
  for (let d = startTick; d <= endTick; d += 5) {
    const delta = d - heading;
    const xPct = 50 + (delta / 150) * 100;
    if (xPct < 0 || xPct > 100) continue;
    const norm = normalizeDeg(d);
    const major = norm % 30 === 0;
    const mid = norm % 15 === 0 && !major;
    compassTicks.push({
      deg: d,
      xPct,
      major: major || mid,
      label: major ? azimuthLabel(norm) : null,
    });
  }

  // Actuator & IMU metrics (strictly no duplication of Powercell Voltage/Current/Temp)
  const motors = [1, 2, 3, 4].map((id) => {
    const found = status?.motors?.find((m) => m.id === id) ?? null;
    return {
      id,
      percent: found && Number.isFinite(found.percent) ? clamp(found.percent, 0, 100) : null,
      pwm: found && Number.isFinite(found.pwm) ? Math.round(found.pwm) : null,
    };
  });

  const throttleAvg = (() => {
    if (typeof status?.nav?.throttle_percent === "number" && Number.isFinite(status.nav.throttle_percent)) {
      return `${Math.round(status.nav.throttle_percent)}%`;
    }
    const vals = motors.map((m) => m.percent).filter((v): v is number => v !== null);
    if (vals.length === 0) return "--";
    return `${Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)}%`;
  })();

  const armStatus = !backendOnline || !status
    ? "OFFLINE"
    : status.armed
      ? "ARMED"
      : "DISARMED";
  const armTone = !backendOnline || !status ? "is-muted" : status.armed ? "is-warn" : "is-ok";

  const servoCh9 = status?.servo?.channels?.find((c) => c.channel === 9);
  const avgMotorPwm = (() => {
    const pwms = motors.map((m) => m.pwm).filter((v): v is number => v !== null && v > 0);
    if (pwms.length === 0) return null;
    return Math.round(pwms.reduce((a, b) => a + b, 0) / pwms.length);
  })();
  const pwmLabel = servoCh9 ? "SERVO CH9" : "PWM AVG";
  const pwmValue = servoCh9
    ? `${servoCh9.pwm} µs`
    : avgMotorPwm !== null
      ? `${avgMotorPwm} µs`
      : "--";

  return (
    <article className="ov-panel ov-attitude-panel" aria-label="Attitude IMU dan kontrol aktuator">
      <div className="ov-panel-head">
        <h2>ATTITUDE IMU &amp; KONTROL AKTUATOR</h2>
        <span className="ov-panel-tag gcs-mono-num">
          {headingRaw === null ? "HDG --" : `HDG ${String(Math.round(heading)).padStart(3, "0")}°`}
        </span>
      </div>

      <div className="ov-attitude-grid">
        {/* Left: Artificial Horizon SVG */}
        <div className="ov-horizon-col">
          <div className="ov-horizon-box" role="img" aria-label={`Artificial horizon: pitch ${pitch.toFixed(1)} derajat, roll ${roll.toFixed(1)} derajat`}>
            <svg viewBox="0 0 128 128" className="ov-horizon-svg">
              <defs>
                <clipPath id="ov-horizon-clip">
                  <circle cx="64" cy="64" r="52" />
                </clipPath>
              </defs>

              {/* Outer instrument bezel */}
              <circle cx="64" cy="64" r="56" fill="#08080A" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" />
              <circle cx="64" cy="64" r="52" fill="#0B0B0D" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />

              {/* Moving Horizon & Pitch Ladder */}
              <g clipPath="url(#ov-horizon-clip)">
                <g
                  className="ov-horizon-dynamic"
                  style={{
                    transform: `rotate(${-rollAngle}deg) translateY(${pitchOffset}px)`,
                    transformOrigin: "64px 64px",
                  }}
                >
                  {/* Ground half */}
                  <rect x="-24" y="64" width="176" height="90" fill="rgba(255,255,255,0.035)" />
                  {/* Main horizon line */}
                  <line x1="-16" y1="64" x2="144" y2="64" stroke="rgba(244,244,246,0.42)" strokeWidth="1.2" />
                  {/* Pitch ladder marks (+20, +10, -10, -20) */}
                  {[-20, -10, 10, 20].map((deg) => {
                    const y = 64 - deg * 0.92;
                    const halfW = Math.abs(deg) === 20 ? 15 : 9;
                    return (
                      <line
                        key={deg}
                        x1={64 - halfW}
                        y1={y}
                        x2={64 + halfW}
                        y2={y}
                        stroke="rgba(244,244,246,0.32)"
                        strokeWidth="1.1"
                        strokeLinecap="round"
                      />
                    );
                  })}
                  {/* Vertical centerline */}
                  <line x1="64" y1="12" x2="64" y2="116" stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="3 3" />
                </g>
              </g>

              {/* Fixed Bank Index Ticks */}
              {[-45, -30, -15, 0, 15, 30, 45].map((deg) => {
                const rad = ((deg - 90) * Math.PI) / 180;
                const r1 = deg === 0 ? 50 : 52;
                const r2 = 56;
                return (
                  <line
                    key={deg}
                    x1={64 + r1 * Math.cos(rad)}
                    y1={64 + r1 * Math.sin(rad)}
                    x2={64 + r2 * Math.cos(rad)}
                    y2={64 + r2 * Math.sin(rad)}
                    stroke={deg === 0 ? "#E61919" : "rgba(255,255,255,0.35)"}
                    strokeWidth={deg === 0 ? 1.8 : 1}
                  />
                );
              })}

              {/* Fixed Aircraft Reference Reticle */}
              <g opacity={hasAttitude ? 1 : 0.65}>
                <line x1="20" y1="64" x2="54" y2="64" stroke="#F4F4F6" strokeWidth="1.6" strokeLinecap="round" />
                <line x1="74" y1="64" x2="108" y2="64" stroke="#F4F4F6" strokeWidth="1.6" strokeLinecap="round" />
                <circle cx="64" cy="64" r="5.5" fill="#0B0B0D" stroke="#F4F4F6" strokeWidth="1.8" />
                <circle cx="64" cy="64" r="1.8" fill="#E61919" />
              </g>
            </svg>
          </div>
          <span className="ov-horizon-caption gcs-mono-num">PITCH / ROLL</span>
        </div>

        {/* Right: Compass Tape + 3 Actuator/IMU Metrics + 2x2 Motor Output */}
        <div className="ov-actuator-col">
          {/* Valid 0-359 Horizontal Heading Tape */}
          <div className="ov-compass-tape" aria-label="Pita arah kompas 0 sampai 359 derajat">
            <div className="ov-compass-pointer" aria-hidden="true">▼</div>
            <div className="ov-compass-track">
              {compassTicks.map((t) => (
                <div
                  key={t.deg}
                  className={`ov-compass-tick${t.major ? " is-major" : ""}`}
                  style={{ left: `${t.xPct}%` }}
                >
                  <i aria-hidden="true" />
                  {t.label !== null ? <span className="gcs-mono-num">{t.label}</span> : null}
                </div>
              ))}
            </div>
          </div>

          {/* 3 Compact Actuator/IMU Metrics (no Powercell duplication) */}
          <div className="ov-actuator-metrics">
            <div className="ov-act-stat">
              <span className="ov-metric-k">THROTTLE AVG</span>
              <strong className="gcs-mono-num">{throttleAvg}</strong>
            </div>
            <div className="ov-act-stat">
              <span className="ov-metric-k">STATUS ARM</span>
              <strong className={`gcs-mono-num ${armTone}`}>{armStatus}</strong>
            </div>
            <div className="ov-act-stat">
              <span className="ov-metric-k">{pwmLabel}</span>
              <strong className="gcs-mono-num">{pwmValue}</strong>
            </div>
          </div>

          {/* 2x2 Motor Output Bars (M1, M2, M3, M4) */}
          <div className="ov-motors-section">
            <div className="ov-motors-head">
              <span className="ov-metric-k">MOTOR OUTPUT</span>
            </div>
            <div className="ov-motors-grid">
              {motors.map((motor) => {
                const pct = motor.percent ?? 0;
                return (
                  <div key={motor.id} className="ov-motor-bar-row">
                    <span className="ov-motor-id gcs-mono-num">M{motor.id}</span>
                    <div className="ov-motor-track" aria-label={`Output Motor ${motor.id}: ${motor.percent === null ? "offline" : `${Math.round(pct)}%`}`}>
                      <div className="ov-motor-fill" style={{ width: `${pct}%` }}>
                        {pct > 0 ? <span className="ov-motor-tip" aria-hidden="true" /> : null}
                      </div>
                    </div>
                    <span className="ov-motor-val gcs-mono-num">
                      {motor.percent === null ? "--" : `${Math.round(pct)}%`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
