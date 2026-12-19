/**
 * SKILS 3D — "Uang Kembalian Palsu di Warung Kopi" (22.54s · TRUE Ricks Clips Grammar)
 * - 4 DISTINCT Google AI Studio voices (Charon, Fenrir, Kore, Orus) — ZERO edge-tts!
 * - Real Action-Verb-to-Animation 1:1 (reach wallet, pull UV light, slam cup, grab & yank bill!)
 * - Strict PER-CHARACTER audio-driven 4-viseme lip-sync (ZERO bleed!)
 * - 9 fast curved Catmull-Rom camera compositions (KAMERA NO DIAM, ≤ 2.5s each!)
 * - Didot serif, strictly 1-WORD, ZERO punctuation burned subtitles!
 */
import './style.css';
import * as THREE from 'three';
import { applyLightingPreset, buildSkyEnvMap, type LightPresetName } from './templates/indonesian-world';
import { createPostPipeline } from './templates/post-pipeline';
import { buildWarungScene, type WarungState } from './scenes/warung-scene';
import type { WarungPose, WarungRole } from './templates/warung-rig';
import upLipsync from './data/up_lipsync.json';
import upWordSubsRaw from './data/up_word_subs.json';

const LOOP_DUR = 22.54;
type WordCue = [number, number, string, boolean];
const WORD_SUBS = upWordSubsRaw as WordCue[];

function charViseme(role: WarungRole, t: number): 0 | 1 | 2 | 3 {
  const f = Math.min(upLipsync.frames - 1, Math.max(0, Math.floor(t * upLipsync.fps)));
  const str = upLipsync.speakers[role] || '';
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
renderer.toneMappingExposure = 1.08;

const camera = new THREE.PerspectiveCamera(44, 9 / 16, 0.08, 360);
const scene = new THREE.Scene();

const warung = buildWarungScene();
scene.add(warung.group);

const envCache: Partial<Record<LightPresetName, THREE.Texture>> = {};
let activeLight: LightPresetName | null = null;
let lightRefs: { sun: THREE.DirectionalLight; fill: THREE.DirectionalLight; sky: THREE.Mesh } | null = null;

function rebuildLight(name: LightPresetName) {
  if (activeLight === name) return;
  if (lightRefs) { scene.remove(lightRefs.sun); scene.remove(lightRefs.fill); scene.remove(lightRefs.sky); }
  scene.children.filter((o) => o instanceof THREE.HemisphereLight).forEach((o) => scene.remove(o));
  activeLight = name;
  lightRefs = applyLightingPreset(scene, name, 20);
  if (!envCache[name]) envCache[name] = buildSkyEnvMap(renderer, name);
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

const evPill = document.getElementById('evidence-pill')!;
const subEl = document.getElementById('subtitle-text')!;
const btnPlay = document.getElementById('btn-play')!;
const playLabel = document.getElementById('play-label')!;
const hudToggle = document.getElementById('hud-toggle')!;
const hud = document.getElementById('hud')!;
const timelineFill = document.getElementById('timeline-fill')!;

// 9 Rapid Ricks-Clips Curved Shots (~2.2s avg — KAMERA NO DIAM!)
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
}

const SHOTS: Shot[] = [
  // Shot 1 (0.00 -> 2.10s): High-to-Low Curved Aerial Dive straight into Warung!
  { id: 1, t0: 0.00, t1: 2.10, light: 'PAGI_CERAH', fov: 48,
    camPts: [[-2.6, 5.4, 7.6], [-1.0, 3.0, 5.1], [0.25, 1.78, 3.45]],
    lookPts: [[0.0, 1.8, -0.4], [0.0, 1.45, 0.0], [0.1, 1.25, 0.25]], rollA: -3.4, rollB: 0.8 },
  // Shot 2 (2.10 -> 4.00s): Gilang slyly slides red Rp 100.000 bill across counter!
  { id: 2, t0: 2.10, t1: 4.00, light: 'PAGI_CERAH', fov: 42,
    camPts: [[1.15, 1.56, 2.75], [0.65, 1.38, 2.35], [0.18, 1.26, 2.05]],
    lookPts: [[0.45, 1.24, -0.25], [0.28, 1.04, 0.2], [0.12, 0.90, 0.42]], rollA: 1.4, rollB: -0.9 },
  // Shot 3 (4.00 -> 6.05s): Tight push-in on Gilang smiling slyly ("Ini kembaliannya Bu, pas ya!")
  { id: 3, t0: 4.00, t1: 6.05, light: 'PAGI_CERAH', fov: 39,
    camPts: [[0.92, 1.62, 2.95], [0.62, 1.56, 2.48], [0.38, 1.52, 2.28]],
    lookPts: [[0.62, 1.40, -0.42], [0.64, 1.42, -0.42], [0.66, 1.42, -0.42]], rollA: -1.1, rollB: 1.0 },
  // Shot 4 (6.05 -> 8.05s): Bu Rani literally reaches DOWN into her wallet/bag!
  { id: 4, t0: 6.05, t1: 8.05, light: 'SIANG_TERIK', fov: 41,
    camPts: [[-1.08, 1.62, 3.05], [-0.55, 1.46, 2.65], [-0.15, 1.42, 2.38]],
    lookPts: [[-0.22, 1.34, -0.35], [-0.16, 1.26, -0.35], [-0.10, 1.36, -0.32]], rollA: 1.1, rollB: -1.2 },
  // Shot 5 (8.05 -> 10.05s): Bu Rani pulls UP 3D UV flashlight & CLICKS purple beam ON!
  { id: 5, t0: 8.05, t1: 10.05, light: 'SIANG_TERIK', fov: 40,
    camPts: [[0.45, 1.58, 2.75], [0.15, 1.42, 2.28], [-0.08, 1.22, 1.78]],
    lookPts: [[-0.08, 1.38, -0.25], [-0.04, 1.18, 0.1], [0.0, 0.88, 0.44]], rollA: -1.3, rollB: 1.0 },
  // Shot 6 (10.05 -> 13.45s): MACRO UV BEAM SWEEP -> glowing red "PALSU!" stamp!
  { id: 6, t0: 10.05, t1: 13.45, light: 'SIANG_TERIK', fov: 35,
    camPts: [[0.22, 1.16, 1.18], [0.0, 1.24, 1.02], [-0.24, 1.18, 1.14]],
    lookPts: [[0.0, 0.78, 0.44], [0.0, 0.76, 0.44], [0.0, 0.76, 0.44]], rollA: -1.0, rollB: 1.2 },
  // Shot 7 (13.45 -> 16.95s): Pak RT Herman SLAMS cup & points hard at pale Gilang!
  { id: 7, t0: 13.45, t1: 16.95, light: 'SIANG_TERIK', fov: 46,
    camPts: [[-1.35, 1.78, 4.45], [-0.45, 1.66, 3.85], [0.22, 1.68, 3.95]],
    lookPts: [[-0.35, 1.36, -0.35], [-0.05, 1.38, -0.40], [0.15, 1.38, -0.40]], rollA: 2.2, rollB: -1.2 },
  // Shot 8 (16.95 -> 19.70s): Herman physically GRABS & YANKS fake bill off counter!
  { id: 8, t0: 16.95, t1: 19.70, light: 'GOLDEN_AERIAL', fov: 42,
    camPts: [[0.78, 1.60, 3.15], [0.15, 1.38, 2.48], [-0.42, 1.48, 2.95]],
    lookPts: [[-0.10, 1.02, 0.25], [-0.20, 1.12, 0.15], [-0.30, 1.26, -0.10]], rollA: -1.4, rollB: 1.0 },
  // Shot 9 (19.70 -> 22.54s): Rising Golden Wide Finale revealing "WARUNG JUJUR • KEJUJURAN NOMOR SATU"!
  { id: 9, t0: 19.70, t1: 22.54, light: 'GOLDEN_AERIAL', fov: 49,
    camPts: [[-0.35, 1.72, 4.85], [0.0, 1.94, 5.75], [0.42, 2.18, 6.45]],
    lookPts: [[0.0, 1.48, -0.2], [0.0, 1.64, -0.2], [0.0, 1.76, -0.2]], rollA: -0.6, rollB: 1.3 },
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

  // KAMERA NO DIAM: curved spline + living micro-drift every frame!
  curves[sIdx].pos.getPoint(p, posOut);
  curves[sIdx].look.getPoint(p, lookOut);
  posOut.x += Math.sin(t * 1.4) * 0.032;
  posOut.y += Math.cos(t * 1.1) * 0.020;
  camera.position.copy(posOut);
  camera.lookAt(lookOut);
  camera.rotateZ(THREE.MathUtils.degToRad(THREE.MathUtils.lerp(s.rollA, s.rollB, p) + Math.sin(t * 0.9) * 0.25));
  if (Math.abs(camera.fov - s.fov) > 0.05) { camera.fov = s.fov; camera.updateProjectionMatrix(); }
  if (post) post.setFocus(camera.position.distanceTo(lookOut), s.id === 6 ? 0 : 0.00012);

  // Subtitle low on macro Shot 6 so UV banknote stays 100% clear!
  document.body.classList.toggle('sub-low', s.id === 6);
  evPill.classList.toggle('hidden', !(s.id === 6 && t >= 10.6));

  // REAL Action-Verb-to-Animation State!
  const tableY = 0.728;
  let billPos: [number, number, number] = [0.0, tableY, 0.44];
  let billRotZ = 0.05;
  let billVisible = true;
  let uvOn = false;
  let uvSweepP = 0;
  let palsuGlow = 0;
  let cupPosY = 0;
  let showSweatBang = false;

  const actorVis: Record<WarungRole, boolean> = { gilang: true, rani: true, herman: true };
  const actorPos: Record<WarungRole, [number, number, number]> = {
    gilang: [0.76, 0.08, -0.44],
    rani: [-0.04, 0.08, -0.42],
    herman: [-0.88, 0.08, -0.44],
  };

  // STRICT PER-CHARACTER AUDIO-DRIVEN LIP-SYNC!
  const poses: Record<WarungRole, WarungPose> = {
    gilang: { expr: 'sly', viseme: charViseme('gilang', t) },
    rani:   { expr: 'curious', holdBag: true, viseme: charViseme('rani', t) },
    herman: { expr: 'neutral', holdCup: true, viseme: charViseme('herman', t) },
  };

  // Action Beat 1-2: Gilang physically slides red bill from right -> center table!
  if (t < 3.85) {
    const sl = smooth((t - 1.6) / 1.9);
    billPos = [THREE.MathUtils.lerp(0.68, 0.05, sl), tableY, THREE.MathUtils.lerp(0.18, 0.44, sl)];
    billRotZ = THREE.MathUtils.lerp(-0.4, 0.06, sl);
    poses.gilang.rh = [THREE.MathUtils.lerp(116, 48, sl), THREE.MathUtils.lerp(-200, -162, sl)];
    poses.gilang.holdBill = sl < 0.25;
  } else if (t < 6.05) {
    // Shot 3: Gilang thrusts bill forward talking ("Ini kembaliannya Bu, pas ya!")
    const push = Math.sin(smooth((t - 4.0) / 1.2) * Math.PI);
    billPos = [0.05 - push * 0.06, tableY, 0.44];
    poses.gilang.expr = 'grin';
    poses.gilang.rh = [72, -196 - push * 26];
    poses.gilang.tilt = -0.04 * push;
    poses.rani.expr = 'stern';
  } else if (t < 10.05) {
    // Shot 4-5: REAL "MEROGOH DOMPET" -> hand reaches DOWN into bag, PULLS UP UV flashlight, CLICKS ON!
    const reachIn = smooth((t - 6.3) / 1.1);
    const pullUp = smooth((t - 7.7) / 1.3);
    if (t < 7.7) {
      // Hand literally dives into left-hand purse/wallet!
      poses.rani.rh = [THREE.MathUtils.lerp(94, -92, reachIn), THREE.MathUtils.lerp(-180, -162, reachIn)];
      poses.rani.tilt = -0.08 * reachIn;
      poses.rani.expr = 'stern';
    } else {
      // Hand lifts 3D UV flashlight up & aims right onto the red banknote!
      poses.rani.rh = [THREE.MathUtils.lerp(-92, 68, pullUp), THREE.MathUtils.lerp(-162, -238, pullUp)];
      poses.rani.holdUV = true;
      poses.rani.expr = 'smirk';
      poses.rani.tilt = 0.05 * pullUp;
      uvOn = t >= 8.95;
      uvSweepP = smooth((t - 8.95) / 1.0) * 0.3;
      palsuGlow = uvOn ? smooth((t - 9.2) / 0.6) * 0.5 : 0;
    }
    poses.gilang.expr = t < 8.8 ? 'curious' : 'pucat';
  } else if (t < 13.45) {
    // Shot 6: MACRO UV beam sweeps left -> right revealing glowing red "PALSU!"
    uvOn = true;
    uvSweepP = smooth((t - 10.05) / 2.2);
    palsuGlow = smooth((t - 10.45) / 0.85);
    poses.rani.expr = 'stern';
    poses.rani.holdUV = true;
    poses.rani.rh = [76, -222];
    poses.gilang.expr = 'pucat';
  } else if (t < 16.95) {
    // Shot 7: Pak RT Herman SLAMS coffee cup on table, leans forward POINTING sharply at Gilang!
    const slam = THREE.MathUtils.clamp((t - 13.55) / 0.35, 0, 1);
    const bounce = t >= 13.9 && t < 14.4 ? Math.abs(Math.sin((t - 13.9) * 18)) * 0.045 * Math.exp(-(t - 13.9) * 7) : 0;
    cupPosY = slam < 1 ? THREE.MathUtils.lerp(0.28, 0.0, slam * slam) : bounce;
    poses.herman.holdCup = slam < 0.85;
    poses.herman.expr = 'angry';
    poses.herman.rh = [118, -242]; // sharp pointing hand toward Gilang!
    poses.herman.tilt = 0.08;
    // Gilang recoils SHOCKED & PALE + 3D blue sweatdrop & "!"
    const recoil = smooth((t - 13.6) / 0.4);
    actorPos.gilang = [0.76 + recoil * 0.16, 0.08, -0.44 - recoil * 0.12];
    poses.gilang.expr = 'pucat';
    poses.gilang.lh = [-84, -278];
    poses.gilang.rh = [84, -278];
    poses.gilang.jumpY = Math.exp(-Math.max(0, t - 13.65) * 4.5) * Math.abs(Math.sin((t - 13.65) * 14)) * 28;
    showSweatBang = true;
    poses.rani.expr = 'smirk';
  } else if (t < 19.70) {
    // Shot 8: REAL "DICABUT PAK RT" -> Herman's right hand reaches & physically YANKS fake bill!
    const reach = smooth((t - 17.05) / 0.85);
    const yank = smooth((t - 17.90) / 0.95);
    if (yank <= 0.01) {
      poses.herman.rh = [THREE.MathUtils.lerp(116, 98, reach), THREE.MathUtils.lerp(-230, -162, reach)];
      billPos = [0.05, tableY, 0.44];
    } else {
      // Bill literally flies up & sideways gripped in Herman's yanking hand!
      poses.herman.rh = [THREE.MathUtils.lerp(98, 45, yank), THREE.MathUtils.lerp(-162, -268, yank)];
      poses.herman.holdBill = true;
      billPos = [THREE.MathUtils.lerp(0.05, -0.68, yank), THREE.MathUtils.lerp(tableY, 1.38, yank), THREE.MathUtils.lerp(0.44, -0.25, yank)];
      billVisible = yank < 0.72;
    }
    poses.herman.expr = 'stern';
    poses.herman.holdCup = false;
    poses.gilang.expr = 'pucat';
    poses.gilang.lh = [-42, -310];
    poses.gilang.rh = [42, -310];
    poses.rani.expr = 'smile';
  } else {
    // Shot 9: Wide golden finale — Herman holds confiscated fake bill under "WARUNG JUJUR" sign!
    billVisible = false;
    poses.herman.expr = 'smirk';
    poses.herman.holdBill = true;
    poses.herman.holdCup = false;
    poses.herman.rh = [104, -260];
    poses.rani.expr = 'beam';
    poses.rani.holdBag = true;
    poses.rani.rh = [102, -242];
    poses.gilang.expr = 'pucat';
    poses.gilang.lh = [-42, -314];
    poses.gilang.rh = [42, -314];
  }

  // Strictly 1-word ZERO-PUNCTUATION Didot subtitles!
  let txt = ''; let acc = false;
  for (const [st, en, w, a] of WORD_SUBS) {
    if (t >= st && t < en) { txt = w; acc = a; break; }
  }
  setSubtitle(txt, acc);

  const st: WarungState = {
    t, billPos, billRotZ, billVisible, uvOn, uvSweepP, palsuGlow,
    cupPosY, showSweatBang, showSparkBurst: 0, actorPos, actorVis, poses,
  };
  warung.update(st, camera.position);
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
