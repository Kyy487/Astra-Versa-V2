export interface SeedProgressRingProps {
  percent: number | null;
  size?: number;
}

export function SeedProgressRing({ percent, size = 64 }: SeedProgressRingProps) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const clamped =
    percent === null || !Number.isFinite(percent)
      ? null
      : Math.min(100, Math.max(0, percent));
  const dashOffset =
    clamped === null ? circumference : circumference * (1 - clamped / 100);

  return (
    <div
      className="ov-ring-wrap"
      style={{ width: size, height: size, flex: `0 0 ${size}px` }}
      aria-label="Persentase sisa benih"
    >
      <svg width={size} height={size} viewBox="0 0 64 64" className="ov-ring-svg" aria-hidden="true">
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="rgba(255, 255, 255, 0.09)"
          strokeWidth="5.5"
        />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="#E61919"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 32 32)"
          className="ov-ring-arc"
        />
      </svg>
      <span className="ov-ring-pct gcs-mono-num">
        {clamped === null ? "--%" : `${Math.round(clamped)}%`}
      </span>
    </div>
  );
}
