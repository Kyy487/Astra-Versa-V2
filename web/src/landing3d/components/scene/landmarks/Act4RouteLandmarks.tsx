import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { ParsedMapData } from '../../../utils/geojsonToThree';
import {
  createExposedBrickTexture,
  createMonumentSignTexture,
  createPerpustakaanFacadeTexture,
  createTeknikMesinFacadeTexture,
} from '../../../utils/act4LandmarkTextures';
import { StudentCenterBuilding } from './StudentCenterBuilding';
import { UptPerpustakaanBuilding } from './UptPerpustakaanBuilding';
import { WallClimbingTower } from './WallClimbingTower';
import { TribunBuilding } from './TribunBuilding';
import { VolleyballCourt } from './VolleyballCourt';
import { KlinikItenasBuilding } from './KlinikItenasBuilding';
import { LapbasCourt } from './LapbasCourt';
import { createBlackWhiteCurbTexture } from '../../../utils/frontageTextures';
import {
  createBuildingPlaqueTexture,
  createHexPavingTexture,
  createYellowRoadArrowTexture,
} from '../../../utils/campusDetailsTextures';

interface Props {
  mapData: ParsedMapData;
}

type Pt3 = [number, number, number];

function buildCorridorRibbon(
  pts: Pt3[],
  halfW: number,
  y: number
): THREE.BufferGeometry | null {
  if (pts.length < 2) return null;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let accum = 0;

  for (let i = 0; i < pts.length; i += 1) {
    const curr = pts[i];
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const dx = next[0] - prev[0];
    const dz = next[2] - prev[2];
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;
    if (i > 0) accum += Math.hypot(curr[0] - pts[i - 1][0], curr[2] - pts[i - 1][2]);

    positions.push(curr[0] - nx * halfW, y, curr[2] - nz * halfW);
    positions.push(curr[0] + nx * halfW, y, curr[2] + nz * halfW);
    normals.push(0, 1, 0, 0, 1, 0);
    uvs.push(0, accum / 1.6, 1, accum / 1.6);

    if (i < pts.length - 1) {
      const b = i * 2;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Upgraded 5 Route Landmarks & Connecting Corridor Roads for Act 4 (strictly ZERO new dynamic lights):
 *  1. WP-01 Gedung Informatika (Gedung 2) forecourt hex paving, orange floor bands & plaque
 *  2. WP-02 Gedung Teknik Mesin (facade, warm windows, orange corridor band, stairs, brick monument, cypress trees)
 *  3. Student Center Itenas iconic low-poly silhouette (orange + grey cylinders, yellow box, white tent canopy)
 *  4. WP-03 UPT Perpustakaan (cream walls, warm study windows, dark blue-grey barrel-vault canopy, brick monument)
 *  5. WP-04 Lapangan Basket / Lapbas (crisp court texture, 2 hoops, concrete + chain-link fence, 4 emissive floodlights)
 *  6. Connecting internal corridor roads with black-white kanstin curbs & yellow arrows
 */
export function Act4RouteLandmarks({ mapData }: Props) {
  const cypressTrunkRef = useRef<THREE.InstancedMesh>(null);
  const cypressCrown1Ref = useRef<THREE.InstancedMesh>(null);
  const cypressCrown2Ref = useRef<THREE.InstancedMesh>(null);

  const assets = useMemo(() => {
    const mesin = createTeknikMesinFacadeTexture();
    const perpus = createPerpustakaanFacadeTexture();
    const brickTex = createExposedBrickTexture();
    const mesinSignTex = createMonumentSignTexture('TEKNIK MESIN', 'FAKULTAS TEKNOLOGI INDUSTRI');
    const perpusSignTex = createMonumentSignTexture('UPT PERPUSTAKAAN', 'INSTITUT TEKNOLOGI NASIONAL');
    const curbTex = createBlackWhiteCurbTexture();
    const hexTex = createHexPavingTexture(7, 4);
    const arrowTex = createYellowRoadArrowTexture();
    const g2PlaqueTex = createBuildingPlaqueTexture('G-02', 'INFORMATIKA');

    // Connecting corridor asphalt + kanstin ribbons + yellow directional arrows
    const roadGeos: THREE.BufferGeometry[] = [];
    const curbGeos: THREE.BufferGeometry[] = [];
    const roadArrows: { x: number; z: number; rotY: number }[] = [];

    for (const line of mapData.act4CorridorRoads) {
      const road = buildCorridorRibbon(line, 3.4, 0.025);
      if (road) roadGeos.push(road);

      // Left & right narrow black-white kanstin strips along corridor road edges
      for (const side of [-1, 1]) {
        const edgePts: Pt3[] = line.map((p, idx) => {
          const prev = line[Math.max(0, idx - 1)];
          const next = line[Math.min(line.length - 1, idx + 1)];
          const dx = next[0] - prev[0];
          const dz = next[2] - prev[2];
          const len = Math.hypot(dx, dz) || 1;
          const nx = -dz / len;
          const nz = dx / len;
          return [p[0] + nx * 3.62 * side, 0.06, p[2] + nz * 3.62 * side];
        });
        const curb = buildCorridorRibbon(edgePts, 0.2, 0.065);
        if (curb) curbGeos.push(curb);
      }

      // Sparse yellow arrows along each corridor road
      for (let i = 0; i < line.length - 1; i += 1) {
        const a = line[i];
        const b = line[i + 1];
        const dx = b[0] - a[0];
        const dz = b[2] - a[2];
        const segLen = Math.hypot(dx, dz);
        if (segLen < 16) continue;
        const tx = dx / segLen;
        const tz = dz / segLen;
        roadArrows.push({
          x: (a[0] + b[0]) * 0.5,
          z: (a[2] + b[2]) * 0.5,
          rotY: Math.atan2(-tx, -tz),
        });
      }
    }

    // 5 slender cypress/cemara trees along Teknik Mesin's corridor edge (cleanly avoiding stairs & monument)
    const cypressOffsets: [number, number][] = [];
    if (mapData.teknikMesinObb) {
      const halfW = mapData.teknikMesinObb.width * 0.5;
      const halfD = mapData.teknikMesinObb.depth * 0.5;
      const candidateFracs = [-0.62, -0.28, -0.05, 0.56, 0.84];
      for (const frac of candidateFracs) {
        cypressOffsets.push([halfW * frac, halfD + 2.05]);
      }
    }

    return {
      mesinMap: mesin.map,
      mesinEmissive: mesin.emissiveMap,
      perpusMap: perpus.map,
      perpusEmissive: perpus.emissiveMap,
      brickTex,
      mesinSignTex,
      perpusSignTex,
      curbTex,
      hexTex,
      arrowTex,
      g2PlaqueTex,
      roadGeos,
      curbGeos,
      roadArrows,
      cypressOffsets,
    };
  }, [mapData.act4CorridorRoads, mapData.teknikMesinObb]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (
      cypressTrunkRef.current &&
      cypressCrown1Ref.current &&
      cypressCrown2Ref.current &&
      assets.cypressOffsets.length > 0
    ) {
      assets.cypressOffsets.forEach(([cx, cz], idx) => {
        const s = 0.88 + (idx % 3) * 0.12;
        dummy.position.set(cx, 0.9 * s, cz);
        dummy.rotation.set(0, idx * 0.7, 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        cypressTrunkRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(cx, 2.75 * s, cz);
        dummy.updateMatrix();
        cypressCrown1Ref.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(cx, 4.45 * s, cz);
        dummy.scale.set(s * 0.72, s * 0.85, s * 0.72);
        dummy.updateMatrix();
        cypressCrown2Ref.current!.setMatrixAt(idx, dummy.matrix);
      });
      cypressTrunkRef.current.instanceMatrix.needsUpdate = true;
      cypressCrown1Ref.current.instanceMatrix.needsUpdate = true;
      cypressCrown2Ref.current.instanceMatrix.needsUpdate = true;
    }
  }, [assets.cypressOffsets]);

  useEffect(() => {
    return () => {
      assets.mesinMap.dispose();
      assets.mesinEmissive.dispose();
      assets.perpusMap.dispose();
      assets.perpusEmissive.dispose();
      assets.brickTex.dispose();
      assets.mesinSignTex.dispose();
      assets.perpusSignTex.dispose();
      assets.curbTex.dispose();
      assets.hexTex.dispose();
      assets.arrowTex.dispose();
      assets.g2PlaqueTex.dispose();
      assets.roadGeos.forEach((g) => g.dispose());
      assets.curbGeos.forEach((g) => g.dispose());
    };
  }, [assets]);

  const {
    labIWillObb,
    teknikMesinObb,
    studentCenterObb,
    perpustakaanObb,
    wp3LibraryObb,
    tribunObb,
    basketCourtObb,
  } = mapData;

  return (
    <group name="act4-route-landmarks">
      {/* ==================================================================== */}
      {/* 0. CONNECTING CORRIDOR ROADS (Asphalt + Black-White Curb + Arrows)   */}
      {/* ==================================================================== */}
      {assets.roadGeos.map((geo, idx) => (
        <mesh key={`croad-${idx}`} geometry={geo}>
          <meshStandardMaterial
            color="#181e28"
            roughness={0.9}
            metalness={0.04}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {assets.curbGeos.map((geo, idx) => (
        <mesh key={`ccurb-${idx}`} geometry={geo}>
          <meshStandardMaterial
            map={assets.curbTex}
            emissive="#ffffff"
            emissiveMap={assets.curbTex}
            emissiveIntensity={0.12}
            roughness={0.82}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {assets.roadArrows.map((ar, idx) => (
        <mesh
          key={`carrow-${idx}`}
          position={[ar.x, 0.042, ar.z]}
          rotation={[-Math.PI / 2, 0, ar.rotY]}
        >
          <planeGeometry args={[1.35, 2.8]} />
          <meshStandardMaterial
            map={assets.arrowTex}
            emissive="#eab308"
            emissiveMap={assets.arrowTex}
            emissiveIntensity={0.24}
            transparent
            alphaTest={0.1}
            depthWrite={false}
            roughness={0.82}
          />
        </mesh>
      ))}

      {/* ==================================================================== */}
      {/* 1. WP-01 GEDUNG INFORMATIKA (GEDUNG 2) FORECOURT & ORANGE TRIM       */}
      {/* ==================================================================== */}
      {labIWillObb && (
        <group position={labIWillObb.center} rotation={[0, labIWillObb.rotY, 0]}>
          {/* Hexagonal paving forecourt apron along west launch corridor */}
          <mesh position={[-labIWillObb.width * 0.5 - 3.6, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[6.4, labIWillObb.depth + 2.5]} />
            <meshStandardMaterial map={assets.hexTex} roughness={0.9} metalness={0.04} />
          </mesh>
          {/* Thin horizontal Itenas orange floor-divider strips wrapping front/west corridor wall */}
          {[3.8, 7.6, 11.4].map((fy, idx) => (
            <mesh key={`g2-trim-${idx}`} position={[-labIWillObb.width * 0.5 - 0.14, fy, 0]}>
              <boxGeometry args={[0.14, 0.18, labIWillObb.depth - 0.4]} />
              <meshStandardMaterial
                color="#e85a1c"
                emissive="#e85a1c"
                emissiveIntensity={0.18}
                roughness={0.5}
              />
            </mesh>
          ))}
          {/* Clean Orange Building Marker Plaque (G-02 / INFORMATIKA) */}
          <group
            position={[-labIWillObb.width * 0.5 - 0.22, 4.4, labIWillObb.depth * 0.5 - 2.6]}
            rotation={[0, -Math.PI / 2, 0]}
          >
            <mesh>
              <boxGeometry args={[1.55, 1.15, 0.1]} />
              <meshStandardMaterial color="#252e3d" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0, 0.06]}>
              <planeGeometry args={[1.45, 1.06]} />
              <meshStandardMaterial
                map={assets.g2PlaqueTex}
                emissive="#ffe5cf"
                emissiveMap={assets.g2PlaqueTex}
                emissiveIntensity={0.34}
                roughness={0.45}
              />
            </mesh>
          </group>
        </group>
      )}

      {/* ==================================================================== */}
      {/* 2. WP-02 GEDUNG TEKNIK MESIN (way/120624431)                         */}
      {/* ==================================================================== */}
      {teknikMesinObb && (
        <group
          name="teknik-mesin-building"
          position={teknikMesinObb.center}
          rotation={[0, teknikMesinObb.rotY, 0]}
        >
          {(() => {
            const w = teknikMesinObb.width;
            const h = teknikMesinObb.height;
            const d = teknikMesinObb.depth;
            const halfW = w * 0.5;
            const halfD = d * 0.5;
            const roofRise = 1.9;
            const slopeAngle = Math.atan2(roofRise, halfD + 0.45);
            const slopeLen = Math.hypot(halfD + 0.55, roofRise);

            return (
              <>
                {/* Solid 3-floor cream-grey-brown concrete structural volume */}
                <mesh position={[0, h * 0.5, 0]}>
                  <boxGeometry args={[w, h, d]} />
                  <meshStandardMaterial color="#b9b0a3" roughness={0.9} metalness={0.02} />
                </mesh>

                {/* Front (+Z corridor-facing) & Rear (-Z) facades with ~35% warm emissiveMap / ~65% dark night glass */}
                {[1, -1].map((side) => (
                  <mesh
                    key={side}
                    position={[0, h * 0.5, side * (halfD + 0.04)]}
                    rotation={[0, side === 1 ? 0 : Math.PI, 0]}
                  >
                    <planeGeometry args={[w - 0.2, h - 0.16]} />
                    <meshStandardMaterial
                      map={assets.mesinMap}
                      emissive="#ffffff"
                      emissiveMap={assets.mesinEmissive}
                      emissiveIntensity={0.5}
                      roughness={0.38}
                      metalness={0.18}
                    />
                  </mesh>
                ))}

                {/* Protruding concrete structural columns between window bays on corridor wall */}
                {[-0.4, -0.2, 0, 0.2, 0.4].map((frac, cIdx) => (
                  <mesh key={`tm-col-${cIdx}`} position={[w * frac, h * 0.5, halfD + 0.11]}>
                    <boxGeometry args={[0.3, h, 0.18]} />
                    <meshStandardMaterial color="#9197a0" roughness={0.88} metalness={0.04} />
                  </mesh>
                ))}

                {/* Thin crisp horizontal Itenas orange corridor-edge strips per floor (no oversized orange roof block) */}
                {[3.82, 7.62].map((fy, fIdx) => (
                  <mesh key={`tm-strip-${fIdx}`} position={[0, fy, halfD + 0.18]}>
                    <boxGeometry args={[w + 0.24, 0.2, 0.24]} />
                    <meshStandardMaterial
                      color="#df581c"
                      emissive="#df581c"
                      emissiveIntensity={0.14}
                      roughness={0.52}
                    />
                  </mesh>
                ))}

                {/* Clean dark concrete roof cornice & proportional muted-terracotta pitched gable roof */}
                <mesh position={[0, h + 0.12, 0]}>
                  <boxGeometry args={[w + 0.6, 0.24, d + 0.6]} />
                  <meshStandardMaterial color="#3c434f" roughness={0.84} />
                </mesh>
                {/* Left (-Z) & Right (+Z) pitched muted-terracotta roof slopes */}
                <mesh
                  position={[0, h + 0.22 + roofRise * 0.5, halfD * 0.5]}
                  rotation={[slopeAngle, 0, 0]}
                >
                  <boxGeometry args={[w + 0.8, 0.16, slopeLen]} />
                  <meshStandardMaterial color="#4a3128" roughness={0.88} metalness={0.04} />
                </mesh>
                <mesh
                  position={[0, h + 0.22 + roofRise * 0.5, -halfD * 0.5]}
                  rotation={[-slopeAngle, 0, 0]}
                >
                  <boxGeometry args={[w + 0.8, 0.16, slopeLen]} />
                  <meshStandardMaterial color="#4a3128" roughness={0.88} metalness={0.04} />
                </mesh>
                {/* Dark roof ridge cap */}
                <mesh position={[0, h + 0.24 + roofRise, 0]}>
                  <boxGeometry args={[w + 0.86, 0.2, 0.36]} />
                  <meshStandardMaterial color="#32231e" roughness={0.86} />
                </mesh>

                {/* Simple Exterior Concrete Staircase on Corridor Corner */}
                <group position={[-halfW + 3.0, 0, halfD + 1.1]}>
                  <mesh position={[0, 1.9, 0]} rotation={[0, 0, 0.52]}>
                    <boxGeometry args={[4.2, 0.24, 1.55]} />
                    <meshStandardMaterial color="#9aa3b0" roughness={0.86} />
                  </mesh>
                  <mesh position={[1.85, 3.05, 0]}>
                    <boxGeometry args={[1.45, 0.24, 1.65]} />
                    <meshStandardMaterial color="#8791a0" roughness={0.86} />
                  </mesh>
                  <mesh position={[0, 2.38, 0.74]} rotation={[0, 0, 0.52]}>
                    <boxGeometry args={[4.2, 0.82, 0.08]} />
                    <meshStandardMaterial color="#334155" roughness={0.65} metalness={0.45} />
                  </mesh>
                </group>

                {/* Standalone Roadside Monument: Dark Grey Concrete "TEKNIK MESIN" + 2 Red-Brick Pillars with White Caps */}
                <group position={[5.2, 0, halfD + 2.45]}>
                  {/* Concrete base plinth */}
                  <mesh position={[0, 0.12, 0]}>
                    <boxGeometry args={[5.2, 0.24, 0.92]} />
                    <meshStandardMaterial color="#4b5360" roughness={0.9} />
                  </mesh>
                  {/* Central dark concrete sign block */}
                  <mesh position={[0, 0.98, 0]}>
                    <boxGeometry args={[3.4, 1.4, 0.38]} />
                    <meshStandardMaterial color="#252c38" roughness={0.84} />
                  </mesh>
                  <mesh position={[0, 0.98, 0.21]}>
                    <planeGeometry args={[3.3, 1.3]} />
                    <meshStandardMaterial
                      map={assets.mesinSignTex}
                      emissive="#f8fafc"
                      emissiveMap={assets.mesinSignTex}
                      emissiveIntensity={0.32}
                      roughness={0.5}
                    />
                  </mesh>
                  {/* 2 Exposed Red-Brick Pillars with White Caps */}
                  {[-2.05, 2.05].map((px, pIdx) => (
                    <group key={pIdx} position={[px, 0, 0]}>
                      <mesh position={[0, 1.12, 0]}>
                        <boxGeometry args={[0.68, 2.1, 0.68]} />
                        <meshStandardMaterial map={assets.brickTex} roughness={0.9} metalness={0} />
                      </mesh>
                      <mesh position={[0, 2.22, 0]}>
                        <boxGeometry args={[0.82, 0.16, 0.82]} />
                        <meshStandardMaterial color="#e8edf2" roughness={0.72} />
                      </mesh>
                    </group>
                  ))}
                </group>

                {/* 5 Slender Cypress (Cemara) Trees along Teknik Mesin roadside (InstancedMesh) */}
                {assets.cypressOffsets.length > 0 && (
                  <group>
                    <instancedMesh
                      ref={cypressTrunkRef}
                      args={[undefined, undefined, assets.cypressOffsets.length]}
                    >
                      <cylinderGeometry args={[0.1, 0.16, 1.8, 6]} />
                      <meshStandardMaterial color="#2e241d" roughness={0.95} />
                    </instancedMesh>
                    <instancedMesh
                      ref={cypressCrown1Ref}
                      args={[undefined, undefined, assets.cypressOffsets.length]}
                    >
                      <coneGeometry args={[0.92, 3.2, 7]} />
                      <meshStandardMaterial color="#183929" roughness={0.88} flatShading />
                    </instancedMesh>
                    <instancedMesh
                      ref={cypressCrown2Ref}
                      args={[undefined, undefined, assets.cypressOffsets.length]}
                    >
                      <coneGeometry args={[0.72, 2.6, 7]} />
                      <meshStandardMaterial color="#1d4431" roughness={0.88} flatShading />
                    </instancedMesh>
                  </group>
                )}
              </>
            );
          })()}
        </group>
      )}

      {/* ==================================================================== */}
      {/* 3. STUDENT CENTER ITENAS (way/547802054) — MODULAR OVERHAUL (sc.jpg) */}
      {/* ==================================================================== */}
      {studentCenterObb && <StudentCenterBuilding obb={studentCenterObb} />}

      {/* ==================================================================== */}
      {/* 4. WP-02/03 CORRIDOR FRONT BUILDING (way/120624410)                  */}
      {/* ==================================================================== */}
      {perpustakaanObb && (
        <group
          name="upt-perpustakaan-building"
          position={perpustakaanObb.center}
          rotation={[0, perpustakaanObb.rotY, 0]}
        >
          {(() => {
            const w = perpustakaanObb.width;
            const h = perpustakaanObb.height;
            const d = perpustakaanObb.depth;
            const halfD = d * 0.5;
            const roofRise = 2.0;
            const slopeAngle = Math.atan2(roofRise, halfD + 0.45);
            const slopeLen = Math.hypot(halfD + 0.55, roofRise);

            return (
              <>
                {/* Solid 4-floor cream-grey concrete structural core */}
                <mesh position={[0, h * 0.5, 0]}>
                  <boxGeometry args={[w, h, d]} />
                  <meshStandardMaterial color="#bdb5a7" roughness={0.9} metalness={0.02} />
                </mesh>

                {/* Front (+Z) & Rear (-Z) articulated facades with ~35% warm emissiveMap / ~65% dark night glass */}
                {[1, -1].map((side) => (
                  <mesh
                    key={side}
                    position={[0, h * 0.5, side * (halfD + 0.04)]}
                    rotation={[0, side === 1 ? 0 : Math.PI, 0]}
                  >
                    <planeGeometry args={[w - 0.3, h - 0.16]} />
                    <meshStandardMaterial
                      map={assets.perpusMap}
                      emissive="#ffffff"
                      emissiveMap={assets.perpusEmissive}
                      emissiveIntensity={0.48}
                      roughness={0.38}
                      metalness={0.18}
                    />
                  </mesh>
                ))}

                {/* Protruding concrete vertical structural columns between window bays on corridor wall */}
                {[-0.375, -0.125, 0.125, 0.375].map((frac, cIdx) => (
                  <mesh key={`prp-col-${cIdx}`} position={[w * frac, h * 0.5, halfD + 0.11]}>
                    <boxGeometry args={[0.32, h, 0.18]} />
                    <meshStandardMaterial color="#9197a0" roughness={0.88} metalness={0.04} />
                  </mesh>
                ))}

                {/* Thin crisp horizontal Itenas orange corridor-edge strips per floor (replaces thick orange roof block) */}
                {[3.82, 7.62, 11.42].map((fy, fIdx) => (
                  <mesh key={`prp-strip-${fIdx}`} position={[0, fy, halfD + 0.18]}>
                    <boxGeometry args={[w + 0.24, 0.2, 0.24]} />
                    <meshStandardMaterial
                      color="#df581c"
                      emissive="#df581c"
                      emissiveIntensity={0.14}
                      roughness={0.52}
                    />
                  </mesh>
                ))}

                {/* Clean dark concrete roof cornice & proportional muted-terracotta pitched gable roof */}
                <mesh position={[0, h + 0.12, 0]}>
                  <boxGeometry args={[w + 0.6, 0.24, d + 0.6]} />
                  <meshStandardMaterial color="#3c434f" roughness={0.84} />
                </mesh>
                <mesh
                  position={[0, h + 0.22 + roofRise * 0.5, halfD * 0.5]}
                  rotation={[slopeAngle, 0, 0]}
                >
                  <boxGeometry args={[w + 0.8, 0.16, slopeLen]} />
                  <meshStandardMaterial color="#4a3128" roughness={0.88} metalness={0.04} />
                </mesh>
                <mesh
                  position={[0, h + 0.22 + roofRise * 0.5, -halfD * 0.5]}
                  rotation={[-slopeAngle, 0, 0]}
                >
                  <boxGeometry args={[w + 0.8, 0.16, slopeLen]} />
                  <meshStandardMaterial color="#4a3128" roughness={0.88} metalness={0.04} />
                </mesh>
                <mesh position={[0, h + 0.24 + roofRise, 0]}>
                  <boxGeometry args={[w + 0.86, 0.2, 0.36]} />
                  <meshStandardMaterial color="#32231e" roughness={0.86} />
                </mesh>

                {/* Dark Blue-Grey Curved Barrel-Vault Main Entrance Canopy (+Z South) */}
                <group position={[0, 0, halfD + 2.4]}>
                  {[-4.2, 4.2].map((px, idx) =>
                    [-1.4, 1.4].map((pz, j) => (
                      <mesh key={`pc-${idx}-${j}`} position={[px, 2.05, pz]}>
                        <cylinderGeometry args={[0.14, 0.16, 4.1, 8]} />
                        <meshStandardMaterial color="#475569" metalness={0.68} roughness={0.4} />
                      </mesh>
                    ))
                  )}
                  <mesh position={[0, 2.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[4.6, 4.6, 4.8, 20, 1, true, -0.78, 1.56]} />
                    <meshStandardMaterial
                      color="#26354a"
                      roughness={0.48}
                      metalness={0.42}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                  <mesh position={[0, 1.85, -2.32]}>
                    <planeGeometry args={[7.4, 3.5]} />
                    <meshStandardMaterial
                      color="#211c16"
                      emissive="#fcd38a"
                      emissiveIntensity={0.42}
                      roughness={0.22}
                    />
                  </mesh>
                </group>

                {/* Roadside Monument with Twin Red-Brick Pillars */}
                <group position={[-11.5, 0, halfD + 2.8]}>
                  <mesh position={[0, 0.92, 0]}>
                    <boxGeometry args={[3.6, 1.4, 0.38]} />
                    <meshStandardMaterial color="#252c38" roughness={0.82} />
                  </mesh>
                  <mesh position={[0, 0.92, 0.21]}>
                    <planeGeometry args={[3.5, 1.3]} />
                    <meshStandardMaterial
                      map={assets.perpusSignTex}
                      emissive="#f8fafc"
                      emissiveMap={assets.perpusSignTex}
                      emissiveIntensity={0.32}
                      roughness={0.48}
                    />
                  </mesh>
                  {[-2.15, 2.15].map((px, pIdx) => (
                    <group key={pIdx} position={[px, 0, 0]}>
                      <mesh position={[0, 1.05, 0]}>
                        <boxGeometry args={[0.68, 2.1, 0.68]} />
                        <meshStandardMaterial map={assets.brickTex} roughness={0.9} metalness={0} />
                      </mesh>
                      <mesh position={[0, 2.16, 0]}>
                        <boxGeometry args={[0.8, 0.16, 0.8]} />
                        <meshStandardMaterial color="#e8edf2" roughness={0.72} />
                      </mesh>
                    </group>
                  ))}
                </group>
              </>
            );
          })()}
        </group>
      )}

      {/* ==================================================================== */}
      {/* 4B. WP-02/03 UPT PERPUSTAKAAN EXTERIOR (way/120624440 before SC)     */}
      {/* ==================================================================== */}
      {wp3LibraryObb && <UptPerpustakaanBuilding obb={wp3LibraryObb} />}

      {/* ==================================================================== */}
      {/* 5. TRIBUN, WALL CLIMBING, VOLLEYBALL COURT, KLINIK ITENAS, & LAPBAS  */}
      {/* ==================================================================== */}
      {tribunObb && <TribunBuilding obb={tribunObb} />}
      <WallClimbingTower />
      <VolleyballCourt />
      <KlinikItenasBuilding />
      {basketCourtObb && <LapbasCourt obb={basketCourtObb} />}
    </group>
  );
}
