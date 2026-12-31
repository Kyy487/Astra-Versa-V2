import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export interface AstraVersaDroneProps {
  /** Scale multiplier (default 1.0 ~= 1.35m motor-to-motor tactical visibility scale) */
  scale?: number;
  /** Whether drone rotors & strobe should animate */
  active?: boolean;
}

function createPropBlurTexture(): THREE.CanvasTexture {
  const S = 128;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;
  const c = S * 0.5;

  ctx.clearRect(0, 0, S, S);

  // Translucent swept-disc motion blur
  const radial = ctx.createRadialGradient(c, c, 6, c, c, c - 4);
  radial.addColorStop(0, 'rgba(203, 213, 225, 0.35)');
  radial.addColorStop(0.55, 'rgba(148, 163, 184, 0.22)');
  radial.addColorStop(0.86, 'rgba(245, 158, 11, 0.32)');
  radial.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = radial;
  ctx.beginPath();
  ctx.arc(c, c, c - 4, 0, Math.PI * 2);
  ctx.fill();

  // Two blurred opposing rotor streaks so rotation reads visibly at 60 FPS
  ctx.save();
  ctx.translate(c, c);
  for (let i = 0; i < 2; i += 1) {
    ctx.rotate(Math.PI);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, c - 6, -0.24, 0.24);
    ctx.closePath();
    ctx.fillStyle = 'rgba(226, 232, 240, 0.34)';
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Local coordinate convention: +Z = forward nose, +Y = up, +X = port (left), -X = starboard (right)
const MOTOR_TIPS: { pos: [number, number, number]; isLeft: boolean; spinDir: 1 | -1 }[] = [
  { pos: [0.56, 0.06, 0.56], isLeft: true, spinDir: 1 }, // Front-Left (Port -> RED LED)
  { pos: [-0.56, 0.06, 0.56], isLeft: false, spinDir: -1 }, // Front-Right (Starboard -> GREEN LED)
  { pos: [0.56, 0.06, -0.56], isLeft: true, spinDir: -1 }, // Rear-Left (Port -> RED LED)
  { pos: [-0.56, 0.06, -0.56], isLeft: false, spinDir: 1 }, // Rear-Right (Starboard -> GREEN LED)
];

/**
 * Modular, self-contained low-poly carbon quadcopter (Astra Versa UAV).
 * Designed for easy drop-in upgrade when precision Act 3 assets arrive without touching Act 4 route logic.
 * Strictly ZERO dynamic lights (emissive navigation LEDs + strobe only).
 */
export function AstraVersaDrone({ scale = 1.45, active = true }: AstraVersaDroneProps) {
  const rotorRefs = useRef<(THREE.Mesh | null)[]>([]);
  const strobeMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const strobeClockRef = useRef(0);

  const propTex = useMemo(() => createPropBlurTexture(), []);

  useEffect(() => {
    return () => {
      propTex.dispose();
    };
  }, [propTex]);

  useFrame((_, delta) => {
    if (!active) return;
    const dt = Math.min(delta, 0.08);
    strobeClockRef.current += dt;

    // Spin 4 propeller motion-blur discs rapidly in opposing pairs
    for (let i = 0; i < MOTOR_TIPS.length; i += 1) {
      const disc = rotorRefs.current[i];
      if (disc) {
        disc.rotation.z += dt * 34 * MOTOR_TIPS[i].spinDir;
      }
    }

    // Slow rhythmic white-amber rear aviation strobe (zero pointLight)
    if (strobeMatRef.current) {
      const phase = strobeClockRef.current % 1.15;
      const isFlash = phase < 0.1 || (phase > 0.18 && phase < 0.25);
      strobeMatRef.current.color.setRGB(
        isFlash ? 3.2 : 0.45,
        isFlash ? 2.4 : 0.28,
        isFlash ? 1.4 : 0.12
      );
    }
  });

  return (
    <group name="astra-versa-modular-drone" scale={scale}>
      {/* Sleek Matte Dark Carbon Center Fuselage (#181b20) */}
      <mesh position={[0, 0.04, 0]}>
        <boxGeometry args={[0.38, 0.11, 0.56]} />
        <meshStandardMaterial color="#181b20" roughness={0.46} metalness={0.62} />
      </mesh>
      {/* Upper tapered avionics shroud */}
      <mesh position={[0, 0.12, -0.02]}>
        <boxGeometry args={[0.26, 0.07, 0.38]} />
        <meshStandardMaterial color="#232832" roughness={0.42} metalness={0.58} />
      </mesh>
      {/* Forward nose camera / optical gimbal pod (+Z) */}
      <mesh position={[0, -0.01, 0.31]}>
        <boxGeometry args={[0.14, 0.1, 0.1]} />
        <meshStandardMaterial color="#11151c" roughness={0.35} metalness={0.72} />
      </mesh>
      <mesh position={[0, -0.01, 0.365]}>
        <circleGeometry args={[0.032, 12]} />
        <meshBasicMaterial color={[0.6, 2.0, 2.5]} toneMapped={false} />
      </mesh>

      {/* Top GPS Mast & Circular GNSS Puck */}
      <mesh position={[0, 0.26, -0.1]}>
        <cylinderGeometry args={[0.012, 0.014, 0.22, 6]} />
        <meshStandardMaterial color="#475569" roughness={0.38} metalness={0.78} />
      </mesh>
      <mesh position={[0, 0.38, -0.1]}>
        <cylinderGeometry args={[0.055, 0.058, 0.028, 14]} />
        <meshStandardMaterial color="#1e2532" roughness={0.42} metalness={0.5} />
      </mesh>

      {/* Small White Payload / Seed-Dropper Module slung cleanly under belly */}
      <mesh position={[0, -0.1, 0.02]}>
        <boxGeometry args={[0.24, 0.13, 0.28]} />
        <meshStandardMaterial color="#eef2f6" roughness={0.48} metalness={0.08} />
      </mesh>
      {/* Orange tactical latch accent stripe on payload box */}
      <mesh position={[0, -0.1, 0.165]}>
        <boxGeometry args={[0.18, 0.028, 0.012]} />
        <meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={0.4} />
      </mesh>

      {/* Twin Carbon Landing Skids */}
      {[-0.22, 0.22].map((sx, idx) => (
        <group key={`skid-${idx}`} position={[sx, -0.25, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.016, 0.016, 0.62, 8]} />
            <meshStandardMaterial color="#141820" roughness={0.44} metalness={0.68} />
          </mesh>
          {[-0.16, 0.16].map((sz, sIdx) => (
            <mesh
              key={sIdx}
              position={[sx > 0 ? -0.04 : 0.04, 0.12, sz]}
              rotation={[0, 0, sx > 0 ? 0.3 : -0.3]}
            >
              <cylinderGeometry args={[0.013, 0.013, 0.26, 6]} />
              <meshStandardMaterial color="#1f2530" roughness={0.46} metalness={0.65} />
            </mesh>
          ))}
        </group>
      ))}

      {/* 4 Diagonal Carbon X-Frame Arms */}
      {[Math.PI / 4, -Math.PI / 4].map((rot, idx) => (
        <mesh key={`arm-${idx}`} position={[0, 0.045, 0]} rotation={[0, rot, 0]}>
          <boxGeometry args={[1.64, 0.036, 0.056]} />
          <meshStandardMaterial color="#1a1f28" roughness={0.42} metalness={0.68} />
        </mesh>
      ))}

      {/* 4 Brushless Motors, Spinning Translucent Propeller Blur Discs & Port/Starboard Nav LEDs */}
      {MOTOR_TIPS.map((m, idx) => (
        <group key={`motor-${idx}`} position={m.pos}>
          {/* Brushless motor bell */}
          <mesh>
            <cylinderGeometry args={[0.055, 0.06, 0.075, 12]} />
            <meshStandardMaterial color="#334155" roughness={0.32} metalness={0.84} />
          </mesh>
          {/* Central spinner nut */}
          <mesh position={[0, 0.055, 0]}>
            <coneGeometry args={[0.024, 0.04, 8]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
          </mesh>
          {/* Translucent spinning propeller blur disc (CircleGeometry) */}
          <mesh
            ref={(el) => {
              rotorRefs.current[idx] = el;
            }}
            position={[0, 0.052, 0]}
            rotation={[-Math.PI / 2, 0, idx * 0.9]}
          >
            <circleGeometry args={[0.36, 24]} />
            <meshBasicMaterial
              map={propTex}
              transparent
              opacity={0.72}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Sharp Emissive Navigation LEDs: RED on Left (+X), GREEN on Right (-X) */}
          <mesh position={[0, -0.04, 0]}>
            <sphereGeometry args={[0.03, 8, 8]} />
            <meshBasicMaterial
              color={m.isLeft ? [2.8, 0.25, 0.2] : [0.2, 2.7, 0.5]}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Rear Slow-Blinking White/Amber Anti-Collision Strobe (-Z tail) */}
      <mesh position={[0, 0.08, -0.3]}>
        <sphereGeometry args={[0.04, 10, 10]} />
        <meshBasicMaterial ref={strobeMatRef} color={[2.8, 2.1, 1.2]} toneMapped={false} />
      </mesh>
    </group>
  );
}
