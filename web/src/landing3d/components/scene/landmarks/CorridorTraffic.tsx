import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useMissionStore } from '../../../store/useMissionStore';
import { createHeadlightConeTexture } from '../../../utils/shophouseTextures';

interface Props {
  path: [number, number, number][];
}

interface VehicleSlot {
  id: string;
  kind: 'car' | 'moto';
  dir: 1 | -1; // +1 = Eastbound (North left-hand lanes), -1 = Westbound (South left-hand lanes)
  laneOffsetNorth: number; // +m toward North (Itenas side), -m toward South (shophouse side)
  speed: number; // Relaxed m/s (6.4 - 7.8 m/s), matched per lane so zero overlaps occur
  initialFrac: number; // 0..1 generous spacing along corridor
  bodyColor: string;
  isSuv?: boolean;
}

// Indonesian Left-Hand Traffic (Lajur Kiri):
//   Eastbound (+1) drives on NORTH lanes (+2.1m inner, +5.0m outer)
//   Westbound (-1) drives on SOUTH lanes (-2.1m inner, -5.0m outer)
// 6 relaxed cars (3 per direction) + 4 relaxed motorcycles (2 per direction), spaced 65m-200m apart.
const VEHICLES: VehicleSlot[] = [
  // Eastbound Inner Lane (+2.1m North, 7.8 m/s -> 2 cars ~210m apart)
  { id: 'car-e1', kind: 'car', dir: 1, laneOffsetNorth: 2.1, speed: 7.8, initialFrac: 0.14, bodyColor: '#d8dde4' },
  { id: 'car-e2', kind: 'car', dir: 1, laneOffsetNorth: 2.1, speed: 7.8, initialFrac: 0.64, bodyColor: '#3b424d', isSuv: true },
  // Eastbound Outer Lane (+5.0m North, 6.6 m/s -> 1 car + 2 motos ~140m apart)
  { id: 'car-e3', kind: 'car', dir: 1, laneOffsetNorth: 5.0, speed: 6.6, initialFrac: 0.32, bodyColor: '#9ca6b3' },
  { id: 'moto-e1', kind: 'moto', dir: 1, laneOffsetNorth: 5.15, speed: 6.6, initialFrac: 0.02, bodyColor: '#1f2530' },
  { id: 'moto-e2', kind: 'moto', dir: 1, laneOffsetNorth: 5.15, speed: 6.6, initialFrac: 0.68, bodyColor: '#7c2d2d' },

  // Westbound Inner Lane (-2.1m South, 7.6 m/s -> 2 cars ~210m apart)
  { id: 'car-w1', kind: 'car', dir: -1, laneOffsetNorth: -2.1, speed: 7.6, initialFrac: 0.28, bodyColor: '#1b2029', isSuv: true },
  { id: 'car-w2', kind: 'car', dir: -1, laneOffsetNorth: -2.1, speed: 7.6, initialFrac: 0.78, bodyColor: '#63242b' },
  // Westbound Outer Lane (-5.0m South, 6.4 m/s -> 1 car + 2 motos ~140m apart)
  { id: 'car-w3', kind: 'car', dir: -1, laneOffsetNorth: -5.0, speed: 6.4, initialFrac: 0.52, bodyColor: '#cbd5e1' },
  { id: 'moto-w1', kind: 'moto', dir: -1, laneOffsetNorth: -5.15, speed: 6.4, initialFrac: 0.18, bodyColor: '#252c38' },
  { id: 'moto-w2', kind: 'moto', dir: -1, laneOffsetNorth: -5.15, speed: 6.4, initialFrac: 0.86, bodyColor: '#475569' },
];

interface PathSegment {
  ax: number;
  az: number;
  dx: number;
  dz: number;
  len: number;
  tx: number;
  tz: number;
  nx: number; // North normal (+tz, -tx)
  nz: number;
  startDist: number;
  endDist: number;
}

/**
 * Lightweight, relaxed two-way Indonesian left-hand traffic along Jl. PH. H. Mustofa:
 * - Zero dynamic pointLights/spotLights (emissive headlamps/taillamps + soft asphalt beam plane)
 * - Immediately pauses & hides once scrollProgress >= 0.19 (Act 2 Lab I-Will Interior active)
 */
export function CorridorTraffic({ path }: Props) {
  const rootRef = useRef<THREE.Group>(null);
  const vehicleRefs = useRef<(THREE.Group | null)[]>([]);
  const distsRef = useRef<number[]>([]);

  const beamTex = useMemo(() => createHeadlightConeTexture(), []);

  useEffect(() => {
    return () => {
      beamTex.dispose();
    };
  }, [beamTex]);

  // Build cumulative arc-length segments covering the visible corridor (-235 <= x <= 165)
  const route = useMemo(() => {
    const pts = path.filter(([x]) => x >= -240 && x <= 185);
    const segments: PathSegment[] = [];
    let totalLen = 0;

    for (let i = 0; i < pts.length - 1; i += 1) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b[0] - a[0];
      const dz = b[2] - a[2];
      const len = Math.hypot(dx, dz);
      if (len < 0.25) continue;
      const tx = dx / len;
      const tz = dz / len;
      segments.push({
        ax: a[0],
        az: a[2],
        dx,
        dz,
        len,
        tx,
        tz,
        nx: tz,
        nz: -tx,
        startDist: totalLen,
        endDist: totalLen + len,
      });
      totalLen += len;
    }

    return { segments, totalLen };
  }, [path]);

  // Seed initial distances whenever route is ready
  useEffect(() => {
    if (route.totalLen <= 0) return;
    distsRef.current = VEHICLES.map((v) => v.initialFrac * route.totalLen);
  }, [route.totalLen]);

  useFrame((_, delta) => {
    if (!rootRef.current || route.totalLen <= 0 || route.segments.length === 0) return;

    const prog = useMissionStore.getState().scrollProgress;
    // Halt ALL outdoor traffic updates & hide group as soon as Lab I-Will Interior activates (>= 0.19)
    if (prog >= 0.19) {
      rootRef.current.visible = false;
      return;
    }
    rootRef.current.visible = true;

    const dt = Math.min(delta, 0.08);
    const { segments, totalLen } = route;

    if (distsRef.current.length !== VEHICLES.length) {
      distsRef.current = VEHICLES.map((v) => v.initialFrac * totalLen);
    }

    for (let i = 0; i < VEHICLES.length; i += 1) {
      const v = VEHICLES[i];
      let d = distsRef.current[i] + v.dir * v.speed * dt;
      if (d > totalLen) d -= totalLen;
      if (d < 0) d += totalLen;
      distsRef.current[i] = d;

      const grp = vehicleRefs.current[i];
      if (!grp) continue;

      // Locate active segment
      let seg = segments[segments.length - 1];
      for (let s = 0; s < segments.length; s += 1) {
        if (d <= segments[s].endDist) {
          seg = segments[s];
          break;
        }
      }

      const t = (d - seg.startDist) / seg.len;
      const cx = seg.ax + seg.dx * t + seg.nx * v.laneOffsetNorth;
      const cz = seg.az + seg.dz * t + seg.nz * v.laneOffsetNorth;
      const headingX = seg.tx * v.dir;
      const headingZ = seg.tz * v.dir;

      grp.position.set(cx, 0.02, cz);
      grp.rotation.set(0, Math.atan2(headingX, headingZ), 0);
    }
  });

  if (route.totalLen <= 0) return null;

  return (
    <group ref={rootRef} name="corridor-relaxed-traffic">
      {VEHICLES.map((v, idx) =>
        v.kind === 'car' ? (
          <group
            key={v.id}
            ref={(el) => {
              vehicleRefs.current[idx] = el;
            }}
          >
            {/* Low-poly Car Lower Chassis (local +Z = front) */}
            <mesh position={[0, 0.52, 0]}>
              <boxGeometry args={[1.76, 0.56, v.isSuv ? 4.35 : 4.15]} />
              <meshStandardMaterial color={v.bodyColor} roughness={0.42} metalness={0.38} />
            </mesh>
            {/* Dark Tinted Upper Cabin */}
            <mesh position={[0, v.isSuv ? 1.06 : 0.98, -0.22]}>
              <boxGeometry args={[1.48, v.isSuv ? 0.56 : 0.46, v.isSuv ? 2.4 : 2.05]} />
              <meshStandardMaterial color="#141a24" roughness={0.28} metalness={0.55} />
            </mesh>
            {/* 4 Wheels */}
            {[
              [-0.86, 1.28],
              [0.86, 1.28],
              [-0.86, -1.28],
              [0.86, -1.28],
            ].map(([wx, wz], wIdx) => (
              <mesh key={wIdx} position={[wx, 0.29, wz]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.29, 0.29, 0.18, 10]} />
                <meshStandardMaterial color="#12151b" roughness={0.9} />
              </mesh>
            ))}
            {/* Warm-White Emissive Headlights (Zero pointLights) */}
            {[-0.6, 0.6].map((hx, hIdx) => (
              <mesh key={`hl-${hIdx}`} position={[hx, 0.56, v.isSuv ? 2.18 : 2.08]}>
                <boxGeometry args={[0.3, 0.14, 0.04]} />
                <meshStandardMaterial
                  color="#fff7e0"
                  emissive="#fff2cc"
                  emissiveIntensity={1.65}
                  toneMapped={false}
                />
              </mesh>
            ))}
            {/* Soft Red Emissive Taillights */}
            {[-0.6, 0.6].map((tx, tIdx) => (
              <mesh key={`tl-${tIdx}`} position={[tx, 0.58, v.isSuv ? -2.18 : -2.08]}>
                <boxGeometry args={[0.32, 0.12, 0.04]} />
                <meshStandardMaterial
                  color="#ef4444"
                  emissive="#ef4444"
                  emissiveIntensity={1.45}
                  toneMapped={false}
                />
              </mesh>
            ))}
            {/* Subtle Forward Asphalt Headlight Beam Plane (transparent, zero dynamic light) */}
            <mesh position={[0, 0.015, 5.1]} rotation={[-Math.PI / 2, 0, Math.PI]}>
              <planeGeometry args={[2.8, 6.0]} />
              <meshBasicMaterial
                map={beamTex}
                color="#fff1cc"
                transparent
                opacity={0.19}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
          </group>
        ) : (
          <group
            key={v.id}
            ref={(el) => {
              vehicleRefs.current[idx] = el;
            }}
          >
            {/* Compact Commuter Motorcycle / Scooter Silhouette */}
            <mesh position={[0, 0.54, 0]}>
              <boxGeometry args={[0.42, 0.44, 1.72]} />
              <meshStandardMaterial color={v.bodyColor} roughness={0.48} metalness={0.3} />
            </mesh>
            {/* Rider & Helmet Silhouette */}
            <mesh position={[0, 1.04, -0.14]}>
              <boxGeometry args={[0.38, 0.56, 0.34]} />
              <meshStandardMaterial color="#1c222d" roughness={0.85} />
            </mesh>
            <mesh position={[0, 1.44, -0.1]}>
              <sphereGeometry args={[0.16, 8, 8]} />
              <meshStandardMaterial color="#2a3240" roughness={0.45} />
            </mesh>
            {/* 2 Wheels */}
            {[-0.58, 0.58].map((wz, wIdx) => (
              <mesh key={wIdx} position={[0, 0.26, wz]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.26, 0.26, 0.12, 8]} />
                <meshStandardMaterial color="#12151b" roughness={0.9} />
              </mesh>
            ))}
            {/* Emissive Headlamp + Taillamp */}
            <mesh position={[0, 0.78, 0.87]}>
              <boxGeometry args={[0.16, 0.12, 0.04]} />
              <meshStandardMaterial
                color="#fff7e0"
                emissive="#fff2cc"
                emissiveIntensity={1.6}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[0, 0.66, -0.87]}>
              <boxGeometry args={[0.14, 0.08, 0.04]} />
              <meshStandardMaterial
                color="#ef4444"
                emissive="#ef4444"
                emissiveIntensity={1.4}
                toneMapped={false}
              />
            </mesh>
            {/* Narrow Forward Headlight Beam Plane */}
            <mesh position={[0, 0.015, 3.2]} rotation={[-Math.PI / 2, 0, Math.PI]}>
              <planeGeometry args={[1.35, 4.2]} />
              <meshBasicMaterial
                map={beamTex}
                color="#fff1cc"
                transparent
                opacity={0.16}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
          </group>
        )
      )}
    </group>
  );
}
