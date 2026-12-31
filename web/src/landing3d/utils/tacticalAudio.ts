/**
 * Pure Web Audio API tactical audio engine (zero external audio files).
 * Automatically unlocks on the user's first pointer, wheel, keyboard, or touch interaction,
 * maintaining an ultra-subtle low-frequency aerospace room tone and soft tactile UI blips.
 */

let audioCtx: AudioContext | null = null;
let ambientStarted = false;
let isUnlocked = false;
let lastActBlipTime = 0;

function ensureContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  return audioCtx;
}

function startSubtleAmbient(ctx: AudioContext): void {
  if (ambientStarted) return;
  ambientStarted = true;

  try {
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.0075, ctx.currentTime + 2.4);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(145, ctx.currentTime);

    const oscSub = ctx.createOscillator();
    oscSub.type = 'sine';
    oscSub.frequency.setValueAtTime(55, ctx.currentTime);

    const oscHarm = ctx.createOscillator();
    oscHarm.type = 'triangle';
    oscHarm.frequency.setValueAtTime(82.4, ctx.currentTime);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.32, ctx.currentTime);

    oscSub.connect(filter);
    oscHarm.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    oscSub.start();
    oscHarm.start();
  } catch {
    // Ignore autoplay restriction errors until user gesture resumes context
  }
}

export function unlockTacticalAudio(): void {
  const ctx = ensureContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().then(() => {
      isUnlocked = true;
      startSubtleAmbient(ctx);
    });
  } else {
    isUnlocked = true;
    startSubtleAmbient(ctx);
  }
}

function scheduleSoftTone(
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  gainPeak: number,
  type: OscillatorType = 'sine',
  delaySec = 0
): void {
  const ctx = ensureContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().then(() => {
      isUnlocked = true;
      startSubtleAmbient(ctx);
    });
    if (!isUnlocked) return;
  }
  if (!ambientStarted) startSubtleAmbient(ctx);

  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(freqEnd, now + durationSec);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.007);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.01);
}

export function playStageBlip(): void {
  const nowMs = performance.now();
  if (nowMs - lastActBlipTime < 180) return;
  lastActBlipTime = nowMs;
  scheduleSoftTone(520, 680, 0.06, 0.024, 'sine', 0);
  scheduleSoftTone(780, 860, 0.045, 0.014, 'triangle', 0.04);
}

export function playHotspotBlip(): void {
  scheduleSoftTone(880, 1120, 0.045, 0.022, 'sine', 0);
}

export function playModalBlip(opening: boolean): void {
  if (opening) {
    scheduleSoftTone(440, 620, 0.07, 0.024, 'triangle', 0);
  } else {
    scheduleSoftTone(540, 380, 0.055, 0.018, 'sine', 0);
  }
}
