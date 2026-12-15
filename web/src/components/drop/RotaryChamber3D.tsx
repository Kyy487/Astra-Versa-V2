import { useMemo, useState } from 'react';

type ViewMode = 'transparent' | 'closed';

interface Props {
  thrustPercent: number;
  active?: boolean;
  onModeChange?: (mode: ViewMode) => void;
}

export function RotaryChamber3D({ thrustPercent, active = false, onModeChange }: Props) {
  const [mode, setMode] = useState<ViewMode>('transparent');
  const setModeAndNotify = (next: ViewMode) => { setMode(next); onModeChange?.(next); };
  const spinning = active || thrustPercent > 0;

  const duration = useMemo(() => {
    const t = Math.max(0, Math.min(100, thrustPercent));
    const speed = active ? 22 : t;
    if (speed <= 0) return 0;
    return Number((2.8 - (speed / 100) * 2.2).toFixed(2));
  }, [thrustPercent, active]);

  return (
    <div className="rc3d">
      <div className="rc3d-toggle" role="group" aria-label="Mode tampilan casing">
        <button type="button" className={mode === 'transparent' ? 'is-active' : ''} onClick={() => setModeAndNotify('transparent')}>Transparan</button>
        <button type="button" className={mode === 'closed' ? 'is-active' : ''} onClick={() => setModeAndNotify('closed')}>Tertutup</button>
      </div>

      <svg className="rc3d-svg" viewBox="0 0 420 278" role="img" aria-label="Model 3D mekanisme rotary chamber">
        <defs>
          {/* Manifold box gradients */}
          <linearGradient id="rc-flange-top" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#EEF2F6" />
            <stop offset="100%" stopColor="#CFD8E1" />
          </linearGradient>
          <linearGradient id="rc-box-front" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#DCE3EA" />
            <stop offset="100%" stopColor="#B6C2CE" />
          </linearGradient>
          <linearGradient id="rc-box-side" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#A6B3C0" />
            <stop offset="100%" stopColor="#83919F" />
          </linearGradient>
          <linearGradient id="rc-basin-inner" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#7C8996" />
            <stop offset="100%" stopColor="#AEB9C4" />
          </linearGradient>

          {/* Curved U-pipe gradients */}
          <linearGradient id="rc-pipe-left" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#94A3B2" />
            <stop offset="42%" stopColor="#E6ECF1" />
            <stop offset="100%" stopColor="#8C9AA8" />
          </linearGradient>
          <linearGradient id="rc-pipe-right" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#8C9AA8" />
            <stop offset="58%" stopColor="#E6ECF1" />
            <stop offset="100%" stopColor="#94A3B2" />
          </linearGradient>

          {/* Drum, shroud & closed plate gradients */}
          <linearGradient id="rc-drum-depth" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#8896A4" />
          </linearGradient>
          <linearGradient id="rc-chamber-back" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#9AA7B4" />
            <stop offset="100%" stopColor="#C4CED8" />
          </linearGradient>
          <linearGradient id="rc-shroud-face" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#E5ECF2" />
            <stop offset="100%" stopColor="#AEB9C5" />
          </linearGradient>
          <linearGradient id="rc-closed-plate" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#D5DEE6" />
            <stop offset="55%" stopColor="#B8C4D0" />
            <stop offset="100%" stopColor="#94A3B2" />
          </linearGradient>
          <linearGradient id="rc-glass-cover" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="rgba(255,255,255,0.34)" />
            <stop offset="55%" stopColor="rgba(226,232,240,0.12)" />
            <stop offset="100%" stopColor="rgba(148,163,184,0.22)" />
          </linearGradient>

          {/* 3D S-Blade Rotor gradients */}
          <linearGradient id="rc-blade-front" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#D5C5A5" />
            <stop offset="100%" stopColor="#BFA986" />
          </linearGradient>
          <linearGradient id="rc-blade-extrude" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#A6906E" />
            <stop offset="100%" stopColor="#8C7756" />
          </linearGradient>

          <filter id="rc-shadow" x="-12%" y="-12%" width="124%" height="132%">
            <feDropShadow dx="0" dy="6" stdDeviation="4" floodColor="#475569" floodOpacity="0.16" />
          </filter>

          <style>{`
            @keyframes rc3d-rotate {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }
          `}</style>
        </defs>

        {/* Ground contact shadow */}
        <ellipse cx="212" cy="264" rx="108" ry="10" fill="#94A3B8" opacity="0.26" />

        <g filter="url(#rc-shadow)">
          {/* 1. LEFT & RIGHT CURVED U-PIPES (Manifold bottom -> Upper drum shoulders) */}
          <g>
            {/* Left U-pipe */}
            <path
              d="M 118 96 C 114 138, 132 162, 166 172"
              fill="none"
              stroke="#7E8D9B"
              strokeWidth="33"
              strokeLinecap="round"
            />
            <path
              d="M 118 96 C 114 138, 132 162, 166 172"
              fill="none"
              stroke="url(#rc-pipe-left)"
              strokeWidth="30.5"
              strokeLinecap="round"
            />
            <path
              d="M 116 98 C 113 136, 129 158, 161 168"
              fill="none"
              stroke="#F8FAFC"
              strokeWidth="5"
              strokeLinecap="round"
              opacity="0.45"
            />

            {/* Right U-pipe */}
            <path
              d="M 304 98 C 308 140, 290 164, 256 174"
              fill="none"
              stroke="#7E8D9B"
              strokeWidth="33"
              strokeLinecap="round"
            />
            <path
              d="M 304 98 C 308 140, 290 164, 256 174"
              fill="none"
              stroke="url(#rc-pipe-right)"
              strokeWidth="30.5"
              strokeLinecap="round"
            />
            <path
              d="M 301 100 C 304 138, 288 160, 256 170"
              fill="none"
              stroke="#F8FAFC"
              strokeWidth="5"
              strokeLinecap="round"
              opacity="0.45"
            />
          </g>

          {/* 2. TOP FLANGED RECTANGULAR MANIFOLD (Isometric 3/4, no top cylinder) */}
          <g>
            {/* Box body - right 3/4 depth side */}
            <polygon
              points="306,61 332,40 332,84 306,105"
              fill="url(#rc-box-side)"
              stroke="#7E8D9B"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
            {/* Box body - front face */}
            <polygon
              points="82,56 306,61 306,105 82,99"
              fill="url(#rc-box-front)"
              stroke="#7E8D9B"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
            {/* Ambient shadow under top flange lip */}
            <polygon
              points="82,56 306,61 306,67 82,62"
              fill="#64748B"
              opacity="0.22"
            />

            {/* Top outer flange / lip */}
            <polygon
              points="76,28 358,34 334,57 52,51"
              fill="url(#rc-flange-top)"
              stroke="#7E8D9B"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            {/* Flange front vertical thickness */}
            <polygon
              points="52,51 334,57 334,63 52,57"
              fill="#BCC7D2"
              stroke="#7E8D9B"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
            {/* Flange right vertical thickness */}
            <polygon
              points="334,57 358,34 358,40 334,63"
              fill="#9AA7B4"
              stroke="#7E8D9B"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />

            {/* Inner hollow rectangular basin */}
            <polygon
              points="104,33 324,38 308,52 88,47"
              fill="url(#rc-basin-inner)"
              stroke="#7A8794"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            {/* Inner basin back wall depth */}
            <polygon
              points="104,33 324,38 318,49 98,44"
              fill="#6E7B88"
              opacity="0.55"
            />

            {/* Left flange mounting slot */}
            <polygon
              points="68,39 86,39.5 80,45.5 62,45"
              fill="#475569"
              stroke="#334155"
              strokeWidth="0.8"
            />
            {/* Right flange mounting slot */}
            <polygon
              points="330,44.5 348,45 342,51 324,50.5"
              fill="#475569"
              stroke="#334155"
              strokeWidth="0.8"
            />
          </g>

          {/* 3. LOWER ROTARY DRUM CHAMBER (Front-facing 3/4 cylinder) */}
          <g>
            {/* Rear 3/4 cylinder depth wall */}
            <circle
              cx="217"
              cy="192"
              r="60"
              fill="url(#rc-drum-depth)"
              stroke="#7E8D9B"
              strokeWidth="1.2"
            />

            {/* Front drum outer bezel */}
            <circle
              cx="208"
              cy="198"
              r="60"
              fill="#C7D1DB"
              stroke="#7E8D9B"
              strokeWidth="1.3"
            />

            {mode === 'closed' ? (
              <g>
                {/* Solid closed metallic front plate */}
                <circle
                  cx="208"
                  cy="198"
                  r="56.5"
                  fill="url(#rc-closed-plate)"
                  stroke="#8A98A6"
                  strokeWidth="1.1"
                />
                <circle
                  cx="208"
                  cy="198"
                  r="51"
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="0.9"
                  opacity="0.6"
                />
              </g>
            ) : (
              <g>
                {/* Recessed inner drum chamber */}
                <circle
                  cx="208"
                  cy="198"
                  r="56"
                  fill="url(#rc-chamber-back)"
                  stroke="#8593A1"
                  strokeWidth="1"
                />
                {/* Inner wall depth ring */}
                <ellipse
                  cx="211"
                  cy="196"
                  rx="53"
                  ry="54"
                  fill="none"
                  stroke="#7D8B99"
                  strokeWidth="1.2"
                  opacity="0.55"
                />

                {/* 3D S-CURVED 2-BLADE ROTOR (centered at 208, 198) */}
                <g transform="translate(208, 198)">
                  <g
                    style={{
                      transformOrigin: '0px 0px',
                      animation:
                        spinning && duration > 0
                          ? `rc3d-rotate ${duration}s linear infinite`
                          : 'none',
                    }}
                  >
                    {/* Extruded 3D side thickness (shifted +5, -3) */}
                    <g transform="translate(5, -3)">
                      <circle cx="0" cy="0" r="14.5" fill="url(#rc-blade-extrude)" />
                      {/* Top-right S-blade depth */}
                      <path
                        d="M -2 -14 C 14 -18, 34 -34, 38 -44 A 53 53 0 0 1 51 -16 C 36 -22, 20 -10, 13 4 Z"
                        fill="url(#rc-blade-extrude)"
                      />
                      {/* Bottom-left S-blade depth */}
                      <path
                        d="M 2 14 C -14 18, -34 34, -38 44 A 53 53 0 0 1 -51 16 C -36 22, -20 10, -13 -4 Z"
                        fill="url(#rc-blade-extrude)"
                      />
                    </g>

                    {/* Front tan/cream rotor face (#C5B293) */}
                    <g>
                      {/* Top-right S-blade face */}
                      <path
                        d="M -2 -14 C 14 -18, 34 -34, 38 -44 A 53 53 0 0 1 51 -16 C 36 -22, 20 -10, 13 4 Z"
                        fill="url(#rc-blade-front)"
                        stroke="#8E7958"
                        strokeWidth="0.9"
                        strokeLinejoin="round"
                      />
                      {/* Bottom-left S-blade face */}
                      <path
                        d="M 2 14 C -14 18, -34 34, -38 44 A 53 53 0 0 1 -51 16 C -36 22, -20 10, -13 -4 Z"
                        fill="url(#rc-blade-front)"
                        stroke="#8E7958"
                        strokeWidth="0.9"
                        strokeLinejoin="round"
                      />
                      {/* Central rotor hub */}
                      <circle
                        cx="0"
                        cy="0"
                        r="14.5"
                        fill="url(#rc-blade-front)"
                        stroke="#8E7958"
                        strokeWidth="0.9"
                      />
                    </g>
                  </g>
                </g>

                {/* Transparent acrylic front wall + reflection */}
                <circle
                  cx="208"
                  cy="198"
                  r="56"
                  fill="url(#rc-glass-cover)"
                  stroke="rgba(255,255,255,0.65)"
                  strokeWidth="1"
                />
                <path
                  d="M 168 176 Q 194 156 232 164"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  opacity="0.45"
                />
              </g>
            )}

            {/* 4. UPPER ARCH SHROUD / HOOD (Tudung lengkung atas) */}
            <g>
              {/* Shroud 3/4 back depth lip */}
              <path
                d="M 148 202 A 67 67 0 0 1 282 196 L 274 202 A 60 60 0 0 0 148 202 Z"
                fill="#96A4B2"
                stroke="#7E8D9B"
                strokeWidth="1"
              />
              {/* Main front curved arch hood */}
              <path
                d="M 141 204 A 67 67 0 0 1 275 204 L 267 204 A 59 59 0 0 0 149 204 Z"
                fill="url(#rc-shroud-face)"
                stroke="#7E8D9B"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              {/* Top rim highlight on shroud */}
              <path
                d="M 150 176 A 64 64 0 0 1 266 176"
                fill="none"
                stroke="#F8FAFC"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.65"
              />
            </g>

            {/* 5. CENTER BLACK CYLINDRICAL AXLE (#111827, always visible in front) */}
            <g>
              {/* Axle cylinder depth */}
              <ellipse cx="211" cy="196" rx="8.5" ry="9" fill="#334155" />
              <polygon points="205,191 213,188 216,204 207,207" fill="#1E293B" />
              {/* Axle front face */}
              <circle
                cx="207"
                cy="199"
                r="8.2"
                fill="#111827"
                stroke="#475569"
                strokeWidth="1"
              />
              <circle cx="205" cy="197" r="2.6" fill="#374151" opacity="0.7" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}