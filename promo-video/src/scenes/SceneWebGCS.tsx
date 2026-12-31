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

interface GcsSlide {
  id: string;
  num: string;
  file: string;
  badge: string;
  route: string;
  panFrom: [number, number];
  panTo: [number, number];
}

const SLIDES: GcsSlide[] = [
  {
    id: "overview",
    num: "01",
    file: "shots/gcs-overview.png",
    badge: "COMMAND CENTER // LIVE MAVLINK & TELEMETRY",
    route: "/dashboard",
    panFrom: [0, 0],
    panTo: [-18, -10],
  },
  {
    id: "battery",
    num: "02",
    file: "shots/gcs-battery.png",
    badge: "SPATIAL POWER-MESH // 6S LIPO & MULTI-TRACE SCOPE",
    route: "/battery",
    panFrom: [16, 0],
    panTo: [-14, -8],
  },
  {
    id: "weather",
    num: "03",
    file: "shots/gcs-weather.png",
    badge: "BMKG MATRIX // DUAL-INSTRUMENT CAD SENSOR RIG",
    route: "/weather",
    panFrom: [-14, 6],
    panTo: [14, -8],
  },
];

const SLIDE_LEN = 50;

export const SceneWebGCS: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const slideIndex = Math.min(SLIDES.length - 1, Math.floor(frame / SLIDE_LEN));
  const localFrame = frame - slideIndex * SLIDE_LEN;
  const slide = SLIDES[slideIndex];

  const enter = spring({
    frame: localFrame,
    fps,
    config: SPRING_SMOOTH,
  });

  // Exit fade on last 6 frames of each slide (and clean exit on final slide)
  const slideExit = interpolate(localFrame, [SLIDE_LEN - 7, SLIDE_LEN], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const slideEnterOpacity = interpolate(localFrame, [0, 7], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const opacity = slideEnterOpacity * slideExit;

  // 3D perspective glide & gentle zoom-pan
  const rotY = interpolate(enter, [0, 1], [7.5, -1.5], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rotX = interpolate(enter, [0, 1], [3.5, 0.8], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const slideX = interpolate(enter, [0, 1], [90, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const imgScale = interpolate(localFrame, [0, SLIDE_LEN], [1.015, 1.065], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const panX = interpolate(localFrame, [0, SLIDE_LEN], [slide.panFrom[0], slide.panTo[0]], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const panY = interpolate(localFrame, [0, SLIDE_LEN], [slide.panFrom[1], slide.panTo[1]], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Sweeping red specular highlight streak across top edge
  const glintX = interpolate(localFrame, [4, 34], [-260, 1620], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const badgeY = interpolate(enter, [0, 1], [18, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        justifyContent: "center",
        padding: "82px 86px 56px",
      }}
    >
      {/* Top Section Header + Slide Counter (01 / 03) */}
      <div
        style={{
          position: "absolute",
          top: 78,
          left: 88,
          right: 88,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          zIndex: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 4, height: 26, backgroundColor: THEME.red }} />
          <span
            style={{
              fontFamily: THEME.fontMono,
              fontSize: 15,
              fontWeight: 700,
              letterSpacing: "0.18em",
              color: THEME.red,
            }}
          >
            02 // WEB GROUND CONTROL STATION
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {/* 3 progress segments */}
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            {SLIDES.map((s, idx) => {
              const fill =
                idx < slideIndex
                  ? 100
                  : idx === slideIndex
                    ? interpolate(localFrame, [0, SLIDE_LEN], [0, 100], {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                      })
                    : 0;
              return (
                <div
                  key={s.id}
                  style={{
                    width: 44,
                    height: 3,
                    backgroundColor: "rgba(255,255,255,0.12)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${fill}%`,
                      height: "100%",
                      backgroundColor: idx === slideIndex ? THEME.red : THEME.text,
                    }}
                  />
                </div>
              );
            })}
          </div>

          <div
            className="tabular"
            style={{
              padding: "6px 14px",
              borderRadius: 6,
              border: `1px solid ${THEME.borderStrong}`,
              backgroundColor: THEME.surface,
              fontFamily: THEME.fontMono,
              fontSize: 14,
              fontWeight: 700,
              letterSpacing: "0.12em",
              color: THEME.text,
            }}
          >
            {slide.num} <span style={{ color: THEME.textMuted }}>/ 03</span>
          </div>
        </div>
      </div>

      {/* Main 3D Showcase Frame */}
      <div
        style={{
          marginTop: 34,
          width: 1540,
          perspective: 1600,
          opacity,
        }}
      >
        <div
          style={{
            position: "relative",
            width: "100%",
            height: 820,
            borderRadius: 14,
            border: `1px solid ${THEME.borderStrong}`,
            backgroundColor: THEME.surface,
            overflow: "hidden",
            transform: `translate3d(${slideX}px, 0, 0) rotateY(${rotY}deg) rotateX(${rotX}deg)`,
            boxShadow: "0 40px 100px rgba(0, 0, 0, 0.85)",
          }}
        >
          {/* Red specular sweep streak along top frame border */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: glintX,
              width: 240,
              height: 2,
              background:
                "linear-gradient(90deg, transparent, #E61919 45%, #F4F4F6 60%, transparent)",
              zIndex: 20,
            }}
          />

          {/* Full-bleed crisp 1920x1080 GCS screenshot */}
          <Img
            src={staticFile(slide.file)}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: `scale(${imgScale}) translate3d(${panX}px, ${panY}px, 0)`,
            }}
          />

          {/* Bottom gradient scrim for crisp badge contrast */}
          <div
            style={{
              position: "absolute",
              inset: "auto 0 0 0",
              height: 120,
              background:
                "linear-gradient(to top, rgba(5, 5, 5, 0.86), rgba(5, 5, 5, 0.25) 55%, transparent)",
              pointerEvents: "none",
            }}
          />

          {/* Bottom-left Avionics Feature Badge */}
          <div
            style={{
              position: "absolute",
              left: 28,
              bottom: 24,
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "12px 20px",
              borderRadius: 8,
              border: `1px solid ${THEME.borderStrong}`,
              borderLeft: `4px solid ${THEME.red}`,
              backgroundColor: "rgba(14, 14, 16, 0.92)",
              transform: `translateY(${badgeY}px)`,
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                backgroundColor: THEME.red,
              }}
            />
            <span
              style={{
                fontFamily: THEME.fontMono,
                fontSize: 16,
                fontWeight: 700,
                letterSpacing: "0.14em",
                color: THEME.text,
              }}
            >
              {slide.badge}
            </span>
          </div>

          {/* Bottom-right route pill */}
          <div
            className="tabular"
            style={{
              position: "absolute",
              right: 28,
              bottom: 26,
              padding: "8px 14px",
              borderRadius: 6,
              border: `1px solid ${THEME.border}`,
              backgroundColor: "rgba(5, 5, 5, 0.85)",
              fontFamily: THEME.fontMono,
              fontSize: 13,
              color: THEME.textSecondary,
              letterSpacing: "0.08em",
            }}
          >
            ROUTE: {slide.route}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
