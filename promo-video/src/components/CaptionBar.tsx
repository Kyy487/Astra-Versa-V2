import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { THEME } from "../theme";

interface CaptionCue {
  from: number;
  to: number;
  chapter: string;
  text: string;
}

const CAPTION_CUES: CaptionCue[] = [
  // Babak 1 (0 - 450 | 00:00 - 00:15)
  {
    from: 18,
    to: 235,
    chapter: "01 · ITENAS BANDUNG",
    text: "Dari jantung Kota Bandung, Institut Teknologi Nasional, Kampus Orange Terakreditasi Unggul,",
  },
  {
    from: 238,
    to: 432,
    chapter: "01 · ITENAS BANDUNG",
    text: "terus melahirkan inovasi teknologi, sains, dan desain untuk menjawab tantangan nyata.",
  },
  // Babak 2 (450 - 900 | 00:15 - 00:30)
  {
    from: 468,
    to: 685,
    chapter: "02 · LAB I-WILL",
    text: "Di balik Program Studi Informatika, hadir Lab I-WILL: Innovative Working-space Integrated Living Laboratory,",
  },
  {
    from: 688,
    to: 882,
    chapter: "02 · LAB I-WILL",
    text: "ruang riset kolaboratif tempat mahasiswa mengubah ide menjadi sistem teknologi siap pakai.",
  },
  // Babak 3 (900 - 1350 | 00:30 - 00:45)
  {
    from: 918,
    to: 1125,
    chapter: "03 · TANTANGAN LAPANGAN",
    text: "Di lapangan, penaburan benih untuk reboisasi dan pertanian lahan luas masih mengandalkan tenaga manual.",
  },
  {
    from: 1128,
    to: 1332,
    chapter: "03 · TANTANGAN LAPANGAN",
    text: "Prosesnya lambat, berisiko di medan curam, dan sering terkendala cuaca serta daya operasional tak terukur.",
  },
  // Babak 4 (1350 - 1800 | 00:45 - 01:00)
  {
    from: 1372,
    to: 1580,
    chapter: "04 · SOLUSI ASTRA VERSA V2",
    text: "Memperkenalkan Astra Versa V2: ekosistem Autonomous Seeder UAV terintegrasi",
  },
  {
    from: 1584,
    to: 1782,
    chapter: "04 · SOLUSI ASTRA VERSA V2",
    text: "yang menyatukan simulasi 3D, Ground Control Station berbasis web, aplikasi mobile, dan telemetri IoT.",
  },
  // Babak 5 (1800 - 2700 | 01:00 - 01:30)
  {
    from: 1818,
    to: 2015,
    chapter: "05 · WEB GCS · OVERVIEW",
    text: "Melalui Web Ground Control Station, operator memantau telemetri MAVLink secara langsung.",
  },
  {
    from: 2032,
    to: 2240,
    chapter: "05 · WEB GCS · DROP & THRUSTER",
    text: "Mulai dari kontrol mekanisme penaburan benih kanal sembilan hingga pengujian thruster ber-safety interlock,",
  },
  {
    from: 2258,
    to: 2465,
    chapter: "05 · WEB GCS · POWERCELL",
    text: "diagnosa baterai enam sel melalui Spatial Power-Mesh dan Multi-Trace Power Scope,",
  },
  {
    from: 2482,
    to: 2685,
    chapter: "05 · WEB GCS · CUACA BMKG",
    text: "hingga analisis kelayakan terbang real-time dari data cuaca BMKG dan kompas angin 360 derajat.",
  },
  // Babak 6 (2700 - 3150 | 01:30 - 01:45)
  {
    from: 2718,
    to: 2925,
    chapter: "06 · FLUTTER MOBILE",
    text: "Di sisi lapangan, aplikasi pendamping berbasis Flutter memberi kendali ringkas untuk Rotary Chamber dan pemantauan daya,",
  },
  {
    from: 2945,
    to: 3135,
    chapter: "06 · ARSITEKTUR TERPADU",
    text: "semuanya terhubung mulus melalui arsitektur Pixhawk, MQTT Broker, dan FastAPI Backend.",
  },
  // Babak 7 (3150 - 3600 | 01:45 - 02:00)
  {
    from: 3168,
    to: 3305,
    chapter: "07 · PENUTUP",
    text: "Lebih cepat, lebih presisi, dan lebih aman.",
  },
  {
    from: 3330,
    to: 3560,
    chapter: "07 · PENUTUP",
    text: "Astra Versa V2 · Karya inovasi mahasiswa Informatika, Lab I-WILL, Institut Teknologi Nasional Bandung.",
  },
];

export interface CaptionBarProps {
  visible: boolean;
}

export const CaptionBar: React.FC<CaptionBarProps> = ({ visible }) => {
  const frame = useCurrentFrame();
  if (!visible) return null;

  const cue = CAPTION_CUES.find((c) => frame >= c.from && frame <= c.to);
  if (!cue) return null;

  const fadeIn = interpolate(frame, [cue.from, cue.from + 9], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(frame, [cue.to - 9, cue.to], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const opacity = fadeIn * fadeOut;
  const y = interpolate(fadeIn, [0, 1], [8, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 24,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        zIndex: 45,
        opacity,
        transform: `translateY(${y}px)`,
      }}
    >
      <div
        style={{
          maxWidth: 1260,
          padding: "11px 24px",
          borderRadius: 8,
          border: `1px solid ${THEME.border}`,
          borderLeft: `3px solid ${THEME.red}`,
          backgroundColor: "rgba(5, 5, 5, 0.86)",
          display: "flex",
          alignItems: "center",
          gap: 18,
          boxShadow: "0 12px 32px rgba(0, 0, 0, 0.65)",
        }}
      >
        <span
          className="tabular"
          style={{
            fontFamily: THEME.fontMono,
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: "0.14em",
            color: THEME.red,
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          {cue.chapter}
        </span>
        <span style={{ width: 1, height: 18, backgroundColor: THEME.borderStrong, flexShrink: 0 }} />
        <span
          style={{
            fontFamily: THEME.fontMono,
            fontSize: 16,
            fontWeight: 400,
            lineHeight: 1.38,
            color: THEME.text,
            letterSpacing: "0.01em",
          }}
        >
          {cue.text}
        </span>
      </div>
    </div>
  );
};
