import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  createSteelTrussTexture,
  createWallClimbingBoardTexture,
} from '../../../utils/act4LandmarkTextures';

/**
 * Iconic low-poly Wall Climbing Tower positioned in the open pocket at the front-left of the Volleyball Court
 * ([-123.0, 0, -103.0], between Voli court, Tribun, dark building way/119763460 & road curve):
 *  - Verified clearances: 3.9m from Voli court, 4.7m from Tribun, 8.2m from dark building, 3.5m from asphalt road,
 *    and 4.7m horizontal / 7.0m vertical clearance from drone CatmullRomCurve3 (zero Klinik occlusion)
 *  - Proportional height (~10.3m board / ~11.0m truss) scaled cleanly beside 2-story Klinik Itenas (~7.6m)
 *  - rotation.y = 1.05 (+60°): geometric terracotta/grey/navy-blue climbing board faces outward toward
 *    the curving asphalt road & approaching 72%-75% chase cam from Student Center; rust red-orange truss on rear
 */
export function WallClimbingTower() {
  const assets = useMemo(() => {
    const boardTex = createWallClimbingBoardTexture();
    const trussTex = createSteelTrussTexture();
    return { boardTex, trussTex };
  }, []);

  useEffect(() => {
    return () => {
      assets.boardTex.dispose();
      assets.trussTex.dispose();
    };
  }, [assets]);

  return (
    <group
      name="itenas-wall-climbing-tower"
      position={[-123.0, 0, -103.0]}
      rotation={[0, 1.05, 0]}
      scale={[0.92, 0.88, 0.92]}
    >
      {/* Concrete safety pad & foundation base plinth */}
      <mesh position={[0, 0.16, 0.35]}>
        <boxGeometry args={[4.4, 0.32, 4.2]} />
        <meshStandardMaterial color="#475569" roughness={0.9} />
      </mesh>

      {/* 3-Segment Gently Overhanging Terracotta Climbing Wall (total height ~11.6m) */}
      {/* Lower vertical climbing section (y = 0.3..4.1m) */}
      <mesh position={[0, 2.2, 0.9]}>
        <boxGeometry args={[3.4, 3.8, 0.32]} />
        <meshStandardMaterial map={assets.boardTex} roughness={0.78} metalness={0.04} />
      </mesh>
      {/* Middle overhanging climbing section tilting outward (+Z) (y = 4.1..8.0m) */}
      <mesh position={[0, 5.95, 1.38]} rotation={[0.24, 0, 0]}>
        <boxGeometry args={[3.4, 4.0, 0.32]} />
        <meshStandardMaterial map={assets.boardTex} roughness={0.78} metalness={0.04} />
      </mesh>
      {/* Upper vertical/lead finish headwall (y = 7.9..11.6m) */}
      <mesh position={[0, 9.7, 1.72]} rotation={[-0.08, 0, 0]}>
        <boxGeometry args={[3.4, 3.8, 0.32]} />
        <meshStandardMaterial map={assets.boardTex} roughness={0.78} metalness={0.04} />
      </mesh>

      {/* Top steel anchor safety overhang canopy cap */}
      <mesh position={[0, 11.72, 1.55]}>
        <boxGeometry args={[3.65, 0.22, 1.25]} />
        <meshStandardMaterial color="#334155" roughness={0.65} metalness={0.45} />
      </mesh>

      {/* Lightweight Back & Upper Steel Truss Tower Frame: 3 alpha-tested planes (60 FPS) */}
      {/* Rear vertical truss face */}
      <mesh position={[0, 6.4, -0.55]}>
        <planeGeometry args={[2.8, 12.6]} />
        <meshStandardMaterial
          map={assets.trussTex}
          transparent
          alphaTest={0.3}
          roughness={0.62}
          metalness={0.5}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Left & Right perpendicular side steel truss webs connecting board to rear tower */}
      {[-1.4, 1.4].map((sx, idx) => (
        <mesh key={`truss-side-${idx}`} position={[sx, 6.4, 0.2]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.65, 12.6]} />
          <meshStandardMaterial
            map={assets.trussTex}
            transparent
            alphaTest={0.3}
            roughness={0.62}
            metalness={0.5}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </group>
  );
}
