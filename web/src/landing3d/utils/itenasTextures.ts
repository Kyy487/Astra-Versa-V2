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
 * Draws the official Itenas symbol:
 * - Outer diamond (square rotated 45°)
 * - Solid full contrast circle inscribed inside the diamond
 * - Solid equilateral triangle pointing straight UP inside the circle
 */
export function drawOfficialItenasSymbol(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  diamondColor: string,
  circleColor: string,
  triangleColor: string
): void {
  ctx.save();
  ctx.translate(cx, cy);

  // 1. Solid outer diamond (square rotated 45°)
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.lineTo(radius, 0);
  ctx.lineTo(0, radius);
  ctx.lineTo(-radius, 0);
  ctx.closePath();
  ctx.fillStyle = diamondColor;
  ctx.fill();

  // 2. Inscribed full circle inside diamond (r = radius * 0.56)
  const circleR = radius * 0.56;
  ctx.beginPath();
  ctx.arc(0, 0, circleR, 0, Math.PI * 2);
  ctx.fillStyle = circleColor;
  ctx.fill();

  // 3. Solid equilateral triangle pointing straight UP inside the circle
  const triR = circleR * 0.78;
  ctx.beginPath();
  for (let i = 0; i < 3; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / 3;
    const tx = Math.cos(angle) * triR;
    const ty = Math.sin(angle) * triR + circleR * 0.08;
    if (i === 0) ctx.moveTo(tx, ty);
    else ctx.lineTo(tx, ty);
  }
  ctx.closePath();
  ctx.fillStyle = triangleColor;
  ctx.fill();

  ctx.restore();
}

/**
 * Draws the official lowercase geometric `itenas` wordmark with its signature
 * circular dot above the `i` (dotless `ı` + custom circular dot in orange `#f97316` or white).
 */
export function drawOfficialItenasWordmark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  fontSize: number,
  textColor: string,
  dotColor: string,
  align: 'left' | 'center' = 'left'
): void {
  ctx.save();
  ctx.font = `700 ${fontSize}px "Space Grotesk", Arial, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  // Use dotless 'ı' so we draw the exact signature circular dot cleanly above it
  const word = 'ıtenas';
  const totalWidth = ctx.measureText(word).width;
  const iWidth = ctx.measureText('ı').width;
  const startX = align === 'center' ? x - totalWidth * 0.5 : x;

  ctx.fillStyle = textColor;
  ctx.fillText(word, startX, y);

  // Signature round dot centered directly over the 'ı' stem
  const dotRadius = fontSize * 0.095;
  const dotCx = startX + iWidth * 0.5;
  const dotCy = y - fontSize * 0.34;
  ctx.beginPath();
  ctx.arc(dotCx, dotCy, dotRadius, 0, Math.PI * 2);
  ctx.fillStyle = dotColor;
  ctx.fill();

  ctx.restore();
}

/**
 * Plaza Signage `itenas` (orange perforated background + clean white official wordmark & symbol).
 */
export function createOfficialPlazaSignageTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 1024, 256);
  grad.addColorStop(0, '#dc5219');
  grad.addColorStop(0.6, '#e85a1c');
  grad.addColorStop(1, '#c94914');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  // Subtle vertical panel seam lines
  ctx.strokeStyle = 'rgba(40, 14, 4, 0.25)';
  ctx.lineWidth = 2;
  for (let x = 128; x < 1024; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  // Left geometric perforation dots/diamonds
  for (let row = 0; row < 6; row += 1) {
    for (let col = 0; col < 7; col += 1) {
      const px = 34 + col * 34;
      const py = 28 + row * 38;
      const size = ((row + col) % 3 === 0 ? 10 : 6.5) * (1 - col * 0.05);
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

  // Official symbol in white on orange
  drawOfficialItenasSymbol(ctx, 340, 118, 56, '#ffffff', '#e85a1c', '#ffffff');

  // Raised silver-white official `itenas` wordmark
  drawOfficialItenasWordmark(ctx, 434, 120, 128, 'rgba(15, 18, 26, 0.35)', 'rgba(15, 18, 26, 0.35)', 'left');
  drawOfficialItenasWordmark(ctx, 430, 116, 128, '#f8fafc', '#ffffff', 'left');

  ctx.font = '500 22px "Space Grotesk", Arial, sans-serif';
  ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
  ctx.fillText('Institut Teknologi Nasional', 432, 202);

  return finalizeTexture(canvas);
}

/**
 * Vertical orange pylon behind Plaza Signage featuring official symbol.
 */
export function createOfficialPlazaPylonTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e0551a';
  ctx.fillRect(0, 0, 256, 1024);

  ctx.strokeStyle = 'rgba(25, 10, 4, 0.32)';
  ctx.lineWidth = 3;
  for (let y = 128; y < 1024; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  drawOfficialItenasSymbol(ctx, 128, 210, 74, '#ffffff', '#e0551a', '#ffffff');
  drawOfficialItenasWordmark(ctx, 128, 332, 54, '#ffffff', '#ffffff', 'center');

  return finalizeTexture(canvas);
}

/**
 * Signature Orange Tower cladding grid + official symbol + `itenas` + Sarjana/Magister subtext.
 * Sized 640x768 (aspect ~0.833) to match the cantilevered upper orange panel (9.24m x 11.2m)
 * with 1:1 undistorted square ACP panels and official logo geometry.
 */
export function createOfficialOrangeTowerTexture(): THREE.CanvasTexture {
  const W = 640;
  const H = 768;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#ec6222');
  grad.addColorStop(0.55, '#df5418');
  grad.addColorStop(1, '#c44512');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(30, 12, 4, 0.34)';
  ctx.lineWidth = 3;
  const grid = 80;
  for (let x = 0; x <= W; x += grid) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += grid) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  const spotGrad = ctx.createRadialGradient(W * 0.5, 130, 20, W * 0.5, 250, 340);
  spotGrad.addColorStop(0, 'rgba(255, 236, 200, 0.24)');
  spotGrad.addColorStop(1, 'rgba(255, 236, 200, 0)');
  ctx.fillStyle = spotGrad;
  ctx.fillRect(0, 0, W, 540);

  // Official white symbol on orange background
  drawOfficialItenasSymbol(ctx, W * 0.5, 205, 86, '#ffffff', '#df5418', '#ffffff');

  // Official white `itenas` wordmark
  drawOfficialItenasWordmark(ctx, W * 0.5 + 3, 368, 126, 'rgba(15, 18, 24, 0.35)', 'rgba(15, 18, 24, 0.35)', 'center');
  drawOfficialItenasWordmark(ctx, W * 0.5, 364, 126, '#ffffff', '#ffffff', 'center');

  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.fillRect(120, 446, W - 240, 3);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 26px "Space Grotesk", Arial, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('PROGRAM SARJANA', W * 0.5, 498);
  ctx.fillText('PROGRAM MAGISTER', W * 0.5, 540);

  ctx.font = '500 24px "Space Grotesk", Arial, sans-serif';
  ctx.fillStyle = 'rgba(248, 250, 252, 0.95)';
  ctx.fillText('Institut Teknologi Nasional', W * 0.5, 598);

  return finalizeTexture(canvas);
}

/**
 * Glowing rooftop sign on Elektro: dark slate backing + official symbol + `itenas` with orange `i` dot.
 */
export function createOfficialRooftopSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#121824';
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = '#e85a1c';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 152);

  drawOfficialItenasSymbol(ctx, 84, 80, 44, '#f97316', '#ffffff', '#121824');
  drawOfficialItenasWordmark(ctx, 152, 82, 84, '#f8fafc', '#f97316', 'left');

  return finalizeTexture(canvas);
}

/**
 * Glowing white rooftop tower cube on Masjid Itenas with official diamond-circle-triangle symbol & wordmark.
 */
export function createOfficialMasjidTowerLogoTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#e85a1c';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 240);

  drawOfficialItenasSymbol(ctx, 128, 100, 62, '#18202c', '#ffffff', '#18202c');
  drawOfficialItenasWordmark(ctx, 128, 200, 52, '#18202c', '#f97316', 'center');

  return finalizeTexture(canvas);
}

/**
 * Rektorat Tall Orange Pylon: solid Itenas orange (#e85a1c) with black official diamond symbol & `itenas` at top.
 */
export function createRektoratOrangePylonTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e85a1c';
  ctx.fillRect(0, 0, 256, 1024);

  // Architectural horizontal cladding joints
  ctx.strokeStyle = 'rgba(28, 12, 4, 0.25)';
  ctx.lineWidth = 3;
  for (let y = 128; y < 1024; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Official black diamond + white circle + black upward triangle
  drawOfficialItenasSymbol(ctx, 128, 155, 68, '#141820', '#ffffff', '#141820');
  drawOfficialItenasWordmark(ctx, 128, 272, 56, '#141820', '#ffffff', 'center');

  ctx.font = '600 16px "Space Grotesk", Arial, sans-serif';
  ctx.fillStyle = '#141820';
  ctx.textAlign = 'center';
  ctx.fillText('Institut Teknologi Nasional', 128, 324);

  return finalizeTexture(canvas);
}

/**
 * Rektorat White Campus Directory Pylon listing official facilities.
 */
export function createRektoratWhiteDirectoryTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#eef2f6';
  ctx.fillRect(0, 0, 320, 1024);

  // Subtle top orange bar
  ctx.fillStyle = '#e85a1c';
  ctx.fillRect(0, 0, 320, 22);

  // Compact official wordmark header
  drawOfficialItenasWordmark(ctx, 32, 76, 44, '#18202c', '#f97316', 'left');
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(28, 118, 264, 3);

  const items = [
    'Bale Dayang Sumbi',
    'Science TechnoPark',
    'Student Centre',
    'Klinik',
    'Masjid',
    'BNI',
    'BCA',
  ];

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  items.forEach((label, idx) => {
    const y = 178 + idx * 82;
    // Small orange square directional bullet
    ctx.fillStyle = '#e85a1c';
    ctx.fillRect(30, y - 6, 12, 12);

    ctx.font = '600 24px "Space Grotesk", Arial, sans-serif';
    ctx.fillStyle = '#18202c';
    ctx.fillText(label, 56, y);

    ctx.fillStyle = 'rgba(100, 116, 139, 0.28)';
    ctx.fillRect(30, y + 36, 260, 2);
  });

  // Footer band
  ctx.fillStyle = '#18202c';
  ctx.fillRect(0, 964, 320, 60);
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillStyle = '#e2e8f0';
  ctx.textAlign = 'center';
  ctx.fillText('DIREKTORI KAMPUS', 160, 994);

  return finalizeTexture(canvas);
}

/**
 * Geometric perforated grey concrete roster (krawangan) pattern for Rektorat front facade.
 */
export function createConcreteRosterTexture(repeatX = 10, repeatY = 2): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#747e8e';
  ctx.fillRect(0, 0, 256, 256);

  const step = 64;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      // Deep shadow aperture inside each concrete roster block
      ctx.fillStyle = '#141923';
      ctx.fillRect(x + 10, y + 10, step - 20, step - 20);

      // Geometric diagonal concrete cross-breeze lattice inside aperture
      ctx.strokeStyle = '#8b95a5';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 10);
      ctx.lineTo(x + step - 10, y + step - 10);
      ctx.moveTo(x + step - 10, y + 10);
      ctx.lineTo(x + 10, y + step - 10);
      ctx.stroke();

      // Block mortar joint
      ctx.strokeStyle = 'rgba(20, 25, 35, 0.55)';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, step, step);
    }
  }

  return finalizeTexture(canvas, repeatX, repeatY);
}

/**
 * Illuminated blue-white ATM Center sign (`ATM BCA | BNI`) for Rektorat ground floor.
 */
export function createAtmSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0e4c92';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#0f6a73';
  ctx.fillRect(256, 0, 256, 128);

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(253, 14, 6, 100);

  ctx.font = '700 42px "Space Grotesk", Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ATM BCA', 128, 66);
  ctx.fillText('ATM BNI', 384, 66);

  return finalizeTexture(canvas);
}

/**
 * Red-and-white painted outer curb (kanstin merah-putih) along Jl. PH. H. Mustofa.
 */
export function createRedWhiteCurbTexture(repeatX = 42): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c82828';
  ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = '#e5ebf2';
  ctx.fillRect(128, 0, 128, 64);

  return finalizeTexture(canvas, repeatX, 1);
}
