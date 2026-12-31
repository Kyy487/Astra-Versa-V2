import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { ParsedMapData } from '../../../utils/geojsonToThree';
import {
  ROAD_MARKING_CYCLE_M,
  createBlackWhiteCurbTexture,
  createCityLightPanelTexture,
  createConcreteSidewalkTexture,
  createLightPoolTexture,
  createNoParkingSignTexture,
  createOrangeWhiteCheckerStripTexture,
  createRoadMarkingTexture,
  createTactilePavingTexture,
} from '../../../utils/frontageTextures';
import { DelineatorSet } from './StreetFurniture';
import { CorridorTraffic } from './CorridorTraffic';

interface Props {
  mapData: ParsedMapData;
}

type Pt3 = [number, number, number];

interface FenceSegmentAnchor {
  x: number;
  z: number;
  rotY: number;
  length: number;
}

interface PlacedAnchor {
  x: number;
  z: number;
  rotY: number;
}

// Strict non-overlapping Y elevation hierarchy (zero coplanar z-fighting):
//   Campus base ground : -0.025 (ItenasCityLayer)
//   Main road asphalt  :  0.000
//   Campus driveway    :  0.015 (ItenasFrontGate)
//   Minor road lines   :  0.025
//   Sidewalk tiles     :  0.060 (cut completely open at Main Gate mouth)
//   Yellow tactile     :  0.075 (cut completely open at Main Gate mouth)
//   Plaza base slab    :  0.080 (ItenasFrontGate, behind sidewalk outer edge)
//   Black-white curb   :  0.095 (cut completely open at Main Gate mouth, with return end-caps)
const ROAD_Y = 0.0;
const SIDEWALK_Y = 0.06;
const TACTILE_Y = 0.075;
const CURB_TOP_Y = 0.095;

// Cross-section offsets from the Jl. PH. H. Mustofa centerline toward campus (north)
const ROAD_HALF_WIDTH = 7.4;
const SIDEWALK_INNER = 7.45;
const SIDEWALK_OUTER = 11.4;
const TACTILE_INNER = SIDEWALK_INNER + 0.65;
const TACTILE_OUTER = SIDEWALK_INNER + 1.02;
const FENCE_OFFSET = SIDEWALK_OUTER + 0.35;
const SIDEWALK_TILE_REPEAT_M = 4.6;
const CURB_STRIPE_CYCLE_M = 1.6; // 0.8m black + 0.8m white

// Exact gate mouth cutout in Gate-local X coordinates (between outer faces of Left & Right Gate Pillars at +/-7.2)
const GATE_OPENING_HALF_W = 7.25;
// Fence skip range in Gate-local X: covers "It's A Good Start" (-20.0..-9.6), Baliho (-8.4), Gate (-7.2..+7.2),
// Plaza Signage (+16..+35), and side access gap (+35..+42)
const FENCE_SKIP_MIN_GX = -21.2;
const FENCE_SKIP_MAX_GX = 42.5;

function resamplePath(pts: Pt3[], step: number): Pt3[] {
  if (pts.length < 2) return pts.slice();
  const out: Pt3[] = [pts[0]];
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i];
    const b = pts[i + 1];
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const n = Math.max(1, Math.ceil(len / step));
    for (let k = 1; k <= n; k += 1) {
      const t = k / n;
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
    }
  }
  return out;
}

/** Finds the frontage point at world X, returning position, north normal and road tangent. */
function sampleFrontage(
  pts: Pt3[],
  targetX: number
): { x: number; z: number; nx: number; nz: number; tx: number; tz: number } | null {
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i];
    const b = pts[i + 1];
    if (a[0] === b[0]) continue;
    if ((a[0] - targetX) * (b[0] - targetX) > 0) continue;
    const t = (targetX - a[0]) / (b[0] - a[0]);
    const dx = b[0] - a[0];
    const dz = b[2] - a[2];
    const len = Math.hypot(dx, dz) || 1;
    const tx = dx / len;
    const tz = dz / len;
    return { x: a[0] + dx * t, z: a[2] + dz * t, nx: tz, nz: -tx, tx, tz };
  }
  return null;
}

/** Flat asphalt ribbon with U across the road width and V along the road (8m marking cycle). */
function buildRoadRibbon(path: Pt3[], halfWidth: number, y: number): THREE.BufferGeometry | null {
  if (path.length < 2) return null;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let accum = 0;

  for (let i = 0; i < path.length; i += 1) {
    const curr = path[i];
    const prev = path[Math.max(0, i - 1)];
    const next = path[Math.min(path.length - 1, i + 1)];
    const dx = next[0] - prev[0];
    const dz = next[2] - prev[2];
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;
    if (i > 0) accum += Math.hypot(curr[0] - path[i - 1][0], curr[2] - path[i - 1][2]);

    positions.push(curr[0] - nx * halfWidth, y, curr[2] - nz * halfWidth);
    positions.push(curr[0] + nx * halfWidth, y, curr[2] + nz * halfWidth);
    normals.push(0, 1, 0, 0, 1, 0);
    const v = accum / ROAD_MARKING_CYCLE_M;
    uvs.push(0, v, 1, v);

    if (i < path.length - 1) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2);
      indices.push(base + 1, base + 3, base + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function makeGeo(
  positions: number[],
  normals: number[],
  uvs: number[],
  indices: number[]
): THREE.BufferGeometry | null {
  if (positions.length === 0 || indices.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

interface CityLightBoardProps {
  anchor: PlacedAnchor;
  panelTex: THREE.Texture;
  stripTex: THREE.Texture;
}

/** Free-standing double-post city-light information board facing pedestrian flow. */
function CityLightBoard({ anchor, panelTex, stripTex }: CityLightBoardProps) {
  return (
    <group position={[anchor.x, SIDEWALK_Y, anchor.z]} rotation={[0, anchor.rotY, 0]}>
      <mesh position={[0, 0.06, 0]}>
        <boxGeometry args={[1.5, 0.12, 0.5]} />
        <meshStandardMaterial color="#2b313b" roughness={0.85} />
      </mesh>
      {[-0.69, 0.69].map((px) => (
        <mesh key={px} position={[px, 1.35, 0]}>
          <boxGeometry args={[0.08, 2.7, 0.08]} />
          <meshStandardMaterial color="#9aa5b4" metalness={0.8} roughness={0.35} />
        </mesh>
      ))}
      <mesh position={[0, 1.72, 0]}>
        <boxGeometry args={[1.3, 1.9, 0.16]} />
        <meshStandardMaterial color="#c3cad4" metalness={0.75} roughness={0.32} />
      </mesh>
      {[1, -1].map((side) => (
        <group key={side} rotation={[0, side === 1 ? 0 : Math.PI, 0]}>
          <mesh position={[0, 1.79, 0.085]}>
            <planeGeometry args={[1.16, 1.64]} />
            <meshStandardMaterial
              map={panelTex}
              emissive="#ffffff"
              emissiveMap={panelTex}
              emissiveIntensity={0.55}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[0, 0.86, 0.085]}>
            <planeGeometry args={[1.3, 0.16]} />
            <meshStandardMaterial
              map={stripTex}
              emissive="#ffffff"
              emissiveMap={stripTex}
              emissiveIntensity={0.18}
              roughness={0.5}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function MainCorridorRoad({ mapData }: Props) {
  const lightPoleMeshRef = useRef<THREE.InstancedMesh>(null);
  const lightArmMeshRef = useRef<THREE.InstancedMesh>(null);
  const lightBulbMeshRef = useRef<THREE.InstancedMesh>(null);
  const lightConeMeshRef = useRef<THREE.InstancedMesh>(null);
  const lightPoolMeshRef = useRef<THREE.InstancedMesh>(null);
  const fencePillarRef = useRef<THREE.InstancedMesh>(null);
  const fencePanelRef = useRef<THREE.InstancedMesh>(null);
  const fenceDiamondRef = useRef<THREE.InstancedMesh>(null);
  const benchRef = useRef<THREE.InstancedMesh>(null);
  const bollardBaseRef = useRef<THREE.InstancedMesh>(null);
  const bollardStripeRef = useRef<THREE.InstancedMesh>(null);

  const textures = useMemo(
    () => ({
      road: createRoadMarkingTexture(),
      curb: createBlackWhiteCurbTexture(),
      sidewalk: createConcreteSidewalkTexture(),
      tactile: createTactilePavingTexture(),
      pool: createLightPoolTexture(),
      cityLight: createCityLightPanelTexture(),
      noParking: createNoParkingSignTexture(),
      checkerStrip: createOrangeWhiteCheckerStripTexture(),
    }),
    []
  );

  const layout = useMemo(() => {
    const roadGeo = buildRoadRibbon(mapData.mainRoadContinuousPath, ROAD_HALF_WIDTH, ROAD_Y);

    // Elevate minor roads cleanly to y = 0.025 so they never fight road (0.00) or ground (-0.025)
    const minorPos = new Float32Array(mapData.minorRoadPositions.length);
    for (let i = 0; i < minorPos.length; i += 3) {
      minorPos[i] = mapData.minorRoadPositions[i];
      minorPos[i + 1] = 0.025;
      minorPos[i + 2] = mapData.minorRoadPositions[i + 2];
    }
    const minorRoadGeo = new THREE.BufferGeometry();
    minorRoadGeo.setAttribute('position', new THREE.BufferAttribute(minorPos, 3));

    // Exact Gate-local X projection helper so sidewalk, tactile paving, curb, bollards, & fence
    // are cut cleanly right at the outer edges of Left & Right Gate Pillars (+/-7.25m)
    const [gateCx, , gateCz] = mapData.gateInfo.gateCenter;
    const gateCos = Math.cos(mapData.gateInfo.roadAngleY);
    const gateSin = Math.sin(mapData.gateInfo.roadAngleY);
    const toGateLocalX = (wx: number, wz: number) =>
      (wx - gateCx) * gateCos - (wz - gateCz) * gateSin;

    const swPts = mapData.frontSidewalkPoints;

    // ---- Sidewalk tiles (0.06), yellow tactile strip (0.075), & black-white kanstin (0.095) ----
    // Resampled every 0.85m for razor-clean square cutoff right at both Main Gate pillar outer edges
    const fine = resamplePath(swPts, 0.85);
    const sw = { p: [] as number[], n: [] as number[], uv: [] as number[], idx: [] as number[] };
    const tac = { p: [] as number[], n: [] as number[], uv: [] as number[], idx: [] as number[] };
    const ct = { p: [] as number[], n: [] as number[], uv: [] as number[], idx: [] as number[] };
    const cf = { p: [] as number[], n: [] as number[], uv: [] as number[], idx: [] as number[] };
    const gateCornerCurbs: { x: number; z: number; rotY: number; length: number }[] = [];
    let accum = 0;
    let prevInGate = false;

    for (let i = 0; i < fine.length; i += 1) {
      const curr = fine[i];
      const prev = fine[Math.max(0, i - 1)];
      const next = fine[Math.min(fine.length - 1, i + 1)];
      const dx = next[0] - prev[0];
      const dz = next[2] - prev[2];
      const len = Math.hypot(dx, dz) || 1;
      const nx = dz / len;
      const nz = -dx / len;
      if (i > 0) accum += Math.hypot(curr[0] - fine[i - 1][0], curr[2] - fine[i - 1][2]);

      const at = (off: number): [number, number] => [curr[0] + nx * off, curr[2] + nz * off];
      const uTile = accum / SIDEWALK_TILE_REPEAT_M;
      const uCurb = accum / CURB_STRIPE_CYCLE_M;

      const [six, siz] = at(SIDEWALK_INNER);
      const [sox, soz] = at(SIDEWALK_OUTER);
      sw.p.push(six, SIDEWALK_Y, siz, sox, SIDEWALK_Y, soz);
      sw.n.push(0, 1, 0, 0, 1, 0);
      sw.uv.push(uTile, 0, uTile, 1);

      const [tix, tiz] = at(TACTILE_INNER);
      const [tox, toz] = at(TACTILE_OUTER);
      tac.p.push(tix, TACTILE_Y, tiz, tox, TACTILE_Y, toz);
      tac.n.push(0, 1, 0, 0, 1, 0);
      tac.uv.push(accum / 1.2, 0, accum / 1.2, 1);

      const [cax, caz] = at(SIDEWALK_INNER - 0.14);
      const [cbx, cbz] = at(SIDEWALK_INNER + 0.28);
      ct.p.push(cax, CURB_TOP_Y, caz, cbx, CURB_TOP_Y, cbz);
      ct.n.push(0, 1, 0, 0, 1, 0);
      ct.uv.push(uCurb, 0, uCurb, 1);

      cf.p.push(cax, ROAD_Y, caz, cax, CURB_TOP_Y, caz);
      cf.n.push(-nx, 0, -nz, -nx, 0, -nz);
      cf.uv.push(uCurb, 0, uCurb, 1);

      if (i < fine.length - 1) {
        const nxt = fine[i + 1];
        const midX = (curr[0] + nxt[0]) * 0.5 + nx * ((SIDEWALK_INNER + SIDEWALK_OUTER) * 0.5);
        const midZ = (curr[2] + nxt[2]) * 0.5 + nz * ((SIDEWALK_INNER + SIDEWALK_OUTER) * 0.5);
        const gx = toGateLocalX(midX, midZ);
        const inGateMouth = gx > -GATE_OPENING_HALF_W && gx < GATE_OPENING_HALF_W;

        // Place neat straight return kanstin curbs turning into campus at exact left & right gate mouth corners
        if (i > 0 && inGateMouth !== prevInGate) {
          const midOff = (SIDEWALK_INNER + SIDEWALK_OUTER) * 0.5;
          const [rx, rz] = at(midOff);
          gateCornerCurbs.push({
            x: rx,
            z: rz,
            rotY: Math.atan2(nx, nz),
            length: SIDEWALK_OUTER - SIDEWALK_INNER + 0.28,
          });
        }
        prevInGate = inGateMouth;

        if (!inGateMouth) {
          const base = i * 2;
          sw.idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
          tac.idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
          ct.idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
          cf.idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
        }
      }
    }

    // ---- Orange-pillar fence, bollards, benches & sculptures ----
    const fenceSegments: FenceSegmentAnchor[] = [];
    const benches: PlacedAnchor[] = [];
    const bollards: [number, number][] = [];
    const sculptures: PlacedAnchor[] = [];

    for (let i = 0; i < swPts.length - 1; i += 1) {
      const curr = swPts[i];
      const nxt = swPts[i + 1];
      const sdx = nxt[0] - curr[0];
      const sdz = nxt[2] - curr[2];
      const segLen = Math.hypot(sdx, sdz);
      if (segLen <= 1) continue;
      const snx = sdz / segLen;
      const snz = -sdx / segLen;
      const rotY = Math.atan2(-sdz, sdx);
      const steps = Math.max(1, Math.round(segLen / 4.2));
      const subLen = segLen / steps;

      for (let s = 0; s < steps; s += 1) {
        const t = (s + 0.5) / steps;
        const fx = curr[0] + sdx * t + snx * FENCE_OFFSET;
        const fz = curr[2] + sdz * t + snz * FENCE_OFFSET;
        const fgx = toGateLocalX(fx, fz);

        // Skip fence cleanly across "It's A Good Start", Baliho, Gate mouth, Plaza Signage, & side access
        if (fgx > FENCE_SKIP_MIN_GX && fgx < FENCE_SKIP_MAX_GX) continue;
        fenceSegments.push({ x: fx, z: fz, rotY, length: subLen });

        const bx = curr[0] + sdx * t + snx * (SIDEWALK_INNER + 0.45);
        const bz = curr[2] + sdz * t + snz * (SIDEWALK_INNER + 0.45);
        const bgx = toGateLocalX(bx, bz);
        if (!(bgx > -GATE_OPENING_HALF_W - 1.2 && bgx < GATE_OPENING_HALF_W + 1.2)) {
          bollards.push([bx, bz]);
        }

        if (fenceSegments.length % 7 === 3) {
          benches.push({
            x: curr[0] + sdx * t + snx * (SIDEWALK_INNER + 2.3),
            z: curr[2] + sdz * t + snz * (SIDEWALK_INNER + 2.3),
            rotY,
          });
        }
        if (fenceSegments.length === 8 || fenceSegments.length === 24 || fenceSegments.length === 40) {
          sculptures.push({
            x: curr[0] + sdx * t + snx * (SIDEWALK_INNER + 1.6),
            z: curr[2] + sdz * t + snz * (SIDEWALK_INNER + 1.6),
            rotY,
          });
        }
      }
    }

    // ---- Frontage props placed by world X ----
    const placeAt = (x: number, offset: number, facing: 'road' | 'along'): PlacedAnchor | null => {
      const s = sampleFrontage(swPts, x);
      if (!s) return null;
      const rotY = facing === 'road' ? Math.atan2(-s.nx, -s.nz) : Math.atan2(s.tx, s.tz);
      return { x: s.x + s.nx * offset, z: s.z + s.nz * offset, rotY };
    };

    const cityBoards = [placeAt(-14, 10.6, 'along'), placeAt(12, 10.6, 'along')].filter(
      (a): a is PlacedAnchor => a !== null
    );
    const noParkingSigns = [
      placeAt(-34, FENCE_OFFSET - 0.16, 'road'),
      placeAt(-24, FENCE_OFFSET - 0.16, 'road'),
    ].filter((a): a is PlacedAnchor => a !== null);
    const sideAccessDelineators = [
      placeAt(-44.6, FENCE_OFFSET - 0.2, 'road'),
      placeAt(-40.8, FENCE_OFFSET - 0.2, 'road'),
    ]
      .filter((a): a is PlacedAnchor => a !== null)
      .map((a) => [a.x, a.z] as [number, number]);
    const tiltedLamp = placeAt(-42.7, FENCE_OFFSET - 0.7, 'road');

    // Filter out any streetlight landing directly inside the Main Gate mouth or directly in front of "It's A Good Start"
    const visibleStreetlights = mapData.streetlights.filter((sl) => {
      const slGx = toGateLocalX(sl.x, sl.z);
      const isNorthSide = sl.z < 108;
      if (isNorthSide && slGx > -20.5 && slGx < 8.5) return false;
      return true;
    });

    return {
      roadGeo,
      minorRoadGeo,
      sidewalkGeo: makeGeo(sw.p, sw.n, sw.uv, sw.idx),
      tactileGeo: makeGeo(tac.p, tac.n, tac.uv, tac.idx),
      curbTopGeo: makeGeo(ct.p, ct.n, ct.uv, ct.idx),
      curbFaceGeo: makeGeo(cf.p, cf.n, cf.uv, cf.idx),
      gateCornerCurbs,
      fenceSegments,
      benches,
      bollards,
      sculptures,
      cityBoards,
      noParkingSigns,
      sideAccessDelineators,
      tiltedLamp,
      visibleStreetlights,
    };
  }, [mapData]);

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((t) => t.dispose());
    };
  }, [textures]);

  useEffect(() => {
    return () => {
      layout.roadGeo?.dispose();
      layout.minorRoadGeo.dispose();
      layout.sidewalkGeo?.dispose();
      layout.tactileGeo?.dispose();
      layout.curbTopGeo?.dispose();
      layout.curbFaceGeo?.dispose();
    };
  }, [layout]);

  // Populate all static InstancedMeshes once (zero per-frame overhead)
  useEffect(() => {
    const dummy = new THREE.Object3D();
    const { fenceSegments, benches, bollards, visibleStreetlights } = layout;

    if (
      lightPoleMeshRef.current &&
      lightArmMeshRef.current &&
      lightBulbMeshRef.current &&
      lightConeMeshRef.current &&
      lightPoolMeshRef.current
    ) {
      visibleStreetlights.forEach((sl, idx) => {
        dummy.position.set(sl.x, 3.1, sl.z);
        dummy.rotation.set(0, sl.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        lightPoleMeshRef.current!.setMatrixAt(idx, dummy.matrix);

        const armOffsetX = Math.sin(sl.rotY) * 0.95;
        const armOffsetZ = Math.cos(sl.rotY) * 0.95;
        dummy.position.set(sl.x + armOffsetX, 6.1, sl.z + armOffsetZ);
        dummy.updateMatrix();
        lightArmMeshRef.current!.setMatrixAt(idx, dummy.matrix);

        const bx = sl.x + armOffsetX * 1.65;
        const bz = sl.z + armOffsetZ * 1.65;
        dummy.position.set(bx, 5.95, bz);
        dummy.updateMatrix();
        lightBulbMeshRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(bx, 5.95 - 2.8, bz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        lightConeMeshRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(bx, 0.022, bz);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.updateMatrix();
        lightPoolMeshRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      lightPoleMeshRef.current.instanceMatrix.needsUpdate = true;
      lightArmMeshRef.current.instanceMatrix.needsUpdate = true;
      lightBulbMeshRef.current.instanceMatrix.needsUpdate = true;
      lightConeMeshRef.current.instanceMatrix.needsUpdate = true;
      lightPoolMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (fencePillarRef.current && fencePanelRef.current && fenceDiamondRef.current) {
      fenceSegments.forEach((seg, idx) => {
        const endX = seg.x + Math.cos(seg.rotY) * (seg.length * 0.5);
        const endZ = seg.z - Math.sin(seg.rotY) * (seg.length * 0.5);
        dummy.position.set(endX, 1.18, endZ);
        dummy.rotation.set(0, seg.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        fencePillarRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(seg.x, 1.06, seg.z);
        dummy.scale.set(seg.length * 0.92, 1, 1);
        dummy.updateMatrix();
        fencePanelRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(seg.x, 1.09, seg.z);
        dummy.rotation.set(0, seg.rotY, Math.PI / 4);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        fenceDiamondRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      fencePillarRef.current.instanceMatrix.needsUpdate = true;
      fencePanelRef.current.instanceMatrix.needsUpdate = true;
      fenceDiamondRef.current.instanceMatrix.needsUpdate = true;
    }

    if (benchRef.current) {
      benches.forEach((b, idx) => {
        dummy.position.set(b.x, SIDEWALK_Y + 0.24, b.z);
        dummy.rotation.set(0, b.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        benchRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      benchRef.current.instanceMatrix.needsUpdate = true;
    }

    if (bollardBaseRef.current && bollardStripeRef.current) {
      bollards.forEach(([bx, bz], idx) => {
        dummy.position.set(bx, SIDEWALK_Y + 0.39, bz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bollardBaseRef.current!.setMatrixAt(idx, dummy.matrix);
        dummy.position.set(bx, SIDEWALK_Y + 0.58, bz);
        dummy.updateMatrix();
        bollardStripeRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      bollardBaseRef.current.instanceMatrix.needsUpdate = true;
      bollardStripeRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [layout]);

  const streetlightCount = layout.visibleStreetlights.length;
  const {
    fenceSegments,
    benches,
    bollards,
    sculptures,
    cityBoards,
    noParkingSigns,
    tiltedLamp,
    gateCornerCurbs,
  } = layout;

  return (
    <group name="main-corridor-road">
      {/* Jl. PH. H. Mustofa asphalt (y = 0.00) with crisp double yellow center & white lanes */}
      {layout.roadGeo && (
        <mesh geometry={layout.roadGeo}>
          <meshStandardMaterial
            map={textures.road}
            emissive="#ffffff"
            emissiveMap={textures.road}
            emissiveIntensity={0.18}
            roughness={0.88}
            metalness={0.06}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Square grey concrete sidewalk tiles (y = 0.06), explicitly cut open at the Main Gate mouth */}
      {layout.sidewalkGeo && (
        <mesh geometry={layout.sidewalkGeo}>
          <meshStandardMaterial
            map={textures.sidewalk}
            roughness={0.86}
            metalness={0.04}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Dedicated elevated yellow tactile guiding strip (y = 0.075), explicitly cut open at Main Gate */}
      {layout.tactileGeo && (
        <mesh geometry={layout.tactileGeo}>
          <meshStandardMaterial
            map={textures.tactile}
            emissive="#d9a51a"
            emissiveMap={textures.tactile}
            emissiveIntensity={0.12}
            roughness={0.84}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Raised black-and-white kanstin (y = 0.00 -> 0.095), cleanly cut at Left & Right Gate Pillar outer edges */}
      {layout.curbTopGeo && (
        <mesh geometry={layout.curbTopGeo}>
          <meshStandardMaterial
            map={textures.curb}
            emissive="#ffffff"
            emissiveMap={textures.curb}
            emissiveIntensity={0.14}
            roughness={0.8}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
      {layout.curbFaceGeo && (
        <mesh geometry={layout.curbFaceGeo}>
          <meshStandardMaterial
            map={textures.curb}
            emissive="#ffffff"
            emissiveMap={textures.curb}
            emissiveIntensity={0.14}
            roughness={0.8}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Clean straight return kanstin curbs framing Left & Right corners of the Main Gate cutout */}
      {gateCornerCurbs.map((gc, idx) => (
        <mesh key={idx} position={[gc.x, CURB_TOP_Y * 0.5, gc.z]} rotation={[0, gc.rotY, 0]}>
          <boxGeometry args={[0.28, CURB_TOP_Y, gc.length]} />
          <meshStandardMaterial
            map={textures.curb}
            emissive="#ffffff"
            emissiveMap={textures.curb}
            emissiveIntensity={0.14}
            roughness={0.8}
          />
        </mesh>
      ))}

      {/* Short black-and-white striped sidewalk bollards */}
      {bollards.length > 0 && (
        <group>
          <instancedMesh ref={bollardBaseRef} args={[undefined, undefined, bollards.length]}>
            <cylinderGeometry args={[0.1, 0.11, 0.78, 8]} />
            <meshStandardMaterial color="#181e28" roughness={0.55} metalness={0.4} />
          </instancedMesh>
          <instancedMesh ref={bollardStripeRef} args={[undefined, undefined, bollards.length]}>
            <cylinderGeometry args={[0.106, 0.106, 0.24, 8]} />
            <meshStandardMaterial color="#e5ebf2" roughness={0.45} />
          </instancedMesh>
        </group>
      )}

      {/* Itenas front fence: orange square pillars + dark grey iron rails + orange diamonds */}
      {fenceSegments.length > 0 && (
        <group>
          <instancedMesh ref={fencePillarRef} args={[undefined, undefined, fenceSegments.length]}>
            <boxGeometry args={[0.42, 2.25, 0.42]} />
            <meshStandardMaterial
              color="#e85a1c"
              emissive="#e85a1c"
              emissiveIntensity={0.12}
              roughness={0.55}
              metalness={0.12}
            />
          </instancedMesh>
          <instancedMesh ref={fencePanelRef} args={[undefined, undefined, fenceSegments.length]}>
            <boxGeometry args={[1, 1.55, 0.08]} />
            <meshStandardMaterial color="#2a3342" roughness={0.48} metalness={0.65} />
          </instancedMesh>
          <instancedMesh ref={fenceDiamondRef} args={[undefined, undefined, fenceSegments.length]}>
            <boxGeometry args={[0.56, 0.56, 0.14]} />
            <meshStandardMaterial
              color="#e85a1c"
              emissive="#e85a1c"
              emissiveIntensity={0.12}
              roughness={0.45}
              metalness={0.2}
            />
          </instancedMesh>
        </group>
      )}

      {/* Minimalist slanted concrete sidewalk benches */}
      {benches.length > 0 && (
        <instancedMesh ref={benchRef} args={[undefined, undefined, benches.length]}>
          <boxGeometry args={[2.2, 0.46, 0.62]} />
          <meshStandardMaterial color="#5f6a7c" roughness={0.85} metalness={0.08} />
        </instancedMesh>
      )}

      {/* Curved metallic street sculpture poles */}
      {sculptures.map((sc, idx) => (
        <group key={idx} position={[sc.x, SIDEWALK_Y, sc.z]} rotation={[0, sc.rotY, 0]}>
          <mesh position={[0, 1.9, 0]} rotation={[0, 0, 0.18]}>
            <cylinderGeometry args={[0.07, 0.11, 3.8, 8]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.82} />
          </mesh>
          <mesh position={[0.42, 3.55, 0]} rotation={[0, 0, -0.55]}>
            <cylinderGeometry args={[0.05, 0.07, 1.35, 8]} />
            <meshStandardMaterial color="#e85a1c" roughness={0.4} metalness={0.45} />
          </mesh>
        </group>
      ))}

      {/* 2 free-standing city-light information boards facing pedestrian flow */}
      {cityBoards.map((anchor, idx) => (
        <CityLightBoard
          key={idx}
          anchor={anchor}
          panelTex={textures.cityLight}
          stripTex={textures.checkerStrip}
        />
      ))}

      {/* Small "dilarang parkir" (R coret) signs mounted on the fence in front of Rektorat */}
      {noParkingSigns.map((s, idx) => (
        <group key={idx} position={[s.x, SIDEWALK_Y, s.z]} rotation={[0, s.rotY, 0]}>
          <mesh position={[0, 1.75, -0.05]}>
            <boxGeometry args={[0.06, 0.9, 0.06]} />
            <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.4} />
          </mesh>
          <mesh position={[0, 2.18, 0]}>
            <circleGeometry args={[0.3, 28]} />
            <meshStandardMaterial
              map={textures.noParking}
              transparent
              alphaTest={0.5}
              emissive="#ffffff"
              emissiveMap={textures.noParking}
              emissiveIntensity={0.3}
              roughness={0.4}
            />
          </mesh>
          <mesh position={[0, 2.18, -0.012]} rotation={[0, Math.PI, 0]}>
            <circleGeometry args={[0.3, 28]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.45} />
          </mesh>
        </group>
      ))}

      {/* 2 orange delineators marking the side access gap beside Rektorat */}
      <DelineatorSet positions={layout.sideAccessDelineators} y={SIDEWALK_Y} />

      {/* Tilted warm streetlight beside the side access (emissive head + thin cone, no real light) */}
      {tiltedLamp && (
        <group position={[tiltedLamp.x, SIDEWALK_Y, tiltedLamp.z]} rotation={[0, tiltedLamp.rotY, 0]}>
          <mesh position={[0, 2.62, 0.36]} rotation={[0.14, 0, 0]}>
            <cylinderGeometry args={[0.06, 0.1, 5.4, 8]} />
            <meshStandardMaterial color="#2a3342" roughness={0.5} metalness={0.72} />
          </mesh>
          <mesh position={[0, 5.32, 0.98]} rotation={[0.5, 0, 0]}>
            <boxGeometry args={[0.34, 0.16, 0.7]} />
            <meshStandardMaterial color="#1e2634" roughness={0.45} metalness={0.7} />
          </mesh>
          <mesh position={[0, 5.2, 1.1]}>
            <sphereGeometry args={[0.13, 10, 10]} />
            <meshBasicMaterial color={[2.4, 1.6, 0.7]} toneMapped={false} />
          </mesh>
          <group position={[0, 5.2, 1.1]} rotation={[-0.42, 0, 0]}>
            <mesh position={[0, -2.45, 0]}>
              <coneGeometry args={[1.6, 4.9, 18, 1, true]} />
              <meshBasicMaterial
                color="#ffae52"
                transparent
                opacity={0.05}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
          <mesh position={[0, -SIDEWALK_Y + 0.022, 3.1]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[2.4, 24]} />
            <meshBasicMaterial
              map={textures.pool}
              color="#ffb066"
              transparent
              opacity={0.42}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* Warm city streetlights (#ffae52): emissive bulbs + light cones + ground pools, zero real lights */}
      {streetlightCount > 0 && (
        <group>
          <instancedMesh ref={lightPoleMeshRef} args={[undefined, undefined, streetlightCount]}>
            <cylinderGeometry args={[0.08, 0.13, 6.2, 6]} />
            <meshStandardMaterial color="#2a3342" roughness={0.5} metalness={0.7} />
          </instancedMesh>
          <instancedMesh ref={lightArmMeshRef} args={[undefined, undefined, streetlightCount]}>
            <boxGeometry args={[0.1, 0.1, 1.9]} />
            <meshStandardMaterial color="#343f52" roughness={0.5} metalness={0.7} />
          </instancedMesh>
          <instancedMesh ref={lightBulbMeshRef} args={[undefined, undefined, streetlightCount]}>
            <sphereGeometry args={[0.3, 8, 8]} />
            <meshBasicMaterial color={[2.3, 1.55, 0.62]} toneMapped={false} />
          </instancedMesh>
          <instancedMesh ref={lightConeMeshRef} args={[undefined, undefined, streetlightCount]}>
            <coneGeometry args={[2.3, 5.6, 18, 1, true]} />
            <meshBasicMaterial
              color="#ffae52"
              transparent
              opacity={0.035}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </instancedMesh>
          <instancedMesh ref={lightPoolMeshRef} args={[undefined, undefined, streetlightCount]}>
            <circleGeometry args={[4.4, 24]} />
            <meshBasicMaterial
              map={textures.pool}
              color="#ffb066"
              transparent
              opacity={0.38}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </instancedMesh>
        </group>
      )}

      {/* Minor internal & neighborhood roads (y = 0.025) */}
      <lineSegments geometry={layout.minorRoadGeo}>
        <lineBasicMaterial color="#273142" transparent opacity={0.42} />
      </lineSegments>

      {/* Relaxed, widely-spaced Indonesian left-hand traffic (6 cars + 4 motorcycles, 0 dynamic lights) */}
      <CorridorTraffic path={mapData.mainRoadContinuousPath} />
    </group>
  );
}
