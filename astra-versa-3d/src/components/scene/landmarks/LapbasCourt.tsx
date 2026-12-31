import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { OrientedBuildingBox } from '../../../utils/geojsonToThree';
import {
  createBackboardTexture,
  createDenseVineWallTexture,
  createFutsalNetTexture,
  createLapbasCourtTexture,
  createLapbasGraffitiTexture,
} from '../../../utils/act4LandmarkTextures';
import { createLightPoolTexture } from '../../../utils/frontageTextures';

interface Props {
  obb: OrientedBuildingBox;
}

/**
 * Open-perimeter Lapangan Basket / Lapbas (way/1261353835, WP-03 LAPBAS, faithful to Fasilitas-08 & Fasilitas-05):
 *  - ZERO 4-sided chain-link fences or tall blocking corner poles — opens directly into Tribun (+Z) & East plaza (-X)
 *  - ONLY 2 outer boundary walls (-Z south outer edge & +X west back-hoop edge):
 *      bottom 1.4m colorful student graffiti mural + upper 2.45m lush green climbing vine wall (flat textured planes)
 *  - 4 compact warm-white emissive LED heads mounted along top edge of the 2 outer walls + 1 soft radial ground glow
 *  - Orange-post basketball hoops (#ea580c) with "itenas" glass backboards + white low-poly futsal goals at both ends
 */
export function LapbasCourt({ obb }: Props) {
  const assets = useMemo(() => {
    const courtTex = createLapbasCourtTexture();
    const graffitiLongTex = createLapbasGraffitiTexture(3);
    const graffitiShortTex = createLapbasGraffitiTexture(2);
    const vineLongTex = createDenseVineWallTexture(4);
    const vineShortTex = createDenseVineWallTexture(2.5);
    const futsalNetTex = createFutsalNetTexture(5, 3);
    const backboardTex = createBackboardTexture();
    const poolTex = createLightPoolTexture();
    return {
      courtTex,
      graffitiLongTex,
      graffitiShortTex,
      vineLongTex,
      vineShortTex,
      futsalNetTex,
      backboardTex,
      poolTex,
    };
  }, []);

  useEffect(() => {
    return () => {
      assets.courtTex.dispose();
      assets.graffitiLongTex.dispose();
      assets.graffitiShortTex.dispose();
      assets.vineLongTex.dispose();
      assets.vineShortTex.dispose();
      assets.futsalNetTex.dispose();
      assets.backboardTex.dispose();
      assets.poolTex.dispose();
    };
  }, [assets]);

  const courtW = Math.max(22.4, obb.width);
  const courtD = Math.max(12.6, obb.depth);
  const halfW = courtW * 0.5;
  const halfD = courtD * 0.5;
  const slabH = 0.4;

  // 4 compact warm-white emissive LED heads mounted along the top edge of the 2 outer walls
  const ledMounts: { x: number; z: number; yaw: number }[] = [
    { x: -halfW * 0.55, z: -halfD - 0.52, yaw: 0 },
    { x: 0, z: -halfD - 0.52, yaw: 0 },
    { x: halfW * 0.55, z: -halfD - 0.52, yaw: 0 },
    { x: halfW + 0.52, z: 0, yaw: -Math.PI / 2 },
  ];

  return (
    <group
      name="lapbas-basketball-court"
      position={obb.center}
      rotation={[0, obb.rotY, 0]}
    >
      {/* Solid Court Concrete Base Slab (0.4m high, open edges facing Tribun +Z & East plaza -X) */}
      <mesh position={[0, slabH * 0.5, 0]}>
        <boxGeometry args={[courtW + 1.2, slabH, courtD + 1.2]} />
        <meshStandardMaterial color="#3b434f" roughness={0.9} />
      </mesh>

      {/* Crisp Painted Lapbas Court Plane (slate grey, steel blue, muted terracotta, white + yellow-orange lines) */}
      <mesh position={[0, slabH + 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[courtW, courtD]} />
        <meshStandardMaterial
          map={assets.courtTex}
          emissive="#ffffff"
          emissiveMap={assets.courtTex}
          emissiveIntensity={0.22}
          roughness={0.78}
          metalness={0.04}
        />
      </mesh>

      {/* Single Ultra-Soft Radial Warm Ground Glow Decal bathing the court evenly (opacity 0.14) */}
      <mesh position={[0, slabH + 0.028, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[courtW * 0.96, courtD * 0.96]} />
        <meshBasicMaterial
          map={assets.poolTex}
          color="#fff1d6"
          transparent
          opacity={0.14}
          depthWrite={false}
        />
      </mesh>

      {/* 2 Orange-Post Basketball Hoops (#ea580c) + White Low-Poly Futsal Goals at Both Ends */}
      {[-1, 1].map((side) => (
        <group
          key={`end-equip-${side}`}
          position={[side * (halfW - 0.55), slabH, 0]}
          rotation={[0, side === 1 ? -Math.PI / 2 : Math.PI / 2, 0]}
        >
          {/* Vibrant Orange Basketball Hoop Stanchion, Diagonal Braces & Overhang Boom */}
          <mesh position={[0, 1.82, -0.42]}>
            <cylinderGeometry args={[0.095, 0.115, 3.64, 8]} />
            <meshStandardMaterial color="#ea580c" roughness={0.48} metalness={0.22} />
          </mesh>
          <mesh position={[-0.36, 0.65, -0.42]} rotation={[0, 0, -0.46]}>
            <cylinderGeometry args={[0.045, 0.055, 1.35, 6]} />
            <meshStandardMaterial color="#ea580c" roughness={0.5} metalness={0.22} />
          </mesh>
          <mesh position={[0.36, 0.65, -0.42]} rotation={[0, 0, 0.46]}>
            <cylinderGeometry args={[0.045, 0.055, 1.35, 6]} />
            <meshStandardMaterial color="#ea580c" roughness={0.5} metalness={0.22} />
          </mesh>
          <mesh position={[0, 3.3, 0.28]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.075, 0.075, 1.44, 8]} />
            <meshStandardMaterial color="#ea580c" roughness={0.48} metalness={0.22} />
          </mesh>

          {/* Semi-transparent glass backboard with white perimeter frame & small "itenas" emblem */}
          <mesh position={[0, 3.3, 1.0]}>
            <planeGeometry args={[1.84, 1.14]} />
            <meshStandardMaterial
              map={assets.backboardTex}
              transparent
              roughness={0.22}
              metalness={0.18}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Bright Orange Rim + White Tapered Net */}
          <mesh position={[0, 2.95, 1.3]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.24, 0.026, 8, 18]} />
            <meshStandardMaterial
              color="#f97316"
              emissive="#f97316"
              emissiveIntensity={0.4}
            />
          </mesh>
          <mesh position={[0, 2.72, 1.3]}>
            <cylinderGeometry args={[0.22, 0.13, 0.42, 12, 1, true]} />
            <meshBasicMaterial color="#f1f5f9" transparent opacity={0.55} wireframe />
          </mesh>

          {/* Low-Poly White Steel-Pipe Futsal Goal directly beneath each basketball hoop */}
          <group position={[0, 0, 0.18]}>
            {[-1.5, 1.5].map((gx, gIdx) => (
              <mesh key={`fpost-${gIdx}`} position={[gx, 1.0, 0.35]}>
                <cylinderGeometry args={[0.048, 0.048, 2.0, 8]} />
                <meshStandardMaterial color="#f1f5f9" roughness={0.42} metalness={0.25} />
              </mesh>
            ))}
            <mesh position={[0, 2.0, 0.35]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.048, 0.048, 3.08, 8]} />
              <meshStandardMaterial color="#f1f5f9" roughness={0.42} metalness={0.25} />
            </mesh>
            <mesh position={[0, 0.05, -0.58]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.036, 0.036, 3.04, 6]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
            </mesh>
            <mesh position={[0, 1.0, -0.56]}>
              <planeGeometry args={[3.0, 2.0]} />
              <meshBasicMaterial
                map={assets.futsalNetTex}
                transparent
                opacity={0.74}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
            {[-1.5, 1.5].map((gx, gIdx) => (
              <mesh
                key={`fnet-side-${gIdx}`}
                position={[gx, 1.0, -0.1]}
                rotation={[0, Math.PI / 2, 0]}
              >
                <planeGeometry args={[0.92, 2.0]} />
                <meshBasicMaterial
                  map={assets.futsalNetTex}
                  transparent
                  opacity={0.72}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            ))}
          </group>
        </group>
      ))}

      {/* ==================================================================== */}
      {/* ONLY 2 OUTER BOUNDARY WALLS: Lower Graffiti Mural + Upper Lush Vines */}
      {/* (+Z Tribun side & -X East front courtyard remain 100% OPEN)          */}
      {/* ==================================================================== */}
      {/* Outer Wall 1: South back wall (-Z, backing neighboring building) */}
      <group position={[0, slabH, -halfD - 0.56]}>
        {/* Lower 1.4m student graffiti mural wall (roughness 0.9, 0 emissive) */}
        <mesh position={[0, 0.7, 0]}>
          <boxGeometry args={[courtW + 1.2, 1.4, 0.24]} />
          <meshStandardMaterial map={assets.graffitiLongTex} roughness={0.9} metalness={0.02} />
        </mesh>
        {/* Upper 2.45m lush green climbing vine wall (1 textured volume, 60 FPS) */}
        <mesh position={[0, 2.62, 0.03]}>
          <boxGeometry args={[courtW + 1.24, 2.48, 0.3]} />
          <meshStandardMaterial
            map={assets.vineLongTex}
            emissive="#143620"
            emissiveMap={assets.vineLongTex}
            emissiveIntensity={0.22}
            roughness={0.92}
          />
        </mesh>
      </group>

      {/* Outer Wall 2: West back-hoop boundary wall (+X) */}
      <group position={[halfW + 0.56, slabH, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0.7, 0]}>
          <boxGeometry args={[courtD + 1.2, 1.4, 0.24]} />
          <meshStandardMaterial map={assets.graffitiShortTex} roughness={0.9} metalness={0.02} />
        </mesh>
        <mesh position={[0, 2.62, -0.03]}>
          <boxGeometry args={[courtD + 1.24, 2.48, 0.3]} />
          <meshStandardMaterial
            map={assets.vineShortTex}
            emissive="#143620"
            emissiveMap={assets.vineShortTex}
            emissiveIntensity={0.22}
            roughness={0.92}
          />
        </mesh>
      </group>

      {/* 4 Compact Warm-White Emissive LED Floodlight Heads atop the 2 Outer Boundary Walls */}
      {ledMounts.map((led, idx) => (
        <group
          key={`outer-led-${idx}`}
          position={[led.x, slabH + 3.96, led.z]}
          rotation={[0, led.yaw, 0]}
        >
          <group rotation={[0.52, 0, 0]}>
            <mesh>
              <boxGeometry args={[0.56, 0.24, 0.16]} />
              <meshStandardMaterial color="#1e293b" metalness={0.68} roughness={0.42} />
            </mesh>
            <mesh position={[0, 0, 0.09]}>
              <planeGeometry args={[0.48, 0.18]} />
              <meshBasicMaterial color={[2.1, 1.95, 1.65]} toneMapped={false} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}
