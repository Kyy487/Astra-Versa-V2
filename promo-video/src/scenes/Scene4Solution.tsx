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

const ECOSYSTEM_CARDS = [
  {
    code: "01",
    title: "3D MISSION PREVIEW",
    desc: "Simulasi kampus & jalur waypoint interaktif berbasis Three.js.",
  },
  {
    code: "02",
    title: "WEB COMMAND CENTER",
    desc: "Konsol GCS real-time untuk telemetri, drop CH9, baterai & BMKG.",
  },
  {
    code: "03",
    title: "FLUTTER MOBILE",
    desc: "Aplikasi lapangan ringkas untuk operator & monitoring daya.",
  },
  {
    code: "04",
    title: "PIXHAWK & IOT",
    desc: "Autopilot MAVLink, broker MQTT, dan FastAPI backend terpadu.",
  },
];

export const Scene4Solution: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Phase A (0..185): Hero Wireframe Logo + Laser Scanline Reveal (synced with hit.mp3 at frame 0)
  // Cleanly fades out 160..180 and unmounts at 184 -> ZERO overlap with Phase B!
  const phaseAShow = frame < 184;
  const phaseAOut = interpolate(frame, [160, 180], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const logoSpring = spring({ frame, fps, config: SPRING_SMOOTH });
  const logoScale = interpolate(logoSpring, [0, 1], [0.82, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scanY = interpolate(frame, [8, 64], [-14, 294], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scanOp = interpolate(frame, [6, 14, 56, 68], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const heroTitleOp = interpolate(frame, [18, 34], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const heroTitleY = interpolate(frame, [18, 36], [24, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Phase B (192..450): 4 Connected Ecosystem Pillar Cards
  const phaseBShow = frame >= 190;
  const phaseBIn = interpolate(frame, [192, 210], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const sceneExit = interpolate(frame, [430, 450], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: sceneExit }}>
      {/* PHASE A: Dramatic Red Laser Logo Reveal */}
      {phaseAShow ? (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 28,
            paddingBottom: 42,
            opacity: phaseAOut,
          }}
        >
          <div
            style={{
              position: "relative",
              width: 280,
              height: 280,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: `scale(${logoScale})`,
            }}
          >
            <svg width="310" height="310" viewBox="0 0 310 310" style={{ position: "absolute", inset: -15 }}>
              <circle
                cx="155"
                cy="155"
                r="146"
                fill="none"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="1"
                strokeDasharray="6 6"
              />
              <circle
                cx="155"
                cy="155"
                r="128"
                fill="none"
                stroke="rgba(230,25,25,0.36)"
                strokeWidth="1.5"
              />
            </svg>

            <Img
              src={staticFile("brand/logo_astra_versa_wireframe.png")}
              style={{
                width: 245,
                height: 245,
                objectFit: "contain",
                filter: "contrast(1.1) brightness(1.06)",
              }}
            />

            <div
              style={{
                position: "absolute",
                left: -28,
                right: -28,
                top: scanY,
                height: 2.5,
                backgroundColor: THEME.red,
                boxShadow: "0 0 20px 3px rgba(230,25,25,0.8)",
                opacity: scanOp,
              }}
            />
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 12,
              opacity: heroTitleOp,
              transform: `translateY(${heroTitleY}px)`,
            }}
          >
            <div
              style={{
                fontFamily: THEME.fontDisplay,
                fontSize: 88,
                fontWeight: 700,
                lineHeight: 1,
                letterSpacing: "0.18em",
                color: THEME.text,
                paddingLeft: "0.18em",
              }}
            >
              ASTRA VERSA V2
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                fontFamily: THEME.fontMono,
                fontSize: 18,
                fontWeight: 700,
                letterSpacing: "0.22em",
                color: THEME.red,
              }}
            >
              <span style={{ width: 32, height: 2, backgroundColor: THEME.red }} />
              <span>AUTONOMOUS SEEDER UAV ECOSYSTEM</span>
              <span style={{ width: 32, height: 2, backgroundColor: THEME.red }} />
            </div>
          </div>
        </div>
      ) : null}

      {/* PHASE B: 4 Ecosystem Pillar Cards Connected by Signal-Red Lines */}
      {phaseBShow ? (
        <div
          style={{
            width: "100%",
            maxWidth: 1680,
            padding: "0 40px 56px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 48,
            opacity: phaseBIn,
          }}
        >
          {/* Compact Top Identity Lockup */}
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <Img
              src={staticFile("brand/logo_astra_versa.png")}
              style={{ height: 58, width: "auto", objectFit: "contain" }}
            />
            <div style={{ width: 1, height: 42, backgroundColor: THEME.borderStrong }} />
            <div>
              <div
                style={{
                  fontFamily: THEME.fontDisplay,
                  fontSize: 38,
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  color: THEME.text,
                  lineHeight: 1,
                }}
              >
                ASTRA VERSA V2
              </div>
              <div
                style={{
                  fontFamily: THEME.fontMono,
                  fontSize: 13,
                  letterSpacing: "0.18em",
                  color: THEME.red,
                  marginTop: 4,
                  fontWeight: 700,
                }}
              >
                02 // INTEGRATED 4-PILLAR ECOSYSTEM
              </div>
            </div>
          </div>

          {/* 4 Cards with Animated Horizontal Red Connector Line */}
          <div style={{ position: "relative", width: "100%", display: "flex", alignItems: "stretch", gap: 0 }}>
            {ECOSYSTEM_CARDS.map((card, idx) => {
              const cStart = 205 + idx * 24;
              const cSpring = spring({
                frame: Math.max(0, frame - cStart),
                fps,
                config: { damping: 18, stiffness: 145 },
              });
              const cY = interpolate(cSpring, [0, 1], [32, 0], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              });
              const cOp = interpolate(frame, [cStart, cStart + 14], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              });
              const beamFill = interpolate(frame, [cStart + 10, cStart + 26], [0, 100], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              });

              return (
                <React.Fragment key={card.code}>
                  <div
                    style={{
                      flex: 1,
                      padding: "28px 26px",
                      borderRadius: 14,
                      border: `1px solid ${idx === 1 ? THEME.red : THEME.borderStrong}`,
                      backgroundColor: idx === 1 ? "rgba(230,25,25,0.1)" : THEME.surface,
                      display: "flex",
                      flexDirection: "column",
                      gap: 14,
                      transform: `translateY(${cY}px)`,
                      opacity: cOp,
                    }}
                  >
                    <div
                      className="tabular"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8,
                        fontFamily: THEME.fontMono,
                        fontSize: 13,
                        fontWeight: 700,
                        letterSpacing: "0.14em",
                        color: THEME.red,
                      }}
                    >
                      <span style={{ width: 7, height: 7, borderRadius: "50%", backgroundColor: THEME.red }} />
                      <span>{card.code}</span>
                    </div>

                    <div
                      style={{
                        fontFamily: THEME.fontDisplay,
                        fontSize: 24,
                        fontWeight: 700,
                        letterSpacing: "0.06em",
                        color: THEME.text,
                        lineHeight: 1.15,
                      }}
                    >
                      {card.title}
                    </div>

                    <div
                      style={{
                        fontFamily: THEME.fontMono,
                        fontSize: 13.5,
                        lineHeight: 1.55,
                        color: THEME.textSecondary,
                      }}
                    >
                      {card.desc}
                    </div>
                  </div>

                  {idx < ECOSYSTEM_CARDS.length - 1 ? (
                    <div
                      style={{
                        width: 44,
                        display: "flex",
                        alignItems: "center",
                        flexShrink: 0,
                      }}
                    >
                      <div
                        style={{
                          width: "100%",
                          height: 3,
                          backgroundColor: "rgba(255,255,255,0.08)",
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            width: `${beamFill}%`,
                            height: "100%",
                            backgroundColor: THEME.red,
                          }}
                        />
                      </div>
                    </div>
                  ) : null}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
