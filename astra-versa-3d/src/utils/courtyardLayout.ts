// Single source of truth for the central courtyard alignment shared by
// TennisCourt.tsx and CentralParkingLot.tsx so all fences, curbs, stall lines,
// and parked vehicles remain mathematically parallel to the campus grid.

export const COURTYARD_ORIGIN: [number, number, number] = [-19.2, 0, 29.8];
export const COURTYARD_ROT_Y = -0.265; // ~ -15.18 deg matching TennisCourt & Cafetaria/Rektorat campus grid

export const TENNIS_COURT_WIDTH = 22.8; // local X span: [-11.4, +11.4]
export const TENNIS_COURT_LENGTH = 31.6; // local Z span: [-15.8, +15.8]

/**
 * Converts a local (lx, lz) point inside the shared courtyard frame into world (wx, wz).
 * Matches Three.js Y-axis rotation: x' = lx*cos(rotY) + lz*sin(rotY), z' = -lx*sin(rotY) + lz*cos(rotY).
 */
export function courtyardLocalToWorld(lx: number, lz: number): [number, number] {
  const c = Math.cos(COURTYARD_ROT_Y);
  const s = Math.sin(COURTYARD_ROT_Y);
  return [
    COURTYARD_ORIGIN[0] + lx * c + lz * s,
    COURTYARD_ORIGIN[2] - lx * s + lz * c,
  ];
}
