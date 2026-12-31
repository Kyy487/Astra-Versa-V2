import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { OrientedBuildingBox } from '../../../utils/geojsonToThree';
import {
  createCanopyLogoTexture,
  createStudentCentreTowerTexture,
  createStudentCentreWingTexture,
} from '../../../utils/act4LandmarkTextures';

interface Props {
  obb: OrientedBuildingBox;
}

const DRUM_RADIUS = 11.2;
const DRUM_BASE_HEIGHT = 15.2;
const DRUM_SLOPE_DELTA = 1.25; // Rises gently toward -X left (16.45m) from +X right (13.95m)

function slopedRoofY(localX: number, radius: number): number {
  return DRUM_BASE_HEIGHT - (localX / radius) * DRUM_SLOPE_DELTA;
}

/**
 * Builds a single wide open-ended cylindrical drum wall with a gently sloped top roofline
 * (thetaStart = PI places the UV seam cleanly on the hidden -Z rear and aligns u = 0.50 dead-front +Z).
 */
function buildSlopedCylinderWallGeo(radius: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(
    radius,
    radius,
    DRUM_BASE_HEIGHT,
    36,
    4,
    true,
    Math.PI,
    Math.PI * 2
  );
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const t = (vy + DRUM_BASE_HEIGHT * 0.5) / DRUM_BASE_HEIGHT; // 0 at ground -> 1 at top edge
    pos.setY(i, t * slopedRoofY(vx, radius));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a watertight dark-slate sloped roof slab cap matching the exact sheared cylinder top
 * (separate solid mesh so wall signage typography NEVER appears lying flat on the roof).
 */
function buildSlopedRoofCapGeo(radius: number, thickness = 0.36): THREE.BufferGeometry {
  const rOut = radius + 0.24;
  const geo = new THREE.CylinderGeometry(rOut, rOut, thickness, 36, 1, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const roofY = slopedRoofY(vx, radius);
    pos.setY(i, vy >= 0 ? roofY + 0.14 : roofY - thickness + 0.14);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a smooth curved tensile membrane canopy arch whose left/right lower edges rest at y = 0
 * and whose crown rises by `archRise` along the center — so it sits flush atop its steel support columns.
 */
function buildTensileCanopyGeo(
  width: number,
  depth: number,
  archRise: number
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, depth, 14, 4);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const halfW = width * 0.5;
  const halfD = depth * 0.5;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / halfW; // -1..1
    const nz = z / halfD; // -1..1
    // Parabolic barrel arch across width + subtle taut edge wave along depth
    const archY = Math.max(0, 1 - nx * nx) * archRise;
    const edgeLift = (1 - nz * nz) * 0.16;
    pos.setY(i, archY + edgeLift);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Modular low-poly Student Center Itenas (way/547802054) faithful to sc.jpg:
 *  - Single wide cylindrical tower with gently sloped roof, two-tone orange/grey wall wrap,
 *    crisp upright curved "STUDENT CENTRE + itenas" signage, and 2-tier dark glass windows
 *  - Protruding bright yellow accent box (#facc15) with dark horizontal window strip
 *  - Light-grey concrete front podium + sloped exterior staircase with thin orange railing
 *  - 2 white curved membrane canopies anchored flush on steel posts strictly inside SC plaza
 *    (lz <= +13.8 front & lz <= +6.4 left -> >= 4.4m clear of asphalt road way/547802064)
 *  - Connected 3-floor light-grey left wing with vertical orange columns, thin floor strips & rosters
 *  - Strictly 0 dynamic lights (emissiveMap + standard shading only, 60 FPS)
 */
export function StudentCenterBuilding({ obb }: Props) {
  const assets = useMemo(() => {
    const tower = createStudentCentreTowerTexture();
    const wing = createStudentCentreWingTexture();
    const canopyLogoTex = createCanopyLogoTexture();
    const drumWallGeo = buildSlopedCylinderWallGeo(DRUM_RADIUS);
    const drumRoofGeo = buildSlopedRoofCapGeo(DRUM_RADIUS);
    const frontCanopyGeo = buildTensileCanopyGeo(8.2, 3.8, 1.05);
    const leftCanopyGeo = buildTensileCanopyGeo(9.6, 3.6, 0.9);
    return {
      towerMap: tower.map,
      towerEmissive: tower.emissiveMap,
      wingMap: wing.map,
      wingEmissive: wing.emissiveMap,
      canopyLogoTex,
      drumWallGeo,
      drumRoofGeo,
      frontCanopyGeo,
      leftCanopyGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      assets.towerMap.dispose();
      assets.towerEmissive.dispose();
      assets.wingMap.dispose();
      assets.wingEmissive.dispose();
      assets.canopyLogoTex.dispose();
      assets.drumWallGeo.dispose();
      assets.drumRoofGeo.dispose();
      assets.frontCanopyGeo.dispose();
      assets.leftCanopyGeo.dispose();
    };
  }, [assets]);

  return (
    <group
      name="student-center-building"
      position={obb.center}
      rotation={[0, obb.rotY, 0]}
    >
      {/* ==================================================================== */}
      {/* 1. SINGLE MAIN CYLINDRICAL TOWER (Sloped Roof + 2-Tone Orange/Grey)  */}
      {/*    Positioned at (+9.5, 0, -0.5) so front wall sits at lz = +10.7m   */}
      {/* ==================================================================== */}
      <group position={[9.5, 0, -0.5]}>
        {/* Open-ended sloped cylindrical wall: upright "STUDENT CENTRE + itenas" + 2-tier windows */}
        <mesh geometry={assets.drumWallGeo}>
          <meshStandardMaterial
            map={assets.towerMap}
            emissive="#ffffff"
            emissiveMap={assets.towerEmissive}
            emissiveIntensity={0.44}
            roughness={0.46}
            metalness={0.14}
          />
        </mesh>

        {/* Separate clean dark-slate sloped roof slab cap (ZERO text on roof) */}
        <mesh geometry={assets.drumRoofGeo}>
          <meshStandardMaterial color="#252c36" roughness={0.86} metalness={0.08} />
        </mesh>
      </group>

      {/* ==================================================================== */}
      {/* 2. PROTRUDING BRIGHT YELLOW ACCENT BOX (#facc15) ON RIGHT-FRONT      */}
      {/* ==================================================================== */}
      <group position={[18.8, 7.2, 6.2]} rotation={[0, 0.36, 0]}>
        <mesh>
          <boxGeometry args={[6.4, 5.8, 4.4]} />
          <meshStandardMaterial
            color="#facc15"
            emissive="#ca8a04"
            emissiveIntensity={0.1}
            roughness={0.5}
            metalness={0.06}
          />
        </mesh>
        {/* Top dark aluminum coping trim on yellow box */}
        <mesh position={[0, 2.98, 0]}>
          <boxGeometry args={[6.56, 0.16, 4.56]} />
          <meshStandardMaterial color="#334155" roughness={0.7} />
        </mesh>
        {/* Recessed horizontal dark glass window band on front (+Z) face */}
        <mesh position={[0, 0.35, 2.22]}>
          <boxGeometry args={[5.2, 2.15, 0.12]} />
          <meshStandardMaterial color="#18212f" roughness={0.35} metalness={0.3} />
        </mesh>
        {/* Subtle warm-lit inner panes separated by dark mullions */}
        {[-1.55, 0, 1.55].map((wx, idx) => (
          <mesh key={`yb-win-${idx}`} position={[wx, 0.35, 2.29]}>
            <planeGeometry args={[1.32, 1.82]} />
            <meshStandardMaterial
              color={idx === 1 ? '#d4a35d' : '#131c2b'}
              emissive={idx === 1 ? '#fde68a' : '#000000'}
              emissiveIntensity={idx === 1 ? 0.36 : 0}
              roughness={0.22}
              metalness={0.25}
            />
          </mesh>
        ))}
      </group>

      {/* ==================================================================== */}
      {/* 3. LIGHT-GREY CONCRETE PODIUM & EXTERIOR STAIRCASE W/ ORANGE RAILING */}
      {/*    Strictly inside SC plaza (front edge lz = +14.6m -> 3.6m+ to road)*/}
      {/* ==================================================================== */}
      <group>
        {/* Main light-grey elevated podium base wrapping front foot of cylinder */}
        <mesh position={[8.6, 1.05, 10.6]}>
          <boxGeometry args={[17.2, 2.1, 5.0]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.86} metalness={0.04} />
        </mesh>
        {/* Subtle dark shadow plinth line at podium ground contact */}
        <mesh position={[8.6, 0.14, 13.14]}>
          <boxGeometry args={[17.3, 0.28, 0.12]} />
          <meshStandardMaterial color="#475569" roughness={0.9} />
        </mesh>
        {/* Thin horizontal orange safety railing along top edge of podium terrace */}
        <mesh position={[12.8, 2.62, 12.98]}>
          <boxGeometry args={[8.4, 0.1, 0.08]} />
          <meshStandardMaterial
            color="#f97316"
            emissive="#f97316"
            emissiveIntensity={0.18}
            roughness={0.48}
          />
        </mesh>
        {[9.0, 11.5, 14.0, 16.6].map((px, idx) => (
          <mesh key={`pod-post-${idx}`} position={[px, 2.36, 12.98]}>
            <boxGeometry args={[0.07, 0.56, 0.07]} />
            <meshStandardMaterial color="#64748b" metalness={0.6} roughness={0.4} />
          </mesh>
        ))}

        {/* Sloped exterior concrete staircase flush against front of podium (lz = +13.1..+14.5) */}
        <group position={[5.6, 0, 13.82]}>
          {/* Solid stepped concrete stringer ramp ascending toward +X podium landing */}
          <mesh position={[0, 1.05, 0]} rotation={[0, 0, 0.34]}>
            <boxGeometry args={[6.4, 0.32, 1.38]} />
            <meshStandardMaterial color="#b8c2cf" roughness={0.88} />
          </mesh>
          {/* Solid light-grey support wall tucked neatly beneath the stair slope */}
          <mesh position={[1.45, 0.54, -0.05]}>
            <boxGeometry args={[3.2, 1.08, 1.24]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.88} />
          </mesh>
          {/* Thin crisp Itenas orange sloped railing strip along outer stair edge */}
          <mesh position={[0, 1.88, 0.65]} rotation={[0, 0, 0.34]}>
            <boxGeometry args={[6.45, 0.1, 0.08]} />
            <meshStandardMaterial
              color="#f97316"
              emissive="#f97316"
              emissiveIntensity={0.22}
              roughness={0.45}
            />
          </mesh>
          {/* Mid rail + vertical slim steel balusters connecting stair to orange handrail */}
          <mesh position={[0, 1.54, 0.65]} rotation={[0, 0, 0.34]}>
            <boxGeometry args={[6.4, 0.04, 0.04]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.65} roughness={0.35} />
          </mesh>
          {[-2.6, -0.9, 0.9, 2.6].map((sx, idx) => (
            <mesh key={`st-post-${idx}`} position={[sx, 1.48 + sx * 0.34, 0.65]}>
              <boxGeometry args={[0.06, 0.82, 0.06]} />
              <meshStandardMaterial color="#64748b" metalness={0.6} roughness={0.4} />
            </mesh>
          ))}
        </group>
      </group>

      {/* ==================================================================== */}
      {/* 4. TWO ANCHORED WHITE MEMBRANE CANOPIES (100% INSIDE SC PLAZA)       */}
      {/*    Zero floating geometry, zero intrusion into asphalt road          */}
      {/* ==================================================================== */}
      {/* 4A. Front Podium Terrace White Membrane Canopy (lz = 9.3..13.1 -> 5.1m to road) */}
      <group position={[7.4, 2.1, 11.2]}>
        {[-3.85, 3.85].map((px, i) =>
          [-1.65, 1.65].map((pz, j) => (
            <mesh key={`fc-pole-${i}-${j}`} position={[px, 1.65, pz]}>
              <cylinderGeometry args={[0.08, 0.095, 3.3, 8]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.55} roughness={0.38} />
            </mesh>
          ))
        )}
        {/* White steel side tie-beams connecting front/back posts directly under membrane edges */}
        {[-3.85, 3.85].map((px, i) => (
          <mesh key={`fc-beam-${i}`} position={[px, 3.26, 0]}>
            <boxGeometry args={[0.1, 0.1, 3.5]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}
        {/* Curved white tensile membrane roof resting flush at y = 3.28m on posts */}
        <mesh geometry={assets.frontCanopyGeo} position={[0, 3.28, 0]}>
          <meshStandardMaterial
            color="#f1f5f9"
            emissive="#f8fafc"
            emissiveIntensity={0.12}
            roughness={0.52}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Dark "itenas" diamond + wordmark decal along front curved leading edge of white canopy */}
        <mesh position={[0, 3.82, 1.94]} rotation={[-0.22, 0, 0]}>
          <planeGeometry args={[3.4, 0.84]} />
          <meshBasicMaterial
            map={assets.canopyLogoTex}
            transparent
            alphaTest={0.08}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* 4C. Curved Terracotta-Brown Mini Amphitheater Stage in Lower Forecourt beneath Front Canopy */}
      {/*     Front edge reaches lz = +14.6m (strictly inside SC plaza, >=3.6m clear of asphalt road) */}
      <group position={[11.4, 0, 12.1]}>
        {/* 3 curved stepped terracotta-brown concrete amphitheater tiers (#8c5239) */}
        {[
          { r: 2.55, h: 0.28, y: 0.14 },
          { r: 2.0, h: 0.56, y: 0.28 },
          { r: 1.45, h: 0.84, y: 0.42 },
        ].map((tier, idx) => (
          <mesh key={`sc-stage-${idx}`} position={[0, tier.y, 0]}>
            <cylinderGeometry args={[tier.r, tier.r + 0.08, tier.h, 18, 1, false, -0.95, 1.9]} />
            <meshStandardMaterial color="#8c5239" roughness={0.88} metalness={0.04} />
          </mesh>
        ))}
        {/* Low grey concrete curved border retaining curb framing the mini amphitheater */}
        <mesh position={[0, 0.34, 0]}>
          <cylinderGeometry args={[2.72, 2.76, 0.68, 18, 1, true, -0.98, 1.96]} />
          <meshStandardMaterial
            color="#94a3b8"
            roughness={0.88}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* 4B. Left Corridor White Membrane Canopy flush against left wing walkway (lz = -8.6..-5.0 -> 10m+ clear of road) */}
      <group position={[-6.8, 0, -6.8]}>
        {[-4.5, 0, 4.5].map((px, i) =>
          [-1.55, 1.55].map((pz, j) => (
            <mesh key={`lc-pole-${i}-${j}`} position={[px, 1.8, pz]}>
              <cylinderGeometry args={[0.075, 0.09, 3.6, 8]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.55} roughness={0.38} />
            </mesh>
          ))
        )}
        {[-4.5, 4.5].map((px, i) => (
          <mesh key={`lc-beam-${i}`} position={[px, 3.56, 0]}>
            <boxGeometry args={[0.09, 0.09, 3.3]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}
        <mesh geometry={assets.leftCanopyGeo} position={[0, 3.58, 0]}>
          <meshStandardMaterial
            color="#f1f5f9"
            emissive="#f8fafc"
            emissiveIntensity={0.12}
            roughness={0.52}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* ==================================================================== */}
      {/* 5. CONNECTED 3-FLOOR LEFT WING (Grey Concrete + Orange Columns)      */}
      {/*    Matches real OSM west wing mass (lx = -25.5..+0.5, lz = -18.1..-8.7) */}
      {/* ==================================================================== */}
      <group position={[-12.5, 0, -13.4]}>
        {/* Main 3-floor light-grey concrete structural mass */}
        <mesh position={[0, 5.7, 0]}>
          <boxGeometry args={[26.0, 11.4, 9.4]} />
          <meshStandardMaterial color="#b8c0ca" roughness={0.88} metalness={0.04} />
        </mesh>

        {/* Front (+Z) & Rear (-Z) articulated facades with rosters & ~35% lit windows */}
        {[1, -1].map((side) => (
          <mesh
            key={`wing-fac-${side}`}
            position={[0, 5.7, side * 4.74]}
            rotation={[0, side === 1 ? 0 : Math.PI, 0]}
          >
            <planeGeometry args={[25.6, 11.2]} />
            <meshStandardMaterial
              map={assets.wingMap}
              emissive="#ffffff"
              emissiveMap={assets.wingEmissive}
              emissiveIntensity={0.44}
              roughness={0.44}
              metalness={0.14}
            />
          </mesh>
        ))}

        {/* 5 Protruding Vertical Itenas Orange Columns along front (+Z) facade */}
        {[-11.4, -5.7, 0, 5.7, 11.4].map((cx, idx) => (
          <mesh key={`wing-ocol-${idx}`} position={[cx, 5.7, 4.86]}>
            <boxGeometry args={[0.42, 11.4, 0.34]} />
            <meshStandardMaterial
              color="#f97316"
              emissive="#f97316"
              emissiveIntensity={0.12}
              roughness={0.54}
            />
          </mesh>
        ))}

        {/* Thin horizontal orange floor-divider strips on left wing */}
        {[3.8, 7.6].map((fy, idx) => (
          <mesh key={`wing-ostrip-${idx}`} position={[0, fy, 4.82]}>
            <boxGeometry args={[26.2, 0.18, 0.22]} />
            <meshStandardMaterial
              color="#f97316"
              emissive="#f97316"
              emissiveIntensity={0.14}
              roughness={0.5}
            />
          </mesh>
        ))}

        {/* Clean dark-slate roof parapet cap */}
        <mesh position={[0, 11.56, 0]}>
          <boxGeometry args={[26.5, 0.32, 9.9]} />
          <meshStandardMaterial color="#2e3642" roughness={0.84} />
        </mesh>
      </group>
    </group>
  );
}
