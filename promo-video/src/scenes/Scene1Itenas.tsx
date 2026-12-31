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

const ITENAS_STATS = [
  { label: "EST. 1972", sub: "50+ TAHUN BERKARYA" },
  { label: "3 FAKULTAS", sub: "TEKNIK · DESAIN · SAINS" },
  { label: "17 PRODI", sub: "TERAKREDITASI UNGGUL" },
  { label: "50 LABORATORIUM", sub: "RISET & PRAKTIKUM" },
];

export const Scene1Itenas: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: SPRING_SMOOTH });
  const sceneExit = interpolate(frame, [430, 450], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Slow cinematic zoom-in + subtle 3D tilt glide on 3D campus
  const imgZoom = interpolate(frame, [0, 450], [1.02, 1.11], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rotY = interpolate(frame, [0, 450], [-5.5, 1.8], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rotX = interpolate(frame, [0, 450], [2.8, -0.4], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const cardScale = interpolate(enter, [0, 1], [0.95, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Title reveal
  const tagOp = interpolate(frame, [10, 26], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const titleSpring = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 20, stiffness: 130 },
  });
  const titleY = interpolate(titleSpring, [0, 1], [28, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const titleOp = interpolate(frame, [18, 34], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        justifyContent: "center",
        padding: "82px 84px 104px",
        opacity: sceneExit,
      }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          perspective: 1600,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            position: "relative",
            width: 1710,
            height: 860,
            borderRadius: 16,
            border: `1px solid ${THEME.borderStrong}`,
            backgroundColor: THEME.surface,
            overflow: "hidden",
            transform: `scale(${cardScale}) rotateY(${rotY}deg) rotateX(${rotX}deg)`,
            boxShadow: "0 44px 100px rgba(0, 0, 0, 0.85)",
          }}
        >
          {/* Full-bleed 3D Campus Visual */}
          <Img
            src={staticFile("shots/3d-campus.png")}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: `scale(${imgZoom})`,
            }}
          />

          {/* Cinematic Dark Scrim for High-Contrast Typography */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(to top, rgba(5, 5, 5, 0.92) 0%, rgba(5, 5, 5, 0.45) 48%, rgba(5, 5, 5, 0.62) 100%)",
            }}
          />

          {/* Technical HUD Viewfinder Corner Brackets */}
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 1710 860"
            style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
          >
            <path d="M 36 74 L 36 36 L 74 36" fill="none" stroke="rgba(244,244,246,0.55)" strokeWidth="2" />
            <path d="M 1636 36 L 1674 36 L 1674 74" fill="none" stroke="rgba(244,244,246,0.55)" strokeWidth="2" />
            <path d="M 36 786 L 36 824 L 74 824" fill="none" stroke="rgba(244,244,246,0.55)" strokeWidth="2" />
            <path d="M 1636 824 L 1674 824 L 1674 786" fill="none" stroke="rgba(244,244,246,0.55)" strokeWidth="2" />
            <line x1="835" y1="430" x2="875" y2="430" stroke="rgba(230,25,25,0.45)" strokeWidth="1.5" />
            <line x1="855" y1="410" x2="855" y2="450" stroke="rgba(230,25,25,0.45)" strokeWidth="1.5" />
          </svg>

          {/* Top HUD Coordinates Bar */}
          <div
            className="tabular"
            style={{
              position: "absolute",
              top: 32,
              left: 60,
              right: 60,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontFamily: THEME.fontMono,
              fontSize: 13,
              letterSpacing: "0.14em",
              color: THEME.textSecondary,
              opacity: tagOp,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: THEME.red }} />
              <span>BABAK 01 // SECTOR JL. PH. H. MUSTOFA</span>
            </div>
            <span>-6.8972° S · 107.6364° E · BANDUNG</span>
          </div>

          {/* Lower Editorial Overlay: Headline + 4 Staggered Sub-Stats */}
          <div
            style={{
              position: "absolute",
              left: 64,
              right: 64,
              bottom: 52,
              display: "flex",
              flexDirection: "column",
              gap: 24,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 12,
                  fontFamily: THEME.fontMono,
                  fontSize: 15,
                  fontWeight: 700,
                  letterSpacing: "0.2em",
                  color: THEME.red,
                  opacity: tagOp,
                }}
              >
                <span style={{ width: 26, height: 2, backgroundColor: THEME.red }} />
                <span>INSTITUT TEKNOLOGI NASIONAL · BANDUNG</span>
              </div>

              <div
                style={{
                  fontFamily: THEME.fontDisplay,
                  fontSize: 66,
                  fontWeight: 700,
                  lineHeight: 1.04,
                  letterSpacing: "0.06em",
                  color: THEME.text,
                  textTransform: "uppercase",
                  transform: `translateY(${titleY}px)`,
                  opacity: titleOp,
                }}
              >
                KAMPUS ORANGE · TERAKREDITASI UNGGUL
              </div>
            </div>

            {/* 4 Staggered Mono Sub-Stats */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                gap: 16,
              }}
            >
              {ITENAS_STATS.map((stat, idx) => {
                const stStart = 55 + idx * 14;
                const stSpring = spring({
                  frame: Math.max(0, frame - stStart),
                  fps,
                  config: { damping: 19, stiffness: 145 },
                });
                const stY = interpolate(stSpring, [0, 1], [22, 0], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                });
                const stOp = interpolate(frame, [stStart, stStart + 14], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                });

                return (
                  <div
                    key={stat.label}
                    className="tabular"
                    style={{
                      padding: "16px 20px",
                      borderRadius: 10,
                      border: `1px solid ${THEME.borderStrong}`,
                      borderLeft: `3px solid ${idx === 0 ? THEME.red : "rgba(244,244,246,0.45)"}`,
                      backgroundColor: "rgba(14, 14, 16, 0.86)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 5,
                      transform: `translateY(${stY}px)`,
                      opacity: stOp,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: THEME.fontDisplay,
                        fontSize: 24,
                        fontWeight: 700,
                        letterSpacing: "0.08em",
                        color: THEME.text,
                      }}
                    >
                      {stat.label}
                    </span>
                    <span
                      style={{
                        fontFamily: THEME.fontMono,
                        fontSize: 11.5,
                        letterSpacing: "0.1em",
                        color: THEME.textSecondary,
                      }}
                    >
                      {stat.sub}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
