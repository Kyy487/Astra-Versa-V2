/**
 * Konfigurasi Audio Astra Versa V2 (Non-Breaking).
 * Ubah ke `true` setelah meletakkan file .mp3 terkait di `promo-video/public/audio/`,
 * atau override langsung melalui Props di Remotion Studio.
 */
export const AUDIO_DEFAULTS = {
  ENABLE_BGM: true,
  ENABLE_VO: true,
  ENABLE_SFX: true,
} as const;

export const AUDIO_FILES = {
  bgm: "audio/bgm.mp3",
  vo: "audio/vo.mp3",
  whoosh: "audio/whoosh.mp3",
  hit: "audio/hit.mp3",
} as const;

export const AUDIO_MIX = {
  bgmVolumeWithVo: 0.18,
  bgmVolumeSolo: 0.55,
  bgmFadeInFrames: 45, // 1.5s @ 30fps
  bgmFadeOutFrames: 75, // 2.5s @ 30fps
  voStartFrame: 0, // vo.mp3 already places Act 1 at 0.50s (frame 15) and syncs all 7 acts
  voVolume: 1.0,
  whooshVolume: 0.22,
  hitVolume: 0.35,
  whooshFrames: [450, 900, 1350, 1800, 2700, 3150] as const,
  logoHitFrame: 1350, // 00:45 — Reveal ASTRA VERSA V2
} as const;

export interface AudioMixFlags {
  enableBgm: boolean;
  enableVo: boolean;
  enableSfx: boolean;
}
