export const THEME = {
  bg: "#050505",
  surface: "#0E0E10",
  surfaceElevated: "#141417",
  border: "rgba(255, 255, 255, 0.10)",
  borderStrong: "rgba(255, 255, 255, 0.22)",
  grid: "rgba(255, 255, 255, 0.04)",
  text: "#F4F4F6",
  textSecondary: "#A1A1AA",
  textMuted: "#63636A",
  red: "#E61919",
  redSoft: "rgba(230, 25, 25, 0.18)",
  ok: "#22C55E",
  warn: "#F59E0B",
  fontDisplay: "'Chakra Petch', system-ui, sans-serif",
  fontMono: "'JetBrains Mono', ui-monospace, monospace",
} as const;

export const STORY_SPEC = {
  id: "AstraVersaFullStory",
  width: 1920,
  height: 1080,
  fps: 30,
  durationInFrames: 3600,
} as const;

export const HIGHLIGHT_SPEC = {
  id: "AstraVersaHighlight",
  width: 1920,
  height: 1080,
  fps: 30,
  durationInFrames: 450,
} as const;

export const VIDEO_SPEC = STORY_SPEC;

export const SPRING_SMOOTH = {
  damping: 20,
  stiffness: 140,
  mass: 0.9,
} as const;

export const SPRING_SNAPPY = {
  damping: 18,
  stiffness: 160,
  mass: 0.8,
} as const;
