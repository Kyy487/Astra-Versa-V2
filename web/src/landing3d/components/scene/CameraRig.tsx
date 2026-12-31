import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ACTS } from '../../data/content';
import { useMissionStore } from '../../store/useMissionStore';
import { worldToLatLon } from '../../utils/geojsonToThree';
import { LAB_INTERIOR_ORIGIN } from '../../utils/labInteriorTextures';
import {
  sampleAct4Flight,
  type Act4FlightSample,
} from '../../utils/act4FlightRoute';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

type CameraZone = 'outdoor' | 'interior' | 'studio' | 'act4_mission' | 'act5_orbit';

export function CameraRig() {
  const { camera } = useThree();
  const labCenter = useMissionStore((s) => s.labCenter);

  const smoothPosRef = useRef(new THREE.Vector3(-136, 9.5, 94.5));
  const smoothLookRef = useRef(new THREE.Vector3(-68, 4.8, 97));
  const prevPosRef = useRef(new THREE.Vector3(-136, 9.5, 94.5));
  const prevZoneRef = useRef<CameraZone>('outdoor');
  const speedSmoothedRef = useRef(0);
  const idleAngleRef = useRef(0.55);
  const lastTelemetrySyncRef = useRef(0);

  const tempPosRef = useRef(new THREE.Vector3());
  const tempLookRef = useRef(new THREE.Vector3());
  const tempDirRef = useRef(new THREE.Vector3());
  const tempToDroneRef = useRef(new THREE.Vector3());
  const tempRightRef = useRef(new THREE.Vector3());
  const act4SampleRef = useRef<Act4FlightSample | null>(null);
  const upVec = useMemo(() => new THREE.Vector3(0, 1, 0), []);

  // Dedicated per-act CatmullRomCurve3 splines so outdoor Act 1, indoor Lab I-Will Act 2,
  // studio Act 3, and Act 4 Campus Waypoint Mission stay strictly decoupled and smooth.
  const curves = useMemo(() => {
    const [lx, , lz] = labCenter;
    const [ix, iy, iz] = LAB_INTERIOR_ORIGIN;

    // ACT 1 (0.00 -> 0.18): 3 exact cinematic phases over Kampus Itenas
    // Phase 02 stepped back & pitched slightly down so "It's A Good Start" & Gate pillars sit cleanly ABOVE bottom HUD
    const act1Pos = new THREE.CatmullRomCurve3(
      [
        // 0.00 (0%): Low sweep over Jl. PH. H. Mustofa looking toward Plaza Signage & Gate
        new THREE.Vector3(-138, 10.6, 96.4),
        // 0.04 (4%): Gliding east along Jl. PH. H. Mustofa past orange fence
        new THREE.Vector3(-121, 14.0, 114.5),
        // 0.08 (8%): Entering hero pass framing full "It's A Good Start" & Orange Facade cleanly above HUD
        new THREE.Vector3(-109, 16.4, 126.2),
        // 0.11 (11%): Hero angle framing full Orange Facade Tower, Backlit Rooftop Sign, Gate & Rektorat
        new THREE.Vector3(-84, 18.2, 125.0),
        // 0.15 (15%): Climbing past Plaza Signage & Rektorat toward inner campus & CPU mural corridor
        new THREE.Vector3(-28, 42, 102),
        // 0.18 (18%): Ascending overview showcasing GSG, Cafetaria & Gedung Informatika
        new THREE.Vector3(14, 58, 94),
      ],
      false,
      'catmullrom',
      0.45
    );

    const act1Look = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-68, 4.1, 97),
        new THREE.Vector3(-76, 4.6, 86),
        new THREE.Vector3(-86, 4.5, 74),
        new THREE.Vector3(-83, 4.8, 74),
        new THREE.Vector3(-2, 8.8, 28),
        new THREE.Vector3(38, 9.5, 10),
      ],
      false,
      'catmullrom',
      0.45
    );

    // ACT 1 -> ACT 2 DIVE (0.18 -> 0.192): Swift UAV dive toward Gedung Informatika upper floor window
    const diveStartPos = new THREE.Vector3(14, 58, 94);
    const diveEndPos = new THREE.Vector3(lx - 18, 13.5, lz + 16);
    const diveStartLook = new THREE.Vector3(38, 9.5, 10);
    const diveEndLook = new THREE.Vector3(lx - 4, 12.5, lz);

    // ACT 2 INTERIOR WALKTHROUGH (0.192 -> 0.388) inside LabIWillInterior (16m x 8m x 3.5m)
    // Carefully routed along the wide open right-center corridor so camera never clips walls,
    // benches, chairs, or folded accordion glass panels while framing every hero prop cleanly.
    const act2InteriorPos = new THREE.CatmullRomCurve3(
      [
        // ~0.20: Entry corner of Front Zone framing black drone workbench, right pillar/accordion & main room
        new THREE.Vector3(ix + 1.95, iy + 1.68, iz - 0.65),
        // ~0.26: Gliding smoothly past right flank of black drone workbench toward open accordion partition
        new THREE.Vector3(ix + 1.58, iy + 1.56, iz - 4.25),
        // ~0.31: Crossing accordion glass partition, sweeping past wooden team table & left windows
        new THREE.Vector3(ix + 1.42, iy + 1.62, iz - 7.35),
        // ~0.36 - 0.388: Calm medium-wide arrival facing main wooden table & LAB I-WILL whiteboard
        new THREE.Vector3(ix + 1.25, iy + 1.66, iz - 9.85),
      ],
      false,
      'catmullrom',
      0.4
    );

    const act2InteriorLook = new THREE.CatmullRomCurve3(
      [
        // Look across black carbon drone workbench & folded accordion stack into main room
        new THREE.Vector3(ix - 0.35, iy + 1.15, iz - 5.6),
        // Look through partition toward long wooden table, laptops & left windows with brown blinds
        new THREE.Vector3(ix - 0.45, iy + 1.24, iz - 10.6),
        // Look across wooden table toward LAB I-WILL whiteboard, DISCOVER IWILL projection & rolling TV
        new THREE.Vector3(ix - 0.35, iy + 1.48, iz - 15.2),
        // Settled medium-wide hero framing of far wall whiteboard, TV & prototype corner
        new THREE.Vector3(ix - 0.35, iy + 1.52, iz - 15.9),
      ],
      false,
      'catmullrom',
      0.4
    );

    return {
      act1Pos,
      act1Look,
      diveStartPos,
      diveEndPos,
      diveStartLook,
      diveEndLook,
      act2InteriorPos,
      act2InteriorLook,
      droneCenter: new THREE.Vector3(lx, 20, lz),
      fallbackLapbas: new THREE.Vector3(-136.7, 4.5, -80.4),
    };
  }, [labCenter]);

  useFrame((state, delta) => {
    const clampedDelta = Math.min(delta, 0.08);
    const elapsed = state.clock.elapsedTime;
    const { scrollProgress, activeAct, act4Route, setTelemetry } = useMissionStore.getState();

    const tempPos = tempPosRef.current;
    const tempLook = tempLookRef.current;
    const tempDir = tempDirRef.current;
    const tempToDrone = tempToDroneRef.current;
    const tempRight = tempRightRef.current;

    const currentZone: CameraZone =
      scrollProgress < 0.192
        ? 'outdoor'
        : scrollProgress <= 0.382
          ? 'interior'
          : scrollProgress < 0.58
            ? 'studio'
            : scrollProgress <= 0.8
              ? 'act4_mission'
              : 'act5_orbit';

    let act4Sample: Act4FlightSample | null = null;

    if (scrollProgress <= 0.18) {
      const localT = Math.max(0, Math.min(1, scrollProgress / 0.18));
      curves.act1Pos.getPoint(localT, tempPos);
      curves.act1Look.getPoint(localT, tempLook);
    } else if (scrollProgress < 0.192) {
      // Dive swiftly toward Gedung Informatika upper floor window right into the optical shutter
      const diveT = smoothstep(0.18, 0.192, scrollProgress);
      tempPos.lerpVectors(curves.diveStartPos, curves.diveEndPos, diveT);
      tempLook.lerpVectors(curves.diveStartLook, curves.diveEndLook, diveT);
    } else if (scrollProgress <= 0.382) {
      // Smooth curved indoor walkthrough through Lab I-Will (0.192 -> 0.362 active glide, 0.362 -> 0.382 calm hold)
      const localT = Math.max(0, Math.min(1, (scrollProgress - 0.195) / 0.165));
      curves.act2InteriorPos.getPoint(localT, tempPos);
      curves.act2InteriorLook.getPoint(localT, tempLook);
    } else if (scrollProgress < 0.58) {
      // Act 3 dedicated studio hero orbit around carbon-fiber quadcopter (0.382 -> 0.58)
      const act3Phase = Math.max(0, Math.min(1, (scrollProgress - 0.382) / 0.198));
      const angle = 0.52 + act3Phase * 1.1;
      const radius = 23.5;
      tempPos.set(
        curves.droneCenter.x + Math.cos(angle) * radius,
        curves.droneCenter.y + 5.8,
        curves.droneCenter.z + Math.sin(angle) * radius
      );
      tempToDrone.subVectors(curves.droneCenter, tempPos).normalize();
      tempRight.crossVectors(tempToDrone, upVec).normalize();
      tempLook.copy(curves.droneCenter).addScaledVector(tempRight, -5.0);
    } else if (scrollProgress <= 0.8 && act4Route) {
      // Act 4 Tight Chase Cam tracking AstraVersaDrone along real Kampus Itenas corridor
      act4Sample = sampleAct4Flight(
        scrollProgress,
        elapsed,
        act4Route,
        act4SampleRef.current ?? undefined
      );
      act4SampleRef.current = act4Sample;
      tempPos.copy(act4Sample.chaseCamPos);
      tempLook.copy(act4Sample.chaseCamLook);
    } else {
      // Act 5 (0.80..1.00): Calm elevated orbit over Lapangan Basket & Kampus Itenas skyline
      const orbitCenter = act4Route?.lapbasCenter ?? curves.fallbackLapbas;
      const endSample = act4Route
        ? sampleAct4Flight(0.8, elapsed, act4Route, act4SampleRef.current ?? undefined)
        : null;
      const idleBlend = smoothstep(0.8, 0.88, scrollProgress);
      idleAngleRef.current += clampedDelta * 0.055;
      const orbitRadius = 72;
      const orbitPos = new THREE.Vector3(
        orbitCenter.x + Math.cos(idleAngleRef.current) * orbitRadius,
        46,
        orbitCenter.z + Math.sin(idleAngleRef.current) * orbitRadius
      );
      if (endSample) {
        tempPos.lerpVectors(endSample.chaseCamPos, orbitPos, idleBlend);
        tempLook.lerpVectors(endSample.chaseCamLook, orbitCenter, idleBlend);
      } else {
        tempPos.copy(orbitPos);
        tempLook.copy(orbitCenter);
      }
    }

    // Gentle gimbal breathing (extra subtle indoors & during tight chase cam)
    const breatheAmp =
      currentZone === 'interior'
        ? 0.025
        : currentZone === 'act4_mission'
          ? 0.08
          : activeAct === 2
            ? 0.14
            : scrollProgress < 0.14
              ? 0.18
              : 0.34;
    tempPos.x += Math.sin(elapsed * 0.48) * breatheAmp;
    tempPos.y += Math.cos(elapsed * 0.62) * (breatheAmp * 0.6);
    tempPos.z += Math.sin(elapsed * 0.37 + 1.4) * (breatheAmp * 0.45);

    // Instant clean optical cut across disconnected spatial zones (masked by HUD shutter)
    const hardCut =
      currentZone !== prevZoneRef.current &&
      !(prevZoneRef.current === 'act4_mission' && currentZone === 'act5_orbit') &&
      !(prevZoneRef.current === 'act5_orbit' && currentZone === 'act4_mission');

    if (hardCut) {
      smoothPosRef.current.copy(tempPos);
      smoothLookRef.current.copy(tempLook);
      prevPosRef.current.copy(tempPos);
      speedSmoothedRef.current = 0;
      prevZoneRef.current = currentZone;
    } else {
      prevZoneRef.current = currentZone;
      const dampSpeed =
        currentZone === 'interior' ? 6.4 : currentZone === 'act4_mission' ? 7.2 : 5.2;
      const damp = 1 - Math.exp(-clampedDelta * dampSpeed);
      smoothPosRef.current.lerp(tempPos, damp);
      smoothLookRef.current.lerp(tempLook, damp);
    }

    camera.position.copy(smoothPosRef.current);
    camera.lookAt(smoothLookRef.current);

    // Measure live camera speed (m/s)
    const dist = smoothPosRef.current.distanceTo(prevPosRef.current);
    const instantSpeed = clampedDelta > 0.001 ? dist / clampedDelta : 0;
    speedSmoothedRef.current = THREE.MathUtils.lerp(speedSmoothedRef.current, instantSpeed, 0.14);
    prevPosRef.current.copy(smoothPosRef.current);

    // Sync HUD telemetry at ~12Hz (real-time drone telemetry during Act 4!)
    if (elapsed - lastTelemetrySyncRef.current >= 0.08) {
      lastTelemetrySyncRef.current = elapsed;

      if (act4Sample) {
        const { lat, lon } = worldToLatLon(act4Sample.position.x, act4Sample.position.z);
        setTelemetry({
          alt: act4Sample.altM,
          hdg: act4Sample.headingDeg,
          spd: act4Sample.speedMs,
          lat: Number(lat.toFixed(5)),
          lon: Number(lon.toFixed(5)),
          status: act4Sample.hudStatus,
        });
      } else {
        camera.getWorldDirection(tempDir);
        const heading = ((Math.atan2(tempDir.x, -tempDir.z) * 180) / Math.PI + 360) % 360;
        const isInterior = currentZone === 'interior';
        const { lat, lon } = isInterior
          ? worldToLatLon(labCenter[0], labCenter[2])
          : worldToLatLon(camera.position.x, camera.position.z);
        const actDef = ACTS[activeAct] ?? ACTS[0];

        setTelemetry({
          alt: isInterior ? 14 : Math.max(0, Math.round(camera.position.y)),
          hdg: Math.round(heading) % 360,
          spd: Math.min(99, Math.round(speedSmoothedRef.current)),
          lat: Number(lat.toFixed(5)),
          lon: Number(lon.toFixed(5)),
          status: isInterior ? 'INTERIOR LINK' : actDef.missionStatus,
        });
      }
    }
  });

  return null;
}
