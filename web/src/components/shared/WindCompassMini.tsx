export interface WindCompassMiniProps {
  windDeg: number | null;
  size?: number;
}

export function WindCompassMini({ windDeg, size = 46 }: WindCompassMiniProps) {
  const hasDeg = windDeg !== null && Number.isFinite(windDeg);
  return (
    <div
      className="ov-wind-compass"
      style={{ width: size, height: size, flex: `0 0 ${size}px` }}
      aria-label={hasDeg ? `Arah angin ${Math.round(windDeg)} derajat` : "Kompas arah angin"}
    >
      <svg width={size} height={size} viewBox="0 0 46 46" aria-hidden="true">
        <circle cx="23" cy="23" r="16" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
        <text x="23" y="6.5" textAnchor="middle" fontSize="6.5" fill="#A1A1AA" fontFamily="var(--font-mono)">N</text>
        <text x="41.5" y="25.2" textAnchor="middle" fontSize="6.5" fill="#A1A1AA" fontFamily="var(--font-mono)">E</text>
        <text x="23" y="44.2" textAnchor="middle" fontSize="6.5" fill="#A1A1AA" fontFamily="var(--font-mono)">S</text>
        <text x="4.5" y="25.2" textAnchor="middle" fontSize="6.5" fill="#A1A1AA" fontFamily="var(--font-mono)">W</text>
        <g
          style={{
            transform: `rotate(${hasDeg ? windDeg : 0}deg)`,
            transformOrigin: "23px 23px",
            opacity: hasDeg ? 1 : 0.3,
          }}
        >
          <polygon points="23,11 26.5,23 23,20.5 19.5,23" fill="#E61919" />
          <polygon points="23,35 25.5,23 23,25 20.5,23" fill="rgba(244,244,246,0.3)" />
        </g>
      </svg>
    </div>
  );
}
