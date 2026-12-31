import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { OrientedBuildingBox } from '../../../utils/geojsonToThree';
import {
  createAtmSignTexture,
  createConcreteRosterTexture,
  createRektoratOrangePylonTexture,
  createRektoratWhiteDirectoryTexture,
} from '../../../utils/itenasTextures';
import { createRektoratRibbonWindowTexture } from '../../../utils/campusDetailsTextures';

interface Props {
  geometry: THREE.BufferGeometry | null;
  obb: OrientedBuildingBox | null;
}

export function RektoratBuilding({ geometry, obb }: Props) {
  const {
    rosterTex,
    atmSignTex,
    orangePylonTex,
    whiteDirTex,
    frontRibbonTex,
    westRibbonTex,
    edgesGeo,
  } = useMemo(() => {
    return {
      rosterTex: createConcreteRosterTexture(12, 2),
      atmSignTex: createAtmSignTexture(),
      orangePylonTex: createRektoratOrangePylonTexture(),
      whiteDirTex: createRektoratWhiteDirectoryTexture(),
      frontRibbonTex: createRektoratRibbonWindowTexture(12),
      westRibbonTex: createRektoratRibbonWindowTexture(8),
      edgesGeo: geometry ? new THREE.EdgesGeometry(geometry, 20) : null,
    };
  }, [geometry]);

  useEffect(() => {
    return () => {
      rosterTex.dispose();
      atmSignTex.dispose();
      orangePylonTex.dispose();
      whiteDirTex.dispose();
      frontRibbonTex.dispose();
      westRibbonTex.dispose();
      edgesGeo?.dispose();
    };
  }, [
    rosterTex,
    atmSignTex,
    orangePylonTex,
    whiteDirTex,
    frontRibbonTex,
    westRibbonTex,
    edgesGeo,
  ]);

  if (!geometry || !obb) return null;

  const w = obb.width; // ~48m along Jl. PH. H. Mustofa frontage
  const d = obb.depth; // ~29m depth
  const h = obb.height; // ~8.5m (2 floors)
  const halfW = w * 0.5;
  const halfD = d * 0.5;

  return (
    <group name="rektorat-itenas-building">
      {/* 1. Accurate L-Shaped 2-Floor Cream-White Main Structure (way/120624435) */}
      <mesh geometry={geometry}>
        <meshStandardMaterial color="#d2cdc2" roughness={0.82} metalness={0.04} />
      </mesh>
      {edgesGeo && (
        <lineSegments geometry={edgesGeo}>
          <lineBasicMaterial color="#64748b" transparent opacity={0.3} />
        </lineSegments>
      )}

      {/* Architectural Frontage, Articulated Facade, Roster, ATM Center & Cohesive Gate Pylon-Booth Ensemble */}
      <group position={obb.center} rotation={[0, obb.rotY, 0]}>
        {/* Dark Roof Parapet / Cornice Trim wrapping South & West Roof Perimeter */}
        <mesh position={[0, h + 0.1, halfD + 0.1]}>
          <boxGeometry args={[w + 0.7, 0.24, 0.42]} />
          <meshStandardMaterial color="#2b3342" roughness={0.75} metalness={0.2} />
        </mesh>
        <mesh position={[-halfW - 0.08, h + 0.1, 0]}>
          <boxGeometry args={[0.38, 0.24, d + 0.4]} />
          <meshStandardMaterial color="#2b3342" roughness={0.75} metalness={0.2} />
        </mesh>

        {/* Long Horizontal Itenas Orange Roof/Facade Beam (#e85a1c) facing Jl. PH. H. Mustofa */}
        <mesh position={[0, h - 0.52, halfD + 0.35]}>
          <boxGeometry args={[w + 0.6, 1.05, 1.05]} />
          <meshStandardMaterial
            color="#e85a1c"
            emissive="#e85a1c"
            emissiveIntensity={0.18}
            roughness={0.46}
            metalness={0.12}
          />
        </mesh>

        {/* Geometric Grey Concrete Roster / Krawangan Panels directly beneath Orange Beam */}
        <mesh position={[3.0, h - 2.45, halfD + 0.16]}>
          <boxGeometry args={[w - 8.5, 2.75, 0.32]} />
          <meshStandardMaterial
            map={rosterTex}
            emissive="#cbd5e1"
            emissiveMap={rosterTex}
            emissiveIntensity={0.28}
            roughness={0.8}
            metalness={0.05}
          />
        </mesh>

        {/* Horizontal Recessed Ribbon Windows + Architectural Cornice & Pilasters on South & West Walls */}
        {/* South Ground-Floor Warm Recessed Window Band (left of ATM Center) */}
        <mesh position={[-5.5, 2.65, halfD + 0.08]}>
          <boxGeometry args={[20.5, 1.62, 0.18]} />
          <meshStandardMaterial
            map={frontRibbonTex}
            emissive="#fff3d6"
            emissiveMap={frontRibbonTex}
            emissiveIntensity={0.48}
            roughness={0.32}
            metalness={0.35}
          />
        </mesh>
        <mesh position={[-5.5, 3.65, halfD + 0.22]}>
          <boxGeometry args={[21.2, 0.24, 0.48]} />
          <meshStandardMaterial color="#b9b3a7" roughness={0.82} />
        </mesh>

        {/* South Floor 2 Rear/Upper Wing Ribbon Glass Band behind Twin Pylons */}
        <mesh position={[-halfW + 10.5, 6.1, halfD - 1.9]}>
          <boxGeometry args={[17.5, 1.85, 0.2]} />
          <meshStandardMaterial
            map={frontRibbonTex}
            emissive="#fff3d6"
            emissiveMap={frontRibbonTex}
            emissiveIntensity={0.44}
            roughness={0.28}
            metalness={0.45}
          />
        </mesh>

        {/* West Gate-Facing Facade Articulation (Floor 1 + Floor 2 Warm Recessed Ribbon Windows,
            Horizontal Orange Inter-Floor Accent Band & Vertical Structural Pilasters) */}
        {[2.45, 6.05].map((wy, idx) => (
          <group key={idx}>
            <mesh position={[-halfW - 0.09, wy, -1.2]} rotation={[0, -Math.PI / 2, 0]}>
              <planeGeometry args={[d * 0.72, 1.65]} />
              <meshStandardMaterial
                map={westRibbonTex}
                emissive="#fff4da"
                emissiveMap={westRibbonTex}
                emissiveIntensity={idx === 1 ? 0.52 : 0.42}
                roughness={0.3}
                metalness={0.35}
              />
            </mesh>
            {/* Dark aluminum recessed window eyebrow trim */}
            <mesh position={[-halfW - 0.12, wy + 0.92, -1.2]}>
              <boxGeometry args={[0.26, 0.14, d * 0.74]} />
              <meshStandardMaterial color="#343d4d" roughness={0.72} metalness={0.25} />
            </mesh>
          </group>
        ))}

        {/* Thin Horizontal Itenas Orange Inter-Floor Accent Strip along West Corridor Wall */}
        <mesh position={[-halfW - 0.1, 4.25, -1.0]}>
          <boxGeometry args={[0.18, 0.26, d * 0.84]} />
          <meshStandardMaterial
            color="#e85a1c"
            emissive="#e85a1c"
            emissiveIntensity={0.18}
            roughness={0.5}
          />
        </mesh>

        {/* Articulated Vertical Concrete Pilaster Columns breaking up West Wall */}
        {[-10.5, -5.2, 0.1, 5.4, 10.2].map((pz, idx) => (
          <mesh key={`wpil-${idx}`} position={[-halfW - 0.06, h * 0.5, pz]}>
            <boxGeometry args={[0.24, h, 0.48]} />
            <meshStandardMaterial color="#c2bcb0" roughness={0.84} />
          </mesh>
        ))}

        {/* Single Hero Front-Facade Fill Light for Rektorat Roster, Twin Pylons & Pos Satpam */}
        <pointLight
          position={[-4, 5.8, halfD + 8.5]}
          intensity={28}
          distance={34}
          decay={1.65}
          color="#ffebd2"
        />

        {/* ================================================================== */}
        {/* GROUND FLOOR EAST/RIGHT: ATM CENTER GLASS BOOTH + 2 ROOF DISHES    */}
        {/* Grounded cleanly on inner campus floor slab (y = 0.015 .. 0.14)    */}
        {/* ================================================================== */}
        <group position={[halfW - 7.8, 0, halfD + 0.9]}>
          <mesh position={[0, 0.075, 0.15]}>
            <boxGeometry args={[9.4, 0.12, 2.9]} />
            <meshStandardMaterial color="#333c4c" roughness={0.88} />
          </mesh>
          <mesh position={[0, 1.98, 0]}>
            <boxGeometry args={[8.8, 3.7, 2.2]} />
            <meshStandardMaterial color="#1f2735" roughness={0.5} metalness={0.55} />
          </mesh>
          <mesh position={[0, 1.62, 1.12]}>
            <planeGeometry args={[8.2, 2.92]} />
            <meshStandardMaterial
              color="#143254"
              emissive="#93c5fd"
              emissiveIntensity={0.62}
              roughness={0.15}
              metalness={0.4}
            />
          </mesh>
          <mesh position={[0, 3.46, 1.24]}>
            <boxGeometry args={[6.4, 0.85, 0.16]} />
            <meshStandardMaterial
              map={atmSignTex}
              emissive="#e0f2fe"
              emissiveMap={atmSignTex}
              emissiveIntensity={0.78}
              roughness={0.3}
            />
          </mesh>

          {/* 2 Small Satellite Dishes (Parabola) perched on upper roof corner above ATM */}
          {[2.2, 3.6].map((dx, idx) => (
            <group key={idx} position={[dx, h + 0.4, -1.2]}>
              <mesh position={[0, 0.35, 0]}>
                <cylinderGeometry args={[0.05, 0.07, 0.7, 6]} />
                <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.4} />
              </mesh>
              <mesh position={[0, 0.82, 0.1]} rotation={[0.62, idx === 0 ? -0.35 : 0.25, 0]}>
                <cylinderGeometry args={[0.68, 0.14, 0.28, 16]} />
                <meshStandardMaterial color="#d8dee8" roughness={0.45} metalness={0.35} />
              </mesh>
            </group>
          ))}
        </group>

        {/* ================================================================== */}
        {/* UNIFIED SW GATE ENSEMBLE: WHITE DIRECTORY PYLON + ORANGE `itenas`  */}
        {/* PYLON + INTEGRATED GLASS POS SATPAM ON ONE SHARED GRANITE PLINTH   */}
        {/* ================================================================== */}
        <group position={[-halfW + 2.45, 0, halfD + 1.35]}>
          {/* Shared continuous dark architectural granite plinth uniting all 3 structures */}
          <mesh position={[-0.15, 0.1, 0.35]}>
            <boxGeometry args={[6.55, 0.2, 3.15]} />
            <meshStandardMaterial color="#2c3442" roughness={0.86} metalness={0.08} />
          </mesh>

          {/* 1. Tall Thick Itenas Orange Pylon with Black Official Logo & `itenas` */}
          <mesh position={[0, 4.9, 0]}>
            <boxGeometry args={[2.0, 9.8, 1.02]} />
            <meshStandardMaterial color="#e85a1c" roughness={0.48} metalness={0.14} />
          </mesh>
          <mesh position={[0, 4.9, 0.53]}>
            <planeGeometry args={[1.92, 9.6]} />
            <meshStandardMaterial
              map={orangePylonTex}
              emissive="#ffdcc2"
              emissiveMap={orangePylonTex}
              emissiveIntensity={0.28}
              roughness={0.44}
            />
          </mesh>
          <mesh position={[-1.02, 4.9, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[0.96, 9.6]} />
            <meshStandardMaterial color="#d84f16" roughness={0.5} />
          </mesh>

          {/* 2. White Directory Pylon seamlessly joined to the left flank of the Orange Pylon */}
          <mesh position={[-2.08, 3.9, 0.04]}>
            <boxGeometry args={[2.12, 7.8, 0.52]} />
            <meshStandardMaterial color="#eef2f6" roughness={0.5} />
          </mesh>
          <mesh position={[-2.08, 3.9, 0.32]}>
            <planeGeometry args={[2.02, 7.6]} />
            <meshStandardMaterial
              map={whiteDirTex}
              emissive="#f8fafc"
              emissiveMap={whiteDirTex}
              emissiveIntensity={0.32}
              roughness={0.42}
            />
          </mesh>

          {/* 3. Integrated Glass-Corner Pos Satpam tucked cleanly against lower front-right of Orange Pylon */}
          {/* Leaves the entire White Directory Pylon (-3.14..-1.02) & entrance driveway 100% unobstructed */}
          <group position={[1.42, 0.16, 0.72]}>
            <mesh position={[0, 1.35, 0]}>
              <boxGeometry args={[2.55, 2.7, 2.18]} />
              <meshStandardMaterial color="#dcd6ca" roughness={0.78} />
            </mesh>
            {/* Unified dark architectural canopy tying Pos Satpam roof flush into the Orange Pylon */}
            <mesh position={[-0.35, 2.82, -0.08]}>
              <boxGeometry args={[3.55, 0.22, 2.68]} />
              <meshStandardMaterial color="#342d28" roughness={0.62} metalness={0.25} />
            </mesh>
            {/* Warm-lit corner glass windows on South (+Z) & West (-X) faces */}
            <mesh position={[-0.18, 1.56, 1.1]}>
              <boxGeometry args={[1.92, 1.14, 0.06]} />
              <meshStandardMaterial color="#1f2734" roughness={0.5} metalness={0.55} />
            </mesh>
            <mesh position={[-0.18, 1.56, 1.14]}>
              <planeGeometry args={[1.76, 0.98]} />
              <meshStandardMaterial
                color="#1b2330"
                emissive="#fcd34d"
                emissiveIntensity={0.54}
                roughness={0.2}
              />
            </mesh>
            <mesh position={[-1.29, 1.56, 0.16]} rotation={[0, -Math.PI / 2, 0]}>
              <boxGeometry args={[1.56, 1.14, 0.06]} />
              <meshStandardMaterial color="#1f2734" roughness={0.5} metalness={0.55} />
            </mesh>
            <mesh position={[-1.33, 1.56, 0.16]} rotation={[0, -Math.PI / 2, 0]}>
              <planeGeometry args={[1.4, 0.98]} />
              <meshStandardMaterial
                color="#1b2330"
                emissive="#fcd34d"
                emissiveIntensity={0.54}
                roughness={0.2}
              />
            </mesh>
            {/* Side access door on East (+X) flank */}
            <mesh position={[1.29, 1.06, -0.1]} rotation={[0, Math.PI / 2, 0]}>
              <boxGeometry args={[0.88, 1.98, 0.06]} />
              <meshStandardMaterial color="#2f2a27" roughness={0.65} metalness={0.2} />
            </mesh>
            <mesh position={[1.33, 1.5, -0.1]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[0.52, 0.72]} />
              <meshStandardMaterial
                color="#1b2330"
                emissive="#fcd34d"
                emissiveIntensity={0.44}
                roughness={0.22}
              />
            </mesh>
          </group>
        </group>

        {/* Short Orange Concrete Front Perimeter Wall: strictly east of Main Gate Right Pillar */}
        <mesh position={[-3.0, 0.68, halfD + 7.4]}>
          <boxGeometry args={[17.0, 1.32, 0.36]} />
          <meshStandardMaterial color="#e85a1c" roughness={0.62} metalness={0.1} />
        </mesh>
        <mesh position={[-3.0, 1.38, halfD + 7.4]}>
          <boxGeometry args={[17.16, 0.12, 0.48]} />
          <meshStandardMaterial color="#384252" roughness={0.75} />
        </mesh>
      </group>
    </group>
  );
}
