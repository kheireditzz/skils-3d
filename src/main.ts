/**
 * SKILS 3D — Vertical 9:16 Three.js Drama Short Studio
 * Implements full threejs-drama-short + cinetic-studio production rules:
 *  - Start in action, 14s looping multi-shot timeline with creeping push-ins
 *  - Animated diegetic evidence card (y: 11-62%) clear of subtitles (y: 70-75%)
 *  - 3 stylized PBR Indonesian worlds + 4 lighting presets + 16 expressions
 */
import './style.css';
import * as THREE from 'three';
import { applyLightingPreset, type LightPresetName } from './templates/indonesian-world';
import { createPostPipeline } from './templates/post-pipeline';
import type { Expression } from './templates/character-rig';
import {
  buildGarasiScene,
  buildKantinScene,
  buildTorenScene,
  type DramaSceneBundle,
  type SceneId,
} from './scenes/drama-scenes';
import { sfx } from './sfx';

const ALL_EXPRESSIONS: Expression[] = [
  'smug_grin',
  'calm_smirk',
  'angry',
  'shock',
  'caught_sweat',
  'pale_panic',
  'suspicious',
  'neutral',
  'sad_plead',
  'talking_mid',
  'laugh_mock',
  'stern_glare',
  'blink',
  'tired_sigh',
  'eyebrow_raise',
  'cold_win',
];

const canvas = document.getElementById('gl-canvas') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });

// Detect software WebGL (SwiftShader / llvmpipe) to stay rock-solid & prevent CONTEXT_LOST_WEBGL
const glCtx = renderer.getContext();
const debugExt = glCtx.getExtension('WEBGL_debug_renderer_info');
const gpuName = debugExt ? String(glCtx.getParameter(debugExt.UNMASKED_RENDERER_WEBGL)) : '';
const isSoftwareGL = /swiftshader|llvmpipe|software/i.test(gpuName);

renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.05;

const camera = new THREE.PerspectiveCamera(40, 9 / 16, 0.1, 400);
const scene = new THREE.Scene();

let activeSceneId: SceneId = 'garasi';
let activeLight: LightPresetName = 'GOLDEN_AERIAL';
let lightRefs: { sun: THREE.DirectionalLight; sky: THREE.Mesh } | null = null;
let bundle: DramaSceneBundle = buildGarasiScene();
scene.add(bundle.group);

const forcePost = new URLSearchParams(window.location.search).get('post') === '1';
const usePost = forcePost || !isSoftwareGL;
const post = usePost ? createPostPipeline(renderer, scene, camera, 540, 960) : null;

function renderFrame() {
  if (post && usePost) {
    post.render();
  } else {
    renderer.render(scene, camera);
  }
}

function setFocus(dist: number, aperture: number) {
  if (post) post.setFocus(dist, aperture);
}

canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  console.warn('WebGL context lost — graceful fallback');
});

function rebuildLight(name: LightPresetName, shadowExtent = 18) {
  if (lightRefs) {
    scene.remove(lightRefs.sun);
    scene.remove(lightRefs.sky);
  }
  scene.children
    .filter((o) => o instanceof THREE.HemisphereLight)
    .forEach((o) => scene.remove(o));
  activeLight = name;
  lightRefs = applyLightingPreset(scene, name, shadowExtent);
  document.querySelectorAll('#light-seg button').forEach((b) => {
    b.classList.toggle('active', (b as HTMLElement).dataset.light === name);
  });
}

function setScene(id: SceneId, syncLight = true) {
  scene.remove(bundle.group);
  activeSceneId = id;
  bundle = id === 'kantin' ? buildKantinScene() : id === 'toren' ? buildTorenScene() : buildGarasiScene();
  scene.add(bundle.group);
  if (syncLight) {
    rebuildLight(bundle.defaultLight, id === 'garasi' ? 22 : 14);
  }
  camera.fov = bundle.defaultCam.fov;
  camera.updateProjectionMatrix();
  camera.position.set(...bundle.defaultCam.pos);
  camera.lookAt(...bundle.defaultCam.look);

  document.querySelectorAll('#scene-seg button').forEach((b) => {
    b.classList.toggle('active', (b as HTMLElement).dataset.scene === id);
  });
}

// Initialize lighting & camera
rebuildLight('GOLDEN_AERIAL', 22);
camera.position.set(...bundle.defaultCam.pos);
camera.lookAt(...bundle.defaultCam.look);

// Populate Expression Picker
const exprSelect = document.getElementById('expr-select') as HTMLSelectElement;
ALL_EXPRESSIONS.forEach((e) => {
  const opt = document.createElement('option');
  opt.value = e;
  opt.textContent = e;
  exprSelect.appendChild(opt);
});
exprSelect.value = 'angry';

// UI elements
const evCard = document.getElementById('evidence-card')!;
const subEl = document.getElementById('subtitle-text')!;
const btnPlay = document.getElementById('btn-play')!;
const playLabel = document.getElementById('play-label')!;
const btnEv = document.getElementById('btn-ev')!;
const btnSfx = document.getElementById('btn-sfx')!;
const btnSnap = document.getElementById('btn-snap')!;
const hudToggle = document.getElementById('hud-toggle')!;
const hud = document.getElementById('hud')!;
const timelineFill = document.getElementById('timeline-fill')!;

btnSfx.classList.add('active');

let isPlaying = true;
let manualEv = false;
let manualMode = false; // pauses auto-scene switch when user inspects a scene directly
let elapsed = 0;
const LOOP_DUR = 14.0;
let lastSub = '';
let lastBeatIdx = -1;

// Multi-shot demo timeline showcasing all 3 worlds + proof card
interface Beat {
  t0: number;
  t1: number;
  scene: SceneId;
  light: LightPresetName;
  camA: [number, number, number];
  camB: [number, number, number];
  look: [number, number, number];
  fov: number;
  dofAperture: number;
  ev?: boolean;
  expr: Expression;
  words: Array<[number, string, boolean?]>; // [relative sec, text, accent?]
}

const BEATS: Beat[] = [
  {
    t0: 0,
    t1: 3.6,
    scene: 'garasi',
    light: 'GOLDEN_AERIAL',
    camA: [5.4, 13.8, 13.8],
    camB: [4.6, 12.2, 12.1],
    look: [1.3, 1.0, -0.3],
    fov: 45,
    dofAperture: 0,
    expr: 'angry',
    words: [
      [0.1, 'Tepat saat'],
      [1.0, 'ekskavator'],
      [1.9, 'hampir hantam'],
      [2.8, 'GARASI!', true],
    ],
  },
  {
    t0: 3.6,
    t1: 7.0,
    scene: 'garasi',
    light: 'DAY_CLEAR',
    camA: [2.2, 1.85, 7.8],
    camB: [1.95, 1.75, 7.1],
    look: [1.5, 1.45, 1.4],
    fov: 43,
    dofAperture: 0.00018,
    ev: true,
    expr: 'pale_panic',
    words: [
      [0.1, 'Peta satelit'],
      [1.1, '3 BULAN', true],
      [2.0, 'masih kebun'],
      [2.7, 'kosong!'],
    ],
  },
  {
    t0: 7.0,
    t1: 10.6,
    scene: 'toren',
    light: 'DAY_CLEAR',
    camA: [0.3, 1.85, 7.4],
    camB: [0.15, 1.76, 6.8],
    look: [0.15, 1.95, -2.5],
    fov: 46,
    dofAperture: 0.00014,
    expr: 'pale_panic',
    words: [
      [0.1, 'Ternyata'],
      [1.0, 'dapur belakang'],
      [2.0, 'melenceng'],
      [2.7, '3 METER!', true],
    ],
  },
  {
    t0: 10.6,
    t1: 14.0,
    scene: 'kantin',
    light: 'INDOOR_CANTEEN',
    camA: [-0.25, 1.78, 4.75],
    camB: [-0.12, 1.72, 4.25],
    look: [0.05, 1.56, -0.8],
    fov: 45,
    dofAperture: 0.00018,
    expr: 'caught_sweat',
    words: [
      [0.1, 'Isinya cuma'],
      [1.1, 'DEDI', true],
      [2.0, 'dan keluarga'],
      [2.7, 'sendiri.'],
    ],
  },
];

function setSubtitle(text: string, accent = false) {
  if (text === lastSub) return;
  lastSub = text;
  subEl.textContent = text;
  subEl.classList.toggle('accent', accent);
  subEl.classList.remove('pop');
  void subEl.offsetWidth;
  subEl.classList.add('pop');
}

function resize() {
  const stage = document.getElementById('stage')!;
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  if (w === 0 || h === 0) return;
  renderer.setSize(w, h, false);
  if (post) post.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// Controls
hudToggle.addEventListener('click', () => {
  hud.classList.toggle('open');
  sfx.tap();
});

btnPlay.addEventListener('click', () => {
  isPlaying = !isPlaying;
  manualMode = false;
  playLabel.textContent = isPlaying ? 'Pause' : 'Play';
  sfx.tap();
});

document.querySelectorAll('#scene-seg button').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = (btn as HTMLElement).dataset.scene as SceneId;
    manualMode = true;
    isPlaying = false;
    playLabel.textContent = 'Play';
    evCard.classList.toggle('hidden', !manualEv);
    setScene(id, true);
    setFocus(camera.position.distanceTo(new THREE.Vector3(...bundle.defaultCam.look)), id === 'garasi' ? 0 : 0.00016);
    setSubtitle('');
    sfx.pop();
  });
});

document.querySelectorAll('#light-seg button').forEach((btn) => {
  btn.addEventListener('click', () => {
    const l = (btn as HTMLElement).dataset.light as LightPresetName;
    rebuildLight(l, activeSceneId === 'garasi' ? 22 : 14);
    sfx.tap();
  });
});

exprSelect.addEventListener('change', () => {
  bundle.setHeroExpr(exprSelect.value as Expression);
  sfx.pop();
});

btnEv.addEventListener('click', () => {
  manualEv = !manualEv;
  btnEv.classList.toggle('active', manualEv);
  evCard.classList.toggle('hidden', !manualEv);
  if (manualEv) sfx.chime();
  else sfx.tap();
});

btnSfx.addEventListener('click', () => {
  sfx.enabled = !sfx.enabled;
  btnSfx.classList.toggle('active', sfx.enabled);
  if (sfx.enabled) sfx.chime();
});

btnSnap.addEventListener('click', () => {
  renderFrame();
  const a = document.createElement('a');
  a.download = `skils3d-${activeSceneId}.png`;
  a.href = canvas.toDataURL('image/png');
  a.click();
  sfx.pop();
});

// Deterministic timeline evaluation (shared by live loop & headless frame renderer)
function applyTimelineAt(t: number) {
  const clamped = ((t % LOOP_DUR) + LOOP_DUR) % LOOP_DUR;
  timelineFill.style.width = `${(clamped / LOOP_DUR) * 100}%`;

  const beatIdx = BEATS.findIndex((b) => clamped >= b.t0 && clamped < b.t1);
  if (beatIdx >= 0) {
    const b = BEATS[beatIdx];
    if (beatIdx !== lastBeatIdx) {
      lastBeatIdx = beatIdx;
      if (activeSceneId !== b.scene) setScene(b.scene, false);
      if (activeLight !== b.light) rebuildLight(b.light, b.scene === 'garasi' ? 22 : 14);
      bundle.setHeroExpr(b.expr);
      exprSelect.value = b.expr;
      if (isPlaying && !manualMode) {
        if (b.ev) sfx.chime();
        else if (beatIdx === 2) sfx.sting();
      }
    }
    const p = (clamped - b.t0) / (b.t1 - b.t0);
    // Smooth creeping push-in on every shot
    const k = 1 - Math.pow(1 - p, 2);
    camera.position.set(
      THREE.MathUtils.lerp(b.camA[0], b.camB[0], k),
      THREE.MathUtils.lerp(b.camA[1], b.camB[1], k),
      THREE.MathUtils.lerp(b.camA[2], b.camB[2], k)
    );
    lookVec.set(...b.look);
    camera.lookAt(lookVec);
    if (Math.abs(camera.fov - b.fov) > 0.05) {
      camera.fov = b.fov;
      camera.updateProjectionMatrix();
    }
    setFocus(camera.position.distanceTo(lookVec), b.dofAperture);
    evCard.classList.toggle('hidden', !b.ev);

    const rel = clamped - b.t0;
    let word = '';
    let acc = false;
    for (const [wt, txt, isAcc] of b.words) {
      if (rel >= wt) {
        word = txt;
        acc = Boolean(isAcc);
      }
    }
    setSubtitle(word, acc);
  }
}

// Expose deterministic render/inspection handle for automated Chromium / Cloud CI QA
declare global {
  interface Window {
    __SKILS3D__?: {
      jumpScene: (id: SceneId, light?: LightPresetName, expr?: Expression, ev?: boolean, sub?: string, hideHud?: boolean) => void;
      renderAt: (t: number, hideHud?: boolean) => void;
      duration: number;
    };
  }
}
let externalCaptureMode = false;
window.__SKILS3D__ = {
  duration: LOOP_DUR,
  jumpScene(id, light, expr, ev = false, sub = '', hideHud = true) {
    manualMode = true;
    isPlaying = false;
    externalCaptureMode = true;
    playLabel.textContent = 'Play';
    setScene(id, !light);
    if (light) rebuildLight(light, id === 'garasi' ? 22 : 14);
    if (expr) {
      bundle.setHeroExpr(expr);
      exprSelect.value = expr;
    }
    evCard.classList.toggle('hidden', !ev);
    setSubtitle(sub, sub.includes('!') || sub.includes('METER'));
    if (hideHud) hud.classList.remove('open');
    setFocus(camera.position.distanceTo(new THREE.Vector3(...bundle.defaultCam.look)), id === 'garasi' ? 0 : 0.00014);
    bundle.update(1.2, camera.position);
    renderFrame();
  },
  renderAt(t, hideHud = true) {
    manualMode = true;
    isPlaying = false;
    externalCaptureMode = true;
    if (hideHud) hud.classList.remove('open');
    hudToggle.style.display = hideHud ? 'none' : '';
    applyTimelineAt(t);
    bundle.update(t, camera.position);
    renderFrame();
  },
};

const clock = new THREE.Clock();
const lookVec = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  if (externalCaptureMode) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  const now = clock.elapsedTime;

  if (isPlaying && !manualMode) {
    elapsed = (elapsed + dt) % LOOP_DUR;
    applyTimelineAt(elapsed);
  }

  bundle.update(now, camera.position);
  renderFrame();
}
animate();
