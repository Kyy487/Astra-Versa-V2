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

const ARCH_NODES = [
  { label: "PIXHAWK / MQTT", sub: "MAVLink · TCP 1883 · WS 9001" },
  { label: "FASTAPI BACKEND", sub: "Python · REST :8000 · Telemetry" },
  { label: "WEB · 3D · MOBILE", sub: "React · Three.js · Flutter" },
];

/**
 * Fixed Zero-Overlap Outro for the 15s README Highlight Banner (`85 frames`):
 * - Phase 1 (0..34): Architecture pipeline fades out cleanly by frame 32 and UNMOUNTS at 34.
 * - Phase 2 (38..85): Brand lockup mounts ONLY after Phase 1 is gone -> ZERO text overlap!
 */
export const SceneOutro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const showPhase1 = frame < 34;
  const archOut = interpolate(frame, [24, 33], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const archY = interpolate(frame, [24, 33], [0, -24], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const beam1 = interpolate(frame, [5, 14], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const beam2 = interpolate(frame, [11, 20], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const showPhase2 = frame >= 38;
  const p2Frame = Math.max(0, frame - 38);
  const lockupSpring = spring({
    frame: p2Frame,
    fps,
    config: SPRING_SMOOTH,
  });
  const lockupOpacity = interpolate(p2Frame, [0, 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const lockupScale = interpolate(lockupSpring, [0, 1], [0.92, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const stackOpacity = interpolate(p2Frame, [12, 24], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      {showPhase1 ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            opacity: archOut,
            transform: `translateY(${archY}px)`,
          }}
        >
          {ARCH_NODES.map((node, idx) => {
            const nStart = idx * 6;
            const nOp = interpolate(frame, [nStart, nStart + 7], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            const beamVal = idx === 0 ? beam1 : beam2;
            return (
              <React.Fragment key={node.label}>
                <div
                  style={{
                    width: 340,
                    padding: "24px 26px",
                    borderRadius: 12,
                    border: `1px solid ${idx === 1 ? THEME.red : THEME.borderStrong}`,
                    backgroundColor: idx === 1 ? "rgba(230, 25, 25, 0.12)" : THEME.surface,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 8,
                    opacity: nOp,
                  }}
                >
                  <div
                    style={{
                      fontFamily: THEME.fontDisplay,
                      fontSize: 24,
                      fontWeight: 700,
                      letterSpacing: "0.1em",
                      color: THEME.text,
                    }}
                  >
                    {node.label}
                  </div>
                  <div
                    style={{
                      fontFamily: THEME.fontMono,
                      fontSize: 12,
                      color: THEME.textSecondary,
                    }}
                  >
                    {node.sub}
                  </div>
                </div>
                {idx < ARCH_NODES.length - 1 ? (
                  <div
                    style={{
                      width: 100,
                      height: 3,
                      backgroundColor: "rgba(255,255,255,0.1)",
                      overflow: "hidden",
                    }}
                  >
                    <div style={{ width: `${beamVal}%`, height: "100%", backgroundColor: THEME.red }} />
                  </div>
                ) : null}
              </React.Fragment>
            );
          })}
        </div>
      ) : null}

      {showPhase2 ? (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 26,
            opacity: lockupOpacity,
            transform: `scale(${lockupScale})`,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 38,
              padding: "20px 36px",
              borderRadius: 16,
              border: `1px solid ${THEME.border}`,
              backgroundColor: "rgba(14, 14, 16, 0.88)",
            }}
          >
            <Img
              src={staticFile("brand/logo_astra_versa.png")}
              style={{ height: 84, width: "auto", objectFit: "contain" }}
            />
            <div style={{ width: 1, height: 64, backgroundColor: THEME.borderStrong }} />
            <Img
              src={staticFile("brand/logo-iwill-dark.png")}
              style={{ height: 74, width: "auto", objectFit: "contain" }}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <div
              style={{
                fontFamily: THEME.fontDisplay,
                fontSize: 80,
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
                fontFamily: THEME.fontMono,
                fontSize: 15,
                letterSpacing: "0.2em",
                color: THEME.red,
                fontWeight: 700,
              }}
            >
              INFORMATIKA · LAB I-WILL · ITENAS BANDUNG
            </div>
          </div>

          <div
            style={{
              marginTop: 4,
              padding: "12px 26px",
              borderRadius: 8,
              border: `1px solid ${THEME.borderStrong}`,
              backgroundColor: THEME.surface,
              fontFamily: THEME.fontMono,
              fontSize: 15,
              letterSpacing: "0.12em",
              color: THEME.textSecondary,
              opacity: stackOpacity,
            }}
          >
            React · Three.js · Flutter · FastAPI · MAVLink · MQTT · BMKG
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
