import * as THREE from 'three';

export interface GisTerrainMaterialResult {
  material: THREE.MeshStandardMaterial;
  uniforms: {
    uOpacity: { value: number };
    uContourIntensity: { value: number };
  };
}

/**
 * Matte dark GIS topographic terrain shader (via MeshStandardMaterial.onBeforeCompile).
 * Renders solid charcoal terrain (#0b111a) with anti-aliased elevation isolines every
 * 2m (minor) and 8m (major) derived directly from world height, replacing generic triangle wireframes.
 */
export function createGisTerrainMaterial(): GisTerrainMaterialResult {
  const uniforms = {
    uOpacity: { value: 0.96 },
    uContourIntensity: { value: 1.0 },
    uMinorLineColor: { value: new THREE.Color('#243247') },
    uMajorLineColor: { value: new THREE.Color('#64748b') },
    uPeakTint: { value: new THREE.Color('#182235') },
  };

  const material = new THREE.MeshStandardMaterial({
    color: '#0b111a',
    roughness: 0.92,
    metalness: 0.06,
    transparent: true,
    opacity: 0.96,
  });

  material.customProgramCacheKey = () => 'astra-gis-contour-terrain-v1';

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vLocalElevation;
        varying vec2 vTerrainXZ;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vLocalElevation = position.y;
        vTerrainXZ = position.xz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vLocalElevation;
        varying vec2 vTerrainXZ;
        uniform float uOpacity;
        uniform float uContourIntensity;
        uniform vec3 uMinorLineColor;
        uniform vec3 uMajorLineColor;
        uniform vec3 uPeakTint;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Subtle elevation-based relief shading (darker valleys, matte slate ridges)
        float elevNorm = clamp((vLocalElevation + 6.0) / 36.0, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, uPeakTint, elevNorm * 0.65);

        // Anti-aliased GIS contour isolines via screen-space derivatives
        float minorStep = 2.0;
        float majorStep = 8.0;

        float minorCoord = vLocalElevation / minorStep;
        float minorDist = abs(fract(minorCoord - 0.5) - 0.5) / max(fwidth(minorCoord), 0.0001);
        float minorLine = 1.0 - smoothstep(0.65, 1.45, minorDist);

        float majorCoord = vLocalElevation / majorStep;
        float majorDist = abs(fract(majorCoord - 0.5) - 0.5) / max(fwidth(majorCoord), 0.0001);
        float majorLine = 1.0 - smoothstep(0.75, 1.65, majorDist);

        // Soft radial falloff toward terrain perimeter so edges blend seamlessly into matte void
        float radialFade = 1.0 - smoothstep(135.0, 208.0, length(vTerrainXZ));

        vec3 contourMix = uMinorLineColor * minorLine * 0.55 + uMajorLineColor * majorLine * 0.95;
        diffuseColor.rgb = mix(diffuseColor.rgb, uMajorLineColor, majorLine * 0.45 * radialFade * uContourIntensity);
        vec3 avGisEmit = contourMix * radialFade * uContourIntensity * 0.55;
        diffuseColor.a *= uOpacity * radialFade;`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += avGisEmit;`
      );
  };

  return { material, uniforms };
}
