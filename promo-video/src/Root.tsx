import React, { useEffect, useState } from "react";
import { Composition, continueRender, delayRender, staticFile } from "remotion";
import { AstraVersaFullStory } from "./AstraVersaFullStory";
import { AstraVersaHighlight } from "./AstraVersaHighlight";
import { AUDIO_DEFAULTS } from "./config/audio";
import { HIGHLIGHT_SPEC, STORY_SPEC } from "./theme";
import "./styles.css";

const FONT_SPECS = [
  { family: "Chakra Petch", weight: "600", file: "fonts/ChakraPetch-SemiBold.ttf" },
  { family: "Chakra Petch", weight: "700", file: "fonts/ChakraPetch-Bold.ttf" },
  { family: "JetBrains Mono", weight: "400", file: "fonts/JetBrainsMono-Regular.ttf" },
  { family: "JetBrains Mono", weight: "700", file: "fonts/JetBrainsMono-Bold.ttf" },
];

export const RemotionRoot: React.FC = () => {
  const [fontHandle] = useState(() => delayRender("Loading Astra Versa fonts"));

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const loaded = await Promise.all(
          FONT_SPECS.map(async (f) => {
            const face = new FontFace(f.family, `url(${staticFile(f.file)})`, {
              weight: f.weight,
              style: "normal",
            });
            const result = await face.load();
            document.fonts.add(result);
            return result;
          }),
        );
        await document.fonts.ready;
        void loaded;
      } catch {
        // Fallback gracefully to system fonts if FontFace fails
      } finally {
        if (active) continueRender(fontHandle);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [fontHandle]);

  return (
    <>
      <Composition
        id={STORY_SPEC.id}
        component={AstraVersaFullStory}
        durationInFrames={STORY_SPEC.durationInFrames}
        fps={STORY_SPEC.fps}
        width={STORY_SPEC.width}
        height={STORY_SPEC.height}
        defaultProps={{
          showCaptions: true,
          enableBgm: AUDIO_DEFAULTS.ENABLE_BGM,
          enableVo: AUDIO_DEFAULTS.ENABLE_VO,
          enableSfx: AUDIO_DEFAULTS.ENABLE_SFX,
          useMobileImageShots: false,
        }}
      />

      <Composition
        id={HIGHLIGHT_SPEC.id}
        component={AstraVersaHighlight}
        durationInFrames={HIGHLIGHT_SPEC.durationInFrames}
        fps={HIGHLIGHT_SPEC.fps}
        width={HIGHLIGHT_SPEC.width}
        height={HIGHLIGHT_SPEC.height}
        defaultProps={{
          useMobileImageShots: false,
        }}
      />
    </>
  );
};
