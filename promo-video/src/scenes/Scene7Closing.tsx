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
import { SPRING_SMOOTH, SPRING_SNAPPY, THEME } from "../theme";

const IMPACT_WORDS = [
  { text: "CEPAT.", start: 10 },
  { text: "PRESISI.", start: 46 },
  { text: "AMAN.", start: 82 },
];

/**
 * Babak 7 (450 frames | 15s):
 * - Phase A (0..160): 3 bold impact words ("CEPAT. · PRESISI. · AMAN.") fade out cleanly
 *   by frame 158 and UNMOUNT at frame 160 -> guaranteed ZERO text overlap!
 * - Phase B (175..450): Final centered brand lockup (Astra Versa + Lab I-WILL, title,
 *   Informatika subtitle, and mono tech stack strip).
 */
export const Scene7Closing: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // ---- PHASE A: 3 Impact Words (0..160) ----
  const showPhaseA = frame < 162;
  const phaseAOut = interpolate(frame, [136, 158], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const phaseAScaleOut = interpolate(frame, [136, 158], [1, 0.96], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // ---- PHASE B: Clean Brand Lockup (175..450) ----
  const showPhaseB = frame >= 175;
  const bFrame = Math.max(0, frame - 175);
  const lockupSpring = spring({
    frame: bFrame,
    fps,
    config: SPRING_SMOOTH,
  });
  const lockupIn = interpolate(bFrame, [0, 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const lockupScale = interpolate(lockupSpring, [0, 1], [0.92, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const stackOp = interpolate(bFrame, [28, 48], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const stackY = interpolate(bFrame, [28, 48], [16, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Gentle closing fade to matte black at the very end (frames 425..450)
  const finalFade = interpolate(frame, [425, 450], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      {/* PHASE A: Three Sequential Impact Words */}
      {showPhaseA ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 44,
            paddingBottom: 40,
            opacity: phaseAOut,
            transform: `scale(${phaseAScaleOut})`,
          }}
        >
          {IMPACT_WORDS.map((w, idx) => {
            const s = spring({
              frame: Math.max(0, frame - w.start),
              fps,
              config: SPRING_SNAPPY,
            });
            const y = interpolate(s, [0, 1], [36, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            const op = interpolate(frame, [w.start, w.start + 12], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            return (
              <React.Fragment key={w.text}>
                <div
                  style={{
                    fontFamily: THEME.fontDisplay,
                    fontSize: 108,
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    color: idx === 2 ? THEME.red : THEME.text,
                    transform: `translateY(${y}px)`,
                    opacity: op,
                  }}
                >
                  {w.text}
                </div>
                {idx < IMPACT_WORDS.length - 1 ? (
                  <span
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: "50%",
                      backgroundColor: THEME.red,
                      opacity: op,
                    }}
                  />
                ) : null}
              </React.Fragment>
            );
          })}
        </div>
      ) : null}

      {/* PHASE B: Final Centered Lockup (Guaranteed Zero Overlap) */}
      {showPhaseB ? (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 30,
            paddingBottom: 42,
            opacity: lockupIn * finalFade,
            transform: `scale(${lockupScale})`,
          }}
        >
          {/* Dual Logo Box: Astra Versa + Lab I-WILL */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 42,
              padding: "24px 44px",
              borderRadius: 16,
              border: `1px solid ${THEME.borderStrong}`,
              backgroundColor: "rgba(14, 14, 16, 0.92)",
            }}
          >
            <Img
              src={staticFile("brand/logo_astra_versa.png")}
              style={{ height: 92, width: "auto", objectFit: "contain" }}
            />
            <div style={{ width: 1, height: 70, backgroundColor: THEME.borderStrong }} />
            <Img
              src={staticFile("brand/logo-iwill-dark.png")}
              style={{ height: 82, width: "auto", objectFit: "contain" }}
            />
          </div>

          {/* Main Lockup Title & Institution */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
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
                fontSize: 16,
                fontWeight: 700,
                letterSpacing: "0.2em",
                color: THEME.red,
              }}
            >
              <span style={{ width: 28, height: 2, backgroundColor: THEME.red }} />
              <span>INFORMATIKA · LAB I-WILL · ITENAS BANDUNG</span>
              <span style={{ width: 28, height: 2, backgroundColor: THEME.red }} />
            </div>
          </div>

          {/* Mono Tech Stack Strip */}
          <div
            style={{
              marginTop: 6,
              padding: "13px 28px",
              borderRadius: 8,
              border: `1px solid ${THEME.borderStrong}`,
              backgroundColor: THEME.surface,
              fontFamily: THEME.fontMono,
              fontSize: 15,
              letterSpacing: "0.12em",
              color: THEME.textSecondary,
              opacity: stackOp,
              transform: `translateY(${stackY}px)`,
            }}
          >
            React · Three.js · Flutter · FastAPI · MAVLink · MQTT · BMKG
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
