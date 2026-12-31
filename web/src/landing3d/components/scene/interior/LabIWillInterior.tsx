import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useMissionStore } from '../../../store/useMissionStore';
import {
  LAB_INTERIOR_ORIGIN,
  createAstraVersaMonitorTexture,
  createCorridorItenasGlassStickerTexture,
  createLabFloorTileTexture,
  createLabWhiteboardTexture,
  createLaptopScreenTexture,
  createLightOakWoodTexture,
  createOrangeWhiteWallInfoTexture,
  createPhotoCollageBoardTexture,
  createPillarDecalTexture,
  createTechnicalPosterTexture,
  createTvTelemetryTexture,
  createWallClockTexture,
} from '../../../utils/labInteriorTextures';
import {
  IWILL_LOGO_ASPECT,
  createLabWallTitleTexture,
  getIWillLogoTexture,
} from '../../../utils/iwillLogoTexture';

const ROOM_W = 8.0; // X: [-4.0, +4.0]
const ROOM_H = 3.5; // Y: [0.0, 3.5]
const ROOM_L = 16.0; // Z: [0.0, -16.0]
const HALF_W = ROOM_W * 0.5;

// Instanced fixture & furniture placements (room local coords)
const LED_POSITIONS: [number, number][] = [
  [-1.8, -2.0],
  [1.8, -2.0],
  [-1.8, -4.6],
  [1.8, -4.6],
  [-1.8, -8.2],
  [1.8, -8.2],
  [-1.8, -11.4],
  [1.8, -11.4],
  [-1.8, -14.2],
  [1.8, -14.2],
];

// 4 dark-cushion swivel lab chairs around the black drone workbench (-1.15, -3.3)
const LAB_CHAIRS: { x: number; z: number; rotY: number }[] = [
  { x: -1.75, z: -2.25, rotY: Math.PI - 0.15 },
  { x: -0.55, z: -2.28, rotY: Math.PI + 0.12 },
  { x: -1.7, z: -4.35, rotY: 0.14 },
  { x: -0.5, z: -4.32, rotY: -0.18 },
];

// 10 chrome-frame wooden chairs flanking the modular main table (x = -0.35, z = -7.4..-13.8)
const WOOD_CHAIRS: { x: number; z: number; rotY: number }[] = [
  { x: -1.52, z: -8.0, rotY: Math.PI * 0.5 + 0.08 },
  { x: -1.52, z: -9.25, rotY: Math.PI * 0.5 - 0.05 },
  { x: -1.52, z: -10.5, rotY: Math.PI * 0.5 + 0.04 },
  { x: -1.52, z: -11.75, rotY: Math.PI * 0.5 - 0.08 },
  { x: -1.52, z: -13.0, rotY: Math.PI * 0.5 + 0.06 },
  { x: 0.82, z: -8.0, rotY: -Math.PI * 0.5 - 0.06 },
  { x: 0.82, z: -9.25, rotY: -Math.PI * 0.5 + 0.08 },
  { x: 0.82, z: -10.5, rotY: -Math.PI * 0.5 - 0.04 },
  { x: 0.82, z: -11.75, rotY: -Math.PI * 0.5 + 0.06 },
  { x: 0.82, z: -13.0, rotY: -Math.PI * 0.5 - 0.09 },
];

// 6 glowing open laptops along the modular wooden research table (table top y = 0.76)
const TABLE_LAPTOPS: { x: number; z: number; rotY: number }[] = [
  { x: -0.78, z: -8.1, rotY: Math.PI * 0.5 + 0.12 },
  { x: -0.76, z: -10.45, rotY: Math.PI * 0.5 - 0.08 },
  { x: -0.78, z: -12.85, rotY: Math.PI * 0.5 + 0.1 },
  { x: 0.08, z: -8.95, rotY: -Math.PI * 0.5 - 0.1 },
  { x: 0.1, z: -11.55, rotY: -Math.PI * 0.5 + 0.12 },
  { x: 0.08, z: -13.15, rotY: -Math.PI * 0.5 - 0.06 },
];

const WORKBENCH_POS: [number, number, number] = [-1.15, 0, -3.3];
const MAIN_TABLE_POS: [number, number, number] = [-0.35, 0, -10.5];

export function LabIWillInterior() {
  const rootRef = useRef<THREE.Group>(null);
  const fan1Ref = useRef<THREE.Group>(null);
  const fan2Ref = useRef<THREE.Group>(null);

  // InstancedMesh refs for 60 FPS batched rendering
  const ledHousingRef = useRef<THREE.InstancedMesh>(null);
  const ledTubeRef = useRef<THREE.InstancedMesh>(null);
  const labChairSeatRef = useRef<THREE.InstancedMesh>(null);
  const labChairBackRef = useRef<THREE.InstancedMesh>(null);
  const labChairBaseRef = useRef<THREE.InstancedMesh>(null);
  const woodChairSeatRef = useRef<THREE.InstancedMesh>(null);
  const woodChairBackRef = useRef<THREE.InstancedMesh>(null);
  const woodChairLegRef = useRef<THREE.InstancedMesh>(null);
  const laptopBaseRef = useRef<THREE.InstancedMesh>(null);
  const laptopLidRef = useRef<THREE.InstancedMesh>(null);

  const iwillLogoTex = useMemo(() => getIWillLogoTexture(), []);

  const textures = useMemo(
    () => ({
      floorTile: createLabFloorTileTexture(13.33, 26.67),
      oakWood: createLightOakWoodTexture(4, 1),
      whiteboard: createLabWhiteboardTexture(),
      tvFeed: createTvTelemetryTexture(),
      astraMonitor: createAstraVersaMonitorTexture(),
      laptopMap: createLaptopScreenTexture('map'),
      laptopCode: createLaptopScreenTexture('code'),
      pillarDecal: createPillarDecalTexture(),
      poster0: createTechnicalPosterTexture(0),
      poster1: createTechnicalPosterTexture(1),
      photoCollage: createPhotoCollageBoardTexture(),
      corridorSticker: createCorridorItenasGlassStickerTexture(),
      orangeWallInfo: createOrangeWhiteWallInfoTexture(),
      wallTitle: createLabWallTitleTexture(),
      clock: createWallClockTexture(),
    }),
    []
  );

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((t) => t.dispose());
    };
  }, [textures]);

  // Populate all static InstancedMeshes once on mount
  useEffect(() => {
    const dummy = new THREE.Object3D();

    // 1. Suspended double-tube linear LED fixtures (10 housings + 20 glowing tubes)
    if (ledHousingRef.current && ledTubeRef.current) {
      LED_POSITIONS.forEach(([lx, lz], idx) => {
        dummy.position.set(lx, 3.16, lz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        ledHousingRef.current!.setMatrixAt(idx, dummy.matrix);

        [-0.08, 0.08].forEach((offX, tIdx) => {
          dummy.position.set(lx + offX, 3.11, lz);
          dummy.rotation.set(Math.PI / 2, 0, 0);
          dummy.updateMatrix();
          ledTubeRef.current!.setMatrixAt(idx * 2 + tIdx, dummy.matrix);
        });
      });
      ledHousingRef.current.instanceMatrix.needsUpdate = true;
      ledTubeRef.current.instanceMatrix.needsUpdate = true;
    }

    // 2. 4 Chrome-base swivel dark-cushion lab chairs around front drone workbench
    if (labChairSeatRef.current && labChairBackRef.current && labChairBaseRef.current) {
      LAB_CHAIRS.forEach((c, idx) => {
        const s = Math.sin(c.rotY);
        const co = Math.cos(c.rotY);

        dummy.position.set(c.x, 0.24, c.z);
        dummy.rotation.set(0, c.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        labChairBaseRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(c.x, 0.48, c.z);
        dummy.updateMatrix();
        labChairSeatRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(c.x - s * 0.21, 0.76, c.z - co * 0.21);
        dummy.updateMatrix();
        labChairBackRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      labChairBaseRef.current.instanceMatrix.needsUpdate = true;
      labChairSeatRef.current.instanceMatrix.needsUpdate = true;
      labChairBackRef.current.instanceMatrix.needsUpdate = true;
    }

    // 3. 10 Wooden-seat chrome-frame lecture/lab chairs around the main table (4 slender chrome legs per chair)
    if (woodChairSeatRef.current && woodChairBackRef.current && woodChairLegRef.current) {
      const legOffsets: [number, number][] = [
        [-0.18, -0.17],
        [0.18, -0.17],
        [-0.18, 0.17],
        [0.18, 0.17],
      ];
      WOOD_CHAIRS.forEach((c, idx) => {
        const s = Math.sin(c.rotY);
        const co = Math.cos(c.rotY);

        legOffsets.forEach(([ox, oz], lIdx) => {
          const wx = c.x + ox * co + oz * s;
          const wz = c.z - ox * s + oz * co;
          dummy.position.set(wx, 0.22, wz);
          dummy.rotation.set(0, c.rotY, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          woodChairLegRef.current!.setMatrixAt(idx * 4 + lIdx, dummy.matrix);
        });

        dummy.position.set(c.x, 0.46, c.z);
        dummy.rotation.set(0, c.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        woodChairSeatRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(c.x - s * 0.2, 0.74, c.z - co * 0.2);
        dummy.updateMatrix();
        woodChairBackRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      woodChairLegRef.current.instanceMatrix.needsUpdate = true;
      woodChairSeatRef.current.instanceMatrix.needsUpdate = true;
      woodChairBackRef.current.instanceMatrix.needsUpdate = true;
    }

    // 4. 6 Open glowing laptops along the modular wooden table (top y = 0.76)
    if (laptopBaseRef.current && laptopLidRef.current) {
      TABLE_LAPTOPS.forEach((lp, idx) => {
        const s = Math.sin(lp.rotY);
        const co = Math.cos(lp.rotY);

        dummy.position.set(lp.x, 0.77, lp.z);
        dummy.rotation.set(0, lp.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        laptopBaseRef.current!.setMatrixAt(idx, dummy.matrix);

        // Angled open screen lid
        dummy.position.set(lp.x - s * 0.13, 0.88, lp.z - co * 0.13);
        dummy.rotation.set(0, lp.rotY, 0);
        dummy.rotateX(-0.28);
        dummy.updateMatrix();
        laptopLidRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      laptopBaseRef.current.instanceMatrix.needsUpdate = true;
      laptopLidRef.current.instanceMatrix.needsUpdate = true;
    }
  }, []);

  // Activate strictly during Act 2 (0.185 .. 0.382) & animate the 2 ceiling fans
  useFrame((_, delta) => {
    if (!rootRef.current) return;
    const { scrollProgress } = useMissionStore.getState();
    const isActive = scrollProgress >= 0.185 && scrollProgress <= 0.382;
    rootRef.current.visible = isActive;
    if (!isActive) return;

    const clamped = Math.min(delta, 0.08);
    if (fan1Ref.current) fan1Ref.current.rotation.y += clamped * 1.45;
    if (fan2Ref.current) fan2Ref.current.rotation.y += clamped * 1.28;
  });

  // 5 folded accordion glass partition panels stacked neatly on the right side at z = -6.0
  const accordionPanels = [0, 1, 2, 3, 4];

  return (
    <group
      ref={rootRef}
      name="lab-iwill-interior"
      position={LAB_INTERIOR_ORIGIN}
      visible={false}
    >
      {/* ==================================================================== */}
      {/* SOFT MID-ROOM INTERIOR FILL LIGHTS (Zero ceiling hotspot or glare)   */}
      {/* ==================================================================== */}
      <pointLight position={[-0.6, 2.32, -3.3]} intensity={1.15} distance={10} decay={2} color="#fff7eb" />
      <pointLight position={[-0.2, 2.32, -10.2]} intensity={1.05} distance={11} decay={2} color="#f8fafc" />

      {/* ==================================================================== */}
      {/* 1. ARCHITECTURAL SHELL: FLOOR, WARM CREAM WALLS, COLUMNS & CEILING   */}
      {/* ==================================================================== */}
      {/* Ceramic tile floor (#e2e2dd, 0.6m x 0.6m grid) */}
      <mesh position={[0, 0, -ROOM_L * 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[ROOM_W, ROOM_L]} />
        <meshStandardMaterial map={textures.floorTile} roughness={0.78} metalness={0.02} />
      </mesh>

      {/* Thin black gaffer tape boundary marking the front drone test area on floor */}
      <group position={[-0.75, 0.004, -3.2]}>
        {[
          [0, 2.15, 4.7, 0.055],
          [0, -2.15, 4.7, 0.055],
          [-2.35, 0, 0.055, 4.35],
          [2.35, 0, 0.055, 4.35],
        ].map(([tx, tz, tw, td], idx) => (
          <mesh key={idx} position={[tx, 0, tz]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[tw, td]} />
            <meshStandardMaterial color="#181b20" roughness={0.85} />
          </mesh>
        ))}
      </group>

      {/* Ceiling slab (high roughness + zero metalness to prevent glare orbs) */}
      <mesh position={[0, ROOM_H, -ROOM_L * 0.5]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[ROOM_W, ROOM_L]} />
        <meshStandardMaterial color="#ece9e2" roughness={0.96} metalness={0} />
      </mesh>

      {/* Exposed transverse structural concrete ceiling beams (#b8b8b2) */}
      {[-0.2, -3.2, -6.0, -9.2, -12.4, -15.8].map((bz, idx) => (
        <mesh key={idx} position={[0, ROOM_H - 0.16, bz]}>
          <boxGeometry args={[ROOM_W, 0.32, 0.28]} />
          <meshStandardMaterial color="#b8b8b2" roughness={0.94} metalness={0} />
        </mesh>
      ))}

      {/* Front Wall (z = 0), Far Wall (z = -16), Left Wall (x = -4), Right Wall (x = +4) */}
      <mesh position={[0, ROOM_H * 0.5, 0]}>
        <boxGeometry args={[ROOM_W + 0.2, ROOM_H, 0.18]} />
        <meshStandardMaterial color="#eae6dd" roughness={0.93} metalness={0} />
      </mesh>
      <mesh position={[0, ROOM_H * 0.5, -ROOM_L]}>
        <boxGeometry args={[ROOM_W + 0.2, ROOM_H, 0.18]} />
        <meshStandardMaterial color="#eae6dd" roughness={0.93} metalness={0} />
      </mesh>
      <mesh position={[-HALF_W, ROOM_H * 0.5, -ROOM_L * 0.5]}>
        <boxGeometry args={[0.18, ROOM_H, ROOM_L]} />
        <meshStandardMaterial color="#eae6dd" roughness={0.93} metalness={0} />
      </mesh>
      {/* Right wall front segments with genuine doorway opening at z = -0.72..-1.98 for outer corridor peek */}
      <mesh position={[HALF_W, ROOM_H * 0.5, -0.36]}>
        <boxGeometry args={[0.18, ROOM_H, 0.72]} />
        <meshStandardMaterial color="#eae6dd" roughness={0.93} metalness={0} />
      </mesh>
      <mesh position={[HALF_W, 3.15, -1.35]}>
        <boxGeometry args={[0.18, 0.7, 1.28]} />
        <meshStandardMaterial color="#eae6dd" roughness={0.93} metalness={0} />
      </mesh>
      <mesh position={[HALF_W, ROOM_H * 0.5, -4.3]}>
        <boxGeometry args={[0.18, ROOM_H, 4.64]} />
        <meshStandardMaterial color="#eae6dd" roughness={0.93} metalness={0} />
      </mesh>
      <mesh position={[HALF_W, ROOM_H * 0.5, -15.4]}>
        <boxGeometry args={[0.18, ROOM_H, 1.2]} />
        <meshStandardMaterial color="#eae6dd" roughness={0.93} metalness={0} />
      </mesh>

      {/* Dark baseboard skirting running along wall bottoms */}
      <mesh position={[0, 0.06, -ROOM_L + 0.1]}>
        <boxGeometry args={[ROOM_W, 0.12, 0.04]} />
        <meshStandardMaterial color="#3b3e45" roughness={0.85} metalness={0} />
      </mesh>
      <mesh position={[-HALF_W + 0.1, 0.06, -ROOM_L * 0.5]}>
        <boxGeometry args={[0.04, 0.12, ROOM_L]} />
        <meshStandardMaterial color="#3b3e45" roughness={0.85} metalness={0} />
      </mesh>

      {/* Protruding Square Structural Concrete Columns along Left & Right Walls */}
      {[-0.25, -3.0, -6.0, -9.2, -12.4, -15.75].map((cz, idx) => (
        <group key={`col-${idx}`}>
          <mesh position={[-HALF_W + 0.18, ROOM_H * 0.5, cz]}>
            <boxGeometry args={[0.32, ROOM_H, 0.34]} />
            <meshStandardMaterial color="#dcd8cf" roughness={0.93} metalness={0} />
          </mesh>
          <mesh position={[HALF_W - 0.18, ROOM_H * 0.5, cz]}>
            <boxGeometry args={[0.32, ROOM_H, 0.34]} />
            <meshStandardMaterial color="#dcd8cf" roughness={0.93} metalness={0} />
          </mesh>
        </group>
      ))}

      {/* 2 Spinning White 3-Blade Ceiling Fans */}
      {[
        { ref: fan1Ref, z: -3.2 },
        { ref: fan2Ref, z: -10.8 },
      ].map((fan, fIdx) => (
        <group key={fIdx} position={[0, ROOM_H - 0.42, fan.z]}>
          {/* Downrod + ceiling canopy */}
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.42, 8]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.45} metalness={0.35} />
          </mesh>
          <group ref={fan.ref}>
            <mesh>
              <cylinderGeometry args={[0.14, 0.14, 0.1, 14]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.4} metalness={0.2} />
            </mesh>
            {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, bIdx) => (
              <mesh
                key={bIdx}
                position={[Math.cos(ang) * 0.42, 0, Math.sin(ang) * 0.42]}
                rotation={[0, -ang, 0.06]}
              >
                <boxGeometry args={[0.72, 0.02, 0.13]} />
                <meshStandardMaterial color="#f1f5f9" roughness={0.45} />
              </mesh>
            ))}
          </group>
        </group>
      ))}

      {/* Suspended Double-Tube Linear LED Fixtures (InstancedMesh) */}
      <instancedMesh ref={ledHousingRef} args={[undefined, undefined, LED_POSITIONS.length]}>
        <boxGeometry args={[0.26, 0.06, 1.35]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.45} metalness={0.45} />
      </instancedMesh>
      <instancedMesh ref={ledTubeRef} args={[undefined, undefined, LED_POSITIONS.length * 2]}>
        <cylinderGeometry args={[0.022, 0.022, 1.28, 8]} />
        <meshStandardMaterial
          color="#f8fafc"
          emissive="#f8fafc"
          emissiveIntensity={0.72}
          roughness={0.35}
          metalness={0}
        />
      </instancedMesh>

      {/* ==================================================================== */}
      {/* 2. MIDDLE PARTITION (z = -6.0): FOLDED GLASS ACCORDION DOORS         */}
      {/* ==================================================================== */}
      <group name="glass-accordion-partition" position={[0, 0, -6.0]}>
        {/* Full-width overhead aluminum sliding rail track */}
        <mesh position={[0, 2.86, 0]}>
          <boxGeometry args={[ROOM_W - 0.3, 0.14, 0.16]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.75} />
        </mesh>
        {/* Upper glass transom above track */}
        <mesh position={[0, 3.18, 0]}>
          <boxGeometry args={[ROOM_W - 0.4, 0.5, 0.04]} />
          <meshPhysicalMaterial
            color="#dbeafe"
            transparent
            opacity={0.24}
            roughness={0.18}
            depthWrite={false}
          />
        </mesh>

        {/* 5 Folded Accordion Panels stacked neatly along the Right Side (x = +2.65..+3.72) */}
        {accordionPanels.map((idx) => {
          const px = 2.68 + idx * 0.25;
          const foldYaw = idx % 2 === 0 ? 1.24 : -1.24;
          return (
            <group key={idx} position={[px, 1.4, 0]} rotation={[0, foldYaw, 0]}>
              {/* Aluminum perimeter stiles */}
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.92, 2.76, 0.05]} />
                <meshStandardMaterial color="#8f9aa8" roughness={0.35} metalness={0.75} />
              </mesh>
              {/* Frosted/clear glass inner pane */}
              <mesh position={[0, 0.05, 0]}>
                <boxGeometry args={[0.78, 2.48, 0.06]} />
                <meshPhysicalMaterial
                  color="#e2e8f0"
                  transparent
                  opacity={0.44}
                  roughness={0.22}
                  metalness={0.1}
                />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* ==================================================================== */}
      {/* 3. FRONT ZONE (z = 0..-6.0): ENTRY DOOR, DECAL PILLAR, POSTERS &     */}
      {/*    BLACK DRONE WORKBENCH WITH LARGE CARBON-FIBER QUADCOPTER          */}
      {/* ==================================================================== */}
      {/* Right Entry Door (Dark Brown Frame) + Glimpse of Bright Outer Corridor & Itenas Glass Logo */}
      <group position={[HALF_W - 0.02, 0, -1.35]}>
        {/* Dark brown architectural door perimeter frame */}
        <mesh position={[0, 2.75, 0]}>
          <boxGeometry args={[0.14, 0.1, 1.28]} />
          <meshStandardMaterial color="#3b281c" roughness={0.52} metalness={0.25} />
        </mesh>
        {[-0.6, 0.6].map((dz, idx) => (
          <mesh key={idx} position={[0, 1.4, dz]}>
            <boxGeometry args={[0.14, 2.8, 0.08]} />
            <meshStandardMaterial color="#3b281c" roughness={0.52} metalness={0.25} />
          </mesh>
        ))}
        <mesh position={[0, 2.18, 0]}>
          <boxGeometry args={[0.14, 0.08, 1.22]} />
          <meshStandardMaterial color="#3b281c" roughness={0.52} metalness={0.25} />
        </mesh>
        {/* Clear glass door pane letting the bright outer corridor & Itenas sticker show through */}
        <mesh position={[0, 1.08, 0]}>
          <boxGeometry args={[0.04, 2.1, 1.12]} />
          <meshPhysicalMaterial
            color="#e2e8f0"
            transparent
            opacity={0.24}
            roughness={0.12}
            metalness={0.12}
            depthWrite={false}
          />
        </mesh>
        {/* Official Lab I-Will Glass Entry Door Sticker (~0.32m wide, true aspect ratio, transparent) */}
        <mesh position={[-0.028, 1.44, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[0.34, 0.34 / IWILL_LOGO_ASPECT]} />
          <meshStandardMaterial
            map={iwillLogoTex}
            transparent
            opacity={0.85}
            alphaTest={0.02}
            roughness={0.35}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Top transom ventilation window */}
        <mesh position={[0, 2.46, 0]}>
          <boxGeometry args={[0.04, 0.48, 1.12]} />
          <meshPhysicalMaterial
            color="#cbd5e1"
            transparent
            opacity={0.32}
            roughness={0.2}
            depthWrite={false}
          />
        </mesh>
        {/* Stainless vertical pull handle */}
        <mesh position={[-0.08, 1.08, 0.38]}>
          <cylinderGeometry args={[0.016, 0.016, 0.44, 8]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.88} roughness={0.2} />
        </mesh>

        {/* Shallow Bright Cream Outer Corridor Box (~2.0m deep, self-lit emissive cream — zero extra pointLight!) */}
        <group position={[1.05, 0, 0]}>
          <mesh position={[0, 1.65, 0]}>
            <boxGeometry args={[2.0, 3.3, 2.6]} />
            <meshStandardMaterial
              color="#eee9dc"
              emissive="#f5f0e2"
              emissiveIntensity={0.48}
              roughness={0.88}
              side={THREE.BackSide}
            />
          </mesh>
          {/* Opposite corridor glass door panel displaying the orange-yellow Itenas diamond logo sticker */}
          <mesh position={[0.96, 1.32, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[1.22, 2.15]} />
            <meshStandardMaterial
              map={textures.corridorSticker}
              emissive="#fff7ed"
              emissiveMap={textures.corridorSticker}
              emissiveIntensity={0.42}
              roughness={0.3}
            />
          </mesh>
        </group>
      </group>

      {/* Structural Pillar Vertical Decals ("TEAM WORK", "WE HAVE FUN IN THIS OFFICE", "WE RESPECT") */}
      <mesh
        position={[HALF_W - 0.36, 1.75, -3.0]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        <planeGeometry args={[0.32, 2.25]} />
        <meshStandardMaterial map={textures.pillarDecal} roughness={0.72} />
      </mesh>

      {/* Framed Technical Poster + Small White AC Remote Cradle & Light Switch beside it */}
      <group position={[HALF_W - 0.1, 1.82, -3.72]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh>
          <boxGeometry args={[0.68, 0.92, 0.04]} />
          <meshStandardMaterial color="#1e2430" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0, 0.024]}>
          <planeGeometry args={[0.6, 0.84]} />
          <meshStandardMaterial map={textures.poster0} roughness={0.5} />
        </mesh>
      </group>
      {/* White AC Remote Holder + Remote & Twin Light Switch Plate */}
      <group position={[HALF_W - 0.1, 1.32, -3.26]} rotation={[0, -Math.PI / 2, 0]}>
        {/* AC remote wall holder + white remote */}
        <mesh position={[0, 0, 0.02]}>
          <boxGeometry args={[0.08, 0.14, 0.036]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.04, 0.025]}>
          <boxGeometry args={[0.056, 0.15, 0.02]} />
          <meshStandardMaterial color="#ffffff" roughness={0.4} />
        </mesh>
        {/* Twin light switch plate right beside AC remote */}
        <mesh position={[0.14, 0.02, 0.01]}>
          <boxGeometry args={[0.095, 0.095, 0.018]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.42} />
        </mesh>
        <mesh position={[0.125, 0.02, 0.022]}>
          <boxGeometry args={[0.024, 0.042, 0.01]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
        </mesh>
        <mesh position={[0.155, 0.02, 0.022]}>
          <boxGeometry args={[0.024, 0.042, 0.01]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
        </mesh>
      </group>

      {/* Framed Photo Collage Grid Board on Right Cream Wall beside Accordion Partition */}
      <group position={[HALF_W - 0.1, 1.72, -4.92]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh>
          <boxGeometry args={[1.48, 1.04, 0.045]} />
          <meshStandardMaterial color="#272e3a" roughness={0.52} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.026]}>
          <planeGeometry args={[1.4, 0.96]} />
          <meshStandardMaterial map={textures.photoCollage} roughness={0.48} />
        </mesh>
      </group>

      {/* FRONT LEFT WALL: Matching Window Bank with Brown Blinds + Slim Prototype Display Table + Orange-White Info Panel */}
      <group position={[-HALF_W + 0.1, 0, -2.95]}>
        <mesh position={[0, 1.82, 0]}>
          <boxGeometry args={[0.12, 1.56, 4.1]} />
          <meshStandardMaterial color="#5c4a3a" roughness={0.65} />
        </mesh>
        <mesh position={[0.04, 1.82, 0]}>
          <boxGeometry args={[0.05, 1.4, 3.88]} />
          <meshStandardMaterial
            color="#101a2c"
            emissive="#1e3a5f"
            emissiveIntensity={0.28}
            roughness={0.18}
            metalness={0.65}
          />
        </mesh>
        <mesh position={[0.07, 1.82, 0]}>
          <boxGeometry args={[0.06, 1.48, 0.07]} />
          <meshStandardMaterial color="#5c4a3a" roughness={0.65} />
        </mesh>
        {[0, 1, 2, 3, 4, 5, 6].map((slatIdx) => (
          <mesh
            key={slatIdx}
            position={[0.09, 2.46 - slatIdx * 0.1, 0]}
            rotation={[0, 0, 0.35]}
          >
            <boxGeometry args={[0.05, 0.012, 3.84]} />
            <meshStandardMaterial color="#7c5436" roughness={0.72} />
          </mesh>
        ))}
      </group>

      {/* Slim Long Wooden Prototype Display Table tucked cleanly under the Front Left Windows */}
      <group name="front-prototype-display-table" position={[-HALF_W + 0.42, 0, -2.95]}>
        <mesh position={[0, 0.74, 0]}>
          <boxGeometry args={[0.56, 0.045, 4.05]} />
          <meshStandardMaterial map={textures.oakWood} roughness={0.65} />
        </mesh>
        {[-1.85, 0, 1.85].map((lz, idx) =>
          [-0.22, 0.22].map((lx, j) => (
            <mesh key={`ptl-${idx}-${j}`} position={[lx, 0.36, lz]}>
              <boxGeometry args={[0.04, 0.72, 0.04]} />
              <meshStandardMaterial color="#1f2530" metalness={0.65} roughness={0.48} />
            </mesh>
          ))
        )}

        {/* 1. Acrylic Display Box housing a Mini Scale Drone Prototype */}
        <group position={[0.02, 0.765, -1.25]}>
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[0.38, 0.04, 0.48]} />
            <meshStandardMaterial color="#1e2430" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.17, 0]}>
            <boxGeometry args={[0.34, 0.28, 0.44]} />
            <meshPhysicalMaterial
              color="#e0f2fe"
              transparent
              opacity={0.28}
              roughness={0.12}
              metalness={0.1}
              depthWrite={false}
            />
          </mesh>
          {/* Mini prototype inside acrylic case */}
          <mesh position={[0, 0.11, 0]} rotation={[0, 0.4, 0]}>
            <boxGeometry args={[0.22, 0.018, 0.03]} />
            <meshStandardMaterial color="#e85a1c" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.11, 0]} rotation={[0, -1.17, 0]}>
            <boxGeometry args={[0.22, 0.018, 0.03]} />
            <meshStandardMaterial color="#e85a1c" roughness={0.45} />
          </mesh>
        </group>

        {/* 2. Scale Topographic / Architectural Terrain Mockup Block */}
        <group position={[0.02, 0.765, -0.35]}>
          <mesh position={[0, 0.03, 0]}>
            <boxGeometry args={[0.4, 0.06, 0.56]} />
            <meshStandardMaterial color="#334155" roughness={0.78} />
          </mesh>
          <mesh position={[-0.04, 0.12, -0.06]}>
            <coneGeometry args={[0.14, 0.16, 6]} />
            <meshStandardMaterial color="#475569" roughness={0.82} flatShading />
          </mesh>
          <mesh position={[0.06, 0.1, 0.1]}>
            <boxGeometry args={[0.14, 0.12, 0.16]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
          </mesh>
        </group>

        {/* 3. Electronic Flight-Controller Dev Board & Breadboard Rig */}
        <group position={[0.02, 0.765, 0.52]}>
          <mesh position={[0, 0.012, 0]}>
            <boxGeometry args={[0.3, 0.024, 0.4]} />
            <meshStandardMaterial color="#14532d" roughness={0.5} metalness={0.2} />
          </mesh>
          <mesh position={[0.04, 0.04, -0.06]}>
            <boxGeometry args={[0.1, 0.04, 0.12]} />
            <meshStandardMaterial color="#0f172a" roughness={0.45} />
          </mesh>
          <mesh position={[-0.06, 0.03, 0.1]}>
            <sphereGeometry args={[0.014, 6, 6]} />
            <meshBasicMaterial color={[0.2, 2.1, 0.7]} toneMapped={false} />
          </mesh>
        </group>

        {/* 4. Compact Black & Orange Equipment / Spare Parts Case */}
        <group position={[0.0, 0.765, 1.38]}>
          <mesh position={[0, 0.08, 0]}>
            <boxGeometry args={[0.36, 0.16, 0.52]} />
            <meshStandardMaterial color="#1c222d" roughness={0.58} />
          </mesh>
          <mesh position={[0.185, 0.09, 0]}>
            <boxGeometry args={[0.015, 0.04, 0.36]} />
            <meshStandardMaterial color="#e85a1c" roughness={0.45} />
          </mesh>
        </group>
      </group>

      {/* Thin Orange-White Accent Information Panel between Front Window Corner & Main Room */}
      <group position={[-HALF_W + 0.11, 1.78, -5.45]} rotation={[0, Math.PI / 2, 0]}>
        <mesh>
          <boxGeometry args={[0.84, 1.18, 0.035]} />
          <meshStandardMaterial color="#e85a1c" roughness={0.48} />
        </mesh>
        <mesh position={[0, 0, 0.022]}>
          <planeGeometry args={[0.78, 1.12]} />
          <meshStandardMaterial map={textures.orangeWallInfo} roughness={0.46} />
        </mesh>
      </group>

      {/* BLACK RESEARCH DRONE WORKBENCH (2.4m x 1.2m x 0.78m) */}
      <group name="drone-workbench" position={WORKBENCH_POS}>
        {/* Sturdy matte black tabletop */}
        <mesh position={[0, 0.76, 0]}>
          <boxGeometry args={[2.4, 0.055, 1.2]} />
          <meshStandardMaterial color="#1b1f27" roughness={0.62} metalness={0.18} />
        </mesh>
        {/* 4 Square steel workbench legs + crossbars */}
        {[
          [-1.1, -0.5],
          [1.1, -0.5],
          [-1.1, 0.5],
          [1.1, 0.5],
        ].map(([lx, lz], idx) => (
          <mesh key={idx} position={[lx, 0.37, lz]}>
            <boxGeometry args={[0.06, 0.74, 0.06]} />
            <meshStandardMaterial color="#141820" roughness={0.5} metalness={0.65} />
          </mesh>
        ))}
        <mesh position={[0, 0.22, -0.5]}>
          <boxGeometry args={[2.16, 0.04, 0.04]} />
          <meshStandardMaterial color="#141820" roughness={0.5} metalness={0.65} />
        </mesh>

        {/* LARGE BLACK CARBON-FIBER QUADCOPTER ON WORKBENCH (Span ~1.08m) */}
        <group position={[-0.06, 0.79, 0.02]} rotation={[0, 0.36, 0]}>
          {/* Dual carbon landing skids */}
          {[-0.22, 0.22].map((sx, idx) => (
            <group key={idx} position={[sx, 0.015, 0]}>
              <mesh position={[0, 0.01, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.014, 0.014, 0.52, 8]} />
                <meshStandardMaterial color="#141820" roughness={0.4} metalness={0.7} />
              </mesh>
              {[-0.14, 0.14].map((sz, j) => (
                <mesh key={j} position={[0, 0.11, sz]} rotation={[0, 0, sx > 0 ? 0.22 : -0.22]}>
                  <cylinderGeometry args={[0.012, 0.012, 0.22, 8]} />
                  <meshStandardMaterial color="#1c222e" roughness={0.4} metalness={0.7} />
                </mesh>
              ))}
            </group>
          ))}
          {/* White payload box slung neatly under carbon deck */}
          <mesh position={[0, 0.13, 0]}>
            <boxGeometry args={[0.22, 0.13, 0.28]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.42} metalness={0.08} />
          </mesh>
          {/* Matte carbon-fiber center deck & avionics dome */}
          <mesh position={[0, 0.23, 0]}>
            <boxGeometry args={[0.32, 0.05, 0.36]} />
            <meshStandardMaterial color="#161b24" roughness={0.38} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.28, -0.02]}>
            <boxGeometry args={[0.16, 0.06, 0.22]} />
            <meshStandardMaterial color="#252e3d" roughness={0.42} metalness={0.65} />
          </mesh>
          {/* GPS mast */}
          <mesh position={[0, 0.36, -0.1]}>
            <cylinderGeometry args={[0.008, 0.008, 0.14, 6]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.43, -0.1]}>
            <cylinderGeometry args={[0.035, 0.035, 0.018, 12]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} />
          </mesh>
          {/* X-Frame Carbon Arms + 4 Motors & Propellers */}
          {[Math.PI / 4, -Math.PI / 4].map((rot, idx) => (
            <mesh key={idx} position={[0, 0.235, 0]} rotation={[0, rot, 0]}>
              <boxGeometry args={[1.08, 0.028, 0.038]} />
              <meshStandardMaterial color="#181e28" roughness={0.38} metalness={0.75} />
            </mesh>
          ))}
          {[
            [0.37, 0.37],
            [-0.37, 0.37],
            [0.37, -0.37],
            [-0.37, -0.37],
          ].map(([mx, mz], idx) => (
            <group key={idx} position={[mx, 0.26, mz]}>
              <mesh>
                <cylinderGeometry args={[0.032, 0.036, 0.045, 12]} />
                <meshStandardMaterial color="#334155" roughness={0.3} metalness={0.85} />
              </mesh>
              {/* Idle carbon propeller blades */}
              <mesh position={[0, 0.032, 0]} rotation={[0, idx * 0.7, 0]}>
                <boxGeometry args={[0.38, 0.008, 0.032]} />
                <meshStandardMaterial color="#0f131a" roughness={0.35} metalness={0.5} />
              </mesh>
            </group>
          ))}
        </group>

        {/* SECOND MEDIUM CUSTOM QUADCOPTER (~0.45m arm span, dark carbon + orange-red standoffs + FC) */}
        <group position={[0.74, 0.79, 0.14]} rotation={[0, -0.45, 0]}>
          {/* Slender carbon landing skids */}
          {[-0.1, 0.1].map((sx, idx) => (
            <group key={idx} position={[sx, 0.01, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.007, 0.007, 0.24, 6]} />
                <meshStandardMaterial color="#141820" roughness={0.4} metalness={0.7} />
              </mesh>
              {[-0.06, 0.06].map((sz, j) => (
                <mesh key={j} position={[0, 0.048, sz]} rotation={[0, 0, sx > 0 ? 0.18 : -0.18]}>
                  <cylinderGeometry args={[0.006, 0.006, 0.095, 6]} />
                  <meshStandardMaterial color="#1f2734" roughness={0.45} metalness={0.7} />
                </mesh>
              ))}
            </group>
          ))}
          {/* Lower & upper carbon center deck plates */}
          <mesh position={[0, 0.095, 0]}>
            <boxGeometry args={[0.14, 0.014, 0.16]} />
            <meshStandardMaterial color="#151b24" roughness={0.38} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.145, 0]}>
            <boxGeometry args={[0.12, 0.014, 0.14]} />
            <meshStandardMaterial color="#151b24" roughness={0.38} metalness={0.75} />
          </mesh>
          {/* 4 Orange-Red Anodized Standoffs connecting center decks */}
          {[
            [-0.05, -0.055],
            [0.05, -0.055],
            [-0.05, 0.055],
            [0.05, 0.055],
          ].map(([ox, oz], idx) => (
            <mesh key={idx} position={[ox, 0.12, oz]}>
              <cylinderGeometry args={[0.007, 0.007, 0.05, 8]} />
              <meshStandardMaterial
                color="#ea431f"
                emissive="#c93616"
                emissiveIntensity={0.2}
                metalness={0.65}
                roughness={0.32}
              />
            </mesh>
          ))}
          {/* Compact Flight Controller module centered between standoffs */}
          <mesh position={[0, 0.118, 0]}>
            <boxGeometry args={[0.068, 0.024, 0.068]} />
            <meshStandardMaterial color="#1d4ed8" roughness={0.4} metalness={0.35} />
          </mesh>
          {/* 0.45m X-Frame Carbon Arms + 4 Mini Motors & Propellers */}
          {[Math.PI / 4, -Math.PI / 4].map((rot, idx) => (
            <mesh key={idx} position={[0, 0.1, 0]} rotation={[0, rot, 0]}>
              <boxGeometry args={[0.45, 0.014, 0.02]} />
              <meshStandardMaterial color="#181e28" roughness={0.38} metalness={0.75} />
            </mesh>
          ))}
          {[
            [0.155, 0.155],
            [-0.155, 0.155],
            [0.155, -0.155],
            [-0.155, -0.155],
          ].map(([mx, mz], idx) => (
            <group key={idx} position={[mx, 0.115, mz]}>
              <mesh>
                <cylinderGeometry args={[0.018, 0.02, 0.024, 10]} />
                <meshStandardMaterial color="#ea431f" roughness={0.35} metalness={0.75} />
              </mesh>
              <mesh position={[0, 0.018, 0]} rotation={[0, idx * 0.85, 0]}>
                <boxGeometry args={[0.17, 0.005, 0.016]} />
                <meshStandardMaterial color="#0f131a" roughness={0.35} />
              </mesh>
            </group>
          ))}
        </group>

        {/* RC TRANSMITTER (REMOTE CONTROLLER) with Dual Sticks & Short Antenna near Front Laptop */}
        <group position={[-0.36, 0.79, 0.44]} rotation={[0, 0.22, 0]}>
          {/* Matte black handheld transmitter body */}
          <mesh position={[0, 0.028, 0]}>
            <boxGeometry args={[0.21, 0.052, 0.16]} />
            <meshStandardMaterial color="#181c24" roughness={0.55} metalness={0.28} />
          </mesh>
          {/* Dual metallic gimbal rings + control sticks */}
          {[-0.055, 0.055].map((gx, idx) => (
            <group key={idx} position={[gx, 0.056, -0.01]}>
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.02, 0.028, 16]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.022, 0]} rotation={[idx === 0 ? 0.12 : -0.08, 0, 0.08]}>
                <cylinderGeometry args={[0.004, 0.005, 0.044, 6]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
              </mesh>
            </group>
          ))}
          {/* Small glowing telemetry OLED status screen */}
          <mesh position={[0, 0.056, 0.044]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.072, 0.036]} />
            <meshStandardMaterial
              color="#0ea5e9"
              emissive="#38bdf8"
              emissiveIntensity={0.75}
              roughness={0.2}
            />
          </mesh>
          {/* Short angled black SMA antenna */}
          <mesh position={[0, 0.07, -0.095]} rotation={[-0.55, 0, 0]}>
            <cylinderGeometry args={[0.005, 0.007, 0.12, 8]} />
            <meshStandardMaterial color="#111620" roughness={0.5} />
          </mesh>
        </group>

        {/* Standing 27" Monitor displaying Bold Blue "ASTRA VERSA" + White Quadcopter Diagram */}
        <group position={[-0.82, 0.79, -0.3]} rotation={[0, 0.44, 0]}>
          <mesh position={[0, 0.015, 0]}>
            <boxGeometry args={[0.24, 0.02, 0.18]} />
            <meshStandardMaterial color="#1e2430" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.16, -0.04]}>
            <boxGeometry args={[0.04, 0.3, 0.03]} />
            <meshStandardMaterial color="#1e2430" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.32, 0]}>
            <boxGeometry args={[0.66, 0.38, 0.03]} />
            <meshStandardMaterial color="#111620" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.32, 0.018]}>
            <planeGeometry args={[0.62, 0.34]} />
            <meshStandardMaterial
              map={textures.astraMonitor}
              emissive="#dbeafe"
              emissiveMap={textures.astraMonitor}
              emissiveIntensity={0.58}
              roughness={0.26}
            />
          </mesh>
        </group>

        {/* Workbench Laptop #1 (Left: Route / Telemetry Map) */}
        <group position={[-0.88, 0.79, 0.3]} rotation={[0, 0.36, 0]}>
          <mesh position={[0, 0.01, 0]}>
            <boxGeometry args={[0.34, 0.016, 0.24]} />
            <meshStandardMaterial color="#273040" metalness={0.7} roughness={0.35} />
          </mesh>
          <group position={[0, 0.018, -0.115]} rotation={[-0.25, 0, 0]}>
            <mesh position={[0, 0.11, 0]}>
              <boxGeometry args={[0.34, 0.22, 0.012]} />
              <meshStandardMaterial color="#1e2532" metalness={0.65} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.11, 0.008]}>
              <planeGeometry args={[0.31, 0.19]} />
              <meshStandardMaterial
                map={textures.laptopMap}
                emissive="#ffffff"
                emissiveMap={textures.laptopMap}
                emissiveIntensity={0.75}
                roughness={0.25}
              />
            </mesh>
          </group>
        </group>

        {/* Workbench Laptop #2 (Right: Firmware Code Editor, clear of medium drone) */}
        <group position={[0.92, 0.79, -0.34]} rotation={[0, -0.48, 0]}>
          <mesh position={[0, 0.01, 0]}>
            <boxGeometry args={[0.34, 0.016, 0.24]} />
            <meshStandardMaterial color="#273040" metalness={0.7} roughness={0.35} />
          </mesh>
          <group position={[0, 0.018, -0.115]} rotation={[-0.25, 0, 0]}>
            <mesh position={[0, 0.11, 0]}>
              <boxGeometry args={[0.34, 0.22, 0.012]} />
              <meshStandardMaterial color="#1e2532" metalness={0.65} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.11, 0.008]}>
              <planeGeometry args={[0.31, 0.19]} />
              <meshStandardMaterial
                map={textures.laptopCode}
                emissive="#ffffff"
                emissiveMap={textures.laptopCode}
                emissiveIntensity={0.72}
                roughness={0.25}
              />
            </mesh>
          </group>
        </group>

        {/* Black Power Strip with Red Switch, Tool Tray & Small Spare Parts */}
        <mesh position={[-0.24, 0.802, -0.44]} rotation={[0, 0.1, 0]}>
          <boxGeometry args={[0.32, 0.032, 0.075]} />
          <meshStandardMaterial color="#181c24" roughness={0.6} />
        </mesh>
        <mesh position={[-0.12, 0.82, -0.44]}>
          <boxGeometry args={[0.025, 0.012, 0.025]} />
          <meshBasicMaterial color={[2.2, 0.3, 0.2]} toneMapped={false} />
        </mesh>
        {/* Small orange tool caddy & screwdrivers */}
        <mesh position={[0.98, 0.815, 0.36]}>
          <boxGeometry args={[0.24, 0.05, 0.16]} />
          <meshStandardMaterial color="#e85a1c" roughness={0.55} />
        </mesh>
        <mesh position={[-0.32, 0.8, 0.42]} rotation={[0, 0.45, 0]}>
          <boxGeometry args={[0.22, 0.015, 0.03]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>

      {/* 4 Instanced Swivel Lab Chairs around Black Workbench */}
      <instancedMesh ref={labChairBaseRef} args={[undefined, undefined, LAB_CHAIRS.length]}>
        <cylinderGeometry args={[0.03, 0.24, 0.46, 8]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.28} />
      </instancedMesh>
      <instancedMesh ref={labChairSeatRef} args={[undefined, undefined, LAB_CHAIRS.length]}>
        <boxGeometry args={[0.46, 0.07, 0.44]} />
        <meshStandardMaterial color="#1f2530" roughness={0.78} />
      </instancedMesh>
      <instancedMesh ref={labChairBackRef} args={[undefined, undefined, LAB_CHAIRS.length]}>
        <boxGeometry args={[0.44, 0.46, 0.07]} />
        <meshStandardMaterial color="#1f2530" roughness={0.78} />
      </instancedMesh>

      {/* ==================================================================== */}
      {/* 4. MAIN ZONE (z = -6.0..-16.0): WINDOWS + BLINDS + AC, WOODEN TABLE, */}
      {/*    GLASS OFFICE PARTITION, WHITEBOARD, ROLLING TV & PROTOTYPE CORNER */}
      {/* ==================================================================== */}
      {/* Left Wall Long Window Bank + Half-Open Brown Horizontal Blinds */}
      <group position={[-HALF_W + 0.1, 0, -10.6]}>
        {/* Outer wood/aluminum window frame */}
        <mesh position={[0, 1.82, 0]}>
          <boxGeometry args={[0.12, 1.56, 7.8]} />
          <meshStandardMaterial color="#5c4a3a" roughness={0.65} />
        </mesh>
        {/* Night exterior glass pane */}
        <mesh position={[0.04, 1.82, 0]}>
          <boxGeometry args={[0.05, 1.4, 7.56]} />
          <meshStandardMaterial
            color="#101a2c"
            emissive="#1e3a5f"
            emissiveIntensity={0.28}
            roughness={0.18}
            metalness={0.65}
          />
        </mesh>
        {/* Vertical window mullions */}
        {[-2.5, 0, 2.5].map((mz, idx) => (
          <mesh key={idx} position={[0.07, 1.82, mz]}>
            <boxGeometry args={[0.06, 1.48, 0.07]} />
            <meshStandardMaterial color="#5c4a3a" roughness={0.65} />
          </mesh>
        ))}
        {/* Half-open Brown Horizontal Venetian Blind Slats covering upper half of window */}
        {[0, 1, 2, 3, 4, 5, 6].map((slatIdx) => (
          <mesh
            key={slatIdx}
            position={[0.09, 2.46 - slatIdx * 0.1, 0]}
            rotation={[0, 0, 0.35]}
          >
            <boxGeometry args={[0.05, 0.012, 7.5]} />
            <meshStandardMaterial color="#7c5436" roughness={0.72} />
          </mesh>
        ))}
      </group>

      {/* High White Split AC Unit mounted top-left of Main Room */}
      <group position={[-HALF_W + 0.24, 2.94, -7.1]}>
        <mesh>
          <boxGeometry args={[0.26, 0.32, 1.15]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.42} metalness={0.1} />
        </mesh>
        <mesh position={[0.135, -0.09, 0]}>
          <boxGeometry args={[0.02, 0.05, 0.96]} />
          <meshStandardMaterial color="#475569" roughness={0.6} />
        </mesh>
        {/* Tiny green AC power LED */}
        <mesh position={[0.138, 0.04, 0.42]}>
          <sphereGeometry args={[0.012, 6, 6]} />
          <meshBasicMaterial color={[0.2, 2.2, 0.6]} toneMapped={false} />
        </mesh>
      </group>

      {/* MODULAR LONG WOODEN RESEARCH TABLE (#c89f6d top, dark steel legs & cable spine) */}
      <group name="main-wooden-table" position={MAIN_TABLE_POS}>
        <mesh position={[0, 0.74, 0]}>
          <boxGeometry args={[1.5, 0.05, 6.4]} />
          <meshStandardMaterial map={textures.oakWood} roughness={0.65} metalness={0.05} />
        </mesh>
        {/* Dark steel table legs */}
        {[-2.95, -0.95, 1.05, 2.95].map((lz, idx) =>
          [-0.62, 0.62].map((lx, j) => (
            <mesh key={`${idx}-${j}`} position={[lx, 0.36, lz]}>
              <boxGeometry args={[0.055, 0.72, 0.055]} />
              <meshStandardMaterial color="#1f2530" roughness={0.5} metalness={0.68} />
            </mesh>
          ))
        )}
        {/* Neat central cable management power spine along the tabletop */}
        <mesh position={[0, 0.78, 0]}>
          <boxGeometry args={[0.12, 0.032, 5.2]} />
          <meshStandardMaterial color="#202632" roughness={0.65} />
        </mesh>
      </group>

      {/* 10 Instanced Wooden-Seat Chrome-Frame Chairs around Main Table (40 clean chrome legs in 1 draw call) */}
      <instancedMesh ref={woodChairLegRef} args={[undefined, undefined, WOOD_CHAIRS.length * 4]}>
        <cylinderGeometry args={[0.014, 0.014, 0.44, 6]} />
        <meshStandardMaterial color="#a6b0be" metalness={0.85} roughness={0.25} />
      </instancedMesh>
      <instancedMesh ref={woodChairSeatRef} args={[undefined, undefined, WOOD_CHAIRS.length]}>
        <boxGeometry args={[0.44, 0.045, 0.42]} />
        <meshStandardMaterial map={textures.oakWood} roughness={0.66} />
      </instancedMesh>
      <instancedMesh ref={woodChairBackRef} args={[undefined, undefined, WOOD_CHAIRS.length]}>
        <boxGeometry args={[0.42, 0.34, 0.04]} />
        <meshStandardMaterial map={textures.oakWood} roughness={0.66} />
      </instancedMesh>

      {/* 6 Instanced Open Glowing Laptops along Main Table */}
      <instancedMesh ref={laptopBaseRef} args={[undefined, undefined, TABLE_LAPTOPS.length]}>
        <boxGeometry args={[0.32, 0.016, 0.22]} />
        <meshStandardMaterial color="#2a3342" metalness={0.7} roughness={0.35} />
      </instancedMesh>
      <instancedMesh ref={laptopLidRef} args={[undefined, undefined, TABLE_LAPTOPS.length]}>
        <boxGeometry args={[0.32, 0.21, 0.014]} />
        <meshStandardMaterial
          map={textures.laptopCode}
          emissive="#bae6fd"
          emissiveMap={textures.laptopCode}
          emissiveIntensity={0.52}
          roughness={0.28}
        />
      </instancedMesh>

      {/* Right Wall Internal Glass Office Partition (z = -6.6..-14.8) + Wall Speaker */}
      <group position={[HALF_W, 0, -10.7]}>
        {/* Dimly-lit recessed inner room volume behind the glass office wall for true architectural depth */}
        <mesh position={[1.1, ROOM_H * 0.5, 0]}>
          <boxGeometry args={[2.1, ROOM_H - 0.1, 8.1]} />
          <meshStandardMaterial color="#1a2230" roughness={0.9} side={THREE.BackSide} />
        </mesh>
        {/* Lower solid drywall kneewall */}
        <mesh position={[-0.02, 0.48, 0]}>
          <boxGeometry args={[0.12, 0.96, 8.2]} />
          <meshStandardMaterial color="#dcd8cf" roughness={0.85} />
        </mesh>
        {/* Full-length aluminum-framed clear glass office partition */}
        <mesh position={[-0.02, 1.98, 0]}>
          <boxGeometry args={[0.05, 2.04, 8.1]} />
          <meshPhysicalMaterial
            color="#cbd5e1"
            transparent
            opacity={0.26}
            roughness={0.14}
            metalness={0.15}
          />
        </mesh>
        {/* Aluminum vertical mullions + internal glass door outline */}
        {[-3.95, -2.0, 0, 1.2, 2.35, 3.95].map((mz, idx) => (
          <mesh key={idx} position={[-0.02, 1.98, mz]}>
            <boxGeometry args={[0.09, 2.1, 0.07]} />
            <meshStandardMaterial color="#8c96a4" metalness={0.75} roughness={0.35} />
          </mesh>
        ))}
        <mesh position={[-0.02, 2.98, 0]}>
          <boxGeometry args={[0.1, 0.08, 8.2]} />
          <meshStandardMaterial color="#8c96a4" metalness={0.75} roughness={0.35} />
        </mesh>
        {/* Small black wall-mounted room speaker on upper mullion */}
        <mesh position={[-0.18, 2.68, -2.0]} rotation={[0.18, -0.35, 0]}>
          <boxGeometry args={[0.2, 0.28, 0.18]} />
          <meshStandardMaterial color="#181c24" roughness={0.55} />
        </mesh>
      </group>

      {/* ==================================================================== */}
      {/* 5. FAR WALL (z = -16.0): WIDE "LAB I-WILL" / "DISCOVER IWILL"        */}
      {/*    WHITEBOARD, ROLLING TV, PROTOTYPE TABLE, PA SPEAKER & WALL CLOCK  */}
      {/* ==================================================================== */}
      {/* Wide Whiteboard + Projected "DISCOVER IWILL" Presentation */}
      <group position={[0.18, 1.76, -ROOM_L + 0.12]}>
        <mesh>
          <boxGeometry args={[4.75, 1.66, 0.06]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.72} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.036]}>
          <planeGeometry args={[4.62, 1.54]} />
          <meshStandardMaterial
            map={textures.whiteboard}
            emissive="#ffffff"
            emissiveMap={textures.whiteboard}
            emissiveIntensity={0.03}
            roughness={0.72}
            metalness={0}
            toneMapped
          />
        </mesh>
        {/* Aluminum marker ledge */}
        <mesh position={[0, -0.84, 0.08]}>
          <boxGeometry args={[4.5, 0.03, 0.12]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.75} roughness={0.35} />
        </mesh>
      </group>

      {/* Official Lab I-Will Logo + "LAB I-WILL" + Full Official Name centered above the Whiteboard */}
      {/* Placed cleanly +0.025m in front of inner far wall surface (-15.91) with zero white box or z-fighting */}
      <group position={[-0.25, 2.89, -ROOM_L + 0.115]}>
        <mesh position={[-1.36, 0.01, 0]}>
          <planeGeometry args={[0.52, 0.52 / IWILL_LOGO_ASPECT]} />
          <meshStandardMaterial
            map={iwillLogoTex}
            transparent
            alphaTest={0.04}
            roughness={0.86}
            metalness={0}
          />
        </mesh>
        <mesh position={[0.32, -0.01, 0]}>
          <planeGeometry args={[2.6, 0.5]} />
          <meshStandardMaterial
            map={textures.wallTitle}
            transparent
            alphaTest={0.04}
            roughness={0.86}
            metalness={0}
          />
        </mesh>
      </group>

      {/* Round Analog Wall Clock balanced cleanly to the upper-right above the Whiteboard */}
      <group position={[2.16, 2.9, -ROOM_L + 0.12]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.24, 0.24, 0.05, 24]} />
          <meshStandardMaterial color="#1e293b" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0, 0.028]}>
          <circleGeometry args={[0.22, 24]} />
          <meshStandardMaterial map={textures.clock} roughness={0.4} />
        </mesh>
      </group>

      {/* Large Black Flatscreen TV on Rolling Wheeled Stand (Far-Left Corner) */}
      <group position={[-2.88, 0, -14.85]} rotation={[0, 0.4, 0]}>
        {/* Wheeled base frame */}
        <mesh position={[0, 0.06, 0]}>
          <boxGeometry args={[1.05, 0.06, 0.62]} />
          <meshStandardMaterial color="#181c24" metalness={0.6} roughness={0.45} />
        </mesh>
        {[-0.36, 0.36].map((sx, idx) => (
          <mesh key={idx} position={[sx, 0.85, 0]}>
            <cylinderGeometry args={[0.028, 0.028, 1.56, 8]} />
            <meshStandardMaterial color="#273040" metalness={0.75} roughness={0.35} />
          </mesh>
        ))}
        {/* 65" Black TV bezel + illuminated Astra Versa telemetry dashboard */}
        <mesh position={[0, 1.66, 0.04]}>
          <boxGeometry args={[1.56, 0.92, 0.06]} />
          <meshStandardMaterial color="#10141c" roughness={0.4} metalness={0.3} />
        </mesh>
        <mesh position={[0, 1.66, 0.075]}>
          <planeGeometry args={[1.48, 0.84]} />
          <meshStandardMaterial
            map={textures.tvFeed}
            emissive="#ffffff"
            emissiveMap={textures.tvFeed}
            emissiveIntensity={0.62}
            roughness={0.25}
          />
        </mesh>
      </group>

      {/* Small Prototype Table with Scale Drone Rig (Far-Right) */}
      <group position={[2.25, 0, -15.0]}>
        <mesh position={[0, 0.72, 0]}>
          <boxGeometry args={[1.15, 0.045, 0.65]} />
          <meshStandardMaterial map={textures.oakWood} roughness={0.68} />
        </mesh>
        {[
          [-0.5, -0.26],
          [0.5, -0.26],
          [-0.5, 0.26],
          [0.5, 0.26],
        ].map(([lx, lz], idx) => (
          <mesh key={idx} position={[lx, 0.35, lz]}>
            <boxGeometry args={[0.04, 0.7, 0.04]} />
            <meshStandardMaterial color="#202632" metalness={0.65} roughness={0.45} />
          </mesh>
        ))}
        {/* Prototype airframe test rig + LiPo battery pack */}
        <mesh position={[-0.18, 0.82, 0]} rotation={[0, 0.5, 0]}>
          <boxGeometry args={[0.42, 0.02, 0.04]} />
          <meshStandardMaterial color="#e85a1c" roughness={0.45} />
        </mesh>
        <mesh position={[-0.18, 0.82, 0]} rotation={[0, -1.07, 0]}>
          <boxGeometry args={[0.42, 0.02, 0.04]} />
          <meshStandardMaterial color="#e85a1c" roughness={0.45} />
        </mesh>
        <mesh position={[0.28, 0.79, 0.06]}>
          <boxGeometry args={[0.22, 0.09, 0.14]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} />
        </mesh>
      </group>

      {/* Black PA Speaker on Stand (Far-Right Corner) */}
      <group position={[3.32, 0, -15.15]} rotation={[0, -0.45, 0]}>
        <mesh position={[0, 0.48, 0]}>
          <cylinderGeometry args={[0.025, 0.03, 0.96, 8]} />
          <meshStandardMaterial color="#181c24" metalness={0.7} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.04, 0.32, 0.1, 6]} />
          <meshStandardMaterial color="#181c24" metalness={0.6} roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.24, 0]}>
          <boxGeometry args={[0.42, 0.66, 0.36]} />
          <meshStandardMaterial color="#141820" roughness={0.62} />
        </mesh>
        {/* Front acoustic grille */}
        <mesh position={[0, 1.24, 0.185]}>
          <planeGeometry args={[0.36, 0.58]} />
          <meshStandardMaterial color="#252c38" roughness={0.75} metalness={0.3} />
        </mesh>
      </group>
    </group>
  );
}
