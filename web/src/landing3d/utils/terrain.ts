export const TERRAIN_OFFSET_Z = -180;

/**
 * Deterministic Bandung northern highland ridge topography in terrain-local coordinates (lx, lz).
 */
export function sampleTerrainHeight(lx: number, lz: number): number {
  const ridgeA = Math.sin(lx * 0.022 + 0.5) * Math.cos(lz * 0.019) * 14;
  const ridgeB = Math.sin((lx + lz) * 0.015) * 9.5;
  const micro = Math.cos(lx * 0.055 - lz * 0.048) * 3.2;
  const bowl = Math.max(0, 1 - (lx * lx + lz * lz) / (240 * 240));
  return (ridgeA + ridgeB + micro + 10) * (0.45 + 0.55 * bowl);
}
