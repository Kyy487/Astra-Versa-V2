import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { useMissionStore } from '../../store/useMissionStore';
import {
  ACT4_START,
  resolveAct4WpIndex,
  sampleAct4Flight,
  type Act4FlightSample,
} from '../../utils/act4FlightRoute';
import { AstraVersaDrone } from './AstraVersaDrone';

const AMBER_COLOR = new THREE.Color(2.15, 1.38, 0.18);
const PASSED_CYAN = new THREE.Color(0.22, 1.95, 1.65);

/**
 * Act 4 Campus Waypoint Mission (scrollProgress 0.58 -> 0.80):
 *  - Renders glowing amber CatmullRomCurve3 flight trajectory tube
 *  - Renders 4 vertical glowing waypoint rings (WP-01..WP-04) that transition amber -> cyan/emerald when passed
 *  - Animates modular AstraVersaDrone along the spline with smooth damped auto-banking & forward pitch
 *  - Pulses concentric ground radar scan rings on Lapangan Basket during WP-04 stable hover
 *  - Strictly zero new dynamic pointLights/spotLights (emissive + transparent decals only)
 */
export function WaypointMission() {
  const { camera, size } = useThree();
  const route = useMissionStore((s) => s.act4Route);
  const activeAct = useMissionStore((s) => s.activeAct);
  const scrollProgress = useMissionStore((s) => s.scrollProgress);
  const selectedMemberId = useMissionStore((s) => s.selectedMemberId);

  const rootRef = useRef<THREE.Group>(null);
  const dronePivotRef = useRef<THREE.Group>(null);
  const droneBodyRef = useRef<THREE.Group>(null);
  const ringMatRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const innerRingMatRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const routeTubeMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const wpLabelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const radarRing1Ref = useRef<THREE.Mesh>(null);
  const radarRing2Ref = useRef<THREE.Mesh>(null);
  const radarMat1Ref = useRef<THREE.MeshBasicMaterial>(null);
  const radarMat2Ref = useRef<THREE.MeshBasicMaterial>(null);

  const smoothRollRef = useRef(0);
  const smoothPitchRef = useRef(0);
  const sampleRef = useRef<Act4FlightSample | null>(null);
  const tempCamDir = useMemo(() => new THREE.Vector3(), []);
  const tempToWp = useMemo(() => new THREE.Vector3(), []);
  const tempNdc = useMemo(() => new THREE.Vector3(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  const routeTubeGeo = useMemo(() => {
    if (!route) return null;
    return new THREE.TubeGeometry(route.curve, 160, 0.068, 8, false);
  }, [route]);

  useEffect(() => {
    return () => {
      routeTubeGeo?.dispose();
    };
  }, [routeTubeGeo]);

  useFrame((state, delta) => {
    if (!rootRef.current || !route) return;
    const prog = useMissionStore.getState().scrollProgress;

    // Visible strictly during Act 4 & gently dimmed in Act 5 orbit (>= 0.574)
    const isActive = prog >= ACT4_START - 0.006;
    rootRef.current.visible = isActive;
    if (!isActive) return;

    const dt = Math.min(delta, 0.08);
    const elapsed = state.clock.elapsedTime;
    const clampedProg = Math.min(prog, 0.8);
    const sample = sampleAct4Flight(clampedProg, elapsed, route, sampleRef.current ?? undefined);
    sampleRef.current = sample;

    // 1. Update drone position, yaw along tangent, and smoothly damped auto-banking roll + forward pitch
    if (dronePivotRef.current && droneBodyRef.current) {
      dronePivotRef.current.position.copy(sample.position);
      const yaw = Math.atan2(sample.tangent.x, sample.tangent.z);
      dronePivotRef.current.rotation.set(0, yaw, 0);

      const damp = 1 - Math.exp(-dt * 6.5);
      smoothRollRef.current = THREE.MathUtils.lerp(smoothRollRef.current, sample.rollRad, damp);
      smoothPitchRef.current = THREE.MathUtils.lerp(smoothPitchRef.current, sample.pitchRad, damp);
      droneBodyRef.current.rotation.set(smoothPitchRef.current, 0, smoothRollRef.current);
    }

    // 2. Smooth amber (#f59e0b) -> cyan/emerald (#22d3ee / #10b981) ring transitions + near-lens fade
    const act5Dim = prog > 0.8 ? Math.max(0.2, 1 - (prog - 0.8) / 0.12) : 1;

    // Gently fade the amber trajectory spline from 0.72 -> 0.14 across 0.755 -> 0.785 so WP-03 finale stays clean
    if (routeTubeMatRef.current) {
      const finaleFade = THREE.MathUtils.smoothstep(clampedProg, 0.755, 0.785);
      routeTubeMatRef.current.opacity = THREE.MathUtils.lerp(0.72, 0.14, finaleFade) * act5Dim;
    }
    route.waypoints.forEach((wp, idx) => {
      const passedBlend = THREE.MathUtils.clamp((sample.u - wp.curveU + 0.015) / 0.03, 0, 1);
      tempColor.copy(AMBER_COLOR).lerp(PASSED_CYAN, passedBlend);

      // Fade smoothly out when trailing chase camera passes very close (<10m) so ring never fills viewport
      const camDist = camera.position.distanceTo(wp.position);
      const nearLensFade = THREE.MathUtils.smoothstep(camDist, 4.5, 11.0);

      const outerMat = ringMatRefs.current[idx];
      if (outerMat) {
        outerMat.color.copy(tempColor);
        outerMat.opacity = (0.58 + 0.1 * Math.sin(elapsed * 2.4 + idx)) * act5Dim * nearLensFade;
      }
      const innerMat = innerRingMatRefs.current[idx];
      if (innerMat) {
        innerMat.color.copy(tempColor);
        innerMat.opacity = 0.09 * act5Dim * nearLensFade;
      }
    });

    // 3. WP-03 Lapbas subtle concentric ground radar scan rings pulsing around center terracotta circle
    const scanStrength = THREE.MathUtils.clamp((clampedProg - 0.735) / 0.045, 0, 1) * act5Dim;
    const p1 = (elapsed * 0.4) % 1;
    const p2 = (elapsed * 0.4 + 0.5) % 1;

    if (radarRing1Ref.current && radarMat1Ref.current) {
      const s1 = 1.0 + p1 * 3.2;
      radarRing1Ref.current.scale.set(s1, s1, 1);
      radarMat1Ref.current.opacity = Math.pow(1 - p1, 1.25) * 0.4 * scanStrength;
      radarRing1Ref.current.visible = scanStrength > 0.02;
    }
    if (radarRing2Ref.current && radarMat2Ref.current) {
      const s2 = 1.0 + p2 * 3.2;
      radarRing2Ref.current.scale.set(s2, s2, 1);
      radarMat2Ref.current.opacity = Math.pow(1 - p2, 1.25) * 0.32 * scanStrength;
      radarRing2Ref.current.visible = scanStrength > 0.02;
    }

    // 4. Cull floating WP-01..WP-04 labels behind camera, too close, or inside HUD safe zones
    camera.getWorldDirection(tempCamDir);
    for (let i = 0; i < route.waypoints.length; i += 1) {
      const el = wpLabelRefs.current[i];
      if (!el) continue;
      const wpPos = route.waypoints[i].position;
      tempToWp.set(wpPos.x, wpPos.y + 3.2, wpPos.z).sub(camera.position);
      const dist = tempToWp.length();
      const dot = dist > 0.001 ? tempCamDir.dot(tempToWp) / dist : -1;

      tempNdc.set(wpPos.x, wpPos.y + 3.2, wpPos.z).project(camera);
      const sx = (tempNdc.x * 0.5 + 0.5) * size.width;
      const sy = (-tempNdc.y * 0.5 + 0.5) * size.height;
      const inTopBar = sy < 86;
      const inBottomScrim = sy > size.height - 145;
      const inBottomLeftNav = sx < 260 && sy > size.height - 230;

      const visible =
        prog >= 0.58 &&
        prog <= 0.8 &&
        dot > 0.2 &&
        dist >= 10 &&
        dist <= 220 &&
        !inTopBar &&
        !inBottomScrim &&
        !inBottomLeftNav;

      el.style.opacity = visible ? (i === sample.wpIndex ? '1' : '0.68') : '0';
      el.style.visibility = visible ? 'visible' : 'hidden';
    }
  });

  if (!route || !routeTubeGeo) return null;

  const showLabels = activeAct === 3 && !selectedMemberId;
  const activeWpIdx = resolveAct4WpIndex(scrollProgress);

  return (
    <group ref={rootRef} name="act4-waypoint-mission" visible={false}>
      {/* Sleek Translucent Amber Flight Trajectory Tube along CatmullRomCurve3 */}
      <mesh geometry={routeTubeGeo}>
        <meshBasicMaterial
          ref={routeTubeMatRef}
          color={[1.45, 0.96, 0.2]}
          toneMapped={false}
          transparent
          opacity={0.72}
          depthWrite={false}
        />
      </mesh>

      {/* 3 Vertical Glowing Waypoint Rings (WP-01..WP-03) aligned perpendicular to flight tangent */}
      {route.waypoints.map((wp, idx) => {
        const ringYaw = Math.atan2(wp.tangent.x, wp.tangent.z);
        const isCurrent = idx === activeWpIdx;
        const isPassed = idx < activeWpIdx;

        return (
          <group
            key={wp.code}
            position={[wp.position.x, wp.position.y, wp.position.z]}
            rotation={[0, ringYaw, 0]}
          >
            {/* Crisp slender luminous checkpoint ring (radius ~2.35m) */}
            <mesh>
              <ringGeometry args={[2.24, 2.36, 40]} />
              <meshBasicMaterial
                ref={(el) => {
                  ringMatRefs.current[idx] = el;
                }}
                color={[2.15, 1.38, 0.18]}
                toneMapped={false}
                transparent
                opacity={0.65}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
            {/* Subtle inner holographic halo band */}
            <mesh>
              <ringGeometry args={[2.04, 2.22, 40]} />
              <meshBasicMaterial
                ref={(el) => {
                  innerRingMatRefs.current[idx] = el;
                }}
                color={[2.15, 1.38, 0.18]}
                toneMapped={false}
                transparent
                opacity={0.1}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>

            {/* Minimalist floating waypoint tag (no distanceFactor -> constant crisp 10px typography) */}
            {showLabels && (
              <Html position={[0, 3.1, 0]} center zIndexRange={[10, 0]}>
                <div
                  ref={(el) => {
                    wpLabelRefs.current[idx] = el;
                  }}
                  className={`font-hud pointer-events-none whitespace-nowrap border-l-2 bg-slate-950/85 px-2 py-0.5 text-[10px] leading-tight tracking-wider backdrop-blur-xs transition-colors ${
                    isPassed
                      ? 'border-cyan-400 text-cyan-200'
                      : isCurrent
                        ? 'border-amber-400 text-amber-200'
                        : 'border-slate-500 text-slate-300'
                  }`}
                >
                  <span className="font-semibold">{wp.code}</span>
                  {isCurrent && <span className="ml-1.5 text-slate-100">{wp.shortName}</span>}
                </div>
              </Html>
            )}
          </group>
        );
      })}

      {/* WP-03 Subtle Concentric Ground Radar Scan Rings hugging Lapbas center terracotta circle */}
      <group position={[route.lapbasCenter.x, 0.46, route.lapbasCenter.z]}>
        <mesh ref={radarRing1Ref} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[0.94, 1.0, 48]} />
          <meshBasicMaterial
            ref={radarMat1Ref}
            color={[0.25, 1.85, 1.55]}
            toneMapped={false}
            transparent
            opacity={0}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <mesh ref={radarRing2Ref} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[0.95, 1.0, 48]} />
          <meshBasicMaterial
            ref={radarMat2Ref}
            color={[0.25, 1.65, 1.35]}
            toneMapped={false}
            transparent
            opacity={0}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Modular Carbon Quadcopter with Damped Auto-Banking & Forward Pitch */}
      <group ref={dronePivotRef}>
        <group ref={droneBodyRef}>
          <AstraVersaDrone scale={1.45} active={activeAct === 3 || activeAct === 4} />
        </group>
      </group>
    </group>
  );
}
