import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { OrientedBuildingBox } from '../../../utils/geojsonToThree';
import { createMasjidPillarSignTexture } from '../../../utils/proceduralTextures';
import { createOfficialMasjidTowerLogoTexture } from '../../../utils/itenasTextures';

interface Props {
  obb: OrientedBuildingBox | null;
}

/**
 * Builds a single iconic pentagonal gabled-arch window geometry (dark frame + recessed glass).
 */
function buildPentagonalArchGeometry(
  width: number,
  height: number,
  depth: number
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const shoulderY = height * 0.64;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, shoulderY);
  shape.lineTo(0, height);
  shape.lineTo(-hw, shoulderY);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

export function MasjidBuilding({ obb }: Props) {
  const {
    towerLogoTex,
    pillarSignTex,
    archFrameGeo,
    archGlassGeo,
    concealedRoofGeo,
  } = useMemo(() => {
    const tTex = createOfficialMasjidTowerLogoTexture();
    const pTex = createMasjidPillarSignTexture();
    const frameGeo = buildPentagonalArchGeometry(2.15, 2.85, 0.24);
    const glassGeo = buildPentagonalArchGeometry(1.78, 2.48, 0.12);
    // Low concealed pyramidal hip roof tucked neatly inside white parapet
    const roof = new THREE.ConeGeometry(10.5, 2.2, 4);
    roof.rotateY(Math.PI / 4);

    return {
      towerLogoTex: tTex,
      pillarSignTex: pTex,
      archFrameGeo: frameGeo,
      archGlassGeo: glassGeo,
      concealedRoofGeo: roof,
    };
  }, []);

  useEffect(() => {
    return () => {
      towerLogoTex.dispose();
      pillarSignTex.dispose();
      archFrameGeo.dispose();
      archGlassGeo.dispose();
      concealedRoofGeo.dispose();
    };
  }, [towerLogoTex, pillarSignTex, archFrameGeo, archGlassGeo, concealedRoofGeo]);

  if (!obb) return null;

  // Accurate ~18.4m x 17.9m footprint, overridden to 2 full stories (9.2m)
  const w = obb.width;
  const d = obb.depth;
  const h = obb.height; // 9.2m
  const halfW = w * 0.5;
  const halfD = d * 0.5;
  const floor1H = 4.2;
  const floor2H = h - floor1H; // 5.0m

  // 5 iconic pentagonal gabled-arch window positions per side
  const archOffsetsW = [-0.36, -0.18, 0, 0.18, 0.36].map((f) => f * (w - 2.4));
  const archOffsetsD = [-0.36, -0.18, 0, 0.18, 0.36].map((f) => f * (d - 2.4));

  // Perimeter charcoal vertical columns (4 corners + intermediate colonnade pillars)
  const colPositionsX = [-halfW + 0.35, -halfW * 0.48, 0, halfW * 0.48, halfW - 0.35];
  const colPositionsZ = [-halfD + 0.35, -halfD * 0.48, 0, halfD * 0.48, halfD - 0.35];

  return (
    <group name="masjid-itenas" position={obb.center} rotation={[0, obb.rotY, 0]}>
      {/* ==================================================================== */}
      {/* 1. GROUND FLOOR OPEN COLONNADE (SELASAR) + RECESSED PRAYER HALL      */}
      {/* ==================================================================== */}
      {/* Ground podium slab */}
      <mesh position={[0, 0.2, 0]}>
        <boxGeometry args={[w + 0.4, 0.4, d + 0.4]} />
        <meshStandardMaterial color="#2a3038" roughness={0.85} />
      </mesh>

      {/* Recessed Ground-Floor Prayer Hall Core creating deep colonnade shadow */}
      <mesh position={[0, floor1H * 0.5 + 0.2, 0]}>
        <boxGeometry args={[w - 3.8, floor1H - 0.1, d - 3.8]} />
        <meshStandardMaterial
          color="#1e2530"
          emissive="#f5c982"
          emissiveIntensity={0.28}
          roughness={0.55}
        />
      </mesh>
      {/* Warm sanctuary light washing the open colonnade */}
      <pointLight
        position={[0, 2.8, halfD - 1.2]}
        intensity={12}
        distance={16}
        decay={1.8}
        color="#ffd79e"
      />

      {/* Slanted White Concrete Staircase with Dark Geometric Railings in Inner Front-Right Corner */}
      <group position={[halfW - 2.4, 0.4, halfD - 2.4]}>
        <mesh position={[0, 1.85, 0]} rotation={[0.56, 0, 0]}>
          <boxGeometry args={[1.65, 0.32, 4.4]} />
          <meshStandardMaterial color="#d4dce6" roughness={0.78} />
        </mesh>
        {/* Geometric charcoal stair handrails */}
        {[-0.78, 0.78].map((rx, idx) => (
          <mesh key={idx} position={[rx, 2.45, 0]} rotation={[0.56, 0, 0]}>
            <boxGeometry args={[0.08, 0.1, 4.4]} />
            <meshStandardMaterial color="#252c36" metalness={0.7} roughness={0.4} />
          </mesh>
        ))}
      </group>

      {/* Thin Charcoal-Grey Selasar Canopy separating Floor 1 and Floor 2 */}
      <mesh position={[0, floor1H + 0.18, 0]}>
        <boxGeometry args={[w + 0.9, 0.3, d + 0.9]} />
        <meshStandardMaterial color="#252b34" roughness={0.62} metalness={0.35} />
      </mesh>

      {/* ==================================================================== */}
      {/* 2. UPPER FLOOR (FLOOR 2) CLEAN WHITE WALLS + CONCEALED HIP ROOF      */}
      {/* ==================================================================== */}
      <mesh position={[0, floor1H + floor2H * 0.5, 0]}>
        <boxGeometry args={[w - 0.25, floor2H, d - 0.25]} />
        <meshStandardMaterial color="#cfd7e0" roughness={0.76} metalness={0.06} />
      </mesh>

      {/* Clean White Rooftop Parapet Rim concealing the low hip roof */}
      <mesh position={[0, h + 0.32, 0]}>
        <boxGeometry args={[w + 0.25, 0.65, d + 0.25]} />
        <meshStandardMaterial color="#d8e0e8" roughness={0.72} metalness={0.08} />
      </mesh>
      {/* Concealed low dark hip roof inside parapet (NO conventional dome) */}
      <mesh position={[0, h + 0.85, 0]} geometry={concealedRoofGeo}>
        <meshStandardMaterial color="#252c36" roughness={0.82} metalness={0.18} />
      </mesh>

      {/* Bold Charcoal Vertical Columns framing both Floors 1 & 2 */}
      {colPositionsX.map((cx, i) => (
        <group key={`x-${i}`}>
          <mesh position={[cx, h * 0.5 + 0.15, halfD - 0.2]}>
            <boxGeometry args={[0.52, h + 0.3, 0.56]} />
            <meshStandardMaterial color="#2a3038" roughness={0.65} metalness={0.28} />
          </mesh>
          <mesh position={[cx, h * 0.5 + 0.15, -halfD + 0.2]}>
            <boxGeometry args={[0.52, h + 0.3, 0.56]} />
            <meshStandardMaterial color="#2a3038" roughness={0.65} metalness={0.28} />
          </mesh>
        </group>
      ))}
      {colPositionsZ.slice(1, -1).map((cz, i) => (
        <group key={`z-${i}`}>
          <mesh position={[halfW - 0.2, h * 0.5 + 0.15, cz]}>
            <boxGeometry args={[0.56, h + 0.3, 0.52]} />
            <meshStandardMaterial color="#2a3038" roughness={0.65} metalness={0.28} />
          </mesh>
          <mesh position={[-halfW + 0.2, h * 0.5 + 0.15, cz]}>
            <boxGeometry args={[0.56, h + 0.3, 0.52]} />
            <meshStandardMaterial color="#2a3038" roughness={0.65} metalness={0.28} />
          </mesh>
        </group>
      ))}

      {/* Slim Vertical Pillar Sign on Front Colonnade Pillar */}
      <mesh position={[-halfW * 0.48, 2.25, halfD + 0.14]}>
        <boxGeometry args={[0.42, 1.95, 0.08]} />
        <meshStandardMaterial
          map={pillarSignTex}
          emissive="#cbd5e1"
          emissiveMap={pillarSignTex}
          emissiveIntensity={0.22}
          roughness={0.45}
        />
      </mesh>

      {/* ==================================================================== */}
      {/* 3. ICONIC 5 PENTAGONAL GABLED-ARCH WINDOWS ON FLOOR 2 (ALL 4 SIDES)  */}
      {/* ==================================================================== */}
      {/* Front (+Z) & Back (-Z) 5 Pentagonal Arch Windows */}
      {[1, -1].map((zDir) =>
        archOffsetsW.map((ax, idx) => (
          <group
            key={`zarch-${zDir}-${idx}`}
            position={[ax, floor1H + 2.35, zDir * (halfD - 0.05)]}
          >
            <mesh geometry={archFrameGeo}>
              <meshStandardMaterial color="#252c36" roughness={0.55} metalness={0.4} />
            </mesh>
            <mesh position={[0, 0, zDir * 0.08]} geometry={archGlassGeo}>
              <meshStandardMaterial
                color="#122642"
                emissive="#f4c77b"
                emissiveIntensity={0.42}
                roughness={0.2}
                metalness={0.65}
              />
            </mesh>
            {/* Vertical & horizontal dark glass mullions */}
            <mesh position={[0, 0, zDir * 0.15]}>
              <boxGeometry args={[0.07, 2.3, 0.05]} />
              <meshStandardMaterial color="#1f2733" />
            </mesh>
            <mesh position={[0, -0.2, zDir * 0.15]}>
              <boxGeometry args={[1.65, 0.07, 0.05]} />
              <meshStandardMaterial color="#1f2733" />
            </mesh>
          </group>
        ))
      )}

      {/* Left (-X) & Right (+X) 5 Pentagonal Arch Windows */}
      {[1, -1].map((xDir) =>
        archOffsetsD.map((az, idx) => (
          <group
            key={`xarch-${xDir}-${idx}`}
            position={[xDir * (halfW - 0.05), floor1H + 2.35, az]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <mesh geometry={archFrameGeo}>
              <meshStandardMaterial color="#252c36" roughness={0.55} metalness={0.4} />
            </mesh>
            <mesh position={[0, 0, xDir * 0.08]} geometry={archGlassGeo}>
              <meshStandardMaterial
                color="#122642"
                emissive="#f4c77b"
                emissiveIntensity={0.42}
                roughness={0.2}
                metalness={0.65}
              />
            </mesh>
            <mesh position={[0, 0, xDir * 0.15]}>
              <boxGeometry args={[0.07, 2.3, 0.05]} />
              <meshStandardMaterial color="#1f2733" />
            </mesh>
            <mesh position={[0, -0.2, xDir * 0.15]}>
              <boxGeometry args={[1.65, 0.07, 0.05]} />
              <meshStandardMaterial color="#1f2733" />
            </mesh>
          </group>
        ))
      )}

      {/* ==================================================================== */}
      {/* 4. TEAL-EDGED (#1f9d97) LOW PLANTERS + TRIMMED DARK-GREEN HEDGES     */}
      {/* ==================================================================== */}
      {/* Front (+Z) flanking planters (leaving wide central entrance open) */}
      {[-halfW * 0.56, halfW * 0.56].map((px, idx) => (
        <group key={`fp-${idx}`} position={[px, 0.35, halfD + 0.52]}>
          <mesh>
            <boxGeometry args={[w * 0.36, 0.55, 0.72]} />
            <meshStandardMaterial color="#1f9d97" roughness={0.62} metalness={0.12} />
          </mesh>
          <mesh position={[0, 0.42, 0]}>
            <boxGeometry args={[w * 0.34, 0.5, 0.56]} />
            <meshStandardMaterial color="#173828" roughness={0.9} />
          </mesh>
        </group>
      ))}
      {/* Left (-X) & Right (+X) side planters */}
      {[-1, 1].map((xDir) => (
        <group key={`sp-${xDir}`} position={[xDir * (halfW + 0.48), 0.35, 0]}>
          <mesh>
            <boxGeometry args={[0.68, 0.55, d * 0.82]} />
            <meshStandardMaterial color="#1f9d97" roughness={0.62} metalness={0.12} />
          </mesh>
          <mesh position={[0, 0.42, 0]}>
            <boxGeometry args={[0.52, 0.5, d * 0.78]} />
            <meshStandardMaterial color="#173828" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* ==================================================================== */}
      {/* 5. SLENDER YELLOW-ORANGE TOWER WITH GLOWING ITENAS DIAMOND CUBE      */}
      {/* ==================================================================== */}
      <group position={[-halfW + 1.35, 0, -halfD + 1.35]}>
        {/* Slender architectural tower shaft rising above mosque parapet */}
        <mesh position={[0, 6.4, 0]}>
          <boxGeometry args={[2.1, 12.8, 2.1]} />
          <meshStandardMaterial color="#d2dae3" roughness={0.7} />
        </mesh>
        {/* Yellow-orange vertical accent corner ribs */}
        {[
          [-1.02, 1.02],
          [1.02, 1.02],
          [-1.02, -1.02],
          [1.02, -1.02],
        ].map(([rx, rz], idx) => (
          <mesh key={idx} position={[rx, 6.4, rz]}>
            <boxGeometry args={[0.32, 12.6, 0.32]} />
            <meshStandardMaterial color="#eb8c1e" roughness={0.45} metalness={0.18} />
          </mesh>
        ))}
        {/* Horizontal orange collar band below logo cube */}
        <mesh position={[0, 11.4, 0]}>
          <boxGeometry args={[2.35, 0.45, 2.35]} />
          <meshStandardMaterial color="#e85a1c" roughness={0.45} />
        </mesh>
        {/* Glowing white top cube with Itenas diamond logo on all 4 vertical faces */}
        <mesh position={[0, 12.85, 0]}>
          <boxGeometry args={[2.25, 2.25, 2.25]} />
          <meshStandardMaterial
            map={towerLogoTex}
            emissive="#fff7ed"
            emissiveMap={towerLogoTex}
            emissiveIntensity={0.55}
            roughness={0.35}
          />
        </mesh>
      </group>
    </group>
  );
}
