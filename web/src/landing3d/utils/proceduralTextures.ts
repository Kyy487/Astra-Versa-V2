import * as THREE from 'three';

function finalizeTexture(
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
 * Draws the geometric Itenas diamond emblem (belah ketupat) cleanly onto a 2D canvas context.
 */
function drawItenasDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  strokeColor: string,
  fillAccent: string
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Outer rotated square
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.lineTo(radius, 0);
  ctx.lineTo(0, radius);
  ctx.lineTo(-radius, 0);
  ctx.closePath();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = Math.max(3, radius * 0.14);
  ctx.stroke();

  // Inner concentric diamond + geometric cross
  const r2 = radius * 0.56;
  ctx.beginPath();
  ctx.moveTo(0, -r2);
  ctx.lineTo(r2, 0);
  ctx.lineTo(0, r2);
  ctx.lineTo(-r2, 0);
  ctx.closePath();
  ctx.fillStyle = fillAccent;
  ctx.fill();

  const r3 = radius * 0.25;
  ctx.beginPath();
  ctx.moveTo(0, -r3);
  ctx.lineTo(r3, 0);
  ctx.lineTo(0, r3);
  ctx.lineTo(-r3, 0);
  ctx.closePath();
  ctx.fillStyle = strokeColor;
  ctx.fill();

  ctx.restore();
}

/**
 * Plaza Signage `itenas` texture: orange architectural panel with geometric left perforation
 * and large raised-look silver-white `itenas` lettering.
 */
export function createPlazaSignageTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Rich matte Itenas orange background
  const grad = ctx.createLinearGradient(0, 0, 1024, 256);
  grad.addColorStop(0, '#dc5219');
  grad.addColorStop(0.6, '#e85a1c');
  grad.addColorStop(1, '#c94914');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  // Subtle vertical panel seam lines
  ctx.strokeStyle = 'rgba(40, 14, 4, 0.28)';
  ctx.lineWidth = 2;
  for (let x = 128; x < 1024; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  // Left geometric triangular/diamond perforation pattern
  for (let row = 0; row < 6; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const px = 34 + col * 34;
      const py = 28 + row * 38;
      const size = ((row + col) % 3 === 0 ? 11 : 7) * (1 - col * 0.06);
      ctx.fillStyle = 'rgba(18, 22, 30, 0.72)';
      ctx.beginPath();
      ctx.moveTo(px, py - size);
      ctx.lineTo(px + size, py);
      ctx.lineTo(px, py + size);
      ctx.lineTo(px - size, py);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Subtle drop shadow for raised silver-white lettering
  ctx.font = '700 132px "Space Grotesk", Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(15, 18, 26, 0.42)';
  ctx.fillText('itenas', 368, 134);

  // Crisp silver-white `itenas` logotype
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('itenas', 364, 128);

  // Thin subtitle below
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
  ctx.fillText('INSTITUT TEKNOLOGI NASIONAL BANDUNG', 368, 206);

  return finalizeTexture(canvas);
}

/**
 * Vertical orange pylon behind Plaza Signage featuring Itenas diamond emblem.
 */
export function createPylonLogoTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e0551a';
  ctx.fillRect(0, 0, 256, 1024);

  // Panel horizontal joints
  ctx.strokeStyle = 'rgba(25, 10, 4, 0.32)';
  ctx.lineWidth = 3;
  for (let y = 128; y < 1024; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  drawItenasDiamond(ctx, 128, 220, 74, '#f8fafc', '#182235');

  ctx.save();
  ctx.translate(128, 660);
  ctx.rotate(-Math.PI / 2);
  ctx.font = '700 54px "Space Grotesk", Arial, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ITENAS', 0, 0);
  ctx.restore();

  return finalizeTexture(canvas);
}

/**
 * Concrete vertical-fin wall reading "It's A Good Start" next to the Main Gate.
 */
export function createGoodStartWallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  // Matte architectural grey concrete
  ctx.fillStyle = '#3c4452';
  ctx.fillRect(0, 0, 1024, 384);

  // Vertical ribbed kinetic fin shadows
  for (let x = 0; x < 1024; x += 24) {
    ctx.fillStyle = 'rgba(15, 19, 28, 0.34)';
    ctx.fillRect(x, 0, 8, 384);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.08)';
    ctx.fillRect(x + 8, 0, 4, 384);
  }

  // Subtle horizontal concrete band
  ctx.fillStyle = '#e85a1c';
  ctx.fillRect(0, 356, 1024, 28);

  // Large crisp white lettering "It's A Good Start"
  ctx.font = '700 94px "Space Grotesk", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(8, 10, 15, 0.5)';
  ctx.fillText("It's A Good Start", 516, 186);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText("It's A Good Start", 512, 180);

  return finalizeTexture(canvas);
}

/**
 * Signature Orange Tower cladding grid + Itenas diamond logo + Program Sarjana/Magister subtext.
 */
export function createOrangeTowerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, '#ec6222');
  grad.addColorStop(0.55, '#df5418');
  grad.addColorStop(1, '#bd4210');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 1024);

  // Cladding panel seams (square ACP grid)
  ctx.strokeStyle = 'rgba(30, 12, 4, 0.34)';
  ctx.lineWidth = 3;
  for (let x = 0; x <= 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1024);
    ctx.stroke();
  }
  for (let y = 0; y <= 1024; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Subtle highlight glow from top overhead spotlights
  const spotGrad = ctx.createRadialGradient(256, 140, 20, 256, 260, 320);
  spotGrad.addColorStop(0, 'rgba(255, 236, 200, 0.24)');
  spotGrad.addColorStop(1, 'rgba(255, 236, 200, 0)');
  ctx.fillStyle = spotGrad;
  ctx.fillRect(0, 0, 512, 600);

  // Itenas geometric diamond emblem
  drawItenasDiamond(ctx, 256, 215, 72, '#ffffff', '#1a2335');

  // Large white `itenas` logotype
  ctx.font = '700 108px "Space Grotesk", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(15, 18, 24, 0.38)';
  ctx.fillText('itenas', 259, 368);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('itenas', 256, 364);

  // Subtle horizontal divider
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fillRect(88, 434, 336, 3);

  // Program Sarjana / Program Magister / Institut Teknologi Nasional subtext
  ctx.font = '600 22px "Space Grotesk", Arial, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('PROGRAM SARJANA', 256, 480);
  ctx.fillText('PROGRAM MAGISTER', 256, 518);

  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
  ctx.fillText('INSTITUT TEKNOLOGI NASIONAL', 256, 566);

  return finalizeTexture(canvas);
}

/**
 * Glowing rooftop sign (`itenas` + diamond logo) mounted on the upper left roof edge of Elektro.
 */
export function createRooftopSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#121824';
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = '#e85a1c';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 152);

  drawItenasDiamond(ctx, 84, 80, 42, '#f8fafc', '#e85a1c');

  ctx.font = '700 84px "Space Grotesk", Arial, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.textBaseline = 'middle';
  ctx.fillText('itenas', 152, 82);

  return finalizeTexture(canvas);
}

/**
 * White & light-grey architectural checkerboard side wall pattern for Orange Facade Building.
 */
export function createCheckerboardWallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const cells = 8;
  const step = 512 / cells;
  for (let y = 0; y < cells; y += 1) {
    for (let x = 0; x < cells; x += 1) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#e6ebf2' : '#7b8799';
      ctx.fillRect(x * step, y * step, step, step);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * step, y * step, step, step);
    }
  }
  return finalizeTexture(canvas, 2, 2);
}

/**
 * ACP panel grid texture for GSG Itenas (mustard yellow or light silver-grey).
 */
export function createAcpCladdingTexture(
  baseHex: string,
  seamRgba = 'rgba(15, 20, 30, 0.35)',
  repeatX = 3,
  repeatY = 2
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const step = 64;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      const shade = ((x + y) / step) % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.04)';
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, step, step);
      ctx.strokeStyle = seamRgba;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, step, step);
    }
  }

  return finalizeTexture(canvas, repeatX, repeatY);
}

/**
 * Sidewalk grey paving tiles with thin yellow tactile guiding strip.
 */
export function createSidewalkTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#333b48';
  ctx.fillRect(0, 0, 512, 256);

  // Tile grid
  ctx.strokeStyle = 'rgba(12, 16, 24, 0.45)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Yellow tactile paving strip along center-curb side
  ctx.fillStyle = '#d4a017';
  ctx.fillRect(0, 148, 512, 28);
  ctx.fillStyle = 'rgba(20, 16, 4, 0.35)';
  for (let x = 8; x < 512; x += 16) {
    ctx.fillRect(x, 152, 6, 20);
  }

  return finalizeTexture(canvas, 26, 1);
}

/**
 * Dark brick-red terracotta roof tiles texture for Cafetaria Itenas hip roof.
 */
export function createTerracottaRoofTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#7d3324';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,180,140,0.06)';
    ctx.fillRect(0, y, 512, 30);
    ctx.fillStyle = 'rgba(20, 8, 5, 0.45)';
    ctx.fillRect(0, y + 28, 512, 4);
  }
  ctx.strokeStyle = 'rgba(25, 10, 6, 0.25)';
  ctx.lineWidth = 2;
  for (let x = 0; x < 512; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  return finalizeTexture(canvas, 4, 3);
}

/**
 * Regulation dark matte grey-green tennis hard court (#2b3330) with crisp white lines
 * (doubles/singles sidelines, baselines, service boxes, center mark).
 */
export function createTennisCourtTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Surrounding apron slightly darker charcoal-green
  ctx.fillStyle = '#202826';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle surface grain
  ctx.fillStyle = 'rgba(255, 255, 255, 0.018)';
  for (let i = 0; i < 900; i += 1) {
    const gx = ((i * 73) % 1024);
    const gy = ((i * 197) % 1024);
    ctx.fillRect(gx, gy, 3, 3);
  }

  // Playable court rectangle (proportional to 10.97m x 23.77m inside ~22m x 31m fenced enclosure)
  const cx = 512;
  const cy = 512;
  const courtW = 540; // doubles width
  const courtH = 780; // full baseline-to-baseline length
  const x0 = cx - courtW * 0.5;
  const y0 = cy - courtH * 0.5;
  const singlesInset = courtW * (1.37 / 10.97); // standard doubles alley ratio
  const serviceOffset = courtH * (6.4 / 23.77); // service line from net

  // Inner playing court fill (#2b3330 matte grey-green hard court)
  ctx.fillStyle = '#2b3330';
  ctx.fillRect(x0, y0, courtW, courtH);

  // Crisp regulation white court lines
  ctx.strokeStyle = '#e5ece9';
  ctx.lineWidth = 7;

  // Outer doubles perimeter (baselines + doubles sidelines)
  ctx.strokeRect(x0, y0, courtW, courtH);

  // Singles sidelines
  ctx.beginPath();
  ctx.moveTo(x0 + singlesInset, y0);
  ctx.lineTo(x0 + singlesInset, y0 + courtH);
  ctx.moveTo(x0 + courtW - singlesInset, y0);
  ctx.lineTo(x0 + courtW - singlesInset, y0 + courtH);

  // Top & bottom service lines
  ctx.moveTo(x0 + singlesInset, cy - serviceOffset);
  ctx.lineTo(x0 + courtW - singlesInset, cy - serviceOffset);
  ctx.moveTo(x0 + singlesInset, cy + serviceOffset);
  ctx.lineTo(x0 + courtW - singlesInset, cy + serviceOffset);

  // Center service line
  ctx.moveTo(cx, cy - serviceOffset);
  ctx.lineTo(cx, cy + serviceOffset);

  // Center baseline hash marks
  ctx.moveTo(cx, y0);
  ctx.lineTo(cx, y0 + 18);
  ctx.moveTo(cx, y0 + courtH);
  ctx.lineTo(cx, y0 + courtH - 18);
  ctx.stroke();

  // Subtle net shadow line across center
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.fillRect(x0 - 20, cy - 4, courtW + 40, 8);

  return finalizeTexture(canvas);
}

/**
 * Semi-transparent diamond wire mesh texture for the 3.5m chain-link tennis fence.
 */
export function createChainLinkFenceTexture(repeatX = 14, repeatY = 2): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(186, 198, 212, 0.52)';
  ctx.lineWidth = 2.2;

  const step = 32;
  ctx.beginPath();
  for (let i = -256; i <= 512; i += step) {
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.moveTo(i, 256);
    ctx.lineTo(i + 256, 0);
  }
  ctx.stroke();

  return finalizeTexture(canvas, repeatX, repeatY);
}

/**
 * Alternating black-and-white kanstin curb stripe texture for campus parking boundaries.
 */
export function createCurbStripeTexture(repeatX = 12): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#181e28';
  ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(128, 0, 128, 64);

  return finalizeTexture(canvas, repeatX, 1);
}

/**
 * Glowing white rooftop tower cube featuring the Itenas diamond emblem for Masjid Itenas.
 */
export function createMasjidTowerLogoTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#eef2f6';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 240);

  drawItenasDiamond(ctx, 128, 128, 74, '#e85a1c', '#182235');

  return finalizeTexture(canvas);
}

/**
 * Slim vertical pillar sign for Masjid Itenas entrance colonnade.
 */
export function createMasjidPillarSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e2634';
  ctx.fillRect(0, 0, 128, 512);
  ctx.fillStyle = '#1f9d97';
  ctx.fillRect(0, 0, 128, 18);
  ctx.fillRect(0, 494, 128, 18);

  drawItenasDiamond(ctx, 64, 72, 26, '#f8fafc', '#1f9d97');

  ctx.save();
  ctx.translate(64, 310);
  ctx.rotate(-Math.PI / 2);
  ctx.font = '700 32px "Space Grotesk", Arial, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MASJID ITENAS', 0, 0);
  ctx.restore();

  return finalizeTexture(canvas);
}
