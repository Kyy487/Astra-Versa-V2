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
import { MobileBatteryReplica, MobileRotaryReplica, PhoneBezel } from "./SceneMobile";

export interface Scene6MobileAndArchProps {
  useImageShots?: boolean;
}

const ARCH_STAGES = [
  {
    code: "01",
    title: "PIXHAWK / MAVLINK",
    sub: "UDP 14551 · Autopilot & IMU",
    accent: false,
  },
  {
    code: "02",
    title: "MQTT BROKER",
    sub: "TCP 1883 · WS 9001 · Pub/Sub",
    accent: false,
  },
  {
    code: "03",
    title: "FASTAPI BACKEND",
    sub: "HTTP :8000 · WS /ws · MJPEG",
    accent: true,
  },
  {
    code: "04",
    title: "WEB GCS · 3D · MOBILE",
    sub: "React · Three.js · Flutter",
    accent: false,
  },
];

/**
 * Babak 6 (450 frames | 15s):
 * - Phase A (0..232): Dual Flutter smartphones with opposite parallax + FLUTTER FIELD COMPANION.
 *   Completely fades out by frame 228 and UNMOUNTS before Phase B starts!
 * - Phase B (240..450): End-to-End Architecture Diagram with animated red signal flow beams.
 */
export const Scene6MobileAndArch: React.FC<Scene6MobileAndArchProps> = ({
  useImageShots = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // ---- PHASE A: Flutter Mobile Companion (0..232) ----
  const showPhaseA = frame < 234;
  const enterA = spring({ frame, fps, config: SPRING_SMOOTH });
  const phaseAFadeIn = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const phaseAFadeOut = interpolate(frame, [210, 230], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const phaseAOpacity = phaseAFadeIn * phaseAFadeOut;

  const leftPhoneY =
    interpolate(enterA, [0, 1], [90, 12], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) +
    interpolate(frame, [0, 230], [12, -32], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const rightPhoneY =
    interpolate(enterA, [0, 1], [-80, -12], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) +
    interpolate(frame, [0, 230], [-12, 32], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const colAX = interpolate(enterA, [0, 1], [44, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const barAH = interpolate(enterA, [0, 1], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // ---- PHASE B: End-to-End Architecture Diagram (240..450) ----
  const showPhaseB = frame >= 240;
  const bFrame = Math.max(0, frame - 240);
  const phaseBFadeIn = interpolate(bFrame, [0, 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const phaseBFadeOut = interpolate(frame, [430, 450], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const phaseBOpacity = phaseBFadeIn * phaseBFadeOut;

  return (
    <AbsoluteFill>
      {/* PHASE A: Flutter Mobile Mockups */}
      {showPhaseA ? (
        <AbsoluteFill
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "68px 104px 108px",
            gap: 68,
            opacity: phaseAOpacity,
          }}
        >
          <div
            style={{
              flex: 1.1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 42,
              perspective: 1400,
            }}
          >
            <PhoneBezel
              title="PENABURAN BENIH"
              style={{
                height: 670,
                transform: `translate3d(0, ${leftPhoneY}px, 0) rotateY(10deg) rotateZ(-2.4deg)`,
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
                height: 670,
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

          <div
            style={{
              width: 580,
              flexShrink: 0,
              position: "relative",
              paddingLeft: 30,
              transform: `translateX(${colAX}px)`,
            }}
          >
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 4,
                width: 4,
                height: `${barAH}%`,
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
              04 // FIELD COMPANION APP
            </div>

            <div
              style={{
                fontFamily: THEME.fontDisplay,
                fontSize: 60,
                fontWeight: 700,
                lineHeight: 1.04,
                letterSpacing: "0.06em",
                color: THEME.text,
                textTransform: "uppercase",
              }}
            >
              FLUTTER FIELD
              <br />
              COMPANION
            </div>

            <div
              style={{
                marginTop: 20,
                fontFamily: THEME.fontMono,
                fontSize: 16.5,
                lineHeight: 1.65,
                color: THEME.textSecondary,
              }}
            >
              Kendali ringkas Rotary Chamber cutaway, Orbital Gauge 6S, dan pemantauan misi langsung dari genggaman operator.
            </div>

            <div style={{ marginTop: 28, display: "flex", flexWrap: "wrap", gap: 12 }}>
              {["ROTARY CHAMBER", "ORBITAL 6S GAUGE", "REST SYNC :8000"].map((tag) => (
                <div
                  key={tag}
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
                  }}
                >
                  {tag}
                </div>
              ))}
            </div>
          </div>
        </AbsoluteFill>
      ) : null}

      {/* PHASE B: End-to-End Architecture Flow (Mounts ONLY after Phase A is completely gone) */}
      {showPhaseB ? (
        <AbsoluteFill
          style={{
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "84px 86px 116px",
            gap: 54,
            opacity: phaseBOpacity,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                fontFamily: THEME.fontMono,
                fontSize: 15,
                fontWeight: 700,
                letterSpacing: "0.2em",
                color: THEME.red,
              }}
            >
              <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: THEME.red }} />
              <span>04 // END-TO-END TELEMETRY ARCHITECTURE</span>
            </div>

            <div
              style={{
                fontFamily: THEME.fontDisplay,
                fontSize: 56,
                fontWeight: 700,
                letterSpacing: "0.08em",
                color: THEME.text,
                textTransform: "uppercase",
              }}
            >
              TERHUBUNG REAL-TIME DALAM SATU PIPELINE
            </div>
          </div>

          {/* 4-Node Horizontal Architecture Flow with Red Signal Beams */}
          <div
            style={{
              width: "100%",
              maxWidth: 1680,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {ARCH_STAGES.map((stage, idx) => {
              const sStart = 12 + idx * 20;
              const sSpring = spring({
                frame: Math.max(0, bFrame - sStart),
                fps,
                config: { damping: 18, stiffness: 150 },
              });
              const sScale = interpolate(sSpring, [0, 1], [0.88, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              });
              const sOp = interpolate(bFrame, [sStart, sStart + 12], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              });

              const beamFill = interpolate(bFrame, [sStart + 10, sStart + 28], [0, 100], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              });
              const pulseLeft = ((bFrame * 4 + idx * 35) % 100);

              return (
                <React.Fragment key={stage.code}>
                  <div
                    style={{
                      flex: 1,
                      padding: "30px 24px",
                      borderRadius: 14,
                      border: `1px solid ${stage.accent ? THEME.red : THEME.borderStrong}`,
                      backgroundColor: stage.accent ? "rgba(230, 25, 25, 0.14)" : THEME.surface,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      textAlign: "center",
                      gap: 10,
                      transform: `scale(${sScale})`,
                      opacity: sOp,
                    }}
                  >
                    <span
                      className="tabular"
                      style={{
                        fontFamily: THEME.fontMono,
                        fontSize: 12,
                        fontWeight: 700,
                        letterSpacing: "0.16em",
                        color: THEME.red,
                      }}
                    >
                      NODE {stage.code}
                    </span>
                    <div
                      style={{
                        fontFamily: THEME.fontDisplay,
                        fontSize: 24,
                        fontWeight: 700,
                        letterSpacing: "0.06em",
                        color: THEME.text,
                      }}
                    >
                      {stage.title}
                    </div>
                    <div
                      className="tabular"
                      style={{
                        fontFamily: THEME.fontMono,
                        fontSize: 12.5,
                        color: THEME.textSecondary,
                      }}
                    >
                      {stage.sub}
                    </div>
                  </div>

                  {idx < ARCH_STAGES.length - 1 ? (
                    <div
                      style={{
                        width: 72,
                        height: 4,
                        backgroundColor: "rgba(255,255,255,0.1)",
                        position: "relative",
                        overflow: "hidden",
                        flexShrink: 0,
                      }}
                    >
                      <div
                        style={{
                          width: `${beamFill}%`,
                          height: "100%",
                          backgroundColor: THEME.red,
                        }}
                      />
                      {beamFill >= 95 ? (
                        <div
                          style={{
                            position: "absolute",
                            top: -1,
                            left: `${pulseLeft}%`,
                            width: 18,
                            height: 6,
                            backgroundColor: THEME.text,
                            boxShadow: "0 0 10px rgba(244,244,246,0.9)",
                          }}
                        />
                      ) : null}
                    </div>
                  ) : null}
                </React.Fragment>
              );
            })}
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
