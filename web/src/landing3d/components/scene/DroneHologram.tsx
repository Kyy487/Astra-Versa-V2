import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { DRONE_HOTSPOTS, type DroneHotspot } from '../../data/content';
import { useMissionStore } from '../../store/useMissionStore';
import { playHotspotBlip } from '../../utils/tacticalAudio';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const MOTOR_OFFSETS: [number, number, number][] = [
  [5.4, 0.36, 5.4],   // Front-Right (starboard -> GREEN nav LED)
  [-5.4, 0.36, 5.4],  // Front-Left (port -> RED nav LED)
  [5.4, 0.36, -5.4],  // Rear-Right (starboard -> GREEN nav LED)
  [-5.4, 0.36, -5.4], // Rear-Left (port -> RED nav LED)
];

const SEED_CHAMBER_ANGLES = [0, 1, 2, 3, 4, 5].map((i) => (i * Math.PI * 2) / 6);

export function DroneHologram() {
  const labCenter = useMissionStore((s) => s.labCenter);
  const activeAct = useMissionStore((s) => s.activeAct);
  const selectedHotspotId = useMissionStore((s) => s.selectedHotspotId);
  const selectedMemberId = useMissionStore((s) => s.selectedMemberId);
  const setSelectedHotspotId = useMissionStore((s) => s.setSelectedHotspotId);

  const containerRef = useRef<THREE.Group>(null);
  const spinGroupRef = useRef<THREE.Group>(null);
  const rotorRefs = useRef<(THREE.Group | null)[]>([null, null, null, null]);
  const dropperDrumRef = useRef<THREE.Group>(null);
  const reticleRingRef = useRef<THREE.Mesh>(null);
  const strobeMeshRef = useRef<THREE.Mesh>(null);
  const yawRef = useRef(0.32);
  const hoverClockRef = useRef(0);

  const geos = useMemo(() => {
    const lowerDeck = new THREE.CylinderGeometry(2.15, 2.4, 0.28, 8);
    const upperCanopy = new THREE.CylinderGeometry(1.55, 2.08, 0.44, 8);
    const arm = new THREE.BoxGeometry(15.4, 0.22, 0.36);
    const crossBrace = new THREE.BoxGeometry(4.8, 0.14, 0.2);
    const batteryPack = new THREE.BoxGeometry(1.65, 0.62, 2.55);
    const fcStack = new THREE.BoxGeometry(1.72, 0.42, 1.72);
    const dropperDrum = new THREE.CylinderGeometry(1.04, 0.94, 1.32, 16);
    const motorBell = new THREE.CylinderGeometry(0.55, 0.59, 0.62, 18);
    const gpsPuck = new THREE.CylinderGeometry(0.42, 0.44, 0.18, 12);

    return {
      lowerDeck,
      lowerDeckEdges: new THREE.EdgesGeometry(lowerDeck, 18),
      upperCanopy,
      upperCanopyEdges: new THREE.EdgesGeometry(upperCanopy, 18),
      arm,
      crossBrace,
      batteryPack,
      fcStack,
      dropperDrum,
      motorBell,
      gpsPuck,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [geos]);

  const handleSelectHotspot = (id: DroneHotspot['id']) => {
    setSelectedHotspotId(id);
    playHotspotBlip();
  };

  useFrame((_, delta) => {
    if (!containerRef.current || !spinGroupRef.current) return;

    const clampedDelta = Math.min(delta, 0.08);
    const { scrollProgress } = useMissionStore.getState();

    // Synchronized with LabIWillInterior (<= 0.382) and Act 4 Campus Waypoint Mission (>= 0.58)
    const enter = smoothstep(0.376, 0.396, scrollProgress);
    const exit = 1 - smoothstep(0.568, 0.582, scrollProgress);
    const visibility = enter * exit;

    containerRef.current.visible = visibility > 0.01;
    if (!containerRef.current.visible) return;

    const scale = 0.44 + 0.56 * visibility;
    containerRef.current.scale.setScalar(scale);

    yawRef.current += clampedDelta * 0.2;
    hoverClockRef.current += clampedDelta;

    for (let i = 0; i < rotorRefs.current.length; i += 1) {
      const rotor = rotorRefs.current[i];
      if (rotor) {
        const dir = i % 2 === 0 ? 1 : -1;
        rotor.rotation.y += clampedDelta * 26 * dir;
      }
    }
    if (dropperDrumRef.current) {
      dropperDrumRef.current.rotation.y += clampedDelta * 0.55;
    }
    if (reticleRingRef.current) {
      reticleRingRef.current.rotation.z -= clampedDelta * 0.18;
    }

    // Organic UAV hover: smooth vertical bob + subtle pitch & roll micro-tilt
    const t = hoverClockRef.current;
    spinGroupRef.current.rotation.y = yawRef.current;
    spinGroupRef.current.rotation.x = Math.sin(t * 1.15) * 0.044;
    spinGroupRef.current.rotation.z = Math.cos(t * 0.92) * 0.052;
    spinGroupRef.current.position.y = Math.sin(t * 1.55) * 0.36 + Math.sin(t * 0.68) * 0.12;

    // Rear white aviation anti-collision strobe blinking sharply every 1.2s
    if (strobeMeshRef.current) {
      const cycle = t % 1.2;
      strobeMeshRef.current.visible = cycle < 0.085 || (cycle > 0.15 && cycle < 0.205);
    }
  });

  const showHtmlHotspots = activeAct === 2 && !selectedMemberId;
  const isFrameActive = selectedHotspotId === 'frame';
  const isFcActive = selectedHotspotId === 'fc';
  const isPayloadActive = selectedHotspotId === 'payload';
  const isTelemetryActive = selectedHotspotId === 'telemetry';

  return (
    <group
      ref={containerRef}
      position={[labCenter[0], 20, labCenter[2]]}
      visible={false}
      name="drone-studio-model"
    >
      {/* Studio Aerospace Rim Lighting Rig (white key-rim + cool-blue secondary rim + soft warm bottom fill) */}
      <pointLight position={[14, 14, 12]} intensity={95} distance={48} decay={1.6} color="#f8fafc" />
      <pointLight position={[-15, 10, -12]} intensity={85} distance={48} decay={1.6} color="#93c5fd" />
      <pointLight position={[0, -9, 10]} intensity={28} distance={35} decay={1.8} color="#fde68a" />

      {/* Minimalist calibration ring on matte deck beneath drone */}
      <mesh ref={reticleRingRef} position={[0, -5.0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[8.5, 8.64, 72]} />
        <meshBasicMaterial
          color="#475569"
          transparent
          opacity={0.48}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, -5.0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.35, 4.42, 48]} />
        <meshBasicMaterial color="#f59e0b" transparent opacity={0.38} side={THREE.DoubleSide} />
      </mesh>

      <group ref={spinGroupRef}>
        {/* 1. MATTE CARBON-FIBER X-FRAME CHASSIS */}
        <group>
          {/* Lower structural carbon plate */}
          <mesh position={[0, -0.1, 0]} geometry={geos.lowerDeck}>
            <meshStandardMaterial
              color="#141820"
              emissive={isFrameActive ? '#f59e0b' : '#000000'}
              emissiveIntensity={isFrameActive ? 0.55 : 0}
              roughness={0.4}
              metalness={0.75}
            />
          </mesh>
          <lineSegments position={[0, -0.1, 0]} geometry={geos.lowerDeckEdges}>
            <lineBasicMaterial
              color={isFrameActive ? '#f59e0b' : '#475569'}
              transparent
              opacity={isFrameActive ? 0.95 : 0.55}
            />
          </lineSegments>

          {/* Upper machined carbon canopy */}
          <mesh position={[0, 0.32, 0]} geometry={geos.upperCanopy}>
            <meshStandardMaterial
              color="#1a202c"
              emissive={isFrameActive ? '#f59e0b' : '#000000'}
              emissiveIntensity={isFrameActive ? 0.42 : 0}
              roughness={0.38}
              metalness={0.78}
            />
          </mesh>
          <lineSegments position={[0, 0.32, 0]} geometry={geos.upperCanopyEdges}>
            <lineBasicMaterial
              color={isFrameActive ? '#fbbf24' : '#64748b'}
              transparent
              opacity={0.62}
            />
          </lineSegments>

          {/* Top LiPo Battery Pack + Tactical Amber Charge Strip & Straps */}
          <group position={[0, 0.9, -0.25]}>
            <mesh geometry={geos.batteryPack}>
              <meshStandardMaterial color="#11151d" roughness={0.5} metalness={0.55} />
            </mesh>
            {/* Battery retention straps */}
            {[-0.65, 0.65].map((zOff, i) => (
              <mesh key={i} position={[0, 0.02, zOff]}>
                <boxGeometry args={[1.72, 0.66, 0.22]} />
                <meshStandardMaterial color="#273040" roughness={0.65} metalness={0.35} />
              </mesh>
            ))}
            {/* Subtle amber power status bar */}
            <mesh position={[0, 0.32, 0.95]}>
              <boxGeometry args={[0.72, 0.04, 0.1]} />
              <meshBasicMaterial color={[2.2, 1.45, 0.25]} toneMapped={false} />
            </mesh>
          </group>

          {/* Front 2-Axis Optical Gimbal Camera Module */}
          <group position={[0, -0.45, 2.45]}>
            {/* Machined aluminum gimbal yoke */}
            <mesh position={[0, 0.28, -0.15]}>
              <boxGeometry args={[0.92, 0.14, 0.58]} />
              <meshStandardMaterial color="#2c3545" roughness={0.32} metalness={0.85} />
            </mesh>
            <mesh position={[0, -0.05, 0]}>
              <boxGeometry args={[0.76, 0.62, 0.72]} />
              <meshStandardMaterial color="#181e28" roughness={0.42} metalness={0.72} />
            </mesh>
            {/* Cylindrical camera lens barrel */}
            <mesh position={[0, -0.05, 0.44]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.24, 0.28, 0.36, 18]} />
              <meshStandardMaterial color="#2c3545" roughness={0.28} metalness={0.88} />
            </mesh>
            {/* Optical coated lens glass element */}
            <mesh position={[0, -0.05, 0.63]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.19, 0.19, 0.04, 18]} />
              <meshPhysicalMaterial
                color="#0f2942"
                emissive="#1e3a5f"
                emissiveIntensity={0.45}
                roughness={0.08}
                metalness={0.9}
              />
            </mesh>
          </group>

          {/* Slim Carbon X-Frame Diagonal Arms */}
          {[Math.PI / 4, -Math.PI / 4].map((angle, idx) => (
            <group key={idx} rotation={[0, angle, 0]}>
              <mesh geometry={geos.arm}>
                <meshStandardMaterial
                  color="#141820"
                  emissive={isFrameActive ? '#f59e0b' : '#000000'}
                  emissiveIntensity={isFrameActive ? 0.78 : 0}
                  roughness={0.4}
                  metalness={0.75}
                />
              </mesh>
              <mesh position={[0, -0.16, 0]} geometry={geos.crossBrace}>
                <meshStandardMaterial color="#2c3545" roughness={0.34} metalness={0.85} />
              </mesh>
            </group>
          ))}

          {/* Matte Carbon & Dark Aluminum Landing Skids */}
          {[-2.5, 2.5].map((xPos, idx) => (
            <group key={idx} position={[xPos, -2.55, 0]}>
              <mesh>
                <boxGeometry args={[0.16, 0.16, 5.8]} />
                <meshStandardMaterial
                  color="#181e28"
                  emissive={isFrameActive ? '#f59e0b' : '#000000'}
                  emissiveIntensity={isFrameActive ? 0.65 : 0}
                  roughness={0.42}
                  metalness={0.74}
                />
              </mesh>
              <mesh position={[0, 1.18, 1.35]} rotation={[0, 0, xPos > 0 ? 0.3 : -0.3]}>
                <boxGeometry args={[0.12, 2.4, 0.12]} />
                <meshStandardMaterial color="#2c3545" roughness={0.34} metalness={0.84} />
              </mesh>
              <mesh position={[0, 1.18, -1.35]} rotation={[0, 0, xPos > 0 ? 0.3 : -0.3]}>
                <boxGeometry args={[0.12, 2.4, 0.12]} />
                <meshStandardMaterial color="#2c3545" roughness={0.34} metalness={0.84} />
              </mesh>
            </group>
          ))}

          {/* Rear White Anti-Collision Strobe LED (blinks every 1.2s) */}
          <mesh position={[0, 0.25, -2.45]}>
            <boxGeometry args={[0.32, 0.2, 0.3]} />
            <meshStandardMaterial color="#2c3545" roughness={0.35} metalness={0.8} />
          </mesh>
          <mesh ref={strobeMeshRef} position={[0, 0.25, -2.65]}>
            <sphereGeometry args={[0.2, 10, 10]} />
            <meshBasicMaterial color={[4.2, 4.3, 4.6]} toneMapped={false} />
          </mesh>
        </group>

        {/* 4 Machined Brushless Motor Bells + Nav LEDs (Red Left / Green Right) + Motion-Blur Propellers */}
        {MOTOR_OFFSETS.map(([mx, my, mz], idx) => {
          const isPortLeft = mx < 0;
          return (
            <group key={idx} position={[mx, my, mz]}>
              {/* Dark aluminum motor mount clamp */}
              <mesh position={[0, -0.3, 0]}>
                <cylinderGeometry args={[0.74, 0.68, 0.16, 16]} />
                <meshStandardMaterial color="#2c3545" roughness={0.32} metalness={0.86} />
              </mesh>
              {/* Machined motor bell */}
              <mesh geometry={geos.motorBell}>
                <meshStandardMaterial
                  color="#222a38"
                  emissive={isFrameActive ? '#f59e0b' : '#000000'}
                  emissiveIntensity={isFrameActive ? 0.6 : 0}
                  metalness={0.85}
                  roughness={0.3}
                />
              </mesh>
              {/* Brass stator coil hint ring */}
              <mesh position={[0, -0.05, 0]}>
                <cylinderGeometry args={[0.57, 0.57, 0.14, 18]} />
                <meshStandardMaterial color="#8c5a2b" metalness={0.85} roughness={0.35} />
              </mesh>

              {/* Aviation Navigation LED on arm tip: RED (port/left) / GREEN (starboard/right) */}
              <mesh position={[isPortLeft ? -0.68 : 0.68, -0.22, 0]}>
                <sphereGeometry args={[0.17, 10, 10]} />
                <meshBasicMaterial
                  color={isPortLeft ? [3.6, 0.22, 0.22] : [0.22, 3.4, 0.5]}
                  toneMapped={false}
                />
              </mesh>

              {/* Semi-transparent fast-spinning propeller blur disc */}
              <mesh position={[0, 0.42, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[2.68, 40]} />
                <meshBasicMaterial
                  color="#cbd5e1"
                  transparent
                  opacity={0.09}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
              <mesh position={[0, 0.43, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[2.56, 2.7, 48]} />
                <meshBasicMaterial
                  color="#94a3b8"
                  transparent
                  opacity={0.36}
                  side={THREE.DoubleSide}
                />
              </mesh>

              {/* Spinning carbon 2-blade propeller */}
              <group
                ref={(el) => {
                  rotorRefs.current[idx] = el;
                }}
                position={[0, 0.45, 0]}
              >
                <mesh>
                  <boxGeometry args={[5.15, 0.035, 0.24]} />
                  <meshStandardMaterial
                    color="#1a202c"
                    roughness={0.35}
                    metalness={0.75}
                    transparent
                    opacity={0.75}
                  />
                </mesh>
                <mesh rotation={[0, Math.PI / 2, 0]}>
                  <boxGeometry args={[4.4, 0.025, 0.11]} />
                  <meshBasicMaterial color="#cbd5e1" transparent opacity={0.18} />
                </mesh>
                <mesh>
                  <cylinderGeometry args={[0.2, 0.16, 0.18, 12]} />
                  <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.9} />
                </mesh>
              </group>
            </group>
          );
        })}

        {/* 2. FLIGHT CONTROLLER AVIONICS BAY (bright emissive amber/ice boost when HS-02 selected) */}
        <group position={[0, 0.56, 0.62]}>
          <mesh geometry={geos.fcStack}>
            <meshStandardMaterial
              color="#1c2433"
              emissive={isFcActive ? '#f59e0b' : '#1e293b'}
              emissiveIntensity={isFcActive ? 1.85 : 0.25}
              roughness={0.35}
              metalness={0.8}
            />
          </mesh>
          <mesh position={[0, 0.24, 0.45]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.24, 0.52, 3]} />
            <meshBasicMaterial
              color={isFcActive ? [2.8, 1.85, 0.35] : '#e2e8f0'}
              toneMapped={!isFcActive}
            />
          </mesh>
        </group>

        {/* 3. ROTARY SEED DROPPER PAYLOAD BAY (machined aluminum + amber highlight when HS-03 selected) */}
        <group position={[0, -1.25, 0]}>
          <mesh position={[0, 0.78, 0]}>
            <cylinderGeometry args={[1.18, 1.12, 0.22, 16]} />
            <meshStandardMaterial
              color="#2c3545"
              emissive={isPayloadActive ? '#f59e0b' : '#000000'}
              emissiveIntensity={isPayloadActive ? 0.7 : 0}
              metalness={0.85}
              roughness={0.32}
            />
          </mesh>

          <group ref={dropperDrumRef}>
            <mesh geometry={geos.dropperDrum}>
              <meshStandardMaterial
                color="#181f2c"
                emissive={isPayloadActive ? '#f59e0b' : '#000000'}
                emissiveIntensity={isPayloadActive ? 1.45 : 0}
                roughness={0.4}
                metalness={0.78}
              />
            </mesh>
            {SEED_CHAMBER_ANGLES.map((ang, i) => (
              <mesh
                key={i}
                position={[Math.cos(ang) * 0.76, -0.05, Math.sin(ang) * 0.76]}
              >
                <cylinderGeometry args={[0.17, 0.17, 1.02, 8]} />
                <meshStandardMaterial
                  color={isPayloadActive ? '#fbbf24' : '#3a4659'}
                  emissive={isPayloadActive ? '#f59e0b' : '#065f46'}
                  emissiveIntensity={isPayloadActive ? 1.6 : 0.35}
                  roughness={0.35}
                  metalness={0.65}
                />
              </mesh>
            ))}
          </group>

          {/* Lower drop chute & machined release ring */}
          <mesh position={[0, -0.86, 0]}>
            <torusGeometry args={[0.68, 0.075, 10, 28]} />
            <meshStandardMaterial
              color="#334155"
              emissive={isPayloadActive ? '#f59e0b' : '#475569'}
              emissiveIntensity={isPayloadActive ? 1.9 : 0.2}
              metalness={0.85}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[0.42, -0.92, 0]}>
            <cylinderGeometry args={[0.24, 0.2, 0.28, 12]} />
            <meshStandardMaterial color="#2c3545" metalness={0.85} roughness={0.32} />
          </mesh>
        </group>

        {/* 4. TELEMETRY & GNSS MAST (amber/ice emissive highlight when HS-04 selected) */}
        <group position={[-1.7, 1.45, -1.7]}>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.055, 0.075, 1.65, 8]} />
            <meshStandardMaterial
              color="#2c3545"
              emissive={isTelemetryActive ? '#f59e0b' : '#000000'}
              emissiveIntensity={isTelemetryActive ? 1.5 : 0}
              roughness={0.35}
              metalness={0.82}
            />
          </mesh>
          <mesh position={[0, 1.28, 0]} geometry={geos.gpsPuck}>
            <meshStandardMaterial
              color="#141820"
              emissive={isTelemetryActive ? '#f59e0b' : '#000000'}
              emissiveIntensity={isTelemetryActive ? 1.8 : 0}
              roughness={0.4}
              metalness={0.7}
            />
          </mesh>
          {isTelemetryActive && (
            <mesh position={[0, 1.45, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.65, 0.82, 24]} />
              <meshBasicMaterial
                color={[2.6, 1.75, 0.35]}
                toneMapped={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}
          <mesh position={[0.42, 0.65, -0.32]} rotation={[0.25, 0, -0.32]}>
            <cylinderGeometry args={[0.032, 0.032, 1.25, 6]} />
            <meshStandardMaterial
              color="#475569"
              emissive={isTelemetryActive ? '#f59e0b' : '#000000'}
              emissiveIntensity={isTelemetryActive ? 1.8 : 0}
              metalness={0.85}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[-0.38, 0.55, 0.25]} rotation={[-0.22, 0, 0.28]}>
            <cylinderGeometry args={[0.032, 0.032, 0.95, 6]} />
            <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.35} />
          </mesh>
        </group>

        {/* 4 Compact Numbered Circular Hotspot Pins (01-04); tooltip only for selected */}
        {DRONE_HOTSPOTS.map((hs: DroneHotspot) => {
          const isSelected = selectedHotspotId === hs.id;
          return (
            <group key={hs.id} position={hs.position}>
              <mesh
                onClick={(e) => {
                  e.stopPropagation();
                  handleSelectHotspot(hs.id);
                }}
              >
                <octahedronGeometry args={[isSelected ? 0.26 : 0.18, 0]} />
                <meshBasicMaterial
                  color={isSelected ? [2.6, 1.75, 0.35] : '#e2e8f0'}
                  toneMapped={!isSelected}
                />
              </mesh>

              {showHtmlHotspots && (
                <Html center zIndexRange={[10, 0]}>
                  <div className="relative flex items-center">
                    <button
                      type="button"
                      onClick={() => handleSelectHotspot(hs.id)}
                      aria-label={`Inspeksi ${hs.num}: ${hs.name}`}
                      aria-pressed={isSelected}
                      className={`font-hud flex h-7 w-7 items-center justify-center rounded-full border text-[10px] font-semibold tracking-tight transition-colors ${
                        isSelected
                          ? 'border-amber-400 bg-[#0c1018]/95 text-amber-300'
                          : 'border-slate-500/85 bg-[#07090e]/90 text-slate-200 hover:border-slate-200 hover:text-white'
                      }`}
                    >
                      {hs.num}
                    </button>

                    {isSelected && (
                      <span className="font-hud pointer-events-none ml-1.5 whitespace-nowrap border-l-2 border-amber-400 bg-[#07090e]/92 px-2 py-0.5 text-[10px] tracking-wider text-slate-100">
                        {hs.name}
                      </span>
                    )}
                  </div>
                </Html>
              )}
            </group>
          );
        })}
      </group>
    </group>
  );
}
