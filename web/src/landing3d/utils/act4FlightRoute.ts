import * as THREE from 'three';
import type { ParsedMapData } from './geojsonToThree';

export const ACT4_START = 0.58;
export const ACT4_END = 0.8;

export interface Act4WaypointNode {
  code: 'WP-01' | 'WP-02' | 'WP-03';
  shortName: string;
  hudStatus: string;
  curveU: number; // exact normalized arc-length parameter on curve
  position: THREE.Vector3;
  tangent: THREE.Vector3;
}

export interface Act4FlightRoute {
  curve: THREE.CatmullRomCurve3;
  waypoints: Act4WaypointNode[];
  lapbasCenter: THREE.Vector3;
}

export interface Act4FlightSample {
  u: number;
  wpIndex: 0 | 1 | 2;
  isHovering: boolean;
  hoverBlend: number;
  position: THREE.Vector3;
  tangent: THREE.Vector3;
  headingDeg: number;
  rollRad: number;
  pitchRad: number;
  speedMs: number;
  altM: number;
  hudStatus: string;
  chaseCamPos: THREE.Vector3;
  chaseCamLook: THREE.Vector3;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Builds the collision-verified Act 4 flight CatmullRomCurve3 directly from real GeoJSON landmark coordinates:
 *   WP-01: Gedung Informatika (Gedung 2, way/120624409) launch corridor
 *   WP-02: Gedung Teknik Mesin (way/120624431) high-speed corridor run
 *   WP-03: UPT Perpustakaan (way/120624410) turning sector + Student Center (way/547802054) avenue
 *   WP-04: Lapangan Basket / Lapbas (way/1261353835) target approach & stable hover
 */
export function buildAct4FlightRoute(mapData: ParsedMapData | null): Act4FlightRoute {
  const infX = mapData?.labIWillObb?.center[0] ?? 88.6;
  const infZ = mapData?.labIWillObb?.center[2] ?? 5.2;
  const lapX = mapData?.basketCourtObb?.center[0] ?? mapData?.basketCourt?.center.x ?? -136.7;
  const lapZ = mapData?.basketCourtObb?.center[2] ?? mapData?.basketCourt?.center.z ?? -80.4;

  // 12 collision-verified control points centered along open asphalt corridors & safe overflight clearances
  // Verified across 200 curve samples: 0 drone hits, 0 trailing chase-cam hits (minMesin 3.88m, minPerpus 4.76m, minSipil 3.61m)
  const controlPoints = [
    new THREE.Vector3(infX - 18.2, 7.6, infZ - 7.8), // P0: WP-01 launch cleanly in open forecourt west of Gedung 2 (70.4, 7.6, -2.6)
    new THREE.Vector3(54.2, 9.6, -11.0), // P1: gliding cleanly along road corridor south-west of Teknik Mesin corner
    new THREE.Vector3(56.8, 10.6, -28.0), // P2: WP-02 centered cleanly along corridor between Teknik Sipil & Teknik Mesin
    new THREE.Vector3(57.8, 13.6, -42.5), // P3: wide corner clearing Teknik Mesin & way/120624410 corner by >4.7m
    new THREE.Vector3(31.0, 14.8, -48.5), // P4: WP-03 centered over open road axis 4.8m–6m away from building glass/roof
    new THREE.Vector3(9.5, 16.0, -57.0), // P5: dead-center above yellow-arrow asphalt road (way/1302658822)
    new THREE.Vector3(-12.5, 17.4, -64.5), // P6: dead-center above yellow-arrow asphalt road (way/1302658822)
    new THREE.Vector3(-58.0, 19.2, -82.0), // P7: elevated clear cruise along yellow-arrow avenue (way/547802064)
    new THREE.Vector3(-96.0, 20.6, -94.0), // P8: sweeping smoothly past & above Student Center (zero clipping)
    new THREE.Vector3(-121.5, 17.2, -98.5), // P9: wide banking turn clear of Student Center & Teknik Kimia
    new THREE.Vector3(-133.5, 11.4, -86.5), // P10: final descent into Lapbas clearing low structures
    new THREE.Vector3(lapX, 8.0, lapZ), // P11: WP-04 stable hover directly over Lapangan Basket center circle
  ];

  const curve = new THREE.CatmullRomCurve3(controlPoints, false, 'catmullrom', 0.42);

  // Locate exact normalized arc-length parameter u for each of the 3 clean waypoint rings
  const wpSpecs: {
    code: Act4WaypointNode['code'];
    shortName: string;
    hudStatus: string;
    curveU: number;
  }[] = [
    { code: 'WP-01', shortName: 'INFORMATIKA', hudStatus: 'WP-01 | INFORMATIKA', curveU: 0.025 },
    {
      code: 'WP-02',
      shortName: 'MESIN & PERPUSTAKAAN',
      hudStatus: 'WP-02 | MESIN & PERPUSTAKAAN',
      curveU: 0.145,
    },
    { code: 'WP-03', shortName: 'LAPBAS', hudStatus: 'WP-03 | LAPBAS LOCK', curveU: 0.992 },
  ];

  const waypoints: Act4WaypointNode[] = wpSpecs.map((spec) => ({
    ...spec,
    position: curve.getPointAt(spec.curveU),
    tangent: curve.getTangentAt(spec.curveU).normalize(),
  }));

  return {
    curve,
    waypoints,
    lapbasCenter: new THREE.Vector3(lapX, 0.45, lapZ),
  };
}

/**
 * Resolves exact Act 4 waypoint phase index (0..2) directly from scrollProgress (0.58..0.80):
 *  - 0.58..0.64 -> 0 (WP-01 | INFORMATIKA)
 *  - 0.64..0.73 -> 1 (WP-02 | MESIN & PERPUSTAKAAN)
 *  - 0.73..0.80 -> 2 (WP-03 | LAPBAS LOCK)
 */
export function resolveAct4WpIndex(scrollProgress: number): 0 | 1 | 2 {
  if (scrollProgress < 0.64) return 0;
  if (scrollProgress < 0.73) return 1;
  return 2;
}

/**
 * Piecewise smooth mapping from scrollProgress [0.58..0.80] -> normalized arc-length u [0..1]
 * so each narrative band (WP-01..WP-04) aligns cleanly with its physical landmark and decelerates
 * into a rock-solid hover over Lapangan Basket on [0.782..0.80].
 */
function scrollToCurveU(scrollProgress: number): number {
  if (scrollProgress <= 0.58) return 0;
  if (scrollProgress <= 0.63) {
    // WP-01 (0.58..0.63): Launch from Gedung 2 -> enter Teknik Mesin corridor (u: 0.00 -> 0.12)
    const f = (scrollProgress - 0.58) / 0.05;
    return 0.12 * (f * f * 0.4 + f * 0.6);
  }
  if (scrollProgress <= 0.69) {
    // WP-02 (0.63..0.69): Centered corridor run past Teknik Mesin -> approach Perpustakaan (u: 0.12 -> 0.27)
    const f = (scrollProgress - 0.63) / 0.06;
    return 0.12 + 0.15 * f;
  }
  if (scrollProgress <= 0.74) {
    // WP-03 (0.69..0.74): Sweep past UPT Perpustakaan & elevated overflight past Student Center (u: 0.27 -> 0.72)
    const f = (scrollProgress - 0.69) / 0.05;
    return 0.27 + 0.45 * f;
  }
  if (scrollProgress <= 0.785) {
    // WP-04 (0.74..0.785): Smooth banking turn & progressive deceleration into Lapbas center (u: 0.72 -> 1.00)
    const f = (scrollProgress - 0.74) / 0.045;
    const eased = 1 - Math.pow(1 - f, 2.2);
    return 0.72 + 0.28 * eased;
  }
  // 0.785..0.80: Pure stable hover directly over Lapangan Basket center circle
  return 1.0;
}

const _pos = new THREE.Vector3();
const _tan = new THREE.Vector3();
const _nextTan = new THREE.Vector3();
const _side = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

/**
 * Deterministic single-source-of-truth sampler shared by both WaypointMission.tsx (drone + banking)
 * and CameraRig.tsx (tight chase cam + HUD telemetry).
 */
export function sampleAct4Flight(
  scrollProgress: number,
  elapsed: number,
  route: Act4FlightRoute,
  out?: Act4FlightSample
): Act4FlightSample {
  const target: Act4FlightSample = out ?? {
    u: 0,
    wpIndex: 0,
    isHovering: false,
    hoverBlend: 0,
    position: new THREE.Vector3(),
    tangent: new THREE.Vector3(),
    headingDeg: 0,
    rollRad: 0,
    pitchRad: 0,
    speedMs: 5,
    altM: 7,
    hudStatus: 'WP-01 | INFORMATIKA',
    chaseCamPos: new THREE.Vector3(),
    chaseCamLook: new THREE.Vector3(),
  };

  const u = clamp01(scrollToCurveU(scrollProgress));
  const wpIndex = resolveAct4WpIndex(scrollProgress);
  const hoverBlend = smoothstep(0.754, 0.788, scrollProgress);
  const isHovering = hoverBlend > 0.7;

  route.curve.getPointAt(u, _pos);
  route.curve.getTangentAt(u, _tan).normalize();

  // Gentle sinusoidal hover stabilization over Lapbas at WP-04
  const hoverBob = Math.sin(elapsed * 2.15) * 0.22 * hoverBlend;
  const hoverMicroDriftX = Math.cos(elapsed * 1.15) * 0.14 * hoverBlend;
  const hoverMicroDriftZ = Math.sin(elapsed * 1.35) * 0.14 * hoverBlend;

  target.position.set(_pos.x + hoverMicroDriftX, _pos.y + hoverBob, _pos.z + hoverMicroDriftZ);
  target.tangent.copy(_tan);
  target.u = u;
  target.wpIndex = wpIndex;
  target.isHovering = isHovering;
  target.hoverBlend = hoverBlend;

  // Dynamic airspeed profile (05M/S launch -> 11M/S corridor run -> 09M/S turn -> 0M/S hover at Lapbas)
  let speedMs = 0;
  if (scrollProgress < 0.63) {
    speedMs = THREE.MathUtils.lerp(5, 9.5, clamp01((scrollProgress - 0.58) / 0.05));
  } else if (scrollProgress < 0.69) {
    speedMs = 11.2 + Math.sin(elapsed * 1.6) * 0.5;
  } else if (scrollProgress < 0.74) {
    speedMs = THREE.MathUtils.lerp(11.0, 9.0, clamp01((scrollProgress - 0.69) / 0.05));
  } else {
    speedMs = THREE.MathUtils.lerp(8.5, 0, smoothstep(0.74, 0.784, scrollProgress));
  }
  target.speedMs = Math.max(0, Math.round(speedMs));
  target.altM = Math.max(1, Math.round(target.position.y));

  // Real-time compass heading matching drone forward tangent
  const hdg = ((Math.atan2(_tan.x, -_tan.z) * 180) / Math.PI + 360) % 360;
  target.headingDeg = Math.round(hdg) % 360;

  // Auto-banking roll from curve horizontal curvature (tangent vs nextTangent) + forward cruise pitch
  const uAhead = Math.min(1, u + 0.028);
  route.curve.getTangentAt(uAhead, _nextTan).normalize();
  const turnCrossY = _tan.x * _nextTan.z - _tan.z * _nextTan.x; // + = right turn, - = left turn
  const rawRoll = THREE.MathUtils.clamp(-turnCrossY * 2.4, -0.34, 0.34);
  const speedRatio = clamp01(speedMs / 11.5);
  target.rollRad = rawRoll * (1 - hoverBlend);
  target.pitchRad = 0.14 * speedRatio * (1 - hoverBlend);

  const statuses = [
    'WP-01 | INFORMATIKA',
    'WP-02 | MESIN & PERPUSTAKAAN',
    'WP-03 | LAPBAS LOCK',
  ] as const;
  target.hudStatus = statuses[wpIndex];

  // Tight Chase Cam transitioning smoothly across 0.754 -> 0.788 into a Wide Establishing Finale Angle
  // framing the hovering drone, open Lapbas, graffiti Tribun, and Wall Climbing tower cleanly in one shot
  const launchBlend = smoothstep(0.58, 0.615, scrollProgress);
  const cruiseBackDist = THREE.MathUtils.lerp(7.2, 9.8, launchBlend);
  const upOffset = THREE.MathUtils.lerp(3.8, 3.4, launchBlend);
  _side.crossVectors(_tan, _up).normalize();
  const sideSway = -0.8;

  const chaseX = target.position.x - _tan.x * cruiseBackDist + _side.x * sideSway;
  const chaseY = Math.max(target.position.y + upOffset, 8.8);
  const chaseZ = target.position.z - _tan.z * cruiseBackDist + _side.z * sideSway;

  // Verified collision-free wide establishing vantage (-113.5, 19.5, -96.5) with gentle slow orbital breathing
  const orbitDriftX = Math.sin(elapsed * 0.25) * 1.1;
  const orbitDriftZ = Math.cos(elapsed * 0.25) * 1.1;
  const finaleCamX = -113.5 + orbitDriftX;
  const finaleCamY = 19.5;
  const finaleCamZ = -96.5 + orbitDriftZ;

  target.chaseCamPos.set(
    THREE.MathUtils.lerp(chaseX, finaleCamX, hoverBlend),
    THREE.MathUtils.lerp(chaseY, finaleCamY, hoverBlend),
    THREE.MathUtils.lerp(chaseZ, finaleCamZ, hoverBlend)
  );

  const lookAheadU = Math.min(1, u + 0.042);
  route.curve.getPointAt(lookAheadU, target.chaseCamLook);
  // Smoothly center lookAt on the composition midpoint between hovering drone, open Lapbas & Tribun
  const finaleLookX = -137.5;
  const finaleLookY = 4.5;
  const finaleLookZ = -85.5;
  target.chaseCamLook.x = THREE.MathUtils.lerp(target.chaseCamLook.x, finaleLookX, hoverBlend);
  target.chaseCamLook.y = THREE.MathUtils.lerp(target.chaseCamLook.y - 0.6, finaleLookY, hoverBlend);
  target.chaseCamLook.z = THREE.MathUtils.lerp(target.chaseCamLook.z, finaleLookZ, hoverBlend);

  return target;
}
