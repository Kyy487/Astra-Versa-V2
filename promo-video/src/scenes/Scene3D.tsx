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

const BULLETS = [
  "Three.js · React Three Fiber",
  "GeoJSON Kompleks ITENAS Bandung",
  "Inspeksi Drone Hologram & Waypoint",
  "Interior Markas Riset Lab I-Will",
];

export interface Scene3DProps {
  duration?: number;
}

export const Scene3D: React.FC<Scene3DProps> = ({ duration = 105 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enterSpring = spring({
    frame,
    fps,
    config: SPRING_SMOOTH,
  });

  // Exit fade out on final 11 frames
  const exitOpacity = interpolate(frame, [duration - 11, duration], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Browser mockup 3D perspective glide: starts tilted (-12deg Y, 6deg X) and glides straighter
  const rotY = interpolate(frame, [0, 95], [-12, -2.5], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rotX = interpolate(frame, [0, 95], [6, 1.2], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const frameX = interpolate(enterSpring, [0, 1], [140, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const frameY = interpolate(enterSpring, [0, 1], [80, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const imgZoom = interpolate(frame, [0, 105], [1.0, 1.055], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Left callout animation
  const barHeight = interpolate(enterSpring, [0, 1], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const textOpacity = interpolate(frame, [6, 22], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const textX = interpolate(enterSpring, [0, 1], [-36, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "88px 86px 76px",
        gap: 54,
        opacity: exitOpacity,
      }}
    >
      {/* Left Callout Column */}
      <div
        style={{
          width: 510,
          flexShrink: 0,
          position: "relative",
          paddingLeft: 28,
          transform: `translateX(${textX}px)`,
          opacity: textOpacity,
        }}
      >
        {/* Red Vertical Accent Bar */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 4,
            width: 4,
            height: `${barHeight}%`,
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
          01 // 3D INTERACTIVE SHOWCASE
        </div>

        <div
          style={{
            fontFamily: THEME.fontDisplay,
            fontSize: 54,
            fontWeight: 700,
            lineHeight: 1.06,
            letterSpacing: "0.05em",
            color: THEME.text,
            textTransform: "uppercase",
          }}
        >
          3D CAMPUS &amp;
          <br />
          MISSION PREVIEW
        </div>

        <div
          style={{
            marginTop: 28,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          {BULLETS.map((b, idx) => {
            const bStart = 18 + idx * 7;
            const bOp = interpolate(frame, [bStart, bStart + 12], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            const bX = interpolate(frame, [bStart, bStart + 12], [-14, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            return (
              <div
                key={b}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  fontFamily: THEME.fontMono,
                  fontSize: 15,
                  color: THEME.textSecondary,
                  opacity: bOp,
                  transform: `translateX(${bX}px)`,
                }}
              >
                <span style={{ color: THEME.red, fontWeight: 700 }}>/</span>
                <span>{b}</span>
              </div>
            );
          })}
        </div>

        <div
          className="tabular"
          style={{
            marginTop: 34,
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            padding: "8px 14px",
            borderRadius: 6,
            border: `1px solid ${THEME.border}`,
            backgroundColor: THEME.surface,
            fontFamily: THEME.fontMono,
            fontSize: 12,
            letterSpacing: "0.1em",
            color: THEME.textSecondary,
          }}
        >
          <span style={{ color: THEME.text, fontWeight: 700 }}>5-ACT</span>
          <span>SCROLLYTELLING · 60FPS WEBGL</span>
        </div>
      </div>

      {/* Right Matte Dark Browser Frame with 3D Perspective Tilt */}
      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          perspective: 1400,
        }}
      >
        <div
          style={{
            width: 1160,
            borderRadius: 14,
            border: `1px solid ${THEME.borderStrong}`,
            backgroundColor: THEME.surface,
            overflow: "hidden",
            transform: `translate3d(${frameX}px, ${frameY}px, 0) rotateY(${rotY}deg) rotateX(${rotX}deg)`,
            boxShadow: "0 36px 90px rgba(0, 0, 0, 0.78)",
          }}
        >
          {/* Minimalist Dark Browser Chrome */}
          <div
            style={{
              height: 40,
              padding: "0 16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: `1px solid ${THEME.border}`,
              backgroundColor: "#0B0B0D",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ width: 9, height: 9, borderRadius: "50%", backgroundColor: THEME.red }} />
              <span style={{ width: 9, height: 9, borderRadius: "50%", backgroundColor: "rgba(255,255,255,0.22)" }} />
              <span style={{ width: 9, height: 9, borderRadius: "50%", backgroundColor: "rgba(255,255,255,0.14)" }} />
            </div>
            <div
              className="tabular"
              style={{
                fontFamily: THEME.fontMono,
                fontSize: 12,
                letterSpacing: "0.08em",
                color: THEME.textMuted,
              }}
            >
              astra-versa.itenas.local / 3d-campus
            </div>
            <div
              style={{
                fontFamily: THEME.fontMono,
                fontSize: 11,
                color: THEME.textSecondary,
                letterSpacing: "0.1em",
              }}
            >
              WEBGL ACTIVE
            </div>
          </div>

          {/* 16:9 Live 3D Screenshot */}
          <div style={{ width: "100%", height: 652, overflow: "hidden", position: "relative" }}>
            <Img
              src={staticFile("shots/3d-campus.png")}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                transform: `scale(${imgZoom})`,
              }}
            />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
