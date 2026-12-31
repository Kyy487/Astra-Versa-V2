import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface SetProps {
  positions: [number, number][];
  y?: number;
}

/** Instanced orange traffic cones (base + cone + white reflective band), 3 draw calls total. */
export function TrafficConeSet({ positions, y = 0 }: SetProps) {
  const baseRef = useRef<THREE.InstancedMesh>(null);
  const coneRef = useRef<THREE.InstancedMesh>(null);
  const bandRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    if (!baseRef.current || !coneRef.current || !bandRef.current) return;
    const dummy = new THREE.Object3D();
    positions.forEach(([x, z], idx) => {
      dummy.position.set(x, y + 0.025, z);
      dummy.updateMatrix();
      baseRef.current!.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(x, y + 0.37, z);
      dummy.updateMatrix();
      coneRef.current!.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(x, y + 0.4, z);
      dummy.updateMatrix();
      bandRef.current!.setMatrixAt(idx, dummy.matrix);
    });
    baseRef.current.instanceMatrix.needsUpdate = true;
    coneRef.current.instanceMatrix.needsUpdate = true;
    bandRef.current.instanceMatrix.needsUpdate = true;
  }, [positions, y]);

  if (positions.length === 0) return null;
  const n = positions.length;

  return (
    <group name="traffic-cones">
      <instancedMesh ref={baseRef} args={[undefined, undefined, n]}>
        <boxGeometry args={[0.42, 0.05, 0.42]} />
        <meshStandardMaterial color="#1f2937" roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={coneRef} args={[undefined, undefined, n]}>
        <coneGeometry args={[0.17, 0.68, 12]} />
        <meshStandardMaterial
          color="#f97316"
          emissive="#f97316"
          emissiveIntensity={0.2}
          roughness={0.55}
        />
      </instancedMesh>
      <instancedMesh ref={bandRef} args={[undefined, undefined, n]}>
        <cylinderGeometry args={[0.074, 0.094, 0.12, 12]} />
        <meshStandardMaterial
          color="#f1f5f9"
          emissive="#f1f5f9"
          emissiveIntensity={0.28}
          roughness={0.4}
        />
      </instancedMesh>
    </group>
  );
}

/** Instanced orange flexible delineator posts with two white reflective bands. */
export function DelineatorSet({ positions, y = 0 }: SetProps) {
  const baseRef = useRef<THREE.InstancedMesh>(null);
  const postRef = useRef<THREE.InstancedMesh>(null);
  const bandRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    if (!baseRef.current || !postRef.current || !bandRef.current) return;
    const dummy = new THREE.Object3D();
    positions.forEach(([x, z], idx) => {
      dummy.position.set(x, y + 0.03, z);
      dummy.updateMatrix();
      baseRef.current!.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(x, y + 0.56, z);
      dummy.updateMatrix();
      postRef.current!.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(x, y + 0.78, z);
      dummy.updateMatrix();
      bandRef.current!.setMatrixAt(idx * 2, dummy.matrix);
      dummy.position.set(x, y + 0.92, z);
      dummy.updateMatrix();
      bandRef.current!.setMatrixAt(idx * 2 + 1, dummy.matrix);
    });
    baseRef.current.instanceMatrix.needsUpdate = true;
    postRef.current.instanceMatrix.needsUpdate = true;
    bandRef.current.instanceMatrix.needsUpdate = true;
  }, [positions, y]);

  if (positions.length === 0) return null;
  const n = positions.length;

  return (
    <group name="delineators">
      <instancedMesh ref={baseRef} args={[undefined, undefined, n]}>
        <cylinderGeometry args={[0.19, 0.21, 0.06, 12]} />
        <meshStandardMaterial color="#111827" roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={postRef} args={[undefined, undefined, n]}>
        <cylinderGeometry args={[0.055, 0.065, 1.0, 10]} />
        <meshStandardMaterial
          color="#f97316"
          emissive="#f97316"
          emissiveIntensity={0.2}
          roughness={0.5}
        />
      </instancedMesh>
      <instancedMesh ref={bandRef} args={[undefined, undefined, n * 2]}>
        <cylinderGeometry args={[0.062, 0.062, 0.07, 10]} />
        <meshStandardMaterial
          color="#f8fafc"
          emissive="#f8fafc"
          emissiveIntensity={0.35}
          roughness={0.35}
        />
      </instancedMesh>
    </group>
  );
}
