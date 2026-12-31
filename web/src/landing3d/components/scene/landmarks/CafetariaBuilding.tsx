import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { OrientedBuildingBox } from '../../../utils/geojsonToThree';
import { createTerracottaRoofTexture } from '../../../utils/proceduralTextures';

interface Props {
  obb: OrientedBuildingBox | null;
}

/**
 * Builds a true 4-slope architectural hip roof (atap limas) with overhanging eaves
 * centered at local origin y = 0..roofHeight.
 */
function buildHipRoofGeometry(
  width: number,
  depth: number,
  roofHeight: number
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const ridgeHalfW = width >= depth ? Math.max(1.2, hw - hd * 0.78) : 0.2;
  const ridgeHalfD = depth > width ? Math.max(1.2, hd - hw * 0.78) : 0.2;

  const p0 = [-hw, 0, hd];
  const p1 = [hw, 0, hd];
  const p2 = [hw, 0, -hd];
  const p3 = [-hw, 0, -hd];

  const rL = [-ridgeHalfW, roofHeight, 0];
  const rR = [ridgeHalfW, roofHeight, 0];
  const rF = [0, roofHeight, ridgeHalfD];
  const rB = [0, roofHeight, -ridgeHalfD];

  const verts: number[] = [];
  const uvs: number[] = [];

  const pushTri = (a: number[], b: number[], c: number[]) => {
    verts.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uvs.push(a[0] * 0.08, a[2] * 0.08, b[0] * 0.08, b[2] * 0.08, c[0] * 0.08, c[2] * 0.08);
  };

  if (width >= depth) {
    pushTri(p0, p1, rR);
    pushTri(p0, rR, rL);
    pushTri(p2, p3, rL);
    pushTri(p2, rL, rR);
    pushTri(p1, p2, rR);
    pushTri(p3, p0, rL);
  } else {
    pushTri(p1, p2, rB);
    pushTri(p1, rB, rF);
    pushTri(p3, p0, rF);
    pushTri(p3, rF, rB);
    pushTri(p0, p1, rF);
    pushTri(p2, p3, rB);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export function CafetariaBuilding({ obb }: Props) {
  const { roofGeo, roofTex } = useMemo(() => {
    const tex = createTerracottaRoofTexture();
    const rGeo = obb
      ? buildHipRoofGeometry(obb.width + 2.2, obb.depth + 2.2, 4.1)
      : null;
    return { roofGeo: rGeo, roofTex: tex };
  }, [obb]);

  useEffect(() => {
    return () => {
      roofGeo?.dispose();
      roofTex.dispose();
    };
  }, [roofGeo, roofTex]);

  if (!obb || !roofGeo) return null;

  const w = obb.width; // ~36m (long West/East faces)
  const d = obb.depth; // ~18m (South/North end walls)
  const wallH = Math.max(7.2, obb.height);
  const halfW = w * 0.5;
  const halfD = d * 0.5;

  return (
    <group name="cafetaria-building" position={obb.center} rotation={[0, obb.rotY, 0]}>
      {/* Main Clean White 2-Floor Architectural Body */}
      <mesh position={[0, wallH * 0.5, 0]}>
        <boxGeometry args={[w - 0.6, wallH, d - 0.6]} />
        <meshStandardMaterial color="#d2d8e2" roughness={0.78} metalness={0.05} />
      </mesh>

      {/* Subtle Horizontal Mid-Floor Concrete Trim Band wrapping all 4 walls */}
      <mesh position={[0, 3.65, 0]}>
        <boxGeometry args={[w - 0.32, 0.24, d - 0.32]} />
        <meshStandardMaterial color="#64748b" roughness={0.75} />
      </mesh>

      {/* Dark Brick-Red Terracotta Hip Roof (Atap Limas Genteng Merah Bata) */}
      <mesh position={[0, wallH - 0.05, 0]} geometry={roofGeo}>
        <meshStandardMaterial
          map={roofTex}
          color="#8a3827"
          roughness={0.85}
          metalness={0.06}
        />
      </mesh>
      <mesh position={[0, wallH - 0.14, 0]}>
        <boxGeometry args={[w + 1.8, 0.24, d + 1.8]} />
        <meshStandardMaterial color="#3c261f" roughness={0.85} />
      </mesh>

      {/* 4 Bright Yellow-Orange Vertical Corner Columns with Horizontal Groove Bands */}
      {[
        [-halfW + 0.55, halfD - 0.55],
        [halfW - 0.55, halfD - 0.55],
        [-halfW + 0.55, -halfD + 0.55],
        [halfW - 0.55, -halfD + 0.55],
      ].map(([cx, cz], idx) => (
        <group key={idx} position={[cx, 0, cz]}>
          <mesh position={[0, wallH * 0.5, 0]}>
            <boxGeometry args={[1.45, wallH, 1.45]} />
            <meshStandardMaterial color="#f09a24" roughness={0.55} metalness={0.12} />
          </mesh>
          {[1.6, 3.2, 4.8, 6.4].map((gy, gIdx) => (
            <mesh key={gIdx} position={[0, gy, 0]}>
              <boxGeometry args={[1.52, 0.12, 1.52]} />
              <meshStandardMaterial color="#854d0e" roughness={0.7} />
            </mesh>
          ))}
        </group>
      ))}

      {/* ==================================================================== */}
      {/* LONG FACADES: WEST (+Z Avenue) & EAST (-Z facing GSG Courtyard)      */}
      {/* ==================================================================== */}
      {[1, -1].map((zDir) => (
        <group key={zDir}>
          {/* 2nd-Floor Dark Louvered Window Band */}
          <mesh position={[0, 5.45, zDir * (halfD - 0.18)]}>
            <boxGeometry args={[w - 3.6, 1.75, 0.22]} />
            <meshStandardMaterial
              color="#161f2e"
              emissive="#fde68a"
              emissiveIntensity={zDir === 1 ? 0.24 : 0.18}
              roughness={0.3}
              metalness={0.5}
            />
          </mesh>
          {/* Horizontal dark louver mullions */}
          {[-0.45, 0, 0.45].map((ly, idx) => (
            <mesh key={idx} position={[0, 5.45 + ly, zDir * (halfD - 0.04)]}>
              <boxGeometry args={[w - 3.4, 0.08, 0.12]} />
              <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.6} />
            </mesh>
          ))}
          {/* Vertical window bay dividers */}
          {[-w * 0.28, -w * 0.1, w * 0.1, w * 0.28].map((vx, idx) => (
            <mesh key={idx} position={[vx, 5.45, zDir * (halfD - 0.03)]}>
              <boxGeometry args={[0.18, 1.82, 0.14]} />
              <meshStandardMaterial color="#334155" roughness={0.6} />
            </mesh>
          ))}

          {/* Ground-Floor Open Dining Terrace (West) / Warm Windows & Vents (East facing GSG) */}
          <mesh position={[0, 1.85, zDir * (halfD - 0.22)]}>
            <boxGeometry args={[w - 3.8, zDir === 1 ? 3.2 : 2.1, 0.22]} />
            <meshStandardMaterial
              color="#282018"
              emissive="#fbbf24"
              emissiveIntensity={zDir === 1 ? 0.45 : 0.26}
              roughness={0.35}
            />
          </mesh>
          {/* Ground-floor dark horizontal ventilation grille bars on East wall */}
          {zDir === -1 &&
            [-0.4, 0.2, 0.8].map((vy, vIdx) => (
              <mesh key={vIdx} position={[0, 1.85 + vy, -(halfD - 0.05)]}>
                <boxGeometry args={[w - 3.6, 0.09, 0.12]} />
                <meshStandardMaterial color="#1e293b" roughness={0.55} metalness={0.55} />
              </mesh>
            ))}
        </group>
      ))}

      {/* ==================================================================== */}
      {/* SIDE END WALLS: SOUTH (-X) & NORTH (+X) — Louvered Windows & Vents   */}
      {/* ==================================================================== */}
      {[-1, 1].map((xDir) => (
        <group key={xDir} position={[xDir * (halfW - 0.24), 0, 0]}>
          {/* 2nd-Floor Dark Louvered Windows (3 evenly spaced bays) */}
          {[-d * 0.24, 0, d * 0.24].map((wz, wIdx) => (
            <group key={wIdx} position={[0, 5.45, wz]}>
              <mesh>
                <boxGeometry args={[0.24, 1.65, 3.2]} />
                <meshStandardMaterial
                  color="#161f2e"
                  emissive="#fde68a"
                  emissiveIntensity={0.2}
                  roughness={0.3}
                  metalness={0.5}
                />
              </mesh>
              {/* Dark horizontal louvers */}
              {[-0.42, 0, 0.42].map((ly, lIdx) => (
                <mesh key={lIdx} position={[xDir * 0.12, ly, 0]}>
                  <boxGeometry args={[0.1, 0.08, 3.25]} />
                  <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.6} />
                </mesh>
              ))}
            </group>
          ))}

          {/* 1st-Floor Windows & Recessed Ventilation Louvers */}
          {[-d * 0.24, 0, d * 0.24].map((wz, wIdx) => (
            <group key={wIdx} position={[0, 1.95, wz]}>
              <mesh>
                <boxGeometry args={[0.24, 1.45, 3.2]} />
                <meshStandardMaterial
                  color="#1c2430"
                  emissive="#fbbf24"
                  emissiveIntensity={wIdx === 1 ? 0.3 : 0.14}
                  roughness={0.38}
                  metalness={0.45}
                />
              </mesh>
              {/* Ventilation louver slats */}
              {[-0.36, 0, 0.36].map((ly, lIdx) => (
                <mesh key={lIdx} position={[xDir * 0.12, ly, 0]}>
                  <boxGeometry args={[0.1, 0.09, 3.25]} />
                  <meshStandardMaterial color="#273142" roughness={0.6} metalness={0.5} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      ))}

      {/* Mid-floor terrace overhang canopy on West front */}
      <mesh position={[0, 3.65, halfD + 0.65]}>
        <boxGeometry args={[w - 1.2, 0.28, 1.8]} />
        <meshStandardMaterial color="#334155" roughness={0.75} />
      </mesh>
      <pointLight
        position={[0, 2.7, halfD + 2.2]}
        intensity={12}
        distance={16}
        decay={1.8}
        color="#ffd496"
      />

      {/* Low Front Greenery Planter Hedges */}
      {[-w * 0.28, w * 0.28].map((hx, idx) => (
        <group key={idx} position={[hx, 0.45, halfD + 1.3]}>
          <mesh position={[0, -0.2, 0]}>
            <boxGeometry args={[w * 0.34, 0.45, 1.1]} />
            <meshStandardMaterial color="#3a4352" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.28, 0]}>
            <boxGeometry args={[w * 0.32, 0.65, 0.85]} />
            <meshStandardMaterial color="#1a3d2b" roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
