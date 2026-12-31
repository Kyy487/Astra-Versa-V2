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

export interface SceneIntroProps {
  duration?: number;
}

export const SceneIntro: React.FC<SceneIntroProps> = ({ duration = 75 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoSpring = spring({
    frame,
    fps,
    config: SPRING_SMOOTH,
  });

  const logoScale = interpolate(logoSpring, [0, 1], [0.84, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const logoOpacity = interpolate(frame, [0, 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Vertical red laser scanline sweep across the wireframe logo (frames 12..44)
  const scanProgress = interpolate(frame, [10, 44], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scanOpacity = interpolate(frame, [8, 14, 40, 48], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scanY = interpolate(scanProgress, [0, 1], [-14, 274], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Title reveal
  const titleSpring = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 20, stiffness: 135 },
  });
  const titleY = interpolate(titleSpring, [0, 1], [28, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const titleOpacity = interpolate(frame, [18, 32], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const titleTracking = interpolate(titleSpring, [0, 1], [0.34, 0.18], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Subtitle reveal
  const subOpacity = interpolate(frame, [30, 44], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const subY = interpolate(frame, [30, 44], [14, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Fast crisp horizontal wipe out on final 11 frames
  const wipeProgress = interpolate(frame, [duration - 11, duration], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        justifyContent: "center",
        clipPath: `inset(0 ${wipeProgress}% 0 0)`,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 28,
        }}
      >
        {/* Wireframe Logo Container + Red Laser Scanline */}
        <div
          style={{
            position: "relative",
            width: 260,
            height: 260,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transform: `scale(${logoScale})`,
            opacity: logoOpacity,
          }}
        >
          {/* Subtle technical target ring */}
          <svg
            width="284"
            height="284"
            viewBox="0 0 284 284"
            style={{ position: "absolute", inset: -12 }}
          >
            <circle
              cx="142"
              cy="142"
              r="134"
              fill="none"
              stroke="rgba(255,255,255,0.09)"
              strokeWidth="1"
              strokeDasharray="6 6"
            />
            <circle
              cx="142"
              cy="142"
              r="118"
              fill="none"
              stroke="rgba(230,25,25,0.28)"
              strokeWidth="1"
            />
          </svg>

          <Img
            src={staticFile("brand/logo_astra_versa_wireframe.png")}
            style={{
              width: 230,
              height: 230,
              objectFit: "contain",
              filter: "contrast(1.1) brightness(1.06)",
            }}
          />

          {/* Red laser scanline sweep */}
          <div
            style={{
              position: "absolute",
              left: -24,
              right: -24,
              top: scanY,
              height: 2,
              backgroundColor: THEME.red,
              opacity: scanOpacity,
              boxShadow: "0 0 18px 2px rgba(230, 25, 25, 0.75)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: -12,
              right: -12,
              top: Math.max(0, scanY - 34),
              height: 34,
              background:
                "linear-gradient(to bottom, rgba(230,25,25,0), rgba(230,25,25,0.2))",
              opacity: scanOpacity,
              pointerEvents: "none",
            }}
          />
        </div>

        {/* Title & Subtitle */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 14,
          }}
        >
          <div
            style={{
              fontFamily: THEME.fontDisplay,
              fontSize: 82,
              fontWeight: 700,
              lineHeight: 1,
              letterSpacing: `${titleTracking}em`,
              color: THEME.text,
              textTransform: "uppercase",
              transform: `translateY(${titleY}px)`,
              opacity: titleOpacity,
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
              transform: `translateY(${subY}px)`,
              opacity: subOpacity,
            }}
          >
            <div style={{ width: 28, height: 2, backgroundColor: THEME.red }} />
            <div
              style={{
                fontFamily: THEME.fontMono,
                fontSize: 17,
                fontWeight: 400,
                letterSpacing: "0.22em",
                color: THEME.textSecondary,
                textTransform: "uppercase",
              }}
            >
              AUTONOMOUS SEEDER UAV ECOSYSTEM · ITENAS BANDUNG
            </div>
            <div style={{ width: 28, height: 2, backgroundColor: THEME.red }} />
          </div>
        </div>
      </div>

      {/* Crisp leading red edge line during horizontal wipe exit */}
      {wipeProgress > 0 && wipeProgress < 100 ? (
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            right: `${wipeProgress}%`,
            width: 3,
            backgroundColor: THEME.red,
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};
