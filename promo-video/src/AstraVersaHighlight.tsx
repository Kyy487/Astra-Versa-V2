import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { AudioTrackLayer } from "./components/AudioTrackLayer";
import { PersistentCadBackdrop } from "./components/PersistentCadBackdrop";
import { AUDIO_DEFAULTS } from "./config/audio";
import { Scene3D } from "./scenes/Scene3D";
import { SceneIntro } from "./scenes/SceneIntro";
import { SceneMobile } from "./scenes/SceneMobile";
import { SceneOutro } from "./scenes/SceneOutro";
import { SceneWebGCS } from "./scenes/SceneWebGCS";

export interface AstraVersaHighlightProps {
  /** Override mobile SVG replicas with screenshots in public/shots/mobile-*.png */
  useMobileImageShots?: boolean;
  /** Toggle BGM track for Studio preview (ignored when exporting GIF) */
  enableBgm?: boolean;
}

/**
 * Astra Versa V2 — 15-Second README Highlight Banner
 * 1920x1080 @ 30fps · 450 frames (15.0s)
 *
 * Scene 1 — Intro:   0..70    (70f | 0.00s - 2.33s)
 * Scene 2 — 3D:      70..145  (75f | 2.33s - 4.83s)
 * Scene 3 — Web GCS: 145..295 (150f | 4.83s - 9.83s)
 * Scene 4 — Mobile:  295..365 (70f | 9.83s - 12.17s)
 * Scene 5 — Outro:   365..450 (85f | 12.17s - 15.00s · Zero-Overlap Fixed)
 */
export const AstraVersaHighlight: React.FC<AstraVersaHighlightProps> = ({
  useMobileImageShots = false,
  enableBgm = AUDIO_DEFAULTS.ENABLE_BGM,
}) => {
  return (
    <AbsoluteFill>
      <PersistentCadBackdrop />
      <AudioTrackLayer enableBgm={enableBgm} enableVo={false} enableSfx={false} />

      <Sequence from={0} durationInFrames={70} name="Highlight 1 - Intro">
        <SceneIntro duration={70} />
      </Sequence>

      <Sequence from={70} durationInFrames={75} name="Highlight 2 - 3D Campus">
        <Scene3D duration={75} />
      </Sequence>

      <Sequence from={145} durationInFrames={150} name="Highlight 3 - Web GCS">
        <SceneWebGCS />
      </Sequence>

      <Sequence from={295} durationInFrames={70} name="Highlight 4 - Flutter Mobile">
        <SceneMobile useImageShots={useMobileImageShots} duration={70} />
      </Sequence>

      <Sequence from={365} durationInFrames={85} name="Highlight 5 - Zero-Overlap Outro">
        <SceneOutro />
      </Sequence>
    </AbsoluteFill>
  );
};
