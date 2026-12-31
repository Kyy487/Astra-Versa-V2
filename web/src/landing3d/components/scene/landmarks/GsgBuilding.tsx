import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { OrientedBuildingBox } from '../../../utils/geojsonToThree';
import { createAcpCladdingTexture } from '../../../utils/proceduralTextures';

interface Props {
  obb: OrientedBuildingBox | null;
}

export function GsgBuilding({ obb }: Props) {
  const { mustardTex, silverTex, sideAcpTex, parkingLinesGeo } = useMemo(() => {
    const mTex = createAcpCladdingTexture('#d99b1e', 'rgba(20, 14, 4, 0.34)', 3, 2);
    const sTex = createAcpCladdingTexture('#cfd6df', 'rgba(20, 28, 42, 0.28)', 3, 2);
    const sideTex = createAcpCladdingTexture('#4a5568', 'rgba(10, 14, 22, 0.42)', 5, 2);

    // Yellow parking stall markings in open West courtyard directly in front of GSG (+Z local)
    const verts: number[] = [];
    if (obb) {
      const apronZ0 = obb.depth * 0.5 + 6.4;
      const apronZ1 = obb.depth * 0.5 + 11.4;
      const y = 0.23;
      const span = Math.min(29, obb.width * 0.8);
      const halfSpan = span * 0.5;
      verts.push(-halfSpan, y, apronZ0, halfSpan, y, apronZ0);
      for (let x = -halfSpan; x <= halfSpan + 0.1; x += 3.0) {
        verts.push(x, y, apronZ0, x, y, apronZ1);
      }
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));

    return { mustardTex: mTex, silverTex: sTex, sideAcpTex: sideTex, parkingLinesGeo: pGeo };
  }, [obb]);

  useEffect(() => {
    return () => {
      mustardTex.dispose();
      silverTex.dispose();
      sideAcpTex.dispose();
      parkingLinesGeo.dispose();
    };
  }, [mustardTex, silverTex, sideAcpTex, parkingLinesGeo]);

  if (!obb) return null;

  // Aligned to West edge: width ~37.5m (front facade facing Cafetaria), depth ~48.3m (extending East)
  const w = obb.width;
  const d = obb.depth;
  const h = obb.height; // ~11.4m
  const halfW = w * 0.5;
  const halfD = d * 0.5;

  const sidePilastersZ = [-d * 0.36, -d * 0.18, 0, d * 0.18, d * 0.36];

  return (
    <group name="gsg-building" position={obb.center} rotation={[0, obb.rotY, 0]}>
      {/* Main Auditorium Structural Volume clad in paneled dark-silver ACP */}
      <mesh position={[0, h * 0.5, -0.45]}>
        <boxGeometry args={[w - 0.1, h, d - 0.9]} />
        <meshStandardMaterial map={sideAcpTex} roughness={0.58} metalness={0.35} />
      </mesh>

      {/* Dark Roof Cap & Subtle Wrapping Architectural Fascia Band */}
      <mesh position={[0, h + 0.18, -0.45]}>
        <boxGeometry args={[w + 0.35, 0.36, d - 0.5]} />
        <meshStandardMaterial color="#1f2735" roughness={0.78} metalness={0.2} />
      </mesh>

      {/* Side Walls Detail (South +X and North -X): vertical pilasters, upper silver/mustard band & clerestory windows */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (halfW + 0.04), 0, -0.45]}>
          {/* Upper horizontal silver ACP frieze */}
          <mesh position={[0, h - 1.05, 0]}>
            <boxGeometry args={[0.24, 1.5, d - 1.2]} />
            <meshStandardMaterial map={silverTex} roughness={0.52} metalness={0.35} />
          </mesh>
          {/* Thin mustard architectural accent stripe along upper side wall */}
          <mesh position={[side * 0.08, h - 1.95, 0]}>
            <boxGeometry args={[0.14, 0.32, d - 1.6]} />
            <meshStandardMaterial color="#d99b1e" roughness={0.48} metalness={0.2} />
          </mesh>
          {/* Repeating dark architectural vertical pilasters */}
          {sidePilastersZ.map((pz, pIdx) => (
            <mesh key={pIdx} position={[side * 0.08, h * 0.5, pz]}>
              <boxGeometry args={[0.26, h, 0.55]} />
              <meshStandardMaterial color="#273142" roughness={0.62} metalness={0.38} />
            </mesh>
          ))}
          {/* High recessed clerestory windows along auditorium flank */}
          {[-d * 0.27, -d * 0.09, d * 0.09, d * 0.27].map((wz, wIdx) => (
            <mesh key={wIdx} position={[side * 0.06, h - 3.3, wz]}>
              <boxGeometry args={[0.12, 1.45, 5.2]} />
              <meshStandardMaterial
                color="#0f1726"
                emissive="#cbd5e1"
                emissiveIntensity={0.14}
                roughness={0.22}
                metalness={0.68}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Rear Wall Detail (East -Z facing Lab I-Will): silver panel band & structural pilasters */}
      <group position={[0, 0, -halfD + 0.02]}>
        <mesh position={[0, h - 1.1, 0]}>
          <boxGeometry args={[w - 0.6, 1.6, 0.24]} />
          <meshStandardMaterial map={silverTex} roughness={0.54} metalness={0.35} />
        </mesh>
        {[-w * 0.3, 0, w * 0.3].map((rx, idx) => (
          <mesh key={idx} position={[rx, h * 0.5, -0.08]}>
            <boxGeometry args={[0.55, h, 0.24]} />
            <meshStandardMaterial color="#273142" roughness={0.62} metalness={0.38} />
          </mesh>
        ))}
      </group>

      {/* ==================================================================== */}
      {/* FRONT FACADE (WEST EDGE ~37.5m, +Z LOCAL FACING CAFETARIA)           */}
      {/* ==================================================================== */}
      {/* Left Protruding Mustard-Yellow (#d99b1e) ACP Block */}
      <mesh position={[-halfW + w * 0.165, h * 0.52, halfD + 0.45]}>
        <boxGeometry args={[w * 0.3, h * 0.96, 1.9]} />
        <meshStandardMaterial map={mustardTex} roughness={0.46} metalness={0.22} />
      </mesh>

      {/* Right Protruding Mustard-Yellow (#d99b1e) ACP Block */}
      <mesh position={[halfW - w * 0.165, h * 0.52, halfD + 0.45]}>
        <boxGeometry args={[w * 0.3, h * 0.96, 1.9]} />
        <meshStandardMaterial map={mustardTex} roughness={0.46} metalness={0.22} />
      </mesh>

      {/* Recessed Silver (#cfd6df) Flanking Bays */}
      {[-w * 0.18, w * 0.18].map((bx, idx) => (
        <mesh key={idx} position={[bx, h * 0.5, halfD - 0.08]}>
          <boxGeometry args={[w * 0.11, h * 0.92, 0.8]} />
          <meshStandardMaterial map={silverTex} roughness={0.52} metalness={0.38} />
        </mesh>
      ))}

      {/* Upper Mustard Crown Fascia bridging over the Central 2-Story Glass Entrance */}
      <mesh position={[0, h - 1.35, halfD + 0.3]}>
        <boxGeometry args={[w * 0.4, 2.3, 1.4]} />
        <meshStandardMaterial map={mustardTex} roughness={0.46} metalness={0.22} />
      </mesh>

      {/* Central Tall 2-Story Glazed Entrance Curtain Wall */}
      <mesh position={[0, (h - 2.4) * 0.5, halfD - 0.12]}>
        <boxGeometry args={[w * 0.3, h - 2.6, 0.25]} />
        <meshStandardMaterial
          color="#0f1b2c"
          emissive="#ffe2b8"
          emissiveIntensity={0.34}
          roughness={0.16}
          metalness={0.75}
        />
      </mesh>

      {/* Steel-and-Glass Entrance Canopy with Diagonal Tension Rods */}
      <group position={[0, 4.4, halfD + 2.2]}>
        <mesh>
          <boxGeometry args={[w * 0.3, 0.16, 4.2]} />
          <meshPhysicalMaterial
            color="#94a3b8"
            roughness={0.18}
            metalness={0.45}
            transparent
            opacity={0.72}
          />
        </mesh>
        <mesh position={[0, -0.1, 2.0]}>
          <boxGeometry args={[w * 0.305, 0.18, 0.2]} />
          <meshStandardMaterial color="#1f2937" metalness={0.8} roughness={0.35} />
        </mesh>
        {[-w * 0.11, -w * 0.04, w * 0.04, w * 0.11].map((rx, idx) => (
          <mesh key={idx} position={[rx, 1.9, -0.22]} rotation={[-0.62, 0, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 5.0, 6]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.25} />
          </mesh>
        ))}
        <pointLight position={[0, -0.8, 0.5]} intensity={14} distance={16} decay={1.8} color="#ffd89e" />
      </group>

      {/* Minimalist White Architectural Sculpture near Entrance */}
      <group position={[w * 0.2, 0, halfD + 3.1]}>
        <mesh position={[0, 0.35, 0]}>
          <boxGeometry args={[1.5, 0.7, 1.5]} />
          <meshStandardMaterial color="#334155" roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.85, 0]} rotation={[0.12, 0.4, 0.18]}>
          <octahedronGeometry args={[0.92, 0]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.35} metalness={0.18} />
        </mesh>
      </group>

      {/* Front Asphalt Parking Court + Thin Yellow Stall Markings (West Courtyard) */}
      <mesh position={[0, 0.18, halfD + 7.8]}>
        <boxGeometry args={[w * 0.92, 0.1, 11.2]} />
        <meshStandardMaterial color="#121721" roughness={0.92} metalness={0.05} />
      </mesh>
      <lineSegments geometry={parkingLinesGeo}>
        <lineBasicMaterial color="#ca9a24" transparent opacity={0.72} />
      </lineSegments>

      {/* Fan Palms (Palem Kipas) framing the West Front Facade of GSG */}
      {[-halfW + 2.8, -halfW * 0.42, halfW * 0.42, halfW - 2.8].map((px, idx) => (
        <group key={idx} position={[px, 0, halfD + 3.4]}>
          <mesh position={[0, 2.8, 0]}>
            <cylinderGeometry args={[0.14, 0.22, 5.6, 7]} />
            <meshStandardMaterial color="#3b332c" roughness={0.92} />
          </mesh>
          {[0, 0.78, 1.57, 2.35, 3.14, 3.92, 4.71, 5.5].map((ang, fIdx) => (
            <mesh
              key={fIdx}
              position={[Math.cos(ang) * 0.85, 5.65, Math.sin(ang) * 0.85]}
              rotation={[Math.sin(ang) * 0.45, -ang, -0.45]}
            >
              <circleGeometry args={[0.95, 7]} />
              <meshStandardMaterial
                color="#1b3e2e"
                roughness={0.85}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
