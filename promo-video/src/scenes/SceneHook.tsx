import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { SPRING_SNAPPY, THEME } from "../theme";

const PILLARS = [
  "01 · 3D THREE.JS",
  "02 · WEB GCS",
  "03 · FLUTTER MOBILE",
  "04 · MAVLINK / IOT",
];

export const SceneHook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const exitOpacity = interpolate(frame, [78, 90], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const exitY = interpolate(frame, [78, 90], [0, -24], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const lines = [
    { text: "DARI SIMULASI 3D", start: 4, accent: false },
    { text: "KENDALI GCS", start: 18, accent: true },
    { text: "HINGGA LAPANGAN.", start: 32, accent: false },
  ];

  // Dynamic background telemetry values ticking smoothly
  const alt = (44.6 + interpolate(frame, [0, 90], [0, 1.4], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })).toFixed(1);
  const volt = (22.9 - interpolate(frame, [0, 90], [0, 0.2], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })).toFixed(1);
  const wind = (4.2 + Math.sin(frame / 14) * 0.4).toFixed(1);

  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        justifyContent: "center",
        opacity: exitOpacity,
        transform: `translateY(${exitY}px)`,
      }}
    >
      {/* Subtle live telemetry ticker in background */}
      <div
        className="tabular"
        style={{
          position: "absolute",
          top: 130,
          display: "flex",
          alignItems: "center",
          gap: 24,
          padding: "8px 20px",
          borderRadius: 999,
          border: `1px solid ${THEME.border}`,
          backgroundColor: "rgba(14, 14, 16, 0.72)",
          fontFamily: THEME.fontMono,
          fontSize: 13,
          letterSpacing: "0.14em",
          color: THEME.textSecondary,
          opacity: interpolate(frame, [6, 20], [0, 0.85], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <span>
          ALT <strong style={{ color: THEME.text }}>{alt}m</strong>
        </span>
        <span style={{ color: THEME.textMuted }}>·</span>
        <span>
          BAT <strong style={{ color: THEME.text }}>6S {volt}V</strong>
        </span>
        <span style={{ color: THEME.textMuted }}>·</span>
        <span>
          WIND <strong style={{ color: THEME.text }}>{wind} km/j</strong>
        </span>
        <span style={{ color: THEME.textMuted }}>·</span>
        <span style={{ color: THEME.red, fontWeight: 700 }}>LIVE TELEMETRY</span>
      </div>

      {/* Main Kinetic Typography Stack */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
          marginTop: 10,
        }}
      >
        {lines.map((line) => {
          const s = spring({
            frame: Math.max(0, frame - line.start),
            fps,
            config: SPRING_SNAPPY,
          });
          const y = interpolate(s, [0, 1], [44, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const op = interpolate(frame, [line.start, line.start + 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });

          return (
            <div
              key={line.text}
              style={{
                overflow: "hidden",
                padding: "2px 12px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 20,
                  fontFamily: THEME.fontDisplay,
                  fontSize: 92,
                  fontWeight: 700,
                  lineHeight: 1.04,
                  letterSpacing: "0.08em",
                  color: line.accent ? THEME.text : "#E4E4E7",
                  transform: `translateY(${y}px)`,
                  opacity: op,
                }}
              >
                {line.accent ? (
                  <span
                    style={{
                      width: 16,
                      height: 16,
                      backgroundColor: THEME.red,
                      display: "inline-block",
                    }}
                  />
                ) : null}
                <span>{line.text}</span>
                {line.accent ? (
                  <span
                    style={{
                      width: 16,
                      height: 16,
                      backgroundColor: THEME.red,
                      display: "inline-block",
                    }}
                  />
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      {/* 4 Ecosystem Pillar Pills (6-frame stagger) */}
      <div
        style={{
          marginTop: 52,
          display: "flex",
          alignItems: "center",
          gap: 18,
        }}
      >
        {PILLARS.map((label, idx) => {
          const start = 44 + idx * 6;
          const s = spring({
            frame: Math.max(0, frame - start),
            fps,
            config: { damping: 18, stiffness: 155 },
          });
          const y = interpolate(s, [0, 1], [24, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const op = interpolate(frame, [start, start + 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const isPrimary = idx === 1;

          return (
            <div
              key={label}
              className="tabular"
              style={{
                padding: "12px 22px",
                borderRadius: 8,
                border: `1px solid ${isPrimary ? THEME.red : THEME.borderStrong}`,
                backgroundColor: isPrimary ? "rgba(230, 25, 25, 0.14)" : THEME.surface,
                fontFamily: THEME.fontMono,
                fontSize: 15,
                fontWeight: 700,
                letterSpacing: "0.12em",
                color: THEME.text,
                transform: `translateY(${y}px)`,
                opacity: op,
              }}
            >
              [ {label} ]
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
