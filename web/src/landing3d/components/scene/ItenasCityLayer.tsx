import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  parseItenasGeoJSON,
  type GeoJSONCollection,
  type ParsedMapData,
} from '../../utils/geojsonToThree';
import { createProceduralBuildingMaterial } from '../../utils/buildingShader';
import { useMissionStore } from '../../store/useMissionStore';
import { MainCorridorRoad } from './landmarks/MainCorridorRoad';
import { ItenasFrontGate } from './landmarks/ItenasFrontGate';
import { OrangeFacadeBuilding } from './landmarks/OrangeFacadeBuilding';
import { RektoratBuilding } from './landmarks/RektoratBuilding';
import { GsgBuilding } from './landmarks/GsgBuilding';
import { CafetariaBuilding } from './landmarks/CafetariaBuilding';
import { InformaticsBuilding } from './landmarks/InformaticsBuilding';
import { CentralParkingLot } from './landmarks/CentralParkingLot';
import { TennisCourt } from './landmarks/TennisCourt';
import { MasjidBuilding } from './landmarks/MasjidBuilding';
import { OppositeShophouses } from './landmarks/OppositeShophouses';
import { CampusCorridorDetails } from './landmarks/CampusCorridorDetails';
import { Act4RouteLandmarks } from './landmarks/Act4RouteLandmarks';
import { buildAct4FlightRoute } from '../../utils/act4FlightRoute';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const PARTICLE_COUNT = 180;

function seededRand(i: number): number {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size * 0.5;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.28, 'rgba(226, 232, 240, 0.55)');
    grad.addColorStop(0.62, 'rgba(203, 213, 225, 0.14)');
    grad.addColorStop(1, 'rgba(203, 213, 225, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function ItenasCityLayer() {
  const [mapData, setMapData] = useState<ParsedMapData | null>(null);
  const retryToken = useMissionStore((s) => s.mapRetryToken);
  const setMapLoadState = useMissionStore((s) => s.setMapLoadState);
  const setLabCenter = useMissionStore((s) => s.setLabCenter);
  const setAct4Route = useMissionStore((s) => s.setAct4Route);
  const activeAct = useMissionStore((s) => s.activeAct);
  const scrollProgress = useMissionStore((s) => s.scrollProgress);
  const selectedMemberId = useMissionStore((s) => s.selectedMemberId);

  const rootRef = useRef<THREE.Group>(null);
  const buildingsGroupRef = useRef<THREE.Group>(null);
  const contextEdgeMatRef = useRef<THREE.LineBasicMaterial>(null);
  const itenasEdgeMatRef = useRef<THREE.LineBasicMaterial>(null);
  const pinStemsMatRef = useRef<THREE.LineBasicMaterial>(null);
  const hvacMeshRef = useRef<THREE.InstancedMesh>(null);
  const antennaMeshRef = useRef<THREE.InstancedMesh>(null);
  const treeTrunkMeshRef = useRef<THREE.InstancedMesh>(null);
  const treeCrownMeshRef = useRef<THREE.InstancedMesh>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const particlesMatRef = useRef<THREE.PointsMaterial>(null);
  const treeCrownMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const treeTrunkMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const hvacMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const antennaMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const driftClockRef = useRef(0);
  const paintedFramesRef = useRef(0);
  const landmarkElRefs = useRef<(HTMLDivElement | null)[]>([]);
  const labelProjRef = useRef(new THREE.Vector3());

  const facadeRef = useRef<{
    itenas: ReturnType<typeof createProceduralBuildingMaterial>;
    context: ReturnType<typeof createProceduralBuildingMaterial>;
  } | null>(null);

  // Generic faculty buildings (solid opaque) + surrounding Bandung context buildings (solid opaque, warm muted night tones)
  const { itenasFacade, contextFacade } = useMemo(() => {
    const itenas = createProceduralBuildingMaterial({
      baseColor: '#222d42',
      altColorA: '#263248',
      altColorB: '#1e283b',
      roofTint: '#111724',
      parapetColor: '#485975',
      windowLitA: '#e2e8f0',
      windowLitB: '#cbd5e1',
      windowUnlit: '#0d1320',
      litThreshold: 0.63,
      emissiveStrength: 0.45,
      roughness: 0.78,
      metalness: 0.08,
      opacity: 1,
      opaque: true,
      seedOffset: 11.0,
    });

    const context = createProceduralBuildingMaterial({
      baseColor: '#3c3a36',
      altColorA: '#4a4640',
      altColorB: '#343942',
      roofTint: '#2c313a',
      parapetColor: '#56514b',
      windowLitA: '#e2ae6c',
      windowLitB: '#c48d4e',
      windowUnlit: '#1b2029',
      litThreshold: 0.74,
      emissiveStrength: 0.28,
      roughness: 0.88,
      metalness: 0,
      opacity: 1,
      opaque: true,
      isResidential: true,
      seedOffset: 73.0,
    });

    return { itenasFacade: itenas, contextFacade: context };
  }, []);

  // 180 subtle floating atmospheric motes high above the campus (soft radial sprite, never blocky squares)
  const { atmosphereGeo, particleTex } = useMemo(() => {
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      positions[i * 3] = (seededRand(i * 3 + 1) - 0.5) * 420;
      positions[i * 3 + 1] = 22 + seededRand(i * 3 + 2) * 76;
      positions[i * 3 + 2] = (seededRand(i * 3 + 3) - 0.5) * 340;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { atmosphereGeo: geo, particleTex: createSoftParticleTexture() };
  }, []);

  useEffect(() => {
    facadeRef.current = { itenas: itenasFacade, context: contextFacade };
    return () => {
      facadeRef.current = null;
      itenasFacade.material.dispose();
      contextFacade.material.dispose();
      atmosphereGeo.dispose();
      particleTex.dispose();
    };
  }, [itenasFacade, contextFacade, atmosphereGeo, particleTex]);

  useEffect(() => {
    let cancelled = false;
    setMapLoadState('loading', null);

    fetch('/data/itenas.geojson')
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} saat memuat /data/itenas.geojson`);
        }
        return res.json() as Promise<GeoJSONCollection>;
      })
      .then((json) => {
        if (cancelled) return;
        const parsed = parseItenasGeoJSON(json);
        setMapData(parsed);
        setLabCenter([
          parsed.labIWillCenter.x,
          parsed.labIWillCenter.y,
          parsed.labIWillCenter.z,
        ]);
        setAct4Route(buildAct4FlightRoute(parsed));
        setMapLoadState('ready', null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : 'Gagal memuat peta GeoJSON Itenas';
        setMapLoadState('error', message);
      });

    return () => {
      cancelled = true;
    };
  }, [retryToken, setAct4Route, setLabCenter, setMapLoadState]);

  const derivedGeos = useMemo(() => {
    if (!mapData) return null;

    // Vertical stems for iconic 3D landmark pins (shown in overview & Act 2)
    const pinVerts: number[] = [];
    for (const lm of mapData.iconicLandmarks) {
      pinVerts.push(lm.x, lm.roofY + 0.3, lm.z, lm.x, lm.roofY + lm.stemHeight, lm.z);
    }
    const pinStemsGeo = new THREE.BufferGeometry();
    pinStemsGeo.setAttribute('position', new THREE.Float32BufferAttribute(pinVerts, 3));

    return {
      contextEdges: mapData.contextGeometry ? new THREE.EdgesGeometry(mapData.contextGeometry, 24) : null,
      itenasEdges: mapData.itenasGeometry ? new THREE.EdgesGeometry(mapData.itenasGeometry, 20) : null,
      pinStemsGeo,
    };
  }, [mapData]);

  // Populate static InstancedMeshes (HVAC, rooftop antennas, 136 campus/roadside trees)
  useEffect(() => {
    if (!mapData) return;

    const dummy = new THREE.Object3D();

    if (hvacMeshRef.current) {
      mapData.hvacProps.forEach((p, idx) => {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.scale.set(p.sx, p.sy, p.sz);
        dummy.updateMatrix();
        hvacMeshRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      hvacMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (antennaMeshRef.current) {
      mapData.antennaProps.forEach((a, idx) => {
        dummy.position.set(a.x, a.y + a.height * 0.5, a.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, a.height, 1);
        dummy.updateMatrix();
        antennaMeshRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      antennaMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (treeTrunkMeshRef.current && treeCrownMeshRef.current) {
      mapData.treeInstances.forEach((tree, idx) => {
        const s = tree.scale;
        dummy.position.set(tree.x, 1.15 * s, tree.z);
        dummy.rotation.set(0, tree.rotY, 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        treeTrunkMeshRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(tree.x, 3.8 * s, tree.z);
        dummy.rotation.set(0, tree.rotY, 0);
        dummy.scale.set(s * 1.05, s * 1.45, s * 1.05);
        dummy.updateMatrix();
        treeCrownMeshRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      treeTrunkMeshRef.current.instanceMatrix.needsUpdate = true;
      treeCrownMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [mapData]);

  useEffect(() => {
    return () => {
      if (mapData) {
        mapData.contextGeometry?.dispose();
        mapData.itenasGeometry?.dispose();
        mapData.labIWillGeometry?.dispose();
        mapData.rektoratGeometry?.dispose();
        mapData.basketCourt?.geometry.dispose();
        mapData.mainRoadAsphaltGeometry?.dispose();
      }
      if (derivedGeos) {
        derivedGeos.contextEdges?.dispose();
        derivedGeos.itenasEdges?.dispose();
        derivedGeos.pinStemsGeo.dispose();
      }
    };
  }, [mapData, derivedGeos]);

  useFrame((state, delta) => {
    if (!mapData || !rootRef.current) return;

    if (paintedFramesRef.current < 3) {
      paintedFramesRef.current += 1;
      if (paintedFramesRef.current === 3) {
        useMissionStore.getState().setFirstFrameReady(true);
      }
    }

    const clampedDelta = Math.min(delta, 0.08);
    const { scrollProgress: prog } = useMissionStore.getState();

    // Strict 60 FPS culling:
    //  - Outdoor campus active during Act 1 (< 0.19) and re-activated cleanly for Act 4 & Act 5 (>= 0.574)
    //  - Completely hidden (visible = false) during Act 2 Interior & Act 3 Drone Studio (0.19 .. 0.574)
    const inAct1 = prog < 0.19;
    const inAct4Or5 = prog >= 0.574;
    if (!inAct1 && !inAct4Or5) {
      rootRef.current.visible = false;
      return;
    }

    const cityFade = inAct4Or5 ? 1 : 1 - smoothstep(0.18, 0.19, prog);
    rootRef.current.visible = cityFade > 0.01;
    if (!rootRef.current.visible) return;

    if (buildingsGroupRef.current) {
      buildingsGroupRef.current.scale.y = inAct4Or5 ? 1 : 0.08 + 0.92 * cityFade;
    }

    if (facadeRef.current) {
      facadeRef.current.itenas.uniforms.uFade.value = cityFade;
      facadeRef.current.context.uniforms.uFade.value = cityFade;
    }

    if (contextEdgeMatRef.current) contextEdgeMatRef.current.opacity = 0.24 * cityFade;
    if (itenasEdgeMatRef.current) itenasEdgeMatRef.current.opacity = 0.42 * cityFade;
    if (hvacMatRef.current) hvacMatRef.current.opacity = 0.92 * cityFade;
    if (antennaMatRef.current) antennaMatRef.current.opacity = 0.82 * cityFade;
    if (treeTrunkMatRef.current) treeTrunkMatRef.current.opacity = 0.9 * cityFade;
    if (treeCrownMatRef.current) treeCrownMatRef.current.opacity = 0.8 * cityFade;
    if (particlesMatRef.current) particlesMatRef.current.opacity = 0.22 * cityFade;
    if (pinStemsMatRef.current) {
      const pinIn = smoothstep(0.19, 0.23, prog);
      const pinOut = 1 - smoothstep(0.29, 0.35, prog);
      pinStemsMatRef.current.opacity = 0.42 * pinIn * pinOut;
    }

    driftClockRef.current += clampedDelta;
    if (particlesRef.current) {
      particlesRef.current.rotation.y += clampedDelta * 0.012;
      particlesRef.current.position.y = Math.sin(driftClockRef.current * 0.35) * 1.5;
    }

    // Cull non-primary 3D building labels that project behind the left HUD narrative card,
    // bottom-left StageNavigator, or top CompassTape so 3D pins never clutter HUD typography.
    const pinIn = smoothstep(0.19, 0.23, prog);
    const pinOut = 1 - smoothstep(0.29, 0.35, prog);
    const baseLabelAlpha = pinIn * pinOut;
    const projVec = labelProjRef.current;
    mapData.iconicLandmarks.forEach((lm, idx) => {
      const el = landmarkElRefs.current[idx];
      if (!el) return;
      if (baseLabelAlpha <= 0.02) {
        el.style.opacity = '0';
        return;
      }
      projVec.set(lm.x, lm.roofY + lm.stemHeight + 1.2, lm.z).project(state.camera);
      const behindCam = projVec.z > 1 || projVec.z < -1;
      const inLeftHudCard = !lm.isPrimary && projVec.x < -0.22 && projVec.y > -0.42 && projVec.y < 0.78;
      const inBottomLeftNav = !lm.isPrimary && projVec.x < -0.45 && projVec.y < -0.45;
      const inTopCompass = !lm.isPrimary && projVec.y > 0.74;
      const hidden = behindCam || inLeftHudCard || inBottomLeftNav || inTopCompass;
      el.style.opacity = hidden ? '0' : String(baseLabelAlpha);
    });
  });

  if (!mapData || !derivedGeos) return null;

  // Keep Act 1 pure full-screen cinema & hide outdoor 3D pins once inside Lab I-Will interior (>= 0.19)
  const pinEnter = Math.max(0, Math.min(1, (scrollProgress - 0.165) / 0.015));
  const pinExit = Math.max(0, Math.min(1, 1 - (scrollProgress - 0.182) / 0.008));
  const landmarkLabelOpacity = pinEnter * pinExit;
  const showLandmarkLabels =
    activeAct === 0 && scrollProgress < 0.19 && landmarkLabelOpacity > 0.05 && !selectedMemberId;

  return (
    <group ref={rootRef} name="itenas-city-layer">
      {/* Subtle floating atmospheric dust motes (soft circular sprite texture, zero square artifacts) */}
      <points ref={particlesRef} geometry={atmosphereGeo}>
        <pointsMaterial
          ref={particlesMatRef}
          map={particleTex}
          color="#cbd5e1"
          size={0.62}
          sizeAttenuation
          transparent
          alphaTest={0.01}
          blending={THREE.AdditiveBlending}
          opacity={0.22}
          depthWrite={false}
        />
      </points>

      {/* Subtle Campus & Corridor Ground Plane strictly below road (y = 0.00) to eliminate z-fighting */}
      <mesh position={[-12, -0.025, 22]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[460, 340]} />
        <meshStandardMaterial color="#0b0f18" roughness={0.96} metalness={0.04} />
      </mesh>

      {/* 1. Jl. PH. H. Mustofa 4-Lane Asphalt, Sidewalk, Orange Fence, Streetlights & Relaxed Traffic */}
      <MainCorridorRoad mapData={mapData} />

      <group ref={buildingsGroupRef}>
        {/* 1B. Opposite-Side (South of Jl. PH. H. Mustofa) Bandung Shophouses, Sidewalk, Curb & Shade Trees */}
        <OppositeShophouses mapData={mapData} />
        {/* 2. Plaza Signage `itenas`, Main Gate, "It's A Good Start" Wall, & Pos Satpam */}
        <ItenasFrontGate gateInfo={mapData.gateInfo} />

        {/* 3. Hero Landmark: Gedung Fasad Oranye / Elektro (way/120624414) + 72-Bike Parking */}
        <OrangeFacadeBuilding orangeObb={mapData.orangeFacadeObb} />

        {/* 4. Gedung Rektorat Itenas (way/120624435) + Roster, ATM Center, Pos Satpam & Twin Pylons */}
        <RektoratBuilding
          geometry={mapData.rektoratGeometry}
          obb={mapData.rektoratObb}
        />

        {/* 4. GSG Itenas (way/120624422) + Parking Apron & Fan Palms */}
        <GsgBuilding obb={mapData.gsgObb} />

        {/* 5. Cafetaria Itenas (way/547802063) with Terracotta Hip Roof */}
        <CafetariaBuilding obb={mapData.cafetariaObb} />

        {/* 6. Central Courtyard: Parking Lot (16 Instanced Cars), Tennis Court, & Masjid Itenas */}
        <CentralParkingLot />
        <TennisCourt />
        <MasjidBuilding obb={mapData.masjidObb} />

        {/* 6B. Signature Itenas Campus Details: Hex Paving, Yellow Arrows, Planters & Junction Signs */}
        <CampusCorridorDetails mapData={mapData} />

        {/* 6C. Upgraded Act 4 Route Landmarks: Teknik Mesin, Student Center, UPT Perpustakaan, Lapbas & Corridor Roads */}
        <Act4RouteLandmarks mapData={mapData} />

        {/* 7. Gedung Sistem Informatika / Lab I-Will (way/120624409) */}
        <InformaticsBuilding mapData={mapData} />

        {/* Generic Surrounding Neighborhood Buildings & Posters Hotel (Merged 1 Draw Call) */}
        {mapData.contextGeometry && (
          <group>
            <mesh geometry={mapData.contextGeometry} material={contextFacade.material} />
            {derivedGeos.contextEdges && (
              <lineSegments geometry={derivedGeos.contextEdges}>
                <lineBasicMaterial
                  ref={contextEdgeMatRef}
                  color="#1e293b"
                  transparent
                  opacity={0.24}
                />
              </lineSegments>
            )}
          </group>
        )}

        {/* Other Itenas Faculty Buildings (Perpustakaan, Student Center, Arsitektur, Sipil, Mesin, etc.) */}
        {mapData.itenasGeometry && (
          <group>
            <mesh geometry={mapData.itenasGeometry} material={itenasFacade.material} />
            {derivedGeos.itenasEdges && (
              <lineSegments geometry={derivedGeos.itenasEdges}>
                <lineBasicMaterial
                  ref={itenasEdgeMatRef}
                  color="#475569"
                  transparent
                  opacity={0.42}
                />
              </lineSegments>
            )}
          </group>
        )}

        {/* Campus Rooftop Technical Details (InstancedMesh HVAC & Antennas) */}
        {mapData.hvacProps.length > 0 && (
          <instancedMesh
            ref={hvacMeshRef}
            args={[undefined, undefined, mapData.hvacProps.length]}
          >
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial
              ref={hvacMatRef}
              color="#222c3e"
              roughness={0.6}
              metalness={0.42}
              transparent
              opacity={0.92}
            />
          </instancedMesh>
        )}

        {mapData.antennaProps.length > 0 && (
          <instancedMesh
            ref={antennaMeshRef}
            args={[undefined, undefined, mapData.antennaProps.length]}
          >
            <cylinderGeometry args={[0.055, 0.09, 1, 6]} />
            <meshStandardMaterial
              ref={antennaMatRef}
              color="#64748b"
              roughness={0.4}
              metalness={0.7}
              transparent
              opacity={0.82}
            />
          </instancedMesh>
        )}

        {/* Lapangan Basket Itenas (way/1261353835) now rendered with full court, hoops, chain-link fence & floodlights in Act4RouteLandmarks */}

        {/* 136 Low-Poly Campus & Roadside Trees (InstancedMesh) */}
        {mapData.treeInstances.length > 0 && (
          <group>
            <instancedMesh
              ref={treeTrunkMeshRef}
              args={[undefined, undefined, mapData.treeInstances.length]}
            >
              <cylinderGeometry args={[0.18, 0.32, 2.3, 5]} />
              <meshStandardMaterial
                ref={treeTrunkMatRef}
                color="#26201b"
                roughness={0.95}
                transparent
                opacity={0.9}
              />
            </instancedMesh>
            <instancedMesh
              ref={treeCrownMeshRef}
              args={[undefined, undefined, mapData.treeInstances.length]}
            >
              <octahedronGeometry args={[1.95, 0]} />
              <meshStandardMaterial
                ref={treeCrownMatRef}
                color="#18332a"
                roughness={0.86}
                flatShading
                transparent
                opacity={0.8}
              />
            </instancedMesh>
          </group>
        )}
      </group>

      {/* Iconic Campus Building Vertical Stems & Minimalist 3D Pin Labels (Overview + Act 2) */}
      <lineSegments geometry={derivedGeos.pinStemsGeo}>
        <lineBasicMaterial
          ref={pinStemsMatRef}
          color="#94a3b8"
          transparent
          opacity={0}
        />
      </lineSegments>

      {showLandmarkLabels &&
        mapData.iconicLandmarks.map((lm, idx) => (
          <Html
            key={lm.id}
            position={[lm.x, lm.roofY + lm.stemHeight + 1.2, lm.z]}
            center
            zIndexRange={[10, 0]}
          >
            <div
              ref={(el) => {
                landmarkElRefs.current[idx] = el;
              }}
              style={{ opacity: landmarkLabelOpacity }}
              className={`font-hud pointer-events-none whitespace-nowrap border-l px-1.5 py-0.5 text-[10px] leading-none tracking-wider transition-opacity ${
                lm.isPrimary
                  ? 'border-amber-400 bg-[#070a12]/88 text-amber-200'
                  : 'border-slate-500/80 bg-[#070a12]/80 text-slate-200'
              }`}
            >
              {lm.label}
            </div>
          </Html>
        ))}
    </group>
  );
}
