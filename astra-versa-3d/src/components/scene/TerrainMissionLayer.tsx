import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Grid } from '@react-three/drei';
import * as THREE from 'three';
import { useMissionStore } from '../../store/useMissionStore';

/**
 * Lightweight matte studio datum grid visible strictly during Act 3 (0.378 .. 0.582).
 * Legacy procedural GIS hill terrain is retired so Act 4 & Act 5 dedicate 100% GPU budget
 * to the real Kampus Itenas 3D exterior & WaypointMission at 60 FPS.
 */
export function TerrainMissionLayer() {
  const blueprintGroupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!blueprintGroupRef.current) return;
    const { scrollProgress: prog } = useMissionStore.getState();
    blueprintGroupRef.current.visible = prog >= 0.378 && prog < 0.582;
  });

  return (
    <group ref={blueprintGroupRef} position={[0, -0.08, 0]} visible={false}>
      <Grid
        args={[1400, 1400]}
        cellSize={20}
        cellThickness={0.45}
        cellColor="#131924"
        sectionSize={100}
        sectionThickness={0.85}
        sectionColor="#212b3d"
        fadeDistance={680}
        fadeStrength={1.5}
      />
    </group>
  );
}
