import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  createKlinikFacadeTexture,
  createKlinikSignTexture,
  createParkingSignTexture,
} from '../../../utils/act4LandmarkTextures';

const BOLLARD_XS = [-4.6, -2.9, -1.2, 0.6, 2.4, 4.2];

/**
 * Standalone proportional 2-floor Klinik Itenas + Red-Orange Parking Gate/Portal on its right flank
 * (faithful to klinik.jpg, positioned cleanly at the right/north-west edge of the Volleyball Court,
 * rotated East-Southeast toward the asphalt road, Student Center & approaching drone camera):
 *  - Clean 2-story grey-white concrete body with single-slope shed roof & accent trim
 *  - Wrap-around white-framed glass grid facade (front +Z & right +X corner) showing diagonal yellow
 *    staircase railing inside with warm emissiveMap glow (zero blank wall toward camera)
 *  - Protruding bright yellow (#facc15) vertical wall panel, flat entrance canopy, dark "KLINIK ITENAS" sign
 *  - Low planter box, 6 yellow bollards (InstancedMesh), roadside parking sign post, and red-orange (#ea580c)
 *    parking gate + dark access canopy on right flank
 */
export function KlinikItenasBuilding() {
  const bollardRef = useRef<THREE.InstancedMesh>(null);

  const assets = useMemo(() => {
    const facade = createKlinikFacadeTexture();
    const sign = createKlinikSignTexture();
    const parkSignTex = createParkingSignTexture();
    return {
      facadeMap: facade.map,
      facadeEmissive: facade.emissiveMap,
      signMap: sign.map,
      signEmissive: sign.emissiveMap,
      parkSignTex,
    };
  }, []);

  useEffect(() => {
    if (!bollardRef.current) return;
    const dummy = new THREE.Object3D();
    BOLLARD_XS.forEach((bx, idx) => {
      dummy.position.set(bx, 0.42, 6.05);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bollardRef.current!.setMatrixAt(idx, dummy.matrix);
    });
    bollardRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useEffect(() => {
    return () => {
      assets.facadeMap.dispose();
      assets.facadeEmissive.dispose();
      assets.signMap.dispose();
      assets.signEmissive.dispose();
      assets.parkSignTex.dispose();
    };
  }, [assets]);

  const w = 11.8;
  const h = 7.2;
  const d = 8.6;
  const halfD = d * 0.5; // 4.3m

  return (
    <group
      name="klinik-itenas-building"
      position={[-146.2, 0, -116.8]}
      rotation={[0, 0.54, 0]}
    >
      {/* ==================================================================== */}
      {/* 1. KLINIK ITENAS — PROPORTIONAL 2-FLOOR MODERN BUILDING              */}
      {/* ==================================================================== */}
      {/* Main 2-floor light grey-white concrete body (#dfe5ec) */}
      <mesh position={[0, h * 0.5, 0]}>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          color="#dfe5ec"
          emissive="#dfe5ec"
          emissiveIntensity={0.14}
          roughness={0.82}
        />
      </mesh>

      {/* Single-slope shed roof rising cleanly toward right (+X) matching klinik.jpg */}
      <mesh position={[0.2, h + 0.65, 0]} rotation={[0, 0, 0.16]}>
        <boxGeometry args={[w + 0.9, 0.32, d + 0.8]} />
        <meshStandardMaterial color="#3b4554" roughness={0.78} />
      </mesh>
      {/* Thin bright yellow gable accent strip along shed roofline */}
      <mesh position={[0.2, h + 0.44, halfD + 0.36]} rotation={[0, 0, 0.16]}>
        <boxGeometry args={[w + 0.82, 0.16, 0.14]} />
        <meshStandardMaterial
          color="#facc15"
          emissive="#facc15"
          emissiveIntensity={0.2}
          roughness={0.48}
        />
      </mesh>

      {/* Protruding 2-floor white-framed glass corner (Front +Z right half) w/ diagonal yellow stair */}
      <mesh position={[2.65, 3.55, halfD + 0.04]}>
        <planeGeometry args={[5.9, 6.65]} />
        <meshStandardMaterial
          map={assets.facadeMap}
          emissive="#ffffff"
          emissiveMap={assets.facadeEmissive}
          emissiveIntensity={0.54}
          roughness={0.28}
          metalness={0.18}
        />
      </mesh>
      {/* Wrap-around 2-floor glass on right-side (+X) corner wall so camera NEVER sees a blank wall */}
      <mesh position={[w * 0.5 + 0.04, 3.55, 1.0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[5.6, 6.5]} />
        <meshStandardMaterial
          map={assets.facadeMap}
          emissive="#ffffff"
          emissiveMap={assets.facadeEmissive}
          emissiveIntensity={0.48}
          roughness={0.28}
          metalness={0.18}
        />
      </mesh>
      {/* Upper-left 2nd-floor white-framed glass grid window */}
      <mesh position={[-3.1, 5.2, halfD + 0.04]}>
        <planeGeometry args={[4.4, 2.95]} />
        <meshStandardMaterial
          map={assets.facadeMap}
          emissive="#ffffff"
          emissiveMap={assets.facadeEmissive}
          emissiveIntensity={0.48}
          roughness={0.3}
          metalness={0.16}
        />
      </mesh>

      {/* Bold protruding bright yellow (#facc15) vertical accent wall panel left of entrance */}
      <mesh position={[-4.95, 1.85, halfD + 0.34]}>
        <boxGeometry args={[1.45, 3.7, 0.68]} />
        <meshStandardMaterial
          color="#facc15"
          emissive="#ca8a04"
          emissiveIntensity={0.2}
          roughness={0.46}
        />
      </mesh>

      {/* Thin flat white entrance canopy + dark "KLINIK ITENAS" signboard over glass door */}
      <mesh position={[-2.2, 3.56, halfD + 0.54]}>
        <boxGeometry args={[4.4, 0.18, 1.35]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.74} />
      </mesh>
      <mesh position={[-2.2, 3.12, halfD + 0.06]}>
        <planeGeometry args={[3.6, 0.78]} />
        <meshStandardMaterial
          map={assets.signMap}
          emissive="#ffffff"
          emissiveMap={assets.signEmissive}
          emissiveIntensity={0.54}
          roughness={0.45}
        />
      </mesh>
      {/* Warm glowing ground-floor clinic glass entrance doors */}
      <mesh position={[-2.2, 1.35, halfD + 0.04]}>
        <planeGeometry args={[3.35, 2.55]} />
        <meshStandardMaterial
          color="#3d3528"
          emissive="#fde68a"
          emissiveIntensity={0.46}
          roughness={0.22}
        />
      </mesh>

      {/* Low front concrete planter box with dark-green shrubs */}
      <mesh position={[-0.6, 0.24, halfD + 1.05]}>
        <boxGeometry args={[7.0, 0.48, 0.92]} />
        <meshStandardMaterial color="#64748b" roughness={0.9} />
      </mesh>
      <mesh position={[-0.6, 0.62, halfD + 1.05]}>
        <boxGeometry args={[6.6, 0.4, 0.7]} />
        <meshStandardMaterial color="#1d4d31" roughness={0.9} />
      </mesh>

      {/* 6 Short Yellow Steel Bollards along front curb of Klinik (InstancedMesh) */}
      <instancedMesh ref={bollardRef} args={[undefined, undefined, BOLLARD_XS.length]}>
        <cylinderGeometry args={[0.065, 0.075, 0.84, 8]} />
        <meshStandardMaterial
          color="#facc15"
          emissive="#ca8a04"
          emissiveIntensity={0.18}
          roughness={0.45}
        />
      </instancedMesh>

      {/* Small Standing Roadside Parking Sign Post on Front-Left Curb (klinik.jpg) */}
      <group position={[-5.75, 0, halfD + 1.72]}>
        <mesh position={[0, 0.08, 0]}>
          <boxGeometry args={[0.56, 0.16, 0.56]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.86} />
        </mesh>
        <mesh position={[0, 0.92, 0]}>
          <cylinderGeometry args={[0.032, 0.036, 1.65, 6]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.65} roughness={0.38} />
        </mesh>
        <mesh position={[0, 1.56, 0.04]}>
          <boxGeometry args={[0.56, 0.76, 0.05]} />
          <meshStandardMaterial map={assets.parkSignTex} roughness={0.5} />
        </mesh>
      </group>

      {/* ==================================================================== */}
      {/* 2. RED-ORANGE PARKING GATE / PORTAL & DARK CANOPY ON RIGHT FLANK     */}
      {/*    Matches right edge of klinik.jpg (safe inside access lane)        */}
      {/* ==================================================================== */}
      <group position={[w * 0.5 + 3.1, 0, 0.2]}>
        {/* 2 sturdy steel gate posts */}
        {[-2.4, 2.4].map((gx, idx) => (
          <mesh key={`pg-post-${idx}`} position={[gx, 1.85, 0]}>
            <boxGeometry args={[0.16, 3.7, 0.16]} />
            <meshStandardMaterial color="#27303f" metalness={0.65} roughness={0.42} />
          </mesh>
        ))}
        {/* Dark thin sloped access canopy over parking gate */}
        <mesh position={[0, 3.65, 0.25]} rotation={[0.12, 0, 0]}>
          <boxGeometry args={[5.4, 0.14, 3.2]} />
          <meshStandardMaterial color="#222a36" roughness={0.68} metalness={0.32} />
        </mesh>

        {/* Red-orange (#ea580c) low-poly steel parking gate frame & vertical bars */}
        <group position={[0, 0, 0.1]}>
          {/* Top & bottom horizontal red-orange gate rails */}
          <mesh position={[0, 2.05, 0]}>
            <boxGeometry args={[4.65, 0.1, 0.08]} />
            <meshStandardMaterial
              color="#ea580c"
              emissive="#c2410c"
              emissiveIntensity={0.14}
              roughness={0.48}
            />
          </mesh>
          <mesh position={[0, 0.28, 0]}>
            <boxGeometry args={[4.65, 0.1, 0.08]} />
            <meshStandardMaterial color="#ea580c" roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.16, 0]}>
            <boxGeometry args={[4.65, 0.07, 0.06]} />
            <meshStandardMaterial color="#ea580c" roughness={0.5} />
          </mesh>
          {/* 7 vertical red-orange steel gate pickets */}
          {[-2.1, -1.4, -0.7, 0, 0.7, 1.4, 2.1].map((bx, idx) => (
            <mesh key={`pg-bar-${idx}`} position={[bx, 1.16, 0]}>
              <boxGeometry args={[0.06, 1.82, 0.06]} />
              <meshStandardMaterial color="#ea580c" roughness={0.5} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}
