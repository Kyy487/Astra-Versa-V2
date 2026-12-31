import type { TestTarget } from "../../types";

export interface MotorRadialStripProps {
  motors: { id: number; percent: number; pwm: number | null; hasData: boolean }[];
  selected: TestTarget;
  testing: boolean;
  onSelect: (target: TestTarget) => void;
}

const META: { id: number; target: TestTarget; title: string }[] = [
  { id: 1, target: "motor_1", title: "M1 (CCW)" },
  { id: 2, target: "motor_2", title: "M2 (CCW)" },
  { id: 3, target: "motor_3", title: "M3 (CW)" },
  { id: 4, target: "motor_4", title: "M4 (CW)" },
];

export function MotorRadialStrip({
  motors,
  selected,
  testing,
  onSelect,
}: MotorRadialStripProps) {
  const byId = new Map(motors.map((m) => [m.id, m]));
  const r = 24;
  const c = 2 * Math.PI * r;
  const arc = c * 0.75;

  return (
    <section className="thr-radial-strip" aria-label="Mini radial gauge 4 motor">
      {META.map((item) => {
        const row = byId.get(item.id);
        const pct = row && row.hasData ? Math.min(100, Math.max(0, row.percent)) : 0;
        const dash = (pct / 100) * arc;
        const highlighted = selected === "all_motors" || selected === item.target;
        const hot = highlighted && testing;

        return (
          <button
            key={item.id}
            type="button"
            className={`thr-radial-card${highlighted ? " is-selected" : ""}${hot ? " is-testing" : ""}`}
            onClick={() => onSelect(item.target)}
            aria-label={`Gauge ${item.title}`}
          >
            <span className="thr-radial-title gcs-mono-num">{item.title}</span>

            <svg viewBox="0 0 64 56" className="thr-radial-svg" aria-hidden="true">
              <circle
                cx="32"
                cy="32"
                r={r}
                fill="none"
                stroke="rgba(255, 255, 255, 0.09)"
                strokeWidth="5"
                strokeDasharray={`${arc} ${c}`}
                strokeLinecap="round"
                transform="rotate(135 32 32)"
              />
              <circle
                cx="32"
                cy="32"
                r={r}
                fill="none"
                stroke="#E61919"
                strokeWidth="5"
                strokeDasharray={`${dash} ${c}`}
                strokeLinecap="round"
                transform="rotate(135 32 32)"
                className="thr-radial-arc"
              />
              <text x="32" y="36" textAnchor="middle" fontSize="12" fontWeight="700" fill="#F4F4F6" fontFamily="JetBrains Mono, monospace">
                {row?.hasData ? `${Math.round(pct)}%` : "--%"}
              </text>
            </svg>

            <span className="thr-radial-pwm gcs-mono-num">
              {row?.pwm != null ? `${Math.round(row.pwm)} PWM` : "-- PWM"}
            </span>
          </button>
        );
      })}
    </section>
  );
}
