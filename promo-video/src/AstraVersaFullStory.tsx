import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { AudioTrackLayer } from "./components/AudioTrackLayer";
import { CaptionBar } from "./components/CaptionBar";
import { PersistentCadBackdrop } from "./components/PersistentCadBackdrop";
import { AUDIO_DEFAULTS } from "./config/audio";
import { Scene1Itenas } from "./scenes/Scene1Itenas";
import { Scene2LabIWill } from "./scenes/Scene2LabIWill";
import { Scene3Problem } from "./scenes/Scene3Problem";
import { Scene4Solution } from "./scenes/Scene4Solution";
import { Scene5WebGCSDeepDive } from "./scenes/Scene5WebGCSDeepDive";
import { Scene6MobileAndArch } from "./scenes/Scene6MobileAndArch";
import { Scene7Closing } from "./scenes/Scene7Closing";

export interface AstraVersaFullStoryProps {
  /** Toggle cinematic bottom subtitle bar for muted GitHub playback */
  showCaptions?: boolean;
  /** Toggle BGM track (requires public/audio/bgm.mp3) */
  enableBgm?: boolean;
  /** Toggle Voice-Over track (requires public/audio/vo.mp3) */
  enableVo?: boolean;
  /** Toggle Micro-SFX tracks (requires public/audio/whoosh.mp3 & hit.mp3) */
  enableSfx?: boolean;
  /** Override mobile SVG replicas with screenshots in public/shots/mobile-*.png */
  useMobileImageShots?: boolean;
}

/**
 * Astra Versa V2 — 2-Minute Product Story Film
 * Itenas Bandung × Lab I-WILL × Astra Versa V2
 * 1920x1080 @ 30fps · 3600 frames (120.0s)
 *
 * Babak 1 — Itenas Bandung:       0..450    (00:00 - 00:15)
 * Babak 2 — Lab I-WILL:           450..900  (00:15 - 00:30)
 * Babak 3 — The Problem:          900..1350 (00:30 - 00:45)
 * Babak 4 — Solution Reveal:      1350..1800 (00:45 - 01:00)
 * Babak 5 — Web GCS Deep Dive:    1800..2700 (01:00 - 01:30)
 * Babak 6 — Mobile & Arch:        2700..3150 (01:30 - 01:45)
 * Babak 7 — Closing Lockup:       3150..3600 (01:45 - 02:00)
 */
export const AstraVersaFullStory: React.FC<AstraVersaFullStoryProps> = ({
  showCaptions = true,
  enableBgm = AUDIO_DEFAULTS.ENABLE_BGM,
  enableVo = AUDIO_DEFAULTS.ENABLE_VO,
  enableSfx = AUDIO_DEFAULTS.ENABLE_SFX,
  useMobileImageShots = false,
}) => {
  return (
    <AbsoluteFill>
      <PersistentCadBackdrop />

      <AudioTrackLayer
        enableBgm={enableBgm}
        enableVo={enableVo}
        enableSfx={enableSfx}
      />

      <Sequence from={0} durationInFrames={450} name="Babak 1 - Itenas Bandung">
        <Scene1Itenas />
      </Sequence>

      <Sequence from={450} durationInFrames={450} name="Babak 2 - Lab I-WILL">
        <Scene2LabIWill />
      </Sequence>

      <Sequence from={900} durationInFrames={450} name="Babak 3 - The Problem">
        <Scene3Problem />
      </Sequence>

      <Sequence from={1350} durationInFrames={450} name="Babak 4 - Solution Reveal">
        <Scene4Solution />
      </Sequence>

      <Sequence from={1800} durationInFrames={900} name="Babak 5 - Web GCS Deep Dive">
        <Scene5WebGCSDeepDive />
      </Sequence>

      <Sequence from={2700} durationInFrames={450} name="Babak 6 - Mobile & Architecture">
        <Scene6MobileAndArch useImageShots={useMobileImageShots} />
      </Sequence>

      <Sequence from={3150} durationInFrames={450} name="Babak 7 - Closing Lockup">
        <Scene7Closing />
      </Sequence>

      <CaptionBar visible={showCaptions} />
    </AbsoluteFill>
  );
};
