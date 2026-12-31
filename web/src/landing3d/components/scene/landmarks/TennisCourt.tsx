import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  COURTYARD_ORIGIN,
  COURTYARD_ROT_Y,
  TENNIS_COURT_LENGTH,
  TENNIS_COURT_WIDTH,
} from '../../../utils/courtyardLayout';
import {
  createChainLinkFenceTexture,
  createTennisCourtTexture,
} from '../../../utils/proceduralTextures';

// Positioned in the open central courtyard: south of Cafetaria, west of GSG,
// east of road way/547802067, north of Rektorat, using shared courtyard alignment.
const COURT_CENTER = COURTYARD_ORIGIN;
const COURT_ROT_Y = COURTYARD_ROT_Y;
const COURT_WIDTH = TENNIS_COURT_WIDTH;
const COURT_LENGTH = TENNIS_COURT_LENGTH;
const FENCE_HEIGHT = 3.5;

export function TennisCourt() {
  const fencePostRef = useRef<THREE.InstancedMesh>(null);

  const { courtTex, fenceTexLong, fenceTexShort, netTex, fencePosts } = useMemo(() => {
    const cTex = createTennisCourtTexture();
    const fLong = createChainLinkFenceTexture(16, 2);
    const fShort = createChainLinkFenceTexture(12, 2);
    const nTex = createChainLinkFenceTexture(18, 2);

    // Compute perimeter vertical steel fence posts every ~3.2m
    const posts: [number, number][] = [];
    const hw = COURT_WIDTH * 0.5;
    const hl = COURT_LENGTH * 0.5;
    const countX = 7;
    const countZ = 10;

    for (let i = 0; i <= countX; i += 1) {
      const x = -hw + (i / countX) * COURT_WIDTH;
      posts.push([x, -hl]);
      posts.push([x, hl]);
    }
    for (let j = 1; j < countZ; j += 1) {
      const z = -hl + (j / countZ) * COURT_LENGTH;
      posts.push([-hw, z]);
      posts.push([hw, z]);
    }

    return {
      courtTex: cTex,
      fenceTexLong: fLong,
      fenceTexShort: fShort,
      netTex: nTex,
      fencePosts: posts,
    };
  }, []);

  useEffect(() => {
    return () => {
      courtTex.dispose();
      fenceTexLong.dispose();
      fenceTexShort.dispose();
      netTex.dispose();
    };
  }, [courtTex, fenceTexLong, fenceTexShort, netTex]);

  useEffect(() => {
    if (!fencePostRef.current) return;
    const dummy = new THREE.Object3D();
    fencePosts.forEach(([px, pz], idx) => {
      dummy.position.set(px, 0.2 + FENCE_HEIGHT * 0.5, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      fencePostRef.current!.setMatrixAt(idx, dummy.matrix);
    });
    fencePostRef.current.instanceMatrix.needsUpdate = true;
  }, [fencePosts]);

  const hw = COURT_WIDTH * 0.5;
  const hl = COURT_LENGTH * 0.5;
  const netWidth = 12.6; // spans slightly outside doubles sidelines

  return (
    <group name="itenas-tennis-court" position={COURT_CENTER} rotation={[0, COURT_ROT_Y, 0]}>
      {/* Concrete Perimeter Base Plinth */}
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[COURT_WIDTH + 0.6, 0.2, COURT_LENGTH + 0.6]} />
        <meshStandardMaterial color="#2a313c" roughness={0.9} metalness={0.06} />
      </mesh>

      {/* Matte Dark Grey-Green Hard Court Surface (#2b3330) + Regulation White Lines */}
      <mesh position={[0, 0.215, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[COURT_WIDTH, COURT_LENGTH]} />
        <meshStandardMaterial map={courtTex} roughness={0.86} metalness={0.04} />
      </mesh>

      {/* ==================================================================== */}
      {/* CENTER NET + WHITE TOP TAPE + 2 STEEL POSTS                          */}
      {/* ==================================================================== */}
      <group position={[0, 0.22, 0]}>
        {/* Semi-transparent net mesh */}
        <mesh position={[0, 0.5, 0]}>
          <planeGeometry args={[netWidth, 0.96]} />
          <meshStandardMaterial
            map={netTex}
            transparent
            opacity={0.72}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        {/* Crisp white top net headband tape */}
        <mesh position={[0, 0.99, 0]}>
          <boxGeometry args={[netWidth, 0.08, 0.05]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.45} />
        </mesh>
        {/* Left & Right Net Posts */}
        {[-netWidth * 0.5, netWidth * 0.5].map((nx, idx) => (
          <mesh key={idx} position={[nx, 0.54, 0]}>
            <cylinderGeometry args={[0.06, 0.07, 1.08, 8]} />
            <meshStandardMaterial color="#1f2937" roughness={0.4} metalness={0.75} />
          </mesh>
        ))}
      </group>

      {/* ==================================================================== */}
      {/* WHITE-FRAMED TIERED UMPIRE CHAIR WITH SMALL CANOPY (East Sideline)   */}
      {/* ==================================================================== */}
      <group position={[netWidth * 0.5 + 1.55, 0.22, 0]}>
        {/* 4 White Structural Legs */}
        {[
          [-0.45, -0.45],
          [0.45, -0.45],
          [-0.45, 0.45],
          [0.45, 0.45],
        ].map(([lx, lz], idx) => (
          <mesh key={idx} position={[lx, 1.05, lz]}>
            <cylinderGeometry args={[0.035, 0.04, 2.1, 6]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.45} metalness={0.35} />
          </mesh>
        ))}
        {/* Ladder rungs on side */}
        {[0.45, 0.9, 1.35, 1.8].map((ry, idx) => (
          <mesh key={idx} position={[0, ry, 0.45]}>
            <boxGeometry args={[0.92, 0.05, 0.08]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
          </mesh>
        ))}
        {/* Elevated Umpire Seat & Backrest */}
        <mesh position={[0, 2.08, 0]}>
          <boxGeometry args={[0.96, 0.1, 0.96]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.45} />
        </mesh>
        <mesh position={[0.42, 2.45, 0]}>
          <boxGeometry args={[0.08, 0.72, 0.88]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
        </mesh>
        {/* Small Overhead Sunshade Canopy */}
        <mesh position={[0.42, 2.85, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.9, 6]} />
          <meshStandardMaterial color="#cbd5e1" />
        </mesh>
        <mesh position={[0.05, 3.28, 0]} rotation={[0, 0, -0.1]}>
          <boxGeometry args={[1.35, 0.08, 1.25]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.5} />
        </mesh>
      </group>

      {/* ==================================================================== */}
      {/* 3.5M CHAIN-LINK FENCE PERIMETER (Instanced Posts + Wire Alpha Mesh)  */}
      {/* ==================================================================== */}
      <instancedMesh ref={fencePostRef} args={[undefined, undefined, fencePosts.length]}>
        <cylinderGeometry args={[0.045, 0.055, FENCE_HEIGHT, 6]} />
        <meshStandardMaterial color="#384354" roughness={0.45} metalness={0.75} />
      </instancedMesh>

      {/* Top & Mid Horizontal Fence Rails */}
      {[FENCE_HEIGHT + 0.18, FENCE_HEIGHT * 0.52 + 0.2].map((ry, rIdx) => (
        <group key={rIdx}>
          <mesh position={[0, ry, -hl]}>
            <boxGeometry args={[COURT_WIDTH, 0.06, 0.06]} />
            <meshStandardMaterial color="#384354" metalness={0.7} roughness={0.45} />
          </mesh>
          <mesh position={[0, ry, hl]}>
            <boxGeometry args={[COURT_WIDTH, 0.06, 0.06]} />
            <meshStandardMaterial color="#384354" metalness={0.7} roughness={0.45} />
          </mesh>
          <mesh position={[-hw, ry, 0]}>
            <boxGeometry args={[0.06, 0.06, COURT_LENGTH]} />
            <meshStandardMaterial color="#384354" metalness={0.7} roughness={0.45} />
          </mesh>
          <mesh position={[hw, ry, 0]}>
            <boxGeometry args={[0.06, 0.06, COURT_LENGTH]} />
            <meshStandardMaterial color="#384354" metalness={0.7} roughness={0.45} />
          </mesh>
        </group>
      ))}

      {/* 4 Semi-Transparent Chain-Link Wire Mesh Fence Panels */}
      <mesh position={[0, 0.2 + FENCE_HEIGHT * 0.5, -hl]}>
        <planeGeometry args={[COURT_WIDTH, FENCE_HEIGHT]} />
        <meshStandardMaterial
          map={fenceTexShort}
          transparent
          opacity={0.55}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, 0.2 + FENCE_HEIGHT * 0.5, hl]}>
        <planeGeometry args={[COURT_WIDTH, FENCE_HEIGHT]} />
        <meshStandardMaterial
          map={fenceTexShort}
          transparent
          opacity={0.55}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[-hw, 0.2 + FENCE_HEIGHT * 0.5, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[COURT_LENGTH, FENCE_HEIGHT]} />
        <meshStandardMaterial
          map={fenceTexLong}
          transparent
          opacity={0.55}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[hw, 0.2 + FENCE_HEIGHT * 0.5, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[COURT_LENGTH, FENCE_HEIGHT]} />
        <meshStandardMaterial
          map={fenceTexLong}
          transparent
          opacity={0.55}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* ==================================================================== */}
      {/* 4 TALL CORNER COURT FLOODLIGHT POLES (Cool-White Illumination)       */}
      {/* ==================================================================== */}
      {[
        [-hw - 0.35, -hl - 0.35],
        [hw + 0.35, -hl - 0.35],
        [-hw - 0.35, hl + 0.35],
        [hw + 0.35, hl + 0.35],
      ].map(([fx, fz], idx) => {
        const yaw = Math.atan2(-fx, -fz);
        return (
          <group key={idx} position={[fx, 0, fz]} rotation={[0, yaw, 0]}>
            <mesh position={[0, 4.2, 0]}>
              <cylinderGeometry args={[0.09, 0.14, 8.4, 8]} />
              <meshStandardMaterial color="#273142" roughness={0.45} metalness={0.78} />
            </mesh>
            {/* Crossbar & dual LED floodlight fixtures */}
            <mesh position={[0, 8.35, 0.25]} rotation={[0.42, 0, 0]}>
              <boxGeometry args={[1.1, 0.24, 0.32]} />
              <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.4} />
            </mesh>
            <mesh position={[0, 8.22, 0.36]}>
              <boxGeometry args={[0.92, 0.12, 0.14]} />
              <meshBasicMaterial color={[2.1, 2.3, 2.6]} toneMapped={false} />
            </mesh>
          </group>
        );
      })}

      {/* Soft cool-white court area fill lights */}
      <pointLight position={[0, 7.6, -7]} intensity={16} distance={28} decay={1.8} color="#dbeafe" />
      <pointLight position={[0, 7.6, 7]} intensity={16} distance={28} decay={1.8} color="#dbeafe" />
    </group>
  );
}
