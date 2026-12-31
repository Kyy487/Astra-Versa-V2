import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ParsedMapData } from '../../../utils/geojsonToThree';
import { useMissionStore } from '../../../store/useMissionStore';
import {
  createBuildingNumberPlaqueTexture,
  createCorrugatedFasciaTexture,
  createCorrugatedRoofSheetTexture,
  createGableVentRosterTexture,
} from '../../../utils/informaticsTextures';

interface Props {
  mapData: ParsedMapData;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Low-pitched gable roof geometry constants (~13.8 deg slope over 19.15m depth)
const RIDGE_HEIGHT = 2.35;
const ROOF_OVERHANG = 0.92;
const HOLO_PAD_CLEARANCE = 0.65; // hovers 0.65m cleanly above the gable ridge peak

// Deterministic interior window lighting pattern across 4 floors x 6 bays (south & north)
// 0 = unlit dark, 1 = soft warm classroom glow, 2 = cool lab/Lab I-Will glow
const WINDOW_MOOD: number[][] = [
  [0, 1, 0, 1, 1, 0], // Floor 1
  [1, 0, 1, 0, 1, 1], // Floor 2
  [0, 2, 2, 1, 0, 2], // Floor 3 (Labs)
  [2, 2, 0, 2, 2, 1], // Floor 4 (Lab I-Will)
];

/**
 * Architectural 4-story Gedung Sistem Informatika (Gedung 2 / Lab I-Will, way/120624409)
 * with cream-stone facade grid, low-pitched gable roof + corrugated fascia, peak ventilation
 * roster, building number "2" plaque, and smooth Act 1 (realistic physical) ->
 * Act 2 (tactical cyan scan + floating holo pad) transition.
 */
export function InformaticsBuilding({ mapData }: Props) {
  const tacticalGroupRef = useRef<THREE.Group>(null);
  const wireBodyMatRef = useRef<THREE.LineBasicMaterial>(null);
  const wireGableMatRef = useRef<THREE.LineBasicMaterial>(null);
  const laserBeamGroupRef = useRef<THREE.Group>(null);
  const laserFillMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const laserBorderMatRef = useRef<THREE.LineBasicMaterial>(null);
  const spotlightConeRef = useRef<THREE.Mesh>(null);
  const spotlightConeMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const holoPadGroupRef = useRef<THREE.Group>(null);
  const holoDiscMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const holoOuterRingRef = useRef<THREE.Mesh>(null);
  const holoOuterRingMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const holoInnerRingMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const holoCrossMat1Ref = useRef<THREE.MeshBasicMaterial>(null);
  const holoCrossMat2Ref = useRef<THREE.MeshBasicMaterial>(null);
  const radarRing1Ref = useRef<THREE.Mesh>(null);
  const radarRing2Ref = useRef<THREE.Mesh>(null);
  const radarPhaseRef = useRef(0);
  const scanClockRef = useRef(0);

  const obb = mapData.labIWillObb;

  const textures = useMemo(
    () => ({
      ventRoster: createGableVentRosterTexture(),
      fascia: createCorrugatedFasciaTexture(12),
      roofSheet: createCorrugatedRoofSheetTexture(14, 4),
      plaque2: createBuildingNumberPlaqueTexture('2'),
    }),
    []
  );

  const geos = useMemo(() => {
    if (!obb) return null;
    const w = obb.width;
    const d = obb.depth;
    const h = obb.height;
    const halfW = w * 0.5;
    const halfD = d * 0.5;

    // Triangular cream gable tympanum for East (+X) and West (-X) gable ends
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-halfD, 0);
    gableShape.lineTo(halfD, 0);
    gableShape.lineTo(0, RIDGE_HEIGHT);
    gableShape.closePath();
    const gableTympanumGeo = new THREE.ShapeGeometry(gableShape);

    // Tactical Act 2 wireframe edges matching the exact 4-story body + gable roof silhouette
    const wireBox = new THREE.BoxGeometry(w + 0.24, h + 0.1, d + 0.24);
    const bodyWireEdges = new THREE.EdgesGeometry(wireBox, 10);
    wireBox.dispose();

    const ew = halfW + ROOF_OVERHANG;
    const ed = halfD + ROOF_OVERHANG;
    const eaveY = h - 0.12;
    const ridgeY = h + RIDGE_HEIGHT + 0.08;
    const gVerts = [
      // Ridge beam
      -ew, ridgeY, 0, ew, ridgeY, 0,
      // West gable triangle
      -ew, eaveY, -ed, -ew, ridgeY, 0,
      -ew, eaveY, ed, -ew, ridgeY, 0,
      -ew, eaveY, -ed, -ew, eaveY, ed,
      // East gable triangle
      ew, eaveY, -ed, ew, ridgeY, 0,
      ew, eaveY, ed, ew, ridgeY, 0,
      ew, eaveY, -ed, ew, eaveY, ed,
      // Eave perimeter lines
      -ew, eaveY, -ed, ew, eaveY, -ed,
      -ew, eaveY, ed, ew, eaveY, ed,
    ];
    const gableWireGeo = new THREE.BufferGeometry();
    gableWireGeo.setAttribute('position', new THREE.Float32BufferAttribute(gVerts, 3));

    // Oriented vertical laser scan slice box matching building OBB
    const scanBox = new THREE.BoxGeometry(w + 1.8, 0.14, d + 1.8);
    const scanBorderEdges = new THREE.EdgesGeometry(scanBox, 10);

    return {
      gableTympanumGeo,
      bodyWireEdges,
      gableWireGeo,
      scanBox,
      scanBorderEdges,
    };
  }, [obb]);

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((t) => t.dispose());
    };
  }, [textures]);

  useEffect(() => {
    return () => {
      if (!geos) return;
      geos.gableTympanumGeo.dispose();
      geos.bodyWireEdges.dispose();
      geos.gableWireGeo.dispose();
      geos.scanBox.dispose();
      geos.scanBorderEdges.dispose();
    };
  }, [geos]);

  useFrame((_, delta) => {
    if (!obb) return;
    const clampedDelta = Math.min(delta, 0.08);
    const { scrollProgress: prog } = useMissionStore.getState();

    // Smooth Act 1 (< 0.18: purely physical) -> Act 2 (0.18..0.40: tactical cyan scan active)
    const cityFade = 1 - smoothstep(0.34, 0.395, prog);
    const scanBlend = smoothstep(0.18, 0.23, prog);
    const tacticalAlpha = scanBlend * cityFade;

    if (tacticalGroupRef.current) {
      tacticalGroupRef.current.visible = tacticalAlpha > 0.01;
    }
    if (tacticalAlpha <= 0.01) return;

    const labFocusBoost =
      smoothstep(0.2, 0.28, prog) * (1 - smoothstep(0.33, 0.39, prog));

    if (wireBodyMatRef.current) {
      wireBodyMatRef.current.opacity = (0.42 + labFocusBoost * 0.44) * tacticalAlpha;
    }
    if (wireGableMatRef.current) {
      wireGableMatRef.current.opacity = (0.52 + labFocusBoost * 0.42) * tacticalAlpha;
    }
    if (laserFillMatRef.current) {
      laserFillMatRef.current.opacity = (0.12 + labFocusBoost * 0.12) * tacticalAlpha;
    }
    if (laserBorderMatRef.current) {
      laserBorderMatRef.current.opacity = (0.68 + labFocusBoost * 0.28) * tacticalAlpha;
    }
    if (spotlightConeMatRef.current) {
      spotlightConeMatRef.current.opacity = (0.04 + labFocusBoost * 0.045) * tacticalAlpha;
    }
    if (holoDiscMatRef.current) {
      holoDiscMatRef.current.opacity = 0.28 * tacticalAlpha;
    }
    if (holoOuterRingMatRef.current) {
      holoOuterRingMatRef.current.opacity = 0.92 * tacticalAlpha;
    }
    if (holoInnerRingMatRef.current) {
      holoInnerRingMatRef.current.opacity = 0.72 * tacticalAlpha;
    }
    if (holoCrossMat1Ref.current) {
      holoCrossMat1Ref.current.opacity = 0.85 * tacticalAlpha;
    }
    if (holoCrossMat2Ref.current) {
      holoCrossMat2Ref.current.opacity = 0.85 * tacticalAlpha;
    }

    radarPhaseRef.current =
      (radarPhaseRef.current + clampedDelta * (0.38 + labFocusBoost * 0.22)) % 1;
    scanClockRef.current += clampedDelta * 1.05;

    // Sweep vertical cyan laser beam from ground (0.5m) up to gable roof ridge (h + RIDGE_HEIGHT)
    if (laserBeamGroupRef.current) {
      const topY = obb.height + RIDGE_HEIGHT;
      const sweep = 0.5 + 0.5 * Math.sin(scanClockRef.current);
      laserBeamGroupRef.current.position.y = 0.55 + sweep * (topY - 0.85);
    }

    // Gentle hover & rotation on the floating holographic drone pad cleanly above the gable ridge
    if (holoPadGroupRef.current) {
      const baseHoloY = obb.height + RIDGE_HEIGHT + HOLO_PAD_CLEARANCE;
      holoPadGroupRef.current.position.y =
        baseHoloY + Math.sin(scanClockRef.current * 1.4) * 0.12;
    }
    if (holoOuterRingRef.current) {
      holoOuterRingRef.current.rotation.z += clampedDelta * 0.45;
    }

    if (spotlightConeRef.current) {
      spotlightConeRef.current.rotation.z = Math.sin(scanClockRef.current * 0.55) * 0.14;
      spotlightConeRef.current.rotation.x = Math.cos(scanClockRef.current * 0.42) * 0.1;
    }

    const baseR = Math.max(15, mapData.labIWillRadius);
    const maxExpand = baseR * 2.45;
    const updateRing = (mesh: THREE.Mesh | null, phaseOffset: number) => {
      if (!mesh) return;
      const p = (radarPhaseRef.current + phaseOffset) % 1;
      const radius = 1 + p * maxExpand;
      mesh.scale.set(radius, radius, 1);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.pow(1 - p, 1.55) * (0.45 + labFocusBoost * 0.35) * tacticalAlpha;
    };

    updateRing(radarRing1Ref.current, 0);
    updateRing(radarRing2Ref.current, 0.5);
  });

  if (!obb || !geos) return null;

  const w = obb.width; // ~26.25m (long corridor sides)
  const d = obb.depth; // ~19.15m (short gable ends)
  const h = obb.height; // 15.2m (4 floors x 3.8m)
  const halfW = w * 0.5;
  const halfD = d * 0.5;
  const floorH = h / 4;

  // Roof slope math (~13.8 deg low-pitched gable running lengthwise along X)
  const slopeAngle = Math.atan2(RIDGE_HEIGHT, halfD);
  const halfSlopeRun = halfD + ROOF_OVERHANG;
  const slopeDrop = Math.tan(slopeAngle) * halfSlopeRun;
  const slopePanelDepth = Math.hypot(halfSlopeRun, slopeDrop);
  const roofLenX = w + ROOF_OVERHANG * 2;
  const ridgeY = h + RIDGE_HEIGHT;
  const eaveY = ridgeY - slopeDrop;

  // Column spacing arrays
  const longBayCount = 6;
  const longColXs = Array.from(
    { length: longBayCount + 1 },
    (_, i) => -halfW + (i / longBayCount) * w
  );
  const longBayW = w / longBayCount;

  const shortBayCount = 4;
  const shortColZs = Array.from(
    { length: shortBayCount + 1 },
    (_, i) => -halfD + (i / shortBayCount) * d
  );

  // Automatically orient local +X (gable front + HMIF access) directly toward GSG Itenas (way/120624422)
  // via dot product to GSG centroid, rotating +Math.PI if needed while preserving the exact OBB footprint.
  const gsgCenter = mapData.gsgObb?.center ?? [44.32, 0, 16.71];
  const toGsgX = gsgCenter[0] - obb.center[0];
  const toGsgZ = gsgCenter[2] - obb.center[2];
  const plusXx = Math.cos(obb.rotY);
  const plusXz = -Math.sin(obb.rotY);
  const facingRotY = plusXx * toGsgX + plusXz * toGsgZ < 0 ? obb.rotY + Math.PI : obb.rotY;

  return (
    <group
      name="informatics-lab-iwill"
      position={obb.center}
      rotation={[0, facingRotY, 0]}
    >
      {/* ==================================================================== */}
      {/* 1. 4-STORY ARCHITECTURAL BODY (Cream #dfd7c6 + Stone-Grey #6b747e)   */}
      {/* ==================================================================== */}
      {/* Main soft cream/bone-white core */}
      <mesh position={[0, h * 0.5, 0]}>
        <boxGeometry args={[w - 0.16, h, d - 0.16]} />
        <meshStandardMaterial color="#dfd7c6" roughness={0.78} metalness={0.05} />
      </mesh>

      {/* Protruding Stone-Grey Horizontal Floor Beams dividing Floors 1, 2, 3, and 4 */}
      {[0.24, floorH, floorH * 2, floorH * 3, h - 0.14].map((by, idx) => (
        <mesh key={idx} position={[0, by, 0]}>
          <boxGeometry args={[w + 0.16, idx === 0 ? 0.48 : 0.34, d + 0.16]} />
          <meshStandardMaterial color="#6b747e" roughness={0.78} metalness={0.1} />
        </mesh>
      ))}

      {/* Protruding Stone-Grey Vertical Columns along South (+Z) & North (-Z) Long Facades */}
      {[-1, 1].map((zDir) =>
        longColXs.map((cx, cIdx) => (
          <mesh key={`lc-${zDir}-${cIdx}`} position={[cx, h * 0.5, zDir * (halfD + 0.02)]}>
            <boxGeometry args={[0.42, h, 0.2]} />
            <meshStandardMaterial color="#6b747e" roughness={0.78} metalness={0.1} />
          </mesh>
        ))
      )}

      {/* Protruding Stone-Grey Vertical Columns along East (+X) & West (-X) Gable Ends */}
      {[-1, 1].map((xDir) =>
        shortColZs.slice(1, -1).map((cz, cIdx) => (
          <mesh key={`sc-${xDir}-${cIdx}`} position={[xDir * (halfW + 0.02), h * 0.5, cz]}>
            <boxGeometry args={[0.2, h, 0.42]} />
            <meshStandardMaterial color="#6b747e" roughness={0.78} metalness={0.1} />
          </mesh>
        ))
      )}

      {/* ==================================================================== */}
      {/* 2. LONG FACADES (+Z South & -Z North): RECESSED CORRIDORS, WINDOWS,  */}
      {/*    & ITENAS ORANGE UPPER BALCONY ACCENT (#e85a1c)                    */}
      {/* ==================================================================== */}
      {[-1, 1].map((zDir) => (
        <group key={`long-${zDir}`}>
          {/* Itenas Orange Accent Fascia along the outer upper-floor balcony edge */}
          <mesh position={[0, floorH * 3 + 0.36, zDir * (halfD + 0.15)]}>
            <boxGeometry args={[w + 0.24, 0.34, 0.14]} />
            <meshStandardMaterial
              color="#e85a1c"
              emissive="#e85a1c"
              emissiveIntensity={0.14}
              roughness={0.5}
              metalness={0.12}
            />
          </mesh>
          {/* Thin upper cornice orange accent stripe */}
          <mesh position={[0, h - 0.42, zDir * (halfD + 0.14)]}>
            <boxGeometry args={[w + 0.22, 0.2, 0.12]} />
            <meshStandardMaterial
              color="#e85a1c"
              emissive="#e85a1c"
              emissiveIntensity={0.12}
              roughness={0.5}
              metalness={0.12}
            />
          </mesh>

          {/* 4 Floors x 6 Bays of recessed aluminum-framed windows & corridor parapets */}
          {[0, 1, 2, 3].map((floorIdx) => {
            const fy = floorIdx * floorH;
            return Array.from({ length: longBayCount }, (_, bIdx) => {
              const bx = -halfW + (bIdx + 0.5) * longBayW;
              const mood =
                WINDOW_MOOD[floorIdx][(bIdx + (zDir === -1 ? 2 : 0)) % longBayCount];
              const isLitWarm = mood === 1;
              const isLitLab = mood === 2;

              return (
                <group key={`bay-${floorIdx}-${bIdx}`} position={[bx, fy, zDir * (halfD - 0.04)]}>
                  {/* Corridor cream-stone lower parapet railing wall */}
                  {floorIdx > 0 && (
                    <mesh position={[0, 0.62, zDir * 0.08]}>
                      <boxGeometry args={[longBayW - 0.46, 0.92, 0.12]} />
                      <meshStandardMaterial color="#d4ccb9" roughness={0.8} />
                    </mesh>
                  )}
                  {/* Recessed aluminum-framed window/classroom glazing */}
                  <mesh position={[0, floorIdx === 0 ? 1.85 : 2.15, 0]}>
                    <boxGeometry args={[longBayW - 0.62, floorIdx === 0 ? 2.4 : 1.75, 0.1]} />
                    <meshStandardMaterial
                      color={isLitLab ? '#172a3e' : isLitWarm ? '#25211a' : '#131b26'}
                      emissive={isLitLab ? '#bae6fd' : isLitWarm ? '#fde68a' : '#000000'}
                      emissiveIntensity={isLitLab ? 0.34 : isLitWarm ? 0.26 : 0}
                      roughness={0.22}
                      metalness={0.55}
                    />
                  </mesh>
                  {/* Grey aluminum window frame mullions (top, bottom, center vertical) */}
                  <mesh position={[0, floorIdx === 0 ? 3.05 : 3.02, zDir * 0.06]}>
                    <boxGeometry args={[longBayW - 0.54, 0.08, 0.06]} />
                    <meshStandardMaterial color="#8a94a2" metalness={0.6} roughness={0.4} />
                  </mesh>
                  <mesh position={[0, floorIdx === 0 ? 1.85 : 2.15, zDir * 0.06]}>
                    <boxGeometry args={[0.07, floorIdx === 0 ? 2.4 : 1.75, 0.06]} />
                    <meshStandardMaterial color="#8a94a2" metalness={0.6} roughness={0.4} />
                  </mesh>
                </group>
              );
            });
          })}
        </group>
      ))}

      {/* ==================================================================== */}
      {/* 3. LOW-PITCHED GABLE ROOF (~13.8°), OVERHANG, CORRUGATED FASCIA,     */}
      {/*    GABLE PEAK VENTILATION ROSTER, & BUILDING NUMBER PLAQUE "2"       */}
      {/* ==================================================================== */}
      {/* East (+X) and West (-X) triangular gable end walls + peak ventilation roster + plaque "2" */}
      {[-1, 1].map((xDir) => (
        <group key={`gable-${xDir}`} position={[xDir * (halfW - 0.06), 0, 0]}>
          {/* Solid cream triangular gable tympanum */}
          <mesh
            position={[xDir * 0.01, h, 0]}
            rotation={[0, xDir === 1 ? Math.PI / 2 : -Math.PI / 2, 0]}
            geometry={geos.gableTympanumGeo}
          >
            <meshStandardMaterial
              color="#dfd7c6"
              roughness={0.78}
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* Rectangular dark ventilation roster centered at the triangular gable peak */}
          <mesh position={[xDir * 0.09, h + 0.94, 0]}>
            <boxGeometry args={[0.12, 1.05, 3.85]} />
            <meshStandardMaterial color="#47505c" roughness={0.78} />
          </mesh>
          <mesh
            position={[xDir * 0.16, h + 0.94, 0]}
            rotation={[0, xDir === 1 ? Math.PI / 2 : -Math.PI / 2, 0]}
          >
            <planeGeometry args={[3.72, 0.94]} />
            <meshStandardMaterial
              map={textures.ventRoster}
              roughness={0.82}
            />
          </mesh>

          {/* Building Number Plaque "2" centered cleanly on the Floor 2 cream bay (zero column overlap) */}
          <group position={[xDir * 0.11, floorH + 1.9, xDir === 1 ? -d * 0.125 : d * 0.125]}>
            <mesh>
              <boxGeometry args={[0.05, 0.86, 0.86]} />
              <meshStandardMaterial color="#2a3342" roughness={0.55} />
            </mesh>
            <mesh
              position={[xDir * 0.032, 0, 0]}
              rotation={[0, xDir === 1 ? Math.PI / 2 : -Math.PI / 2, 0]}
            >
              <planeGeometry args={[0.82, 0.82]} />
              <meshStandardMaterial
                map={textures.plaque2}
                emissive="#e2e8f0"
                emissiveMap={textures.plaque2}
                emissiveIntensity={0.28}
                roughness={0.42}
              />
            </mesh>
          </group>

          {/* Gable end recessed windows centered strictly inside cream wall bays (zero column overlap, clear of plaque "2") */}
          {[1, 2, 3].map((floorIdx) =>
            [-d * 0.375, -d * 0.125, d * 0.125, d * 0.375].map((wz, wIdx) => {
              // Keep the Floor 2 plaque "2" bay and flanking outer bays cleanly solid cream
              const isPlaqueBay =
                floorIdx === 1 && ((xDir === 1 && wIdx === 1) || (xDir === -1 && wIdx === 2));
              const showWindow =
                !isPlaqueBay &&
                ((floorIdx === 1 && (wIdx === 2 || wIdx === 1)) ||
                  (floorIdx >= 2 && (wIdx === 1 || wIdx === 2)));
              if (!showWindow) return null;

              const isLabBlue = floorIdx === 3 && wIdx === 2;
              const isWarmLit = floorIdx === 2;
              return (
                <mesh
                  key={`gw-${floorIdx}-${wIdx}`}
                  position={[xDir * 0.04, floorIdx * floorH + 2.05, wz]}
                >
                  <boxGeometry args={[0.1, 1.65, 3.05]} />
                  <meshStandardMaterial
                    color="#162130"
                    emissive={isLabBlue ? '#bae6fd' : isWarmLit ? '#fde68a' : '#000000'}
                    emissiveIntensity={isLabBlue ? 0.3 : isWarmLit ? 0.2 : 0}
                    roughness={0.25}
                    metalness={0.5}
                  />
                </mesh>
              );
            })
          )}
        </group>
      ))}

      {/* Two sloped corrugated low-pitched roof planes (South +Z & North -Z slopes) */}
      {[-1, 1].map((zDir) => (
        <group key={`slope-${zDir}`}>
          <mesh
            position={[0, (ridgeY + eaveY) * 0.5 + 0.08, zDir * (halfSlopeRun * 0.5)]}
            rotation={[zDir * slopeAngle, 0, 0]}
          >
            <boxGeometry args={[roofLenX, 0.16, slopePanelDepth]} />
            <meshStandardMaterial
              map={textures.roofSheet}
              color="#3d4654"
              roughness={0.82}
              metalness={0.18}
            />
          </mesh>
          {/* Corrugated Light-Grey/White Horizontal Eave Fascia (Lisplang Bergelombang) */}
          <mesh position={[0, eaveY + 0.04, zDir * (halfSlopeRun + 0.03)]}>
            <boxGeometry args={[roofLenX + 0.08, 0.34, 0.1]} />
            <meshStandardMaterial
              map={textures.fascia}
              emissive="#d8dee8"
              emissiveMap={textures.fascia}
              emissiveIntensity={0.14}
              roughness={0.62}
            />
          </mesh>
        </group>
      ))}

      {/* Roof ridge cap beam running lengthwise along the gable peak */}
      <mesh position={[0, ridgeY + 0.14, 0]}>
        <boxGeometry args={[roofLenX + 0.1, 0.2, 0.42]} />
        <meshStandardMaterial color="#cfd6df" roughness={0.6} metalness={0.18} />
      </mesh>

      {/* Corrugated Light-Grey/White Gable Rake Fascia framing both East (+X) & West (-X) roof overhangs */}
      {[-1, 1].map((xDir) =>
        [-1, 1].map((zDir) => (
          <mesh
            key={`rake-${xDir}-${zDir}`}
            position={[
              xDir * (halfW + ROOF_OVERHANG + 0.02),
              (ridgeY + eaveY) * 0.5 + 0.06,
              zDir * (halfSlopeRun * 0.5),
            ]}
            rotation={[zDir * slopeAngle, 0, 0]}
          >
            <boxGeometry args={[0.12, 0.32, slopePanelDepth + 0.06]} />
            <meshStandardMaterial
              map={textures.fascia}
              emissive="#d8dee8"
              emissiveMap={textures.fascia}
              emissiveIntensity={0.16}
              roughness={0.6}
            />
          </mesh>
        ))
      )}

      {/* ==================================================================== */}
      {/* 4. ACT 2 TACTICAL LAB I-WILL SCAN OVERLAY (Fades in 0.18 -> 0.23)    */}
      {/*    Completely invisible during Act 1 (< 0.18) so Gedung 2 looks 100% */}
      {/*    realistic, then activates seamlessly over the gable-roof building */}
      {/* ==================================================================== */}
      <group ref={tacticalGroupRef} visible={false}>
        {/* Cyan Wireframe Edge Overlay tracing the 4-story body + gable roof */}
        <lineSegments position={[0, h * 0.5, 0]} geometry={geos.bodyWireEdges}>
          <lineBasicMaterial
            ref={wireBodyMatRef}
            color={[0.25, 1.65, 2.35]}
            toneMapped={false}
            transparent
            opacity={0}
          />
        </lineSegments>
        <lineSegments geometry={geos.gableWireGeo}>
          <lineBasicMaterial
            ref={wireGableMatRef}
            color={[0.32, 1.9, 2.65]}
            toneMapped={false}
            transparent
            opacity={0}
          />
        </lineSegments>

        {/* Vertical Cyan Laser Scan Beam sweeping ground -> gable roof ridge */}
        <group ref={laserBeamGroupRef} position={[0, 6, 0]}>
          <mesh geometry={geos.scanBox}>
            <meshBasicMaterial
              ref={laserFillMatRef}
              color="#38bdf8"
              transparent
              opacity={0}
              depthWrite={false}
            />
          </mesh>
          <lineSegments geometry={geos.scanBorderEdges}>
            <lineBasicMaterial
              ref={laserBorderMatRef}
              color={[0.28, 1.85, 2.7]}
              toneMapped={false}
              transparent
              opacity={0}
            />
          </lineSegments>
        </group>

        {/* Subtle Overhead Sweeping Spotlight Cone above the gable ridge */}
        <mesh ref={spotlightConeRef} position={[0, ridgeY + 23, 0]}>
          <coneGeometry args={[18, 46, 28, 1, true]} />
          <meshBasicMaterial
            ref={spotlightConeMatRef}
            color="#bae6fd"
            transparent
            opacity={0}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>

        {/* Floating Holographic Drone Landing Pad cleanly 0.65m ABOVE the gable roof ridge peak */}
        <group ref={holoPadGroupRef} position={[0, ridgeY + HOLO_PAD_CLEARANCE, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[5.8, 36]} />
            <meshBasicMaterial
              ref={holoDiscMatRef}
              color="#0c1d2e"
              transparent
              opacity={0}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <mesh ref={holoOuterRingRef} position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[4.55, 4.95, 48]} />
            <meshBasicMaterial
              ref={holoOuterRingMatRef}
              color={[2.2, 1.45, 0.32]}
              toneMapped={false}
              transparent
              opacity={0}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[2.1, 2.3, 32]} />
            <meshBasicMaterial
              ref={holoInnerRingMatRef}
              color={[0.35, 1.75, 2.4]}
              toneMapped={false}
              transparent
              opacity={0}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <boxGeometry args={[7.4, 0.04, 0.22]} />
            <meshBasicMaterial
              ref={holoCrossMat1Ref}
              color="#e2e8f0"
              transparent
              opacity={0}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <boxGeometry args={[0.22, 0.04, 7.4]} />
            <meshBasicMaterial
              ref={holoCrossMat2Ref}
              color="#e2e8f0"
              transparent
              opacity={0}
              depthWrite={false}
            />
          </mesh>
        </group>

        {/* Dual Expanding Cyan Radar Scan Rings at Ground Level */}
        <mesh ref={radarRing1Ref} position={[0, 0.45, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.93, 1.0, 64]} />
          <meshBasicMaterial
            color={[0.25, 1.75, 2.5]}
            transparent
            opacity={0}
            toneMapped={false}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <mesh ref={radarRing2Ref} position={[0, 0.52, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.94, 1.0, 64]} />
          <meshBasicMaterial
            color={[0.25, 1.5, 2.2]}
            transparent
            opacity={0}
            toneMapped={false}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}
