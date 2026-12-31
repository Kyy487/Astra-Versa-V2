import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { OrientedBuildingBox } from '../../../utils/geojsonToThree';
import { createCheckerboardWallTexture } from '../../../utils/proceduralTextures';
import { createOfficialOrangeTowerTexture } from '../../../utils/itenasTextures';
import {
  createLightPoolTexture,
  createPerforatedWhitePanelTexture,
} from '../../../utils/frontageTextures';
import {
  createBacklitRooftopLettersTexture,
  createBuildingPlaqueTexture,
  createElektroLiveWindowTexture,
} from '../../../utils/campusDetailsTextures';

interface Props {
  orangeObb: OrientedBuildingBox | null;
}

interface MotoInstance {
  x: number;
  z: number;
  rotY: number;
  color: string;
}

const MOTO_COLORS = [
  '#141820', // matte black
  '#272e3a', // dark charcoal
  '#7c8696', // silver
  '#1c2940', // dark navy
  '#3e2525', // dark maroon
  '#2e3644', // graphite
  '#aeb6c4', // pearl white-grey
];

export function OrangeFacadeBuilding({ orangeObb }: Props) {
  const motoBodyRef = useRef<THREE.InstancedMesh>(null);
  const motoHeadRef = useRef<THREE.InstancedMesh>(null);
  const motoWheelRef = useRef<THREE.InstancedMesh>(null);
  const bollardPostRef = useRef<THREE.InstancedMesh>(null);
  const bollardCapRef = useRef<THREE.InstancedMesh>(null);
  const bollardPoolRef = useRef<THREE.InstancedMesh>(null);

  const {
    towerTex,
    roofSignTex,
    checkerTex,
    perfPanelTex,
    winTex0,
    winTex1,
    winTex2,
    plaqueTex,
    poolTex,
    gableGeo,
    motoList,
    motoLinesGeo,
    shadeTrees,
    bollardLights,
  } = useMemo(() => {
    const tTex = createOfficialOrangeTowerTexture();
    const rTex = createBacklitRooftopLettersTexture();
    const cTex = createCheckerboardWallTexture();
    const pTex = createPerforatedWhitePanelTexture();
    const w0 = createElektroLiveWindowTexture(0);
    const w1 = createElektroLiveWindowTexture(1);
    const w2 = createElektroLiveWindowTexture(2);
    const pqTex = createBuildingPlaqueTexture('G-01', 'ELEKTRO');
    const plTex = createLightPoolTexture();

    // Solid triangular cream gable tympanum seated flush on top of the East checkerboard wall
    // (peak strictly <= 1.25m above main roof h=15.2m so it stays below the 16.6m orange tower parapet)
    let gGeo: THREE.ShapeGeometry | null = null;
    if (orangeObb) {
      const span = orangeObb.depth - 0.6;
      const shape = new THREE.Shape();
      shape.moveTo(-span * 0.5, 0);
      shape.lineTo(span * 0.5, 0);
      shape.lineTo(0, 1.22);
      shape.closePath();
      gGeo = new THREE.ShapeGeometry(shape);
    }

    const motos: MotoInstance[] = [];
    const lineVerts: number[] = [];
    const trees: [number, number][] = [];
    const bollards: [number, number][] = [];

    if (orangeObb) {
      const halfW = orangeObb.width * 0.5; // ~23.5m
      const halfD = orangeObb.depth * 0.5; // ~9.7m
      const yLine = 0.21;

      // 4 Low architectural garden bollard lights illuminating front parking yard & entry plaza
      bollards.push(
        [-halfW + 3.0, halfD + 6.4],
        [-halfW + 13.5, halfD + 6.4],
        [-halfW + 24.0, halfD + 6.4],
        [halfW - 9.5, halfD + 6.4]
      );

      // 1. Front motorcycle parking yard (between building front & orange fence along Jl. Mustofa)
      // Two neat rows along Z = halfD + 8.5 and halfD + 12.8 across left-center front (-halfW+1..+6)
      const frontRowsZ = [halfD + 8.8, halfD + 13.2];
      frontRowsZ.forEach((rz, rIdx) => {
        lineVerts.push(-halfW + 0.5, yLine, rz - 1.1, 7.5, yLine, rz - 1.1);
        lineVerts.push(-halfW + 0.5, yLine, rz + 1.1, 7.5, yLine, rz + 1.1);
        for (let i = 0; i < 22; i += 1) {
          // Leave subtle realistic gaps
          if (i === 9 || i === 18) continue;
          const mx = -halfW + 1.4 + i * 1.38;
          motos.push({
            x: mx,
            z: rz + ((i + rIdx) % 2 === 0 ? 0.06 : -0.06),
            rotY: rIdx === 0 ? Math.PI + (i % 3 - 1) * 0.06 : (i % 3 - 1) * 0.06,
            color: MOTO_COLORS[(i * 3 + rIdx) % MOTO_COLORS.length],
          });
        }
      });

      // 2. West side motorcycle parking yard (-halfW - 3.6 & -halfW - 7.8)
      const sideColsX = [-halfW - 3.8, -halfW - 8.2];
      sideColsX.forEach((cx, cIdx) => {
        lineVerts.push(cx - 1.1, yLine, -halfD + 2.0, cx - 1.1, yLine, halfD + 12.0);
        lineVerts.push(cx + 1.1, yLine, -halfD + 2.0, cx + 1.1, yLine, halfD + 12.0);
        for (let j = 0; j < 18; j += 1) {
          if (j === 6 || j === 13) continue;
          const mz = -halfD + 3.0 + j * 1.55;
          motos.push({
            x: cx + ((j + cIdx) % 2 === 0 ? 0.05 : -0.05),
            z: mz,
            rotY: cIdx === 0 ? Math.PI * 0.5 : -Math.PI * 0.5,
            color: MOTO_COLORS[(j * 5 + cIdx + 1) % MOTO_COLORS.length],
          });
        }
      });

      // 3 well-spaced shade trees tucked over the left/west motorcycle rows (keeping Orange Tower & Gate clear)
      trees.push(
        [-halfW - 1.2, halfD + 11.0],
        [-halfW + 8.5, halfD + 11.0],
        [-halfW - 6.0, 2.5]
      );
    }

    const lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineVerts, 3));

    return {
      towerTex: tTex,
      roofSignTex: rTex,
      checkerTex: cTex,
      perfPanelTex: pTex,
      winTex0: w0,
      winTex1: w1,
      winTex2: w2,
      plaqueTex: pqTex,
      poolTex: plTex,
      gableGeo: gGeo,
      motoList: motos,
      motoLinesGeo: lGeo,
      shadeTrees: trees,
      bollardLights: bollards,
    };
  }, [orangeObb]);

  useEffect(() => {
    return () => {
      towerTex.dispose();
      roofSignTex.dispose();
      checkerTex.dispose();
      perfPanelTex.dispose();
      winTex0.dispose();
      winTex1.dispose();
      winTex2.dispose();
      plaqueTex.dispose();
      poolTex.dispose();
      gableGeo?.dispose();
      motoLinesGeo.dispose();
    };
  }, [
    towerTex,
    roofSignTex,
    checkerTex,
    perfPanelTex,
    winTex0,
    winTex1,
    winTex2,
    plaqueTex,
    poolTex,
    gableGeo,
    motoLinesGeo,
  ]);

  // Populate 4 instanced front garden bollard lights + warm ground glow pools (zero dynamic lights)
  useEffect(() => {
    if (!bollardPostRef.current || !bollardCapRef.current || !bollardPoolRef.current) return;
    const dummy = new THREE.Object3D();
    bollardLights.forEach(([bx, bz], idx) => {
      dummy.position.set(bx, 0.54, bz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bollardPostRef.current!.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(bx, 0.94, bz);
      dummy.updateMatrix();
      bollardCapRef.current!.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(bx, 0.218, bz);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.updateMatrix();
      bollardPoolRef.current!.setMatrixAt(idx, dummy.matrix);
    });
    bollardPostRef.current.instanceMatrix.needsUpdate = true;
    bollardCapRef.current.instanceMatrix.needsUpdate = true;
    bollardPoolRef.current.instanceMatrix.needsUpdate = true;
  }, [bollardLights]);

  // Populate 72 instanced low-poly motorcycles (body + fairing/handlebar + wheel base)
  useEffect(() => {
    if (!motoBodyRef.current || !motoHeadRef.current || !motoWheelRef.current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    motoList.forEach((m, idx) => {
      const sinY = Math.sin(m.rotY);
      const cosY = Math.cos(m.rotY);

      // Sleek scooter/motorcycle body
      dummy.position.set(m.x, 0.62, m.z);
      dummy.rotation.set(0, m.rotY, 0);
      dummy.scale.set(0.56, 0.52, 1.65);
      dummy.updateMatrix();
      motoBodyRef.current!.setMatrixAt(idx, dummy.matrix);
      color.set(m.color);
      motoBodyRef.current!.setColorAt(idx, color);

      // Front handlebar & windscreen fairing
      dummy.position.set(m.x + sinY * 0.52, 1.02, m.z + cosY * 0.52);
      dummy.rotation.set(-0.22, m.rotY, 0);
      dummy.scale.set(0.68, 0.44, 0.32);
      dummy.updateMatrix();
      motoHeadRef.current!.setMatrixAt(idx, dummy.matrix);
      motoHeadRef.current!.setColorAt(idx, color);

      // Lower wheel & chassis undercarriage
      dummy.position.set(m.x, 0.34, m.z);
      dummy.rotation.set(0, m.rotY, 0);
      dummy.scale.set(0.32, 0.48, 1.78);
      dummy.updateMatrix();
      motoWheelRef.current!.setMatrixAt(idx, dummy.matrix);
    });

    motoBodyRef.current.instanceMatrix.needsUpdate = true;
    if (motoBodyRef.current.instanceColor) motoBodyRef.current.instanceColor.needsUpdate = true;
    motoHeadRef.current.instanceMatrix.needsUpdate = true;
    if (motoHeadRef.current.instanceColor) motoHeadRef.current.instanceColor.needsUpdate = true;
    motoWheelRef.current.instanceMatrix.needsUpdate = true;
  }, [motoList]);

  // Compute angled vertical orange facade fins across floors 2, 3, and 4
  const finOffsetsX = useMemo(() => {
    if (!orangeObb) return [];
    const mainWidth = orangeObb.width - 10.2;
    const startX = -orangeObb.width * 0.5 + 1.4;
    const count = Math.max(10, Math.floor(mainWidth / 1.9));
    const step = (mainWidth - 1.8) / Math.max(1, count - 1);
    return Array.from({ length: count }, (_, i) => startX + i * step);
  }, [orangeObb]);

  if (!orangeObb) return null;

  const w = orangeObb.width; // ~47m
  const d = orangeObb.depth; // ~19.4m
  const h = orangeObb.height; // ~15.2m (4 floors)
  const halfW = w * 0.5;
  const halfD = d * 0.5;
  const towerW = 9.4;
  const mainW = w - towerW;
  const mainCenterX = -towerW * 0.5;
  const towerCenterX = halfW - towerW * 0.5;

  return (
    <group
      name="orange-facade-elektro"
      position={orangeObb.center}
      rotation={[0, orangeObb.rotY, 0]}
    >
      {/* Main Structural Volume Core */}
      <mesh position={[mainCenterX, h * 0.5, -0.35]}>
        <boxGeometry args={[mainW, h, d - 0.8]} />
        <meshStandardMaterial color="#1d2432" roughness={0.76} metalness={0.14} />
      </mesh>

      {/* Crisp White & Light-Grey Checkerboard Side Walls (-X west & +X east flush on tower outer flank) */}
      <mesh position={[-halfW - 0.04, h * 0.5, -0.2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[d - 0.6, h]} />
        <meshStandardMaterial
          map={checkerTex}
          emissive="#cbd5e1"
          emissiveMap={checkerTex}
          emissiveIntensity={0.18}
          roughness={0.72}
          metalness={0.06}
        />
      </mesh>
      <mesh position={[halfW + 0.06, h * 0.5, 0.3]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[d + 0.3, h]} />
        <meshStandardMaterial
          map={checkerTex}
          emissive="#cbd5e1"
          emissiveMap={checkerTex}
          emissiveIntensity={0.24}
          roughness={0.72}
          metalness={0.06}
        />
      </mesh>

      {/* Flush Cream Triangular Gable Roof seated tightly on top of the East (+X) Checkerboard Wall */}
      {/* Peak reaches y = h + 1.22 (16.42m), strictly below the 16.6m orange tower parapet */}
      <group position={[halfW + 0.06, h, 0.3]}>
        {gableGeo && (
          <mesh geometry={gableGeo} rotation={[0, Math.PI / 2, 0]}>
            <meshStandardMaterial
              color="#dfd7c8"
              emissive="#cfc4b0"
              emissiveIntensity={0.16}
              roughness={0.76}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}
        {/* Flush horizontal cream eave trim seated directly atop checkerboard wall */}
        <mesh position={[-0.08, 0.06, 0]}>
          <boxGeometry args={[0.24, 0.16, d + 0.36]} />
          <meshStandardMaterial
            color="#e8e0d2"
            emissive="#d6cbb8"
            emissiveIntensity={0.18}
            roughness={0.7}
          />
        </mesh>
        {/* Tightly fitted sloped cream gable fascia beams */}
        <mesh position={[-0.08, 0.62, (d - 0.4) * 0.25]} rotation={[0.13, 0, 0]}>
          <boxGeometry args={[0.26, 0.18, (d - 0.2) * 0.52]} />
          <meshStandardMaterial
            color="#ece4d6"
            emissive="#dfd5c3"
            emissiveIntensity={0.2}
            roughness={0.68}
          />
        </mesh>
        <mesh position={[-0.08, 0.62, -(d - 0.4) * 0.25]} rotation={[-0.13, 0, 0]}>
          <boxGeometry args={[0.26, 0.18, (d - 0.2) * 0.52]} />
          <meshStandardMaterial
            color="#ece4d6"
            emissive="#dfd5c3"
            emissiveIntensity={0.2}
            roughness={0.68}
          />
        </mesh>
      </group>

      {/* Recessed Lively Window Ribbons across Floors 2, 3, and 4 (warm amber & soft white active rooms) */}
      {[
        { fy: 5.6, tex: winTex0 },
        { fy: 9.4, tex: winTex1 },
        { fy: 13.2, tex: winTex2 },
      ].map(({ fy, tex }, idx) => (
        <group key={idx}>
          <mesh position={[mainCenterX, fy, halfD - 0.7]}>
            <planeGeometry args={[mainW - 1.2, 2.35]} />
            <meshStandardMaterial
              map={tex}
              emissive="#ffffff"
              emissiveMap={tex}
              emissiveIntensity={0.68}
              roughness={0.28}
              metalness={0.45}
            />
          </mesh>
          <mesh position={[mainCenterX, fy - 1.65, halfD - 0.15]}>
            <boxGeometry args={[mainW + 0.2, 0.62, 1.15]} />
            <meshStandardMaterial color="#2a3342" roughness={0.78} metalness={0.15} />
          </mesh>
        </group>
      ))}

      {/* Signature Compact Orange Itenas Building Plaque on Lower-Left Facade Corner */}
      <group position={[-halfW + 1.8, 4.15, halfD + 0.12]}>
        <mesh>
          <boxGeometry args={[1.65, 1.22, 0.12]} />
          <meshStandardMaterial color="#273142" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.07]}>
          <planeGeometry args={[1.55, 1.14]} />
          <meshStandardMaterial
            map={plaqueTex}
            emissive="#ffe5cf"
            emissiveMap={plaqueTex}
            emissiveIntensity={0.34}
            roughness={0.45}
          />
        </mesh>
      </group>

      {/* Top Roof Cornice / Parapet Beam */}
      <mesh position={[mainCenterX, h + 0.22, halfD - 0.1]}>
        <boxGeometry args={[mainW + 0.4, 0.78, 1.35]} />
        <meshStandardMaterial color="#262f3d" roughness={0.75} metalness={0.18} />
      </mesh>

      {/* Repeating Angled Vertical Orange Louver Fins across Floors 2-4 */}
      {finOffsetsX.map((fx, idx) => (
        <mesh key={idx} position={[fx, 9.45, halfD + 0.18]} rotation={[0, -0.32, 0]}>
          <boxGeometry args={[0.24, 11.2, 1.05]} />
          <meshStandardMaterial color="#e85a1c" roughness={0.48} metalness={0.16} />
        </mesh>
      ))}

      {/* Ground Floor Flat Dark Grey Entrance Canopy + Pillars + Warm Lobby Glow (Main Wing) */}
      <group position={[mainCenterX + 2.5, 0, halfD + 2.1]}>
        <mesh position={[0, 3.55, 0]}>
          <boxGeometry args={[15.5, 0.44, 4.4]} />
          <meshStandardMaterial color="#252e3c" roughness={0.62} metalness={0.32} />
        </mesh>
        {[-6.6, -2.2, 2.2, 6.6].map((px, idx) => (
          <mesh key={idx} position={[px, 1.75, 1.6]}>
            <cylinderGeometry args={[0.22, 0.24, 3.5, 10]} />
            <meshStandardMaterial color="#58667a" roughness={0.48} metalness={0.55} />
          </mesh>
        ))}
        <mesh position={[0, 1.7, -2.35]}>
          <boxGeometry args={[13.2, 3.1, 0.18]} />
          <meshStandardMaterial
            color="#2b231a"
            emissive="#fbbf24"
            emissiveIntensity={0.55}
            roughness={0.25}
          />
        </mesh>
      </group>

      {/* ==================================================================== */}
      {/* SIGNATURE PROTRUDING TOWER (True Vertical Architectural Stack):      */}
      {/*   1. Upper Tower (y = 5.2 .. 16.6m): Cantilevered Orange ACP Wall    */}
      {/*   2. Mid Band    (y = 3.55 .. 5.2m): Crisp White 2x5 Vent Panel      */}
      {/*   3. Ground      (y = 0.0 .. 3.55m): Projecting Dark Canopy & Lobby  */}
      {/* ==================================================================== */}
      <group position={[towerCenterX, 0, 0.55]}>
        {/* 1. UPPER CANTILEVERED ORANGE TOWER: stops cleanly at y = 5.2m (above Floor 1) */}
        <mesh position={[0, 10.9, 0]}>
          <boxGeometry args={[towerW, 11.4, d + 0.9]} />
          <meshStandardMaterial color="#df5318" roughness={0.48} metalness={0.14} />
        </mesh>
        {/* Clean dark underside soffit cap closing the orange tower cantilever at y = 5.2m */}
        <mesh position={[0, 5.22, 0]}>
          <boxGeometry args={[towerW + 0.04, 0.1, d + 0.94]} />
          <meshStandardMaterial color="#273142" roughness={0.72} metalness={0.2} />
        </mesh>
        {/* Undistorted front official Itenas graphic plane (y = 5.3 .. 16.5m) */}
        <mesh position={[0, 10.9, halfD + 0.48]}>
          <planeGeometry args={[towerW - 0.16, 11.2]} />
          <meshStandardMaterial
            map={towerTex}
            emissive="#ffe7cf"
            emissiveMap={towerTex}
            emissiveIntensity={0.38}
            roughness={0.42}
            metalness={0.16}
          />
        </mesh>

        {/* 2. WHITE ARCHITECTURAL BASE & 2x5 VENTILATION BAND (y = 0 .. 5.2m, recessed beneath orange tower) */}
        <mesh position={[0, 2.6, -0.14]}>
          <boxGeometry args={[towerW - 0.08, 5.2, d + 0.62]} />
          <meshStandardMaterial
            color="#e6ebf2"
            emissive="#cbd5e1"
            emissiveIntensity={0.14}
            roughness={0.68}
          />
        </mesh>
        {/* Crisp White Perforated Panel (2 horizontal rows x 5 dark holes) cleanly between canopy (3.55m) & orange bottom (5.2m) */}
        <mesh position={[0, 4.38, halfD + 0.2]}>
          <planeGeometry args={[towerW - 0.42, 1.56]} />
          <meshStandardMaterial
            map={perfPanelTex}
            emissive="#f1f5f9"
            emissiveMap={perfPanelTex}
            emissiveIntensity={0.26}
            roughness={0.56}
          />
        </mesh>

        {/* 3. GROUND-FLOOR TOWER ENTRANCE CANOPY (Projecting dark grey canopy + pillars + warm glass lobby) */}
        <group position={[0, 0, halfD + 1.85]}>
          {/* Prominent projecting dark-grey flat canopy directly under the white 2x5 ventilation band */}
          <mesh position={[0, 3.44, 0]}>
            <boxGeometry args={[towerW + 0.4, 0.38, 3.55]} />
            <meshStandardMaterial color="#263040" roughness={0.58} metalness={0.36} />
          </mesh>
          {/* Thin light fascia trim along the front lip of the canopy for clear silhouette readability */}
          <mesh position={[0, 3.44, 1.79]}>
            <boxGeometry args={[towerW + 0.42, 0.09, 0.06]} />
            <meshStandardMaterial color="#64748b" roughness={0.45} metalness={0.5} />
          </mesh>
          {/* 3 Clean cylindrical steel support pillars under the projecting canopy */}
          {[-3.85, 0, 3.85].map((px, idx) => (
            <mesh key={idx} position={[px, 1.68, 1.38]}>
              <cylinderGeometry args={[0.18, 0.2, 3.36, 10]} />
              <meshStandardMaterial color="#64748b" roughness={0.45} metalness={0.58} />
            </mesh>
          ))}
          {/* Warm-lit dark aluminum lobby entrance glazing recessed beneath the canopy */}
          <mesh position={[0, 1.62, -1.62]}>
            <boxGeometry args={[towerW - 1.2, 3.1, 0.16]} />
            <meshStandardMaterial
              color="#221e1a"
              emissive="#fbbf24"
              emissiveIntensity={0.48}
              roughness={0.24}
            />
          </mesh>
        </group>

        {/* 2 Angled Overhead Spotlight Poles shining down on the official logo */}
        {[-2.4, 2.4].map((sx, idx) => (
          <group key={idx} position={[sx, h + 1.45, halfD + 0.45]}>
            <mesh position={[0, 0.35, 1.05]} rotation={[0.35, 0, 0]}>
              <cylinderGeometry args={[0.055, 0.07, 2.35, 8]} />
              <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.8} />
            </mesh>
            <mesh position={[0, 0.72, 2.05]} rotation={[0.55, 0, 0]}>
              <boxGeometry args={[0.48, 0.24, 0.36]} />
              <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.75} />
            </mesh>
            <mesh position={[0, 0.6, 2.02]}>
              <sphereGeometry args={[0.16, 8, 8]} />
              <meshBasicMaterial color={[2.8, 2.45, 1.85]} toneMapped={false} />
            </mesh>
          </group>
        ))}

        <pointLight
          position={[0, h - 1.5, halfD + 5.2]}
          intensity={34}
          distance={26}
          decay={1.7}
          color="#ffe0b5"
        />
      </group>

      {/* ==================================================================== */}
      {/* BACKLIT CUT-OUT ROOFTOP SIGN `itenas` ON SLEEK STEEL TRUSS FRAME     */}
      {/* Anchored directly onto roof parapet (zero floating black box)        */}
      {/* ==================================================================== */}
      <group position={[-halfW + 7.4, h, halfD - 0.9]}>
        {/* 4 Dark steel vertical support legs planted firmly into the roof deck */}
        {[-4.4, -1.5, 1.5, 4.4].map((lx, idx) => (
          <group key={idx}>
            <mesh position={[lx, 1.42, -0.06]}>
              <cylinderGeometry args={[0.055, 0.065, 2.84, 6]} />
              <meshStandardMaterial color="#1f2937" metalness={0.82} roughness={0.38} />
            </mesh>
            {/* Rear angled steel brace strut anchored back into roof slab */}
            <mesh position={[lx, 1.0, -0.68]} rotation={[0.52, 0, 0]}>
              <cylinderGeometry args={[0.04, 0.045, 2.35, 6]} />
              <meshStandardMaterial color="#1f2937" metalness={0.82} roughness={0.38} />
            </mesh>
          </group>
        ))}
        {/* Twin horizontal dark steel carrier rails behind the cut-out letters */}
        {[0.88, 2.18].map((ry, idx) => (
          <mesh key={idx} position={[0, ry, -0.04]}>
            <boxGeometry args={[9.4, 0.08, 0.08]} />
            <meshStandardMaterial color="#1f2937" metalness={0.82} roughness={0.4} />
          </mesh>
        ))}
        {/* Transparent-background backlit cut-out diamond logo + `itenas` lettering */}
        <mesh position={[0, 1.65, 0.06]}>
          <planeGeometry args={[9.6, 2.8]} />
          <meshStandardMaterial
            map={roofSignTex}
            emissive="#ffffff"
            emissiveMap={roofSignTex}
            emissiveIntensity={0.92}
            transparent
            alphaTest={0.04}
            roughness={0.28}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* ==================================================================== */}
      {/* ELEKTRO MOTORCYCLE PARKING LOT (Front + West Side, 72 Instanced Bikes) */}
      {/* ==================================================================== */}
      {/* Front motorcycle parking paving pad */}
      <mesh position={[-8.2, 0.15, halfD + 11.0]}>
        <boxGeometry args={[34.5, 0.1, 10.6]} />
        <meshStandardMaterial color="#181e28" roughness={0.92} />
      </mesh>
      {/* West side motorcycle parking paving pad */}
      <mesh position={[-halfW - 6.0, 0.15, 2.5]}>
        <boxGeometry args={[10.6, 0.1, d + 13.5]} />
        <meshStandardMaterial color="#181e28" roughness={0.92} />
      </mesh>
      {/* Painted white motorcycle row lines */}
      <lineSegments geometry={motoLinesGeo}>
        <lineBasicMaterial color="#94a3b8" transparent opacity={0.55} />
      </lineSegments>

      {/* 72 Instanced Low-Poly Motorcycles (3 draw calls total) */}
      {motoList.length > 0 && (
        <group>
          <instancedMesh ref={motoBodyRef} args={[undefined, undefined, motoList.length]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial roughness={0.42} metalness={0.58} />
          </instancedMesh>
          <instancedMesh ref={motoHeadRef} args={[undefined, undefined, motoList.length]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial roughness={0.38} metalness={0.62} />
          </instancedMesh>
          <instancedMesh ref={motoWheelRef} args={[undefined, undefined, motoList.length]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#0b0f17" roughness={0.85} />
          </instancedMesh>
        </group>
      )}

      {/* 4 Instanced Short Architectural Garden Bollard Lights illuminating Front Parking Yard */}
      {bollardLights.length > 0 && (
        <group>
          <instancedMesh ref={bollardPostRef} args={[undefined, undefined, bollardLights.length]}>
            <cylinderGeometry args={[0.09, 0.11, 0.72, 8]} />
            <meshStandardMaterial color="#1f2735" roughness={0.55} metalness={0.68} />
          </instancedMesh>
          <instancedMesh ref={bollardCapRef} args={[undefined, undefined, bollardLights.length]}>
            <cylinderGeometry args={[0.095, 0.095, 0.18, 8]} />
            <meshBasicMaterial color={[2.3, 1.72, 0.86]} toneMapped={false} />
          </instancedMesh>
          <instancedMesh ref={bollardPoolRef} args={[undefined, undefined, bollardLights.length]}>
            <circleGeometry args={[3.4, 20]} />
            <meshBasicMaterial
              map={poolTex}
              color="#ffc773"
              transparent
              opacity={0.46}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </instancedMesh>
        </group>
      )}

      {/* 5 Tall-Canopy Shade Trees arching over the motorcycle parking rows */}
      {shadeTrees.map(([tx, tz], idx) => (
        <group key={idx} position={[tx, 0, tz]}>
          <mesh position={[0, 2.5, 0]}>
            <cylinderGeometry args={[0.16, 0.26, 5.0, 6]} />
            <meshStandardMaterial color="#2b241d" roughness={0.95} />
          </mesh>
          <mesh position={[0, 5.8, 0]} scale={[1.35, 0.92, 1.35]}>
            <dodecahedronGeometry args={[2.35, 0]} />
            <meshStandardMaterial color="#173427" roughness={0.88} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}
