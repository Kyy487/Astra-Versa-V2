import * as THREE from 'three';
import { drawOfficialItenasSymbol, drawOfficialItenasWordmark } from './itenasTextures';

/**
 * Procedural CanvasTextures for the Kampus Itenas front frontage along Jl. PH. H. Mustofa:
 * road markings, black-white curbs, concrete sidewalk tiles, street signage, banners and
 * city-light information boards. No external image or font files required.
 */

interface FinalizeOptions {
  wrapS?: THREE.Wrapping;
  wrapT?: THREE.Wrapping;
  repeatX?: number;
  repeatY?: number;
}

function finalize(canvas: HTMLCanvasElement, opts: FinalizeOptions = {}): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = opts.wrapS ?? THREE.ClampToEdgeWrapping;
  tex.wrapT = opts.wrapT ?? THREE.ClampToEdgeWrapping;
  tex.repeat.set(opts.repeatX ?? 1, opts.repeatY ?? 1);
  tex.needsUpdate = true;
  return tex;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d')!];
}

/** Deterministic LCG so textures never change between reloads. */
function makeRng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

export const ROAD_TEXTURE_WIDTH_M = 14.8;
export const ROAD_MARKING_CYCLE_M = 8;

/**
 * Asphalt + lane markings for the 4-lane Jl. PH. H. Mustofa.
 * U spans the full 14.8m road width, V repeats every 8m along the road.
 * - Double solid yellow center line
 * - Dashed white lane dividers (3m dash / 5m gap)
 * - Solid white edge lines
 */
export function createRoadMarkingTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 256;
  const [canvas, ctx] = makeCanvas(W, H);

  ctx.fillStyle = '#1a1f28';
  ctx.fillRect(0, 0, W, H);

  // Subtle asphalt aggregate speckle
  const rand = makeRng(9127);
  for (let i = 0; i < 2400; i += 1) {
    const x = rand() * W;
    const y = rand() * H;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.14)';
    ctx.fillRect(x, y, 2, 2);
  }

  const pxPerM = W / ROAD_TEXTURE_WIDTH_M;
  const lineX = (m: number) => W * 0.5 + m * pxPerM;
  const lw = 0.15 * pxPerM;

  // Solid white edge lines
  ctx.fillStyle = '#e8edf3';
  for (const m of [-6.85, 6.85]) {
    ctx.fillRect(lineX(m) - lw * 0.5, 0, lw, H);
  }

  // Double solid yellow center line
  ctx.fillStyle = '#f2b705';
  for (const m of [-0.18, 0.18]) {
    ctx.fillRect(lineX(m) - lw * 0.5, 0, lw, H);
  }

  // Dashed white lane dividers (3m of every 8m)
  ctx.fillStyle = '#e8edf3';
  const dashPx = (3 / ROAD_MARKING_CYCLE_M) * H;
  for (const m of [-3.5, 3.5]) {
    ctx.fillRect(lineX(m) - lw * 0.5, (H - dashPx) * 0.5, lw, dashPx);
  }

  return finalize(canvas, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.RepeatWrapping });
}

/** Alternating black-and-white kanstin stripe (one black + one white block per U unit). */
export function createBlackWhiteCurbTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 32);
  ctx.fillStyle = '#14181f';
  ctx.fillRect(0, 0, 128, 32);
  ctx.fillStyle = '#eef2f6';
  ctx.fillRect(128, 0, 128, 32);
  return finalize(canvas, { wrapS: THREE.RepeatWrapping });
}

/** Yellow-black traffic island kanstin stripe. */
export function createYellowBlackCurbTexture(repeatX = 6): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 32);
  ctx.fillStyle = '#f2b705';
  ctx.fillRect(0, 0, 128, 32);
  ctx.fillStyle = '#14181f';
  ctx.fillRect(128, 0, 128, 32);
  return finalize(canvas, { wrapS: THREE.RepeatWrapping, repeatX });
}

/**
 * Neat square grey concrete sidewalk tiles (4 x 4 per texture).
 * Tactile yellow guiding strip is rendered on its own dedicated elevated mesh (y = 0.075)
 * so both sidewalk and tactile strip can be cleanly cut at the Main Gate opening.
 */
export function createConcreteSidewalkTexture(): THREE.CanvasTexture {
  const S = 512;
  const [canvas, ctx] = makeCanvas(S, S);
  const rand = makeRng(4421);
  const step = S / 4;

  for (let ty = 0; ty < 4; ty += 1) {
    for (let tx = 0; tx < 4; tx += 1) {
      const shade = 88 + Math.floor(rand() * 12);
      ctx.fillStyle = `rgb(${shade}, ${shade + 6}, ${shade + 16})`;
      ctx.fillRect(tx * step, ty * step, step, step);
    }
  }

  ctx.fillStyle = '#2a2f38';
  for (let i = 0; i <= 4; i += 1) {
    ctx.fillRect(i * step - 2, 0, 4, S);
    ctx.fillRect(0, i * step - 2, S, 4);
  }

  return finalize(canvas, { wrapS: THREE.RepeatWrapping });
}

/** Dedicated yellow tactile guiding paving strip texture for the elevated y = 0.075 strip. */
export function createTactilePavingTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 64);
  ctx.fillStyle = '#d9a51a';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = 'rgba(42, 30, 4, 0.36)';
  for (let x = 8; x < 256; x += 16) {
    ctx.fillRect(x, 8, 6, 48);
  }
  return finalize(canvas, { wrapS: THREE.RepeatWrapping });
}

/** Soft warm radial light-pool decal used instead of real point lights under streetlamps. */
export function createLightPoolTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 214, 160, 1)');
  grad.addColorStop(0.35, 'rgba(255, 186, 110, 0.5)');
  grad.addColorStop(1, 'rgba(255, 170, 90, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return finalize(canvas);
}

/** Free-standing city-light campus information board (portrait). */
export function createCityLightPanelTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 768;
  const [canvas, ctx] = makeCanvas(W, H);

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#f8fafc');
  bg.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Orange header band with official symbol + wordmark
  ctx.fillStyle = '#e85a1c';
  ctx.fillRect(0, 0, W, 150);
  drawOfficialItenasSymbol(ctx, 86, 75, 46, '#ffffff', '#e85a1c', '#ffffff');
  drawOfficialItenasWordmark(ctx, 152, 80, 78, '#ffffff', '#ffffff', 'left');

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 38px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('Peta Kampus', 40, 210);
  ctx.fillStyle = '#475569';
  ctx.font = '500 22px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('Institut Teknologi Nasional', 40, 248);

  // Stylized campus block map
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(40, 280, W - 80, 300);
  const blocks: [number, number, number, number, string, string][] = [
    [60, 300, 150, 70, '#e85a1c', 'Elektro'],
    [230, 300, 200, 60, '#64748b', 'Rektorat'],
    [60, 395, 120, 80, '#94a3b8', 'Cafetaria'],
    [200, 385, 130, 90, '#d99b1e', 'GSG'],
    [345, 390, 90, 70, '#475569', 'Masjid'],
    [250, 495, 190, 65, '#0f172a', 'Lab I-Will'],
  ];
  ctx.font = '600 18px "Space Grotesk", Arial, sans-serif';
  for (const [x, y, w, h, color, label] of blocks) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, x + 8, y + h * 0.5);
  }
  // "You are here" marker
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(110, 560, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.font = '600 18px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('Anda di sini', 130, 561);

  ctx.fillStyle = '#334155';
  ctx.font = '500 21px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('Jl. PH. H. Mustofa, Bandung', 40, 640);
  ctx.fillStyle = '#e85a1c';
  ctx.fillRect(40, 680, 120, 6);

  return finalize(canvas);
}

/** Tall vertical campus banner (baliho) with neutral welcome copy. */
export function createCampusBannerTexture(): THREE.CanvasTexture {
  const W = 256;
  const H = 1024;
  const [canvas, ctx] = makeCanvas(W, H);

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#e85a1c';
  ctx.fillRect(0, 0, W, 300);
  drawOfficialItenasSymbol(ctx, W * 0.5, 150, 82, '#ffffff', '#e85a1c', '#ffffff');

  drawOfficialItenasWordmark(ctx, W * 0.5, 380, 70, '#0f172a', '#f97316', 'center');

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e85a1c';
  ctx.fillRect(48, 432, W - 96, 4);

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 30px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('SELAMAT', W * 0.5, 500);
  ctx.fillText('DATANG', W * 0.5, 538);

  ctx.fillStyle = '#334155';
  ctx.font = '500 20px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('Institut', W * 0.5, 610);
  ctx.fillText('Teknologi', W * 0.5, 638);
  ctx.fillText('Nasional', W * 0.5, 666);
  ctx.fillText('Bandung', W * 0.5, 712);

  // Diagonal orange accent stripes at the foot
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 820, W, H - 820);
  ctx.clip();
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 820, W, H - 820);
  ctx.fillStyle = '#e85a1c';
  for (let x = -H; x < W; x += 56) {
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.lineTo(x + 28, H);
    ctx.lineTo(x + 28 + 204, 820);
    ctx.lineTo(x + 204, 820);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  return finalize(canvas);
}

/** Indonesian "dilarang parkir" sign: white disc, red ring, black R, red slash ("R coret"). */
export function createNoParkingSignTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fillStyle = '#dc2626';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(128, 128, 98, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 140px "Space Grotesk", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('R', 128, 134);

  ctx.save();
  ctx.translate(128, 128);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(-11, -100, 22, 200);
  ctx.restore();

  return finalize(canvas);
}

/** Alternating horizontal white-and-red reflective stripe for automatic parking barrier arms. */
export function createBarrierArmTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 32);
  const stripes = 8;
  const w = 512 / stripes;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#f8fafc' : '#dc2626';
    ctx.fillRect(i * w, 0, w, 32);
  }
  return finalize(canvas);
}

/** "No entry" sign: red disc with white horizontal bar. */
export function createNoEntrySignTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fillStyle = '#dc2626';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(40, 108, 176, 40);
  return finalize(canvas);
}

/** White panel with 2 rows x 5 dark circular perforation holes (Elektro tower base). */
export function createPerforatedWhitePanelTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 160;
  const [canvas, ctx] = makeCanvas(W, H);
  ctx.fillStyle = '#eef1f5';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, W - 4, H - 4);

  ctx.fillStyle = '#1b2230';
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      ctx.beginPath();
      ctx.arc(76 + col * 90, 50 + row * 60, 17, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalize(canvas);
}

/** Orange-white two-row checker strip for the foot of city-light boards. */
export function createOrangeWhiteCheckerStripTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 32);
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 16; col += 1) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#e85a1c' : '#f8fafc';
      ctx.fillRect(col * 16, row * 16, 16, 16);
    }
  }
  return finalize(canvas);
}

/** Crisp white campus directory board behind Plaza Signage (paired with tall orange pylon). */
export function createPlazaWhiteDirectoryTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 1024;
  const [canvas, ctx] = makeCanvas(W, H);

  ctx.fillStyle = '#f4f7fb';
  ctx.fillRect(0, 0, W, H);

  // Top subtle orange accent bar
  ctx.fillStyle = '#e85a1c';
  ctx.fillRect(0, 0, W, 28);

  drawOfficialItenasSymbol(ctx, 88, 108, 36, '#1e293b', '#f4f7fb', '#e85a1c');
  drawOfficialItenasWordmark(ctx, 142, 112, 66, '#0f172a', '#f97316', 'left');

  ctx.fillStyle = '#64748b';
  ctx.font = '600 22px "Space Grotesk", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('DIREKTORI KAMPUS', 44, 184);

  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(44, 214, W - 88, 3);

  const items = [
    ['01', 'Gedung Rektorat'],
    ['02', 'Gedung Teknik Elektro'],
    ['03', 'GSG Itenas'],
    ['04', 'Cafetaria Itenas'],
    ['05', 'Masjid Itenas'],
    ['06', 'Lab I-Will / Informatika'],
    ['07', 'ATM Center BCA & BNI'],
  ];

  items.forEach(([num, label], idx) => {
    const y = 278 + idx * 96;
    ctx.fillStyle = '#e85a1c';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText(num, 44, y);

    ctx.fillStyle = '#1e293b';
    ctx.font = '600 26px "Space Grotesk", Arial, sans-serif';
    ctx.fillText(label, 96, y);

    ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.fillRect(44, y + 44, W - 88, 2);
  });

  // Footer band
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, H - 64, W, 64);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('JL. PH. H. MUSTOFA NO. 23', W * 0.5, H - 32);

  return finalize(canvas);
}
