import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Reference origin centered at Itenas Bandung campus
export const ORIGIN_LON = 107.6366;
export const ORIGIN_LAT = -6.8972;

export const LAB_IWILL_ID = 'way/120624409';
export const ORANGE_FACADE_ID = 'way/120624414'; // Teknik Elektro / Gedung Fasad Oranye
export const REKTORAT_ID = 'way/120624435'; // Rektorat Itenas (L-shape 2 floors)
export const GSG_ID = 'way/120624422'; // GSG Itenas
export const CAFETARIA_ID = 'way/547802063'; // Cafetaria Itenas
export const MASJID_ID = 'way/120625383'; // Masjid Itenas (2-floor modern square, override height 9.2m)
export const TEKNIK_MESIN_ID = 'way/120624431'; // Gedung Teknik Mesin Itenas (WP-02)
export const STUDENT_CENTER_ID = 'way/547802054'; // Student Center Itenas (Act 4 iconic silhouette)
export const PERPUSTAKAAN_ID = 'way/120624410'; // Corridor building (WP-02 -> WP-03)
export const WP3_LIBRARY_ID = 'way/120624440'; // UPT Perpustakaan exterior landmark at WP-03 (right corridor before Student Center)
export const KLINIK_ID = 'way/857929366'; // Klinik Itenas + Parking Gate
export const TRIBUN_ID = 'way/857929371'; // Former grey flat-roofed box north of Lapbas -> replaced with Tribun Penonton
export const BASKET_COURT_ID = 'way/1261353835'; // Lapangan Basket Itenas (WP-03 LAPBAS)
const SKIP_IDS = new Set(['way/1485872873']); // Duplicate Elektro building with height: "-"

const CUSTOM_LANDMARK_IDS = new Set([
  LAB_IWILL_ID,
  ORANGE_FACADE_ID,
  REKTORAT_ID,
  GSG_ID,
  CAFETARIA_ID,
  MASJID_ID,
  TEKNIK_MESIN_ID,
  STUDENT_CENTER_ID,
  PERPUSTAKAAN_ID,
  WP3_LIBRARY_ID,
  KLINIK_ID,
  TRIBUN_ID,
  BASKET_COURT_ID,
]);

const ACT4_CORRIDOR_ROAD_IDS = new Set([
  'way/906062461',
  'way/1302658822',
  'way/547802064',
]);

const METERS_PER_DEG_LAT = 110540;
const METERS_PER_DEG_LON = 111320 * Math.cos((ORIGIN_LAT * Math.PI) / 180);

export interface GeoJSONFeature {
  id?: string;
  properties?: Record<string, string | undefined>;
  geometry?: {
    type: string;
    coordinates?: unknown;
  };
}

export interface GeoJSONCollection {
  type?: string;
  features?: GeoJSONFeature[];
}

export interface OrientedBuildingBox {
  id: string;
  center: [number, number, number]; // [x, 0, z] ground center
  width: number; // local X span along front facade
  depth: number; // local Z span perpendicular to front facade
  height: number;
  rotY: number; // Three.js Y rotation so local +Z faces front target
}

export interface RooftopPropAnchor {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  rotY: number;
}

export interface AntennaAnchor {
  x: number;
  y: number;
  z: number;
  height: number;
}

export interface TreeInstance {
  x: number;
  z: number;
  scale: number;
  rotY: number;
}

export interface IconicLandmark {
  id: string;
  label: string;
  x: number;
  roofY: number;
  z: number;
  stemHeight: number;
  isPrimary?: boolean;
}

export interface BasketCourtInfo {
  geometry: THREE.BufferGeometry;
  center: THREE.Vector3;
  width: number;
  depth: number;
  topY: number;
}

export interface StreetlightAnchor {
  x: number;
  z: number;
  rotY: number;
}

export interface LabBuildingBounds {
  width: number;
  depth: number;
  minY: number;
  maxY: number;
}

export interface GateJunctionInfo {
  gateCenter: [number, number, number];
  plazaCenter: [number, number, number];
  roadAngleY: number; // Y rotation so local +Z faces Jl. PH. H. Mustofa (south)
  entranceDriveway: [number, number, number][];
}

export interface ParsedMapData {
  contextGeometry: THREE.BufferGeometry | null;
  itenasGeometry: THREE.BufferGeometry | null;
  labIWillGeometry: THREE.BufferGeometry | null;
  labIWillCenter: THREE.Vector3;
  labIWillRoofY: number;
  labIWillBounds: LabBuildingBounds;
  labIWillRadius: number;
  labIWillObb: OrientedBuildingBox | null;
  rektoratGeometry: THREE.BufferGeometry | null;
  rektoratObb: OrientedBuildingBox | null;
  orangeFacadeObb: OrientedBuildingBox | null;
  gsgObb: OrientedBuildingBox | null;
  cafetariaObb: OrientedBuildingBox | null;
  masjidObb: OrientedBuildingBox | null;
  teknikMesinObb: OrientedBuildingBox | null;
  studentCenterObb: OrientedBuildingBox | null;
  perpustakaanObb: OrientedBuildingBox | null;
  wp3LibraryObb: OrientedBuildingBox | null;
  klinikObb: OrientedBuildingBox | null;
  tribunObb: OrientedBuildingBox | null;
  basketCourtObb: OrientedBuildingBox | null;
  act4CorridorRoads: [number, number, number][][];
  gateInfo: GateJunctionInfo;
  basketCourt: BasketCourtInfo | null;
  hvacProps: RooftopPropAnchor[];
  antennaProps: AntennaAnchor[];
  treeInstances: TreeInstance[];
  streetlights: StreetlightAnchor[];
  iconicLandmarks: IconicLandmark[];
  mainRoadPositions: Float32Array;
  mainRoadPolylines: [number, number, number][][];
  mainRoadContinuousPath: [number, number, number][];
  mainRoadAsphaltGeometry: THREE.BufferGeometry | null;
  mainRoadMarkingsPositions: Float32Array;
  frontSidewalkPoints: [number, number, number][];
  minorRoadPositions: Float32Array;
  stats: {
    itenasCount: number;
    contextCount: number;
    trunkSegments: number;
    treeCount: number;
  };
}

export function projectCoord(lon: number, lat: number): [number, number] {
  const x = (lon - ORIGIN_LON) * METERS_PER_DEG_LON;
  const z = -(lat - ORIGIN_LAT) * METERS_PER_DEG_LAT; // North = -Z
  return [x, z];
}

export function worldToLatLon(x: number, z: number): { lat: number; lon: number } {
  const lon = ORIGIN_LON + x / METERS_PER_DEG_LON;
  const lat = ORIGIN_LAT - z / METERS_PER_DEG_LAT;
  return { lat, lon };
}

function deterministicUnit(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967295;
}

function getBuildingHeight(id: string, props: Record<string, string | undefined>): number {
  if (id === BASKET_COURT_ID) return 0.4;
  if (id === GSG_ID) return 11.4; // Tall 2-story auditorium volume for GSG Itenas
  if (id === MASJID_ID) return 9.2; // Override OSM levels=1 -> accurate 2-floor modern mosque (9.2m)
  if (id === REKTORAT_ID) return 8.5; // Accurate 2-floor Rektorat height (~8.5m)

  const levels = parseFloat(props['building:levels'] ?? '');
  if (!Number.isNaN(levels) && levels > 0) return levels * 3.8;

  const rawHeight = parseFloat(props.height ?? '');
  if (!Number.isNaN(rawHeight) && rawHeight > 0) return rawHeight;

  const jitter = deterministicUnit(id || props.name || 'fallback');
  if (props.building === 'university') {
    return 8.2 + jitter * 1.8;
  }
  return 5.5 + jitter * 3.2;
}

function isItenasBuilding(props: Record<string, string | undefined>): boolean {
  const name = (props.name || '').toLowerCase();
  return (
    props.building === 'university' ||
    name.includes('itenas') ||
    name.includes('kuliah umum')
  );
}

/**
 * Computes exact right-handed Oriented Bounding Box from a 2D projected polygon ring
 * aligned to either its longest edge (default) or its perpendicular axis (`alignFrontToShortEdge`),
 * with local +Z facing toward (faceTargetX, faceTargetZ).
 */
function computeOrientedBox(
  id: string,
  ring: [number, number][],
  height: number,
  faceTargetX: number,
  faceTargetZ: number,
  alignFrontToShortEdge = false
): OrientedBuildingBox | null {
  if (ring.length < 3) return null;

  // Find longest edge to define principal building axes
  let bestLenSq = -1;
  let ux = 1;
  let uz = 0;
  for (let i = 0; i < ring.length - 1; i += 1) {
    const dx = ring[i + 1][0] - ring[i][0];
    const dz = ring[i + 1][1] - ring[i][1];
    const lenSq = dx * dx + dz * dz;
    if (lenSq > bestLenSq) {
      bestLenSq = lenSq;
      const len = Math.sqrt(lenSq) || 1;
      ux = dx / len;
      uz = dz / len;
    }
  }

  // Approximate centroid to decide which normal points toward the facing target
  let avgX = 0;
  let avgZ = 0;
  const uniqueCount = ring.length > 1 ? ring.length - 1 : ring.length;
  for (let i = 0; i < uniqueCount; i += 1) {
    avgX += ring[i][0];
    avgZ += ring[i][1];
  }
  avgX /= uniqueCount;
  avgZ /= uniqueCount;

  // If alignFrontToShortEdge is true, front normal runs along the long axis (perpendicular to the short edge)
  let fzX = alignFrontToShortEdge ? ux : -uz;
  let fzZ = alignFrontToShortEdge ? uz : ux;
  const toTargetX = faceTargetX - avgX;
  const toTargetZ = faceTargetZ - avgZ;
  if (fzX * toTargetX + fzZ * toTargetZ < 0) {
    fzX = -fzX;
    fzZ = -fzZ;
  }

  // Three.js rotateY(rotY): local +Z = (sin(rotY), cos(rotY)), local +X = (cos(rotY), -sin(rotY))
  const rotY = Math.atan2(fzX, fzZ);
  const lxX = Math.cos(rotY);
  const lxZ = -Math.sin(rotY);

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (let i = 0; i < uniqueCount; i += 1) {
    const px = ring[i][0];
    const pz = ring[i][1];
    const projX = px * lxX + pz * lxZ;
    const projZ = px * fzX + pz * fzZ;
    if (projX < minX) minX = projX;
    if (projX > maxX) maxX = projX;
    if (projZ < minZ) minZ = projZ;
    if (projZ > maxZ) maxZ = projZ;
  }

  const midLocalX = (minX + maxX) * 0.5;
  const midLocalZ = (minZ + maxZ) * 0.5;
  const worldCenterX = midLocalX * lxX + midLocalZ * fzX;
  const worldCenterZ = midLocalX * lxZ + midLocalZ * fzZ;

  return {
    id,
    center: [worldCenterX, 0, worldCenterZ],
    width: Math.max(4, maxX - minX),
    depth: Math.max(4, maxZ - minZ),
    height,
    rotY,
  };
}

function resolveIconicLabel(
  id: string,
  rawName?: string
): { label: string; stemHeight: number; isPrimary?: boolean } | null {
  if (id === LAB_IWILL_ID) {
    return { label: 'Lab I-Will // Informatika', stemHeight: 15, isPrimary: true };
  }
  const name = (rawName || '').trim().toLowerCase();
  if (name === 'rektorat itenas') return { label: 'Rektorat Itenas', stemHeight: 10 };
  if (name === 'gsg itenas') return { label: 'GSG Itenas', stemHeight: 12 };
  if (name === 'upt perpustakaan itenas') return { label: 'UPT Perpustakaan Itenas', stemHeight: 9 };
  if (name === 'student center itenas') return { label: 'Student Center Itenas', stemHeight: 10 };
  return null;
}

function extrudePolygon(coords: number[][], height: number): THREE.BufferGeometry | null {
  if (coords.length < 3) return null;

  const shape = new THREE.Shape();
  for (let idx = 0; idx < coords.length; idx += 1) {
    const pair = coords[idx];
    if (!pair || pair.length < 2) continue;
    const [x, z] = projectCoord(pair[0], pair[1]);
    if (idx === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  }

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
  });

  geom.rotateX(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

interface PolygonFootprint {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  ring: [number, number][];
}

function pointInRing(px: number, pz: number, ring: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const xi = ring[i][0];
    const zi = ring[i][1];
    const xj = ring[j][0];
    const zj = ring[j][1];
    const intersect =
      zi > pz !== zj > pz && px < ((xj - xi) * (pz - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function distSqToSegment2D(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) {
    return (px - ax) * (px - ax) + (pz - az) * (pz - az);
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  const cx = ax + t * dx;
  const cz = az + t * dz;
  return (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
}

function isClearOfFootprints(
  px: number,
  pz: number,
  footprints: PolygonFootprint[],
  margin: number
): boolean {
  const marginSq = margin * margin;
  for (let i = 0; i < footprints.length; i += 1) {
    const fp = footprints[i];
    if (
      px < fp.minX - margin ||
      px > fp.maxX + margin ||
      pz < fp.minZ - margin ||
      pz > fp.maxZ + margin
    ) {
      continue;
    }
    if (pointInRing(px, pz, fp.ring)) return false;
    for (let k = 0; k < fp.ring.length - 1; k += 1) {
      const a = fp.ring[k];
      const b = fp.ring[k + 1];
      if (distSqToSegment2D(px, pz, a[0], a[1], b[0], b[1]) < marginSq) {
        return false;
      }
    }
  }
  return true;
}

function isClearOfRoads(
  px: number,
  pz: number,
  roadPolylines: [number, number, number][][],
  margin: number
): boolean {
  const marginSq = margin * margin;
  for (let i = 0; i < roadPolylines.length; i += 1) {
    const line = roadPolylines[i];
    for (let k = 0; k < line.length - 1; k += 1) {
      const a = line[k];
      const b = line[k + 1];
      if (distSqToSegment2D(px, pz, a[0], a[2], b[0], b[2]) < marginSq) {
        return false;
      }
    }
  }
  return true;
}

function stitchTrunkPolylines(polylines: [number, number, number][][]): [number, number, number][] {
  if (polylines.length === 0) return [];
  if (polylines.length === 1) return polylines[0];

  const remaining = polylines.map((p) => p.slice());
  remaining.sort((a, b) => {
    const minA = Math.min(a[0][0], a[a.length - 1][0]);
    const minB = Math.min(b[0][0], b[b.length - 1][0]);
    return minA - minB;
  });

  const merged = remaining.shift()!;
  if (merged[0][0] > merged[merged.length - 1][0]) {
    merged.reverse();
  }

  while (remaining.length > 0) {
    const tail = merged[merged.length - 1];
    let bestIdx = 0;
    let bestDist = Infinity;
    let reverseBest = false;

    for (let i = 0; i < remaining.length; i += 1) {
      const cand = remaining[i];
      const first = cand[0];
      const last = cand[cand.length - 1];
      const dFirst = (tail[0] - first[0]) ** 2 + (tail[2] - first[2]) ** 2;
      const dLast = (tail[0] - last[0]) ** 2 + (tail[2] - last[2]) ** 2;
      if (dFirst < bestDist) {
        bestDist = dFirst;
        bestIdx = i;
        reverseBest = false;
      }
      if (dLast < bestDist) {
        bestDist = dLast;
        bestIdx = i;
        reverseBest = true;
      }
    }

    const next = remaining.splice(bestIdx, 1)[0];
    if (reverseBest) next.reverse();
    const startIdx = bestDist < 25 ? 1 : 0;
    for (let k = startIdx; k < next.length; k += 1) {
      merged.push(next[k]);
    }
  }

  return merged;
}

function buildAsphaltRoadRibbon(
  continuousRoad: [number, number, number][],
  halfWidth = 7.4
): { asphaltGeometry: THREE.BufferGeometry | null; markingsPositions: Float32Array } {
  if (continuousRoad.length < 2) {
    return { asphaltGeometry: null, markingsPositions: new Float32Array(0) };
  }

  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const markings: number[] = [];
  const yAsphalt = 0.16;
  const yMark = 0.21;

  for (let i = 0; i < continuousRoad.length; i += 1) {
    const curr = continuousRoad[i];
    const prev = continuousRoad[Math.max(0, i - 1)];
    const next = continuousRoad[Math.min(continuousRoad.length - 1, i + 1)];
    const dx = next[0] - prev[0];
    const dz = next[2] - prev[2];
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;

    positions.push(curr[0] - nx * halfWidth, yAsphalt, curr[2] - nz * halfWidth);
    positions.push(curr[0] + nx * halfWidth, yAsphalt, curr[2] + nz * halfWidth);
    normals.push(0, 1, 0, 0, 1, 0);

    if (i < continuousRoad.length - 1) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2);
      indices.push(base + 1, base + 3, base + 2);

      const nxt = continuousRoad[i + 1];
      const segDx = nxt[0] - curr[0];
      const segDz = nxt[2] - curr[2];
      const segLen = Math.hypot(segDx, segDz);
      if (segLen > 0.5) {
        const snx = -segDz / segLen;
        const snz = segDx / segLen;
        const edgeOff = halfWidth - 0.55;
        // Outer white shoulder lines
        markings.push(
          curr[0] - snx * edgeOff, yMark, curr[2] - snz * edgeOff,
          nxt[0] - snx * edgeOff, yMark, nxt[2] - snz * edgeOff
        );
        markings.push(
          curr[0] + snx * edgeOff, yMark, curr[2] + snz * edgeOff,
          nxt[0] + snx * edgeOff, yMark, nxt[2] + snz * edgeOff
        );
        // Double solid median divider + 4-lane dashed dividers
        for (const medOff of [-0.18, 0.18]) {
          markings.push(
            curr[0] + snx * medOff, yMark, curr[2] + snz * medOff,
            nxt[0] + snx * medOff, yMark, nxt[2] + snz * medOff
          );
        }
        const dashStep = 7.5;
        const count = Math.max(1, Math.floor(segLen / dashStep));
        for (let d = 0; d < count; d += 1) {
          const t0 = d / count;
          const t1 = Math.min(1, (d + 0.45) / count);
          for (const laneOff of [-3.5, 3.5]) {
            markings.push(
              curr[0] + segDx * t0 + snx * laneOff, yMark, curr[2] + segDz * t0 + snz * laneOff,
              curr[0] + segDx * t1 + snx * laneOff, yMark, curr[2] + segDz * t1 + snz * laneOff
            );
          }
        }
      }
    }
  }

  const asphaltGeometry = new THREE.BufferGeometry();
  asphaltGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  asphaltGeometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  asphaltGeometry.setIndex(indices);

  return {
    asphaltGeometry,
    markingsPositions: new Float32Array(markings),
  };
}

function generateStreetlights(
  continuousRoad: [number, number, number][]
): StreetlightAnchor[] {
  const lights: StreetlightAnchor[] = [];
  if (continuousRoad.length < 2) return lights;

  let accum = 0;
  const spacing = 24;
  let stepIndex = 0;

  for (let i = 0; i < continuousRoad.length - 1; i += 1) {
    const a = continuousRoad[i];
    const b = continuousRoad[i + 1];
    const dx = b[0] - a[0];
    const dz = b[2] - a[2];
    const segLen = Math.hypot(dx, dz);
    if (segLen < 0.5) continue;

    // North side is (dz/len, -dx/len) since dx>0, dz>0 -> (0.23, -0.97)
    const northX = dz / segLen;
    const northZ = -dx / segLen;
    const roadYaw = Math.atan2(-dz, dx);
    let distAlong = spacing - accum;

    while (distAlong <= segLen) {
      const t = distAlong / segLen;
      const px = a[0] + dx * t;
      const pz = a[2] + dz * t;
      if (px >= -245 && px <= 335) {
        const side = stepIndex % 2 === 0 ? 1 : -1;
        // Skip blocking the exact Main Gate opening (-88..-72 on campus side)
        if (!(side === 1 && px > -92 && px < -68)) {
          lights.push({
            x: px + northX * 8.1 * side,
            z: pz + northZ * 8.1 * side,
            rotY: side === 1 ? roadYaw : roadYaw + Math.PI,
          });
        }
        stepIndex += 1;
      }
      distAlong += spacing;
    }

    accum = (accum + segLen) % spacing;
  }

  return lights;
}

function minDistAndSideToPath(
  px: number,
  pz: number,
  path: [number, number, number][]
): { dist: number; signedNorth: number } {
  let bestDist = Infinity;
  let bestSignedNorth = 0;

  for (let i = 0; i < path.length - 1; i += 1) {
    const a = path[i];
    const b = path[i + 1];
    const dx = b[0] - a[0];
    const dz = b[2] - a[2];
    const lenSq = dx * dx + dz * dz;
    if (lenSq < 0.0001) continue;
    const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[2]) * dz) / lenSq));
    const cx = a[0] + dx * t;
    const cz = a[2] + dz * t;
    const d = Math.hypot(px - cx, pz - cz);
    if (d < bestDist) {
      bestDist = d;
      const segLen = Math.sqrt(lenSq);
      // North normal along West->East trunk road is (+dz/len, -dx/len)
      const nx = dz / segLen;
      const nz = -dx / segLen;
      bestSignedNorth = (px - cx) * nx + (pz - cz) * nz;
    }
  }

  return { dist: bestDist, signedNorth: bestSignedNorth };
}

function generateTacticalTrees(
  footprints: PolygonFootprint[],
  trunkPolylines: [number, number, number][][],
  minorRoadPolylines: [number, number, number][][],
  mainRoadContinuousPath: [number, number, number][]
): TreeInstance[] {
  const trees: TreeInstance[] = [];
  const placed: [number, number][] = [];
  const minTreeSpacingSq = 7.4 * 7.4;

  const tryPlace = (x: number, z: number, seedKey: string, scaleBias = 1): boolean => {
    // Keep front campus frontage corridor (Elektro, "It's A Good Start", Main Gate, Plaza, Rektorat Roster)
    // unobstructed from Jl. PH. H. Mustofa camera sweep while retaining trees further west/east
    if (x > -138 && x < 24 && z > 66 && z < 138) return false;
    // Keep opposite south Bandung shophouse strip & south sidewalk clear (OppositeShophouses places dedicated shade trees)
    if (x > -192 && x < 102 && mainRoadContinuousPath.length >= 2) {
      const roadCheck = minDistAndSideToPath(x, z, mainRoadContinuousPath);
      if (roadCheck.signedNorth < 0 && roadCheck.dist < 23.0) return false;
    }
    // Keep GSG west front parking apron clean for fan palms
    if (x > 2 && x < 24 && z > -6 && z < 32) return false;
    // Keep Elektro front & west motorcycle parking yard clear of random trees
    if (x > -136 && x < -74 && z > 44 && z < 92) return false;
    // Keep Central Parking Lot Block 1 (west of Cafetaria), Block 2 (west of Tennis Court), Pocket B (way/547802069), and Tennis Court clear of random trees
    if (x > -44 && x < -18 && z > -28 && z < 12) return false;
    if (x > -96 && x < -56 && z > 2 && z < 28) return false;
    if (x > -48 && x < -4 && z > 8 && z < 50) return false;
    // Keep Gedung 2 (Informatika / Lab I-Will) perimeter & East/South-East monument plaza clear of random trees
    if (x > 72 && x < 118 && z > -10 && z < 26) return false;

    if (!isClearOfFootprints(x, z, footprints, 4.0)) return false;
    if (!isClearOfRoads(x, z, trunkPolylines, 9.2)) return false;
    if (!isClearOfRoads(x, z, minorRoadPolylines, 3.6)) return false;

    for (let i = 0; i < placed.length; i += 1) {
      const dx = placed[i][0] - x;
      const dz = placed[i][1] - z;
      if (dx * dx + dz * dz < minTreeSpacingSq) return false;
    }

    placed.push([x, z]);
    const rScale = deterministicUnit(`${seedKey}-s`);
    const rRot = deterministicUnit(`${seedKey}-r`);
    trees.push({
      x,
      z,
      scale: (0.78 + rScale * 0.56) * scaleBias,
      rotY: rRot * Math.PI * 2,
    });
    return true;
  };

  // 1. Avenue trees along both sides of Jl. PH. H. Mustofa
  for (let pIdx = 0; pIdx < trunkPolylines.length; pIdx += 1) {
    const line = trunkPolylines[pIdx];
    for (let i = 0; i < line.length - 1; i += 1) {
      const a = line[i];
      const b = line[i + 1];
      const dx = b[0] - a[0];
      const dz = b[2] - a[2];
      const segLen = Math.hypot(dx, dz);
      if (segLen < 8) continue;
      const nx = -dz / segLen;
      const nz = dx / segLen;
      const steps = Math.max(1, Math.floor(segLen / 19));

      for (let s = 0; s < steps; s += 1) {
        const t = (s + 0.5) / steps;
        const bx = a[0] + dx * t;
        const bz = a[2] + dz * t;
        if (bx < -250 || bx > 320) continue;

        for (const side of [-1, 1]) {
          const offset = 10.6 + deterministicUnit(`av-${pIdx}-${i}-${s}-${side}`) * 3.5;
          tryPlace(
            bx + nx * offset * side,
            bz + nz * offset * side,
            `av-${pIdx}-${i}-${s}-${side}`,
            1.05
          );
        }
      }
    }
  }

  // 2. Campus courtyards & surrounding neighborhood greenspace
  const targetCount = 136;
  for (let idx = 0; idx < 950 && trees.length < targetCount; idx += 1) {
    const u = deterministicUnit(`yard-x-${idx}`);
    const v = deterministicUnit(`yard-z-${idx}`);
    const x = -210 + u * 400;
    const z = -175 + v * 335;
    tryPlace(x, z, `yard-${idx}`, 0.96);
  }

  return trees;
}

export function parseItenasGeoJSON(geojson: GeoJSONCollection): ParsedMapData {
  const contextGeoms: THREE.BufferGeometry[] = [];
  const itenasGeoms: THREE.BufferGeometry[] = [];
  let labIWillGeometry: THREE.BufferGeometry | null = null;
  const labIWillCenter = new THREE.Vector3(91.7, 7.6, 5.9);
  let labIWillRoofY = 15.2;
  let labIWillBounds: LabBuildingBounds = { width: 29, depth: 25, minY: 0, maxY: 15.2 };
  let labIWillRadius = 18;
  let labIWillObb: OrientedBuildingBox | null = null;

  let rektoratGeometry: THREE.BufferGeometry | null = null;
  let rektoratObb: OrientedBuildingBox | null = null;
  let orangeFacadeObb: OrientedBuildingBox | null = null;
  let gsgObb: OrientedBuildingBox | null = null;
  let cafetariaObb: OrientedBuildingBox | null = null;
  let masjidObb: OrientedBuildingBox | null = null;
  let teknikMesinObb: OrientedBuildingBox | null = null;
  let studentCenterObb: OrientedBuildingBox | null = null;
  let perpustakaanObb: OrientedBuildingBox | null = null;
  let wp3LibraryObb: OrientedBuildingBox | null = null;
  let klinikObb: OrientedBuildingBox | null = null;
  let tribunObb: OrientedBuildingBox | null = null;
  let basketCourtObb: OrientedBuildingBox | null = null;
  let basketCourt: BasketCourtInfo | null = null;

  const footprints: PolygonFootprint[] = [];
  const hvacProps: RooftopPropAnchor[] = [];
  const antennaProps: AntennaAnchor[] = [];
  const iconicLandmarks: IconicLandmark[] = [];
  const seenLandmarkLabels = new Set<string>();

  const mainRoads: number[] = [];
  const mainRoadPolylines: [number, number, number][][] = [];
  const minorRoads: number[] = [];
  const minorRoadPolylines: [number, number, number][][] = [];
  const entranceDriveway: [number, number, number][] = [];
  const act4CorridorRoads: [number, number, number][][] = [];
  let trunkSegments = 0;

  // Pass 1: Extract Roads (LineString) FIRST so building setback checks know exact Jl. PH. H. Mustofa centerline
  for (const feature of geojson.features || []) {
    const props = feature.properties || {};
    const id = feature.id || props['@id'] || '';
    const geom = feature.geometry;
    if (!geom || SKIP_IDS.has(id)) continue;

    if (geom.type === 'LineString' && props.highway && Array.isArray(geom.coordinates)) {
      const isTrunk = props.highway === 'trunk';
      const target = isTrunk ? mainRoads : minorRoads;
      const y = isTrunk ? 0.42 : 0.2;
      const pts = geom.coordinates as number[][];
      const polyline: [number, number, number][] = [];

      for (let i = 0; i < pts.length; i += 1) {
        const p = pts[i];
        if (!p || p.length < 2) continue;
        const [x, z] = projectCoord(p[0], p[1]);
        polyline.push([x, y, z]);
        if (i < pts.length - 1) {
          const p2 = pts[i + 1];
          if (!p2 || p2.length < 2) continue;
          const [x2, z2] = projectCoord(p2[0], p2[1]);
          target.push(x, y, z, x2, y, z2);
          if (isTrunk) trunkSegments += 1;
        }
      }

      if (id === 'way/287441194' && polyline.length >= 2) {
        for (const pt of polyline) {
          entranceDriveway.push([pt[0], 0.19, pt[2]]);
        }
      }
      if (ACT4_CORRIDOR_ROAD_IDS.has(id) && polyline.length >= 2) {
        act4CorridorRoads.push(polyline.map((pt) => [pt[0], 0.02, pt[2]]));
      }

      if (polyline.length >= 2) {
        if (isTrunk) mainRoadPolylines.push(polyline);
        else minorRoadPolylines.push(polyline);
      }
    }
  }

  const mainRoadContinuousPath = stitchTrunkPolylines(mainRoadPolylines);

  // Pass 2: Extract Buildings (Polygon) with strict road-corridor setback & south shophouse zone clearance
  for (const feature of geojson.features || []) {
    const props = feature.properties || {};
    const id = feature.id || props['@id'] || '';
    const geom = feature.geometry;
    if (!geom || SKIP_IDS.has(id)) continue;

    if (geom.type === 'Polygon' && props.building && Array.isArray(geom.coordinates)) {
      const rings = geom.coordinates as number[][][];
      const outerRing = rings[0] || [];
      if (outerRing.length < 3) continue;

      const projectedRing: [number, number][] = [];
      let minX = Infinity;
      let maxX = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;

      for (let i = 0; i < outerRing.length; i += 1) {
        const pair = outerRing[i];
        if (!pair || pair.length < 2) continue;
        const [px, pz] = projectCoord(pair[0], pair[1]);
        projectedRing.push([px, pz]);
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (pz < minZ) minZ = pz;
        if (pz > maxZ) maxZ = pz;
      }

      const isContextCandidate = !isItenasBuilding(props) && !CUSTOM_LANDMARK_IDS.has(id);

      // Enforce strict road setback on generic surrounding OSM buildings so zero boxes invade
      // Jl. PH. H. Mustofa white edge lines, asphalt, sidewalks, or the opposite Bandung shophouse strip
      if (isContextCandidate && mainRoadContinuousPath.length >= 2) {
        let minRoadDist = Infinity;
        for (let i = 0; i < projectedRing.length; i += 1) {
          const a = projectedRing[i];
          const b = projectedRing[(i + 1) % projectedRing.length];
          const da = minDistAndSideToPath(a[0], a[1], mainRoadContinuousPath).dist;
          const dm = minDistAndSideToPath((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, mainRoadContinuousPath).dist;
          if (da < minRoadDist) minRoadDist = da;
          if (dm < minRoadDist) minRoadDist = dm;
        }
        const cx = (minX + maxX) * 0.5;
        const cz = (minZ + maxZ) * 0.5;
        const centerCheck = minDistAndSideToPath(cx, cz, mainRoadContinuousPath);
        if (centerCheck.dist < minRoadDist) minRoadDist = centerCheck.dist;

        // 1. Strict clearance from road + both sidewalks on all segments
        if (minRoadDist < 12.8) continue;

        // 2. Replace flat generic OSM boxes directly opposite Itenas (south strip) with custom Bandung shophouses
        if (cx >= -195 && cx <= 105 && centerCheck.signedNorth < 0 && minRoadDist < 23.5) {
          continue;
        }
      }

      footprints.push({ minX, maxX, minZ, maxZ, ring: projectedRing });

      const height = getBuildingHeight(id, props);
      const extruded = extrudePolygon(outerRing, height);
      if (!extruded) continue;

      extruded.computeBoundingBox();
      const bbox = extruded.boundingBox;
      const center = new THREE.Vector3();
      const size = new THREE.Vector3();
      if (bbox) {
        bbox.getCenter(center);
        bbox.getSize(size);
      }
      const roofY = bbox ? bbox.max.y : height;

      const landmarkMeta = resolveIconicLabel(id, props.name);
      if (landmarkMeta && !seenLandmarkLabels.has(landmarkMeta.label)) {
        seenLandmarkLabels.add(landmarkMeta.label);
        iconicLandmarks.push({
          id,
          label: landmarkMeta.label,
          x: center.x,
          roofY,
          z: center.z,
          stemHeight: landmarkMeta.stemHeight,
          isPrimary: landmarkMeta.isPrimary,
        });
      }

      if (id === BASKET_COURT_ID) {
        basketCourt = {
          geometry: extruded,
          center,
          width: size.x,
          depth: size.z,
          topY: roofY,
        };
        // Long court edge (~22.3m) aligned cleanly along local X, facing North-Northeast (-125, -95)
        basketCourtObb = computeOrientedBox(id, projectedRing, 0.4, -125, -95, false);
      } else if (id === LAB_IWILL_ID) {
        labIWillGeometry = extruded;
        labIWillCenter.copy(center);
        labIWillRoofY = roofY;
        labIWillBounds = {
          width: Math.max(12, size.x),
          depth: Math.max(12, size.z),
          minY: bbox ? bbox.min.y : 0,
          maxY: roofY,
        };
        labIWillRadius = Math.max(size.x, size.z) * 0.65;
        // Long facade (26.25m) faces South-Southwest toward inner campus courtyard (85, 65)
        labIWillObb = computeOrientedBox(id, projectedRing, height, 85, 65, false);
      } else if (id === ORANGE_FACADE_ID) {
        // Face south-southwest directly toward Jl. PH. H. Mustofa (-90, 120)
        orangeFacadeObb = computeOrientedBox(id, projectedRing, height, -90, 125);
        extruded.dispose();
      } else if (id === REKTORAT_ID) {
        rektoratGeometry = extruded;
        rektoratObb = computeOrientedBox(id, projectedRing, height, -40, 130);
      } else if (id === GSG_ID) {
        // Face West-Northwest (short ~37.5m West edge) directly toward open courtyard & Cafetaria (-8, -18)
        gsgObb = computeOrientedBox(id, projectedRing, height, -8, -18, true);
        extruded.dispose();
      } else if (id === CAFETARIA_ID) {
        // Face west toward internal campus avenue (-48, -18)
        cafetariaObb = computeOrientedBox(id, projectedRing, height, -52, -16);
        extruded.dispose();
      } else if (id === MASJID_ID) {
        // Face west-southwest toward open central courtyard (-10, 62), height overridden to 9.2m
        masjidObb = computeOrientedBox(id, projectedRing, 9.2, -10, 62);
        extruded.dispose();
      } else if (id === TEKNIK_MESIN_ID) {
        // Long West edge (~41m) faces directly West toward Act 4 corridor (40, -30)
        teknikMesinObb = computeOrientedBox(id, projectedRing, height, 40, -30, false);
        extruded.dispose();
      } else if (id === STUDENT_CENTER_ID) {
        // Iconic circular + rectangular complex facing South-Southeast toward way/547802064 (-90, -82)
        studentCenterObb = computeOrientedBox(id, projectedRing, height, -90, -82, false);
        extruded.dispose();
      } else if (id === PERPUSTAKAAN_ID) {
        // Long South facade (~48m) faces South directly toward Act 4 corridor (26, -45)
        perpustakaanObb = computeOrientedBox(id, projectedRing, height, 26, -45, false);
        extruded.dispose();
      } else if (id === WP3_LIBRARY_ID) {
        // WP-03 UPT Perpustakaan exterior on right corridor before Student Center, facing road (-45, -65)
        wp3LibraryObb = computeOrientedBox(id, projectedRing, height, -45, -65, true);
        extruded.dispose();
      } else if (id === KLINIK_ID) {
        // Klinik Itenas (2 floors, ~7.4m) facing East-Southeast toward road, SC & Volleyball Court
        klinikObb = computeOrientedBox(id, projectedRing, 7.4, -120, -98, false);
        extruded.dispose();
      } else if (id === TRIBUN_ID) {
        // Tribun Penonton replacing grey box directly north of Lapbas, facing NNW into Volleyball Court
        tribunObb = computeOrientedBox(id, projectedRing, 4.4, -145, -115, false);
        extruded.dispose();
      } else if (isItenasBuilding(props) && !CUSTOM_LANDMARK_IDS.has(id)) {
        itenasGeoms.push(extruded);

        if (props.building === 'university' && size.x >= 9 && size.z >= 9) {
          const hvacCount = size.x * size.z > 500 ? 3 : 2;
          for (let h = 0; h < hvacCount; h += 1) {
            const ox = (deterministicUnit(`${id}-hx-${h}`) - 0.5) * size.x * 0.44;
            const oz = (deterministicUnit(`${id}-hz-${h}`) - 0.5) * size.z * 0.44;
            const px = center.x + ox;
            const pz = center.z + oz;
            if (!pointInRing(px, pz, projectedRing)) continue;

            const sx = 1.6 + deterministicUnit(`${id}-hsx-${h}`) * 1.8;
            const sy = 0.85 + deterministicUnit(`${id}-hsy-${h}`) * 0.75;
            const sz = 1.4 + deterministicUnit(`${id}-hsz-${h}`) * 1.6;
            hvacProps.push({
              x: px,
              y: roofY + sy * 0.5,
              z: pz,
              sx,
              sy,
              sz,
              rotY: deterministicUnit(`${id}-hr-${h}`) * Math.PI * 0.5,
            });
          }

          if (roofY >= 10 && deterministicUnit(`${id}-ant`) > 0.35) {
            const ax = center.x + (deterministicUnit(`${id}-ax`) - 0.5) * size.x * 0.32;
            const az = center.z + (deterministicUnit(`${id}-az`) - 0.5) * size.z * 0.32;
            if (pointInRing(ax, az, projectedRing)) {
              antennaProps.push({
                x: ax,
                y: roofY,
                z: az,
                height: 3.4 + deterministicUnit(`${id}-ah`) * 3.2,
              });
            }
          }
        }
      } else {
        contextGeoms.push(extruded);
      }
    }
  }

  const mergedContext = contextGeoms.length > 0 ? mergeGeometries(contextGeoms, false) : null;
  const mergedItenas = itenasGeoms.length > 0 ? mergeGeometries(itenasGeoms, false) : null;

  for (const g of contextGeoms) g.dispose();
  for (const g of itenasGeoms) g.dispose();

  const { asphaltGeometry: mainRoadAsphaltGeometry, markingsPositions: mainRoadMarkingsPositions } =
    buildAsphaltRoadRibbon(mainRoadContinuousPath, 7.4);

  // Extract front campus sidewalk corridor points along Jl. PH. H. Mustofa (-165 <= x <= 90)
  const frontSidewalkPoints = mainRoadContinuousPath.filter(([x]) => x >= -178 && x <= 95);

  // Compute exact front gate & signage plaza orientation parallel to Jl. PH. H. Mustofa front edge
  const roadDirX = 53.25 - -143.41;
  const roadDirZ = 137.96 - 91.03;
  const roadLen = Math.hypot(roadDirX, roadDirZ) || 1;
  // Southward normal facing oncoming Jl. PH. H. Mustofa traffic: (-dz/len, +dx/len)
  const southNormX = -roadDirZ / roadLen;
  const southNormZ = roadDirX / roadLen;
  const roadAngleY = Math.atan2(southNormX, southNormZ);

  const gateInfo: GateJunctionInfo = {
    gateCenter: [-80.5, 0, 92.8],
    plazaCenter: [-56.0, 0, 96.8],
    roadAngleY,
    entranceDriveway:
      entranceDriveway.length >= 2
        ? [[-83.2, 0.19, 101.2], [-80.4, 0.19, 91.2], ...entranceDriveway]
        : [
            [-83.2, 0.19, 101.2],
            [-78.1, 0.19, 82.6],
            [-59.5, 0.19, 27.7],
            [-38.6, 0.19, -21.7],
          ],
  };

  const treeInstances = generateTacticalTrees(
    footprints,
    mainRoadPolylines,
    minorRoadPolylines,
    mainRoadContinuousPath
  );
  const streetlights = generateStreetlights(mainRoadContinuousPath);

  return {
    contextGeometry: mergedContext,
    itenasGeometry: mergedItenas,
    labIWillGeometry,
    labIWillCenter,
    labIWillRoofY,
    labIWillBounds,
    labIWillRadius,
    labIWillObb,
    rektoratGeometry,
    rektoratObb,
    orangeFacadeObb,
    gsgObb,
    cafetariaObb,
    masjidObb,
    teknikMesinObb,
    studentCenterObb,
    perpustakaanObb,
    wp3LibraryObb,
    klinikObb,
    tribunObb,
    basketCourtObb,
    act4CorridorRoads,
    gateInfo,
    basketCourt,
    hvacProps,
    antennaProps,
    treeInstances,
    streetlights,
    iconicLandmarks,
    mainRoadPositions: new Float32Array(mainRoads),
    mainRoadPolylines,
    mainRoadContinuousPath,
    mainRoadAsphaltGeometry,
    mainRoadMarkingsPositions,
    frontSidewalkPoints,
    minorRoadPositions: new Float32Array(minorRoads),
    stats: {
      itenasCount: itenasGeoms.length,
      contextCount: contextGeoms.length,
      trunkSegments,
      treeCount: treeInstances.length,
    },
  };
}
