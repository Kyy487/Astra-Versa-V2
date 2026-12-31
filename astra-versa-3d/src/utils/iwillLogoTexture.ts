import * as THREE from 'three';

// True natural aspect ratio of cropped public/textures/logo-iwill.png (116 x 83)
export const IWILL_LOGO_ASPECT = 116 / 83;

const LOGO_URL = '/textures/logo-iwill.png';
const TEX_W = 512;
const TEX_H = Math.round(TEX_W / IWILL_LOGO_ASPECT); // 366

let cachedCanvas: HTMLCanvasElement | null = null;
let cachedTexture: THREE.CanvasTexture | null = null;
let loadStarted = false;
let isLoaded = false;
const readyListeners = new Set<(canvas: HTMLCanvasElement) => void>();

function ensureInitialized(): {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
} {
  if (!cachedCanvas) {
    cachedCanvas = document.createElement('canvas');
    cachedCanvas.width = TEX_W;
    cachedCanvas.height = TEX_H;
  }
  if (!cachedTexture) {
    cachedTexture = new THREE.CanvasTexture(cachedCanvas);
    cachedTexture.colorSpace = THREE.SRGBColorSpace;
    cachedTexture.anisotropy = 8;
    cachedTexture.needsUpdate = true;
  }
  if (!loadStarted && typeof Image !== 'undefined') {
    loadStarted = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cachedCanvas || !cachedTexture) return;
      const ctx = cachedCanvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      ctx.clearRect(0, 0, TEX_W, TEX_H);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, TEX_W, TEX_H);

      // Defensive white-background removal (R > 235 && G > 235 && B > 235 -> alpha = 0)
      const imgData = ctx.getImageData(0, 0, TEX_W, TEX_H);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        if (r > 235 && g > 235 && b > 235) {
          data[i + 3] = 0;
        }
      }
      ctx.putImageData(imgData, 0, 0);

      cachedTexture.needsUpdate = true;
      isLoaded = true;
      readyListeners.forEach((cb) => cb(cachedCanvas!));
      readyListeners.clear();
    };
    img.src = LOGO_URL;
  }

  return { canvas: cachedCanvas, texture: cachedTexture };
}

/**
 * Returns the single cached, transparent THREE.CanvasTexture of the official Lab I-Will logo
 * (anisotropy = 8, sRGB, zero white background box). Re-used across all interior mounts.
 */
export function getIWillLogoTexture(): THREE.CanvasTexture {
  return ensureInitialized().texture;
}

/**
 * Invokes `callback` with the transparent Lab I-Will logo canvas once loaded (or immediately if cached).
 * Returns an unsubscribe cleanup function.
 */
export function onIWillLogoReady(callback: (canvas: HTMLCanvasElement) => void): () => void {
  const { canvas } = ensureInitialized();
  if (isLoaded) {
    callback(canvas);
    return () => {};
  }
  readyListeners.add(callback);
  return () => {
    readyListeners.delete(callback);
  };
}

/**
 * Transparent-background crisp wall lettering "LAB I-WILL" paired with its full official name
 * "Innovative Working-space Integrated Living Laboratory" to the right of the wall logo
 * above the main whiteboard (zero box background on the cream wall).
 */
export function createLabWallTitleTexture(): THREE.CanvasTexture {
  const W = 1300;
  const H = 250;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, W, H);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  // Primary bold architectural title: "LAB I-WILL"
  ctx.font = '800 102px "Space Grotesk", Arial, sans-serif';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.fillText('LAB I-WILL', 14, 78);
  ctx.fillStyle = '#141922';
  ctx.fillText('LAB I-WILL', 10, 74);

  // Subtle crimson accent bar matching the circuit red of the logo
  ctx.fillStyle = '#c8282f';
  ctx.fillRect(12, 134, 240, 7);

  // Official full name subtitle cleanly readable beneath the primary title
  ctx.font = '700 42px "Space Grotesk", Arial, sans-serif';
  ctx.fillStyle = '#1e293b';
  ctx.fillText('Innovative Working-space Integrated Living Laboratory', 12, 188);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}
