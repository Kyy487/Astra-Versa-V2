import { useEffect, useMemo } from 'react';
import type { OrientedBuildingBox } from '../../../utils/geojsonToThree';
import { createLapbasGraffitiTexture } from '../../../utils/act4LandmarkTextures';

interface Props {
  obb: OrientedBuildingBox;
}

/**
 * Standalone Covered Concrete Spectator Bleachers (Tribun Penonton) replacing the former
 * grey flat-roofed box (way/857929371) directly north of Lapangan Basket:
 *  - 5 stepped light-grey concrete tiers with authentic student graffiti mural risers (Fasilitas-08)
 *  - Sloped corrugated reddish-brown (#9a3412) steel-truss roof canopy on 6 slender steel columns
 *  - 2 compact warm-white emissive LED heads mounted along front roof eaves (zero dynamic lights)
 *  - Max height ~4.35m -> >=6.6m vertical clearance beneath the Act 4 drone spline
 */
export function TribunBuilding({ obb }: Props) {
  const graffitiTex = useMemo(() => createLapbasGraffitiTexture(2), []);

  useEffect(() => {
    return () => {
      graffitiTex.dispose();
    };
  }, [graffitiTex]);

  const spanW = Math.min(14.8, Math.max(12.2, obb.width - 2.2));

  return (
    <group
      name="itenas-tribun-penonton"
      position={obb.center}
      rotation={[0, obb.rotY, 0]}
    >
      {/* Concrete ground slab pad */}
      <mesh position={[0, 0.08, 0]}>
        <boxGeometry args={[spanW + 0.8, 0.16, 6.2]} />
        <meshStandardMaterial color="#475569" roughness={0.9} />
      </mesh>

      {/* 5 stepped concrete seating tiers with colorful graffiti mural vertical risers (Fasilitas-08) */}
      {[0, 1, 2, 3, 4].map((step) => {
        const stepH = 0.4 * (5 - step);
        const stepZ = -2.2 + step * 1.08;
        return (
          <group key={`tribun-step-${step}`}>
            <mesh position={[0, 0.16 + stepH * 0.5, stepZ]}>
              <boxGeometry args={[spanW, stepH, 1.05]} />
              <meshStandardMaterial
                color={step % 2 === 0 ? '#cbd5e1' : '#b8c3d0'}
                emissive="#cbd5e1"
                emissiveIntensity={0.06}
                roughness={0.88}
              />
            </mesh>
            {/* Graffiti mural strip along vertical riser front of each bleacher tier */}
            <mesh position={[0, 0.16 + stepH - 0.2, stepZ + 0.535]}>
              <planeGeometry args={[spanW - 0.06, 0.38]} />
              <meshStandardMaterial map={graffitiTex} roughness={0.9} metalness={0.02} />
            </mesh>
          </group>
        );
      })}

      {/* Low safety back wall behind top tier + colorful graffiti cheek murals along both ends (Fasilitas-08) */}
      <mesh position={[0, 2.38, -2.78]}>
        <boxGeometry args={[spanW, 0.55, 0.18]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.88} />
      </mesh>
      <mesh position={[0, 1.15, -2.88]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[spanW - 0.1, 1.95]} />
        <meshStandardMaterial map={graffitiTex} roughness={0.9} metalness={0.02} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={`tribun-cheek-${side}`}
          position={[side * (spanW * 0.5 + 0.02), 1.05, -0.3]}
          rotation={[0, side * (Math.PI / 2), 0]}
        >
          <planeGeometry args={[4.8, 1.65]} />
          <meshStandardMaterial map={graffitiTex} roughness={0.9} metalness={0.02} />
        </mesh>
      ))}

      {/* 6 slender dark steel support columns carrying the sloped roof canopy */}
      {[-spanW * 0.45, 0, spanW * 0.45].map((px, i) =>
        [-2.68, 2.55].map((pz, j) => {
          const colH = pz < 0 ? 4.25 : 3.55;
          return (
            <mesh key={`tribun-col-${i}-${j}`} position={[px, colH * 0.5, pz]}>
              <cylinderGeometry args={[0.075, 0.085, colH, 8]} />
              <meshStandardMaterial color="#2a3340" metalness={0.68} roughness={0.42} />
            </mesh>
          );
        })
      )}

      {/* Sloped reddish-brown (#9a3412) corrugated steel-truss canopy roof */}
      <mesh position={[0, 3.96, -0.05]} rotation={[0.135, 0, 0]}>
        <boxGeometry args={[spanW + 0.9, 0.18, 6.2]} />
        <meshStandardMaterial
          color="#9a3412"
          emissive="#7c2d12"
          emissiveIntensity={0.14}
          roughness={0.72}
          metalness={0.18}
        />
      </mesh>
      {/* Front & rear dark steel eaves beams */}
      <mesh position={[0, 3.55, 2.58]}>
        <boxGeometry args={[spanW + 0.7, 0.14, 0.14]} />
        <meshStandardMaterial color="#2a3340" metalness={0.65} roughness={0.45} />
      </mesh>
      <mesh position={[0, 4.22, -2.68]}>
        <boxGeometry args={[spanW + 0.7, 0.14, 0.14]} />
        <meshStandardMaterial color="#2a3340" metalness={0.65} roughness={0.45} />
      </mesh>

      {/* 2 Compact Emissive LED Floodlight Heads tucked cleanly along Tribun rear/Lapbas eaves */}
      {[-spanW * 0.3, spanW * 0.3].map((lx, idx) => (
        <group key={`trib-led-${idx}`} position={[lx, 4.32, -2.74]} rotation={[0.45, Math.PI, 0]}>
          <mesh>
            <boxGeometry args={[0.5, 0.22, 0.14]} />
            <meshStandardMaterial color="#1e293b" metalness={0.68} roughness={0.42} />
          </mesh>
          <mesh position={[0, 0, 0.08]}>
            <planeGeometry args={[0.42, 0.16]} />
            <meshBasicMaterial color={[2.0, 1.88, 1.6]} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
