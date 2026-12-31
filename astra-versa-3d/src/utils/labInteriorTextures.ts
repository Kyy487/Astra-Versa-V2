import * as THREE from 'three';
import { drawOfficialItenasSymbol, drawOfficialItenasWordmark } from './itenasTextures';
import { IWILL_LOGO_ASPECT, onIWillLogoReady } from './iwillLogoTexture';

export const LAB_INTERIOR_ORIGIN: [number, number, number] = [0, 320, 0];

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
 * Light grey-cream ceramic floor tiles (#e2e2dd) with subtle 0.6m x 0.6m grout grid.
 */
export function createLabFloorTileTexture(repeatX = 13.33, repeatY = 26.67): THREE.CanvasTexture {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e2e2dd';
  ctx.fillRect(0, 0, S, S);

  // Subtle tile surface ceramic sheen variation
  const grad = ctx.createLinearGradient(0, 0, S, S);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
  grad.addColorStop(1, 'rgba(180, 178, 170, 0.1)');
  ctx.fillStyle = grad;
  ctx.fillRect(4, 4, S - 8, S - 8);

  // Fine grout joints
  ctx.strokeStyle = '#bcbcb4';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, S - 4, S - 4);

  return finalize(canvas, repeatX, repeatY);
}

/**
 * Warm light-oak wood texture (#c89f6d) for the modular main research table & chair seats.
 */
export function createLightOakWoodTexture(repeatX = 4, repeatY = 1): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c89f6d';
  ctx.fillRect(0, 0, W, H);

  // Subtle woodgrain streaks
  let s = 4817;
  for (let i = 0; i < 65; i += 1) {
    s = (s * 16807) % 2147483647;
    const y = (s / 2147483647) * H;
    const h = 1.5 + (i % 4);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(120, 82, 40, 0.12)' : 'rgba(245, 224, 190, 0.1)';
    ctx.fillRect(0, y, W, h);
  }

  // Modular table seam dividers
  ctx.strokeStyle = 'rgba(72, 48, 22, 0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W * 0.5, 0);
  ctx.lineTo(W * 0.5, H);
  ctx.stroke();

  return finalize(canvas, repeatX, repeatY);
}

/**
 * Wide whiteboard with "LAB I-WILL" header and "DISCOVER IWILL" presentation projection
 * (drone diagram, waypoint notes, and research sketches).
 */
export function createLabWhiteboardTexture(): THREE.CanvasTexture {
  const W = 1280;
  const H = 480;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Clean matte whiteboard surface (slightly toned off-white to prevent glare)
  ctx.fillStyle = '#eef1f5';
  ctx.fillRect(0, 0, W, H);

  // Subtle marker grid lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1;
  for (let x = 40; x < W; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }

  // Top Header Strip: "LAB I-WILL | Innovative Working-space Integrated Living Laboratory"
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 42px "Space Grotesk", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LAB I-WILL', 40, 48);

  ctx.fillStyle = '#e85a1c';
  ctx.fillRect(272, 32, 6, 32);
  ctx.fillStyle = '#1e293b';
  ctx.font = '700 24px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('Innovative Working-space Integrated Living Laboratory', 294, 48);

  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(40, 82, W - 80, 3);

  // Left Whiteboard Notes (hand-drawn marker feel)
  ctx.fillStyle = '#1e3a8a';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('MISSION SPEC // ASTRA VERSA', 46, 126);

  ctx.fillStyle = '#334155';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  const notes = [
    '- Frame: Carbon X-Quad 650mm',
    '- FC: Pixhawk + Dual GPS RTK',
    '- Payload: 6-Cell Seed Dropper',
    '- Nav: WP-01 -> WP-04 Loop',
    '- Comms: 915MHz Telemetry Link',
  ];
  notes.forEach((line, idx) => {
    ctx.fillText(line, 46, 168 + idx * 34);
  });

  // Small marker waypoint sketch at bottom-left
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(60, 405);
  ctx.lineTo(140, 370);
  ctx.lineTo(235, 395);
  ctx.lineTo(315, 355);
  ctx.stroke();
  [
    [60, 405],
    [140, 370],
    [235, 395],
    [315, 355],
  ].forEach(([px, py], i) => {
    ctx.fillStyle = i === 2 ? '#e85a1c' : '#0284c7';
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  // Center-Right Projected Slide Area: "DISCOVER IWILL"
  const sx = 430;
  const sy = 104;
  const sw = 560;
  const sh = 336;
  const projGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
  projGrad.addColorStop(0, '#0c1628');
  projGrad.addColorStop(1, '#162847');
  ctx.fillStyle = projGrad;
  ctx.fillRect(sx, sy, sw, sh);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.strokeRect(sx, sy, sw, sh);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 36px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('DISCOVER IWILL', sx + 28, sy + 44);

  ctx.fillStyle = '#bae6fd';
  ctx.font = '600 13px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('Innovative Working-space Integrated Living Laboratory', sx + 28, sy + 74);

  ctx.fillStyle = '#f59e0b';
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText('UAV RESEARCH DIVISION // ASTRA VERSA', sx + 28, sy + 98);

  // Projected Quadcopter Top-Down Technical Blueprint Diagram
  const dcx = sx + 395;
  const dcy = sy + 205;
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(dcx - 84, dcy - 72);
  ctx.lineTo(dcx + 84, dcy + 72);
  ctx.moveTo(dcx + 84, dcy - 72);
  ctx.lineTo(dcx - 84, dcy + 72);
  ctx.stroke();

  // 4 Rotors
  [
    [-84, -72],
    [84, -72],
    [-84, 72],
    [84, 72],
  ].forEach(([ox, oy]) => {
    ctx.beginPath();
    ctx.arc(dcx + ox, dcy + oy, 38, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(dcx + ox, dcy + oy, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  // Central FC hub
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(dcx - 26, dcy - 34, 52, 68);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(dcx - 26, dcy - 34, 52, 68);

  // Bullet specs on left side of projection slide
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ['01. Airframe Carbon', '02. Waypoint Control', '03. Seed Dropper', '04. Telemetry Link'].forEach(
    (txt, idx) => {
      ctx.fillText(txt, sx + 28, sy + 146 + idx * 36);
    }
  );

  // Right whiteboard calibration equations/sketches
  ctx.fillStyle = '#dc2626';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText('PID TUNING', 1020, 134);
  ctx.fillStyle = '#334155';
  ctx.font = '500 17px "JetBrains Mono", monospace';
  ['Kp = 0.142', 'Ki = 0.088', 'Kd = 0.004', 'Hover Thr: 46%', 'Bat: 6S 22.2V'].forEach(
    (t, idx) => ctx.fillText(t, 1020, 176 + idx * 34)
  );

  // Whiteboard bottom marker tray shadow
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, H - 14, W, 14);

  const tex = finalize(canvas);

  // Composite the real official Lab I-Will logo onto the "DISCOVER IWILL" projection & header once loaded
  onIWillLogoReady((logoCanvas) => {
    // 1. Clean frosted badge top-right inside the "DISCOVER IWILL" projection slide
    const badgeH = 54;
    const badgeW = Math.round(badgeH * IWILL_LOGO_ASPECT);
    const bx = sx + sw - badgeW - 22;
    const by = sy + 18;
    ctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
    ctx.fillRect(bx - 8, by - 6, badgeW + 16, badgeH + 12);
    ctx.drawImage(logoCanvas, bx, by, badgeW, badgeH);

    // 2. Crisp mini emblem next to the whiteboard top-right corner
    const miniH = 44;
    const miniW = Math.round(miniH * IWILL_LOGO_ASPECT);
    ctx.drawImage(logoCanvas, W - miniW - 46, 24, miniW, miniH);

    tex.needsUpdate = true;
  });

  return tex;
}

/**
 * Large rolling flatscreen TV display showing live Astra Versa UAV Telemetry Dashboard
 * with the official Lab I-Will emblem integrated in the header standby panel.
 */
export function createTvTelemetryTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 288;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#09111e';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#142238';
  ctx.fillRect(0, 0, W, 50);
  ctx.fillStyle = '#f59e0b';
  ctx.font = '700 14px "JetBrains Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText('LAB I-WILL // ASTRA VERSA TELEMETRY', 16, 17);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 10.5px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('Innovative Working-space Integrated Living Laboratory', 16, 36);

  // Left radar map panel
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(16, 62, 236, 208);
  for (let r = 30; r <= 88; r += 29) {
    ctx.beginPath();
    ctx.arc(134, 163, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(64, 224);
  ctx.lineTo(116, 152);
  ctx.lineTo(168, 134);
  ctx.lineTo(212, 92);
  ctx.stroke();

  // Right telemetry bars
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 14px "JetBrains Mono", monospace';
  const metrics = [
    ['ALTITUDE', '42.4 M', 0.72, '#38bdf8'],
    ['AIRSPEED', '12.8 M/S', 0.64, '#f59e0b'],
    ['BATTERY', '88% 6S', 0.88, '#22c55e'],
    ['RSSI LINK', '-64 dBm', 0.81, '#38bdf8'],
  ] as const;

  metrics.forEach(([label, val, ratio, col], i) => {
    const y = 74 + i * 50;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(label, 270, y);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(val, 408, y);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(270, y + 14, 222, 10);
    ctx.fillStyle = col;
    ctx.fillRect(270, y + 14, 222 * ratio, 10);
  });

  const tex = finalize(canvas);

  // Composite the official Lab I-Will logo into a crisp white standby pill in the TV top-right & map corner
  onIWillLogoReady((logoCanvas) => {
    const lh = 26;
    const lw = Math.round(lh * IWILL_LOGO_ASPECT);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.95)';
    ctx.fillRect(W - lw - 18, 6, lw + 10, lh + 4);
    ctx.drawImage(logoCanvas, W - lw - 13, 8, lw, lh);

    // Subtle standby badge in lower-left of radar card
    const bh = 30;
    const bw = Math.round(bh * IWILL_LOGO_ASPECT);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
    ctx.fillRect(24, 228, bw + 10, bh + 6);
    ctx.drawImage(logoCanvas, 29, 231, bw, bh);

    tex.needsUpdate = true;
  });

  return tex;
}

/**
 * Laptop / monitor screen texture: 'map' (waypoint telemetry route) or 'code' (firmware IDE).
 */
export function createLaptopScreenTexture(mode: 'map' | 'code'): THREE.CanvasTexture {
  const W = 512;
  const H = 320;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  if (mode === 'map') {
    ctx.fillStyle = '#0b1423';
    ctx.fillRect(0, 0, W, H);
    // Contour grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    // Waypoint polyline
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(64, 248);
    ctx.lineTo(175, 168);
    ctx.lineTo(315, 128);
    ctx.lineTo(432, 74);
    ctx.stroke();
    [
      [64, 248, 'WP-01'],
      [175, 168, 'WP-02'],
      [315, 128, 'WP-03'],
      [432, 74, 'WP-04'],
    ].forEach(([px, py, lbl]) => {
      ctx.fillStyle = lbl === 'WP-03' ? '#f59e0b' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(px as number, py as number, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 14px "JetBrains Mono", monospace';
      ctx.fillText(lbl as string, (px as number) + 12, (py as number) + 4);
    });
  } else {
    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#161b22';
    ctx.fillRect(0, 0, 110, H);
    const colors = ['#7ee787', '#79c0ff', '#ffa657', '#d2a8ff', '#e2e8f0'];
    for (let row = 0; row < 16; row += 1) {
      const y = 24 + row * 17;
      const indent = (row % 4) * 18;
      ctx.fillStyle = colors[row % colors.length];
      ctx.fillRect(128 + indent, y, 70 + ((row * 53) % 190), 7);
      if (row % 3 === 0) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(18, y, 64, 6);
      }
    }
  }

  return finalize(canvas);
}

/**
 * Vertical motivational office decal strip mounted on the front entry pillar:
 * "TEAM WORK", "WE HAVE FUN IN THIS OFFICE", "WE RESPECT".
 */
export function createPillarDecalTexture(): THREE.CanvasTexture {
  const W = 256;
  const H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e5e1d8';
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Block 1: TEAM WORK
  ctx.fillStyle = '#1e293b';
  ctx.font = '800 38px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('TEAM', W * 0.5, 160);
  ctx.fillStyle = '#e85a1c';
  ctx.fillText('WORK', W * 0.5, 206);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(58, 258, W - 116, 3);

  // Block 2: WE HAVE FUN IN THIS OFFICE
  ctx.fillStyle = '#1e293b';
  ctx.font = '700 28px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('WE HAVE', W * 0.5, 360);
  ctx.fillStyle = '#0284c7';
  ctx.font = '800 44px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('FUN', W * 0.5, 412);
  ctx.fillStyle = '#334155';
  ctx.font = '700 24px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('IN THIS', W * 0.5, 460);
  ctx.fillText('OFFICE', W * 0.5, 494);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(58, 548, W - 116, 3);

  // Block 3: WE RESPECT
  ctx.fillStyle = '#1e293b';
  ctx.font = '700 28px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('WE', W * 0.5, 650);
  ctx.fillStyle = '#e85a1c';
  ctx.font = '800 36px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('RESPECT', W * 0.5, 698);

  return finalize(canvas);
}

/**
 * Framed technical UAV poster mounted on the front room side wall.
 */
export function createTechnicalPosterTexture(variant: 0 | 1): THREE.CanvasTexture {
  const W = 384;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = variant === 0 ? '#111c2e' : '#f8fafc';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#e85a1c';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px "Space Grotesk", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(variant === 0 ? 'UAV ARCHITECTURE' : 'LAB I-WILL SAFETY', W * 0.5, 28);

  // Diagram / graphic
  ctx.strokeStyle = variant === 0 ? '#38bdf8' : '#1e293b';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 92, W - 72, 220);

  if (variant === 0) {
    ctx.beginPath();
    ctx.moveTo(90, 145);
    ctx.lineTo(294, 260);
    ctx.moveTo(294, 145);
    ctx.lineTo(90, 260);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(192, 202, 54, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(192, 126);
    ctx.lineTo(256, 250);
    ctx.lineTo(128, 250);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = variant === 0 ? '#cbd5e1' : '#334155';
  for (let i = 0; i < 4; i += 1) {
    ctx.fillRect(42, 348 + i * 28, W - 84 - (i % 2) * 50, 10);
  }

  return finalize(canvas);
}

/**
 * Clean round analog wall clock face for the far wall above the whiteboard.
 */
export function createWallClockTexture(): THREE.CanvasTexture {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 10;
  ctx.stroke();

  // 12 hour ticks
  for (let i = 0; i < 12; i += 1) {
    const a = (i * Math.PI * 2) / 12;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = i % 3 === 0 ? 6 : 3;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90);
    ctx.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108);
    ctx.stroke();
  }

  // Hour & minute hands (10:10 crisp symmetry)
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(84, 96);
  ctx.stroke();

  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(184, 88);
  ctx.stroke();

  ctx.fillStyle = '#e85a1c';
  ctx.beginPath();
  ctx.arc(128, 128, 7, 0, Math.PI * 2);
  ctx.fill();

  return finalize(canvas);
}

/**
 * Bold blue standing PC monitor screen (#1565d8 -> #0d47a1) displaying "ASTRA VERSA"
 * in bold white lettering on the left and a crisp white quadcopter diagram in the center-right.
 */
export function createAstraVersaMonitorTexture(): THREE.CanvasTexture {
  const W = 640;
  const H = 360;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#1565d8');
  grad.addColorStop(1, '#0d47a1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle blueprint grid overlay
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 32; x < W; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 32; y < H; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Left bold white "ASTRA VERSA" title block
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 50px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('ASTRA', 36, 124);
  ctx.fillText('VERSA', 36, 178);

  ctx.fillStyle = '#facc15';
  ctx.fillRect(36, 214, 132, 4);

  ctx.fillStyle = 'rgba(226, 232, 240, 0.92)';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText('UAV RESEARCH UNIT', 36, 244);
  ctx.fillText('LAB I-WILL // ITENAS', 36, 268);

  // Center-right crisp white quadcopter silhouette/diagram
  const cx = 430;
  const cy = 180;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx - 94, cy - 78);
  ctx.lineTo(cx + 94, cy + 78);
  ctx.moveTo(cx + 94, cy - 78);
  ctx.lineTo(cx - 94, cy + 78);
  ctx.stroke();

  [
    [-94, -78],
    [94, -78],
    [-94, 78],
    [94, 78],
  ].forEach(([ox, oy]) => {
    ctx.beginPath();
    ctx.arc(cx + ox, cy + oy, 44, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx + ox, cy + oy, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  });

  // White drone center chassis & nose chevron
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 28, cy - 38, 56, 76);
  ctx.fillStyle = '#1565d8';
  ctx.fillRect(cx - 16, cy - 22, 32, 44);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 58);
  ctx.lineTo(cx - 14, cy - 42);
  ctx.lineTo(cx + 14, cy - 42);
  ctx.closePath();
  ctx.fill();

  return finalize(canvas);
}

/**
 * Framed documentation photo collage grid board (4 x 3 neat photos) for the front entry wall.
 */
export function createPhotoCollageBoardTexture(): THREE.CanvasTexture {
  const W = 640;
  const H = 448;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Clean off-white gallery backing board
  ctx.fillStyle = '#ece9e1';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#1e293b';
  ctx.font = '700 20px "Space Grotesk", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LAB I-WILL // DOCUMENTATION GALLERY', 28, 30);
  ctx.fillStyle = '#e85a1c';
  ctx.fillRect(28, 46, 120, 3);

  const cols = 4;
  const rows = 3;
  const padX = 28;
  const padTop = 64;
  const gap = 14;
  const cellW = (W - padX * 2 - gap * (cols - 1)) / cols;
  const cellH = (H - padTop - 24 - gap * (rows - 1)) / rows;

  const palettes: [string, string, string][] = [
    ['#1e3a5f', '#38bdf8', '#f8fafc'],
    ['#2b3445', '#e85a1c', '#fde68a'],
    ['#1d4234', '#4ade80', '#e2e8f0'],
    ['#334155', '#f59e0b', '#f8fafc'],
    ['#1e293b', '#60a5fa', '#cbd5e1'],
    ['#3f2b22', '#fb923c', '#fef3c7'],
  ];

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = padX + c * (cellW + gap);
      const y = padTop + r * (cellH + gap);
      const [bg, acc, hi] = palettes[(r * cols + c) % palettes.length];

      // White photo mat border
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 3, y - 3, cellW + 6, cellH + 6);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - 3, y - 3, cellW + 6, cellH + 6);

      // Stylized photo scene inside frame
      ctx.fillStyle = bg;
      ctx.fillRect(x, y, cellW, cellH);
      ctx.fillStyle = acc;
      ctx.fillRect(x, y + cellH * 0.62, cellW, cellH * 0.38);

      // Abstract silhouette (drone test / team workshop / schematic)
      ctx.fillStyle = hi;
      if ((r + c) % 2 === 0) {
        ctx.beginPath();
        ctx.arc(x + cellW * 0.5, y + cellH * 0.42, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(x + cellW * 0.22, y + cellH * 0.4, cellW * 0.56, 3);
      } else {
        ctx.fillRect(x + cellW * 0.18, y + cellH * 0.36, 16, 26);
        ctx.fillRect(x + cellW * 0.44, y + cellH * 0.3, 18, 32);
        ctx.fillRect(x + cellW * 0.7, y + cellH * 0.38, 16, 24);
      }
    }
  }

  return finalize(canvas);
}

/**
 * Opposite outer-corridor glass door decal displaying the official orange-yellow Itenas diamond emblem.
 */
export function createCorridorItenasGlassStickerTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 768;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Frosted bright corridor glass tint
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#dfe6ee');
  grad.addColorStop(1, '#c8d2de');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle horizontal frosted privacy band across middle
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillRect(0, 220, W, 300);

  // Official orange-yellow Itenas diamond symbol + wordmark
  drawOfficialItenasSymbol(ctx, W * 0.5, 330, 82, '#e85a1c', '#facc15', '#e85a1c');
  drawOfficialItenasWordmark(ctx, W * 0.5, 456, 74, '#1e293b', '#f97316', 'center');

  return finalize(canvas);
}

/**
 * Thin orange-and-white campus accent info board mounted on the left wall between front windows & main room.
 */
export function createOrangeWhiteWallInfoTexture(): THREE.CanvasTexture {
  const W = 384;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, W, H);

  // Bold Itenas orange header & left vertical accent bar
  ctx.fillStyle = '#e85a1c';
  ctx.fillRect(0, 0, W, 94);
  ctx.fillRect(0, 0, 18, H);

  drawOfficialItenasSymbol(ctx, 68, 47, 26, '#ffffff', '#e85a1c', '#ffffff');
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 26px "Space Grotesk", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('LAB I-WILL', 112, 30);
  ctx.font = '600 11px "Space Grotesk", Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillText('Innovative Working-space', 112, 54);
  ctx.fillText('Integrated Living Laboratory', 112, 70);

  // Clean structured info cards
  const blocks = [
    ['01 // AIRFRAME LAB', 'Assembly & Carbon Frame Testing'],
    ['02 // AVIONICS', 'Waypoint Telemetry & Sensor Cal'],
    ['03 // PAYLOAD', 'Rotary Seed Dropper Systems'],
    ['04 // FIELD OPS', 'Itenas Bandung Flight Division'],
  ];

  blocks.forEach(([title, desc], idx) => {
    const y = 136 + idx * 88;
    ctx.fillStyle = '#e85a1c';
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.fillText(title, 38, y);

    ctx.fillStyle = '#334155';
    ctx.font = '500 15px "Space Grotesk", Arial, sans-serif';
    ctx.fillText(desc, 38, y + 26);

    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(38, y + 52, W - 64, 2);
  });

  return finalize(canvas);
}
