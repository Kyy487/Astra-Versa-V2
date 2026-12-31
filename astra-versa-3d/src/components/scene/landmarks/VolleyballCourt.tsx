import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  createFutsalNetTexture,
  createVolleyballCourtTexture,
} from '../../../utils/act4LandmarkTextures';

/**
 * Low-poly Outdoor Volleyball Court nestled cleanly in the open plaza between Tribun Penonton
 * and Klinik Itenas ([-136.5, 0, -107.6], 7.1m clear of asphalt road way/547802064):
 *  - 1 flat PlaneGeometry at y = 0.06 with polygonOffset & procedural white-lined court texture
 *  - 2 slim dark-steel net posts + 1 alpha-tested transparent net plane + white top tape bar
 *  - Zero dynamic lights, 60 FPS
 */
export function VolleyballCourt() {
  const assets = useMemo(() => {
    const courtTex = createVolleyballCourtTexture();
    const netTex = createFutsalNetTexture(10, 2);
    return { courtTex, netTex };
  }, []);

  useEffect(() => {
    return () => {
      assets.courtTex.dispose();
      assets.netTex.dispose();
    };
  }, [assets]);

  const courtW = 14.8;
  const courtD = 8.2;

  return (
    <group
      name="itenas-volleyball-court"
      position={[-136.5, 0, -107.6]}
      rotation={[0, 0.22, 0]}
    >
      {/* Flat outdoor volleyball court surface (y = 0.06, polygonOffset prevents z-fighting) */}
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[courtW, courtD]} />
        <meshStandardMaterial
          map={assets.courtTex}
          emissive="#ffffff"
          emissiveMap={assets.courtTex}
          emissiveIntensity={0.14}
          roughness={0.86}
          metalness={0.02}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* 2 slim steel net posts flanking the center line */}
      {[-courtD * 0.5 + 0.35, courtD * 0.5 - 0.35].map((pz, idx) => (
        <mesh key={`vpost-${idx}`} position={[0, 1.24, pz]}>
          <cylinderGeometry args={[0.045, 0.055, 2.48, 8]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.4} />
        </mesh>
      ))}

      {/* Single lightweight alpha-tested volleyball net plane */}
      <mesh position={[0, 1.85, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[courtD - 0.72, 0.96]} />
        <meshBasicMaterial
          map={assets.netTex}
          transparent
          alphaTest={0.25}
          opacity={0.82}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Crisp white top net tape */}
      <mesh position={[0, 2.34, 0]}>
        <boxGeometry args={[0.04, 0.08, courtD - 0.7]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.5} />
      </mesh>
    </group>
  );
}
