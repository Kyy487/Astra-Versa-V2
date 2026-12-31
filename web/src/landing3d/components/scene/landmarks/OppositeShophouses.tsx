import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { ParsedMapData } from '../../../utils/geojsonToThree';
import {
  createBlackWhiteCurbTexture,
  createConcreteSidewalkTexture,
} from '../../../utils/frontageTextures';
import {
  createRoofTileTexture,
  createShopSignTexture,
  createShophouseFacadeTexture,
  type ShophouseVariant,
} from '../../../utils/shophouseTextures';

interface Props {
  mapData: ParsedMapData;
}

type Pt3 = [number, number, number];

interface ShophouseSpec {
  x: number;
  z: number;
  rotY: number;
  width: number;
  depth: number;
  height: number;
  roofH: number;
  floors: 1 | 2;
  variant: ShophouseVariant;
  roofKind: 'gable' | 'hip';
  roofTone: 'terracotta' | 'slate';
  wallHex: string;
  hasSign: boolean;
}

const ROAD_Y = 0.0;
const SIDEWALK_Y = 0.06;
const CURB_TOP_Y = 0.095;
const SOUTH_SIDEWALK_INNER = 7.45;
const SOUTH_SIDEWALK_OUTER = 11.15;
const SHOPHOUSE_FRONT_OFFSET = 12.1; // Strictly behind south sidewalk outer edge (11.15m) & white road line (7.4m)
const SIDEWALK_TILE_REPEAT_M = 4.6;
const CURB_STRIPE_CYCLE_M = 1.6;

function seeded(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function resamplePath(pts: Pt3[], step: number): Pt3[] {
  if (pts.length < 2) return pts.slice();
  const out: Pt3[] = [pts[0]];
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i];
    const b = pts[i + 1];
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const n = Math.max(1, Math.ceil(len / step));
    for (let k = 1; k <= n; k += 1) {
      const t = k / n;
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
    }
  }
  return out;
}

function makeGeo(
  positions: number[],
  normals: number[],
  uvs: number[],
  indices: number[]
): THREE.BufferGeometry | null {
  if (positions.length === 0 || indices.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Unit gable-roof triangular prism (width 1 along X, depth 1 along Z, height 1 along Y, base at y=0)
 * with verified outward CCW normals and clean planar UVs for roof tile textures.
 */
function createUnitGableRoofGeometry(): THREE.BufferGeometry {
  const positions = new Float32Array([
    // Front slope (+Z)
    -0.5, 0, 0.5,
    0.5, 0, 0.5,
    0.5, 1, 0,
    -0.5, 0, 0.5,
    0.5, 1, 0,
    -0.5, 1, 0,
    // Back slope (-Z)
    0.5, 0, -0.5,
    -0.5, 0, -0.5,
    -0.5, 1, 0,
    0.5, 0, -0.5,
    -0.5, 1, 0,
    0.5, 1, 0,
    // Right gable wall (+X)
    0.5, 0, 0.5,
    0.5, 0, -0.5,
    0.5, 1, 0,
    // Left gable wall (-X)
    -0.5, 0, -0.5,
    -0.5, 0, 0.5,
    -0.5, 1, 0,
  ]);
  const uvs = new Float32Array([
    0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 0.5, 1,
    0, 0, 1, 0, 0.5, 1,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Opposite-side (South of Jl. PH. H. Mustofa) Bandung roadside architecture:
 * - Grey concrete sidewalk & black-white kanstin curb cleanly outside the south white road edge
 * - Row of 1- & 2-story solid opaque shophouses / warungs / fotokopi with pitched terracotta & slate roofs
 * - Canopies/teritisan, slim warm shop signboards (emissive only, zero dynamic lights), & instanced shade trees
 */
export function OppositeShophouses({ mapData }: Props) {
  const treeTrunkRef = useRef<THREE.InstancedMesh>(null);
  const treeCrownRef = useRef<THREE.InstancedMesh>(null);

  const assets = useMemo(() => {
    const facade1 = [
      createShophouseFacadeTexture(0, 1),
      createShophouseFacadeTexture(1, 1),
      createShophouseFacadeTexture(2, 1),
    ];
    const facade2 = [
      createShophouseFacadeTexture(0, 2),
      createShophouseFacadeTexture(1, 2),
      createShophouseFacadeTexture(2, 2),
    ];
    const signs = [
      createShopSignTexture(0),
      createShopSignTexture(1),
      createShopSignTexture(2),
    ];
    const terracottaRoof = createRoofTileTexture('#643828');
    const slateRoof = createRoofTileTexture('#2c313a');
    const sidewalkTex = createConcreteSidewalkTexture();
    const curbTex = createBlackWhiteCurbTexture();
    const gableGeo = createUnitGableRoofGeometry();

    // Shared solid opaque materials (strictly transparent: false, depthWrite: true)
    const facade1Mats = facade1.map(
      (tex) =>
        new THREE.MeshStandardMaterial({
          map: tex,
          emissive: '#ffdca8',
          emissiveMap: tex,
          emissiveIntensity: 0.16,
          roughness: 0.88,
          metalness: 0,
        })
    );
    const facade2Mats = facade2.map(
      (tex) =>
        new THREE.MeshStandardMaterial({
          map: tex,
          emissive: '#ffdca8',
          emissiveMap: tex,
          emissiveIntensity: 0.16,
          roughness: 0.88,
          metalness: 0,
        })
    );
    const sideWallMats: Record<string, THREE.MeshStandardMaterial> = {
      '#3c3a36': new THREE.MeshStandardMaterial({ color: '#3c3a36', roughness: 0.9, metalness: 0 }),
      '#4a4640': new THREE.MeshStandardMaterial({ color: '#4a4640', roughness: 0.9, metalness: 0 }),
      '#343942': new THREE.MeshStandardMaterial({ color: '#343942', roughness: 0.9, metalness: 0 }),
    };
    const terracottaMat = new THREE.MeshStandardMaterial({
      map: terracottaRoof,
      roughness: 0.9,
      metalness: 0,
    });
    const slateMat = new THREE.MeshStandardMaterial({
      map: slateRoof,
      roughness: 0.88,
      metalness: 0.04,
    });
    const signMats = signs.map(
      (tex) =>
        new THREE.MeshStandardMaterial({
          map: tex,
          emissive: '#fff0d4',
          emissiveMap: tex,
          emissiveIntensity: 0.38,
          roughness: 0.45,
          metalness: 0.05,
        })
    );

    return {
      textures: [...facade1, ...facade2, ...signs, terracottaRoof, slateRoof, sidewalkTex, curbTex],
      gableGeo,
      facade1Mats,
      facade2Mats,
      sideWallMats,
      terracottaMat,
      slateMat,
      signMats,
      sidewalkTex,
      curbTex,
    };
  }, []);

  const layout = useMemo(() => {
    const roadPts = mapData.mainRoadContinuousPath.filter(([x]) => x >= -190 && x <= 102);
    if (roadPts.length < 2) {
      return {
        sidewalkGeo: null,
        curbTopGeo: null,
        curbFaceGeo: null,
        shophouses: [] as ShophouseSpec[],
        trees: [] as { x: number; z: number; scale: number; rotY: number }[],
      };
    }

    // 1. Build South-side concrete sidewalk (y=0.06) & black-white kanstin curb (y=0.095)
    const fine = resamplePath(roadPts, 1.5);
    const sw = { p: [] as number[], n: [] as number[], uv: [] as number[], idx: [] as number[] };
    const ct = { p: [] as number[], n: [] as number[], uv: [] as number[], idx: [] as number[] };
    const cf = { p: [] as number[], n: [] as number[], uv: [] as number[], idx: [] as number[] };
    let accum = 0;

    for (let i = 0; i < fine.length; i += 1) {
      const curr = fine[i];
      const prev = fine[Math.max(0, i - 1)];
      const next = fine[Math.min(fine.length - 1, i + 1)];
      const dx = next[0] - prev[0];
      const dz = next[2] - prev[2];
      const len = Math.hypot(dx, dz) || 1;
      // South normal along West->East road is (-dz/len, +dx/len)
      const sx = -dz / len;
      const sz = dx / len;
      if (i > 0) accum += Math.hypot(curr[0] - fine[i - 1][0], curr[2] - fine[i - 1][2]);

      const at = (off: number): [number, number] => [curr[0] + sx * off, curr[2] + sz * off];
      const uTile = accum / SIDEWALK_TILE_REPEAT_M;
      const uCurb = accum / CURB_STRIPE_CYCLE_M;

      const [six, siz] = at(SOUTH_SIDEWALK_INNER);
      const [sox, soz] = at(SOUTH_SIDEWALK_OUTER);
      sw.p.push(six, SIDEWALK_Y, siz, sox, SIDEWALK_Y, soz);
      sw.n.push(0, 1, 0, 0, 1, 0);
      sw.uv.push(uTile, 0, uTile, 1);

      const [cax, caz] = at(SOUTH_SIDEWALK_INNER - 0.14);
      const [cbx, cbz] = at(SOUTH_SIDEWALK_INNER + 0.28);
      ct.p.push(cax, CURB_TOP_Y, caz, cbx, CURB_TOP_Y, cbz);
      ct.n.push(0, 1, 0, 0, 1, 0);
      ct.uv.push(uCurb, 0, uCurb, 1);

      cf.p.push(cax, ROAD_Y, caz, cax, CURB_TOP_Y, caz);
      cf.n.push(-sx, 0, -sz, -sx, 0, -sz);
      cf.uv.push(uCurb, 0, uCurb, 1);

      if (i < fine.length - 1) {
        const base = i * 2;
        sw.idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        ct.idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        cf.idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }
    }

    // 2. Walk along south frontage to place a realistic row of 1- & 2-story Bandung shophouses/warungs + shade trees
    const shophouses: ShophouseSpec[] = [];
    const trees: { x: number; z: number; scale: number; rotY: number }[] = [];
    const wallPalette = ['#3c3a36', '#4a4640', '#343942'];

    let distCursor = 6.0;
    let nextTreeDist = 11.0;
    let unitIdx = 0;
    let totalAccum = 0;

    // Precompute cumulative distance along roadPts
    const cumDists: number[] = [0];
    for (let i = 1; i < roadPts.length; i += 1) {
      totalAccum += Math.hypot(
        roadPts[i][0] - roadPts[i - 1][0],
        roadPts[i][2] - roadPts[i - 1][2]
      );
      cumDists.push(totalAccum);
    }

    const sampleAtDist = (d: number) => {
      for (let i = 0; i < cumDists.length - 1; i += 1) {
        if (d <= cumDists[i + 1] || i === cumDists.length - 2) {
          const segLen = Math.max(0.001, cumDists[i + 1] - cumDists[i]);
          const t = Math.max(0, Math.min(1, (d - cumDists[i]) / segLen));
          const a = roadPts[i];
          const b = roadPts[i + 1];
          const dx = b[0] - a[0];
          const dz = b[2] - a[2];
          const len = Math.hypot(dx, dz) || 1;
          // North normal (+dz/len, -dx/len) faces the road & Itenas; South normal (-dz/len, +dx/len) goes behind sidewalk
          const nx = dz / len;
          const nz = -dx / len;
          return {
            x: a[0] + dx * t,
            z: a[2] + dz * t,
            nx,
            nz,
            sx: -nx,
            sz: -nz,
            rotY: Math.atan2(nx, nz), // aligns local +Z (storefront) straight North toward Jl. PH. H. Mustofa
          };
        }
      }
      return null;
    };

    while (distCursor < totalAccum - 8) {
      const r1 = seeded(unitIdx * 11 + 1);
      const r2 = seeded(unitIdx * 11 + 3);
      const r3 = seeded(unitIdx * 11 + 5);
      const r4 = seeded(unitIdx * 11 + 7);

      const width = 6.2 + r1 * 2.1; // 6.2m - 8.3m authentic ruko bay width
      const depth = 7.4 + r2 * 2.0; // 7.4m - 9.4m depth (fits cleanly inside 12.1m..22.0m south strip)
      const floors: 1 | 2 = r3 > 0.34 ? 2 : 1;
      const height = floors === 2 ? 6.5 + r4 * 0.9 : 3.7 + r4 * 0.55;
      const roofH = floors === 2 ? 1.85 + r2 * 0.55 : 1.55 + r2 * 0.45;
      const variant = (unitIdx % 3) as ShophouseVariant;

      const centerDist = distCursor + width * 0.5;
      const sample = sampleAtDist(centerDist);
      if (sample) {
        const setback = SHOPHOUSE_FRONT_OFFSET + depth * 0.5 + r4 * 0.55;
        shophouses.push({
          x: sample.x + sample.sx * setback,
          z: sample.z + sample.sz * setback,
          rotY: sample.rotY,
          width,
          depth,
          height,
          roofH,
          floors,
          variant,
          roofKind: r2 > 0.42 ? 'gable' : 'hip',
          roofTone: r1 > 0.38 ? 'terracotta' : 'slate',
          wallHex: wallPalette[unitIdx % wallPalette.length],
          hasSign: r4 > 0.25,
        });
      }

      // Natural Bandung alley/side-driveway gap every 3-4 ruko bays
      const gap = unitIdx % 4 === 3 ? 2.4 + r3 * 1.4 : 0.45 + r3 * 0.65;
      distCursor += width + gap;
      unitIdx += 1;
    }

    // Place low-poly shade trees cleanly along the south sidewalk outer edge (9.3m south, well clear of ruko canopies)
    let tIdx = 0;
    while (nextTreeDist < totalAccum - 8) {
      const sample = sampleAtDist(nextTreeDist);
      if (sample) {
        const offset = 9.25 + (seeded(tIdx * 7 + 2) - 0.5) * 0.5;
        trees.push({
          x: sample.x + sample.sx * offset,
          z: sample.z + sample.sz * offset,
          scale: 0.88 + seeded(tIdx * 7 + 4) * 0.32,
          rotY: seeded(tIdx * 7 + 6) * Math.PI * 2,
        });
      }
      nextTreeDist += 17.5 + seeded(tIdx * 7 + 9) * 4.5;
      tIdx += 1;
    }

    return {
      sidewalkGeo: makeGeo(sw.p, sw.n, sw.uv, sw.idx),
      curbTopGeo: makeGeo(ct.p, ct.n, ct.uv, ct.idx),
      curbFaceGeo: makeGeo(cf.p, cf.n, cf.uv, cf.idx),
      shophouses,
      trees,
    };
  }, [mapData.mainRoadContinuousPath]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (treeTrunkRef.current && treeCrownRef.current && layout.trees.length > 0) {
      layout.trees.forEach((tr, idx) => {
        const s = tr.scale;
        dummy.position.set(tr.x, SIDEWALK_Y + 1.15 * s, tr.z);
        dummy.rotation.set(0, tr.rotY, 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        treeTrunkRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(tr.x, SIDEWALK_Y + 3.65 * s, tr.z);
        dummy.scale.set(s * 1.05, s * 1.35, s * 1.05);
        dummy.updateMatrix();
        treeCrownRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      treeTrunkRef.current.instanceMatrix.needsUpdate = true;
      treeCrownRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [layout.trees]);

  useEffect(() => {
    return () => {
      assets.textures.forEach((t) => t.dispose());
      assets.gableGeo.dispose();
      assets.facade1Mats.forEach((m) => m.dispose());
      assets.facade2Mats.forEach((m) => m.dispose());
      Object.values(assets.sideWallMats).forEach((m) => m.dispose());
      assets.terracottaMat.dispose();
      assets.slateMat.dispose();
      assets.signMats.forEach((m) => m.dispose());
    };
  }, [assets]);

  useEffect(() => {
    return () => {
      layout.sidewalkGeo?.dispose();
      layout.curbTopGeo?.dispose();
      layout.curbFaceGeo?.dispose();
    };
  }, [layout]);

  return (
    <group name="opposite-bandung-shophouses">
      {/* South Concrete Sidewalk (y = 0.06) */}
      {layout.sidewalkGeo && (
        <mesh geometry={layout.sidewalkGeo}>
          <meshStandardMaterial
            map={assets.sidewalkTex}
            roughness={0.88}
            metalness={0.02}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* South Black-White Kanstin Curb (y = 0.00 -> 0.095) */}
      {layout.curbTopGeo && (
        <mesh geometry={layout.curbTopGeo}>
          <meshStandardMaterial
            map={assets.curbTex}
            emissive="#ffffff"
            emissiveMap={assets.curbTex}
            emissiveIntensity={0.12}
            roughness={0.82}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
      {layout.curbFaceGeo && (
        <mesh geometry={layout.curbFaceGeo}>
          <meshStandardMaterial
            map={assets.curbTex}
            emissive="#ffffff"
            emissiveMap={assets.curbTex}
            emissiveIntensity={0.12}
            roughness={0.82}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Row of Solid Opaque Bandung 1- & 2-Story Shophouses / Warungs with Pitched Roofs */}
      {layout.shophouses.map((sh, idx) => {
        const sideMat = assets.sideWallMats[sh.wallHex] ?? assets.sideWallMats['#3c3a36'];
        const frontMat =
          sh.floors === 2 ? assets.facade2Mats[sh.variant] : assets.facade1Mats[sh.variant];
        const roofMat = sh.roofTone === 'terracotta' ? assets.terracottaMat : assets.slateMat;
        const boxMaterials = [sideMat, sideMat, sideMat, sideMat, frontMat, sideMat];

        return (
          <group key={idx} position={[sh.x, 0, sh.z]} rotation={[0, sh.rotY, 0]}>
            {/* Main Solid Opaque Building Volume */}
            <mesh position={[0, sh.height * 0.5, 0]} material={boxMaterials}>
              <boxGeometry args={[sh.width, sh.height, sh.depth]} />
            </mesh>

            {/* Pitched Terracotta or Dark Slate Roof (Gable or 4-Slope Hip) */}
            {sh.roofKind === 'gable' ? (
              <mesh
                geometry={assets.gableGeo}
                material={roofMat}
                position={[0, sh.height, 0]}
                scale={[sh.width + 0.55, sh.roofH, sh.depth + 0.75]}
              />
            ) : (
              <mesh
                material={roofMat}
                position={[0, sh.height + sh.roofH * 0.5, 0]}
                rotation={[0, Math.PI / 4, 0]}
                scale={[sh.width + 0.65, 1, sh.depth + 0.75]}
              >
                <coneGeometry args={[Math.SQRT1_2, sh.roofH, 4]} />
              </mesh>
            )}

            {/* Front Sloped Awning / Teritisan Canopy over Ground Storefront */}
            <mesh
              position={[0, 3.05, sh.depth * 0.5 + 0.62]}
              rotation={[0.16, 0, 0]}
            >
              <boxGeometry args={[sh.width * 0.96, 0.08, 1.32]} />
              <meshStandardMaterial
                color={sh.variant === 0 ? '#5c3426' : sh.variant === 1 ? '#2b3646' : '#3a3d45'}
                roughness={0.82}
                metalness={0.12}
              />
            </mesh>

            {/* Slim Warm Shop Signboard mounted cleanly on Canopy Fascia (Zero Dynamic Lights) */}
            {sh.hasSign && (
              <mesh
                position={[0, 3.38, sh.depth * 0.5 + 1.18]}
                material={assets.signMats[sh.variant]}
              >
                <planeGeometry args={[Math.min(sh.width * 0.68, 4.4), 0.72]} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* South-Side Shade Trees along Concrete Sidewalk (InstancedMesh) */}
      {layout.trees.length > 0 && (
        <group>
          <instancedMesh ref={treeTrunkRef} args={[undefined, undefined, layout.trees.length]}>
            <cylinderGeometry args={[0.16, 0.28, 2.3, 5]} />
            <meshStandardMaterial color="#2a231d" roughness={0.95} metalness={0} />
          </instancedMesh>
          <instancedMesh ref={treeCrownRef} args={[undefined, undefined, layout.trees.length]}>
            <octahedronGeometry args={[1.75, 0]} />
            <meshStandardMaterial color="#1d3b30" roughness={0.88} metalness={0} flatShading />
          </instancedMesh>
        </group>
      )}
    </group>
  );
}
