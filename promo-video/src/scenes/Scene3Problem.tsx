import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { SPRING_SNAPPY, THEME } from "../theme";

const PROBLEMS = [
  {
    code: "ALERT 01",
    title: "PENABURAN MANUAL LAMBAT",
    detail: "Cakupan lahan reboisasi & pertanian luas sangat terbatas dan memakan waktu tinggi.",
    metric: "EFISIENSI RENDAH",
    start: 28,
    icon: (
      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke={THEME.red} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <polyline points="12 7 12 12 15.5 14" stroke={THEME.text} />
      </svg>
    ),
  },
  {
    code: "ALERT 02",
    title: "MEDAN SULIT & BERISIKO",
    detail: "Akses lereng curam, hutan terpencil, dan kontur tak rata membahayakan operator lapangan.",
    metric: "RISIKO KESELAMATAN",
    start: 142,
    icon: (
      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke={THEME.red} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3 2.5 19.5h19L12 3Z" />
        <line x1="12" y1="9.5" x2="12" y2="14" stroke={THEME.text} />
        <circle cx="12" cy="17" r="0.8" fill={THEME.text} />
      </svg>
    ),
  },
  {
    code: "ALERT 03",
    title: "OPERASI TANPA TELEMETRI",
    detail: "Risiko baterai drop mendadak & cuaca ekstrem tak terpantau secara real-time.",
    metric: "TIDAK TERUKUR",
    start: 256,
    icon: (
      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke={THEME.red} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 12h4l2.5-6 4 12 2.5-6h7" stroke={THEME.text} />
        <line x1="3" y1="3" x2="21" y2="21" stroke={THEME.red} />
      </svg>
    ),
  },
];

export const Scene3Problem: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const exitOpacity = interpolate(frame, [430, 450], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const headerSpring = spring({ frame, fps, config: SPRING_SNAPPY });
  const headerY = interpolate(headerSpring, [0, 1], [24, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const headerOp = interpolate(frame, [0, 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        flexDirection: "column",
        justifyContent: "center",
        padding: "86px 124px 116px",
        gap: 44,
        opacity: exitOpacity,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 12,
          transform: `translateY(${headerY}px)`,
          opacity: headerOp,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 12,
            fontFamily: THEME.fontMono,
            fontSize: 16,
            fontWeight: 700,
            letterSpacing: "0.2em",
            color: THEME.red,
          }}
        >
          <span style={{ width: 10, height: 10, backgroundColor: THEME.red }} />
          <span>01 // TANTANGAN DI LAPANGAN</span>
        </div>

        <div
          style={{
            fontFamily: THEME.fontDisplay,
            fontSize: 60,
            fontWeight: 700,
            lineHeight: 1.06,
            letterSpacing: "0.05em",
            color: THEME.text,
            textTransform: "uppercase",
          }}
        >
          KENDALA OPERASI PENABURAN KONVENSIONAL
        </div>
      </div>

      {/* 3 Staggered Problem Rows (~3.8s rhythm per item) */}
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {PROBLEMS.map((item) => {
          const s = spring({
            frame: Math.max(0, frame - item.start),
            fps,
            config: SPRING_SNAPPY,
          });
          const x = interpolate(s, [0, 1], [-48, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const op = interpolate(frame, [item.start, item.start + 16], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });

          // Highlight active card while its narration segment plays
          const isFocused = frame >= item.start && frame < item.start + 114;

          return (
            <div
              key={item.code}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 32,
                padding: "28px 34px",
                borderRadius: 14,
                border: `1px solid ${isFocused ? "rgba(230,25,25,0.55)" : THEME.border}`,
                borderLeft: `5px solid ${THEME.red}`,
                backgroundColor: isFocused ? "rgba(230, 25, 25, 0.08)" : THEME.surface,
                transform: `translateX(${x}px)`,
                opacity: op,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 28, flex: 1 }}>
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 12,
                    border: `1px solid rgba(230,25,25,0.35)`,
                    backgroundColor: "rgba(230,25,25,0.1)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {item.icon}
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <span
                      style={{
                        fontFamily: THEME.fontMono,
                        fontSize: 12,
                        fontWeight: 700,
                        letterSpacing: "0.14em",
                        color: THEME.red,
                      }}
                    >
                      {item.code}
                    </span>
                    <span style={{ color: THEME.textMuted }}>·</span>
                    <span
                      style={{
                        fontFamily: THEME.fontDisplay,
                        fontSize: 34,
                        fontWeight: 700,
                        letterSpacing: "0.06em",
                        color: THEME.text,
                      }}
                    >
                      {item.title}
                    </span>
                  </div>

                  <div
                    style={{
                      fontFamily: THEME.fontMono,
                      fontSize: 16,
                      color: THEME.textSecondary,
                      lineHeight: 1.45,
                    }}
                  >
                    {item.detail}
                  </div>
                </div>
              </div>

              <div
                className="tabular"
                style={{
                  padding: "8px 16px",
                  borderRadius: 6,
                  border: "1px solid rgba(230,25,25,0.45)",
                  backgroundColor: "rgba(230,25,25,0.14)",
                  fontFamily: THEME.fontMono,
                  fontSize: 12,
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  color: "#FCA5A5",
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                }}
              >
                {item.metric}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
