/**
 * SKILS 3D — "Kenapa Timbangan Durian Ini Selalu Lebih Berat 4 Ons" (v2 · Natural Ricks Pacing)
 * - Synced 1:1 to 1.00x NATURAL Charon ("The Master Storyteller") voice (186.62s, ZERO speedup!)
 * - Dramatic Ricks Clips breath pauses (0.42–0.65s) between beats
 * - KAMERA NO DIAM: 100% continuous Catmull-Rom curved flight on EVERY frame!
 * - Zero-Robot Human Acting: real walk-ins, stride, arm swing, prop holding, blinks, lip-sync
 */
import './style.css';
import * as THREE from 'three';
import { applyLightingPreset, buildSkyEnvMap, type LightPresetName } from './templates/indonesian-world';
import { createPostPipeline } from './templates/post-pipeline';
import type { DurianRole, PlumpPoseOpts } from './templates/plump-rig';
import { buildLapakDurianScene, type DurianV2State } from './scenes/durian-scene';
import lipsyncData from './data/lipsync.json';

function getVisemeAt(t: number, t0: number, t1: number): 0 | 1 | 2 | 3 {
  if (t < t0 || t > t1) return 0;
  const f = Math.min(lipsyncData.frames - 1, Math.max(0, Math.floor(t * lipsyncData.fps)));
  const ch = lipsyncData.visemes[f] || '0';
  return Number(ch) as 0 | 1 | 2 | 3;
}

const LOOP_DUR = 186.62;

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

// Exact 1.00x NATURAL Charon beat timestamps + Ricks Clips pauses (total = 186.62s)
const BEATS: BeatDef[] = [
  // B01 (0.00 -> 15.47s): CURVED HIGH-TO-LOW AERIAL DIVE from above ruko into stall & durian!
  {
    id: 1, t0: 0.0, t1: 15.47, light: 'PAGI_CERAH', fov: 46, dof: 0.00010,
    camPts: [
      [-3.1, 6.6, 9.0],
      [-1.5, 3.9, 6.5],
      [0.48, 2.05, 4.15],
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
  // B02 (15.47 -> 31.03s): Bu Ningsih WALKS IN from far left carrying bag
  {
    id: 2, t0: 15.47, t1: 31.03, light: 'PAGI_CERAH', fov: 47, dof: 0.00012,
    camPts: [
      [-2.6, 1.72, 4.9],
      [-1.3, 1.68, 4.5],
      [-0.2, 1.66, 4.3],
      [0.38, 1.62, 4.0],
    ],
    lookPts: [
      [-2.2, 1.34, -0.3],
      [-1.0, 1.36, -0.25],
      [-0.1, 1.35, -0.2],
      [0.0, 1.30, 0.1],
    ],
    rollA: 1.4, rollB: -0.9,
  },
  // B03 (31.03 -> 45.26s): Bang Hendra smiles & defends holding durian
  {
    id: 3, t0: 31.03, t1: 45.26, light: 'PAGI_CERAH', fov: 44, dof: 0.00014,
    camPts: [
      [1.35, 1.68, 3.85],
      [0.75, 1.64, 3.45],
      [0.10, 1.66, 3.30],
      [-0.48, 1.68, 3.55],
    ],
    lookPts: [
      [0.45, 1.36, -0.4],
      [0.35, 1.36, -0.4],
      [0.15, 1.36, -0.35],
      [0.05, 1.36, -0.35],
    ],
    rollA: -1.2, rollB: 1.1,
  },
  // B04 (45.26 -> 59.04s): Pak Slamet laughs & points (ZERO occluded faces!)
  {
    id: 4, t0: 45.26, t1: 59.04, light: 'SIANG_TERIK', fov: 47, dof: 0.00012,
    camPts: [
      [-1.05, 1.82, 5.1],
      [-0.35, 1.78, 4.75],
      [0.42, 1.76, 4.60],
      [0.98, 1.80, 4.85],
    ],
    lookPts: [
      [-0.15, 1.32, -0.4],
      [0.0, 1.34, -0.4],
      [0.05, 1.34, -0.4],
      [0.0, 1.32, -0.35],
    ],
    rollA: 1.2, rollB: -1.0,
  },
  // B05 (59.04 -> 73.99s): Hendra boldly challenges crowd
  {
    id: 5, t0: 59.04, t1: 73.99, light: 'SIANG_TERIK', fov: 48, dof: 0.00010,
    camPts: [
      [1.45, 1.92, 5.55],
      [0.45, 1.72, 4.55],
      [-0.55, 1.68, 4.35],
      [-1.18, 1.84, 4.95],
    ],
    lookPts: [
      [0.1, 1.38, -0.35],
      [0.2, 1.36, -0.38],
      [0.0, 1.35, -0.40],
      [0.05, 1.36, -0.40],
    ],
    rollA: -1.5, rollB: 1.2,
  },
  // B06 (73.99 -> 93.35s): Bu Ningsih calmly opens bag & raises shiny iron key high
  {
    id: 6, t0: 73.99, t1: 93.35, light: 'SIANG_TERIK', fov: 40, dof: 0.00020,
    camPts: [
      [-0.88, 1.68, 3.38],
      [-0.45, 1.64, 2.85],
      [-0.20, 1.62, 2.48],
      [0.14, 1.60, 2.28],
    ],
    lookPts: [
      [-0.36, 1.44, -0.4],
      [-0.32, 1.46, -0.4],
      [-0.28, 1.48, -0.38],
      [-0.24, 1.48, -0.36],
    ],
    rollA: 0.8, rollB: -1.4,
  },
  // B07 (93.35 -> 104.89s): Suspense question + cloth curtain peels off scale underside
  {
    id: 7, t0: 93.35, t1: 104.89, light: 'SIANG_TERIK', fov: 43, dof: 0.00018,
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
  // B08 (104.89 -> 120.13s): MACRO CURVE under steel pan -> iron key SNAPS onto magnet!
  {
    id: 8, t0: 104.89, t1: 120.13, light: 'SIANG_TERIK', fov: 36, dof: 0.0,
    camPts: [
      [0.62, 0.90, 1.18],
      [0.38, 0.96, 1.02],
      [0.06, 0.99, 0.92],
      [-0.28, 0.95, 1.05],
    ],
    lookPts: [
      [0.0, 1.04, 0.36],
      [0.0, 1.05, 0.36],
      [0.0, 1.06, 0.36],
      [0.0, 1.04, 0.36],
    ],
    rollA: -1.2, rollB: 1.2,
  },
  // B09 (120.13 -> 139.36s): Total freeze — Slamet jumps shocked, Hendra PALE + sweatdrop & "!"
  {
    id: 9, t0: 120.13, t1: 139.36, light: 'SIANG_TERIK', fov: 46, dof: 0.00014,
    camPts: [
      [-1.12, 1.80, 4.95],
      [-0.25, 1.72, 4.25],
      [0.38, 1.68, 3.95],
      [0.78, 1.76, 4.35],
    ],
    lookPts: [
      [0.0, 1.38, -0.45],
      [0.0, 1.42, -0.45],
      [0.02, 1.42, -0.45],
      [0.0, 1.38, -0.45],
    ],
    rollA: 2.2, rollB: -1.2,
  },
  // B10 (139.36 -> 154.88s): Mas Arif (Metrologi) WALKS FAST IN from far right
  {
    id: 10, t0: 139.36, t1: 154.88, light: 'GOLDEN_AERIAL', fov: 47, dof: 0.00012,
    camPts: [
      [2.65, 1.76, 5.15],
      [1.45, 1.72, 4.65],
      [0.45, 1.68, 4.35],
      [-0.18, 1.72, 4.45],
    ],
    lookPts: [
      [2.1, 1.36, -0.35],
      [1.1, 1.36, -0.38],
      [0.35, 1.36, -0.42],
      [0.10, 1.34, -0.40],
    ],
    rollA: -1.4, rollB: 0.9,
  },
  // B11 (154.88 -> 172.65s): Magnet removed, needle drops 2.4 -> 2.0 KG, DITERA ULANG sticker slapped!
  {
    id: 11, t0: 154.88, t1: 172.65, light: 'GOLDEN_AERIAL', fov: 43, dof: 0.00014,
    camPts: [
      [-0.58, 1.56, 3.15],
      [-0.12, 1.44, 2.52],
      [0.32, 1.48, 2.75],
      [0.68, 1.68, 3.85],
    ],
    lookPts: [
      [0.05, 1.15, 0.2],
      [0.02, 1.05, 0.34],
      [0.10, 1.16, 0.2],
      [0.15, 1.32, -0.2],
    ],
    rollA: 1.0, rollB: -0.9,
  },
  // B12 (172.65 -> 186.62s): Wide rising golden pull-back revealing full "TIMBANGAN JUJUR SEJAK 1998"!
  {
    id: 12, t0: 172.65, t1: 186.62, light: 'GOLDEN_AERIAL', fov: 50, dof: 0.00008,
    camPts: [
      [-0.45, 1.72, 5.15],
      [0.0, 1.92, 6.25],
      [0.55, 2.15, 7.15],
      [0.95, 2.45, 8.15],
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

const beatCurves = BEATS.map((b) => ({
  pos: new THREE.CatmullRomCurve3(b.camPts.map((p) => new THREE.Vector3(...p))),
  look: new THREE.CatmullRomCurve3(b.lookPts.map((p) => new THREE.Vector3(...p))),
}));

// Synced natural-pace subtitles across all 12 beats
const SUBS: Array<[number, string, boolean?]> = [
  [0.0, 'Pagi itu,', false],
  [2.8, 'lapak durian', false],
  [5.2, 'mendadak geger!', true],
  [8.0, 'Durian sekecil ini', false],
  [11.0, 'langsung loncat', false],
  [13.0, '2,4 KILO?!', true],
  [15.02, '', false],
  [15.47, 'Bu Ningsih', false],
  [18.0, 'jalan dari gang', false],
  [21.0, 'berhenti curiga.', false],
  [24.4, 'Timbangan digital', false],
  [27.4, 'mana mungkin', false],
  [29.0, '2,5 KILO?!', true],
  [30.61, '', false],
  [31.03, 'Bang Hendra', false],
  [34.2, 'senyum santai:', false],
  [37.5, '“Montong padat,', false],
  [41.0, 'berat itu wajar!”', false],
  [44.84, '', false],
  [45.26, 'Pak Slamet ngakak:', false],
  [49.8, '“Perasaan Ibu', false],
  [52.6, 'aja kali!”', false],
  [55.0, 'Sejak tahun 98', false],
  [57.2, 'aman terus!', false],
  [58.59, '', false],
  [59.04, 'Warga berkerumun.', false],
  [63.0, 'Hendra menantang:', false],
  [67.2, '“Kalau curang,', false],
  [70.2, 'DURIAN GRATIS!”', true],
  [73.49, '', false],
  [73.99, 'Siang makin panas,', false],
  [78.2, 'Bu Ningsih tenang…', false],
  [83.0, 'merogoh tasnya,', false],
  [87.4, 'angkat tinggi', false],
  [89.8, 'KUNCI BESI!', true],
  [92.80, '', false],
  [93.35, 'Semua bingung.', false],
  [97.0, '“Kalau jujur…', false],
  [100.2, 'kenapa kolongnya', false],
  [102.0, 'ditutup kain?!”', true],
  [104.24, '', false],
  [104.89, 'Diselipkan ke', false],
  [108.5, 'bawah piringan…', false],
  [112.2, 'KLANK! NEMPEL!', true],
  [116.0, 'MAGNET +4 ONS!', true],
  [119.51, '', false],
  [120.13, 'Lapak hening!', true],
  [124.2, 'Pak Slamet kaget!', false],
  [128.6, 'Hendra PUCAT', true],
  [131.6, 'keringat dingin!', false],
  [135.2, 'Curang 4 ons!', true],
  [138.86, '', false],
  [139.36, 'Datang Mas Arif,', false],
  [143.4, 'petugas METROLOGI!', true],
  [148.0, 'laporan warga', false],
  [151.4, 'periksa piringan.', false],
  [154.43, '', false],
  [154.88, 'Magnet dicopot!', true],
  [159.0, 'Jarum melorot', false],
  [161.6, '2,0 KILO MURNI!', true],
  [165.8, 'Segel merah:', false],
  [168.4, 'DITERA ULANG!', true],
  [172.10, '', false],
  [172.65, 'Bu Ningsih puas!', false],
  [176.2, 'Warga bersorak!', false],
  [178.8, 'Hendra malu…', false],
  [181.4, 'TIMBANGAN JUJUR', true],
  [183.4, 'SEJAK 1998!', true],
  [185.97, '', false],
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
  const p = smooth(THREE.MathUtils.clamp((t - b.t0) / Math.max(0.01, b.t1 - b.t0), 0, 1));

  rebuildLight(b.light);

  // KAMERA NO DIAM: Curved Catmull-Rom path + continuous living drift on EVERY frame!
  curve.pos.getPoint(p, posOut);
  curve.look.getPoint(p, lookOut);
  posOut.x += Math.sin(t * 1.15) * 0.048;
  posOut.y += Math.cos(t * 0.85) * 0.026;
  camera.position.copy(posOut);
  camera.lookAt(lookOut);
  const rollDeg = THREE.MathUtils.lerp(b.rollA, b.rollB, p) + Math.sin(t * 0.7) * 0.25;
  camera.rotateZ(THREE.MathUtils.degToRad(rollDeg));

  if (Math.abs(camera.fov - b.fov) > 0.05) {
    camera.fov = b.fov;
    camera.updateProjectionMatrix();
  }
  setFocus(camera.position.distanceTo(lookOut), b.dof);

  document.body.classList.toggle('sub-low', b.id === 8);
  evPill.classList.toggle('hidden', !(b.id === 8 && t >= 112.1 && t <= 120.0));

  const vAt = (t0: number, t1: number) => getVisemeAt(t, t0, t1);

  let needleKg = 2.4;
  let showClothCover = b.id <= 7;
  let clothPeelP = 0;
  let magnetRemoved = b.id >= 11;
  let showMacroFX = false;
  let keyAttachP = 0;
  let snapBurstP = 0;
  let showKeyGlint = false;
  let showSeal = b.id >= 11 && t >= 166.0;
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
    actorVisible.ningsih = false;
    actorVisible.slamet = false;
    actorPos.hendra = [0.64, 0.08, -0.42];
    needleKg = t < 10.8 ? 0.12 + Math.sin(t * 4) * 0.04 : springNeedle(t, 10.8, 2.4, 0.12);
    poses.hendra = {
      expr: t < 10.6 ? 'grin' : 'sly',
      lh: [-98, -172],
      rh: [98, -238 - Math.sin(t * 2.5) * 14],
      propDurian: true,
      headTurn: -0.35,
    };
  } else if (b.id === 2) {
    actorVisible.slamet = false;
    const walkP = smooth(Math.min(1, (t - b.t0) / 7.5));
    actorPos.ningsih = [THREE.MathUtils.lerp(-4.2, -0.58, walkP), 0.08, -0.36];
    actorPos.hendra = [0.76, 0.08, -0.45];
    const walking = walkP < 0.98;
    poses.ningsih = {
      expr: walking ? 'curious' : 'stern',
      propBag: true,
      walkPhase: t * 8.2,
      walkAmp: walking ? 1.0 : 0.0,
      headTurn: 0.45,
      lh: walking ? undefined : [-102, -168],
      rh: walking ? undefined : [86, -218],
    };
    poses.hendra = { expr: 'grin', lh: [-96, -174], rh: [98, -182], headTurn: -0.45 };
  } else if (b.id === 3) {
    actorVisible.slamet = false;
    actorPos.ningsih = [-0.62, 0.08, -0.42];
    actorPos.hendra = [0.68, 0.08, -0.44];
    poses.hendra = {
      expr: 'smirk',
      propDurian: true,
      viseme: vAt(37.2, 44.6),
      rh: [96, -235 + Math.sin(t * 3.8) * 10],
      lh: [-94, -196],
      headTurn: -0.35,
    };
    poses.ningsih = { expr: 'stern', propBag: true, headTurn: 0.5, rh: [74, -200], lh: [-102, -168] };
  } else if (b.id === 4) {
    const walkP = smooth(Math.min(1, (t - b.t0) / 2.8));
    actorPos.slamet = [THREE.MathUtils.lerp(-3.4, -1.02, walkP), 0.08, -0.48];
    actorPos.ningsih = [-0.28, 0.08, -0.44];
    actorPos.hendra = [0.80, 0.08, -0.46];
    const walking = walkP < 0.96;
    poses.slamet = {
      expr: walking ? 'grin' : 'laugh',
      walkPhase: t * 8.6,
      walkAmp: walking ? 1.0 : 0.0,
      jumpY: walking ? 0 : Math.abs(Math.sin(t * 8.2)) * 10,
      viseme: vAt(49.5, 58.2),
      rh: walking ? undefined : [114, -235],
    };
    poses.ningsih = { expr: 'stern', propBag: true, headTurn: -0.3 };
    poses.hendra = { expr: 'grin', rh: [98, -220], headTurn: -0.4 };
  } else if (b.id === 5) {
    actorPos.slamet = [-1.02, 0.08, -0.48];
    actorPos.ningsih = [-0.28, 0.08, -0.44];
    actorPos.hendra = [0.76, 0.08, -0.44];
    poses.hendra = {
      expr: 'grin',
      viseme: vAt(66.5, 73.2),
      lh: [-112, -262 + Math.sin(t * 4.6) * 14],
      rh: [114, -266 + Math.cos(t * 4.6) * 14],
    };
    poses.slamet = { expr: 'grin', rh: [108, -232] };
    poses.ningsih = { expr: 'smirk', propBag: true };
  } else if (b.id === 6) {
    actorVisible.slamet = false;
    actorVisible.hendra = false;
    actorPos.ningsih = [-0.34, 0.08, -0.40];
    const reach = smooth((t - 82.0) / 2.2);
    const raise = smooth((t - 86.2) / 2.0);
    poses.ningsih = {
      expr: t < 85.0 ? 'stern' : 'smirk',
      propBag: true,
      lh: [-100, -172],
      rh: [THREE.MathUtils.lerp(96, 112, raise), THREE.MathUtils.lerp(-168 - reach * 20, -296, raise)],
      propKey: raise > 0.2,
    };
    showKeyGlint = t >= 87.5;
  } else if (b.id === 7) {
    actorVisible.slamet = false;
    actorPos.ningsih = [-0.46, 0.08, -0.42];
    actorPos.hendra = [0.74, 0.08, -0.45];
    clothPeelP = smooth((t - 99.5) / 3.4);
    poses.ningsih = {
      expr: 'smirk',
      propKey: true,
      propBag: true,
      viseme: vAt(96.8, 104.1),
      rh: [108, -280],
    };
    poses.hendra = { expr: t < 98.5 ? 'curious' : 'nervous', headTurn: -0.5 };
  } else if (b.id === 8) {
    actorVisible.hendra = false;
    actorVisible.ningsih = false;
    actorVisible.slamet = false;
    showMacroFX = true;
    showClothCover = false;
    keyAttachP = smooth((t - 107.2) / 4.9);
    if (t >= 112.2) {
      snapBurstP = THREE.MathUtils.clamp((t - 112.2) / 1.0, 0, 1);
      needleKg = springNeedle(t, 112.2, 2.4, 2.15);
    }
  } else if (b.id === 9) {
    actorPos.slamet = [-1.02, 0.08, -0.48];
    actorPos.ningsih = [-0.30, 0.08, -0.44];
    actorPos.hendra = [0.72, 0.08, -0.46];
    showSweatBang = true;
    const hop = Math.exp(-Math.max(0, t - 124.2) * 3.2) * Math.abs(Math.sin((t - 124.2) * 9.5)) * 34;
    poses.slamet = {
      expr: 'shock',
      jumpY: t >= 124.2 ? hop : 0,
      scaleY: 1 + (t >= 124.2 ? hop * 0.002 : 0),
      lh: [-110, -296],
      rh: [110, -296],
    };
    poses.ningsih = { expr: 'smirk', propBag: true, rh: [100, -210] };
    poses.hendra = { expr: 'pucat', lh: [-82, -198], rh: [82, -198], tilt: Math.sin(t * 20) * 0.014 };
  } else if (b.id === 10) {
    actorVisible.arif = true;
    actorPos.slamet = [-1.14, 0.08, -0.50];
    actorPos.ningsih = [-0.46, 0.08, -0.44];
    actorPos.hendra = [0.24, 0.08, -0.52];
    const walkP = smooth(Math.min(1, (t - b.t0) / 6.2));
    actorPos.arif = [THREE.MathUtils.lerp(4.4, 0.98, walkP), 0.08, -0.40];
    const walking = walkP < 0.98;
    poses.arif = {
      expr: 'angry',
      propClipboard: true,
      walkPhase: t * 9.8,
      walkAmp: walking ? 1.0 : 0.0,
      headTurn: -0.4,
      rh: walking ? undefined : [102, -238],
    };
    poses.hendra = { expr: 'pucat', lh: [-68, -268], rh: [68, -268] };
    poses.ningsih = { expr: 'smile', propBag: true };
    poses.slamet = { expr: 'shock', lh: [-106, -242] };
  } else if (b.id === 11) {
    actorVisible.arif = true;
    actorPos.slamet = [-1.12, 0.08, -0.50];
    actorPos.ningsih = [-0.48, 0.08, -0.44];
    actorPos.hendra = [0.26, 0.08, -0.54];
    actorPos.arif = [0.96, 0.08, -0.42];
    needleKg = t < 159.2 ? 2.4 : springNeedle(t, 159.2, 2.0, 2.4);
    const slap = smooth((t - 164.6) / 1.3);
    poses.arif = {
      expr: 'smirk',
      propClipboard: true,
      propSeal: t < 166.0,
      rh: [THREE.MathUtils.lerp(106, 82, slap), THREE.MathUtils.lerp(-258, -190, slap)],
    };
    poses.hendra = { expr: 'pucat', lh: [-48, -310], rh: [48, -310] };
    poses.ningsih = { expr: 'beam', propBag: true };
    poses.slamet = { expr: 'grin', rh: [108, -268] };
  } else if (b.id === 12) {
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
      jumpY: Math.abs(Math.sin(t * 7.2)) * 12,
      lh: [-110, -290 + Math.sin(t * 8) * 18],
      rh: [110, -290 - Math.sin(t * 8) * 18],
    };
  }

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
