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
 * Gedung Teknik Mesin facade (3 floors):
 *  - Natural cream-grey-brown concrete plaster with crisp concrete pilasters between bays
 *  - Thin crisp horizontal Itenas orange corridor-edge strips at each floor slab
 *  - Natural night window distribution: ~35% randomly lit warm soft panes (#ffcf86 / #fde68a)
 *    via emissiveMap, ~65% dark night reflective glass (#111827 / #1e293b)
 */
export function createTeknikMesinFacadeTexture(): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const W = 1024;
  const H = 384;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = W;
  colCanvas.height = H;
  const ctx = colCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = W;
  emCanvas.height = H;
  const ectx = emCanvas.getContext('2d')!;

  // Warm cream-grey-brown architectural concrete plaster
  ctx.fillStyle = '#bfb6a8';
  ctx.fillRect(0, 0, W, H);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, W, H);

  // Subtle top concrete parapet shadow band (no oversized orange top block)
  ctx.fillStyle = '#7c828c';
  ctx.fillRect(0, 0, W, 10);

  const floors = 3;
  const floorH = (H - 10) / floors;
  const bays = 10;
  const bayW = W / bays;

  for (let f = 0; f < floors; f += 1) {
    const y0 = 10 + f * floorH;
    // Recessed corridor shadow + crisp thin horizontal Itenas orange floor-edge accent strip
    ctx.fillStyle = '#a39c90';
    ctx.fillRect(0, y0 + floorH - 22, W, 10);
    ctx.fillStyle = '#df581c';
    ctx.fillRect(0, y0 + floorH - 12, W, 8);
    ctx.fillStyle = '#5f6670';
    ctx.fillRect(0, y0 + floorH - 4, W, 4);

    for (let b = 0; b < bays; b += 1) {
      const x0 = b * bayW;
      // Vertical concrete structural column between window bays
      ctx.fillStyle = '#969ba3';
      ctx.fillRect(x0, y0, 14, floorH - 4);
      ctx.fillStyle = '#848992';
      ctx.fillRect(x0 + 12, y0, 2, floorH - 4);

      const wx = x0 + 20;
      const wy = y0 + 16;
      const ww = bayW - 28;
      const wh = floorH - 44;

      // Dark anodized aluminum window frame
      ctx.fillStyle = '#1d2430';
      ctx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);

      // Split each bay into 2 independent glass panes so ~35% of panes glow naturally at random
      const paneW = (ww - 4) * 0.5;
      for (let p = 0; p < 2; p += 1) {
        const px = wx + p * (paneW + 4);
        const seed = f * 37 + b * 53 + p * 19 + 11;
        const h = Math.sin(seed * 127.1) * 43758.5453;
        const r = h - Math.floor(h);
        const isLit = r > 0.65; // strictly ~35% lit, ~65% dark night glass

        if (isLit) {
          const isAmber = r > 0.79;
          const grad = ctx.createLinearGradient(px, wy, px, wy + wh);
          grad.addColorStop(0, isAmber ? '#ffcf86' : '#fde68a');
          grad.addColorStop(0.6, isAmber ? '#b98344' : '#b89f63');
          grad.addColorStop(1, '#5a4329');
          ctx.fillStyle = grad;
          ctx.fillRect(px, wy, paneW, wh);

          ectx.fillStyle = isAmber ? '#ffcf86' : '#fde68a';
          ectx.fillRect(px + 2, wy + 2, paneW - 4, wh - 4);
        } else {
          // Dark reflective night glass (#111827 -> #1e293b)
          const darkGrad = ctx.createLinearGradient(px, wy, px, wy + wh);
          darkGrad.addColorStop(0, '#1e293b');
          darkGrad.addColorStop(0.55, '#131c2b');
          darkGrad.addColorStop(1, '#111827');
          ctx.fillStyle = darkGrad;
          ctx.fillRect(px, wy, paneW, wh);
        }
      }

      // Crisp aluminum mullions (center vertical + transom horizontal)
      ctx.fillStyle = '#252f3d';
      ctx.fillRect(wx + paneW, wy, 4, wh);
      ctx.fillRect(wx, wy + wh * 0.58, ww, 3);
      ectx.fillStyle = '#000000';
      ectx.fillRect(wx + paneW, wy, 4, wh);
      ectx.fillRect(wx, wy + wh * 0.58, ww, 3);
    }
  }

  return {
    map: finalize(colCanvas),
    emissiveMap: finalize(emCanvas),
  };
}

/**
 * Long 4-floor campus corridor facade (way/120624410, directly facing WP-02 -> WP-03 turn):
 *  - Cream-grey-brown concrete plaster with crisp concrete pilasters between bays
 *  - Thin crisp horizontal Itenas orange corridor-edge strips at each floor slab (no thick orange roof box)
 *  - Natural night window distribution: ~35% randomly lit warm soft panes (#ffcf86 / #fde68a)
 *    via emissiveMap, ~65% dark reflective night glass (#111827 / #1e293b)
 */
export function createPerpustakaanFacadeTexture(): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const W = 1024;
  const H = 512;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = W;
  colCanvas.height = H;
  const ctx = colCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = W;
  emCanvas.height = H;
  const ectx = emCanvas.getContext('2d')!;

  ctx.fillStyle = '#c4bcb0';
  ctx.fillRect(0, 0, W, H);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, W, H);

  // Subtle top concrete parapet shadow reveal (no thick orange top block)
  ctx.fillStyle = '#7c828c';
  ctx.fillRect(0, 0, W, 10);

  const floors = 4;
  const floorH = (H - 10) / floors;
  const bays = 8;
  const bayW = W / bays;

  for (let f = 0; f < floors; f += 1) {
    const y0 = 10 + f * floorH;
    // Subtle slab shadow + crisp thin horizontal Itenas orange floor-edge strip
    ctx.fillStyle = '#a59e92';
    ctx.fillRect(0, y0 + floorH - 19, W, 8);
    ctx.fillStyle = '#df581c';
    ctx.fillRect(0, y0 + floorH - 11, W, 7);
    ctx.fillStyle = '#5f6670';
    ctx.fillRect(0, y0 + floorH - 4, W, 4);

    for (let b = 0; b < bays; b += 1) {
      const x0 = b * bayW;
      // Vertical concrete structural column between bays
      ctx.fillStyle = '#979ca5';
      ctx.fillRect(x0, y0, 14, floorH - 4);
      ctx.fillStyle = '#838992';
      ctx.fillRect(x0 + 12, y0, 2, floorH - 4);

      const wx = x0 + 20;
      const wy = y0 + 14;
      const ww = bayW - 28;
      const wh = floorH - 40;

      ctx.fillStyle = '#1c2430';
      ctx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);

      // Split each bay into 3 independent glass panes: ~35% softly lit warm, ~65% dark night glass
      const paneW = (ww - 6) / 3;
      for (let p = 0; p < 3; p += 1) {
        const px = wx + p * (paneW + 3);
        const seed = f * 41 + b * 29 + p * 17 + 13;
        const h = Math.sin(seed * 127.1) * 43758.5453;
        const r = h - Math.floor(h);
        const isLit = r > 0.65; // strictly ~35% lit, ~65% dark night glass

        if (isLit) {
          const isAmber = r > 0.8;
          const grad = ctx.createLinearGradient(px, wy, px, wy + wh);
          grad.addColorStop(0, isAmber ? '#ffcf86' : '#fde68a');
          grad.addColorStop(0.6, isAmber ? '#b78244' : '#b59d62');
          grad.addColorStop(1, '#584228');
          ctx.fillStyle = grad;
          ctx.fillRect(px, wy, paneW, wh);

          ectx.fillStyle = isAmber ? '#ffcf86' : '#fde68a';
          ectx.fillRect(px + 2, wy + 2, paneW - 4, wh - 4);
        } else {
          // Dark reflective night glass (#111827 -> #1e293b)
          const darkGrad = ctx.createLinearGradient(px, wy, px, wy + wh);
          darkGrad.addColorStop(0, '#1e293b');
          darkGrad.addColorStop(0.55, '#131c2b');
          darkGrad.addColorStop(1, '#111827');
          ctx.fillStyle = darkGrad;
          ctx.fillRect(px, wy, paneW, wh);
        }
      }

      // Vertical & transom aluminum mullions
      ctx.fillStyle = '#252f3d';
      ctx.fillRect(wx + paneW, wy, 3, wh);
      ctx.fillRect(wx + paneW * 2 + 3, wy, 3, wh);
      ctx.fillRect(wx, wy + wh * 0.6, ww, 3);
      ectx.fillStyle = '#000000';
      ectx.fillRect(wx + paneW, wy, 3, wh);
      ectx.fillRect(wx + paneW * 2 + 3, wy, 3, wh);
      ectx.fillRect(wx, wy + wh * 0.6, ww, 3);
    }
  }

  return {
    map: finalize(colCanvas),
    emissiveMap: finalize(emCanvas),
  };
}

/**
 * Exposed red-brick pillar texture for Teknik Mesin & UPT Perpustakaan roadside monuments.
 */
export function createExposedBrickTexture(): THREE.CanvasTexture {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4a3d38'; // mortar lines
  ctx.fillRect(0, 0, S, S);

  const rowH = 24;
  const colW = 64;
  const tones = ['#8c3c2c', '#7c3224', '#984432', '#6f2c20'];

  for (let row = 0; row * rowH < S; row += 1) {
    const offset = (row % 2) * (colW * 0.5);
    for (let col = -1; col * colW < S + colW; col += 1) {
      const bx = col * colW + offset;
      const by = row * rowH;
      ctx.fillStyle = tones[(row * 5 + Math.abs(col) * 3) % tones.length];
      ctx.fillRect(bx + 2, by + 2, colW - 4, rowH - 4);
    }
  }

  return finalize(canvas, 1, 2);
}

/**
 * Dark grey concrete roadside monument sign block (TEKNIK MESIN / UPT PERPUSTAKAAN).
 */
export function createMonumentSignTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const W = 512;
  const H = 192;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#252c38';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, W - 16, H - 16);

  ctx.fillStyle = '#e85a1c';
  ctx.fillRect(36, H - 28, W - 72, 6);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 42px "Space Grotesk", Arial, sans-serif';
  ctx.fillText(title, W * 0.5, 78);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(subtitle, W * 0.5, 128);

  return finalize(canvas);
}

/**
 * Student Center Itenas main cylindrical drum wrap texture (2048x512, openEnded cylinder with thetaStart = PI):
 *  - UV layout (left-to-right facing front +Z from road):
 *      u = 0.00..0.28 : rear/left transition into 3-floor left wing (light grey + orange vertical trim)
 *      u = 0.28..0.46 : upper-left vibrant Itenas orange (#f97316) + 2-tier curved dark glass windows below
 *      u = 0.46..0.64 : center-front light-grey architectural panel (#cbd5e1) with crisp upright white
 *                       "STUDENT CENTRE" + official Itenas diamond symbol + "itenas" wordmark on upper wall
 *      u = 0.64..0.82 : front-right vibrant Itenas orange (#f97316) flanking the protruding yellow accent box
 *      u = 0.82..1.00 : rear curved concrete & subtle dark ventilation louvers
 *  - emissiveMap lights ONLY the crisp signage softly + ~35% warm interior window panes (~65% dark night glass)
 */
export function createStudentCentreTowerTexture(): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const W = 2048;
  const H = 512;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = W;
  colCanvas.height = H;
  const ctx = colCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = W;
  emCanvas.height = H;
  const ectx = emCanvas.getContext('2d')!;

  // Base light architectural grey panel (#cbd5e1)
  ctx.fillStyle = '#c5cdd8';
  ctx.fillRect(0, 0, W, H);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, W, H);

  // Two-tone vertical color blocking matching sc.jpg:
  // 1) Vibrant Itenas orange (#f97316) on upper-left arc (u = 0.24..0.46)
  const leftOrangeX = Math.round(W * 0.24);
  const leftOrangeW = Math.round(W * 0.22);
  ctx.fillStyle = '#f97316';
  ctx.fillRect(leftOrangeX, 0, leftOrangeW, Math.round(H * 0.44));
  // Narrow orange vertical framing strip down left edge
  ctx.fillRect(leftOrangeX, 0, Math.round(W * 0.03), H);

  // 2) Vibrant Itenas orange (#f97316) band across top-front header behind white STUDENT CENTRE lettering
  //    blending cleanly into the vertical light-grey center-front panel below (sc.jpg signature look)
  const centerX = Math.round(W * 0.46);
  const centerW = Math.round(W * 0.19);
  ctx.fillStyle = '#e86117';
  ctx.fillRect(centerX, 0, centerW, Math.round(H * 0.36));

  // Clean vertical light-grey architectural cladding panel across center-front mid/lower section
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(centerX, Math.round(H * 0.36), centerW, H - Math.round(H * 0.36));

  // 3) Vibrant Itenas orange (#f97316) right edge band (u = 0.65..0.80)
  const rightOrangeX = Math.round(W * 0.65);
  const rightOrangeW = Math.round(W * 0.15);
  ctx.fillStyle = '#f97316';
  ctx.fillRect(rightOrangeX, 0, rightOrangeW, H);

  // Subtle ACP cladding seams across the whole cylinder
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.lineWidth = 2;
  for (let y = 64; y < H; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  for (let x = 0; x < W; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }

  // Dark horizontal parapet reveal along very top edge
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, W, 12);

  // 2-tier curved dark-framed glass windows below the upper-left orange band (u = 0.28..0.455)
  const winStartX = Math.round(W * 0.28);
  const winEndX = Math.round(W * 0.455);
  const winCols = 6;
  const colStep = (winEndX - winStartX) / winCols;
  const tierYs = [Math.round(H * 0.46), Math.round(H * 0.7)];
  const tierH = Math.round(H * 0.19);

  for (let t = 0; t < tierYs.length; t += 1) {
    const wy = tierYs[t];
    // Thin concrete spandrel divider between window tiers
    ctx.fillStyle = '#64748b';
    ctx.fillRect(winStartX - 6, wy - 8, winEndX - winStartX + 12, 8);

    for (let c = 0; c < winCols; c += 1) {
      const wx = winStartX + c * colStep + 5;
      const ww = colStep - 10;

      // Dark anodized aluminum frame
      ctx.fillStyle = '#1b2432';
      ctx.fillRect(wx - 3, wy - 3, ww + 6, tierH + 6);

      // 2 glass panes per bay: ~38% softly lit warm, ~62% dark night reflective glass
      const paneW = (ww - 4) * 0.5;
      for (let p = 0; p < 2; p += 1) {
        const px = wx + p * (paneW + 4);
        const h = Math.sin((t * 31 + c * 47 + p * 19 + 5) * 127.1) * 43758.5453;
        const r = h - Math.floor(h);
        const isLit = r > 0.62;

        if (isLit) {
          const grad = ctx.createLinearGradient(px, wy, px, wy + tierH);
          grad.addColorStop(0, '#ffcf86');
          grad.addColorStop(0.65, '#b68344');
          grad.addColorStop(1, '#584126');
          ctx.fillStyle = grad;
          ctx.fillRect(px, wy, paneW, tierH);

          ectx.fillStyle = '#ffcf86';
          ectx.fillRect(px + 2, wy + 2, paneW - 4, tierH - 4);
        } else {
          const darkGrad = ctx.createLinearGradient(px, wy, px, wy + tierH);
          darkGrad.addColorStop(0, '#1e293b');
          darkGrad.addColorStop(0.55, '#131c2b');
          darkGrad.addColorStop(1, '#0f172a');
          ctx.fillStyle = darkGrad;
          ctx.fillRect(px, wy, paneW, tierH);
        }
      }

      // Mullions
      ctx.fillStyle = '#252f3d';
      ctx.fillRect(wx + paneW, wy, 4, tierH);
      ctx.fillRect(wx, wy + tierH * 0.56, ww, 3);
      ectx.fillStyle = '#000000';
      ectx.fillRect(wx + paneW, wy, 4, tierH);
      ectx.fillRect(wx, wy + tierH * 0.56, ww, 3);
    }
  }

  // Subtle vertical dark glass lobby slit on lower center-front light-grey panel
  const lobbyX = centerX + Math.round(centerW * 0.16);
  const lobbyW = Math.round(centerW * 0.68);
  const lobbyY = Math.round(H * 0.45);
  const lobbyH = Math.round(H * 0.42);
  ctx.fillStyle = '#1b2432';
  ctx.fillRect(lobbyX - 4, lobbyY - 4, lobbyW + 8, lobbyH + 8);
  const lCols = 4;
  const lStep = lobbyW / lCols;
  for (let c = 0; c < lCols; c += 1) {
    const px = lobbyX + c * lStep + 3;
    const pw = lStep - 6;
    const isLit = c === 1 || c === 2;
    if (isLit) {
      const grad = ctx.createLinearGradient(px, lobbyY, px, lobbyY + lobbyH);
      grad.addColorStop(0, '#1e293b');
      grad.addColorStop(0.5, '#6b5334');
      grad.addColorStop(1, '#cfa05c');
      ctx.fillStyle = grad;
      ctx.fillRect(px, lobbyY, pw, lobbyH);
      ectx.fillStyle = '#d4a35d';
      ectx.fillRect(px + 2, lobbyY + lobbyH * 0.45, pw - 4, lobbyH * 0.5);
    } else {
      ctx.fillStyle = '#131c2b';
      ctx.fillRect(px, lobbyY, pw, lobbyH);
    }
  }

  // Crisp Upright Curved Typography on Upper-Front Wall: "STUDENT CENTRE" + Official Itenas Symbol & Wordmark
  const signCx = centerX + centerW * 0.5;
  const drawSignage = (targetCtx: CanvasRenderingContext2D, isEmissive: boolean) => {
    targetCtx.save();
    targetCtx.textAlign = 'center';
    targetCtx.textBaseline = 'middle';
    targetCtx.fillStyle = isEmissive ? '#e2e8f0' : '#ffffff';
    targetCtx.font = '800 38px "Space Grotesk", Arial, sans-serif';
    targetCtx.fillText('STUDENT CENTRE', signCx, 72);

    // Subtle crisp divider hairline
    targetCtx.fillStyle = isEmissive ? 'rgba(226, 232, 240, 0.55)' : 'rgba(255, 255, 255, 0.85)';
    targetCtx.fillRect(signCx - 132, 102, 264, 2);

    // Official Itenas diamond symbol + geometric lowercase "itenas" wordmark directly beneath
    drawOfficialItenasSymbol(
      targetCtx,
      signCx - 64,
      138,
      20,
      isEmissive ? '#e2e8f0' : '#ffffff',
      isEmissive ? '#b85016' : '#e86117',
      isEmissive ? '#e2e8f0' : '#ffffff'
    );
    drawOfficialItenasWordmark(
      targetCtx,
      signCx - 34,
      140,
      38,
      isEmissive ? '#e2e8f0' : '#ffffff',
      isEmissive ? '#fde68a' : '#fef3c7',
      'left'
    );
    targetCtx.restore();
  };

  drawSignage(ctx, false);
  drawSignage(ectx, true);

  return {
    map: finalize(colCanvas),
    emissiveMap: finalize(emCanvas),
  };
}

/**
 * Student Center 3-floor left wing facade texture (1024x384):
 *  - Light architectural grey concrete (#bcc4cf)
 *  - Thin horizontal Itenas orange floor-edge strips (#f97316)
 *  - Dark roster/louver ventilation panels & recessed dark-framed windows (~35% warm lit)
 */
export function createStudentCentreWingTexture(): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const W = 1024;
  const H = 384;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = W;
  colCanvas.height = H;
  const ctx = colCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = W;
  emCanvas.height = H;
  const ectx = emCanvas.getContext('2d')!;

  ctx.fillStyle = '#bcc4cf';
  ctx.fillRect(0, 0, W, H);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, W, H);

  const floors = 3;
  const floorH = H / floors;
  const bays = 8;
  const bayW = W / bays;

  for (let f = 0; f < floors; f += 1) {
    const y0 = f * floorH;
    // Thin crisp horizontal orange floor accent line
    ctx.fillStyle = '#f97316';
    ctx.fillRect(0, y0 + floorH - 10, W, 6);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, y0 + floorH - 4, W, 4);

    for (let b = 0; b < bays; b += 1) {
      const x0 = b * bayW;
      // Vertical grey concrete column reveal
      ctx.fillStyle = '#9aa4b2';
      ctx.fillRect(x0, y0, 12, floorH - 4);

      const wx = x0 + 18;
      const wy = y0 + 16;
      const ww = bayW - 26;
      const wh = floorH - 38;

      if ((b + f) % 3 === 0) {
        // Architectural dark concrete roster / horizontal louver screen panel
        ctx.fillStyle = '#252f3d';
        ctx.fillRect(wx, wy, ww, wh);
        ctx.fillStyle = '#475569';
        for (let ly = wy + 6; ly < wy + wh - 4; ly += 10) {
          ctx.fillRect(wx + 4, ly, ww - 8, 4);
        }
      } else {
        // Dark-framed window with ~35% softly lit warm panes
        ctx.fillStyle = '#1b2432';
        ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);

        const paneW = (ww - 4) * 0.5;
        for (let p = 0; p < 2; p += 1) {
          const px = wx + p * (paneW + 4);
          const h = Math.sin((f * 29 + b * 41 + p * 17 + 9) * 127.1) * 43758.5453;
          const r = h - Math.floor(h);
          if (r > 0.65) {
            const grad = ctx.createLinearGradient(px, wy, px, wy + wh);
            grad.addColorStop(0, '#ffcf86');
            grad.addColorStop(1, '#6a4b29');
            ctx.fillStyle = grad;
            ctx.fillRect(px, wy, paneW, wh);
            ectx.fillStyle = '#f5be70';
            ectx.fillRect(px + 2, wy + 2, paneW - 4, wh - 4);
          } else {
            ctx.fillStyle = '#131c2b';
            ctx.fillRect(px, wy, paneW, wh);
          }
        }

        ctx.fillStyle = '#273244';
        ctx.fillRect(wx + paneW, wy, 4, wh);
        ectx.fillStyle = '#000000';
        ectx.fillRect(wx + paneW, wy, 4, wh);
      }
    }
  }

  return {
    map: finalize(colCanvas),
    emissiveMap: finalize(emCanvas),
  };
}

/**
 * Crisp 1024x512 Lapangan Basket (Lapbas) surface texture faithful to lapbas_2.jpg:
 *  - Steel blue outer court apron & painted keys (#4a7396)
 *  - Slate grey main playing floor (#5b6470) with fine grain
 *  - Muted terracotta center & free-throw circles (#a85a52)
 *  - Crisp white basketball markings + subtle thin yellow-orange (#f59e0b) multipurpose lines
 */
export function createLapbasCourtTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // 1. Steel blue outer court perimeter apron (#4a7396)
  ctx.fillStyle = '#4a7396';
  ctx.fillRect(0, 0, W, H);

  // Playing court inner bounds
  const padX = 56;
  const padY = 44;
  const cw = W - padX * 2; // 912
  const ch = H - padY * 2; // 424
  const midX = W * 0.5;
  const midY = H * 0.5;

  // Main slate grey playing floor (#5b6470)
  ctx.fillStyle = '#5b6470';
  ctx.fillRect(padX, padY, cw, ch);

  // Fine surface acrylic grain across the whole court
  ctx.fillStyle = 'rgba(255, 255, 255, 0.032)';
  for (let y = 0; y < H; y += 6) {
    ctx.fillRect(0, y, W, 2);
  }
  ctx.fillStyle = 'rgba(15, 23, 42, 0.04)';
  for (let x = 0; x < W; x += 14) {
    ctx.fillRect(x, 0, 2, H);
  }

  // 2. Steel blue painted key / free-throw lanes at both ends (#4a7396)
  const keyW = 166;
  const keyH = 152;
  ctx.fillStyle = '#4a7396';
  ctx.fillRect(padX, midY - keyH * 0.5, keyW, keyH);
  ctx.fillRect(W - padX - keyW, midY - keyH * 0.5, keyW, keyH);

  // 3. Muted terracotta center jump circle & free-throw half-circles (#a85a52)
  ctx.fillStyle = '#a85a52';
  ctx.beginPath();
  ctx.arc(midX, midY, 58, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(padX + keyW, midY, 52, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.arc(W - padX - keyW, midY, 52, Math.PI * 0.5, Math.PI * 1.5);
  ctx.closePath();
  ctx.fill();

  // 4. Subtle thin yellow-orange (#f59e0b) multipurpose futsal/volleyball lines
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
  ctx.lineWidth = 3;
  ctx.strokeRect(padX + 22, padY + 34, cw - 44, ch - 68);
  // Futsal penalty arcs at both ends
  ctx.beginPath();
  ctx.arc(padX, midY, 108, -Math.PI * 0.44, Math.PI * 0.44);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W - padX, midY, 108, Math.PI * 0.56, Math.PI * 1.44);
  ctx.stroke();

  // 5. Crisp white basketball court lines
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 5;

  // Outer sidelines & baselines
  ctx.strokeRect(padX, padY, cw, ch);

  // Center half-court line & circle
  ctx.beginPath();
  ctx.moveTo(midX, padY);
  ctx.lineTo(midX, H - padY);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(midX, midY, 58, 0, Math.PI * 2);
  ctx.stroke();

  // Left & Right painted key outlines + free-throw circles
  ctx.strokeRect(padX, midY - keyH * 0.5, keyW, keyH);
  ctx.strokeRect(W - padX - keyW, midY - keyH * 0.5, keyW, keyH);

  ctx.beginPath();
  ctx.arc(padX + keyW, midY, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W - padX - keyW, midY, 52, 0, Math.PI * 2);
  ctx.stroke();

  // 3-Point Arcs + corner straight extensions (Left & Right)
  const threeR = 178;
  const cornerY = 26;
  ctx.beginPath();
  ctx.moveTo(padX, padY + cornerY);
  ctx.lineTo(padX + 64, padY + cornerY);
  ctx.arc(padX + 46, midY, threeR, -Math.acos(18 / threeR) + 0.08, Math.acos(18 / threeR) - 0.08);
  ctx.lineTo(padX, H - padY - cornerY);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(W - padX, padY + cornerY);
  ctx.lineTo(W - padX - 64, padY + cornerY);
  ctx.arc(
    W - padX - 46,
    midY,
    threeR,
    Math.PI - (Math.acos(18 / threeR) - 0.08),
    Math.PI + (Math.acos(18 / threeR) - 0.08)
  );
  ctx.lineTo(W - padX, H - padY - cornerY);
  ctx.stroke();

  // Small center jump dot
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(midX, midY, 7, 0, Math.PI * 2);
  ctx.fill();

  return finalize(canvas);
}

/**
 * Lightweight transparent diagonal chain-link wire mesh texture for Lapbas perimeter fencing
 * (replaces hundreds of cylinders with 4 single textured planes).
 */
export function createChainLinkFenceTexture(repeatX = 14, repeatY = 2): THREE.CanvasTexture {
  const S = 128;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, S, S);
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.72)';
  ctx.lineWidth = 3;

  const step = 32;
  for (let i = -S; i <= S * 2; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + S, S);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, S);
    ctx.lineTo(i + S, 0);
    ctx.stroke();
  }

  return finalize(canvas, repeatX, repeatY);
}

/**
 * WP-03 UPT Perpustakaan exterior facade (4 floors, 1024x512):
 *  - Clean white-cream concrete walls (#e5e4e0) with structural pilasters
 *  - Thin crisp horizontal Itenas orange strips (#f97316) at each floor slab
 *  - Wide framed rectangular glass windows with ~50% softly glowing warm study-hall panes
 *    (#fde68a / #ffcf86) via emissiveMap & ~50% dark reflective night glass (#111827 / #1e293b)
 */
export function createWp3LibraryFacadeTexture(): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const W = 1024;
  const H = 512;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = W;
  colCanvas.height = H;
  const ctx = colCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = W;
  emCanvas.height = H;
  const ectx = emCanvas.getContext('2d')!;

  // Clean bright architectural white-cream concrete plaster (#efeee9)
  ctx.fillStyle = '#efeee9';
  ctx.fillRect(0, 0, W, H);
  // Subtle ambient bounce on north-facing white-cream plaster so concrete never falls into dark shadow at night
  ectx.fillStyle = '#474540';
  ectx.fillRect(0, 0, W, H);

  // Subtle top orange roofline accent strip below dark roof parapet
  ctx.fillStyle = '#f97316';
  ctx.fillRect(0, 0, W, 9);
  ectx.fillStyle = '#5c2c0e';
  ectx.fillRect(0, 0, W, 9);

  const floors = 4;
  const floorH = (H - 9) / floors;
  const bays = 10;
  const bayW = W / bays;

  for (let f = 0; f < floors; f += 1) {
    const y0 = 9 + f * floorH;
    // Crisp floor reveal + thin horizontal Itenas orange floor-edge accent strip
    ctx.fillStyle = '#d4d2cb';
    ctx.fillRect(0, y0 + floorH - 14, W, 6);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(0, y0 + floorH - 8, W, 5);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, y0 + floorH - 3, W, 3);
    ectx.fillStyle = '#5c2c0e';
    ectx.fillRect(0, y0 + floorH - 8, W, 5);

    for (let b = 0; b < bays; b += 1) {
      const x0 = b * bayW;
      // Clean structural column reveal between window bays
      ctx.fillStyle = '#dfddd7';
      ctx.fillRect(x0, y0, 11, floorH - 3);

      const wx = x0 + 16;
      const wy = y0 + 14;
      const ww = bayW - 22;
      const wh = floorH - 34;

      // Light-outer / dark-inner crisp aluminum window frame
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
      ectx.fillStyle = '#000000';
      ectx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);

      // 2 panes per bay: ~45% softly lit warm study-hall yellow (#fde68a / #ffcf86), ~55% dark glass
      const paneW = (ww - 4) * 0.5;
      for (let p = 0; p < 2; p += 1) {
        const px = wx + p * (paneW + 4);
        const seed = f * 37 + b * 43 + p * 19 + 7;
        const h = Math.sin(seed * 127.1) * 43758.5453;
        const r = h - Math.floor(h);
        const isLit = r > 0.55; // ~45% softly lit study rooms

        if (isLit) {
          const isSoftYellow = r > 0.72;
          const grad = ctx.createLinearGradient(px, wy, px, wy + wh);
          grad.addColorStop(0, isSoftYellow ? '#fde68a' : '#ffcf86');
          grad.addColorStop(0.6, isSoftYellow ? '#c9ae66' : '#c4924e');
          grad.addColorStop(1, '#6e522d');
          ctx.fillStyle = grad;
          ctx.fillRect(px, wy, paneW, wh);

          ectx.fillStyle = isSoftYellow ? '#f5dc82' : '#f2be72';
          ectx.fillRect(px + 2, wy + 2, paneW - 4, wh - 4);
        } else {
          const darkGrad = ctx.createLinearGradient(px, wy, px, wy + wh);
          darkGrad.addColorStop(0, '#1e293b');
          darkGrad.addColorStop(0.55, '#131c2b');
          darkGrad.addColorStop(1, '#111827');
          ctx.fillStyle = darkGrad;
          ctx.fillRect(px, wy, paneW, wh);
        }
      }

      // Crisp aluminum mullions
      ctx.fillStyle = '#283446';
      ctx.fillRect(wx + paneW, wy, 4, wh);
      ctx.fillRect(wx, wy + wh * 0.62, ww, 3);
      ectx.fillStyle = '#000000';
      ectx.fillRect(wx + paneW, wy, 4, wh);
      ectx.fillRect(wx, wy + wh * 0.62, ww, 3);
    }
  }

  return {
    map: finalize(colCanvas),
    emissiveMap: finalize(emCanvas),
  };
}

/**
 * Iconic vibrant orange portal header sign: Official Itenas symbol + crisp white/silver "UPT. PERPUSTAKAAN"
 * (with subtle emissiveMap so it reads cleanly from the chase cam at night without bloom glare).
 */
export function createLibraryPortalSignTexture(): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const W = 1024;
  const H = 192;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = W;
  colCanvas.height = H;
  const ctx = colCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = W;
  emCanvas.height = H;
  const ectx = emCanvas.getContext('2d')!;

  // Vibrant Itenas orange fascia background
  ctx.fillStyle = '#f97316';
  ctx.fillRect(0, 0, W, H);
  // Subtle recessed architectural border trim
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, W - 20, H - 20);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, W, H);

  const drawHeader = (targetCtx: CanvasRenderingContext2D, isEmissive: boolean) => {
    targetCtx.save();
    drawOfficialItenasSymbol(
      targetCtx,
      118,
      H * 0.5,
      40,
      isEmissive ? '#e2e8f0' : '#ffffff',
      isEmissive ? '#c25712' : '#f97316',
      isEmissive ? '#e2e8f0' : '#ffffff'
    );
    targetCtx.textAlign = 'left';
    targetCtx.textBaseline = 'middle';
    targetCtx.fillStyle = isEmissive ? '#e2e8f0' : '#f8fafc';
    targetCtx.font = '800 66px "Space Grotesk", Arial, sans-serif';
    targetCtx.fillText('UPT. PERPUSTAKAAN', 184, H * 0.52);
    targetCtx.restore();
  };

  drawHeader(ctx, false);
  drawHeader(ectx, true);

  return {
    map: finalize(colCanvas),
    emissiveMap: finalize(emCanvas),
  };
}

/**
 * Lightweight alpha-tested climbing vine canopy texture (512x256) for the Perpustakaan pergola
 * (replaces hundreds of 3D leaf meshes with 1 single transparent PlaneGeometry).
 */
export function createVinePergolaTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, W, H);

  // Dark pergola lattice slats underneath foliage
  ctx.fillStyle = 'rgba(30, 41, 59, 0.92)';
  for (let x = 0; x < W; x += 32) {
    ctx.fillRect(x, 0, 5, H);
  }
  for (let y = 0; y < H; y += 42) {
    ctx.fillRect(0, y, W, 5);
  }

  // Organic layered dark-green climbing vine clusters with dappled sky gaps
  const greens = ['#113822', '#17492c', '#1e5a36', '#256940', '#143d25'];
  for (let i = 0; i < 340; i += 1) {
    const h1 = Math.sin((i * 19.3 + 3.1) * 127.1) * 43758.5453;
    const h2 = Math.sin((i * 31.7 + 7.4) * 269.5) * 43758.5453;
    const h3 = Math.sin((i * 47.1 + 1.9) * 419.2) * 43758.5453;
    const rx = (h1 - Math.floor(h1)) * W;
    const ry = (h2 - Math.floor(h2)) * H;
    const r = 8 + (h3 - Math.floor(h3)) * 15;

    ctx.fillStyle = greens[i % greens.length];
    ctx.beginPath();
    ctx.ellipse(rx, ry, r * 1.15, r * 0.78, (i % 6) * 0.52, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalize(canvas, 2, 1);
}

/**
 * Transparent dark-charcoal official Itenas diamond + "itenas" wordmark decal for Student Center white canopy edge.
 */
export function createCanopyLogoTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, W, H);
  drawOfficialItenasSymbol(ctx, 134, H * 0.5, 34, '#1e293b', '#f8fafc', '#1e293b');
  drawOfficialItenasWordmark(ctx, 186, H * 0.52, 66, '#1e293b', '#f97316', 'left');

  return finalize(canvas);
}

/**
 * Wall Climbing board texture (512x1024) faithful to Fasilitas-05-768x480.jpg:
 *  - Terracotta-orange base (#c2572a) with bold geometric warm-grey (#b8aea3) & navy-blue (#284c82)
 *    angular stripe motifs, panel seams, and colorful climbing holds
 */
export function createWallClimbingBoardTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Terracotta-orange climbing panel base
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#c85c2e');
  grad.addColorStop(0.5, '#b84f24');
  grad.addColorStop(1, '#a6441d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Geometric light warm-grey concrete-tone angular panels on right & upper-left (Fasilitas-05)
  ctx.fillStyle = '#b7ada2';
  ctx.beginPath();
  ctx.moveTo(W * 0.62, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W, H);
  ctx.lineTo(W * 0.56, H);
  ctx.lineTo(W * 0.76, H * 0.72);
  ctx.lineTo(W * 0.46, H * 0.44);
  ctx.lineTo(W * 0.72, H * 0.2);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(W * 0.3, 0);
  ctx.lineTo(W * 0.14, H * 0.24);
  ctx.lineTo(W * 0.36, H * 0.34);
  ctx.lineTo(0, H * 0.48);
  ctx.closePath();
  ctx.fill();

  // Bold geometric navy-blue (#284c82) zig-zag accent bands bordering the orange & grey panels
  ctx.strokeStyle = '#284c82';
  ctx.lineWidth = 24;
  ctx.lineJoin = 'miter';
  ctx.beginPath();
  ctx.moveTo(W * 0.62, 0);
  ctx.lineTo(W * 0.72, H * 0.2);
  ctx.lineTo(W * 0.46, H * 0.44);
  ctx.lineTo(W * 0.76, H * 0.72);
  ctx.lineTo(W * 0.56, H);
  ctx.stroke();

  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(W * 0.3, 0);
  ctx.lineTo(W * 0.14, H * 0.24);
  ctx.lineTo(W * 0.36, H * 0.34);
  ctx.lineTo(0, H * 0.48);
  ctx.stroke();

  // Climbing panel grid joints
  ctx.strokeStyle = 'rgba(24, 18, 14, 0.32)';
  ctx.lineWidth = 3;
  for (let y = 0; y <= H; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  for (let x = 0; x <= W; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }

  // Deterministic colorful climbing holds (yellow, red, blue, green, white)
  const holdColors = ['#facc15', '#ef4444', '#38bdf8', '#22c55e', '#f8fafc', '#fb923c'];
  for (let i = 0; i < 110; i += 1) {
    const h1 = Math.sin((i * 23.7 + 1.3) * 127.1) * 43758.5453;
    const h2 = Math.sin((i * 41.3 + 5.9) * 269.5) * 43758.5453;
    const h3 = Math.sin((i * 17.9 + 2.7) * 419.2) * 43758.5453;
    const rx = 28 + (h1 - Math.floor(h1)) * (W - 56);
    const ry = 24 + (h2 - Math.floor(h2)) * (H - 48);
    const r = 6 + (h3 - Math.floor(h3)) * 8;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.beginPath();
    ctx.ellipse(rx + 2, ry + 3, r * 1.1, r * 0.78, (i % 5) * 0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = holdColors[i % holdColors.length];
    ctx.beginPath();
    ctx.ellipse(rx, ry, r * 1.05, r * 0.74, (i % 5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalize(canvas);
}

/**
 * Lightweight alpha-tested terracotta/rust red-orange steel truss lattice texture (#9a3412)
 * for Wall Climbing back tower facing Tribun & Lapbas (faithful to Fasilitas-08-768x480.jpg).
 */
export function createSteelTrussTexture(): THREE.CanvasTexture {
  const W = 256;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, W, H);
  ctx.strokeStyle = '#9a3412';
  ctx.lineWidth = 11;

  // Outer vertical chords
  ctx.strokeRect(12, 8, W - 24, H - 16);

  // Horizontal bays + diagonal X-bracing
  const bays = 6;
  const bayH = (H - 16) / bays;
  ctx.lineWidth = 8;
  for (let i = 0; i < bays; i += 1) {
    const y0 = 8 + i * bayH;
    const y1 = y0 + bayH;
    ctx.beginPath();
    ctx.moveTo(12, y0);
    ctx.lineTo(W - 12, y0);
    ctx.moveTo(12, y0);
    ctx.lineTo(W - 12, y1);
    ctx.moveTo(W - 12, y0);
    ctx.lineTo(12, y1);
    ctx.stroke();
  }

  return finalize(canvas);
}

/**
 * Klinik Itenas 2-floor modern glass grid facade (klinik.jpg, 1024x512):
 *  - Crisp white/light-grey aluminum grid frames (#e2e8f0)
 *  - Soft warm glowing interior rooms via emissiveMap
 *  - Signature diagonal bright yellow staircase railing (#facc15) visible behind right-side 2-story glass
 */
export function createKlinikFacadeTexture(): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const W = 1024;
  const H = 512;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = W;
  colCanvas.height = H;
  const ctx = colCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = W;
  emCanvas.height = H;
  const ectx = emCanvas.getContext('2d')!;

  // Warm interior glow glass base
  const glassGrad = ctx.createLinearGradient(0, 0, 0, H);
  glassGrad.addColorStop(0, '#364d68');
  glassGrad.addColorStop(0.42, '#5a6e7c');
  glassGrad.addColorStop(0.55, '#c4a678');
  glassGrad.addColorStop(1, '#786246');
  ctx.fillStyle = glassGrad;
  ctx.fillRect(0, 0, W, H);

  // Soft warm emissive illumination inside rooms
  const emGrad = ectx.createLinearGradient(0, 0, 0, H);
  emGrad.addColorStop(0, '#4f6278');
  emGrad.addColorStop(0.45, '#b89f72');
  emGrad.addColorStop(1, '#d4b47c');
  ectx.fillStyle = emGrad;
  ectx.fillRect(0, 0, W, H);

  // Interior stair flight + signature diagonal bright yellow staircase railing (#facc15) on right half
  const drawStair = (targetCtx: CanvasRenderingContext2D, isEmissive: boolean) => {
    targetCtx.save();
    targetCtx.strokeStyle = isEmissive ? '#52525b' : '#334155';
    targetCtx.lineWidth = 22;
    targetCtx.beginPath();
    targetCtx.moveTo(W * 0.52, H * 0.92);
    targetCtx.lineTo(W * 0.88, H * 0.54);
    targetCtx.lineTo(W * 0.56, H * 0.24);
    targetCtx.stroke();

    // Signature bright yellow diagonal handrail matching klinik.jpg
    targetCtx.strokeStyle = isEmissive ? '#ca9e14' : '#facc15';
    targetCtx.lineWidth = 10;
    targetCtx.beginPath();
    targetCtx.moveTo(W * 0.52, H * 0.84);
    targetCtx.lineTo(W * 0.88, H * 0.46);
    targetCtx.lineTo(W * 0.56, H * 0.16);
    targetCtx.stroke();
    targetCtx.restore();
  };
  drawStair(ctx, false);
  drawStair(ectx, true);

  // Mid-floor concrete slab divider
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, H * 0.46, W, 38);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, H * 0.46, W, 38);

  // Crisp white/light-grey architectural glass grid mullions
  const drawGrid = (targetCtx: CanvasRenderingContext2D, color: string) => {
    targetCtx.fillStyle = color;
    targetCtx.fillRect(0, 0, W, 14);
    targetCtx.fillRect(0, H - 14, W, 14);
    for (let c = 0; c <= 6; c += 1) {
      targetCtx.fillRect((c * W) / 6 - 5, 0, 10, H);
    }
    for (const ry of [H * 0.16, H * 0.32, H * 0.66, H * 0.82]) {
      targetCtx.fillRect(0, ry - 4, W, 8);
    }
  };
  drawGrid(ctx, '#e2e8f0');
  drawGrid(ectx, '#000000');

  return {
    map: finalize(colCanvas),
    emissiveMap: finalize(emCanvas),
  };
}

/**
 * Dark charcoal "KLINIK ITENAS" architectural entrance signboard (512x128).
 */
export function createKlinikSignTexture(): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const W = 512;
  const H = 128;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = W;
  colCanvas.height = H;
  const ctx = colCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = W;
  emCanvas.height = H;
  const ectx = emCanvas.getContext('2d')!;

  ctx.fillStyle = '#1e242c';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(16, H - 14, W - 32, 4);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, W, H);

  for (const [targetCtx, color] of [
    [ctx, '#f8fafc'],
    [ectx, '#dbe4ee'],
  ] as const) {
    targetCtx.textAlign = 'center';
    targetCtx.textBaseline = 'middle';
    targetCtx.fillStyle = color;
    targetCtx.font = '800 44px "Space Grotesk", Arial, sans-serif';
    targetCtx.fillText('KLINIK ITENAS', W * 0.5, H * 0.48);
  }

  return {
    map: finalize(colCanvas),
    emissiveMap: finalize(emCanvas),
  };
}

/**
 * Muted night-toned colorful student graffiti mural texture (1024x128, roughness 0.9, zero emissive)
 * wrapping the low concrete perimeter wall of Lapangan Basket (faithful to lapbas_2.jpg).
 */
export function createLapbasGraffitiTexture(repeatX = 2): THREE.CanvasTexture {
  const W = 1024;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Weathered dark concrete wall background
  ctx.fillStyle = '#474e59';
  ctx.fillRect(0, 0, W, H);

  // Subtle concrete panel cracks & vertical seams
  ctx.fillStyle = '#39404a';
  for (let x = 0; x < W; x += 128) {
    ctx.fillRect(x, 0, 3, H);
  }

  // Muted colorful graffiti backdrop splashes (blue, yellow, muted orange-red, off-white)
  const splashes = [
    { x: 95, y: 66, rx: 86, ry: 42, c: '#2f658f' },
    { x: 240, y: 58, rx: 92, ry: 46, c: '#b8942a' },
    { x: 420, y: 68, rx: 110, ry: 44, c: '#35749e' },
    { x: 610, y: 60, rx: 98, ry: 46, c: '#a64d36' },
    { x: 780, y: 66, rx: 105, ry: 42, c: '#b5922e' },
    { x: 930, y: 62, rx: 78, ry: 40, c: '#336a91' },
  ];
  for (const sp of splashes) {
    ctx.fillStyle = sp.c;
    ctx.beginPath();
    ctx.ellipse(sp.x, sp.y, sp.rx, sp.ry, 0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bold stylized street-art throw-up lettering (dark charcoal fill + crisp off-white/yellow outlines)
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.font = '900 76px "Space Grotesk", Arial, sans-serif';
  const tags = [
    { txt: 'ITENAS', x: 54, y: 70, stroke: '#d6dce5', fill: '#181e27' },
    { txt: 'LAPBAS', x: 355, y: 72, stroke: '#d6b43c', fill: '#171d26' },
    { txt: 'BDG•04', x: 690, y: 68, stroke: '#d6dce5', fill: '#1a202b' },
  ];
  for (const t of tags) {
    ctx.lineWidth = 10;
    ctx.strokeStyle = t.stroke;
    ctx.strokeText(t.txt, t.x, t.y);
    ctx.fillStyle = t.fill;
    ctx.fillText(t.txt, t.x, t.y);
  }
  ctx.restore();

  // Subtle street-art accent drips & spray dots
  const dotColors = ['#d4b33f', '#cbd5e1', '#c75b39', '#4a88b5'];
  for (let i = 0; i < 64; i += 1) {
    const h1 = Math.sin((i * 19.7 + 2.1) * 127.1) * 43758.5453;
    const h2 = Math.sin((i * 37.3 + 4.5) * 269.5) * 43758.5453;
    const dx = (h1 - Math.floor(h1)) * W;
    const dy = 14 + (h2 - Math.floor(h2)) * (H - 28);
    ctx.fillStyle = dotColors[i % dotColors.length];
    ctx.fillRect(dx, dy, 6, 4);
  }

  return finalize(canvas, repeatX, 1);
}

/**
 * Lightweight transparent white mesh texture (128x128) for Lapbas futsal goals.
 */
export function createFutsalNetTexture(repeatX = 5, repeatY = 3): THREE.CanvasTexture {
  const S = 128;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, S, S);
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.82)';
  ctx.lineWidth = 4;

  const step = 32;
  for (let i = 0; i <= S; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, S);
    ctx.moveTo(0, i);
    ctx.lineTo(S, i);
    ctx.stroke();
  }

  return finalize(canvas, repeatX, repeatY);
}

/**
 * Semi-transparent glass basketball backboard texture (256x160) with crisp white perimeter border,
 * shooter target box, and subtle small "itenas" emblem matching lapbas_2.jpg.
 */
export function createBackboardTexture(): THREE.CanvasTexture {
  const W = 256;
  const H = 160;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(226, 232, 240, 0.28)';
  ctx.fillRect(0, 0, W, H);

  // Crisp white outer border
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, W - 10, H - 10);

  // Inner shooter target square
  const bx = W * 0.5 - 38;
  const by = H - 72;
  ctx.lineWidth = 6;
  ctx.strokeRect(bx, by, 76, 56);

  // Small official Itenas diamond symbol inside target square
  drawOfficialItenasSymbol(ctx, W * 0.5, by + 28, 16, '#1e293b', '#f8fafc', '#1e293b');

  // Subtle small "itenas" caption above shooter box
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
  ctx.font = '700 14px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('itenas', W * 0.5, 34);

  return finalize(canvas);
}

/**
 * Clean outdoor Volleyball Court texture (1024x512):
 *  - Slate-grey concrete apron border (#525b68)
 *  - Warm tan-concrete playing surface (#a69b8d) matching klinik.jpg courtyard tone
 *  - Crisp white boundary, center line, and 3-meter attack lines
 */
export function createVolleyballCourtTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Outer concrete courtyard border
  ctx.fillStyle = '#525b68';
  ctx.fillRect(0, 0, W, H);

  const padX = 72;
  const padY = 58;
  const cw = W - padX * 2;
  const ch = H - padY * 2;
  const midX = W * 0.5;

  // Main outdoor concrete/paving volleyball court playing area
  ctx.fillStyle = '#a69b8d';
  ctx.fillRect(padX, padY, cw, ch);

  // Subtle paving/concrete grain
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  for (let y = 0; y < H; y += 10) {
    ctx.fillRect(0, y, W, 2);
  }

  // Crisp white volleyball markings
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 6;
  ctx.strokeRect(padX, padY, cw, ch);

  // Center line
  ctx.beginPath();
  ctx.moveTo(midX, padY);
  ctx.lineTo(midX, H - padY);
  ctx.stroke();

  // 3-meter attack lines (1/3 of each half-court)
  const attackOff = cw / 6;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(midX - attackOff, padY);
  ctx.lineTo(midX - attackOff, H - padY);
  ctx.moveTo(midX + attackOff, padY);
  ctx.lineTo(midX + attackOff, H - padY);
  ctx.stroke();

  return finalize(canvas);
}

/**
 * Small crisp white/red roadside parking / no-entry sign texture for Klinik Itenas front curb (klinik.jpg).
 */
export function createParkingSignTexture(): THREE.CanvasTexture {
  const W = 128;
  const H = 192;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, W - 8, H - 8);

  // Red circle prohibition icon
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(W * 0.5, 62, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W * 0.5 - 24, 38);
  ctx.lineTo(W * 0.5 + 24, 86);
  ctx.stroke();

  // Red info footer strip
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(14, 122, W - 28, 46);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 18px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('PARKIR', W * 0.5, 146);

  return finalize(canvas);
}

/**
 * Dense lush green climbing vine wall texture (512x256, opaque flat plane, 60 FPS)
 * for the upper portion of the 2 outer boundary walls of Lapangan Basket (Fasilitas-08 / Fasilitas-05).
 */
export function createDenseVineWallTexture(repeatX = 3): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Deep shaded vine undergrowth base
  ctx.fillStyle = '#0e2c1a';
  ctx.fillRect(0, 0, W, H);

  // Dense layered organic leaf clusters in natural night-toned greens
  const greens = ['#143b22', '#1b4f2d', '#226137', '#2b7342', '#174427', '#2f7d47'];
  for (let i = 0; i < 680; i += 1) {
    const h1 = Math.sin((i * 19.3 + 2.7) * 127.1) * 43758.5453;
    const h2 = Math.sin((i * 33.7 + 6.1) * 269.5) * 43758.5453;
    const h3 = Math.sin((i * 47.9 + 1.4) * 419.2) * 43758.5453;
    const rx = (h1 - Math.floor(h1)) * W;
    const ry = (h2 - Math.floor(h2)) * H;
    const r = 7 + (h3 - Math.floor(h3)) * 13;

    ctx.fillStyle = greens[i % greens.length];
    ctx.beginPath();
    ctx.ellipse(rx, ry, r * 1.15, r * 0.82, (i % 7) * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle trailing vine shadows near bottom edge where vines drape over graffiti concrete wall
  const botGrad = ctx.createLinearGradient(0, H - 36, 0, H);
  botGrad.addColorStop(0, 'rgba(10, 26, 16, 0)');
  botGrad.addColorStop(1, 'rgba(10, 26, 16, 0.55)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, H - 36, W, 36);

  return finalize(canvas, repeatX, 1);
}
