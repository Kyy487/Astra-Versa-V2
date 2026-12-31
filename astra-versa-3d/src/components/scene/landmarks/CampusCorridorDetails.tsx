import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { ParsedMapData } from '../../../utils/geojsonToThree';
import {
  createBlueDirectionSignTexture,
  createHexPavingTexture,
  createYellowRoadArrowTexture,
} from '../../../utils/campusDetailsTextures';

interface Props {
  mapData: ParsedMapData;
}

interface OrientedSpot {
  x: number;
  z: number;
  rotY: number;
}

/**
 * Signature Itenas inner-campus corridor details (strictly inside exterior campus group,
 * automatically hidden at scrollProgress >= 0.19 when entering Lab I-Will interior):
 *  - Giant PCB Circuit / CPU Motherboard Mural mounted flush along the corridor to Gedung 2
 *  - Horizontal Itenas orange inter-floor accent strip along the corridor flank
 *  - Painted yellow directional arrows on internal asphalt entrance avenue
 *  - Hexagonal paving apron strips + concrete planter boxes with neatly trimmed hedges
 *  - Round blue directional signs & orange-hooded convex corner mirrors at corridor junctions
 */
export function CampusCorridorDetails({ mapData }: Props) {
  const planterBoxRef = useRef<THREE.InstancedMesh>(null);
  const planterHedgeRef = useRef<THREE.InstancedMesh>(null);
  const signPoleRef = useRef<THREE.InstancedMesh>(null);

  const textures = useMemo(
    () => ({
      hexPaving: createHexPavingTexture(5, 12),
      yellowArrow: createYellowRoadArrowTexture(),
      blueSign: createBlueDirectionSignTexture(),
    }),
    []
  );

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((t) => t.dispose());
    };
  }, [textures]);

  const layout = useMemo(() => {
    const pts = mapData.gateInfo.entranceDriveway;
    const arrows: OrientedSpot[] = [];
    const planters: OrientedSpot[] = [];
    const walkwayStrips: { x: number; z: number; rotY: number; len: number }[] = [];
    const signAnchors: { x: number; z: number; rotY: number; kind: 'sign' | 'mirror' }[] = [];

    if (pts.length >= 2) {
      // Sample yellow directional arrows, hex-paved side walkways, planters & junction signs along driveway
      let arrowBudget = 0;
      for (let i = 0; i < pts.length - 1; i += 1) {
        const a = pts[i];
        const b = pts[i + 1];
        const dx = b[0] - a[0];
        const dz = b[2] - a[2];
        const segLen = Math.hypot(dx, dz);
        if (segLen < 6) continue;
        const tx = dx / segLen;
        const tz = dz / segLen;
        const rx = -tz; // Right side normal looking inward along driveway
        const rz = tx;
        // Plane rotated [-PI/2, 0, 0] points its top (-Z local) toward (0, 0, -1),
        // so rotY = atan2(-tx, -tz) points the painted yellow arrow cleanly forward along (tx, tz)
        const arrowYaw = Math.atan2(-tx, -tz);
        const alongYaw = Math.atan2(tx, tz);

        // Place yellow painted arrows at clean intervals along the inbound left-hand lane
        const count = Math.max(1, Math.floor(segLen / 22));
        for (let k = 0; k < count && arrowBudget < 5; k += 1) {
          const frac = (k + 0.5) / count;
          if (i === 0 && frac < 0.45) continue; // Keep Main Gate barrier island clear
          arrows.push({
            x: a[0] + dx * frac - rx * 1.9,
            z: a[2] + dz * frac - rz * 1.9,
            rotY: arrowYaw,
          });
          arrowBudget += 1;
        }

        // Hexagonal paving pedestrian strip + neatly trimmed concrete planter boxes along inner avenue edge
        if (i >= 1 && i <= 2) {
          const midX = (a[0] + b[0]) * 0.5;
          const midZ = (a[2] + b[2]) * 0.5;
          walkwayStrips.push({
            x: midX + rx * 6.4,
            z: midZ + rz * 6.4,
            rotY: alongYaw,
            len: Math.min(segLen * 0.85, 34),
          });

          for (const frac of [0.28, 0.54, 0.78]) {
            planters.push({
              x: a[0] + dx * frac + rx * 7.8,
              z: a[2] + dz * frac + rz * 7.8,
              rotY: alongYaw,
            });
          }
        }
      }

      // 3 Round Blue Directional Signs + 2 Convex Safety Mirrors at inner corridor junctions toward Gedung 2
      signAnchors.push(
        { x: -72.5, z: 72.0, rotY: 0.35, kind: 'sign' },
        { x: -53.2, z: 24.5, rotY: 0.45, kind: 'sign' },
        { x: -16.5, z: 36.0, rotY: -0.25, kind: 'sign' },
        { x: -64.5, z: 46.0, rotY: 0.72, kind: 'mirror' },
        { x: 18.5, z: 34.5, rotY: -0.55, kind: 'mirror' }
      );
    }

    return { arrows, planters, walkwayStrips, signAnchors };
  }, [mapData.gateInfo.entranceDriveway]);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (planterBoxRef.current && planterHedgeRef.current && layout.planters.length > 0) {
      layout.planters.forEach((p, idx) => {
        dummy.position.set(p.x, 0.28, p.z);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        planterBoxRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(p.x, 0.78, p.z);
        dummy.updateMatrix();
        planterHedgeRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      planterBoxRef.current.instanceMatrix.needsUpdate = true;
      planterHedgeRef.current.instanceMatrix.needsUpdate = true;
    }

    if (signPoleRef.current && layout.signAnchors.length > 0) {
      layout.signAnchors.forEach((s, idx) => {
        dummy.position.set(s.x, 1.38, s.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        signPoleRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      signPoleRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [layout]);

  const gsgObb = mapData.gsgObb;

  return (
    <group name="campus-corridor-details">
      {/* 1. HORIZONTAL ITENAS ORANGE INTER-FLOOR ACCENT BAND ALONG GSG CORRIDOR TOWARD GEDUNG 2 */}
      {gsgObb && (
        <group position={gsgObb.center} rotation={[0, gsgObb.rotY, 0]}>
          <mesh position={[gsgObb.width * 0.5 + 0.06, 1.15, -0.45]}>
            <boxGeometry args={[0.14, 0.28, gsgObb.depth - 1.2]} />
            <meshStandardMaterial
              color="#e85a1c"
              emissive="#e85a1c"
              emissiveIntensity={0.18}
              roughness={0.5}
            />
          </mesh>
        </group>
      )}

      {/* 2. PAINTED YELLOW DIRECTIONAL ARROWS ALONG INTERNAL CAMPUS DRIVEWAY */}
      {layout.arrows.map((ar, idx) => (
        <mesh
          key={`arrow-${idx}`}
          position={[ar.x, 0.032, ar.z]}
          rotation={[-Math.PI / 2, 0, ar.rotY]}
        >
          <planeGeometry args={[1.45, 3.1]} />
          <meshStandardMaterial
            map={textures.yellowArrow}
            emissive="#eab308"
            emissiveMap={textures.yellowArrow}
            emissiveIntensity={0.24}
            transparent
            alphaTest={0.1}
            depthWrite={false}
            roughness={0.82}
          />
        </mesh>
      ))}

      {/* 3. HEXAGONAL PAVING WALKWAY STRIPS BORDERING INTERNAL CAMPUS AVENUE */}
      {layout.walkwayStrips.map((ws, idx) => (
        <mesh
          key={`hex-${idx}`}
          position={[ws.x, 0.045, ws.z]}
          rotation={[-Math.PI / 2, 0, ws.rotY]}
        >
          <planeGeometry args={[2.6, ws.len]} />
          <meshStandardMaterial map={textures.hexPaving} roughness={0.9} metalness={0.04} />
        </mesh>
      ))}

      {/* 4. CONCRETE PLANTER BOXES WITH NEATLY TRIMMED HEDGES (InstancedMesh) */}
      {layout.planters.length > 0 && (
        <group>
          <instancedMesh ref={planterBoxRef} args={[undefined, undefined, layout.planters.length]}>
            <boxGeometry args={[1.15, 0.54, 4.2]} />
            <meshStandardMaterial color="#3c4554" roughness={0.86} metalness={0.04} />
          </instancedMesh>
          <instancedMesh
            ref={planterHedgeRef}
            args={[undefined, undefined, layout.planters.length]}
          >
            <boxGeometry args={[0.92, 0.56, 3.92]} />
            <meshStandardMaterial color="#1d4432" roughness={0.92} metalness={0} />
          </instancedMesh>
        </group>
      )}

      {/* 5. ROUND BLUE DIRECTIONAL SIGNS & CONVEX CORNER MIRRORS AT CAMPUS JUNCTIONS */}
      {layout.signAnchors.length > 0 && (
        <group>
          <instancedMesh ref={signPoleRef} args={[undefined, undefined, layout.signAnchors.length]}>
            <cylinderGeometry args={[0.04, 0.048, 2.75, 8]} />
            <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.38} />
          </instancedMesh>
          {layout.signAnchors.map((s, idx) =>
            s.kind === 'sign' ? (
              <group key={`sign-${idx}`} position={[s.x, 2.72, s.z]} rotation={[0, s.rotY, 0]}>
                <mesh>
                  <circleGeometry args={[0.38, 24]} />
                  <meshStandardMaterial
                    map={textures.blueSign}
                    emissive="#93c5fd"
                    emissiveMap={textures.blueSign}
                    emissiveIntensity={0.36}
                    transparent
                    alphaTest={0.3}
                    roughness={0.35}
                  />
                </mesh>
                <mesh position={[0, 0, -0.015]} rotation={[0, Math.PI, 0]}>
                  <circleGeometry args={[0.38, 24]} />
                  <meshStandardMaterial color="#94a3b8" metalness={0.65} roughness={0.45} />
                </mesh>
              </group>
            ) : (
              <group key={`mirror-${idx}`} position={[s.x, 2.75, s.z]} rotation={[0, s.rotY, 0]}>
                {/* Signature orange convex safety mirror hood */}
                <mesh>
                  <sphereGeometry args={[0.42, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
                  <meshStandardMaterial color="#e85a1c" roughness={0.45} metalness={0.18} />
                </mesh>
                {/* Reflective convex glass dome facing junction */}
                <mesh position={[0, 0, 0.04]} rotation={[Math.PI * 0.5, 0, 0]}>
                  <sphereGeometry args={[0.38, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.36]} />
                  <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.1} />
                </mesh>
              </group>
            )
          )}
        </group>
      )}
    </group>
  );
}
