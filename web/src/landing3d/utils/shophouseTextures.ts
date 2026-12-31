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

export type ShophouseVariant = 0 | 1 | 2;

/**
 * Generates 3 lightweight, realistic Bandung roadside shophouse/warung facade textures:
 *  - 0: Warung Makan & Kedai Kopi (warm cream plaster, warm lit glass & open shutter, 2nd-floor windows)
 *  - 1: Fotokopi & Print Mahasiswa (muted warm beige-grey, bright print-shop glass, 2nd-floor balcony)
 *  - 2: Toko ATK & Ruko (muted sandstone-terracotta plaster, rolling door + glass corner, framed windows)
 */
export function createShophouseFacadeTexture(
  variant: ShophouseVariant,
  floors: 1 | 2
): THREE.CanvasTexture {
  const W = 512;
  const H = floors === 2 ? 512 : 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const wallPalette: Record<ShophouseVariant, [string, string, string]> = {
    0: ['#524c44', '#3f3a34', '#705940'], // Warm muted cream-taupe plaster
    1: ['#474b52', '#373b42', '#5d6570'], // Cool-warm concrete beige-grey
    2: ['#57453c', '#45362f', '#755442'], // Muted sandstone / dull brick
  };
  const [wallMain, wallTrim, accentTrim] = wallPalette[variant];

  // Solid base plaster wall with subtle vertical weathering
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, wallMain);
  bg.addColorStop(1, wallTrim);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle horizontal concrete band & side pilasters
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.fillRect(0, 0, 22, H);
  ctx.fillRect(W - 22, 0, 22, H);

  const groundTop = floors === 2 ? 256 : 0;
  const groundH = H - groundTop;

  // ---- SECOND FLOOR (for 2-story ruko) ----
  if (floors === 2) {
    // Floor divider cornice ledge
    ctx.fillStyle = '#2d3138';
    ctx.fillRect(0, 244, W, 16);
    ctx.fillStyle = accentTrim;
    ctx.fillRect(0, 236, W, 8);

    // Proportional 2nd-floor windows (2 or 3 neat bays)
    const winCount = variant === 1 ? 3 : 2;
    const marginX = 58;
    const gap = 36;
    const winW = (W - marginX * 2 - gap * (winCount - 1)) / winCount;
    const winY = 66;
    const winH = 122;

    for (let i = 0; i < winCount; i += 1) {
      const wx = marginX + i * (winW + gap);
      // Outer window frame
      ctx.fillStyle = '#23272e';
      ctx.fillRect(wx - 6, winY - 6, winW + 12, winH + 12);

      // Softly lit or dim night interior glass
      const isWarmLit = (variant === 0 && i === 0) || (variant === 1 && i === 1);
      ctx.fillStyle = isWarmLit ? '#c69354' : '#1b222d';
      ctx.fillRect(wx, winY, winW, winH);

      if (isWarmLit) {
        const glow = ctx.createLinearGradient(wx, winY, wx, winY + winH);
        glow.addColorStop(0, 'rgba(255, 224, 172, 0.42)');
        glow.addColorStop(1, 'rgba(130, 82, 34, 0.2)');
        ctx.fillStyle = glow;
        ctx.fillRect(wx, winY, winW, winH);
      }

      // Window mullions (crossbar)
      ctx.fillStyle = '#2a303a';
      ctx.fillRect(wx + winW * 0.5 - 3, winY, 6, winH);
      ctx.fillRect(wx, winY + winH * 0.52, winW, 5);

      // Window sill
      ctx.fillStyle = '#6c665d';
      ctx.fillRect(wx - 10, winY + winH + 6, winW + 20, 8);
    }

    // Small exterior AC condenser box on variant 1
    if (variant === 1) {
      ctx.fillStyle = '#7b818a';
      ctx.fillRect(W - 88, 174, 54, 38);
      ctx.fillStyle = '#2b3038';
      ctx.beginPath();
      ctx.arc(W - 64, 193, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- GROUND FLOOR: ROLLING DOOR / WARM GLASS STOREFRONT ----
  const shopY = groundTop + 34;
  const shopH = groundH - 40;
  const shopX = 36;
  const shopW = W - 72;

  // Dark storefront perimeter frame
  ctx.fillStyle = '#1f242c';
  ctx.fillRect(shopX - 8, shopY - 8, shopW + 16, shopH + 8);

  if (variant === 0) {
    // Warung Makan & Kedai Kopi: warm illuminated glass front + counter silhouette
    const warmGrad = ctx.createLinearGradient(shopX, shopY, shopX, shopY + shopH);
    warmGrad.addColorStop(0, '#d89b52');
    warmGrad.addColorStop(0.55, '#9d6832');
    warmGrad.addColorStop(1, '#3b2919');
    ctx.fillStyle = warmGrad;
    ctx.fillRect(shopX, shopY, shopW, shopH);

    // Subtle interior counter & pendant lights
    ctx.fillStyle = 'rgba(26, 20, 16, 0.45)';
    ctx.fillRect(shopX + 12, shopY + shopH * 0.58, shopW - 24, shopH * 0.42);
    ctx.fillStyle = '#ffe5b4';
    ctx.fillRect(shopX + shopW * 0.28, shopY + 12, 34, 8);
    ctx.fillRect(shopX + shopW * 0.66, shopY + 12, 34, 8);

    // Glass storefront aluminum mullions
    ctx.fillStyle = '#242932';
    ctx.fillRect(shopX + shopW * 0.34, shopY, 7, shopH);
    ctx.fillRect(shopX + shopW * 0.68, shopY, 7, shopH);
    ctx.fillRect(shopX, shopY + shopH * 0.18, shopW, 6);
  } else if (variant === 1) {
    // Fotokopi & Percetakan: crisp warm-white interior glass + door + poster accents
    const printGrad = ctx.createLinearGradient(shopX, shopY, shopX, shopY + shopH);
    printGrad.addColorStop(0, '#c8ced6');
    printGrad.addColorStop(0.55, '#7e8896');
    printGrad.addColorStop(1, '#2f3640');
    ctx.fillStyle = printGrad;
    ctx.fillRect(shopX, shopY, shopW, shopH);

    // Left glass entrance + right showcase window
    ctx.fillStyle = '#1f252e';
    ctx.fillRect(shopX + shopW * 0.36, shopY, 8, shopH);
    ctx.fillRect(shopX + shopW * 0.72, shopY, 8, shopH);
    // Subtle yellow/blue copy-shop strip decal across glass
    ctx.fillStyle = 'rgba(217, 134, 38, 0.85)';
    ctx.fillRect(shopX + 8, shopY + shopH * 0.44, shopW * 0.34, 14);
    ctx.fillStyle = 'rgba(59, 130, 246, 0.75)';
    ctx.fillRect(shopX + shopW * 0.38, shopY + shopH * 0.44, shopW * 0.6, 14);
  } else {
    // Toko / Ruko: corrugated steel rolling door on left + warm glass display on right
    const rollW = shopW * 0.52;
    ctx.fillStyle = '#474e59';
    ctx.fillRect(shopX, shopY, rollW, shopH);
    ctx.fillStyle = '#333942';
    for (let ry = shopY + 6; ry < shopY + shopH; ry += 12) {
      ctx.fillRect(shopX, ry, rollW, 4);
    }

    // Warm lit corner display door on right half
    const dispX = shopX + rollW + 8;
    const dispW = shopW - rollW - 8;
    const dispGrad = ctx.createLinearGradient(dispX, shopY, dispX, shopY + shopH);
    dispGrad.addColorStop(0, '#c78c46');
    dispGrad.addColorStop(1, '#36271b');
    ctx.fillStyle = dispGrad;
    ctx.fillRect(dispX, shopY, dispW, shopH);
    ctx.fillStyle = '#242932';
    ctx.fillRect(dispX + dispW * 0.5, shopY, 6, shopH);
  }

  return finalize(canvas);
}

/**
 * Generates a small warm illuminated shop signboard texture (3 Bandung roadside variants).
 */
export function createShopSignTexture(variant: ShophouseVariant): THREE.CanvasTexture {
  const W = 512;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const styles: Record<ShophouseVariant, { bg: string; accent: string; title: string; sub: string }> = {
    0: {
      bg: '#2c1e16',
      accent: '#d97724',
      title: 'WARUNG NASI & KOPI',
      sub: 'KULINER PH. H. MUSTOFA',
    },
    1: {
      bg: '#1b2738',
      accent: '#eab308',
      title: 'FOTOKOPI & PRINT 24J',
      sub: 'JILID  •  SCAN  •  ATK',
    },
    2: {
      bg: '#29221e',
      accent: '#c2542d',
      title: 'TOKO ATK & MINIMARKET',
      sub: 'PERLENGKAPAN MAHASISWA',
    },
  };
  const st = styles[variant];

  ctx.fillStyle = st.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = st.accent;
  ctx.fillRect(0, 0, W, 12);
  ctx.fillRect(0, H - 10, W, 10);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f5efe6';
  ctx.font = '800 34px "Space Grotesk", Arial, sans-serif';
  ctx.fillText(st.title, W * 0.5, 52);

  ctx.fillStyle = '#d6cfc2';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(st.sub, W * 0.5, 92);

  return finalize(canvas);
}

/**
 * Subtle clay/slate pitched roof tile texture so shophouse roofs show genuine tile courses.
 */
export function createRoofTileTexture(baseHex: string): THREE.CanvasTexture {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);

  // Horizontal tile courses & subtle vertical overlaps
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  for (let y = 0; y < S; y += 24) {
    ctx.fillRect(0, y, S, 4);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  for (let x = 0; x < S; x += 28) {
    ctx.fillRect(x, 0, 3, S);
  }

  return finalize(canvas, 3, 2);
}

/**
 * Soft forward-tapering headlight ground projection pool for low-poly vehicles (zero pointLights).
 */
export function createHeadlightConeTexture(): THREE.CanvasTexture {
  const W = 128;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, W, H);
  // Dual headlamp beam cone fading smoothly along +V (forward)
  const grad = ctx.createRadialGradient(W * 0.5, H * 0.92, 6, W * 0.5, H * 0.42, H * 0.62);
  grad.addColorStop(0, 'rgba(255, 244, 214, 0.85)');
  grad.addColorStop(0.45, 'rgba(255, 236, 194, 0.35)');
  grad.addColorStop(1, 'rgba(255, 230, 180, 0)');

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(W * 0.34, H);
  ctx.lineTo(W * 0.66, H);
  ctx.lineTo(W * 0.98, 0);
  ctx.lineTo(W * 0.02, 0);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  return finalize(canvas);
}
