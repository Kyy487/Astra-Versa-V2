import * as THREE from 'three';
import { drawOfficialItenasSymbol, drawOfficialItenasWordmark } from './itenasTextures';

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
 * Soft vertical upward warm uplight gradient for walls & pillars (transparent, zero dynamic light).
 */
export function createUplightGradientTexture(
  r = 255,
  g = 196,
  b = 118
): THREE.CanvasTexture {
  const W = 128;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, W, H);
  // Bottom of plane (y = H) is brightest, fading smoothly upward to transparent at y = 0
  const grad = ctx.createLinearGradient(0, H, 0, 0);
  grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.72)`);
  grad.addColorStop(0.28, `rgba(${r}, ${g}, ${b}, 0.34)`);
  grad.addColorStop(0.68, `rgba(${r}, ${g}, ${b}, 0.08)`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  return finalize(canvas);
}

/**
 * Active night window ribbon texture behind Elektro's vertical orange louver fins:
 * deterministic lit rooms in warm amber (#ffcf86) & soft white (#dbeafe) mixed with dark glass.
 */
export function createElektroLiveWindowTexture(seedShift = 0): THREE.CanvasTexture {
  const W = 1024;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Dark recessed aluminum window wall base
  ctx.fillStyle = '#0e1522';
  ctx.fillRect(0, 0, W, H);

  const cols = 20;
  const padX = 10;
  const gap = 8;
  const bayW = (W - padX * 2 - gap * (cols - 1)) / cols;

  for (let i = 0; i < cols; i += 1) {
    const x = padX + i * (bayW + gap);
    const h = Math.sin((i + 1 + seedShift * 13) * 127.1 + 311.7) * 43758.5453;
    const rand = h - Math.floor(h);
    const h2 = Math.sin((i + 7 + seedShift * 5) * 269.5 + 183.3) * 43758.5453;
    const rand2 = h2 - Math.floor(h2);

    if (rand > 0.44) {
      // Active lit office/classroom bay
      const isWarm = rand2 > 0.42;
      const topCol = isWarm ? '#ffcf86' : '#dbeafe';
      const botCol = isWarm ? '#a86f2c' : '#6485ad';
      const grad = ctx.createLinearGradient(x, 12, x, H - 12);
      grad.addColorStop(0, topCol);
      grad.addColorStop(0.65, isWarm ? '#d99a4c' : '#9ab9db');
      grad.addColorStop(1, botCol);
      ctx.fillStyle = grad;
      ctx.fillRect(x, 12, bayW, H - 24);

      // Subtle interior ceiling strip & venetian blind shadow
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(x + 4, 16, bayW - 8, 5);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.fillRect(x, H * 0.66, bayW, H * 0.22);
    } else {
      // Unlit reflective night glass
      const darkGrad = ctx.createLinearGradient(x, 12, x, H - 12);
      darkGrad.addColorStop(0, '#182438');
      darkGrad.addColorStop(1, '#0c1320');
      ctx.fillStyle = darkGrad;
      ctx.fillRect(x, 12, bayW, H - 24);
    }

    // Crisp aluminum mullion frame
    ctx.strokeStyle = '#253145';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, 12, bayW, H - 24);
    ctx.fillStyle = '#253145';
    ctx.fillRect(x, H * 0.56, bayW, 3);
  }

  return finalize(canvas);
}

/**
 * Pure transparent backlit rooftop cutout letters: official Itenas diamond symbol + glowing `itenas`
 * with zero dark box frame behind it (designed to sit on slim steel truss struts atop the roof).
 */
export function createBacklitRooftopLettersTexture(): THREE.CanvasTexture {
  const W = 768;
  const H = 224;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, W, H);

  // Soft warm backlit halo behind logo & letters
  ctx.save();
  ctx.shadowColor = 'rgba(249, 115, 22, 0.65)';
  ctx.shadowBlur = 18;
  drawOfficialItenasSymbol(ctx, 118, 112, 66, '#f97316', '#ffffff', '#141c2b');
  ctx.restore();

  ctx.save();
  ctx.shadowColor = 'rgba(248, 250, 252, 0.55)';
  ctx.shadowBlur = 14;
  drawOfficialItenasWordmark(ctx, 218, 114, 134, '#ffffff', '#f97316', 'left');
  ctx.restore();

  return finalize(canvas);
}

/**
 * Compact signature Itenas orange building number/name plaque (e.g., GEDUNG 1 / ELEKTRO).
 */
export function createBuildingPlaqueTexture(
  code: string,
  subtitle: string
): THREE.CanvasTexture {
  const W = 256;
  const H = 192;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e85a1c';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, W - 16, H - 16);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 58px "Space Grotesk", Arial, sans-serif';
  ctx.fillText(code, W * 0.5, 76);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(subtitle, W * 0.5, 138);

  return finalize(canvas);
}

/**
 * Rektorat architectural facade texture breaking up plain cream walls with crisp horizontal bands,
 * recessed dark-framed windows with warm interior light, and ventilation louver bays.
 */
export function createRektoratRibbonWindowTexture(bays = 10): THREE.CanvasTexture {
  const W = 1024;
  const H = 160;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b2330';
  ctx.fillRect(0, 0, W, H);

  const pad = 12;
  const gap = 10;
  const bayW = (W - pad * 2 - gap * (bays - 1)) / bays;

  for (let i = 0; i < bays; i += 1) {
    const x = pad + i * (bayW + gap);
    const hash = Math.sin((i + 3) * 91.7 + 19.3) * 43758.5453;
    const r = hash - Math.floor(hash);

    if (r > 0.36) {
      const grad = ctx.createLinearGradient(x, 12, x, H - 12);
      grad.addColorStop(0, r > 0.68 ? '#fde1a8' : '#d5e4f5');
      grad.addColorStop(1, r > 0.68 ? '#8f622c' : '#587496');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 12, bayW, H - 24);
    } else {
      ctx.fillStyle = '#111926';
      ctx.fillRect(x, 12, bayW, H - 24);
    }

    // Center aluminum mullion + louver accent on every 4th bay
    ctx.fillStyle = '#2b3444';
    ctx.fillRect(x + bayW * 0.5 - 2, 12, 4, H - 24);
    if (i % 4 === 3) {
      ctx.fillStyle = 'rgba(43, 52, 68, 0.72)';
      for (let ly = 20; ly < H - 18; ly += 12) {
        ctx.fillRect(x + 2, ly, bayW - 4, 4);
      }
    }
  }

  return finalize(canvas);
}

/**
 * Interlocking grey hexagonal paving block texture for inner campus plazas & walkways.
 */
export function createHexPavingTexture(repeatX = 6, repeatY = 3): THREE.CanvasTexture {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2d3542';
  ctx.fillRect(0, 0, S, S);

  const r = 24;
  const dx = r * 1.5;
  const dy = r * Math.sqrt(3);

  ctx.strokeStyle = '#1b2029';
  ctx.lineWidth = 2.5;

  for (let row = -1; row < 9; row += 1) {
    for (let col = -1; col < 9; col += 1) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 === 0 ? 0 : dy * 0.5);
      const shade = (row * 7 + col * 13) % 3;
      ctx.fillStyle = shade === 0 ? '#37404f' : shade === 1 ? '#313947' : '#3d4757';
      ctx.beginPath();
      for (let k = 0; k < 6; k += 1) {
        const a = (k * Math.PI) / 3;
        const px = cx + Math.cos(a) * (r - 1.5);
        const py = cy + Math.sin(a) * (r - 1.5);
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  return finalize(canvas, repeatX, repeatY);
}

/**
 * Painted yellow campus directional arrow decal for internal asphalt avenues (transparent background).
 */
export function createYellowRoadArrowTexture(): THREE.CanvasTexture {
  const W = 128;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  // Arrow pointing toward top of canvas (local -Z when plane rotated -PI/2)
  ctx.moveTo(64, 14);
  ctx.lineTo(116, 106);
  ctx.lineTo(84, 106);
  ctx.lineTo(84, 240);
  ctx.lineTo(44, 240);
  ctx.lineTo(44, 106);
  ctx.lineTo(12, 106);
  ctx.closePath();
  ctx.fill();

  return finalize(canvas);
}

/**
 * Round blue directional campus traffic sign (white forward/right arrow on blue circle).
 */
export function createBlueDirectionSignTexture(): THREE.CanvasTexture {
  const S = 128;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, S, S);
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp white straight-ahead / turn directional arrow
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(64, 24);
  ctx.lineTo(92, 58);
  ctx.lineTo(74, 58);
  ctx.lineTo(74, 102);
  ctx.lineTo(54, 102);
  ctx.lineTo(54, 58);
  ctx.lineTo(36, 58);
  ctx.closePath();
  ctx.fill();

  return finalize(canvas);
}
