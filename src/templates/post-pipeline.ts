/**
 * threejs-drama-short — Post-Processing Pipeline
 * Subtle DOF (BokehPass) + Selective HDR Bloom + Neutral/ACES Tone Mapping + Light Warm-Cool Grade.
 * Zero heavy world ink outlines so stylized PBR textures, glass, and grass stay crisp.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export interface PostPipelineHandle {
  composer: EffectComposer;
  setFocus: (focusDist: number, aperture?: number, maxBlur?: number) => void;
  setSize: (w: number, h: number) => void;
  render: () => void;
}

const DramaGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSaturation: { value: 1.06 },
    uContrast: { value: 1.05 },
    uVignette: { value: 0.16 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uVignette;
    varying vec2 vUv;
    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;
      // Gentle contrast pivot
      col = (col - 0.5) * uContrast + 0.5;
      // Subtle saturation lift
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);
      // Soft edge vignette keeps eye centered on faces/evidence
      float d = distance(vUv, vec2(0.5));
      col *= 1.0 - smoothstep(0.45, 0.92, d) * uVignette;
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), tex.a);
    }
  `,
};

export function createPostPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width = 1080,
  height = 1920
): PostPipelineHandle {
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  // Subtle DOF — keep OFF (aperture 0) on aerials & top-down evidence shots
  const bokehPass = new BokehPass(scene, camera, {
    focus: 4.5,
    aperture: 0.00018,
    maxblur: 0.0045,
  });
  composer.addPass(bokehPass);

  // Selective bloom strictly on HDR emissives (boundary laser lines, sun glints)
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    0.25, // strength
    0.45, // radius
    1.0 // threshold (HDR only)
  );
  composer.addPass(bloomPass);

  // Tone map to sRGB output before subtle grade
  composer.addPass(new OutputPass());

  const gradePass = new ShaderPass(DramaGradeShader);
  composer.addPass(gradePass);

  return {
    composer,
    setFocus(focusDist: number, aperture = 0.00018, maxBlur = 0.0045) {
      const uniforms = bokehPass.uniforms as Record<string, THREE.IUniform>;
      if (uniforms.focus) uniforms.focus.value = focusDist;
      if (uniforms.aperture) uniforms.aperture.value = aperture;
      if (uniforms.maxblur) uniforms.maxblur.value = maxBlur;
      bokehPass.enabled = aperture > 0.00001;
    },
    setSize(w: number, h: number) {
      composer.setSize(w, h);
      bloomPass.setSize(w, h);
    },
    render() {
      composer.render();
    },
  };
}
