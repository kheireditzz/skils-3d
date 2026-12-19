/**
 * SKILS 3D — "Kenapa Timbangan Durian Ini Selalu Lebih Berat 4 Ons" (v2 · 2 Menit)
 * - Synced 1:1 to Google AI Studio Charon ("The Master Storyteller") voice_2min.wav (119.89s)
 * - KAMERA NO DIAM: 100% continuous Catmull-Rom curved flight on EVERY frame!
 * - Zero-Robot Human Acting: real walk-ins from distance, stride, arm swing, prop holding, blinks, lip-sync
 * - Bright Pagi -> Siang -> Golden Hour + PMREM sky environment reflections (RTX-like WebGL)
 */
import './style.css';
import * as THREE from 'three';
import { applyLightingPreset, buildSkyEnvMap, type LightPresetName } from './templates/indonesian-world';
import { createPostPipeline } from './templates/post-pipeline';
import type { DurianRole, PlumpPoseOpts } from './templates/plump-rig';
import { buildLapakDurianScene, type DurianV2State } from './scenes/durian-scene';

const LOOP_DUR = 119.89;

const canvas = document.getElementById('gl-canvas') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });

const glCtx = renderer.getContext();
const debugExt = glCtx.getExtension('WEBGL_debug_renderer_info');
const gpuName = debugExt ? String(glCtx.getParameter(debugExt.UNMASKED_RENDERER_WEBGL)) : '';
const isSoftwareGL = /swiftshader|llvmpipe|software/i.test(gpuName);

renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.08;

const camera = new THREE.PerspectiveCamera(44, 9 / 16, 0.08, 380);
const scene = new THREE.Scene();

const durian = buildLapakDurianScene();
scene.add(durian.group);

// Cache PMREM sky envMaps per lighting mood for zero-stutter RTX-like reflections!
const envCache: Partial<Record<LightPresetName, THREE.Texture>> = {};
let activeLight: LightPresetName | null = null;
let lightRefs: { sun: THREE.DirectionalLight; fill: THREE.DirectionalLight; sky: THREE.Mesh } | null = null;

function rebuildLight(name: LightPresetName) {
  if (activeLight === name) return;
  if (lightRefs) {
    scene.remove(lightRefs.sun);
    scene.remove(lightRefs.fill);
    scene.remove(lightRefs.sky);
  }
  scene.children
    .filter((o) => o instanceof THREE.HemisphereLight)
    .forEach((o) => scene.remove(o));
  activeLight = name;
  lightRefs = applyLightingPreset(scene, name, 20);
  if (!envCache[name]) {
    envCache[name] = buildSkyEnvMap(renderer, name);
  }
  scene.environment = envCache[name]!;
}
rebuildLight('PAGI_CERAH');

const forcePost = new URLSearchParams(window.location.search).get('post') === '1';
const usePost = forcePost || !isSoftwareGL;
const post = usePost ? createPostPipeline(renderer, scene, camera, 540, 960) : null;

function renderFrame() {
  if (post && usePost) post.render();
  else renderer.render(scene, camera);
}

function setFocus(dist: number, aperture: number) {
  if (post) post.setFocus(dist, aperture);
}

canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());

const evPill = document.getElementById('evidence-pill')!;
const subEl = document.getElementById('subtitle-text')!;
const btnPlay = document.getElementById('btn-play')!;
const playLabel = document.getElementById('play-label')!;
const hudToggle = document.getElementById('hud-toggle')!;
const hud = document.getElementById('hud')!;
const timelineFill = document.getElementById('timeline-fill')!;

// Exact Beat timing from projects/timbangan-durian/audio/voice_2min_timing.json
export interface BeatDef {
  id: number;
  t0: number;
  t1: number;
  light: LightPresetName;
  fov: number;
  dof: number;
  camPts: Array<[number, number, number]>;
  lookPts: Array<[number, number, number]>;
  rollA: number;
  rollB: number;
}

const BEATS: BeatDef[] = [
  // Beat 1 (0.00 -> 9.80s): CURVED HIGH-TO-LOW AERIAL DIVE from above ruko into stall & durian!
  {
    id: 1, t0: 0.0, t1: 9.80, light: 'PAGI_CERAH', fov: 46, dof: 0.00010,
    camPts: [
      [-2.9, 6.4, 8.8],
      [-1.4, 3.8, 6.4],
      [0.45, 2.05, 4.1],
      [0.12, 1.48, 2.75],
    ],
    lookPts: [
      [0.0, 2.1, -1.2],
      [0.0, 1.65, -0.4],
      [0.0, 1.30, 0.25],
      [0.06, 1.15, 0.30],
    ],
    rollA: -3.2, rollB: 1.0,
  },
  // Beat 2 (9.80 -> 19.83s): Bu Ningsih WALKS IN from far left carrying bag — smooth curved track!
  {
    id: 2, t0: 9.80, t1: 19.83, light: 'PAGI_CERAH', fov: 47, dof: 0.00012,
    camPts: [
      [-2.6, 1.72, 4.9],
      [-1.3, 1.68, 4.5],
      [-0.2, 1.66, 4.3],
      [0.35, 1.62, 4.0],
    ],
    lookPts: [
      [-2.2, 1.34, -0.3],
      [-1.0, 1.36, -0.25],
      [-0.1, 1.35, -0.2],
      [0.0, 1.30, 0.1],
    ],
    rollA: 1.4, rollB: -0.9,
  },
  // Beat 3 (19.83 -> 28.99s): Bang Hendra smiles & defends holding durian — curved orbit right->left
  {
    id: 3, t0: 19.83, t1: 28.99, light: 'PAGI_CERAH', fov: 44, dof: 0.00014,
    camPts: [
      [1.35, 1.68, 3.85],
      [0.75, 1.64, 3.45],
      [0.10, 1.66, 3.30],
      [-0.45, 1.68, 3.55],
    ],
    lookPts: [
      [0.45, 1.36, -0.4],
      [0.35, 1.36, -0.4],
      [0.15, 1.36, -0.35],
      [0.05, 1.36, -0.35],
    ],
    rollA: -1.2, rollB: 1.1,
  },
  // Beat 4 (28.99 -> 37.84s): Pak Slamet laughs & points — elevated curved 3-shot (ZERO occluded faces!)
  {
    id: 4, t0: 28.99, t1: 37.84, light: 'SIANG_TERIK', fov: 47, dof: 0.00012,
    camPts: [
      [-1.05, 1.82, 5.1],
      [-0.35, 1.78, 4.75],
      [0.42, 1.76, 4.60],
      [0.95, 1.80, 4.85],
    ],
    lookPts: [
      [-0.15, 1.32, -0.4],
      [0.0, 1.34, -0.4],
      [0.05, 1.34, -0.4],
      [0.0, 1.32, -0.35],
    ],
    rollA: 1.2, rollB: -1.0,
  },
  // Beat 5 (37.84 -> 47.43s): Hendra boldly challenges crowd — dynamic wide curved sweep
  {
    id: 5, t0: 37.84, t1: 47.43, light: 'SIANG_TERIK', fov: 48, dof: 0.00010,
    camPts: [
      [1.45, 1.92, 5.55],
      [0.45, 1.72, 4.55],
      [-0.55, 1.68, 4.35],
      [-1.15, 1.84, 4.95],
    ],
    lookPts: [
      [0.1, 1.38, -0.35],
      [0.2, 1.36, -0.38],
      [0.0, 1.35, -0.40],
      [0.05, 1.36, -0.40],
    ],
    rollA: -1.5, rollB: 1.2,
  },
  // Beat 6 (47.43 -> 59.85s): Bu Ningsih calmly reaches into bag & raises shiny iron key!
  {
    id: 6, t0: 47.43, t1: 59.85, light: 'SIANG_TERIK', fov: 40, dof: 0.00020,
    camPts: [
      [-0.85, 1.68, 3.35],
      [-0.45, 1.64, 2.85],
      [-0.20, 1.62, 2.48],
      [0.12, 1.60, 2.28],
    ],
    lookPts: [
      [-0.36, 1.44, -0.4],
      [-0.32, 1.46, -0.4],
      [-0.28, 1.48, -0.38],
      [-0.24, 1.48, -0.36],
    ],
    rollA: 0.8, rollB: -1.4,
  },
  // Beat 7 (59.85 -> 67.11s): Suspense question + cloth curtain peels away from scale underside!
  {
    id: 7, t0: 59.85, t1: 67.11, light: 'SIANG_TERIK', fov: 43, dof: 0.00018,
    camPts: [
      [0.92, 1.66, 3.65],
      [0.45, 1.48, 2.95],
      [0.20, 1.26, 2.25],
      [0.35, 1.06, 1.65],
    ],
    lookPts: [
      [0.05, 1.34, -0.2],
      [0.0, 1.24, 0.05],
      [0.0, 1.12, 0.25],
      [0.0, 1.02, 0.36],
    ],
    rollA: -1.0, rollB: 1.4,
  },
  // Beat 8 (67.11 -> 76.81s): UNOBSTRUCTED MACRO CURVE under pan -> iron key SNAPS onto magnet!
  {
    id: 8, t0: 67.11, t1: 76.81, light: 'SIANG_TERIK', fov: 36, dof: 0.0,
    camPts: [
      [0.62, 0.90, 1.18],
      [0.38, 0.96, 1.02],
      [0.06, 0.99, 0.92],
      [-0.26, 0.95, 1.04],
    ],
    lookPts: [
      [0.0, 1.04, 0.36],
      [0.0, 1.05, 0.36],
      [0.0, 1.06, 0.36],
      [0.0, 1.04, 0.36],
    ],
    rollA: -1.2, rollB: 1.2,
  },
  // Beat 9 (76.81 -> 89.18s): Total freeze — Slamet hops shocked, Hendra PALE + 3D sweatdrop & "!"
  {
    id: 9, t0: 76.81, t1: 89.18, light: 'SIANG_TERIK', fov: 46, dof: 0.00014,
    camPts: [
      [-1.12, 1.80, 4.95],
      [-0.25, 1.72, 4.25],
      [0.38, 1.68, 3.95],
      [0.75, 1.76, 4.35],
    ],
    lookPts: [
      [0.0, 1.38, -0.45],
      [0.0, 1.42, -0.45],
      [0.02, 1.42, -0.45],
      [0.0, 1.38, -0.45],
    ],
    rollA: 2.2, rollB: -1.2,
  },
  // Beat 10 (89.18 -> 99.17s): Mas Arif (Metrologi) WALKS FAST IN from far right!
  {
    id: 10, t0: 89.18, t1: 99.17, light: 'GOLDEN_AERIAL', fov: 47, dof: 0.00012,
    camPts: [
      [2.65, 1.76, 5.15],
      [1.45, 1.72, 4.65],
      [0.45, 1.68, 4.35],
      [-0.15, 1.72, 4.45],
    ],
    lookPts: [
      [2.1, 1.36, -0.35],
      [1.1, 1.36, -0.38],
      [0.35, 1.36, -0.42],
      [0.10, 1.34, -0.40],
    ],
    rollA: -1.4, rollB: 0.9,
  },
  // Beat 11 (99.17 -> 110.56s): Magnet removed, needle drops 2.4 -> 2.0 KG, DITERA ULANG seal slapped!
  {
    id: 11, t0: 99.17, t1: 110.56, light: 'GOLDEN_AERIAL', fov: 43, dof: 0.00014,
    camPts: [
      [-0.58, 1.56, 3.15],
      [-0.12, 1.44, 2.52],
      [0.32, 1.48, 2.75],
      [0.65, 1.68, 3.85],
    ],
    lookPts: [
      [0.05, 1.15, 0.2],
      [0.02, 1.05, 0.34],
      [0.10, 1.16, 0.2],
      [0.15, 1.32, -0.2],
    ],
    rollA: 1.0, rollB: -0.9,
  },
  // Beat 12 (110.56 -> 119.89s): Wide rising golden pull-back revealing full "TIMBANGAN JUJUR SEJAK 1998"!
  {
    id: 12, t0: 110.56, t1: 119.89, light: 'GOLDEN_AERIAL', fov: 50, dof: 0.00008,
    camPts: [
      [-0.45, 1.72, 5.15],
      [0.0, 1.92, 6.25],
      [0.55, 2.15, 7.15],
      [0.95, 2.45, 8.10],
    ],
    lookPts: [
      [0.0, 1.52, -0.25],
      [0.0, 1.68, -0.25],
      [0.0, 1.78, -0.25],
      [0.0, 1.85, -0.25],
    ],
    rollA: -0.6, rollB: 1.5,
  },
];

// Build smooth Catmull-Rom curves once (zero GC churn!)
const beatCurves = BEATS.map((b) => ({
  pos: new THREE.CatmullRomCurve3(b.camPts.map((p) => new THREE.Vector3(...p))),
  look: new THREE.CatmullRomCurve3(b.lookPts.map((p) => new THREE.Vector3(...p))),
}));

// Punchy 1–3 word dynamic Indonesian subtitles locked cleanly to all 12 beats
const SUBS: Array<[number, string, boolean?]> = [
  // B1
  [0.0, 'Pagi itu,', false],
  [2.1, 'lapak durian', false],
  [3.6, 'mendadak geger!', true],
  [5.4, 'Durian sekecil ini', false],
  [7.4, 'langsung loncat', false],
  [8.4, '2,4 KILO?!', true],
  // B2
  [9.96, 'Bu Ningsih', false],
  [11.4, 'jalan dari gang', false],
  [13.4, 'berhenti curiga.', false],
  [15.8, 'Timbangan digital', false],
  [17.6, 'mana mungkin', false],
  [18.6, '2,5 KILO?!', true],
  // B3
  [19.98, 'Bang Hendra', false],
  [22.0, 'senyum santai:', false],
  [24.2, '“Montong padat,', false],
  [26.2, 'berat itu wajar!”', false],
  // B4
  [29.15, 'Pak Slamet ngakak:', false],
  [32.2, '“Perasaan Ibu', false],
  [33.8, 'aja kali!”', false],
  [35.4, 'Sejak tahun 98', false],
  [36.8, 'aman terus!', false],
  // B5
  [38.00, 'Warga berkerumun.', false],
  [40.6, 'Hendra menantang:', false],
  [43.2, '“Kalau curang,', false],
  [45.0, 'DURIAN GRATIS!”', true],
  // B6
  [47.58, 'Siang makin panas,', false],
  [50.4, 'Bu Ningsih tenang…', false],
  [53.4, 'merogoh tasnya,', false],
  [56.2, 'angkat tinggi', false],
  [57.5, 'KUNCI BESI!', true],
  // B7
  [60.01, 'Semua bingung.', false],
  [62.4, '“Kalau jujur…', false],
  [64.4, 'kenapa kolongnya', false],
  [65.5, 'ditutup kain?!”', true],
  // B8
  [67.27, 'Diselipkan ke', false],
  [69.4, 'bawah piringan…', false],
  [71.6, 'KLANK! NEMPEL!', true],
  [74.2, 'MAGNET +4 ONS!', true],
  // B9
  [76.96, 'Lapak hening!', true],
  [79.6, 'Pak Slamet kaget!', false],
  [82.6, 'Hendra PUCAT', true],
  [84.4, 'keringat dingin!', false],
  [86.8, 'Curang 4 ons!', true],
  // B10
  [89.33, 'Datang Mas Arif,', false],
  [92.0, 'petugas METROLOGI!', true],
  [95.0, 'laporan warga', false],
  [97.2, 'periksa piringan.', false],
  // B11
  [99.32, 'Magnet dicopot!', true],
  [101.8, 'Jarum melorot', false],
  [103.5, '2,0 KILO MURNI!', true],
  [106.2, 'Segel merah:', false],
  [107.8, 'DITERA ULANG!', true],
  // B12
  [110.71, 'Bu Ningsih puas!', false],
  [113.0, 'Warga bersorak!', false],
  [115.0, 'Hendra malu…', false],
  [116.8, 'TIMBANGAN JUJUR', true],
  [118.1, 'SEJAK 1998!', true],
];

let lastSub = '__init__';
function setSubtitle(text: string, accent = false) {
  if (text === lastSub) return;
  lastSub = text;
  subEl.textContent = text;
  subEl.classList.toggle('accent', accent);
  subEl.classList.remove('pop');
  void subEl.offsetWidth;
  if (text) subEl.classList.add('pop');
}

const smooth = (x: number) => {
  const c = THREE.MathUtils.clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
};

function springNeedle(t: number, tStart: number, targetKg: number, fromKg = 0.0): number {
  const dt = t - tStart;
  if (dt <= 0) return fromKg;
  const overshoot = Math.exp(-4.6 * dt) * Math.sin(18.0 * dt);
  return targetKg + (fromKg - targetKg) * Math.exp(-7.0 * dt) + overshoot * 0.42;
}

const posOut = new THREE.Vector3();
const lookOut = new THREE.Vector3();

function applyTimelineAt(tRaw: number) {
  const t = THREE.MathUtils.clamp(tRaw, 0, LOOP_DUR);
  timelineFill.style.width = `${(t / LOOP_DUR) * 100}%`;

  const idx = BEATS.findIndex((b) => t >= b.t0 && t < b.t1);
  const bIdx = idx >= 0 ? idx : BEATS.length - 1;
  const b = BEATS[bIdx];
  const curve = beatCurves[bIdx];
  const pRaw = THREE.MathUtils.clamp((t - b.t0) / Math.max(0.01, b.t1 - b.t0), 0, 1);
  const p = smooth(pRaw);

  rebuildLight(b.light);

  // KAMERA NO DIAM: Curved Catmull-Rom path + continuous living drift so |v| > 0 EVERY frame!
  curve.pos.getPoint(p, posOut);
  curve.look.getPoint(p, lookOut);
  posOut.x += Math.sin(t * 1.15) * 0.045;
  posOut.y += Math.cos(t * 0.85) * 0.025;
  camera.position.copy(posOut);
  camera.lookAt(lookOut);
  const rollDeg = THREE.MathUtils.lerp(b.rollA, b.rollB, p) + Math.sin(t * 0.7) * 0.25;
  camera.rotateZ(THREE.MathUtils.degToRad(rollDeg));

  if (Math.abs(camera.fov - b.fov) > 0.05) {
    camera.fov = b.fov;
    camera.updateProjectionMatrix();
  }
  setFocus(camera.position.distanceTo(lookOut), b.dof);

  // Keep subtitle low during Shot 8 macro dial so needle is 100% clear!
  document.body.classList.toggle('sub-low', b.id === 8);
  evPill.classList.toggle('hidden', !(b.id === 8 && t >= 71.5 && t <= 76.7));

  const talkWave = (t0: number, t1: number) =>
    t >= t0 && t <= t1 ? 0.45 + 0.45 * Math.abs(Math.sin(t * 16.5)) : 0;

  // Default actors state (positions smoothly behind table so ZERO faces occluded!)
  let needleKg = 2.4;
  let showClothCover = b.id <= 7;
  let clothPeelP = 0;
  let magnetRemoved = b.id >= 11;
  let showMacroFX = false;
  let keyAttachP = 0;
  let snapBurstP = 0;
  let showKeyGlint = false;
  let showSeal = b.id >= 11 && t >= 106.0;
  let showSweatBang = false;
  let showConfetti = b.id === 12;

  const actorVisible: Record<DurianRole, boolean> = {
    hendra: true,
    ningsih: true,
    slamet: true,
    arif: false,
  };
  const actorPos: Record<DurianRole, [number, number, number]> = {
    hendra: [0.68, 0.08, -0.45],
    ningsih: [-0.36, 0.08, -0.42],
    slamet: [-1.04, 0.08, -0.48],
    arif: [1.08, 0.08, -0.46],
  };
  const poses: Record<DurianRole, PlumpPoseOpts> = {
    hendra: { expr: 'neutral' },
    ningsih: { expr: 'neutral', propBag: true },
    slamet: { expr: 'neutral' },
    arif: { expr: 'neutral', propClipboard: true },
  };

  if (b.id === 1) {
    // Beat 1: Hook dive -> Hendra slyly drops durian onto scale -> needle springs 2.4 KG!
    actorVisible.ningsih = false;
    actorVisible.slamet = false;
    actorPos.hendra = [0.64, 0.08, -0.42];
    needleKg = t < 6.4 ? 0.12 + Math.sin(t * 4) * 0.04 : springNeedle(t, 6.4, 2.4, 0.12);
    poses.hendra = {
      expr: t < 6.3 ? 'grin' : 'sly',
      lh: [-98, -172],
      rh: [98, -238 - Math.sin(t * 2.5) * 14],
      propDurian: true,
      headTurn: -0.35,
    };
  } else if (b.id === 2) {
    // Beat 2: Bu Ningsih WALKS IN from far left with real stride + swinging bag!
    actorVisible.slamet = false;
    const walkP = smooth(Math.min(1, (t - b.t0) / 5.4));
    actorPos.ningsih = [THREE.MathUtils.lerp(-4.2, -0.58, walkP), 0.08, -0.36];
    actorPos.hendra = [0.76, 0.08, -0.45];
    const walking = walkP < 0.98;
    poses.ningsih = {
      expr: walking ? 'curious' : 'stern',
      propBag: true,
      walkPhase: t * 8.5,
      walkAmp: walking ? 1.0 : 0.0,
      headTurn: 0.45,
      lh: walking ? undefined : [-102, -168],
      rh: walking ? undefined : [86, -218],
    };
    poses.hendra = { expr: 'grin', lh: [-96, -174], rh: [98, -182], headTurn: -0.45 };
  } else if (b.id === 3) {
    // Beat 3: Hendra hugs durian & talks defending his scale
    actorVisible.slamet = false;
    actorPos.ningsih = [-0.62, 0.08, -0.42];
    actorPos.hendra = [0.68, 0.08, -0.44];
    poses.hendra = {
      expr: 'smirk',
      propDurian: true,
      talk: talkWave(24.0, 28.8),
      rh: [96, -235 + Math.sin(t * 4) * 10],
      lh: [-94, -196],
      headTurn: -0.35,
    };
    poses.ningsih = { expr: 'stern', propBag: true, headTurn: 0.5, rh: [74, -200], lh: [-102, -168] };
  } else if (b.id === 4) {
    // Beat 4: Slamet walks in from far left laughing & pointing!
    const walkP = smooth(Math.min(1, (t - b.t0) / 2.2));
    actorPos.slamet = [THREE.MathUtils.lerp(-3.2, -1.02, walkP), 0.08, -0.48];
    actorPos.ningsih = [-0.28, 0.08, -0.44];
    actorPos.hendra = [0.80, 0.08, -0.46];
    const walking = walkP < 0.96;
    poses.slamet = {
      expr: walking ? 'grin' : 'laugh',
      walkPhase: t * 9.0,
      walkAmp: walking ? 1.0 : 0.0,
      jumpY: walking ? 0 : Math.abs(Math.sin(t * 9)) * 10,
      talk: talkWave(32.0, 37.6),
      rh: walking ? undefined : [114, -235],
    };
    poses.ningsih = { expr: 'stern', propBag: true, headTurn: -0.3 };
    poses.hendra = { expr: 'grin', rh: [98, -220], headTurn: -0.4 };
  } else if (b.id === 5) {
    // Beat 5: Hendra boldly gestures wide challenge!
    actorPos.slamet = [-1.02, 0.08, -0.48];
    actorPos.ningsih = [-0.28, 0.08, -0.44];
    actorPos.hendra = [0.76, 0.08, -0.44];
    poses.hendra = {
      expr: 'grin',
      talk: talkWave(42.5, 47.2),
      lh: [-112, -262 + Math.sin(t * 5) * 14],
      rh: [114, -266 + Math.cos(t * 5) * 14],
    };
    poses.slamet = { expr: 'grin', rh: [108, -232] };
    poses.ningsih = { expr: 'smirk', propBag: true };
  } else if (b.id === 6) {
    // Beat 6: Bu Ningsih calmly steps forward, opens bag, raises shiny iron key high!
    actorVisible.slamet = false;
    actorVisible.hendra = false;
    actorPos.ningsih = [-0.34, 0.08, -0.40];
    const reach = smooth((t - 53.0) / 1.5);
    const raise = smooth((t - 55.6) / 1.5);
    poses.ningsih = {
      expr: t < 55.0 ? 'stern' : 'smirk',
      propBag: true,
      lh: [-100, -172],
      rh: [
        THREE.MathUtils.lerp(96, 112, raise),
        THREE.MathUtils.lerp(-168 - reach * 20, -296, raise),
      ],
      propKey: raise > 0.2,
    };
    showKeyGlint = t >= 56.2;
  } else if (b.id === 7) {
    // Beat 7: Calm killer question -> cloth curtain peels off exposing magnet gap!
    actorVisible.slamet = false;
    actorPos.ningsih = [-0.46, 0.08, -0.42];
    actorPos.hendra = [0.74, 0.08, -0.45];
    clothPeelP = smooth((t - 63.8) / 2.2);
    poses.ningsih = {
      expr: 'smirk',
      propKey: true,
      propBag: true,
      talk: talkWave(62.0, 67.0),
      rh: [108, -280],
    };
    poses.hendra = { expr: t < 63.5 ? 'curious' : 'nervous', headTurn: -0.5 };
  } else if (b.id === 8) {
    // Beat 8: Unobstructed macro shot under pan -> iron key slides & SNAPS onto black magnet @ 71.6s!
    actorVisible.hendra = false;
    actorVisible.ningsih = false;
    actorVisible.slamet = false;
    showMacroFX = true;
    showClothCover = false;
    keyAttachP = smooth((t - 68.5) / 3.05);
    if (t >= 71.55) {
      snapBurstP = THREE.MathUtils.clamp((t - 71.55) / 0.85, 0, 1);
      needleKg = springNeedle(t, 71.55, 2.4, 2.15);
    }
  } else if (b.id === 9) {
    // Beat 9: Freeze total! Slamet jumps shocked, Hendra turns PALE + 3D sweatdrop & "!"
    actorPos.slamet = [-1.02, 0.08, -0.48];
    actorPos.ningsih = [-0.30, 0.08, -0.44];
    actorPos.hendra = [0.72, 0.08, -0.46];
    showSweatBang = true;
    const hop = Math.exp(-Math.max(0, t - 79.4) * 3.5) * Math.abs(Math.sin((t - 79.4) * 10)) * 34;
    poses.slamet = {
      expr: 'shock',
      jumpY: t >= 79.4 ? hop : 0,
      scaleY: 1 + (t >= 79.4 ? hop * 0.002 : 0),
      lh: [-110, -296],
      rh: [110, -296],
    };
    poses.ningsih = { expr: 'smirk', propBag: true, rh: [100, -210] };
    poses.hendra = { expr: 'pucat', lh: [-82, -198], rh: [82, -198], tilt: Math.sin(t * 22) * 0.014 };
  } else if (b.id === 10) {
    // Beat 10: Mas Arif (Metrologi) WALKS FAST IN from far right!
    actorVisible.arif = true;
    actorPos.slamet = [-1.14, 0.08, -0.50];
    actorPos.ningsih = [-0.46, 0.08, -0.44];
    actorPos.hendra = [0.24, 0.08, -0.52];
    const walkP = smooth(Math.min(1, (t - b.t0) / 4.8));
    actorPos.arif = [THREE.MathUtils.lerp(4.4, 0.98, walkP), 0.08, -0.40];
    const walking = walkP < 0.98;
    poses.arif = {
      expr: 'angry',
      propClipboard: true,
      walkPhase: t * 10.5,
      walkAmp: walking ? 1.0 : 0.0,
      headTurn: -0.4,
      rh: walking ? undefined : [102, -238],
    };
    poses.hendra = { expr: 'pucat', lh: [-68, -268], rh: [68, -268] };
    poses.ningsih = { expr: 'smile', propBag: true };
    poses.slamet = { expr: 'shock', lh: [-106, -242] };
  } else if (b.id === 11) {
    // Beat 11: Magnet removed, needle drops 2.4 -> 2.0 KG, Arif slaps official DITERA ULANG sticker!
    actorVisible.arif = true;
    actorPos.slamet = [-1.12, 0.08, -0.50];
    actorPos.ningsih = [-0.48, 0.08, -0.44];
    actorPos.hendra = [0.26, 0.08, -0.54];
    actorPos.arif = [0.96, 0.08, -0.42];
    needleKg = t < 101.6 ? 2.4 : springNeedle(t, 101.6, 2.0, 2.4);
    const slap = smooth((t - 105.0) / 1.0);
    poses.arif = {
      expr: 'smirk',
      propClipboard: true,
      propSeal: t < 106.0,
      rh: [THREE.MathUtils.lerp(106, 82, slap), THREE.MathUtils.lerp(-258, -190, slap)],
    };
    poses.hendra = { expr: 'pucat', lh: [-48, -310], rh: [48, -310] };
    poses.ningsih = { expr: 'beam', propBag: true };
    poses.slamet = { expr: 'grin', rh: [108, -268] };
  } else if (b.id === 12) {
    // Beat 12: Happy golden finale under unobstructed "TIMBANGAN JUJUR SEJAK 1998"!
    actorVisible.arif = true;
    actorPos.hendra = [-1.14, 0.08, -0.52];
    actorPos.ningsih = [-0.38, 0.08, -0.42];
    actorPos.arif = [0.38, 0.08, -0.48];
    actorPos.slamet = [1.14, 0.08, -0.50];
    needleKg = 2.0;
    poses.hendra = { expr: 'pucat', lh: [-42, -316], rh: [42, -316] };
    poses.ningsih = { expr: 'beam', propDurian: true, propBag: true, rh: [106, -238] };
    poses.arif = { expr: 'smile', propClipboard: true, rh: [104, -220] };
    poses.slamet = {
      expr: 'laugh',
      jumpY: Math.abs(Math.sin(t * 7.5)) * 12,
      lh: [-110, -290 + Math.sin(t * 8) * 18],
      rh: [110, -290 - Math.sin(t * 8) * 18],
    };
  }

  // Subtitles
  let curText = '';
  let curAcc = false;
  for (const [st, txt, acc] of SUBS) {
    if (t >= st) {
      curText = txt;
      curAcc = Boolean(acc);
    }
  }
  setSubtitle(curText, curAcc);

  const state: DurianV2State = {
    t,
    needleKg,
    showClothCover,
    clothPeelP,
    magnetRemoved,
    showMacroFX,
    keyAttachP,
    snapBurstP,
    showKeyGlint,
    showSeal,
    showSweatBang,
    showConfetti,
    actorVisible,
    actorPos,
    poses,
  };
  durian.update(state, camera.position);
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

let isPlaying = true;
let elapsed = 0;
let externalCaptureMode = false;

hudToggle.addEventListener('click', () => hud.classList.toggle('open'));
btnPlay.addEventListener('click', () => {
  isPlaying = !isPlaying;
  playLabel.textContent = isPlaying ? 'Pause' : 'Play';
});

declare global {
  interface Window {
    __SKILS3D__?: {
      renderAt: (t: number, hideHud?: boolean) => void;
      duration: number;
      beats: Array<{ id: number; t0: number; t1: number }>;
    };
  }
}
window.__SKILS3D__ = {
  duration: LOOP_DUR,
  beats: BEATS.map((b) => ({ id: b.id, t0: b.t0, t1: b.t1 })),
  renderAt(t, hideHud = true) {
    isPlaying = false;
    externalCaptureMode = true;
    if (hideHud) hud.classList.remove('open');
    hudToggle.style.display = hideHud ? 'none' : '';
    applyTimelineAt(t);
    renderFrame();
  },
};

const clock = new THREE.Clock();
applyTimelineAt(0.0);
renderFrame();

function animate() {
  requestAnimationFrame(animate);
  if (externalCaptureMode) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  if (isPlaying) {
    elapsed = (elapsed + dt) % LOOP_DUR;
    applyTimelineAt(elapsed);
  }
  renderFrame();
}
animate();
