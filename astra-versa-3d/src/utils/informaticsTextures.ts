import * as THREE from 'three';

function finalize(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Rectangular dark ventilation roster panel mounted at the triangular gable peak
 * of Gedung Sistem Informatika (Gedung 2).
 */
export function createGableVentRosterTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 160;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#5c646e';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#333a44';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, W - 8, H - 8);

  // Fine perforated dark ventilation grid (16 cols x 4 rows)
  const cols = 16;
  const rows = 4;
  const padX = 20;
  const padY = 18;
  const cellW = (W - padX * 2) / cols;
  const cellH = (H - padY * 2) / rows;
  ctx.fillStyle = '#151b24';
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      ctx.fillRect(
        padX + c * cellW + 4,
        padY + r * cellH + 4,
        cellW - 8,
        cellH - 8
      );
    }
  }

  return finalize(canvas);
}

/**
 * Corrugated light-grey/white fascia (lisplang bergelombang) texture for the gable roof eaves.
 */
export function createCorrugatedFasciaTexture(repeatX = 10): THREE.CanvasTexture {
  const W = 256;
  const H = 64;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const bands = 16;
  const bw = W / bands;
  for (let i = 0; i < bands; i += 1) {
    const grad = ctx.createLinearGradient(i * bw, 0, (i + 1) * bw, 0);
    grad.addColorStop(0, '#c2c9d2');
    grad.addColorStop(0.5, '#eef2f6');
    grad.addColorStop(1, '#aeb6c1');
    ctx.fillStyle = grad;
    ctx.fillRect(i * bw, 0, bw + 0.5, H);
  }

  return finalize(canvas, repeatX, 1);
}

/**
 * Corrugated dark slate/asbestos low-pitched roof sheet texture.
 */
export function createCorrugatedRoofSheetTexture(
  repeatX = 14,
  repeatY = 4
): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const ribs = 16;
  const rw = W / ribs;
  for (let i = 0; i < ribs; i += 1) {
    const grad = ctx.createLinearGradient(i * rw, 0, (i + 1) * rw, 0);
    grad.addColorStop(0, '#232a35');
    grad.addColorStop(0.5, '#3b4453');
    grad.addColorStop(1, '#1c222c');
    ctx.fillStyle = grad;
    ctx.fillRect(i * rw, 0, rw + 0.5, H);
  }

  ctx.strokeStyle = 'rgba(10, 14, 20, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(W, 128);
  ctx.stroke();

  return finalize(canvas, repeatX, repeatY);
}

/**
 * Small crisp building number plaque ("2") mounted cleanly on Floor 2 of Gedung Informatika.
 */
export function createBuildingNumberPlaqueTexture(num = '2'): THREE.CanvasTexture {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#262e3a';
  ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, S - 24, S - 24);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 156px "Space Grotesk", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(num, S * 0.5, S * 0.54);

  return finalize(canvas);
}
