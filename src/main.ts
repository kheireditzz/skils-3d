/**
 * SKILS 3D — "Detik Terakhir di Perlintasan Kereta" (44.53s · HD Comic Ink + HDR Bloom)
 * - 4 DISTINCT Google AI Studio voices (Charon, Puck, Kore, Fenrir) — ZERO edge-tts!
 * - Unique Brand-New Indonesian Railway Crossing World (Pos Jaga 04, animated gate, sirens, 3D train!)
 * - Permanent Slim Handsome Lead: Raka (Ultra-HD 1024x1600) + Dina & Bimo (Ultra-HD 1024x1600)
 * - Strict PER-CHARACTER audio-driven 4-viseme lip-sync (ZERO bleed!)
 * - 12 Rapid Curved Catmull-Rom Camera Shots (KAMERA NO DIAM!)
 * - Lilita One crisp 1-WORD ZERO-punctuation subtitles
 */
import './style.css';
import * as THREE from 'three';
import { applyLightingPreset, buildSkyEnvMap, type LightPresetName } from './templates/indonesian-world';
import { createPostPipeline } from './templates/post-pipeline';
import { buildPerlintasanScene, type KeretaState } from './scenes/kereta-scene';
import type { HeroPose } from './templates/hero-ganteng-rig';
import type { FriendPose } from './templates/perlintasan-rig';
import krLipsync from './data/kr_lipsync.json';
import krWordSubsRaw from './data/kr_word_subs.json';

const LOOP_DUR = 44.53;
type WordCue = [number, number, string, boolean];
const WORD_SUBS = krWordSubsRaw as WordCue[];

type SpeakerKey = 'raka' | 'dina' | 'bimo';
function charViseme(role: SpeakerKey, t: number): 0 | 1 | 2 | 3 {
  const f = Math.min(krLipsync.frames - 1, Math.max(0, Math.floor(t * krLipsync.fps)));
  const str = krLipsync.speakers[role] || '';
  return Number(str[f] || '0') as 0 | 1 | 2 | 3;
}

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
renderer.toneMappingExposure = 1.06;

const camera = new THREE.PerspectiveCamera(44, 9 / 16, 0.08, 360);
const scene = new THREE.Scene();

const world = buildPerlintasanScene();
scene.add(world.group);

const envCache: Partial<Record<LightPresetName, THREE.Texture>> = {};
let activeLight: LightPresetName | null = null;
let lightRefs: { sun: THREE.DirectionalLight; fill: THREE.DirectionalLight; sky: THREE.Mesh } | null = null;

function rebuildLight(name: LightPresetName) {
  if (activeLight === name) return;
  if (lightRefs) { scene.remove(lightRefs.sun); scene.remove(lightRefs.fill); scene.remove(lightRefs.sky); }
  scene.children.filter((o) => o instanceof THREE.HemisphereLight).forEach((o) => scene.remove(o));
  activeLight = name;
  lightRefs = applyLightingPreset(scene, name, 24);
  if (!envCache[name]) envCache[name] = buildSkyEnvMap(renderer, name);
  scene.environment = envCache[name]!;
}
rebuildLight('GOLDEN_AERIAL');

const forcePost = new URLSearchParams(window.location.search).get('post') === '1';
const usePost = forcePost || !isSoftwareGL;
const post = usePost ? createPostPipeline(renderer, scene, camera, 540, 960) : null;

function renderFrame() {
  if (post && usePost) post.render();
  else renderer.render(scene, camera);
}

const evPill = document.getElementById('evidence-pill')!;
const subEl = document.getElementById('subtitle-text')!;
const btnPlay = document.getElementById('btn-play')!;
const playLabel = document.getElementById('play-label')!;
const hudToggle = document.getElementById('hud-toggle')!;
const hud = document.getElementById('hud')!;
const timelineFill = document.getElementById('timeline-fill')!;

// 12 Rapid Curved Catmull-Rom Camera Shots (KAMERA NO DIAM!)
interface Shot {
  id: number;
  t0: number;
  t1: number;
  light: LightPresetName;
  fov: number;
  camPts: Array<[number, number, number]>;
  lookPts: Array<[number, number, number]>;
  rollA: number;
  rollB: number;
  subLow?: boolean;
}

const SHOTS: Shot[] = [
  // Shot 1 (0.00 -> 5.25s): High-to-Low Curved Aerial Dive over Perlintasan 04!
  { id: 1, t0: 0.00, t1: 5.25, light: 'GOLDEN_AERIAL', fov: 49,
    camPts: [[-4.8, 5.9, 8.8], [-2.1, 3.6, 6.2], [0.45, 2.05, 4.75]],
    lookPts: [[0.0, 1.4, -0.6], [0.0, 1.35, 0.8], [0.0, 1.25, 1.8]], rollA: -3.2, rollB: 0.9 },
  // Shot 2 (5.25 -> 8.10s): Tight curved push-in on Dina smiling w/ phone ("Eh, fotonya bagus banget!")
  { id: 2, t0: 5.25, t1: 8.10, light: 'GOLDEN_AERIAL', fov: 40,
    camPts: [[1.95, 1.62, 4.15], [1.45, 1.56, 3.65], [1.05, 1.52, 3.35]],
    lookPts: [[0.78, 1.32, 1.98], [0.82, 1.34, 1.98], [0.86, 1.36, 1.98]], rollA: 1.4, rollB: -0.9 },
  // Shot 3 (8.10 -> 12.20s): Dynamic low-angle sweep to Flashing Sirens & Red-White Gate Dropping!
  { id: 3, t0: 8.10, t1: 12.20, light: 'GOLDEN_AERIAL', fov: 46,
    camPts: [[-2.65, 1.35, 4.65], [-1.75, 1.62, 4.35], [-0.45, 1.82, 4.55]],
    lookPts: [[-1.15, 1.65, 1.32], [-0.55, 1.42, 1.20], [0.05, 1.28, 1.32]], rollA: -1.6, rollB: 1.2 },
  // Shot 4 (12.20 -> 14.30s): Urgent push-in on Bimo shouting warning ("Woy! Cepet lewat, kereta datang!")
  { id: 4, t0: 12.20, t1: 14.30, light: 'GOLDEN_AERIAL', fov: 39,
    camPts: [[-1.92, 1.55, 4.15], [-1.42, 1.48, 3.65], [-1.05, 1.46, 3.35]],
    lookPts: [[-0.86, 1.32, 2.02], [-0.88, 1.36, 2.02], [-0.88, 1.38, 2.02]], rollA: 2.0, rollB: -1.4 },
  // Shot 5 (14.30 -> 18.80s): Dramatic arc tracking glowing HP tumbling onto steel rails!
  { id: 5, t0: 14.30, t1: 18.80, light: 'GOLDEN_AERIAL', fov: 43, subLow: true,
    camPts: [[1.95, 1.75, 3.25], [1.45, 1.25, 2.05], [0.95, 0.92, 1.15]],
    lookPts: [[0.72, 1.12, 1.45], [0.50, 0.55, 0.35], [0.35, 0.28, -0.55]], rollA: -2.2, rollB: 1.6 },
  // Shot 6 (18.80 -> 22.00s): Shock close-up on Dina ("Astaga! HP ku jatuh di rel!")
  { id: 6, t0: 18.80, t1: 22.00, light: 'GOLDEN_AERIAL', fov: 38,
    camPts: [[1.55, 1.58, 3.65], [1.22, 1.52, 3.28], [0.92, 1.48, 3.12]],
    lookPts: [[0.85, 1.32, 1.98], [0.85, 1.36, 1.98], [0.85, 1.40, 1.98]], rollA: 1.8, rollB: -1.8 },
  // Shot 7 (22.00 -> 24.45s): Heroic low-angle push on Raka ("Dina diam di situ, biar aku ambil!")
  { id: 7, t0: 22.00, t1: 24.45, light: 'GOLDEN_AERIAL', fov: 39,
    camPts: [[-0.85, 1.26, 3.85], [-0.35, 1.34, 3.45], [0.15, 1.40, 3.22]],
    lookPts: [[0.0, 1.38, 1.92], [0.04, 1.44, 1.88], [0.06, 1.46, 1.85]], rollA: -1.5, rollB: 1.1 },
  // Shot 8 (24.45 -> 29.00s): Train headlights appear! Raka sprints straight past gate onto rails!
  { id: 8, t0: 24.45, t1: 29.00, light: 'GOLDEN_AERIAL', fov: 47,
    camPts: [[3.45, 1.88, 3.85], [2.45, 1.55, 3.10], [1.65, 1.38, 2.35]],
    lookPts: [[-1.6, 1.25, 0.25], [-0.85, 1.18, 0.10], [-0.35, 1.12, -0.35]], rollA: 1.8, rollB: -1.4 },
  // Shot 9 (29.00 -> 31.45s): Dutch-angle panic cut to Bimo & Dina screaming ("Raka awas!")
  { id: 9, t0: 29.00, t1: 31.45, light: 'GOLDEN_AERIAL', fov: 42,
    camPts: [[-1.55, 1.58, 4.45], [-0.45, 1.52, 4.15], [0.55, 1.50, 4.25]],
    lookPts: [[-0.25, 1.35, 2.0], [0.0, 1.35, 1.98], [0.25, 1.35, 1.98]], rollA: -2.8, rollB: 2.2 },
  // Shot 10 (31.45 -> 36.35s): Climax Curved Whip-Pan — Raka snatches HP & LEAPS backward!
  { id: 10, t0: 31.45, t1: 36.35, light: 'GOLDEN_AERIAL', fov: 46, subLow: true,
    camPts: [[2.55, 1.32, 1.75], [2.25, 1.48, 2.95], [1.85, 1.65, 4.15]],
    lookPts: [[0.22, 0.65, -0.45], [0.18, 1.05, 0.45], [0.05, 1.28, 1.65]], rollA: 2.6, rollB: -1.8 },
  // Shot 11 (36.35 -> 40.25s): Blazing Close-Pass Train Blast right past the trio!
  { id: 11, t0: 36.35, t1: 40.25, light: 'GOLDEN_AERIAL', fov: 50,
    camPts: [[3.15, 1.52, 3.35], [2.45, 1.46, 3.85], [1.45, 1.68, 4.65]],
    lookPts: [[-0.45, 1.55, -0.25], [0.0, 1.55, -0.25], [0.35, 1.55, -0.20]], rollA: -2.0, rollB: 1.5 },
  // Shot 12 (40.25 -> 44.53s): Golden Relief Finale under PERLINTASAN 04 signboard!
  { id: 12, t0: 40.25, t1: 44.53, light: 'GOLDEN_AERIAL', fov: 45,
    camPts: [[-0.45, 1.68, 4.65], [0.0, 1.92, 5.45], [0.55, 2.22, 6.25]],
    lookPts: [[0.15, 1.38, 1.92], [0.15, 1.52, 1.45], [0.12, 1.72, 0.65]], rollA: -0.7, rollB: 1.1 },
];

const curves = SHOTS.map((s) => ({
  pos: new THREE.CatmullRomCurve3(s.camPts.map((p) => new THREE.Vector3(...p))),
  look: new THREE.CatmullRomCurve3(s.lookPts.map((p) => new THREE.Vector3(...p))),
}));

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

const posOut = new THREE.Vector3();
const lookOut = new THREE.Vector3();

function applyTimelineAt(tRaw: number) {
  const t = THREE.MathUtils.clamp(tRaw, 0, LOOP_DUR);
  timelineFill.style.width = `${(t / LOOP_DUR) * 100}%`;

  const idx = SHOTS.findIndex((s) => t >= s.t0 && t < s.t1);
  const sIdx = idx >= 0 ? idx : SHOTS.length - 1;
  const s = SHOTS[sIdx];
  const p = smooth(THREE.MathUtils.clamp((t - s.t0) / Math.max(0.01, s.t1 - s.t0), 0, 1));

  rebuildLight(s.light);

  // Train position (shared for camera shake in Shot 11!)
  let trainVisible = false;
  let trainX = -52;
  if (t >= 24.45 && t < 40.35) {
    trainVisible = true;
    if (t < 29.0) trainX = THREE.MathUtils.lerp(-44, -24, (t - 24.45) / 4.55);
    else if (t < 31.45) trainX = THREE.MathUtils.lerp(-24, -14.5, (t - 29.0) / 2.45);
    else if (t < 36.35) trainX = THREE.MathUtils.lerp(-14.5, -6.2, (t - 31.45) / 4.90);
    else trainX = THREE.MathUtils.lerp(-6.2, 46.0, (t - 36.35) / 4.0);
  }

  // KAMERA NO DIAM: curved spline + living drift + railway rumble shake!
  curves[sIdx].pos.getPoint(p, posOut);
  curves[sIdx].look.getPoint(p, lookOut);
  posOut.x += Math.sin(t * 1.45) * 0.032;
  posOut.y += Math.cos(t * 1.15) * 0.022;
  const shakeAmp = trainVisible ? Math.max(0, 1 - Math.abs(trainX) / 22) * (s.id === 11 ? 0.14 : 0.045) : 0;
  if (shakeAmp > 0.001) {
    posOut.x += Math.sin(t * 62.0) * shakeAmp;
    posOut.y += Math.cos(t * 53.0) * shakeAmp * 0.85;
  }
  camera.position.copy(posOut);
  camera.lookAt(lookOut);
  camera.rotateZ(THREE.MathUtils.degToRad(THREE.MathUtils.lerp(s.rollA, s.rollB, p) + Math.sin(t * 0.95) * 0.25));
  if (Math.abs(camera.fov - s.fov) > 0.05) { camera.fov = s.fov; camera.updateProjectionMatrix(); }
  if (post) post.setFocus(camera.position.distanceTo(lookOut), s.subLow ? 0 : 0.00012);

  document.body.classList.toggle('sub-low', Boolean(s.subLow));
  evPill.classList.toggle('hidden', !(t >= 31.55 && t < 35.85));

  // Gate & Sirens
  let gateDownP = 0;
  if (t >= 8.4 && t < 11.9) gateDownP = smooth((t - 8.4) / 3.5);
  else if (t >= 11.9 && t < 40.35) gateDownP = 1;
  else if (t >= 40.35) gateDownP = THREE.MathUtils.lerp(1, 0.15, smooth((t - 40.35) / 3.6));
  const sirenOn = t >= 8.2 && t < 40.25;

  // Base character positions safely south of gate (z = 1.32)
  let rakaPos: [number, number, number] = [0.0, 0.02, 1.92];
  let dinaPos: [number, number, number] = [0.86, 0.02, 1.98];
  let bimoPos: [number, number, number] = [-0.88, 0.02, 2.02];

  // Strict PER-CHARACTER audio-driven lip-sync
  const rakaPose: HeroPose = { expr: 'confident', viseme: charViseme('raka', t) };
  const dinaPose: FriendPose = { expr: 'smile', viseme: charViseme('dina', t) };
  const bimoPose: FriendPose = { expr: 'smile', viseme: charViseme('bimo', t) };

  let phoneVisible = false;
  let phonePos: [number, number, number] = [0.35, 0.24, -0.55];
  let phoneRot: [number, number, number] = [0, 0.35, 0];
  let showDustBurst = 0;
  const showWindStreaks = t >= 36.45 && t < 39.85;
  let showBangOnDina = false;
  let showSweatOnBimo = false;

  if (t < 5.25) {
    // Casual walk up toward the railway crossing
    const wp = smooth(t / 5.0);
    rakaPos = [0.0, 0.02, THREE.MathUtils.lerp(3.25, 1.92, wp)];
    dinaPos = [0.86, 0.02, THREE.MathUtils.lerp(3.35, 1.98, wp)];
    bimoPos = [-0.88, 0.02, THREE.MathUtils.lerp(3.40, 2.02, wp)];
    const wa = wp < 0.96 ? 0.85 : 0;
    rakaPose.walkAmp = wa; rakaPose.walkPhase = t * 6.4;
    dinaPose.walkAmp = wa; dinaPose.walkPhase = t * 6.4 + 1.2; dinaPose.holdPhone = true;
    bimoPose.walkAmp = wa; bimoPose.walkPhase = t * 6.4 + 2.4;
  } else if (t < 8.10) {
    // Dina shows off cute photo on phone
    dinaPose.holdPhone = true;
    dinaPose.rh = [92, -268];
    dinaPose.expr = 'happy';
    rakaPose.expr = 'smile';
    rakaPose.headTurn = 0.55;
    bimoPose.expr = 'curious';
    bimoPose.headTurn = 0.45;
  } else if (t < 12.20) {
    // Siren blares & crossing gate lowers!
    rakaPose.expr = 'serious'; rakaPose.headTurn = -0.45;
    dinaPose.expr = 'shock'; dinaPose.holdPhone = true;
    bimoPose.expr = 'shock'; showSweatOnBimo = t >= 10.2;
  } else if (t < 14.30) {
    // Bimo panics & waves arms!
    bimoPose.expr = 'panic'; showSweatOnBimo = true;
    bimoPose.lh = [-108, -285]; bimoPose.rh = [108, -285];
    dinaPose.expr = 'panic'; dinaPose.holdPhone = true;
    rakaPose.expr = 'serious';
  } else if (t < 18.80) {
    // HP Dina flies out of her hand, tumbles & bounces right onto the steel rails!
    dinaPose.expr = 'panic'; dinaPose.holdPhone = false;
    dinaPose.rh = [110, -245]; dinaPose.tilt = 0.08;
    bimoPose.expr = 'panic'; showSweatOnBimo = true;
    rakaPose.expr = 'shock';
    phoneVisible = true;
    const fly = THREE.MathUtils.clamp((t - 14.85) / 1.55, 0, 1);
    if (fly < 1) {
      const arcY = Math.sin(fly * Math.PI) * 1.45;
      phonePos = [
        THREE.MathUtils.lerp(0.82, 0.35, fly),
        THREE.MathUtils.lerp(1.25, 0.24, fly) + arcY,
        THREE.MathUtils.lerp(1.88, -0.55, fly),
      ];
      phoneRot = [fly * Math.PI * 5, fly * Math.PI * 2, fly * Math.PI * 3];
    } else {
      const bnc = Math.max(0, t - 16.40);
      const hop = bnc < 0.55 ? Math.abs(Math.sin(bnc * 14)) * 0.16 * Math.exp(-bnc * 6) : 0;
      phonePos = [0.35, 0.24 + hop, -0.55];
      phoneRot = [0, 0.42, 0];
      showDustBurst = THREE.MathUtils.clamp(bnc / 0.85, 0, 1);
    }
  } else if (t < 22.00) {
    // Dina cries out looking at phone between rails
    phoneVisible = true; phonePos = [0.35, 0.24, -0.55]; phoneRot = [0, 0.42, 0];
    dinaPose.expr = 'cry'; showBangOnDina = true;
    dinaPose.lh = [-62, -320]; dinaPose.rh = [62, -320];
    bimoPose.expr = 'pucat'; showSweatOnBimo = true;
    rakaPose.expr = 'serious';
  } else if (t < 24.45) {
    // Raka steps forward heroically, holds Dina back!
    phoneVisible = true; phonePos = [0.35, 0.24, -0.55]; phoneRot = [0, 0.42, 0];
    rakaPos = [0.06, 0.02, 1.82];
    rakaPose.expr = 'serious';
    rakaPose.rh = [110, -225]; // stop/hold gesture toward Dina
    dinaPose.expr = 'panic'; showBangOnDina = true;
    bimoPose.expr = 'shock';
  } else if (t < 29.00) {
    // Raka sprints straight past the gate onto the tracks!
    phoneVisible = true; phonePos = [0.35, 0.24, -0.55]; phoneRot = [0, 0.42, 0];
    const run = smooth((t - 25.0) / 3.2);
    rakaPos = [THREE.MathUtils.lerp(0.06, 0.26, run), 0.06 * run, THREE.MathUtils.lerp(1.82, -0.25, run)];
    rakaPose.expr = 'serious';
    rakaPose.walkAmp = 1.0; rakaPose.walkPhase = t * 14.5;
    rakaPose.tilt = 0.09;
    dinaPose.expr = 'panic'; showBangOnDina = true;
    bimoPose.expr = 'panic'; showSweatOnBimo = true;
  } else if (t < 31.45) {
    // Bimo & Dina scream in terror behind closed gate!
    phoneVisible = true; phonePos = [0.35, 0.24, -0.55]; phoneRot = [0, 0.42, 0];
    rakaPos = [0.26, 0.06, -0.25];
    rakaPose.expr = 'serious'; rakaPose.tilt = 0.14;
    bimoPose.expr = 'panic'; showSweatOnBimo = true; bimoPose.lh = [-98, -310]; bimoPose.rh = [98, -310];
    dinaPose.expr = 'cry'; showBangOnDina = true;
  } else if (t < 36.35) {
    // Climax: Raka dives down, snatches glowing phone, LEAPS backward to safety!
    const grabP = smooth((t - 31.7) / 1.45);
    const leapP = smooth((t - 33.45) / 1.95);
    if (leapP <= 0.001) {
      rakaPos = [0.28, 0.06, -0.35];
      rakaPose.tilt = THREE.MathUtils.lerp(0.14, 0.34, grabP);
      rakaPose.rh = [THREE.MathUtils.lerp(88, 62, grabP), THREE.MathUtils.lerp(-205, -110, grabP)];
      rakaPose.expr = 'serious';
      if (t < 33.05) { phoneVisible = true; phonePos = [0.35, 0.24, -0.55]; }
      else { phoneVisible = false; rakaPose.holdPhone = true; }
    } else {
      const arc = Math.sin(leapP * Math.PI) * 0.72;
      rakaPos = [THREE.MathUtils.lerp(0.28, 0.04, leapP), 0.02 + arc, THREE.MathUtils.lerp(-0.35, 1.92, leapP)];
      rakaPose.tilt = THREE.MathUtils.lerp(-0.22, 0.0, leapP);
      rakaPose.holdPhone = true;
      rakaPose.expr = 'shock';
      rakaPose.lh = [-102, -260];
      if (leapP > 0.85) {
        phonePos = [0.04, 0.14, 1.92];
        showDustBurst = THREE.MathUtils.clamp((leapP - 0.85) / 0.15, 0, 1);
      }
    }
    dinaPose.expr = leapP > 0.7 ? 'shock' : 'cry';
    bimoPose.expr = leapP > 0.7 ? 'shock' : 'panic';
  } else if (t < 40.25) {
    // Train roars right past the trio with wind streaks!
    rakaPos = [0.04, 0.02, 1.92];
    rakaPose.holdPhone = true; rakaPose.expr = 'shock'; rakaPose.tilt = -0.04;
    dinaPose.expr = 'pucat'; showBangOnDina = false;
    bimoPose.expr = 'pucat'; showSweatOnBimo = true;
    // Slight wind flinch
    rakaPose.lh = [-72, -268];
    dinaPose.lh = [-68, -285]; dinaPose.rh = [68, -285];
  } else {
    // Safe relief finale! Raka hands phone back to Dina!
    const handP = smooth((t - 40.35) / 1.45);
    const received = t >= 42.15;
    rakaPos = [THREE.MathUtils.lerp(0.04, 0.24, handP * 0.4), 0.02, 1.92];
    rakaPose.expr = 'confident';
    rakaPose.holdPhone = !received;
    rakaPose.rh = received ? [88, -210] : [118, -238];
    dinaPose.expr = received ? 'happy' : 'relieved';
    dinaPose.holdPhone = received;
    dinaPose.rh = received ? [86, -246] : [108, -222];
    bimoPose.expr = 'smile';
    bimoPose.rh = [96, -262];
  }

  // Strictly 1-word ZERO-PUNCTUATION Lilita One subtitles!
  let txt = ''; let acc = false;
  for (const [st, en, w, a] of WORD_SUBS) {
    if (t >= st && t < en) { txt = w; acc = a; break; }
  }
  setSubtitle(txt, acc);

  const st: KeretaState = {
    t, gateDownP, sirenOn, trainX, trainVisible, phoneVisible, phonePos, phoneRot,
    showDustBurst, showWindStreaks, showBangOnDina, showSweatOnBimo,
    rakaPos, dinaPos, bimoPos, rakaPose, dinaPose, bimoPose,
  };
  world.update(st, camera.position);
}

function resize() {
  const stage = document.getElementById('stage')!;
  const w = stage.clientWidth; const h = stage.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  if (post) post.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize();

let isPlaying = true;
let elapsed = 0;
let extMode = false;
hudToggle.addEventListener('click', () => hud.classList.toggle('open'));
btnPlay.addEventListener('click', () => { isPlaying = !isPlaying; playLabel.textContent = isPlaying ? 'Pause' : 'Play'; });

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
  beats: SHOTS.map((s) => ({ id: s.id, t0: s.t0, t1: s.t1 })),
  renderAt(t, hideHud = true) {
    isPlaying = false; extMode = true;
    if (hideHud) hud.classList.remove('open');
    hudToggle.style.display = hideHud ? 'none' : '';
    applyTimelineAt(t);
    renderFrame();
  },
};

const clock = new THREE.Clock();
applyTimelineAt(0); renderFrame();
function animate() {
  requestAnimationFrame(animate);
  if (extMode) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  if (isPlaying) { elapsed = (elapsed + dt) % LOOP_DUR; applyTimelineAt(elapsed); }
  renderFrame();
}
animate();
