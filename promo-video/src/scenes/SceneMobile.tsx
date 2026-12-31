import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { SPRING_SMOOTH, THEME } from "../theme";

export interface SceneMobileProps {
  /** Set true if public/shots/mobile-drop.png & mobile-battery.png exist to override SVG replicas */
  useImageShots?: boolean;
  duration?: number;
}

export const PhoneBezel: React.FC<{
  title: string;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ title, children, style }) => (
  <div
    style={{
      width: 344,
      height: 700,
      borderRadius: 42,
      padding: 12,
      backgroundColor: "#141417",
      border: "2px solid rgba(255, 255, 255, 0.16)",
      boxShadow: "0 40px 85px rgba(0, 0, 0, 0.85)",
      display: "flex",
      flexDirection: "column",
      ...style,
    }}
  >
    <div
      style={{
        flex: 1,
        borderRadius: 31,
        backgroundColor: "#060607",
        border: `1px solid ${THEME.border}`,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        position: "relative",
      }}
    >
      {/* Dynamic Island / Status Bar */}
      <div
        className="tabular"
        style={{
          height: 36,
          padding: "0 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontFamily: THEME.fontMono,
          fontSize: 10,
          color: THEME.textSecondary,
          borderBottom: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        <span>13:20</span>
        <div
          style={{
            width: 72,
            height: 16,
            borderRadius: 999,
            backgroundColor: "#000000",
            border: "1px solid rgba(255,255,255,0.08)",
          }}
        />
        <span style={{ color: THEME.ok }}>LIVE</span>
      </div>

      {/* Mobile App Top Bar */}
      <div
        style={{
          padding: "10px 14px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "1px solid rgba(255,255,255,0.07)",
          backgroundColor: "#0B0B0D",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              backgroundColor: THEME.red,
            }}
          />
          <span
            style={{
              fontFamily: THEME.fontDisplay,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: "0.1em",
              color: THEME.text,
            }}
          >
            {title}
          </span>
        </div>
        <span
          style={{
            padding: "3px 7px",
            borderRadius: 5,
            backgroundColor: THEME.red,
            fontFamily: THEME.fontMono,
            fontSize: 9,
            fontWeight: 700,
            color: "#FFFFFF",
          }}
        >
          STOP
        </span>
      </div>

      <div style={{ flex: 1, padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>
        {children}
      </div>

      {/* Bottom Dock Bar */}
      <div
        style={{
          height: 44,
          margin: "0 12px 10px",
          borderRadius: 14,
          border: `1px solid ${THEME.border}`,
          backgroundColor: "#0E0E10",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-around",
          fontFamily: THEME.fontMono,
          fontSize: 9,
          color: THEME.textMuted,
        }}
      >
        <span>DASH</span>
        <span>MAP</span>
        <span style={{ color: THEME.text, fontWeight: 700 }}>OPS</span>
        <span>CAM</span>
        <span>MENU</span>
      </div>
    </div>
  </div>
);

/** High-fidelity animated replica of Flutter RotaryChamberCard (mobile/lib/features/drop) */
export const MobileRotaryReplica: React.FC<{ frame: number }> = ({ frame }) => {
  const vaneDeg = interpolate(frame, [10, 95], [0, 360], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const seedFall = (frame * 5.2) % 68;

  return (
    <>
      <div
        style={{
          borderRadius: 14,
          border: `1px solid ${THEME.border}`,
          backgroundColor: "#0E0E10",
          padding: 12,
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: THEME.red }} />
          <span
            style={{
              fontFamily: THEME.fontMono,
              fontSize: 9.5,
              fontWeight: 700,
              letterSpacing: "0.08em",
              color: THEME.text,
            }}
          >
            MEKANISME ROTARY CHAMBER · CUTAWAY
          </span>
        </div>

        {/* Technical SVG Cutaway Diagram */}
        <div
          style={{
            height: 230,
            borderRadius: 12,
            border: "1px solid rgba(255,255,255,0.08)",
            backgroundColor: "#070709",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <svg width="100%" height="100%" viewBox="0 0 280 230">
            {/* Subtle grid */}
            <defs>
              <pattern id="mobGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="280" height="230" fill="url(#mobGrid)" />

            {/* Upper flat-lip gunmetal hopper */}
            <polygon
              points="76,22 204,22 172,76 108,76"
              fill="rgba(255,255,255,0.05)"
              stroke="rgba(244,244,246,0.42)"
              strokeWidth="1.5"
            />
            {/* Seed fill inside hopper */}
            <polygon
              points="89,44 191,44 171,76 109,76"
              fill="rgba(230,25,25,0.18)"
              stroke="rgba(230,25,25,0.55)"
              strokeWidth="1"
            />

            {/* Rotary Drum Housing */}
            <circle
              cx="140"
              cy="120"
              r="46"
              fill="#0E0E10"
              stroke="rgba(244,244,246,0.5)"
              strokeWidth="1.8"
            />
            <circle
              cx="140"
              cy="120"
              r="38"
              fill="none"
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="1"
              strokeDasharray="4 4"
            />

            {/* Rotating 2-blade hourglass rotary vane */}
            <g transform={`rotate(${vaneDeg} 140 120)`}>
              <path
                d="M 134,84 L 146,84 L 143,120 L 146,156 L 134,156 L 137,120 Z"
                fill="rgba(244,244,246,0.22)"
                stroke="#F4F4F6"
                strokeWidth="1.5"
              />
              <line x1="104" y1="120" x2="176" y2="120" stroke="rgba(244,244,246,0.45)" strokeWidth="1.5" />
              <circle cx="140" cy="120" r="8" fill="#050505" stroke={THEME.red} strokeWidth="2.2" />
            </g>

            {/* Outlet Chute */}
            <path
              d="M 122,163 L 122,188 M 158,163 L 158,188"
              stroke="rgba(244,244,246,0.45)"
              strokeWidth="1.6"
            />

            {/* Animated falling seed pellets */}
            {[0, 22, 44].map((offset) => {
              const y = 166 + ((seedFall + offset) % 58);
              const x = 140 + Math.sin((y + offset) * 0.25) * 6;
              return <circle key={offset} cx={x} cy={y} r="3" fill={THEME.red} />;
            })}

            {/* Minimalist CAD Leader Callouts */}
            <polyline points="175,48 212,34 268,34" fill="none" stroke="rgba(244,244,246,0.35)" strokeWidth="1" />
            <text x="216" y="29" fill="#A1A1AA" fontSize="8" fontFamily="JetBrains Mono">HOPPER</text>

            <polyline points="184,120 212,110 268,110" fill="none" stroke="rgba(230,25,25,0.65)" strokeWidth="1" />
            <text x="216" y="105" fill="#F4F4F6" fontSize="8" fontFamily="JetBrains Mono">CH9 VANE</text>

            <polyline points="158,182 204,196 268,196" fill="none" stroke="rgba(244,244,246,0.35)" strokeWidth="1" />
            <text x="208" y="191" fill="#A1A1AA" fontSize="8" fontFamily="JetBrains Mono">OUTLET</text>
          </svg>
        </div>

        {/* Toggle TRANSPARAN | TERTUTUP */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 4,
            padding: 3,
            borderRadius: 9,
            backgroundColor: "#08080A",
            border: "1px solid rgba(255,255,255,0.08)",
            fontFamily: THEME.fontMono,
            fontSize: 9.5,
            fontWeight: 700,
            textAlign: "center",
          }}
        >
          <div
            style={{
              padding: "6px 0",
              borderRadius: 7,
              backgroundColor: THEME.text,
              color: "#050505",
            }}
          >
            TRANSPARAN
          </div>
          <div style={{ padding: "6px 0", color: THEME.textMuted }}>TERTUTUP</div>
        </div>
      </div>

      {/* Seed Capacity Card */}
      <div
        className="tabular"
        style={{
          borderRadius: 14,
          border: `1px solid ${THEME.border}`,
          backgroundColor: "#0E0E10",
          padding: "12px 14px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <div style={{ fontFamily: THEME.fontMono, fontSize: 9, color: THEME.textMuted }}>
            SISA BENIH HOPPER
          </div>
          <div style={{ fontFamily: THEME.fontMono, fontSize: 20, fontWeight: 700, color: THEME.text }}>
            79 <span style={{ fontSize: 12, color: THEME.textSecondary }}>/ 100 butir</span>
          </div>
        </div>
        <div
          style={{
            padding: "5px 9px",
            borderRadius: 6,
            border: "1px solid rgba(34,197,94,0.35)",
            backgroundColor: "rgba(34,197,94,0.12)",
            fontFamily: THEME.fontMono,
            fontSize: 9.5,
            fontWeight: 700,
            color: "#4ADE80",
          }}
        >
          SIAP DROP
        </div>
      </div>

      {/* Red Press-and-Hold Drop CTA */}
      <div
        style={{
          marginTop: "auto",
          height: 44,
          borderRadius: 12,
          backgroundColor: THEME.red,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: THEME.fontMono,
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: "0.1em",
          color: "#FFFFFF",
        }}
      >
        TAHAN 1.5S · DROP BENIH
      </div>
    </>
  );
};

/** High-fidelity animated replica of Flutter BatteryOrbitalGauge (mobile/lib/features/battery) */
export const MobileBatteryReplica: React.FC<{ frame: number }> = ({ frame }) => {
  const sweep = interpolate(frame, [4, 48], [0.15, 0.88], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const pct = Math.round(sweep * 100);
  const rOut = 92;
  const cOut = 2 * Math.PI * rOut;
  const arcLen = cOut * (260 / 360);
  const activeLen = arcLen * sweep;

  const rIn = 72;
  const cIn = 2 * Math.PI * rIn;
  const inArcLen = cIn * (220 / 360);
  const inActive = inArcLen * 0.48;

  const cells = [
    { id: "C1", v: "3.81V" },
    { id: "C2", v: "3.80V" },
    { id: "C3", v: "3.80V" },
    { id: "C4", v: "3.79V" },
    { id: "C5", v: "3.81V" },
    { id: "C6", v: "3.79V" },
  ];

  return (
    <>
      {/* Top corner readouts */}
      <div
        className="tabular"
        style={{
          display: "flex",
          justifyContent: "space-between",
          padding: "4px 4px 0",
        }}
      >
        <div>
          <div style={{ fontFamily: THEME.fontMono, fontSize: 18, fontWeight: 700, color: THEME.text }}>
            22.80V
          </div>
          <div style={{ fontFamily: THEME.fontMono, fontSize: 8.5, color: THEME.textMuted, letterSpacing: "0.08em" }}>
            TOTAL TEGANGAN
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontFamily: THEME.fontMono, fontSize: 18, fontWeight: 700, color: THEME.text }}>
            3.80V/SEL
          </div>
          <div style={{ fontFamily: THEME.fontMono, fontSize: 8.5, color: THEME.textMuted, letterSpacing: "0.08em" }}>
            RATA-RATA 6S
          </div>
        </div>
      </div>

      {/* Dual-Concentric Avionics Orbital Gauge */}
      <div style={{ position: "relative", height: 242, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width="236" height="236" viewBox="0 0 236 236">
          {/* Outer track (260 deg) */}
          <circle
            cx="118"
            cy="118"
            r={rOut}
            fill="none"
            stroke="rgba(255,255,255,0.10)"
            strokeWidth="10"
            strokeDasharray={`${arcLen} ${cOut}`}
            strokeLinecap="round"
            transform="rotate(140 118 118)"
          />
          {/* Outer active red SoC ring */}
          <circle
            cx="118"
            cy="118"
            r={rOut}
            fill="none"
            stroke={THEME.red}
            strokeWidth="10"
            strokeDasharray={`${activeLen} ${cOut}`}
            strokeLinecap="round"
            transform="rotate(140 118 118)"
          />
          {/* Inner load track */}
          <circle
            cx="118"
            cy="118"
            r={rIn}
            fill="none"
            stroke="rgba(255,255,255,0.07)"
            strokeWidth="4.5"
            strokeDasharray={`${inArcLen} ${cIn}`}
            strokeLinecap="round"
            transform="rotate(160 118 118)"
          />
          {/* Inner active load arc */}
          <circle
            cx="118"
            cy="118"
            r={rIn}
            fill="none"
            stroke="#F4F4F6"
            strokeWidth="4.5"
            strokeDasharray={`${inActive} ${cIn}`}
            strokeLinecap="round"
            transform="rotate(160 118 118)"
          />
          {/* RTL 25% threshold marker */}
          <line x1="48" y1="168" x2="62" y2="158" stroke={THEME.warn} strokeWidth="2" strokeDasharray="2 2" />
          <text x="118" y="216" textAnchor="middle" fill="#A1A1AA" fontSize="9.5" fontFamily="JetBrains Mono">
            384W · 16.8A · RTL 25%
          </text>
        </svg>

        <div
          className="tabular"
          style={{
            position: "absolute",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            marginTop: -12,
          }}
        >
          <span style={{ fontFamily: THEME.fontDisplay, fontSize: 44, fontWeight: 700, lineHeight: 1, color: THEME.text }}>
            {pct}%
          </span>
          <span style={{ fontFamily: THEME.fontMono, fontSize: 10, color: THEME.textSecondary, marginTop: 6 }}>
            4576 / 5200 mAh
          </span>
          <span
            style={{
              marginTop: 6,
              padding: "2px 8px",
              borderRadius: 999,
              border: "1px solid rgba(34,197,94,0.35)",
              backgroundColor: "rgba(34,197,94,0.12)",
              fontFamily: THEME.fontMono,
              fontSize: 9,
              fontWeight: 700,
              color: "#4ADE80",
            }}
          >
            EST. 32 MNT
          </span>
        </div>
      </div>

      {/* 6S Cell Balance Equalizer Matrix */}
      <div
        className="tabular"
        style={{
          borderRadius: 14,
          border: `1px solid ${THEME.border}`,
          backgroundColor: "#0E0E10",
          padding: 12,
          display: "flex",
          flexDirection: "column",
          gap: 8,
          marginTop: "auto",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: THEME.fontMono, fontSize: 9.5 }}>
          <span style={{ color: THEME.textSecondary }}>CELL BALANCE 6S</span>
          <span style={{ color: "#4ADE80", fontWeight: 700 }}>Δ 0.02V OK</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          {cells.map((c) => (
            <div
              key={c.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "5px 8px",
                borderRadius: 6,
                backgroundColor: "#08080A",
                border: "1px solid rgba(255,255,255,0.08)",
                fontFamily: THEME.fontMono,
                fontSize: 10,
              }}
            >
              <span style={{ color: THEME.textMuted }}>{c.id}</span>
              <span style={{ color: THEME.text, fontWeight: 700 }}>{c.v}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
};

export const SceneMobile: React.FC<SceneMobileProps> = ({
  useImageShots = false,
  duration = 105,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: SPRING_SMOOTH,
  });

  const exitOpacity = interpolate(frame, [duration - 11, duration], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Opposite-direction parallax drift on the two tilted phones
  const leftPhoneY =
    interpolate(enter, [0, 1], [110, 14], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) +
    interpolate(frame, [0, 105], [14, -26], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const rightPhoneY =
    interpolate(enter, [0, 1], [-90, -14], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) +
    interpolate(frame, [0, 105], [-14, 28], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const rightColX = interpolate(enter, [0, 1], [48, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rightColOp = interpolate(frame, [8, 24], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const barH = interpolate(enter, [0, 1], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "70px 104px",
        gap: 72,
        opacity: exitOpacity,
      }}
    >
      {/* Left Side: Dual Floating Smartphones with Opposite Parallax */}
      <div
        style={{
          flex: 1.1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 44,
          perspective: 1400,
        }}
      >
        <PhoneBezel
          title="PENABURAN BENIH"
          style={{
            transform: `translate3d(0, ${leftPhoneY}px, 0) rotateY(10deg) rotateZ(-2.5deg)`,
          }}
        >
          {useImageShots ? (
            <Img
              src={staticFile("shots/mobile-drop.png")}
              style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 12 }}
            />
          ) : (
            <MobileRotaryReplica frame={frame} />
          )}
        </PhoneBezel>

        <PhoneBezel
          title="BATERAI & DAYA"
          style={{
            transform: `translate3d(0, ${rightPhoneY}px, 0) rotateY(-8deg) rotateZ(2.2deg)`,
          }}
        >
          {useImageShots ? (
            <Img
              src={staticFile("shots/mobile-battery.png")}
              style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 12 }}
            />
          ) : (
            <MobileBatteryReplica frame={frame} />
          )}
        </PhoneBezel>
      </div>

      {/* Right Side: Editorial Callout */}
      <div
        style={{
          width: 590,
          flexShrink: 0,
          position: "relative",
          paddingLeft: 30,
          transform: `translateX(${rightColX}px)`,
          opacity: rightColOp,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 4,
            width: 4,
            height: `${barH}%`,
            backgroundColor: THEME.red,
          }}
        />

        <div
          style={{
            fontFamily: THEME.fontMono,
            fontSize: 15,
            fontWeight: 700,
            letterSpacing: "0.18em",
            color: THEME.red,
            marginBottom: 14,
          }}
        >
          03 // FIELD COMPANION APP
        </div>

        <div
          style={{
            fontFamily: THEME.fontDisplay,
            fontSize: 64,
            fontWeight: 700,
            lineHeight: 1.04,
            letterSpacing: "0.06em",
            color: THEME.text,
            textTransform: "uppercase",
          }}
        >
          FLUTTER
          <br />
          MOBILE GCS
        </div>

        <div
          style={{
            marginTop: 22,
            fontFamily: THEME.fontMono,
            fontSize: 17,
            lineHeight: 1.65,
            color: THEME.textSecondary,
          }}
        >
          Kontrol Penaburan Benih · Monitoring Baterai · Sinkronisasi BMKG
        </div>

        <div
          style={{
            marginTop: 32,
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          {["ROTARY CHAMBER CUTAWAY", "ORBITAL 6S GAUGE", "FASTAPI REST SYNC"].map((chip, idx) => {
            const cOp = interpolate(frame, [24 + idx * 7, 34 + idx * 7], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            return (
              <div
                key={chip}
                style={{
                  padding: "8px 14px",
                  borderRadius: 6,
                  border: `1px solid ${THEME.borderStrong}`,
                  backgroundColor: THEME.surface,
                  fontFamily: THEME.fontMono,
                  fontSize: 12,
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  color: THEME.text,
                  opacity: cOp,
                }}
              >
                {chip}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
