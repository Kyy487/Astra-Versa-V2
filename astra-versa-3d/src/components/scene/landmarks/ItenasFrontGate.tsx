import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { GateJunctionInfo } from '../../../utils/geojsonToThree';
import { createGoodStartWallTexture } from '../../../utils/proceduralTextures';
import {
  createOfficialPlazaPylonTexture,
  createOfficialPlazaSignageTexture,
} from '../../../utils/itenasTextures';
import {
  createBarrierArmTexture,
  createCampusBannerTexture,
  createLightPoolTexture,
  createNoEntrySignTexture,
  createPlazaWhiteDirectoryTexture,
  createYellowBlackCurbTexture,
} from '../../../utils/frontageTextures';
import {
  createHexPavingTexture,
  createUplightGradientTexture,
} from '../../../utils/campusDetailsTextures';
import { DelineatorSet, TrafficConeSet } from './StreetFurniture';

interface Props {
  gateInfo: GateJunctionInfo;
}

// Strict ground elevation layers matching MainCorridorRoad.tsx:
//   Main road asphalt : 0.000
//   Gate paving apron : 0.015 (strictly inside +/-7.15m gate cutout, never overlaps sidewalk at 0.06)
//   Campus driveway   : 0.018 (cleanly above apron & road)
//   Plaza base slab   : 0.080 (cleanly behind sidewalk outer edge)
const APRON_TOP_Y = 0.015;
const DRIVEWAY_Y = 0.018;
const PLAZA_SLAB_TOP_Y = 0.08;

// Ornamental palms kept well clear of Orange Tower canopy, "It's A Good Start",
// Twin Pylons, and Rektorat side walls (zero wall clipping or canopy obstruction)
const PALM_LOCAL_OFFSETS: [number, number][] = [
  [-28.2, 0.6], // Far west edge flanking orange fence cleanly clear of Elektro lobby canopy
  [14.8, -3.4], // Open landscaped pocket cleanly behind/east of gate clear of Rektorat walls
];

// Traffic cones strictly flanking central island nose & inner driveway sides (zero on sidewalk or pillar feet)
const GATE_CONES: [number, number][] = [
  [-0.56, -0.55],
  [0.56, -0.55],
  [-5.15, -0.5],
  [-5.15, -2.5],
  [5.15, -0.5],
  [5.15, -2.5],
];

// Delineators neatly bordering the inner driveway flanks behind the pillars
const GATE_DELINEATORS: [number, number][] = [
  [-5.25, -4.4],
  [-5.25, -6.2],
  [5.25, -4.4],
  [5.25, -6.2],
];

export function ItenasFrontGate({ gateInfo }: Props) {
  const {
    plazaTex,
    pylonTex,
    plazaDirTex,
    goodStartTex,
    islandCurbTex,
    barrierArmTex,
    noEntryTex,
    bannerTex,
    uplightTex,
    hexPavingTex,
    poolTex,
    drivewayGeo,
  } = useMemo(() => {
    const pTex = createOfficialPlazaSignageTexture();
    const pyTex = createOfficialPlazaPylonTexture();
    const pdTex = createPlazaWhiteDirectoryTexture();
    const gsTex = createGoodStartWallTexture();
    const icTex = createYellowBlackCurbTexture(6);
    const baTex = createBarrierArmTexture();
    const neTex = createNoEntrySignTexture();
    const bnTex = createCampusBannerTexture();
    const ulTex = createUplightGradientTexture(255, 198, 122);
    const hpTex = createHexPavingTexture(8, 3);
    const plTex = createLightPoolTexture();

    // Internal asphalt entrance driveway ribbon along GeoJSON way/1111098062 + way/287441194
    const pts = gateInfo.entranceDriveway;
    const positions: number[] = [];
    const normals: number[] = [];
    const indices: number[] = [];
    const halfW = 4.9;

    for (let i = 0; i < pts.length; i += 1) {
      const curr = pts[i];
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      const dx = next[0] - prev[0];
      const dz = next[2] - prev[2];
      const len = Math.hypot(dx, dz) || 1;
      const nx = -dz / len;
      const nz = dx / len;

      positions.push(curr[0] - nx * halfW, DRIVEWAY_Y, curr[2] - nz * halfW);
      positions.push(curr[0] + nx * halfW, DRIVEWAY_Y, curr[2] + nz * halfW);
      normals.push(0, 1, 0, 0, 1, 0);

      if (i < pts.length - 1) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2);
        indices.push(base + 1, base + 3, base + 2);
      }
    }

    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    dGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    dGeo.setIndex(indices);

    return {
      plazaTex: pTex,
      pylonTex: pyTex,
      plazaDirTex: pdTex,
      goodStartTex: gsTex,
      islandCurbTex: icTex,
      barrierArmTex: baTex,
      noEntryTex: neTex,
      bannerTex: bnTex,
      uplightTex: ulTex,
      hexPavingTex: hpTex,
      poolTex: plTex,
      drivewayGeo: dGeo,
    };
  }, [gateInfo.entranceDriveway]);

  useEffect(() => {
    return () => {
      plazaTex.dispose();
      pylonTex.dispose();
      plazaDirTex.dispose();
      goodStartTex.dispose();
      islandCurbTex.dispose();
      barrierArmTex.dispose();
      noEntryTex.dispose();
      bannerTex.dispose();
      uplightTex.dispose();
      hexPavingTex.dispose();
      poolTex.dispose();
      drivewayGeo.dispose();
    };
  }, [
    plazaTex,
    pylonTex,
    plazaDirTex,
    goodStartTex,
    islandCurbTex,
    barrierArmTex,
    noEntryTex,
    bannerTex,
    uplightTex,
    hexPavingTex,
    poolTex,
    drivewayGeo,
  ]);

  return (
    <group name="itenas-front-gate">
      {/* Internal Campus Asphalt Entrance Driveway (y = 0.018, strictly separated from road & sidewalk) */}
      <mesh geometry={drivewayGeo}>
        <meshStandardMaterial
          color="#191f2a"
          roughness={0.88}
          metalness={0.06}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* ==================================================================== */}
      {/* 1. PLAZA SIGNAGE `itenas` (Strictly behind sidewalk outer edge)      */}
      {/* ==================================================================== */}
      <group position={gateInfo.plazaCenter} rotation={[0, gateInfo.roadAngleY, 0]}>
        {/* Elevated plaza hexagonal-paving stone slab (top = 0.08, strictly north of sidewalk outer edge) */}
        <mesh position={[0, PLAZA_SLAB_TOP_Y - 0.05, -0.75]}>
          <boxGeometry args={[17.8, 0.1, 5.4]} />
          <meshStandardMaterial map={hexPavingTex} roughness={0.88} metalness={0.04} />
        </mesh>

        {/* Dark natural stone base plinth resting cleanly on plaza slab (y = 0.08) */}
        <mesh position={[-0.6, PLAZA_SLAB_TOP_Y + 0.65, 0.35]}>
          <boxGeometry args={[15.0, 1.3, 1.35]} />
          <meshStandardMaterial color="#222938" roughness={0.9} metalness={0.08} />
        </mesh>

        {/* Perforated Orange Signage Structure + Dedicated Front Vertical Graphic Plane */}
        <mesh position={[-0.6, PLAZA_SLAB_TOP_Y + 2.48, 0.38]}>
          <boxGeometry args={[14.5, 2.42, 0.64]} />
          <meshStandardMaterial color="#e0551a" roughness={0.48} metalness={0.14} />
        </mesh>
        <mesh position={[-0.6, PLAZA_SLAB_TOP_Y + 2.48, 0.72]}>
          <planeGeometry args={[14.4, 2.36]} />
          <meshStandardMaterial
            map={plazaTex}
            emissive="#ffedd5"
            emissiveMap={plazaTex}
            emissiveIntensity={0.48}
            roughness={0.4}
            metalness={0.14}
          />
        </mesh>

        {/* Warm uplight strip tucked beneath the orange signage board */}
        <mesh position={[-0.6, PLAZA_SLAB_TOP_Y + 1.32, 0.78]}>
          <boxGeometry args={[13.4, 0.08, 0.12]} />
          <meshBasicMaterial color={[2.0, 1.45, 0.7]} toneMapped={false} />
        </mesh>

        {/* Vertical Orange Pylon with Official Itenas Emblem on east rear flank of plaza */}
        <mesh position={[7.0, PLAZA_SLAB_TOP_Y + 4.15, -1.75]}>
          <boxGeometry args={[1.65, 8.3, 0.72]} />
          <meshStandardMaterial color="#e0551a" roughness={0.5} metalness={0.15} />
        </mesh>
        <mesh position={[7.0, PLAZA_SLAB_TOP_Y + 4.15, -1.37]}>
          <planeGeometry args={[1.6, 8.15]} />
          <meshStandardMaterial
            map={pylonTex}
            emissive="#ffd7b5"
            emissiveMap={pylonTex}
            emissiveIntensity={0.34}
            roughness={0.44}
          />
        </mesh>

        {/* Proportional White Campus Directory Board paired beside the tall Orange Pylon */}
        <group position={[4.55, PLAZA_SLAB_TOP_Y, -1.65]}>
          {/* Dark concrete plinth base so board never looks sunken */}
          <mesh position={[0, 0.25, 0]}>
            <boxGeometry args={[2.36, 0.5, 0.44]} />
            <meshStandardMaterial color="#252d3b" roughness={0.84} />
          </mesh>
          {/* Crisp white directory cabinet (2.2m W x 5.4m H) */}
          <mesh position={[0, 3.2, 0]}>
            <boxGeometry args={[2.22, 5.4, 0.28]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.46} metalness={0.1} />
          </mesh>
          {/* Front vertical directory menu texture plane */}
          <mesh position={[0, 3.2, 0.155]}>
            <planeGeometry args={[2.14, 5.26]} />
            <meshStandardMaterial
              map={plazaDirTex}
              emissive="#f8fafc"
              emissiveMap={plazaDirTex}
              emissiveIntensity={0.32}
              roughness={0.42}
            />
          </mesh>
        </group>
      </group>

      {/* ==================================================================== */}
      {/* 2. GERBANG UTAMA: SINGLE UNIFIED LOCAL GROUP FOR ALL GATE ELEMENTS   */}
      {/* Left Pillar (-6.4, 1.5) & Right Pillar (+6.4, 1.5) frame clear       */}
      {/* 11.2m driveway opening ([-5.6, +5.6]) matching the sidewalk cutout   */}
      {/* ==================================================================== */}
      <group position={gateInfo.gateCenter} rotation={[0, gateInfo.roadAngleY, 0]}>
        {/* Gate mouth asphalt/paving apron strictly inside +/-7.15m cutout (top y = 0.015, zero sidewalk overlap) */}
        <mesh position={[0, APRON_TOP_Y - 0.015, -1.4]}>
          <boxGeometry args={[14.3, 0.03, 14.0]} />
          <meshStandardMaterial color="#222936" roughness={0.88} />
        </mesh>

        {/* Hero Warm Gate Fill Light (1 of 3 real dynamic front-zone lights, zero castShadow) */}
        <pointLight
          position={[0, 7.2, 3.2]}
          intensity={32}
          distance={34}
          decay={1.65}
          color="#ffe2ba"
        />

        {/* Left & Right Tall Concrete Gate Pillars with Vertical Orange Accent Strips & Warm Uplights */}
        {[-6.4, 6.4].map((xPos, idx) => (
          <group key={idx} position={[xPos, 0, 1.5]}>
            <mesh position={[0, 3.4, 0]}>
              <boxGeometry args={[1.6, 6.8, 1.8]} />
              <meshStandardMaterial color="#4e596c" roughness={0.76} metalness={0.1} />
            </mesh>
            <mesh position={[0, 3.4, 0.93]}>
              <boxGeometry args={[0.38, 6.5, 0.08]} />
              <meshStandardMaterial
                color="#e85a1c"
                emissive="#d94f16"
                emissiveIntensity={0.44}
                roughness={0.45}
              />
            </mesh>
            <mesh position={[0, 6.86, 0]}>
              <boxGeometry args={[1.7, 0.12, 1.9]} />
              <meshStandardMaterial color="#232c3b" roughness={0.5} metalness={0.5} />
            </mesh>
            {/* Warm amber linear uplight bar + upward soft glow wash (zero dynamic lights) */}
            <mesh position={[0, 0.12, 0.96]}>
              <boxGeometry args={[1.45, 0.08, 0.1]} />
              <meshBasicMaterial color={[2.1, 1.48, 0.72]} toneMapped={false} />
            </mesh>
            <mesh position={[0, 1.95, 0.99]}>
              <planeGeometry args={[1.56, 3.65]} />
              <meshBasicMaterial
                map={uplightTex}
                transparent
                opacity={0.42}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          </group>
        ))}

        {/* Kinetic Vertical-Fin Grey Concrete Wall ("It's A Good Start"): x in [-20.0, -9.6], 100% unobstructed */}
        <group position={[-14.8, 0, 1.8]}>
          <mesh position={[0, 2.3, 0]}>
            <boxGeometry args={[10.4, 4.3, 0.72]} />
            <meshStandardMaterial color="#424b5b" roughness={0.8} metalness={0.08} />
          </mesh>
          <mesh position={[0, 2.3, 0.39]}>
            <planeGeometry args={[10.3, 4.2]} />
            <meshStandardMaterial
              map={goodStartTex}
              emissive="#fff6e8"
              emissiveMap={goodStartTex}
              emissiveIntensity={0.56}
              roughness={0.68}
              metalness={0.06}
            />
          </mesh>
          {/* Warm base uplight strip + soft upward glow gradient plane making raised lettering pop at night */}
          <mesh position={[0, 0.16, 0.43]}>
            <boxGeometry args={[10.0, 0.09, 0.11]} />
            <meshBasicMaterial color={[2.15, 1.52, 0.76]} toneMapped={false} />
          </mesh>
          <mesh position={[0, 1.72, 0.425]}>
            <planeGeometry args={[10.2, 3.05]} />
            <meshBasicMaterial
              map={uplightTex}
              transparent
              opacity={0.44}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 4.49, 0]}>
            <boxGeometry args={[10.55, 0.12, 0.84]} />
            <meshStandardMaterial color="#28303e" roughness={0.78} />
          </mesh>
          <mesh position={[0, 4.43, 0.44]}>
            <boxGeometry args={[9.8, 0.08, 0.1]} />
            <meshBasicMaterial color={[1.95, 1.45, 0.78]} toneMapped={false} />
          </mesh>
        </group>

        {/* ================================================================== */}
        {/* VERTICAL CAMPUS BANNER (BALIHO): Flush at right edge of            */}
        {/* "It's A Good Start" (-9.6) & left of Left Gate Pillar (-7.2)       */}
        {/* ================================================================== */}
        <group position={[-8.4, 0, 1.82]}>
          {/* Twin slender dark steel support posts */}
          {[-0.84, 0.84].map((lx, idx) => (
            <mesh key={idx} position={[lx, 2.95, 0]}>
              <cylinderGeometry args={[0.045, 0.055, 5.9, 8]} />
              <meshStandardMaterial color="#2c3647" roughness={0.45} metalness={0.78} />
            </mesh>
          ))}
          {/* Slim steel outer frame facing Jl. PH. H. Mustofa */}
          <mesh position={[0, 3.45, 0]}>
            <boxGeometry args={[1.82, 4.75, 0.12]} />
            <meshStandardMaterial color="#273142" roughness={0.5} metalness={0.68} />
          </mesh>
          {/* Crisp double-sided campus banner planes */}
          {[1, -1].map((side) => (
            <mesh
              key={side}
              position={[0, 3.45, side * 0.07]}
              rotation={[0, side === 1 ? 0 : Math.PI, 0]}
            >
              <planeGeometry args={[1.7, 4.62]} />
              <meshStandardMaterial
                map={bannerTex}
                emissive="#f8fafc"
                emissiveMap={bannerTex}
                emissiveIntensity={0.4}
                roughness={0.44}
              />
            </mesh>
          ))}
        </group>

        {/* ================================================================== */}
        {/* AUTOMATIC PARKING BARRIER SYSTEM: Centered cleanly in the driveway */}
        {/* between Left & Right Gate Pillars (z = -0.7 .. -6.9, recessed ~2m) */}
        {/* ================================================================== */}
        <group name="parking-barrier-system" position={[0, APRON_TOP_Y, -3.8]}>
          {/* Central Yellow-Black Kanstin Divider Island splitting Inbound (-X) & Outbound (+X) */}
          <mesh position={[0, 0.12, 0]}>
            <boxGeometry args={[1.16, 0.24, 6.2]} />
            <meshStandardMaterial
              map={islandCurbTex}
              emissive="#facc15"
              emissiveMap={islandCurbTex}
              emissiveIntensity={0.14}
              roughness={0.78}
            />
          </mesh>
          <mesh position={[0, 0.245, 0]}>
            <boxGeometry args={[1.02, 0.03, 6.06]} />
            <meshStandardMaterial color="#384152" roughness={0.88} />
          </mesh>

          {/* 1. Inbound Automatic Barrier (Left Lane -X) */}
          <group position={[-0.3, 0.25, -1.1]}>
            <mesh position={[0, 0.52, 0]}>
              <boxGeometry args={[0.36, 1.04, 0.36]} />
              <meshStandardMaterial
                color="#e85a1c"
                emissive="#e85a1c"
                emissiveIntensity={0.18}
                roughness={0.45}
                metalness={0.22}
              />
            </mesh>
            <mesh position={[0, 1.06, 0]}>
              <boxGeometry args={[0.38, 0.06, 0.38]} />
              <meshStandardMaterial color="#1f2937" roughness={0.5} metalness={0.6} />
            </mesh>
            {/* Horizontal White-Red Striped Barrier Arm spanning inbound lane cleanly */}
            <mesh position={[-1.95, 0.88, 0.12]}>
              <boxGeometry args={[3.7, 0.09, 0.06]} />
              <meshStandardMaterial
                map={barrierArmTex}
                emissive="#ffffff"
                emissiveMap={barrierArmTex}
                emissiveIntensity={0.36}
                roughness={0.38}
              />
            </mesh>
          </group>

          {/* 2. Outbound Automatic Barrier (Right Lane +X) */}
          <group position={[0.3, 0.25, 1.35]}>
            <mesh position={[0, 0.52, 0]}>
              <boxGeometry args={[0.36, 1.04, 0.36]} />
              <meshStandardMaterial
                color="#e85a1c"
                emissive="#e85a1c"
                emissiveIntensity={0.18}
                roughness={0.45}
                metalness={0.22}
              />
            </mesh>
            <mesh position={[0, 1.06, 0]}>
              <boxGeometry args={[0.38, 0.06, 0.38]} />
              <meshStandardMaterial color="#1f2937" roughness={0.5} metalness={0.6} />
            </mesh>
            {/* Horizontal White-Red Striped Barrier Arm spanning outbound lane cleanly */}
            <mesh position={[1.95, 0.88, 0.12]}>
              <boxGeometry args={[3.7, 0.09, 0.06]} />
              <meshStandardMaterial
                map={barrierArmTex}
                emissive="#ffffff"
                emissiveMap={barrierArmTex}
                emissiveIntensity={0.36}
                roughness={0.38}
              />
            </mesh>
          </group>

          {/* 3. Blue-White Ticket Dispenser Machine (Inbound side, under front mini canopy) */}
          <group position={[-0.26, 0.25, 1.85]}>
            <mesh position={[0, 0.68, 0]}>
              <boxGeometry args={[0.42, 1.36, 0.46]} />
              <meshStandardMaterial color="#f1f5f9" roughness={0.42} metalness={0.18} />
            </mesh>
            <mesh position={[0, 1.18, 0]}>
              <boxGeometry args={[0.45, 0.38, 0.49]} />
              <meshStandardMaterial
                color="#1d4ed8"
                emissive="#2563eb"
                emissiveIntensity={0.26}
                roughness={0.4}
              />
            </mesh>
            <mesh position={[-0.225, 0.92, 0]} rotation={[0, -Math.PI / 2, 0]}>
              <planeGeometry args={[0.26, 0.32]} />
              <meshStandardMaterial
                color="#0ea5e9"
                emissive="#38bdf8"
                emissiveIntensity={0.72}
                roughness={0.25}
              />
            </mesh>
          </group>

          {/* 4. Small Round "No Entry" Sign on slender post at outbound island nose */}
          <group position={[0.34, 0.25, 2.85]}>
            <mesh position={[0, 0.72, 0]}>
              <cylinderGeometry args={[0.028, 0.032, 1.44, 8]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.75} roughness={0.4} />
            </mesh>
            <mesh position={[0, 1.44, 0.03]}>
              <circleGeometry args={[0.24, 24]} />
              <meshStandardMaterial
                map={noEntryTex}
                transparent
                alphaTest={0.5}
                emissive="#ffffff"
                emissiveMap={noEntryTex}
                emissiveIntensity={0.38}
                roughness={0.38}
              />
            </mesh>
          </group>

          {/* 5. Two Slim Curved Mini Canopies with Red Frames directly over ticket/attendant island */}
          {[-1.35, 1.6].map((cz, idx) => (
            <group key={idx} position={[0, 0.25, cz]}>
              {[-0.84, 0.84].map((pz, pIdx) => (
                <mesh key={pIdx} position={[0, 1.64, pz]}>
                  <cylinderGeometry args={[0.04, 0.045, 3.28, 8]} />
                  <meshStandardMaterial
                    color="#dc2626"
                    emissive="#991b1b"
                    emissiveIntensity={0.22}
                    roughness={0.45}
                    metalness={0.55}
                  />
                </mesh>
              ))}
              <mesh position={[0, 3.28, 0]}>
                <boxGeometry args={[0.06, 0.06, 2.18]} />
                <meshStandardMaterial
                  color="#dc2626"
                  emissive="#991b1b"
                  emissiveIntensity={0.22}
                  roughness={0.45}
                  metalness={0.55}
                />
              </mesh>
              {[-1.04, 1.04].map((rz, rIdx) => (
                <mesh
                  key={rIdx}
                  position={[0, 2.24, rz]}
                  rotation={[0, 0, Math.PI / 2 - 0.92]}
                >
                  <torusGeometry args={[1.05, 0.038, 6, 16, 1.84]} />
                  <meshStandardMaterial
                    color="#dc2626"
                    emissive="#991b1b"
                    emissiveIntensity={0.24}
                    roughness={0.45}
                    metalness={0.55}
                  />
                </mesh>
              ))}
              <mesh position={[0, 2.24, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[1.06, 1.06, 2.12, 16, 1, true, -0.92, 1.84]} />
                <meshStandardMaterial
                  color="#cbd5e1"
                  transparent
                  opacity={0.32}
                  roughness={0.25}
                  metalness={0.2}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
              {/* Warm under-canopy soffit LED strip + soft downward glow & island pool (zero dynamic light) */}
              <mesh position={[0, 3.21, 0]}>
                <boxGeometry args={[0.14, 0.04, 1.68]} />
                <meshBasicMaterial color={[2.1, 1.68, 0.96]} toneMapped={false} />
              </mesh>
              <mesh position={[0, 1.72, 0]}>
                <coneGeometry args={[1.38, 2.95, 16, 1, true]} />
                <meshBasicMaterial
                  color="#ffd08a"
                  transparent
                  opacity={0.065}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
              <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[1.85, 20]} />
                <meshBasicMaterial
                  map={poolTex}
                  color="#ffc87a"
                  transparent
                  opacity={0.34}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            </group>
          ))}
        </group>

        {/* Orange Traffic Cones & Delineators neatly flanking island & inner driveway (clear center lanes) */}
        <TrafficConeSet positions={GATE_CONES} y={APRON_TOP_Y} />
        <DelineatorSet positions={GATE_DELINEATORS} y={APRON_TOP_Y} />

        {/* Refined Tall Ornamental Entry Palms kept well clear of facades & yellow canopy */}
        {PALM_LOCAL_OFFSETS.map(([px, pz], idx) => (
          <group key={idx} position={[px, 0, pz]}>
            <mesh position={[0, 4.1, 0]}>
              <cylinderGeometry args={[0.12, 0.22, 8.2, 7]} />
              <meshStandardMaterial color="#3c342d" roughness={0.92} />
            </mesh>
            {[0, 0.9, 1.8, 2.7, 3.6, 4.5, 5.4].map((ang, fIdx) => (
              <mesh
                key={fIdx}
                position={[Math.cos(ang) * 0.85, 8.25, Math.sin(ang) * 0.85]}
                rotation={[Math.sin(ang) * 0.42, -ang, -0.45]}
              >
                <boxGeometry args={[1.85, 0.06, 0.42]} />
                <meshStandardMaterial color="#1d4232" roughness={0.86} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
}
