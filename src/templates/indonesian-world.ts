/**
 * threejs-drama-short — Stylized PBR Indonesian World Kit
 * Lighting presets, sky gradient dome, instanced grass w/ character bend shader,
 * orange ribbed water tank (toren air), corrugated roller door, diegetic signboard generator.
 */
import * as THREE from 'three';

export type LightPresetName =
  | 'DAY_CLEAR'
  | 'GOLDEN_AERIAL'
  | 'INDOOR_CANTEEN'
  | 'NIGHT_DRAMATIC';

export interface LightPreset {
  sunAzDeg: number;
  sunElDeg: number;
  keyColor: string;
  keyIntensity: number;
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
  DAY_CLEAR: {
    sunAzDeg: 55,
    sunElDeg: 52,
    keyColor: '#FFF2DA',
    keyIntensity: 2.4,
    hemiSky: '#8CC1FF',
    hemiGround: '#6F624D',
    hemiIntensity: 0.95,
    skyTop: '#3E82D6',
    skyHorizon: '#C8E1F8',
    fogColor: '#BDD7F5',
    fogNear: 35,
    fogFar: 240,
  },
  GOLDEN_AERIAL: {
    sunAzDeg: 138,
    sunElDeg: 28,
    keyColor: '#FFCA88',
    keyIntensity: 3.1,
    hemiSky: '#8CB0E8',
    hemiGround: '#6B5542',
    hemiIntensity: 1.05,
    skyTop: '#4E7AC0',
    skyHorizon: '#F7C992',
    fogColor: '#EBC296',
    fogNear: 50,
    fogFar: 240,
  },
  INDOOR_CANTEEN: {
    sunAzDeg: 25,
    sunElDeg: 65,
    keyColor: '#FFF4E3',
    keyIntensity: 2.35,
    hemiSky: '#E6EAF2',
    hemiGround: '#8A6B50',
    hemiIntensity: 1.15,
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
    keyIntensity: 1.1,
    hemiSky: '#2B3F6B',
    hemiGround: '#1D1C24',
    hemiIntensity: 0.45,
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
): { sun: THREE.DirectionalLight; sky: THREE.Mesh } {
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
        vec3 col = mix(uHorizon, uTop, pow(h, 0.55));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);

  return { sun, sky };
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
