import * as THREE from 'three';

export interface ProceduralBuildingMaterialOptions {
  baseColor: string;
  altColorA?: string;
  altColorB?: string;
  roofTint: string;
  parapetColor: string;
  windowLitA: string;
  windowLitB: string;
  windowUnlit: string;
  litThreshold: number;
  emissiveStrength: number;
  roughness: number;
  metalness: number;
  opacity: number;
  opaque?: boolean;
  isResidential?: boolean;
  seedOffset: number;
}

export interface ProceduralBuildingMaterialResult {
  material: THREE.MeshStandardMaterial;
  uniforms: {
    uFade: { value: number };
  };
}

/**
 * Architectural PBR facade material via onBeforeCompile:
 * - Supports strictly opaque rendering (transparent: false, depthWrite: true) to prevent merged-mesh X-ray ghosting
 * - Deterministic per-block wall palette variation (warm muted night tones for surrounding Bandung buildings)
 * - Projects proportional world-space floors and recessed windows without oversized glowing blocks
 */
export function createProceduralBuildingMaterial(
  opts: ProceduralBuildingMaterialOptions
): ProceduralBuildingMaterialResult {
  const isOpaque = opts.opaque ?? false;
  const isResidential = opts.isResidential ?? false;

  const uniforms = {
    uFade: { value: 1.0 },
    uBaseColor: { value: new THREE.Color(opts.baseColor) },
    uAltColorA: { value: new THREE.Color(opts.altColorA ?? opts.baseColor) },
    uAltColorB: { value: new THREE.Color(opts.altColorB ?? opts.baseColor) },
    uRoofTint: { value: new THREE.Color(opts.roofTint) },
    uParapetColor: { value: new THREE.Color(opts.parapetColor) },
    uWindowLitA: { value: new THREE.Color(opts.windowLitA) },
    uWindowLitB: { value: new THREE.Color(opts.windowLitB) },
    uWindowUnlit: { value: new THREE.Color(opts.windowUnlit) },
    uLitThreshold: { value: opts.litThreshold },
    uEmissiveStrength: { value: opts.emissiveStrength },
    uSeedOffset: { value: opts.seedOffset },
    uResidential: { value: isResidential ? 1.0 : 0.0 },
  };

  const material = new THREE.MeshStandardMaterial({
    color: opts.baseColor,
    roughness: opts.roughness,
    metalness: opts.metalness,
    transparent: !isOpaque,
    opacity: isOpaque ? 1.0 : opts.opacity,
    depthWrite: true,
  });

  material.customProgramCacheKey = () =>
    `astra-arch-facade-v3-${opts.seedOffset}-${opts.litThreshold}-${isOpaque ? 1 : 0}-${isResidential ? 1 : 0}`;

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 avWorldPos = modelMatrix * vec4(transformed, 1.0);
        vWorldPos = avWorldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        uniform float uFade;
        uniform vec3 uBaseColor;
        uniform vec3 uAltColorA;
        uniform vec3 uAltColorB;
        uniform vec3 uRoofTint;
        uniform vec3 uParapetColor;
        uniform vec3 uWindowLitA;
        uniform vec3 uWindowLitB;
        uniform vec3 uWindowUnlit;
        uniform float uLitThreshold;
        uniform float uEmissiveStrength;
        uniform float uSeedOffset;
        uniform float uResidential;

        float avHash31(vec3 p) {
          p = fract(p * vec3(0.1031, 0.1030, 0.0973));
          p += dot(p, p.yxz + 33.33);
          return fract((p.x + p.y) * p.z);
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        bool avIsRoof = abs(vWorldNormal.y) > 0.5;
        vec3 avWindowEmit = vec3(0.0);

        // Deterministic per-building wall tone so surrounding blocks look solid & varied, never pitch black
        vec2 blockCell = floor(vWorldPos.xz / 12.0);
        float blockHash = avHash31(vec3(blockCell.x, uSeedOffset, blockCell.y));
        vec3 wallColor = blockHash < 0.34
          ? uBaseColor
          : (blockHash < 0.67 ? uAltColorA : uAltColorB);

        if (avIsRoof) {
          vec2 roofGrid = abs(fract(vWorldPos.xz / 5.5) - 0.5);
          float seam = smoothstep(0.46, 0.5, max(roofGrid.x, roofGrid.y));
          if (uResidential > 0.5) {
            // Solid muted clay/slate roof tone for neighborhood buildings
            vec3 resRoof = mix(uRoofTint, vec3(0.24, 0.15, 0.12), step(0.5, blockHash) * 0.55);
            diffuseColor.rgb = mix(resRoof, uParapetColor, seam * 0.18);
          } else {
            diffuseColor.rgb = mix(diffuseColor.rgb * uRoofTint, uParapetColor, seam * 0.25);
            avWindowEmit = uParapetColor * 0.04;
          }
        } else {
          diffuseColor.rgb = wallColor;

          float floorH = uResidential > 0.5 ? 3.3 : 3.8;
          float bayW = uResidential > 0.5 ? 2.5 : 2.6;
          float floorIdx = floor(vWorldPos.y / floorH);
          float floorFrac = fract(vWorldPos.y / floorH);

          float wallAxis = abs(vWorldNormal.x) > abs(vWorldNormal.z) ? vWorldPos.z : vWorldPos.x;
          float wallPlane = abs(vWorldNormal.x) > abs(vWorldNormal.z)
            ? floor(vWorldPos.x * 0.5)
            : floor(vWorldPos.z * 0.5);
          float bayIdx = floor(wallAxis / bayW);
          float bayFrac = fract(wallAxis / bayW);

          // Proportional residential windows (compact, never oversized neon squares)
          float bx0 = uResidential > 0.5 ? 0.30 : 0.18;
          float bx1 = uResidential > 0.5 ? 0.70 : 0.82;
          float by0 = uResidential > 0.5 ? 0.34 : 0.28;
          float by1 = uResidential > 0.5 ? 0.72 : 0.77;

          float inBayX = step(bx0, bayFrac) * step(bayFrac, bx1);
          float inBayY = step(by0, floorFrac) * step(floorFrac, by1);
          float aboveGround = step(1.25, vWorldPos.y);
          float windowMask = inBayX * inBayY * aboveGround;

          // Subtle architectural floor cornice band
          float slabBand = 1.0 - smoothstep(0.0, 0.11, floorFrac);
          diffuseColor.rgb = mix(diffuseColor.rgb, uParapetColor, slabBand * 0.24);

          vec3 cellId = vec3(bayIdx, floorIdx, wallPlane + uSeedOffset);
          float h1 = avHash31(cellId);
          float h2 = avHash31(cellId + vec3(19.7, 7.3, 41.1));
          float isLit = step(uLitThreshold, h1) * windowMask;

          diffuseColor.rgb = mix(diffuseColor.rgb, uWindowUnlit, windowMask * 0.72);
          vec3 litColor = mix(uWindowLitA, uWindowLitB, h2);
          float intensityVar = 0.45 + 0.55 * avHash31(cellId + vec3(3.1, 11.4, 5.9));
          diffuseColor.rgb = mix(diffuseColor.rgb, litColor, isLit * 0.58);
          avWindowEmit = litColor * isLit * uEmissiveStrength * intensityVar;
        }`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += avWindowEmit * uFade;`
      );
  };

  return { material, uniforms };
}
