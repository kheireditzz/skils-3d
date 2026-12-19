/**
 * SKILS 3D — "Kenapa Timbangan Durian Ini Selalu Lebih Berat 4 Ons"
 * Synced 1:1 to projects/timbangan-durian/audio/voice_clean.wav (21.69s speech -> 21.85s master)
 * 6 Locked Shots with continuous camera glides, 3D-only FX, & plump 2D characters.
 */
import './style.css';
import * as THREE from 'three';
import { applyLightingPreset, type LightPresetName } from './templates/indonesian-world';
import { createPostPipeline } from './templates/post-pipeline';
import type { DurianRole, PlumpPoseOpts } from './templates/plump-rig';
import { buildLapakDurianScene, type DurianTimelineState } from './scenes/durian-scene';

const LOOP_DUR = 21.85;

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

const camera = new THREE.PerspectiveCamera(42, 9 / 16, 0.08, 360);
const scene = new THREE.Scene();

const durian = buildLapakDurianScene();
scene.add(durian.group);

let activeLight: LightPresetName | null = null;
let lightRefs: { sun: THREE.DirectionalLight; sky: THREE.Mesh } | null = null;

function rebuildLight(name: LightPresetName) {
  if (activeLight === name) return;
  if (lightRefs) {
    scene.remove(lightRefs.sun);
    scene.remove(lightRefs.sky);
  }
  scene.children
    .filter((o) => o instanceof THREE.HemisphereLight)
    .forEach((o) => scene.remove(o));
  activeLight = name;
  lightRefs = applyLightingPreset(scene, name, 18);
}
rebuildLight('GOLDEN_AERIAL');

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

canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
});

// UI elements
const evPill = document.getElementById('evidence-pill')!;
const subEl = document.getElementById('subtitle-text')!;
const btnPlay = document.getElementById('btn-play')!;
const playLabel = document.getElementById('play-label')!;
const btnSnap = document.getElementById('btn-snap')!;
const hudToggle = document.getElementById('hud-toggle')!;
const hud = document.getElementById('hud')!;
const timelineFill = document.getElementById('timeline-fill')!;

// Subtitle cues locked directly to silence-detected phrases in voice_clean.wav
const SUBTITLES: Array<[number, string, boolean?]> = [
  [0.0, 'Durian sekecil ini', false],
  [1.15, 'kok jarumnya', false],
  [1.95, 'langsung loncat', false],
  [2.55, '2,4 KILO?!', true],
  [3.36, '', false],
  [3.80, 'Semua ketawa:', false],
  [4.78, '“Ah, perasaannya', false],
  [5.55, 'Ibu aja!”', false],
  [6.30, '', false],
  [6.80, 'Bu Ningsih tenang…', false],
  [7.70, 'lalu ngeluarin', false],
  [8.95, 'KUNCI BESI', true],
  [9.91, '', false],
  [10.35, 'Begitu ditempel', false],
  [11.10, 'di bawah piringan—', false],
  [12.09, 'NEMPEL!', true],
  [12.76, 'MAGNET +4 ONS!', true],
  [13.96, '', false],
  [14.43, 'Lapak hening,', false],
  [15.42, 'Bang Hendra beku', false],
  [16.19, 'keringat dingin.', false],
  [17.02, '', false],
  [17.60, 'Tepat di bawah papan:', false],
  [19.12, 'TIMBANGAN JUJUR', true],
  [20.20, 'SEJAK 1998!', true],
  [21.49, '', false],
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

// Smooth cubic ease helpers
const smooth = (x: number) => {
  const c = THREE.MathUtils.clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
};

function springNeedle(t: number, tStart: number, targetKg: number, fromKg = 0.0): number {
  const dt = t - tStart;
  if (dt <= 0) return fromKg;
  const overshoot = Math.exp(-5.2 * dt) * Math.sin(19.0 * dt);
  return targetKg + (fromKg - targetKg) * Math.exp(-7.5 * dt) + overshoot * 0.42;
}

const lookVec = new THREE.Vector3();

// Shot schedule synced to exact natural voice pauses
interface ShotSpec {
  id: number;
  t0: number;
  t1: number;
  light: LightPresetName;
  posA: [number, number, number];
  posB: [number, number, number];
  lookA: [number, number, number];
  lookB: [number, number, number];
  fov: number;
  rollA: number;
  rollB: number;
  dof: number;
}

const SHOTS: ShotSpec[] = [
  // Shot 1 — HOOK (0.00 → 3.60s): close on scale & durian -> pull back revealing Hendra sly
  {
    id: 1,
    t0: 0.0,
    t1: 3.60,
    light: 'GOLDEN_AERIAL',
    posA: [0.06, 1.24, 1.98],
    posB: [0.18, 1.50, 3.62],
    lookA: [0.04, 1.15, 0.25],
    lookB: [0.12, 1.32, -0.18],
    fov: 42,
    rollA: 2.2,
    rollB: 0.6,
    dof: 0.00014,
  },
  // Shot 2 — LEAN (3.60 → 6.60s): 3-shot tight 9:16 orbit (Slamet, Ningsih, Hendra)
  {
    id: 2,
    t0: 3.60,
    t1: 6.60,
    light: 'GOLDEN_AERIAL',
    posA: [-0.52, 1.48, 4.78],
    posB: [0.46, 1.50, 4.58],
    lookA: [0.0, 1.32, -0.40],
    lookB: [0.0, 1.34, -0.40],
    fov: 46,
    rollA: -0.9,
    rollB: 0.9,
    dof: 0.00012,
  },
  // Shot 3 — SNAPBACK (6.60 → 10.12s): tight push-in CU on Bu Ningsih raising shiny iron key
  {
    id: 3,
    t0: 6.60,
    t1: 10.12,
    light: 'DAY_CLEAR',
    posA: [-0.06, 1.48, 2.98],
    posB: [0.08, 1.46, 2.40],
    lookA: [0.04, 1.40, -0.36],
    lookB: [0.08, 1.42, -0.36],
    fov: 38,
    rollA: 0.0,
    rollB: -1.4,
    dof: 0.00022,
  },
  // Shot 4 — PROOF MACRO (10.12 → 14.20s): unobstructed low-angle view under pan -> magnet snap!
  {
    id: 4,
    t0: 10.12,
    t1: 14.20,
    light: 'DAY_CLEAR',
    posA: [0.48, 1.09, 1.18],
    posB: [0.24, 1.14, 0.98],
    lookA: [0.0, 1.18, 0.34],
    lookB: [0.0, 1.20, 0.34],
    fov: 36,
    rollA: -0.9,
    rollB: 0.8,
    dof: 0.0,
  },
  // Shot 5 — FLIP (14.20 → 17.35s): whip pan -> Slamet shock, Hendra frozen sweatdrop, Arif angry
  {
    id: 5,
    t0: 14.20,
    t1: 17.35,
    light: 'DAY_CLEAR',
    posA: [-0.36, 1.50, 4.72],
    posB: [0.04, 1.48, 4.18],
    lookA: [0.0, 1.36, -0.44],
    lookB: [0.02, 1.38, -0.44],
    fov: 45,
    rollA: 2.0,
    rollB: 0.4,
    dof: 0.00016,
  },
  // Shot 6 — CLOSING (17.35 → 21.85s): wide golden reveal under "TIMBANGAN JUJUR SEJAK 1998"
  {
    id: 6,
    t0: 17.35,
    t1: 21.85,
    light: 'GOLDEN_AERIAL',
    posA: [0.0, 1.62, 5.15],
    posB: [0.0, 1.76, 6.45],
    lookA: [0.0, 1.48, -0.35],
    lookB: [0.0, 1.62, -0.35],
    fov: 49,
    rollA: 0.0,
    rollB: 1.2,
    dof: 0.00008,
  },
];

function applyTimelineAt(tRaw: number) {
  const t = THREE.MathUtils.clamp(tRaw, 0, LOOP_DUR);
  timelineFill.style.width = `${(t / LOOP_DUR) * 100}%`;

  const shot = SHOTS.find((s) => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
  rebuildLight(shot.light);

  const p = smooth((t - shot.t0) / Math.max(0.01, shot.t1 - shot.t0));
  camera.position.set(
    THREE.MathUtils.lerp(shot.posA[0], shot.posB[0], p),
    THREE.MathUtils.lerp(shot.posA[1], shot.posB[1], p),
    THREE.MathUtils.lerp(shot.posA[2], shot.posB[2], p)
  );
  lookVec.set(
    THREE.MathUtils.lerp(shot.lookA[0], shot.lookB[0], p),
    THREE.MathUtils.lerp(shot.lookA[1], shot.lookB[1], p),
    THREE.MathUtils.lerp(shot.lookA[2], shot.lookB[2], p)
  );
  camera.lookAt(lookVec);

  // Subtle camera roll per storyboard
  const rollDeg = THREE.MathUtils.lerp(shot.rollA, shot.rollB, p);
  camera.rotateZ(THREE.MathUtils.degToRad(rollDeg));

  if (Math.abs(camera.fov - shot.fov) > 0.05) {
    camera.fov = shot.fov;
    camera.updateProjectionMatrix();
  }
  setFocus(camera.position.distanceTo(lookVec), shot.dof);

  // Highlight active shot button in HUD
  document.querySelectorAll('#shot-seg button').forEach((b, idx) => {
    b.classList.toggle('active', idx + 1 === shot.id);
  });

  // Compute exact 3D scene & character acting state per shot
  let needleKg = 2.4;
  let showMacroFX = false;
  let keyAttachP = 0;
  let snapBurstP = 0;
  let showKeyGlint = false;
  let showSeal = false;
  let showSweatBang = false;
  let activeActors: DurianRole[] = [];
  const poses: Record<DurianRole, PlumpPoseOpts> = {
    hendra: { expr: 'neutral' },
    ningsih: { expr: 'neutral' },
    slamet: { expr: 'neutral' },
    arif: { expr: 'neutral' },
  };

  const talkWave = (t0: number, t1: number) =>
    t >= t0 && t <= t1 ? 0.5 + 0.4 * Math.abs(Math.sin(t * 16.5)) : 0;

  if (shot.id === 1) {
    needleKg = t < 1.95 ? 0.15 + Math.sin(t * 4) * 0.04 : springNeedle(t, 1.95, 2.4, 0.15);
    activeActors = ['hendra'];
    poses.hendra = {
      expr: 'sly',
      lh: [-96, -166],
      rh: [98, -238],
      propDurian: true,
    };
  } else if (shot.id === 2) {
    needleKg = 2.4;
    activeActors = ['slamet', 'ningsih', 'hendra'];
    poses.slamet = {
      expr: 'laugh',
      lh: [-102, -168],
      rh: [112, -230],
      talk: talkWave(4.78, 6.28),
    };
    poses.ningsih = { expr: 'stern', lh: [-78, -196], rh: [78, -196] };
    poses.hendra = { expr: 'grin', lh: [-102, -172], rh: [94, -184] };
  } else if (shot.id === 3) {
    needleKg = 2.4;
    activeActors = ['ningsih'];
    const raise = smooth((t - 8.15) / 0.85);
    poses.ningsih = {
      expr: t < 8.1 ? 'stern' : 'smirk',
      lh: [-98, -176],
      rh: [108, THREE.MathUtils.lerp(-180, -296, raise)],
      propKey: raise > 0.25,
    };
    showKeyGlint = t >= 9.05;
  } else if (shot.id === 4) {
    showMacroFX = true;
    keyAttachP = smooth((t - 10.65) / 1.40);
    if (t >= 12.05) {
      snapBurstP = THREE.MathUtils.clamp((t - 12.05) / 0.72, 0, 1);
      // Slight shake on needle when key clanks onto magnet
      needleKg = springNeedle(t, 12.05, 2.4, 2.18);
    } else {
      needleKg = 2.4;
    }
    activeActors = [];
  } else if (shot.id === 5) {
    needleKg = 2.4;
    activeActors = ['slamet', 'hendra', 'arif'];
    showSweatBang = true;
    poses.slamet = { expr: 'shock', lh: [-106, -292], rh: [108, -288] };
    poses.hendra = { expr: 'nervous', lh: [-88, -188], rh: [88, -188] };
    poses.arif = { expr: 'angry', lh: [-102, -198], rh: [112, -238], propClipboard: true };
  } else if (shot.id === 6) {
    needleKg = springNeedle(t, 17.45, 2.0, 2.4);
    showSeal = true;
    activeActors = ['hendra', 'ningsih', 'arif', 'slamet'];
    poses.hendra = { expr: 'nervous', lh: [-42, -310], rh: [42, -310] };
    poses.ningsih = { expr: 'beam', lh: [-96, -172], rh: [104, -226], propDurian: true };
    poses.arif = { expr: 'smirk', lh: [-98, -210], rh: [106, -192], propClipboard: true };
    poses.slamet = {
      expr: 'grin',
      lh: [-106, -280 + Math.sin(t * 7) * 14],
      rh: [102, -174],
    };
  }

  // Show compact evidence pill ONLY during Shot 4 reveal (after key snaps onto magnet!)
  evPill.classList.toggle('hidden', !(shot.id === 4 && t >= 11.95 && t <= 14.15));

  // Subtitle lookup
  let curText = '';
  let curAcc = false;
  for (const [st, txt, acc] of SUBTITLES) {
    if (t >= st) {
      curText = txt;
      curAcc = Boolean(acc);
    }
  }
  setSubtitle(curText, curAcc);

  const state: DurianTimelineState = {
    t,
    shotId: shot.id,
    needleKg,
    showMacroFX,
    keyAttachP,
    snapBurstP,
    showKeyGlint,
    showSeal,
    showSweatBang,
    activeActors,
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

// Controls
let isPlaying = true;
let elapsed = 0;
let externalCaptureMode = false;

hudToggle.addEventListener('click', () => hud.classList.toggle('open'));
btnPlay.addEventListener('click', () => {
  isPlaying = !isPlaying;
  playLabel.textContent = isPlaying ? 'Pause' : 'Play';
});
document.querySelectorAll('#shot-seg button').forEach((btn) => {
  btn.addEventListener('click', () => {
    elapsed = Number((btn as HTMLElement).dataset.t || 0);
    applyTimelineAt(elapsed);
    renderFrame();
  });
});
btnSnap.addEventListener('click', () => {
  renderFrame();
  const a = document.createElement('a');
  a.download = `timbangan-durian-${elapsed.toFixed(1)}s.png`;
  a.href = canvas.toDataURL('image/png');
  a.click();
});

// Deterministic render handle for Playwright / Cloud CI
declare global {
  interface Window {
    __SKILS3D__?: {
      renderAt: (t: number, hideHud?: boolean) => void;
      duration: number;
    };
  }
}
window.__SKILS3D__ = {
  duration: LOOP_DUR,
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
