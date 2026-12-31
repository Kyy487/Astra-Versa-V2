import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  COURTYARD_ORIGIN,
  COURTYARD_ROT_Y,
  TENNIS_COURT_WIDTH,
  courtyardLocalToWorld,
} from '../../../utils/courtyardLayout';
import { createCurbStripeTexture } from '../../../utils/proceduralTextures';

interface CarSpec {
  wx: number;
  wz: number;
  rotY: number;
  isSuv: boolean;
  color: string;
}

interface TwoRowSlotSpec {
  side: -1 | 1;
  idx: number;
  isSuv: boolean;
  colorIdx: number;
}

const CAR_PALETTE = [
  '#151922', // obsidian black
  '#2c3442', // gunmetal grey
  '#8c96a6', // metallic silver
  '#17253d', // midnight navy
  '#39414f', // slate grey
  '#1d222b', // matte charcoal
  '#636e7e', // pewter
  '#1e2d44', // deep blue
];

function localToWorld(
  originX: number,
  originZ: number,
  rotY: number,
  lx: number,
  lz: number
): [number, number] {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return [originX + lx * c + lz * s, originZ - lx * s + lz * c];
}

// ============================================================================
// SHARED 2-ROW PARKING LAYOUT CONSTANTS (Identical for Block 1 & Block 2)
// ============================================================================
const TWO_ROW_WIDTH = 12.0; // Left bays (4.0m) + central aisle (3.3m) + right bays (4.0m) + margins
const BAY_PITCH = 3.6; // Uniform comfortable bay spacing across both blocks
const STALL_OUTER_X = 5.65;
const STALL_INNER_X = 1.65;
const CAR_ROW_X = 3.72; // Centered cleanly inside [1.65, 5.65]

// Block 1 (Upper Lot — West of Cafetaria):
// East curb at localX = -14.4 (~3.0m clear of Cafetaria SW pillar, ~1.1m clear of planters)
// West curb at localX = -26.4 (cleanly east of main avenue edge -27.0..-29.6)
const BLOCK1_CENTER_X = -20.4;
const BLOCK1_CENTER_Z = -39.5;
const BLOCK1_DEPTH = 24.0;
const BLOCK1_BAYS = 6; // 6 bays per side x 3.6m = 21.6m inside 24.0m

// Block 2 (West Side of Tennis Court — identical 2-row layout parallel to West fence):
// East curb at localX = -12.8 (~1.4m sidewalk clearance outside Tennis Court West fence -11.40)
// West curb at localX = -24.8 (6.2m..11.6m clear of diagonal main avenue on the left)
const WEST_FENCE_X = -TENNIS_COURT_WIDTH * 0.5; // -11.40
const BLOCK2_EAST_CURB_X = WEST_FENCE_X - 1.4; // -12.80
const BLOCK2_CENTER_X = BLOCK2_EAST_CURB_X - TWO_ROW_WIDTH * 0.5; // -18.80
const BLOCK2_CENTER_Z = 0.0;
const BLOCK2_DEPTH = 27.6; // localZ: [-13.8, +13.8] cleanly inside TennisCourt [-15.8, +15.8]
const BLOCK2_BAYS = 7; // 7 bays per side x 3.6m = 25.2m inside 27.6m

// Pocket B (West parking pocket inside road loop way/547802069)
const POCKET_B = { x: -75.5, z: 15.8, rotY: -0.33, width: 23.5, depth: 9.4 };

/**
 * Shared builder for symmetric 2-row parking blocks (left row + central drive aisle + right row)
 * aligned inside the shared courtyard frame so Block 1 and Block 2 have identical spacing & geometry.
 */
function buildTwoRowParkingBlock(
  centerX: number,
  centerZ: number,
  bayCount: number,
  occupiedSlots: TwoRowSlotSpec[],
  carList: CarSpec[]
): THREE.BufferGeometry {
  const verts: number[] = [];
  const yMark = 0.21;
  const startZ = -(bayCount * BAY_PITCH * 0.5);

  for (let i = 0; i <= bayCount; i += 1) {
    const zLine = startZ + i * BAY_PITCH;
    // Left row stall dividers
    verts.push(-STALL_OUTER_X, yMark, zLine, -STALL_INNER_X, yMark, zLine);
    // Right row stall dividers
    verts.push(STALL_INNER_X, yMark, zLine, STALL_OUTER_X, yMark, zLine);
  }
  // Outer stall baseline stripes along both curbs
  verts.push(-STALL_OUTER_X, yMark, startZ, -STALL_OUTER_X, yMark, -startZ);
  verts.push(STALL_OUTER_X, yMark, startZ, STALL_OUTER_X, yMark, -startZ);

  for (const slot of occupiedSlots) {
    const lzLocal = startZ + (slot.idx + 0.5) * BAY_PITCH;
    const lxLocal = slot.side * CAR_ROW_X;
    const [wx, wz] = courtyardLocalToWorld(centerX + lxLocal, centerZ + lzLocal);
    carList.push({
      wx,
      wz,
      // Left row faces +X toward central aisle; right row faces -X toward central aisle
      rotY: COURTYARD_ROT_Y + (slot.side === -1 ? Math.PI * 0.5 : -Math.PI * 0.5),
      isSuv: slot.isSuv,
      color: CAR_PALETTE[slot.colorIdx % CAR_PALETTE.length],
    });
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  return geo;
}

export function CentralParkingLot() {
  const bodyMeshRef = useRef<THREE.InstancedMesh>(null);
  const cabinMeshRef = useRef<THREE.InstancedMesh>(null);
  const glassMeshRef = useRef<THREE.InstancedMesh>(null);

  const curbTexLong = useMemo(() => createCurbStripeTexture(14), []);
  const curbTexShort = useMemo(() => createCurbStripeTexture(7), []);

  // Build identical 2-row stall markings, 25 aligned cars, and 5 warm parking lamp posts
  const { block1MarksGeo, block2MarksGeo, pocketBMarksGeo, cars, lampPosts } = useMemo(() => {
    const carList: CarSpec[] = [];

    // Block 1 (Upper Lot West of Cafetaria — 6 bays/side, 9 parked cars evenly spaced)
    const block1Slots: TwoRowSlotSpec[] = [
      { side: -1, idx: 0, isSuv: true, colorIdx: 0 },
      { side: -1, idx: 1, isSuv: false, colorIdx: 2 },
      { side: -1, idx: 3, isSuv: false, colorIdx: 3 },
      { side: -1, idx: 4, isSuv: true, colorIdx: 1 },
      { side: -1, idx: 5, isSuv: false, colorIdx: 5 },
      { side: 1, idx: 0, isSuv: false, colorIdx: 4 },
      { side: 1, idx: 2, isSuv: true, colorIdx: 7 },
      { side: 1, idx: 3, isSuv: false, colorIdx: 6 },
      { side: 1, idx: 5, isSuv: true, colorIdx: 2 },
    ];
    const g1 = buildTwoRowParkingBlock(
      BLOCK1_CENTER_X,
      BLOCK1_CENTER_Z,
      BLOCK1_BAYS,
      block1Slots,
      carList
    );

    // Block 2 (West Side of Tennis Court — 7 bays/side, 10 parked cars: 5 left + 5 right, uniform spacing)
    const block2Slots: TwoRowSlotSpec[] = [
      { side: -1, idx: 0, isSuv: false, colorIdx: 1 },
      { side: -1, idx: 1, isSuv: true, colorIdx: 4 },
      { side: -1, idx: 3, isSuv: false, colorIdx: 2 },
      { side: -1, idx: 4, isSuv: true, colorIdx: 0 },
      { side: -1, idx: 6, isSuv: false, colorIdx: 6 },
      { side: 1, idx: 0, isSuv: true, colorIdx: 3 },
      { side: 1, idx: 2, isSuv: false, colorIdx: 5 },
      { side: 1, idx: 3, isSuv: false, colorIdx: 7 },
      { side: 1, idx: 5, isSuv: true, colorIdx: 2 },
      { side: 1, idx: 6, isSuv: false, colorIdx: 0 },
    ];
    const g2 = buildTwoRowParkingBlock(
      BLOCK2_CENTER_X,
      BLOCK2_CENTER_Z,
      BLOCK2_BAYS,
      block2Slots,
      carList
    );

    // Pocket B (West Parking Pocket inside way/547802069 loop): 7 bays
    const pbVerts: number[] = [];
    const yMark = 0.21;
    for (let i = 0; i <= 7; i += 1) {
      const xLine = -10.5 + i * 3.0;
      pbVerts.push(xLine, yMark, -4.1, xLine, yMark, 0.3);
    }
    pbVerts.push(-10.5, yMark, -4.1, 10.5, yMark, -4.1);

    const pocketBOccupied = [0, 1, 2, 4, 5, 6];
    pocketBOccupied.forEach((slotIdx, cIdx) => {
      const lx = -9.0 + slotIdx * 3.0;
      const lz = -1.95;
      const [wx, wz] = localToWorld(POCKET_B.x, POCKET_B.z, POCKET_B.rotY, lx, lz);
      carList.push({
        wx,
        wz,
        rotY: POCKET_B.rotY + (cIdx % 2 === 0 ? 0 : Math.PI),
        isSuv: cIdx % 3 === 0,
        color: CAR_PALETTE[(cIdx + 2) % CAR_PALETTE.length],
      });
    });

    const gB = new THREE.BufferGeometry();
    gB.setAttribute('position', new THREE.Float32BufferAttribute(pbVerts, 3));

    // 5 low warm parking lamp posts — cleanly separated from Tennis Court corner floodlights (-11.75, +/-16.15)
    const lamps: [number, number][] = [
      courtyardLocalToWorld(BLOCK1_CENTER_X - TWO_ROW_WIDTH * 0.5 - 0.14, BLOCK1_CENTER_Z - 8.5),
      courtyardLocalToWorld(BLOCK1_CENTER_X + TWO_ROW_WIDTH * 0.5 + 0.14, BLOCK1_CENTER_Z + 6.5),
      courtyardLocalToWorld(BLOCK2_CENTER_X - TWO_ROW_WIDTH * 0.5 - 0.14, BLOCK2_CENTER_Z - 7.0),
      courtyardLocalToWorld(BLOCK2_EAST_CURB_X + 0.14, BLOCK2_CENTER_Z + 3.5),
      localToWorld(POCKET_B.x, POCKET_B.z, POCKET_B.rotY, 0, -4.3),
    ];

    return {
      block1MarksGeo: g1,
      block2MarksGeo: g2,
      pocketBMarksGeo: gB,
      cars: carList,
      lampPosts: lamps,
    };
  }, []);

  useEffect(() => {
    return () => {
      curbTexLong.dispose();
      curbTexShort.dispose();
      block1MarksGeo.dispose();
      block2MarksGeo.dispose();
      pocketBMarksGeo.dispose();
    };
  }, [curbTexLong, curbTexShort, block1MarksGeo, block2MarksGeo, pocketBMarksGeo]);

  // Populate all instanced low-poly sedans & SUVs (body + cabin + dark glass band)
  useEffect(() => {
    if (!bodyMeshRef.current || !cabinMeshRef.current || !glassMeshRef.current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    cars.forEach((car, idx) => {
      const length = car.isSuv ? 4.35 : 4.15;
      const width = car.isSuv ? 1.84 : 1.74;
      const bodyH = car.isSuv ? 0.82 : 0.66;
      const cabinH = car.isSuv ? 0.68 : 0.56;
      const cabinLen = car.isSuv ? 2.68 : 2.1;

      // Lower sculpted chassis body
      dummy.position.set(car.wx, 0.22 + bodyH * 0.5, car.wz);
      dummy.rotation.set(0, car.rotY, 0);
      dummy.scale.set(width, bodyH, length);
      dummy.updateMatrix();
      bodyMeshRef.current!.setMatrixAt(idx, dummy.matrix);
      color.set(car.color);
      bodyMeshRef.current!.setColorAt(idx, color);

      // Upper roof cabin
      const cabOffsetZ = car.isSuv ? -0.25 : -0.18;
      const sinY = Math.sin(car.rotY);
      const cosY = Math.cos(car.rotY);
      dummy.position.set(
        car.wx + cabOffsetZ * sinY,
        0.22 + bodyH + cabinH * 0.45,
        car.wz + cabOffsetZ * cosY
      );
      dummy.scale.set(width * 0.86, cabinH, cabinLen);
      dummy.updateMatrix();
      cabinMeshRef.current!.setMatrixAt(idx, dummy.matrix);
      cabinMeshRef.current!.setColorAt(idx, color);

      // Tinted dark wraparound glass band
      dummy.scale.set(width * 0.89, cabinH * 0.72, cabinLen * 1.03);
      dummy.updateMatrix();
      glassMeshRef.current!.setMatrixAt(idx, dummy.matrix);
    });

    bodyMeshRef.current.instanceMatrix.needsUpdate = true;
    if (bodyMeshRef.current.instanceColor) bodyMeshRef.current.instanceColor.needsUpdate = true;
    cabinMeshRef.current.instanceMatrix.needsUpdate = true;
    if (cabinMeshRef.current.instanceColor) cabinMeshRef.current.instanceColor.needsUpdate = true;
    glassMeshRef.current.instanceMatrix.needsUpdate = true;
  }, [cars]);

  const twoRowBlocks = [
    {
      key: 'block-1-cafetaria',
      cx: BLOCK1_CENTER_X,
      cz: BLOCK1_CENTER_Z,
      depth: BLOCK1_DEPTH,
      marksGeo: block1MarksGeo,
    },
    {
      key: 'block-2-tennis',
      cx: BLOCK2_CENTER_X,
      cz: BLOCK2_CENTER_Z,
      depth: BLOCK2_DEPTH,
      marksGeo: block2MarksGeo,
    },
  ];

  return (
    <group name="central-parking-lot">
      {/* ==================================================================== */}
      {/* SHARED COURTYARD ALIGNMENT GROUP (exact same origin & rotY as Tennis)*/}
      {/* Both Block 1 (west of Cafetaria) & Block 2 (west of Tennis Court)    */}
      {/* use identical symmetric 2-row layout, U-shaped curbs & open south    */}
      {/* ==================================================================== */}
      <group position={COURTYARD_ORIGIN} rotation={[0, COURTYARD_ROT_Y, 0]}>
        {twoRowBlocks.map((blk) => (
          <group key={blk.key} position={[blk.cx, 0, blk.cz]}>
            {/* Contrasting matte dark parking asphalt */}
            <mesh position={[0, 0.14, 0]}>
              <boxGeometry args={[TWO_ROW_WIDTH, 0.1, blk.depth]} />
              <meshStandardMaterial color="#161c26" roughness={0.92} metalness={0.05} />
            </mesh>

            {/* Crisp white 2-row stall divider markings */}
            <lineSegments geometry={blk.marksGeo}>
              <lineBasicMaterial color="#cbd5e1" transparent opacity={0.68} />
            </lineSegments>

            {/* Continuous black-and-white kanstin curbs along West & East edges */}
            {[-TWO_ROW_WIDTH * 0.5 - 0.14, TWO_ROW_WIDTH * 0.5 + 0.14].map((kx, idx) => (
              <mesh key={idx} position={[kx, 0.24, 0]}>
                <boxGeometry args={[0.28, 0.22, blk.depth + 0.28]} />
                <meshStandardMaterial map={curbTexLong} roughness={0.85} />
              </mesh>
            ))}

            {/* North end kanstin curb (South end intentionally open for natural vehicle entry/exit) */}
            <mesh position={[0, 0.24, -blk.depth * 0.5 - 0.14]}>
              <boxGeometry args={[TWO_ROW_WIDTH + 0.56, 0.22, 0.28]} />
              <meshStandardMaterial map={curbTexShort} roughness={0.85} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ==================================================================== */}
      {/* POCKET B: West Pocket Parking inside way/547802069 Loop              */}
      {/* ==================================================================== */}
      <group position={[POCKET_B.x, 0, POCKET_B.z]} rotation={[0, POCKET_B.rotY, 0]}>
        <mesh position={[0, 0.14, 0]}>
          <boxGeometry args={[POCKET_B.width, 0.1, POCKET_B.depth]} />
          <meshStandardMaterial color="#161c26" roughness={0.92} metalness={0.05} />
        </mesh>

        <lineSegments geometry={pocketBMarksGeo}>
          <lineBasicMaterial color="#d4a73b" transparent opacity={0.65} />
        </lineSegments>

        {/* Black-and-white kanstin border along north/back edge */}
        <mesh position={[0, 0.24, -POCKET_B.depth * 0.5 - 0.14]}>
          <boxGeometry args={[POCKET_B.width + 0.3, 0.22, 0.28]} />
          <meshStandardMaterial map={curbTexLong} roughness={0.85} />
        </mesh>
      </group>

      {/* 25 Instanced Low-Poly Minimalist Sedans & SUVs (3 draw calls total) */}
      <instancedMesh ref={bodyMeshRef} args={[undefined, undefined, cars.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.38} metalness={0.62} />
      </instancedMesh>
      <instancedMesh ref={cabinMeshRef} args={[undefined, undefined, cars.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.35} metalness={0.58} />
      </instancedMesh>
      <instancedMesh ref={glassMeshRef} args={[undefined, undefined, cars.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#0b121e" roughness={0.18} metalness={0.82} />
      </instancedMesh>

      {/* 5 Low Parking Post Lamps with Warm Downward Glow */}
      {lampPosts.map(([lx, lz], idx) => (
        <group key={idx} position={[lx, 0, lz]}>
          <mesh position={[0, 2.2, 0]}>
            <cylinderGeometry args={[0.07, 0.1, 4.4, 6]} />
            <meshStandardMaterial color="#273040" roughness={0.5} metalness={0.7} />
          </mesh>
          <mesh position={[0, 4.45, 0]}>
            <cylinderGeometry args={[0.32, 0.24, 0.22, 8]} />
            <meshStandardMaterial color="#1e2634" roughness={0.45} metalness={0.75} />
          </mesh>
          <mesh position={[0, 4.3, 0]}>
            <sphereGeometry args={[0.2, 8, 8]} />
            <meshBasicMaterial color={[2.3, 1.55, 0.72]} toneMapped={false} />
          </mesh>
          <pointLight
            position={[0, 3.8, 0]}
            intensity={9}
            distance={17}
            decay={1.8}
            color="#ffd496"
          />
        </group>
      ))}
    </group>
  );
}
