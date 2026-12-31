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

const PILLARS = [
  {
    code: "PILAR 01",
    title: "IOT & UAV SYSTEM",
    desc: "Integrasi autopilot Pixhawk, telemetri radio MAVLink, sensor lingkungan, dan aktuator mekanik lapangan.",
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke={THEME.red} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="2.5" />
        <path d="M5 5l4.5 4.5M19 5l-4.5 4.5M5 19l4.5-4.5M19 19l-4.5-4.5" />
        <circle cx="5" cy="5" r="2" stroke={THEME.text} />
        <circle cx="19" cy="5" r="2" stroke={THEME.text} />
        <circle cx="5" cy="19" r="2" stroke={THEME.text} />
        <circle cx="19" cy="19" r="2" stroke={THEME.text} />
      </svg>
    ),
  },
  {
    code: "PILAR 02",
    title: "AI & COMPUTER VISION",
    desc: "Pemetaan udara presisi, pemrosesan visual kamera UAV, serta analitik kondisi misi berbasis kecerdasan buatan.",
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke={THEME.text} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" />
        <circle cx="12" cy="12" r="3.5" stroke={THEME.red} />
      </svg>
    ),
  },
  {
    code: "PILAR 03",
    title: "SOFTWARE ENGINEERING",
    desc: "Arsitektur web Ground Control Station, simulasi 3D interaktif, aplikasi pendamping Flutter, dan API real-time.",
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke={THEME.text} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="8 6 2 12 8 18" />
        <polyline points="16 6 22 12 16 18" />
        <line x1="14" y1="4" x2="10" y2="20" stroke={THEME.red} />
      </svg>
    ),
  },
];

export const Scene2LabIWill: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: SPRING_SMOOTH });
  const exitOpacity = interpolate(frame, [430, 450], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const logoScale = interpolate(enter, [0, 1], [0.85, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const logoOp = interpolate(frame, [0, 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const scanX = interpolate(frame, [10, 62], [-40, 260], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scanOp = interpolate(frame, [10, 18, 52, 62], [0, 0.9, 0.9, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const headSpring = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: SPRING_SMOOTH,
  });
  const headX = interpolate(headSpring, [0, 1], [32, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const headOp = interpolate(frame, [14, 30], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "86px 110px 114px",
        gap: 54,
        opacity: exitOpacity,
      }}
    >
      {/* Upper Brand Identity Hero: Blueprint Red Frame + LAB I-WILL Title */}
      <div
        style={{
          width: "100%",
          maxWidth: 1620,
          display: "flex",
          alignItems: "center",
          gap: 56,
          padding: "36px 46px",
          borderRadius: 16,
          border: `1px solid ${THEME.borderStrong}`,
          backgroundColor: "rgba(14, 14, 16, 0.9)",
          position: "relative",
        }}
      >
        {/* Blueprint Red Logo Frame */}
        <div
          style={{
            position: "relative",
            width: 224,
            height: 224,
            flexShrink: 0,
            borderRadius: 14,
            border: `2px solid ${THEME.red}`,
            backgroundColor: "#08080A",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            transform: `scale(${logoScale})`,
            opacity: logoOp,
          }}
        >
          {/* Blueprint diagonal grid inside logo box */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage:
                "linear-gradient(to right, rgba(230,25,25,0.09) 1px, transparent 1px), linear-gradient(to bottom, rgba(230,25,25,0.09) 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
          />

          <Img
            src={staticFile("brand/logo-iwill-dark.png")}
            style={{
              width: 158,
              height: 158,
              objectFit: "contain",
              position: "relative",
              zIndex: 2,
            }}
          />

          {/* Red blueprint scan sweep */}
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: scanX,
              width: 3,
              backgroundColor: THEME.red,
              boxShadow: "0 0 18px 3px rgba(230,25,25,0.8)",
              opacity: scanOp,
              zIndex: 3,
            }}
          />
        </div>

        {/* Title & Full Expansion */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 14,
            transform: `translateX(${headX}px)`,
            opacity: headOp,
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 12,
              fontFamily: THEME.fontMono,
              fontSize: 15,
              fontWeight: 700,
              letterSpacing: "0.2em",
              color: THEME.red,
            }}
          >
            <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: THEME.red }} />
            <span>PRODI INFORMATIKA · ITENAS BANDUNG</span>
          </div>

          <div
            style={{
              fontFamily: THEME.fontDisplay,
              fontSize: 78,
              fontWeight: 700,
              lineHeight: 0.98,
              letterSpacing: "0.1em",
              color: THEME.text,
            }}
          >
            LAB I-WILL
          </div>

          <div
            style={{
              fontFamily: THEME.fontMono,
              fontSize: 19,
              color: THEME.textSecondary,
              letterSpacing: "0.06em",
            }}
          >
            Innovative Working-space Integrated Living Laboratory
          </div>

          <div
            style={{
              marginTop: 4,
              fontFamily: THEME.fontMono,
              fontSize: 13.5,
              color: THEME.textMuted,
              letterSpacing: "0.08em",
            }}
          >
            GEDUNG SISTEM INFORMATIKA · RUANG RISET KOLABORATIF MAHASISWA
          </div>
        </div>
      </div>

      {/* 3 Sequential Research Pillar Cards */}
      <div
        style={{
          width: "100%",
          maxWidth: 1620,
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: 28,
        }}
      >
        {PILLARS.map((p, idx) => {
          const pStart = 85 + idx * 36;
          const pSpring = spring({
            frame: Math.max(0, frame - pStart),
            fps,
            config: { damping: 19, stiffness: 140 },
          });
          const pY = interpolate(pSpring, [0, 1], [34, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const pOp = interpolate(frame, [pStart, pStart + 18], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });

          return (
            <div
              key={p.title}
              style={{
                padding: "28px 30px",
                borderRadius: 14,
                border: `1px solid ${THEME.borderStrong}`,
                borderTop: `3px solid ${idx === 0 ? THEME.red : "rgba(244,244,246,0.35)"}`,
                backgroundColor: THEME.surface,
                display: "flex",
                flexDirection: "column",
                gap: 16,
                transform: `translateY(${pY}px)`,
                opacity: pOp,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span
                  style={{
                    fontFamily: THEME.fontMono,
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: "0.16em",
                    color: idx === 0 ? THEME.red : THEME.textMuted,
                  }}
                >
                  {p.code}
                </span>
                {p.icon}
              </div>

              <div
                style={{
                  fontFamily: THEME.fontDisplay,
                  fontSize: 28,
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  color: THEME.text,
                }}
              >
                {p.title}
              </div>

              <div
                style={{
                  fontFamily: THEME.fontMono,
                  fontSize: 14,
                  lineHeight: 1.6,
                  color: THEME.textSecondary,
                }}
              >
                {p.desc}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
