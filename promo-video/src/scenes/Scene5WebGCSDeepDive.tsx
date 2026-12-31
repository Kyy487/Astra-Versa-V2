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

interface DeepDiveSlide {
  num: string;
  file: string;
  route: string;
  tag: string;
  title: string;
  subtitle: string;
  bullets: string[];
}

const SLIDES: DeepDiveSlide[] = [
  {
    num: "01",
    file: "shots/gcs-overview.png",
    route: "/dashboard",
    tag: "MODUL 01 // OVERVIEW",
    title: "LIVE COMMAND CENTER",
    subtitle: "Telemetri MAVLink · Status GPS & Attitude",
    bullets: [
      "Kontrol mode terbang AUTO · LOITER · LAND",
      "Drone Blueprint Quad-X (M1–M4) + Artificial Horizon",
      "Status Powercell, Live Map & Ringkasan BMKG",
    ],
  },
  {
    num: "02",
    file: "shots/gcs-drop.png",
    route: "/drop",
    tag: "MODUL 02 // PENABURAN BENIH",
    title: "PENABURAN BENIH CH9",
    subtitle: "Kontrol Presisi Hopper · Safety Interlock",
    bullets: [
      "Instrumentasi rig hopper & servo kanal 9 real-time",
      "Press-and-Hold 1.5s + tombol STOP THRUSTER",
      "Peta lintasan drop & analitik distribusi benih",
    ],
  },
  {
    num: "03",
    file: "shots/gcs-battery.png",
    route: "/battery",
    tag: "MODUL 03 // BATERAI & DAYA",
    title: "SPATIAL POWER-MESH",
    subtitle: "Diagnosa 6S LiPo · Multi-Trace Power Scope",
    bullets: [
      "Cincin ganda SOC + bar penuh Konsumsi Siklus",
      "Auto-deteksi jumlah sel & validasi batas aman",
      "Osiloskop 3-trace (Baterai, Tegangan, Arus)",
    ],
  },
  {
    num: "04",
    file: "shots/gcs-weather.png",
    route: "/weather",
    tag: "MODUL 04 // CUACA & METEOROLOGI",
    title: "BMKG ATMOSPHERIC RIG",
    subtitle: "Kompas Angin 360° · Matriks Kelayakan Terbang",
    bullets: [
      "Kompas angin presisi & 5 callout sensor CAD rig",
      "Batas aman bebanan angin 25 km/jam & tren 24J",
      "Kalkulasi otomatis Jendela Aman 20-Slot BMKG",
    ],
  },
];

const SLIDE_FRAMES = 225; // 7.5s per slide -> 900 frames total (30s)

export const Scene5WebGCSDeepDive: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const slideIndex = Math.min(SLIDES.length - 1, Math.floor(frame / SLIDE_FRAMES));
  const localFrame = frame - slideIndex * SLIDE_FRAMES;
  const slide = SLIDES[slideIndex];

  const enter = spring({
    frame: localFrame,
    fps,
    config: SPRING_SMOOTH,
  });

  const fadeIn = interpolate(localFrame, [0, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(localFrame, [SLIDE_FRAMES - 16, SLIDE_FRAMES], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const opacity = fadeIn * fadeOut;

  // Gentle 3D perspective glide & slow readable zoom-pan
  const rotY = interpolate(localFrame, [0, SLIDE_FRAMES], [-8, -1.2], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rotX = interpolate(localFrame, [0, SLIDE_FRAMES], [3.2, 0.5], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const frameX = interpolate(enter, [0, 1], [72, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const imgZoom = interpolate(localFrame, [0, SLIDE_FRAMES], [1.0, 1.055], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const glintX = interpolate(localFrame, [10, 65], [-260, 1400], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const textX = interpolate(enter, [0, 1], [-28, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const barH = interpolate(enter, [0, 1], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        flexDirection: "column",
        padding: "78px 74px 108px",
        gap: 24,
      }}
    >
      {/* Top Bar: Section Title + Progress 01 / 04 .. 04 / 04 */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 4, height: 22, backgroundColor: THEME.red }} />
          <span
            style={{
              fontFamily: THEME.fontMono,
              fontSize: 14,
              fontWeight: 700,
              letterSpacing: "0.18em",
              color: THEME.red,
            }}
          >
            03 // WEB GROUND CONTROL STATION DEEP DIVE
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            {SLIDES.map((s, idx) => {
              const fill =
                idx < slideIndex
                  ? 100
                  : idx === slideIndex
                    ? interpolate(localFrame, [0, SLIDE_FRAMES], [0, 100], {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                      })
                    : 0;
              return (
                <div
                  key={s.num}
                  style={{
                    width: 48,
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
            {slide.num} <span style={{ color: THEME.textMuted }}>/ 04</span>
          </div>
        </div>
      </div>

      {/* Main Split: Left Callout Column + Right 3D GCS Screen */}
      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 48,
          opacity,
        }}
      >
        {/* Left Feature Callout */}
        <div
          style={{
            width: 470,
            flexShrink: 0,
            position: "relative",
            paddingLeft: 26,
            transform: `translateX(${textX}px)`,
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 4,
              width: 4,
              height: `${barH}%`,
              backgroundColor: THEME.red,
            }}
          />

          <div
            style={{
              fontFamily: THEME.fontMono,
              fontSize: 13.5,
              fontWeight: 700,
              letterSpacing: "0.16em",
              color: THEME.red,
              marginBottom: 12,
            }}
          >
            {slide.tag}
          </div>

          <div
            style={{
              fontFamily: THEME.fontDisplay,
              fontSize: 52,
              fontWeight: 700,
              lineHeight: 1.04,
              letterSpacing: "0.05em",
              color: THEME.text,
              textTransform: "uppercase",
            }}
          >
            {slide.title}
          </div>

          <div
            style={{
              marginTop: 14,
              fontFamily: THEME.fontMono,
              fontSize: 15,
              color: THEME.text,
              lineHeight: 1.5,
            }}
          >
            {slide.subtitle}
          </div>

          <div
            style={{
              marginTop: 28,
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            {slide.bullets.map((b, idx) => {
              const bStart = 20 + idx * 14;
              const bOp = interpolate(localFrame, [bStart, bStart + 14], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              });
              const bX = interpolate(localFrame, [bStart, bStart + 14], [-14, 0], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              });
              return (
                <div
                  key={b}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                    fontFamily: THEME.fontMono,
                    fontSize: 14,
                    lineHeight: 1.45,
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
              marginTop: 30,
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
            <span style={{ width: 7, height: 7, borderRadius: "50%", backgroundColor: THEME.ok }} />
            <span>ROUTE: {slide.route}</span>
          </div>
        </div>

        {/* Right 3D Screen Showcase */}
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            perspective: 1500,
          }}
        >
          <div
            style={{
              position: "relative",
              width: 1230,
              height: 692,
              borderRadius: 14,
              border: `1px solid ${THEME.borderStrong}`,
              backgroundColor: THEME.surface,
              overflow: "hidden",
              transform: `translate3d(${frameX}px, 0, 0) rotateY(${rotY}deg) rotateX(${rotX}deg)`,
              boxShadow: "0 38px 95px rgba(0, 0, 0, 0.85)",
            }}
          >
            {/* Red specular highlight sweep */}
            <div
              style={{
                position: "absolute",
                top: 0,
                left: glintX,
                width: 240,
                height: 2,
                background:
                  "linear-gradient(90deg, transparent, #E61919 45%, #F4F4F6 60%, transparent)",
                zIndex: 10,
              }}
            />

            <Img
              src={staticFile(slide.file)}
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
