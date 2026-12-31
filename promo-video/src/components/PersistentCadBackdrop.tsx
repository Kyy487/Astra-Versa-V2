import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { THEME } from "../theme";

function formatTimecode(frame: number, fps: number): string {
  const totalSeconds = Math.floor(frame / fps);
  const secs = totalSeconds % 60;
  const mins = Math.floor(totalSeconds / 60);
  const remFrames = frame % fps;
  const p = (n: number) => String(n).padStart(2, "0");
  return `00:${p(mins)}:${p(secs)}:${p(remFrames)}`;
}

export const PersistentCadBackdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const progress = interpolate(frame, [0, durationInFrames - 1], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const gridDriftX = interpolate(frame, [0, durationInFrames], [0, -48], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const gridDriftY = interpolate(frame, [0, durationInFrames], [0, -32], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const corners: { top?: number; bottom?: number; left?: number; right?: number }[] = [
    { top: 36, left: 42 },
    { top: 36, right: 42 },
    { bottom: 36, left: 42 },
    { bottom: 36, right: 42 },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: THEME.bg, overflow: "hidden" }}>
      {/* Subtle animated CAD coordinate grid */}
      <div
        style={{
          position: "absolute",
          inset: -96,
          transform: `translate3d(${gridDriftX}px, ${gridDriftY}px, 0)`,
          backgroundImage: `
            linear-gradient(to right, ${THEME.grid} 1px, transparent 1px),
            linear-gradient(to bottom, ${THEME.grid} 1px, transparent 1px),
            linear-gradient(to right, rgba(255,255,255,0.025) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255,255,255,0.025) 1px, transparent 1px)
          `,
          backgroundSize: "64px 64px, 64px 64px, 256px 256px, 256px 256px",
        }}
      />

      {/* Matte edge vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 78% 72% at 50% 50%, transparent 45%, rgba(0, 0, 0, 0.72) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* 4 micro drafting corner crosshairs (+) */}
      {corners.map((pos, i) => (
        <svg
          key={i}
          width="18"
          height="18"
          viewBox="0 0 18 18"
          style={{
            position: "absolute",
            ...pos,
            opacity: 0.35,
            pointerEvents: "none",
          }}
        >
          <line x1="9" y1="2" x2="9" y2="16" stroke={THEME.text} strokeWidth="1" />
          <line x1="2" y1="9" x2="16" y2="9" stroke={THEME.text} strokeWidth="1" />
        </svg>
      ))}

      {/* Subtle top-left & top-right avionics metadata */}
      <div
        style={{
          position: "absolute",
          top: 34,
          left: 74,
          display: "flex",
          alignItems: "center",
          gap: 10,
          fontFamily: THEME.fontMono,
          fontSize: 12,
          letterSpacing: "0.14em",
          color: THEME.textMuted,
        }}
      >
        <span
          style={{
            width: 7,
            height: 7,
            borderRadius: "50%",
            backgroundColor: THEME.red,
            display: "inline-block",
          }}
        />
        <span>ASTRA VERSA V2 // LAB I-WILL ITENAS</span>
      </div>

      <div
        className="tabular"
        style={{
          position: "absolute",
          top: 34,
          right: 74,
          fontFamily: THEME.fontMono,
          fontSize: 12,
          letterSpacing: "0.12em",
          color: THEME.textMuted,
        }}
      >
        TC {formatTimecode(frame, fps)} · 1080P · 30FPS
      </div>

      {/* Persistent 2px signal-red telemetry progress bar at bottom frame edge */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 3,
          backgroundColor: "rgba(255, 255, 255, 0.08)",
          zIndex: 50,
        }}
      >
        <div
          style={{
            width: `${progress}%`,
            height: "100%",
            backgroundColor: THEME.red,
            position: "relative",
          }}
        >
          <div
            style={{
              position: "absolute",
              right: 0,
              top: -1,
              width: 10,
              height: 5,
              backgroundColor: THEME.text,
            }}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};
