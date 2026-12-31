import React from "react";
import { Audio, interpolate, Sequence, staticFile, useVideoConfig } from "remotion";
import { AUDIO_FILES, AUDIO_MIX, type AudioMixFlags } from "../config/audio";

/**
 * Non-breaking audio mixing layer:
 * - Only mounts <Audio> tags when their corresponding flag is enabled, so Remotion
 *   never crashes if .mp3 files have not been placed in public/audio/ yet.
 * - Automatically ducks BGM to 0.18 when VO is active (or 0.55 solo) with smooth
 *   45-frame fade-in and 75-frame fade-out.
 */
export const AudioTrackLayer: React.FC<AudioMixFlags> = ({
  enableBgm,
  enableVo,
  enableSfx,
}) => {
  const { durationInFrames } = useVideoConfig();

  const targetBgmVol = enableVo ? AUDIO_MIX.bgmVolumeWithVo : AUDIO_MIX.bgmVolumeSolo;

  return (
    <>
      {enableBgm ? (
        <Audio
          src={staticFile(AUDIO_FILES.bgm)}
          loop
          volume={(f) => {
            const fadeIn = interpolate(f, [0, AUDIO_MIX.bgmFadeInFrames], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            const fadeOut = interpolate(
              f,
              [durationInFrames - AUDIO_MIX.bgmFadeOutFrames, durationInFrames],
              [1, 0],
              {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              },
            );
            return targetBgmVol * fadeIn * fadeOut;
          }}
        />
      ) : null}

      {enableVo ? (
        <Sequence from={AUDIO_MIX.voStartFrame} name="Audio - Voice Over">
          <Audio src={staticFile(AUDIO_FILES.vo)} volume={AUDIO_MIX.voVolume} />
        </Sequence>
      ) : null}

      {enableSfx ? (
        <>
          {AUDIO_MIX.whooshFrames.map((startFrame) => (
            <Sequence
              key={`whoosh-${startFrame}`}
              from={Math.max(0, startFrame - 6)}
              durationInFrames={36}
              name={`SFX - Whoosh @${startFrame}`}
            >
              <Audio src={staticFile(AUDIO_FILES.whoosh)} volume={AUDIO_MIX.whooshVolume} />
            </Sequence>
          ))}
          <Sequence
            from={AUDIO_MIX.logoHitFrame}
            durationInFrames={45}
            name="SFX - Logo Reveal Hit"
          >
            <Audio src={staticFile(AUDIO_FILES.hit)} volume={AUDIO_MIX.hitVolume} />
          </Sequence>
        </>
      ) : null}
    </>
  );
};
