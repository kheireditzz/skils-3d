/**
 * threejs-drama-short — Stylized PBR Indonesian World Kit
 * Lighting presets, sky gradient dome, instanced grass w/ character bend shader,
 * orange ribbed water tank (toren air), corrugated roller door, diegetic signboard generator.
 */
import * as THREE from 'three';

export type LightPresetName =
  | 'PAGI_CERAH'
  | 'SIANG_TERIK'
  | 'DAY_CLEAR'
  | 'GOLDEN_AERIAL'
  | 'INDOOR_CANTEEN'
  | 'NIGHT_DRAMATIC';

export interface LightPreset {
  sunAzDeg: number;
  sunElDeg: number;
  keyColor: string;
  keyIntensity: number;
  fillColor: string;
  fillIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  skyTop: string;
  skyHorizon: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
}

export const LIGHT_PRESETS: Record<LightPresetName, LightPreset> = {
  PAGI_CERAH: {
    sunAzDeg: 38,
    sunElDeg: 34,
    keyColor: '#FFE8C2',
    keyIntensity: 2.75,
    fillColor: '#CBE0FF',
    fillIntensity: 0.95,
    hemiSky: '#B2D8FF',
    hemiGround: '#9B8972',
    hemiIntensity: 1.45,
    skyTop: '#4A90E2',
    skyHorizon: '#DCEBFF',
    fogColor: '#D6E8FA',
    fogNear: 38,
    fogFar: 260,
  },
  SIANG_TERIK: {
    sunAzDeg: 28,
    sunElDeg: 60,
    keyColor: '#FFF8E8',
    keyIntensity: 3.1,
    fillColor: '#D7E8FF',
    fillIntensity: 1.05,
    hemiSky: '#9FD0FF',
    hemiGround: '#A5957E',
    hemiIntensity: 1.55,
    skyTop: '#2E79D9',
    skyHorizon: '#CFE6FF',
    fogColor: '#C5DDF5',
    fogNear: 42,
    fogFar: 280,
  },
  DAY_CLEAR: {
    sunAzDeg: 42,
    sunElDeg: 52,
    keyColor: '#FFF2DA',
    keyIntensity: 2.8,
    fillColor: '#C8DCFF',
    fillIntensity: 0.95,
    hemiSky: '#9BCBFF',
    hemiGround: '#8B7D66',
    hemiIntensity: 1.42,
    skyTop: '#3E82D6',
    skyHorizon: '#C8E1F8',
    fogColor: '#BDD7F5',
    fogNear: 35,
    fogFar: 240,
  },
  GOLDEN_AERIAL: {
    sunAzDeg: 48,
    sunElDeg: 24,
    keyColor: '#FFD08E',
    keyIntensity: 3.25,
    fillColor: '#B8CFFF',
    fillIntensity: 1.12,
    hemiSky: '#A8C4F2',
    hemiGround: '#8C6E52',
    hemiIntensity: 1.48,
    skyTop: '#4E7EC8',
    skyHorizon: '#FFD19A',
    fogColor: '#F2CFA4',
    fogNear: 46,
    fogFar: 260,
  },
  INDOOR_CANTEEN: {
    sunAzDeg: 25,
    sunElDeg: 65,
    keyColor: '#FFF4E3',
    keyIntensity: 2.35,
    fillColor: '#E8ECF2',
    fillIntensity: 0.75,
    hemiSky: '#E6EAF2',
    hemiGround: '#8A6B50',
    hemiIntensity: 1.25,
    skyTop: '#6FA9EA',
    skyHorizon: '#DCE9F8',
    fogColor: '#D6DFE8',
    fogNear: 30,
    fogFar: 180,
  },
  NIGHT_DRAMATIC: {
    sunAzDeg: 70,
    sunElDeg: 38,
    keyColor: '#9EC1FF',
    keyIntensity: 1.2,
    fillColor: '#486094',
    fillIntensity: 0.45,
    hemiSky: '#2B3F6B',
    hemiGround: '#1D1C24',
    hemiIntensity: 0.55,
    skyTop: '#0F1B33',
    skyHorizon: '#2A3F66',
    fogColor: '#1C2942',
    fogNear: 18,
    fogFar: 110,
  },
};

export function applyLightingPreset(
  scene: THREE.Scene,
  presetName: LightPresetName,
  shadowExtent = 22
): { sun: THREE.DirectionalLight; fill: THREE.DirectionalLight; sky: THREE.Mesh } {
  const p = LIGHT_PRESETS[presetName];
  scene.fog = new THREE.Fog(p.fogColor, p.fogNear, p.fogFar);

  const hemi = new THREE.HemisphereLight(p.hemiSky, p.hemiGround, p.hemiIntensity);
  scene.add(hemi);

  const az = THREE.MathUtils.degToRad(p.sunAzDeg);
  const el = THREE.MathUtils.degToRad(p.sunElDeg);
  const sun = new THREE.DirectionalLight(p.keyColor, p.keyIntensity);
  sun.position.set(
    Math.cos(el) * Math.sin(az) * 45,
    Math.sin(el) * 45,
    Math.cos(el) * Math.cos(az) * 45
  );
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -shadowExtent;
  sun.shadow.camera.right = shadowExtent;
  sun.shadow.camera.top = shadowExtent;
  sun.shadow.camera.bottom = -shadowExtent;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 120;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  // Soft front-side bounce fill light so background ruko facades stay crisp & colorful
  const fill = new THREE.DirectionalLight(p.fillColor, p.fillIntensity);
  fill.position.set(-18, 12, 22);
  scene.add(fill);

  const skyGeo = new THREE.SphereGeometry(260, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(p.skyTop) },
      uHorizon: { value: new THREE.Color(p.skyHorizon) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uTop, pow(h, 0.52));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);

  return { sun, fill, sky };
}

/**
 * Procedural PMREM environment reflection map (RTX-like sky/sun reflections on metals & glass).
 */
export function buildSkyEnvMap(
  renderer: THREE.WebGLRenderer,
  presetName: LightPresetName
): THREE.Texture {
  const p = LIGHT_PRESETS[presetName];
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(40, 20, 14),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        uTop: { value: new THREE.Color(p.skyTop) },
        uHor: { value: new THREE.Color(p.skyHorizon) },
        uSun: { value: new THREE.Color(p.keyColor) },
      },
      vertexShader: `
        varying vec3 vD;
        void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform vec3 uTop, uHor, uSun;
        varying vec3 vD;
        void main() {
          float h = clamp(vD.y, 0.0, 1.0);
          vec3 col = mix(uHor, uTop, pow(h, 0.5));
          float sunDot = max(dot(vD, normalize(vec3(0.55, 0.55, 0.62))), 0.0);
          col += uSun * pow(sunDot, 28.0) * 1.6;
          if (vD.y < 0.0) col = mix(uHor * 0.55, vec3(0.28, 0.25, 0.22), clamp(-vD.y * 2.5, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  envScene.add(dome);
  const rt = pmrem.fromScene(envScene, 0.03);
  dome.geometry.dispose();
  (dome.material as THREE.Material).dispose();
  pmrem.dispose();
  return rt.texture;
}

/**
 * Diegetic crisp signboard generator (unlit-balanced so text stays readable in shadow).
 */
export function createSignboardMesh(opts: {
  width: number;
  height: number;
  bgColor: string;
  title: string;
  subtitle?: string;
  textColor?: string;
  borderColor?: string;
}): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = Math.max(256, Math.round(1024 * (opts.height / opts.width)));
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = opts.bgColor;
  ctx.fillRect(0, 0, c.width, c.height);

  if (opts.borderColor) {
    ctx.strokeStyle = opts.borderColor;
    ctx.lineWidth = 24;
    ctx.strokeRect(12, 12, c.width - 24, c.height - 24);
  }

  ctx.fillStyle = opts.textColor ?? '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${Math.round(c.height * (opts.subtitle ? 0.34 : 0.44))}px sans-serif`;
  ctx.fillText(opts.title, c.width / 2, opts.subtitle ? c.height * 0.38 : c.height * 0.5);

  if (opts.subtitle) {
    ctx.font = `600 ${Math.round(c.height * 0.16)}px sans-serif`;
    ctx.globalAlpha = 0.92;
    ctx.fillText(opts.subtitle, c.width / 2, c.height * 0.72);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: new THREE.Color('#FFFFFF'),
    emissiveMap: tex,
    emissiveIntensity: 0.18,
    roughness: 0.55,
  });
  return new THREE.Mesh(new THREE.BoxGeometry(opts.width, opts.height, 0.08), mat);
}

/**
 * Iconic Indonesian ribbed orange water tank ("Toren Air").
 */
export function createTorenAir(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.56, 0),
    new THREE.Vector2(0.58, 0.25),
    new THREE.Vector2(0.54, 0.35),
    new THREE.Vector2(0.58, 0.55),
    new THREE.Vector2(0.54, 0.65),
    new THREE.Vector2(0.58, 0.95),
    new THREE.Vector2(0.46, 1.18),
    new THREE.Vector2(0.22, 1.24),
    new THREE.Vector2(0.22, 1.32),
    new THREE.Vector2(0, 1.34),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  const mat = new THREE.MeshStandardMaterial({
    color: '#EA7E1E',
    roughness: 0.36,
    metalness: 0.05,
  });
  const body = new THREE.Mesh(geo, mat);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);
  g.scale.setScalar(scale);
  return g;
}

/**
 * Glowing vertical orange boundary laser stake (triggers subtle bloom on threshold >= 1.0).
 */
export function createBoundaryLaser(height = 3.2): THREE.Group {
  const g = new THREE.Group();
  const stake = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.45, 10),
    new THREE.MeshStandardMaterial({ color: '#D93B2B', roughness: 0.4 })
  );
  stake.position.y = 0.225;
  g.add(stake);

  const line = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, height, 8),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#FF6A1A').multiplyScalar(1.8), // HDR -> selective bloom
      toneMapped: false,
    })
  );
  line.position.y = height / 2;
  g.add(line);
  return g;
}

/**
 * Instanced tall wild grass with wind sway AND character radial bend shader
 * (prevents floating feet illusion seen in raw billboard grass scenes).
 */
export function createInteractiveGrass(opts: {
  count?: number;
  areaWidth: number;
  areaDepth: number;
  bladeHeight?: number;
}): {
  mesh: THREE.InstancedMesh;
  update: (time: number, charPositions: THREE.Vector3[]) => void;
} {
  const count = opts.count ?? 4000;
  const bh = opts.bladeHeight ?? 0.58;
  const bladeGeo = new THREE.PlaneGeometry(0.052, bh, 1, 3);
  // Taper blades cleanly into sharp organic points at the tip (no rectangular ribbons!)
  const posAttr = bladeGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const vy = posAttr.getY(i);
    const normH = (vy + bh / 2) / bh; // 0 root -> 1 tip
    posAttr.setX(i, posAttr.getX(i) * (1.0 - normH * 0.92));
  }
  posAttr.needsUpdate = true;
  bladeGeo.translate(0, bh / 2, 0);

  // Pre-allocate up to 8 character positions
  const charUniforms = Array.from({ length: 8 }, () => new THREE.Vector3(999, 0, 999));

  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uChars: { value: charUniforms },
      uRootCol: { value: new THREE.Color('#233418') },
      uTipCol: { value: new THREE.Color('#7B9B3A') },
    },
    vertexShader: `
      uniform float uTime;
      uniform vec3 uChars[8];
      varying float vH;
      varying float vAO;
      void main() {
        vH = uv.y;
        vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
        // Gentle wind sway
        float sway = sin(uTime * 1.8 + worldPos.x * 0.7 + worldPos.z * 0.5) * vH * vH * 0.08;
        worldPos.x += sway;
        // Bend away from character feet + darken root AO
        vAO = mix(0.42, 1.0, vH);
        for (int i = 0; i < 8; i++) {
          vec2 d = worldPos.xz - uChars[i].xz;
          float dist = length(d);
          if (dist < 0.45 && dist > 0.001) {
            float push = (1.0 - dist / 0.45) * vH * 0.24;
            worldPos.xz += normalize(d) * push;
            vAO *= mix(0.62, 1.0, dist / 0.45);
          }
        }
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uRootCol;
      uniform vec3 uTipCol;
      varying float vH;
      varying float vAO;
      void main() {
        vec3 col = mix(uRootCol, uTipCol, pow(vH, 0.8)) * vAO;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.InstancedMesh(bladeGeo, mat, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    dummy.position.set(
      (Math.random() - 0.5) * opts.areaWidth,
      0,
      (Math.random() - 0.5) * opts.areaDepth
    );
    dummy.rotation.y = Math.random() * Math.PI;
    const sc = 0.72 + Math.random() * 0.55;
    dummy.scale.set(1, sc, 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;

  return {
    mesh,
    update(time, charPositions) {
      mat.uniforms.uTime.value = time;
      for (let i = 0; i < 8; i++) {
        if (i < charPositions.length) {
          charUniforms[i].copy(charPositions[i]);
        } else {
          charUniforms[i].set(999, 0, 999);
        }
      }
    },
  };
}
