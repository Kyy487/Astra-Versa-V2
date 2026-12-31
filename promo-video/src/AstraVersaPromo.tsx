import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { PersistentCadBackdrop } from "./components/PersistentCadBackdrop";
import { Scene3D } from "./scenes/Scene3D";
import { SceneHook } from "./scenes/SceneHook";
import { SceneIntro } from "./scenes/SceneIntro";
import { SceneMobile } from "./scenes/SceneMobile";
import { SceneOutro } from "./scenes/SceneOutro";
import { SceneWebGCS } from "./scenes/SceneWebGCS";

export interface AstraVersaPromoProps {
  useMobileImageShots?: boolean;
}

/**
 * Astra Versa V2 Tech Product Launch Showcase
 * 1920x1080 @ 30fps · 600 frames (20.0s)
 *
 * Scene 1 — Intro:   0..75   (75f | 0.0s - 2.5s)
 * Scene 2 — Hook:    75..165 (90f | 2.5s - 5.5s)
 * Scene 3 — 3D:      165..270 (105f | 5.5s - 9.0s)
 * Scene 4 — Web GCS: 270..420 (150f | 9.0s - 14.0s)
 * Scene 5 — Mobile:  420..525 (105f | 14.0s - 17.5s)
 * Scene 6 — Outro:   525..600 (75f | 17.5s - 20.0s)
 */
export const AstraVersaPromo: React.FC<AstraVersaPromoProps> = ({
  useMobileImageShots = false,
}) => {
  return (
    <AbsoluteFill>
      <PersistentCadBackdrop />

      <Sequence from={0} durationInFrames={75} name="Scene 1 - Intro">
        <SceneIntro />
      </Sequence>

      <Sequence from={75} durationInFrames={90} name="Scene 2 - Hook">
        <SceneHook />
      </Sequence>

      <Sequence from={165} durationInFrames={105} name="Scene 3 - 3D Campus">
        <Scene3D />
      </Sequence>

      <Sequence from={270} durationInFrames={150} name="Scene 4 - Web GCS">
        <SceneWebGCS />
      </Sequence>

      <Sequence from={420} durationInFrames={105} name="Scene 5 - Flutter Mobile">
        <SceneMobile useImageShots={useMobileImageShots} />
      </Sequence>

      <Sequence from={525} durationInFrames={75} name="Scene 6 - Outro">
        <SceneOutro />
      </Sequence>
    </AbsoluteFill>
  );
};
