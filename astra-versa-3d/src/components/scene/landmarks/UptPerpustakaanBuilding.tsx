import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { OrientedBuildingBox } from '../../../utils/geojsonToThree';
import {
  createExposedBrickTexture,
  createLibraryPortalSignTexture,
  createMonumentSignTexture,
  createVinePergolaTexture,
  createWp3LibraryFacadeTexture,
} from '../../../utils/act4LandmarkTextures';
import { createHexPavingTexture } from '../../../utils/campusDetailsTextures';

interface Props {
  obb: OrientedBuildingBox;
}

/**
 * Exterior-only low-poly UPT Perpustakaan landmark at WP-03 (way/120624440, right corridor before Student Center):
 *  - Clean white-cream 4-floor concrete facade (#e8e6e1) with structural pilasters, thin horizontal orange strips,
 *    and ~45% softly glowing warm study-hall windows via emissiveMap (zero dynamic lights)
 *  - Ground-floor iconic protruding vibrant orange entrance portal (#f97316, grounded at y = 0..5.4m, NO rooftop sign)
 *    with warm wood-framed double glass doors and crisp white/silver "UPT. PERPUSTAKAAN" + Itenas emblem on portal header
 *  - Flat hexagonal paving forecourt apron + low-poly white-column vine pergola corridor (1 alpha-tested leaf plane)
 *  - Roadside brick-pillar monument "UNIT PELAKSANA TEKNIS PERPUSTAKAAN" + 2 corner low-poly shade trees
 */
export function UptPerpustakaanBuilding({ obb }: Props) {
  const assets = useMemo(() => {
    const facade = createWp3LibraryFacadeTexture();
    const portalSign = createLibraryPortalSignTexture();
    const vineTex = createVinePergolaTexture();
    const hexTex = createHexPavingTexture(11, 2);
    const brickTex = createExposedBrickTexture();
    const monumentSignTex = createMonumentSignTexture(
      'UNIT PELAKSANA TEKNIS',
      'PERPUSTAKAAN • ITENAS'
    );

    return {
      facadeMap: facade.map,
      facadeEmissive: facade.emissiveMap,
      portalSignMap: portalSign.map,
      portalSignEmissive: portalSign.emissiveMap,
      vineTex,
      hexTex,
      brickTex,
      monumentSignTex,
    };
  }, []);

  useEffect(() => {
    return () => {
      assets.facadeMap.dispose();
      assets.facadeEmissive.dispose();
      assets.portalSignMap.dispose();
      assets.portalSignEmissive.dispose();
      assets.vineTex.dispose();
      assets.hexTex.dispose();
      assets.brickTex.dispose();
      assets.monumentSignTex.dispose();
    };
  }, [assets]);

  const w = obb.width; // ~38.7m
  const h = obb.height; // ~15.2m (4 floors)
  // Slight 3.1m front setback opens a clean 3.9m–6.1m forecourt plaza before the asphalt edge (lz = +20..+22.2m)
  const d = Math.max(14, obb.depth - 3.1); // ~35.2m
  const zShift = -1.55;
  const frontZ = zShift + d * 0.5; // ~+16.05m
  const backZ = zShift - d * 0.5;

  return (
    <group name="wp3-upt-perpustakaan-exterior" position={obb.center} rotation={[0, obb.rotY, 0]}>
      {/* ==================================================================== */}
      {/* 1. WHITE-CREAM 4-FLOOR LIBRARY EXTERIOR VOLUME & ~45% WARM WINDOWS   */}
      {/* ==================================================================== */}
      <mesh position={[0, h * 0.5, zShift]}>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          color="#e8e6e1"
          emissive="#e8e6e1"
          emissiveIntensity={0.14}
          roughness={0.86}
          metalness={0.02}
        />
      </mesh>

      {/* Front (+Z facing corridor road way/547802064) & Rear (-Z) articulated facades */}
      {[
        { z: frontZ + 0.04, rotY: 0 },
        { z: backZ - 0.04, rotY: Math.PI },
      ].map((f, idx) => (
        <mesh key={`lib-fac-${idx}`} position={[0, h * 0.5, f.z]} rotation={[0, f.rotY, 0]}>
          <planeGeometry args={[w - 0.24, h - 0.14]} />
          <meshStandardMaterial
            map={assets.facadeMap}
            emissive="#ffffff"
            emissiveMap={assets.facadeEmissive}
            emissiveIntensity={0.5}
            roughness={0.36}
            metalness={0.16}
          />
        </mesh>
      ))}

      {/* Approaching-camera East (+X) & West (-X) end facades with warm windows */}
      {[
        { x: -w * 0.5 - 0.04, rotY: -Math.PI / 2 },
        { x: w * 0.5 + 0.04, rotY: Math.PI / 2 },
      ].map((s, idx) => (
        <mesh key={`lib-end-${idx}`} position={[s.x, h * 0.5, zShift]} rotation={[0, s.rotY, 0]}>
          <planeGeometry args={[d - 0.3, h - 0.14]} />
          <meshStandardMaterial
            map={assets.facadeMap}
            emissive="#ffffff"
            emissiveMap={assets.facadeEmissive}
            emissiveIntensity={0.44}
            roughness={0.38}
            metalness={0.14}
          />
        </mesh>
      ))}

      {/* Crisp protruding white-cream concrete structural pilasters along front (+Z) facade */}
      {[-15.5, -7.8, 0.0, 7.8, 15.5].map((cx, idx) => (
        <mesh key={`lib-pil-${idx}`} position={[cx, h * 0.5, frontZ + 0.1]}>
          <boxGeometry args={[0.34, h, 0.18]} />
          <meshStandardMaterial
            color="#e5e4e0"
            emissive="#e5e4e0"
            emissiveIntensity={0.14}
            roughness={0.86}
          />
        </mesh>
      ))}

      {/* Thin crisp horizontal Itenas orange floor-edge accent strips (#f97316) */}
      {[3.82, 7.62, 11.42, h - 0.12].map((fy, idx) => (
        <mesh key={`lib-ostrip-${idx}`} position={[0, fy, frontZ + 0.16]}>
          <boxGeometry args={[w + 0.24, 0.18, 0.22]} />
          <meshStandardMaterial
            color="#f97316"
            emissive="#f97316"
            emissiveIntensity={0.16}
            roughness={0.5}
          />
        </mesh>
      ))}

      {/* Clean dark-slate roof parapet rim & low mechanical box (NO rooftop orange sign) */}
      <mesh position={[0, h + 0.18, zShift]}>
        <boxGeometry args={[w + 0.48, 0.36, d + 0.48]} />
        <meshStandardMaterial color="#3b4452" roughness={0.84} />
      </mesh>
      <mesh position={[-5.0, h + 0.85, zShift - 3.0]}>
        <boxGeometry args={[8.4, 1.05, 5.2]} />
        <meshStandardMaterial color="#475569" roughness={0.86} />
      </mesh>

      {/* ==================================================================== */}
      {/* 2. GROUND-FLOOR ICONIC ORANGE ENTRANCE PORTAL ("UPT. PERPUSTAKAAN")  */}
      {/*    Grounded at y = 0..5.45m, front edge lz = +18.2m (>=2.8m to road) */}
      {/* ==================================================================== */}
      <group position={[2.2, 0, frontZ]}>
        {/* Left & Right bold vertical orange portal piers firmly grounded at y = 0 */}
        {[-3.6, 3.6].map((px, idx) => (
          <mesh key={`portal-pier-${idx}`} position={[px, 2.72, 1.05]}>
            <boxGeometry args={[1.0, 5.44, 2.1]} />
            <meshStandardMaterial
              color="#f97316"
              emissive="#f97316"
              emissiveIntensity={0.22}
              roughness={0.44}
            />
          </mesh>
        ))}

        {/* Bold overhanging orange portal header beam at top of ground-floor entry */}
        <mesh position={[0, 4.78, 1.1]}>
          <boxGeometry args={[8.24, 1.54, 2.2]} />
          <meshStandardMaterial
            color="#f97316"
            emissive="#f97316"
            emissiveIntensity={0.22}
            roughness={0.44}
          />
        </mesh>

        {/* Crisp white/silver "UPT. PERPUSTAKAAN" + Itenas emblem sign mounted on front (+Z) & approaching (+X) faces of ground portal header */}
        <mesh position={[0, 4.78, 2.22]}>
          <planeGeometry args={[7.8, 1.38]} />
          <meshStandardMaterial
            map={assets.portalSignMap}
            emissive="#ffffff"
            emissiveMap={assets.portalSignEmissive}
            emissiveIntensity={0.58}
            roughness={0.4}
          />
        </mesh>
        <mesh position={[4.14, 4.78, 1.1]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.04, 1.16]} />
          <meshStandardMaterial
            map={assets.portalSignMap}
            emissive="#ffffff"
            emissiveMap={assets.portalSignEmissive}
            emissiveIntensity={0.58}
            roughness={0.4}
          />
        </mesh>

        {/* Warm wood-framed double glass entrance doors recessed inside the orange portal */}
        <mesh position={[0, 1.98, 0.36]}>
          <boxGeometry args={[6.16, 3.96, 0.18]} />
          <meshStandardMaterial color="#5c3a21" roughness={0.72} />
        </mesh>
        {[-1.45, 1.45].map((dx, idx) => (
          <mesh key={`door-glass-${idx}`} position={[dx, 1.9, 0.47]}>
            <planeGeometry args={[2.46, 3.42]} />
            <meshStandardMaterial
              color="#3a2c1c"
              emissive="#fcd38a"
              emissiveIntensity={0.52}
              roughness={0.2}
              metalness={0.2}
            />
          </mesh>
        ))}
        <mesh position={[0, 1.9, 0.49]}>
          <boxGeometry args={[0.16, 3.48, 0.06]} />
          <meshStandardMaterial color="#4a2e19" roughness={0.68} />
        </mesh>
        {[-0.22, 0.22].map((hx, idx) => (
          <mesh key={`door-handle-${idx}`} position={[hx, 1.28, 0.54]}>
            <cylinderGeometry args={[0.025, 0.025, 0.65, 6]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.25} />
          </mesh>
        ))}

        {/* Stone entry landing step inside portal */}
        <mesh position={[0, 0.1, 1.15]}>
          <boxGeometry args={[6.8, 0.2, 2.15]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.86} />
        </mesh>
      </group>

      {/* ==================================================================== */}
      {/* 3. HEXAGONAL PAVING APRON & LOW-POLY VINE PERGOLA CORRIDOR (60 FPS)  */}
      {/*    Flat hex paving plane + 5 white columns + 1 alpha vine leaf plane */}
      {/* ==================================================================== */}
      <mesh position={[0, 0.04, frontZ + 1.68]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w + 1.2, 3.4]} />
        <meshStandardMaterial map={assets.hexTex} roughness={0.9} metalness={0.04} />
      </mesh>

      {/* Vine Pergola Corridor along ground-floor front walkway west of portal (lx = -17.5..-2.5, lz <= +18.4m) */}
      <group position={[-10.0, 0, frontZ + 1.18]}>
        {/* 5 square white-cream concrete pergola columns grounded cleanly on paving */}
        {[-7.2, -3.6, 0, 3.6, 7.2].map((px, idx) => (
          <mesh key={`perg-col-${idx}`} position={[px, 1.72, 1.05]}>
            <boxGeometry args={[0.3, 3.44, 0.3]} />
            <meshStandardMaterial
              color="#e8e6e1"
              emissive="#e8e6e1"
              emissiveIntensity={0.14}
              roughness={0.86}
            />
          </mesh>
        ))}

        {/* Slender dark pergola outer beam & cross rafters */}
        <mesh position={[0, 3.46, 1.05]}>
          <boxGeometry args={[15.0, 0.16, 0.18]} />
          <meshStandardMaterial color="#252d3a" roughness={0.68} metalness={0.35} />
        </mesh>
        {[-7.2, -3.6, 0, 3.6, 7.2].map((px, idx) => (
          <mesh key={`perg-beam-${idx}`} position={[px, 3.46, 0]}>
            <boxGeometry args={[0.14, 0.14, 2.3]} />
            <meshStandardMaterial color="#252d3a" roughness={0.68} metalness={0.35} />
          </mesh>
        ))}

        {/* Single alpha-tested climbing vine foliage canopy plane (ZERO 3D leaf meshes) */}
        <mesh position={[0, 3.58, 0.04]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[15.2, 2.4]} />
          <meshStandardMaterial
            map={assets.vineTex}
            emissive="#1e4d30"
            emissiveMap={assets.vineTex}
            emissiveIntensity={0.24}
            transparent
            alphaTest={0.3}
            roughness={0.88}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* ==================================================================== */}
      {/* 4. ROADSIDE MONUMENT ("UNIT PELAKSANA TEKNIS PERPUSTAKAAN") & TREES  */}
      {/*    Anchored on approaching East-front forecourt (lz = +18.5m)        */}
      {/* ==================================================================== */}
      <group position={[9.4, 0, frontZ + 2.45]} rotation={[0, 0.36, 0]}>
        {/* Concrete base plinth */}
        <mesh position={[0, 0.12, 0]}>
          <boxGeometry args={[5.4, 0.24, 0.92]} />
          <meshStandardMaterial color="#4b5360" roughness={0.9} />
        </mesh>
        {/* Dark grey concrete sign block */}
        <mesh position={[0, 1.0, 0]}>
          <boxGeometry args={[3.7, 1.44, 0.38]} />
          <meshStandardMaterial color="#252c38" roughness={0.84} />
        </mesh>
        <mesh position={[0, 1.0, 0.21]}>
          <planeGeometry args={[3.58, 1.34]} />
          <meshStandardMaterial
            map={assets.monumentSignTex}
            emissive="#f8fafc"
            emissiveMap={assets.monumentSignTex}
            emissiveIntensity={0.36}
            roughness={0.48}
          />
        </mesh>
        {/* Twin exposed red-brick pillars with crisp white concrete caps */}
        {[-2.2, 2.2].map((px, pIdx) => (
          <group key={`lib-brick-${pIdx}`} position={[px, 0, 0]}>
            <mesh position={[0, 1.12, 0]}>
              <boxGeometry args={[0.68, 2.1, 0.68]} />
              <meshStandardMaterial map={assets.brickTex} roughness={0.9} metalness={0} />
            </mesh>
            <mesh position={[0, 2.24, 0]}>
              <boxGeometry args={[0.82, 0.16, 0.82]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.72} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 2 Low-Poly Shade Trees framing left/right corners cleanly clear of portal, road & spline */}
      {[
        { pos: [18.4, 0, frontZ + 1.2] as [number, number, number], s: 1.05 },
        { pos: [-19.2, 0, frontZ + 0.6] as [number, number, number], s: 1.0 },
      ].map((tree, idx) => (
        <group key={`lib-tree-${idx}`} position={tree.pos} scale={tree.s}>
          <mesh position={[0, 1.55, 0]}>
            <cylinderGeometry args={[0.14, 0.22, 3.1, 6]} />
            <meshStandardMaterial color="#36281f" roughness={0.95} />
          </mesh>
          <mesh position={[0, 3.95, 0]}>
            <dodecahedronGeometry args={[1.85, 0]} />
            <meshStandardMaterial color="#18422b" roughness={0.88} flatShading />
          </mesh>
          <mesh position={[0.7, 3.4, 0.4]}>
            <dodecahedronGeometry args={[1.25, 0]} />
            <meshStandardMaterial color="#1f5235" roughness={0.88} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}
