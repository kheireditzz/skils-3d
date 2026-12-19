/**
 * SKILS 3D — "Kenapa Timbangan Durian Ini Selalu Lebih Berat 4 Ons" (v2 Full 2-Minute Edition)
 * Fixes from v1 QA + Zero-Robot Human Movement + RTX-Like Reflections + Bright Pagi/Siang/Golden
 */
import * as THREE from 'three';
import {
  createPlumpCharacter,
  type DurianRole,
  type PlumpCharHandle,
  type PlumpExpr,
  type PlumpPoseOpts,
} from '../templates/plump-rig';
import { createSignboardMesh } from '../templates/indonesian-world';
import {
  createAsphaltTexture,
  createAwningTexture,
  createRollingDoorTextures,
  createSlattedWoodTextures,
  createWeatheredConcreteTextures,
} from '../textures';

export interface DurianV2State {
  t: number;
  needleKg: number;
  showClothCover: boolean; // Beat 1-6 cloth under pan, peels away Beat 7!
  clothPeelP: number;      // 0 = closed, 1 = pulled right & gone
  magnetRemoved: boolean;  // Beat 11+: black magnet detached & lowered
  showMacroFX: boolean;
  keyAttachP: number;      // 0 = below right, 1 = snapped to magnet
  snapBurstP: number;      // 0..1 spark/ring burst
  showKeyGlint: boolean;
  showSeal: boolean;       // Beat 11+: official DITERA ULANG sticker
  showSweatBang: boolean;  // Beat 9: glossy 3D sweatdrop + "!"
  showConfetti: boolean;   // Beat 12: joyful subtle golden sparkle particles
  actorVisible: Record<DurianRole, boolean>;
  actorPos: Record<DurianRole, [number, number, number]>;
  poses: Record<DurianRole, PlumpPoseOpts>;
}

export interface DurianSceneHandle {
  group: THREE.Group;
  update: (state: DurianV2State, camPos: THREE.Vector3) => void;
  dispose: () => void;
}

// ──────────────────── High-Res Procedural Textures ────────────────────

function createDialTexture(): THREE.CanvasTexture {
  const S = 1024;
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const g = cv.getContext('2d')!;
  const cx = S / 2;
  const cy = S / 2;

  const bg = g.createRadialGradient(cx, cy - 80, 40, cx, cy, 490);
  bg.addColorStop(0, '#FFFDF7');
  bg.addColorStop(0.84, '#F1E9D6');
  bg.addColorStop(1, '#CFC1A2');
  g.fillStyle = bg;
  g.beginPath();
  g.arc(cx, cy, 500, 0, Math.PI * 2);
  g.fill();

  g.strokeStyle = '#1E5B40';
  g.lineWidth = 26;
  g.beginPath();
  g.arc(cx, cy, 476, 0, Math.PI * 2);
  g.stroke();

  g.strokeStyle = '#B89B62';
  g.lineWidth = 6;
  g.beginPath();
  g.arc(cx, cy, 444, 0, Math.PI * 2);
  g.stroke();

  const kgToRad = (kg: number) => -Math.PI * 0.5 + (kg / 5.0) * Math.PI * 2;
  // Red cheat zone arc (2.0 -> 2.5 kg)
  g.strokeStyle = 'rgba(218, 48, 36, 0.88)';
  g.lineWidth = 26;
  g.beginPath();
  g.arc(cx, cy, 378, kgToRad(2.0), kgToRad(2.5));
  g.stroke();

  for (let i = 0; i < 50; i++) {
    const kg = i * 0.1;
    const a = kgToRad(kg);
    const isMajor = i % 10 === 0;
    const isHalf = i % 5 === 0 && !isMajor;
    const rOuter = 420;
    const rInner = isMajor ? 344 : isHalf ? 366 : 386;
    g.strokeStyle = i >= 20 && i <= 25 ? '#C42B1E' : '#1E2421';
    g.lineWidth = isMajor ? 14 : isHalf ? 8 : 4;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * rInner, cy + Math.sin(a) * rInner);
    g.lineTo(cx + Math.cos(a) * rOuter, cy + Math.sin(a) * rOuter);
    g.stroke();

    if (isMajor) {
      const rn = 288;
      g.fillStyle = '#1B201E';
      g.font = '900 84px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(i / 10), cx + Math.cos(a) * rn, cy + Math.sin(a) * rn + 4);
    }
  }

  g.fillStyle = '#1F5C41';
  g.font = '900 38px sans-serif';
  g.textAlign = 'center';
  g.fillText('KG', cx, cy - 118);

  g.fillStyle = '#C42B1E';
  g.font = '800 30px sans-serif';
  g.fillText('KAP. 5 KG', cx, cy + 128);

  g.fillStyle = '#534A3C';
  g.font = '700 24px sans-serif';
  g.fillText('TIMBANGAN DUDUK', cx, cy + 168);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createBambooWeaveTexture(): THREE.CanvasTexture {
  const S = 512;
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#6B4E2A';
  g.fillRect(0, 0, S, S);
  const step = 32;
  for (let y = 0; y < S; y += step) {
    for (let x = 0; x < S; x += step) {
      const even = ((x / step + y / step) & 1) === 0;
      g.fillStyle = even ? '#C99E5C' : '#AE8244';
      g.fillRect(x + 2, y + 2, step - 4, step - 4);
      g.fillStyle = even ? 'rgba(255,244,210,0.32)' : 'rgba(40,24,8,0.22)';
      g.fillRect(x + 2, y + 2, step - 4, 8);
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSealStickerTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 256;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#FBF9F4';
  g.fillRect(0, 0, 512, 256);
  g.strokeStyle = '#C92A2A';
  g.lineWidth = 18;
  g.strokeRect(14, 14, 484, 228);
  g.fillStyle = '#C92A2A';
  g.fillRect(14, 14, 484, 72);
  g.fillStyle = '#FFFFFF';
  g.font = '900 38px sans-serif';
  g.textAlign = 'center';
  g.fillText('METROLOGI RESMI', 256, 63);
  g.fillStyle = '#C92A2A';
  g.font = '900 58px sans-serif';
  g.fillText('DITERA ULANG', 256, 162);
  g.fillStyle = '#333840';
  g.font = '800 28px sans-serif';
  g.fillText('TAHUN 2026 • SEGEL', 256, 214);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSidewalkTexture(): THREE.CanvasTexture {
  const S = 512;
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#C0B9AD';
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const r = 1 + Math.random() * 4;
    g.fillStyle = i % 2 === 0 ? 'rgba(65,62,56,0.14)' : 'rgba(248,244,236,0.18)';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = 'rgba(72,66,58,0.42)';
  g.lineWidth = 4;
  for (let k = 0; k <= S; k += 128) {
    g.beginPath();
    g.moveTo(k, 0);
    g.lineTo(k, S);
    g.stroke();
    g.beginPath();
    g.moveTo(0, k);
    g.lineTo(S, k);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createZincRoofTexture(): THREE.CanvasTexture {
  const S = 512;
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#8996A3';
  g.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 24) {
    const grad = g.createLinearGradient(x, 0, x + 24, 0);
    grad.addColorStop(0, '#626F7C');
    grad.addColorStop(0.45, '#B2BDC8');
    grad.addColorStop(1, '#626F7C');
    g.fillStyle = grad;
    g.fillRect(x, 0, 24, S);
  }
  for (let i = 0; i < 32; i++) {
    g.fillStyle = `rgba(148, 78, 38, ${0.10 + Math.random() * 0.14})`;
    g.beginPath();
    g.ellipse(Math.random() * S, Math.random() * S, 18 + Math.random() * 30, 8 + Math.random() * 12, 0, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ──────────────────── Real-World 3D Prop Builders ────────────────────

function buildDurian(radius = 0.112, tintHex = '#8A9B3B'): THREE.Group {
  const grp = new THREE.Group();
  const bodyGeo = new THREE.SphereGeometry(radius, 18, 14);
  bodyGeo.scale(1.0, 1.18, 0.96);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: tintHex,
    roughness: 0.78,
    metalness: 0.05,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  grp.add(body);

  const count = 88;
  const thornGeo = new THREE.ConeGeometry(radius * 0.19, radius * 0.31, 4);
  thornGeo.translate(0, radius * 0.11, 0);
  const thornMat = new THREE.MeshStandardMaterial({
    color: '#B2B64E',
    roughness: 0.68,
    metalness: 0.06,
  });
  const thorns = new THREE.InstancedMesh(thornGeo, thornMat, count);
  thorns.castShadow = true;
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    const nx = Math.cos(theta) * r;
    const nz = Math.sin(theta) * r;
    const dir = new THREE.Vector3(nx, y, nz).normalize();
    dummy.position.set(nx * radius * 0.94, y * radius * 1.12, nz * radius * 0.90);
    dummy.quaternion.setFromUnitVectors(up, dir);
    const sc = 0.82 + ((i * 37) % 10) * 0.04;
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    thorns.setMatrixAt(i, dummy.matrix);
  }
  thorns.instanceMatrix.needsUpdate = true;
  grp.add(thorns);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.12, radius * 0.16, radius * 0.42, 7),
    new THREE.MeshStandardMaterial({ color: '#614828', roughness: 0.88 })
  );
  stem.position.set(0.01, radius * 1.24, 0);
  stem.rotation.z = -0.18;
  stem.castShadow = true;
  grp.add(stem);

  return grp;
}

function buildIronKey(): THREE.Group {
  const grp = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({
    color: '#E2E9F0',
    metalness: 0.95,
    roughness: 0.12,
    envMapIntensity: 1.65,
  });
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0068, 12, 22), metal);
  bow.position.set(0, -0.056, 0);
  bow.castShadow = true;
  grp.add(bow);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0058, 0.0058, 0.088, 14), metal);
  shaft.position.set(0, 0.004, 0);
  shaft.castShadow = true;
  grp.add(shaft);
  const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.009, 0.006), metal);
  tooth1.position.set(0.010, 0.036, 0);
  grp.add(tooth1);
  const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.006), metal);
  tooth2.position.set(0.008, 0.020, 0);
  grp.add(tooth2);
  return grp;
}

function buildBambooBasket(weaveTex: THREE.CanvasTexture, r = 0.27, h = 0.32): THREE.Group {
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    map: weaveTex,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.78, h, 18, 1, true), mat);
  wall.position.y = h / 2;
  wall.castShadow = true;
  wall.receiveShadow = true;
  grp.add(wall);
  const rimMat = new THREE.MeshStandardMaterial({ color: '#7D5728', roughness: 0.72 });
  const topRim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.016, 8, 22), rimMat);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.y = h;
  grp.add(topRim);
  const bot = new THREE.Mesh(new THREE.CircleGeometry(r * 0.78, 16), rimMat);
  bot.rotation.x = -Math.PI / 2;
  bot.position.y = 0.01;
  grp.add(bot);
  return grp;
}

function buildTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13 * scale, 0.21 * scale, 2.7 * scale, 8),
    new THREE.MeshStandardMaterial({ color: '#61452F', roughness: 0.9 })
  );
  trunk.position.y = 1.35 * scale;
  trunk.castShadow = true;
  g.add(trunk);
  const greens = ['#428231', '#539A3A', '#346927'];
  for (let i = 0; i < 4; i++) {
    const foliage = new THREE.Mesh(
      new THREE.DodecahedronGeometry((0.92 + (i % 2) * 0.26) * scale, 1),
      new THREE.MeshStandardMaterial({ color: greens[i % greens.length], roughness: 0.82 })
    );
    foliage.position.set(
      Math.sin(i * 2.2) * 0.48 * scale,
      (2.75 + (i % 2) * 0.46) * scale,
      Math.cos(i * 2.0) * 0.44 * scale
    );
    foliage.castShadow = true;
    g.add(foliage);
  }
  return g;
}

// Parked scooter silhouette far down the sidewalk for street realism!
function buildParkedMotor(colorHex = '#B8342A'): THREE.Group {
  const grp = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.55, roughness: 0.3, envMapIntensity: 1.25 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1F2124', roughness: 0.88 });
  for (const wx of [-0.42, 0.44]) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 8, 18), tireMat);
    tire.position.set(wx, 0.23, 0);
    tire.castShadow = true;
    grp.add(tire);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.34), bodyMat);
  deck.position.set(0, 0.44, 0);
  deck.castShadow = true;
  grp.add(deck);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.32), new THREE.MeshStandardMaterial({ color: '#222428', roughness: 0.72 }));
  seat.position.set(-0.08, 0.60, 0);
  grp.add(seat);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.46, 8), bodyMat);
  stem.position.set(0.36, 0.72, 0);
  stem.rotation.z = 0.2;
  grp.add(stem);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.56), new THREE.MeshStandardMaterial({ color: '#2B2F36' }));
  handle.position.set(0.31, 0.94, 0);
  grp.add(handle);
  return grp;
}

// ──────────────────── Main LapakDurian v2 World Builder ────────────────────

export function buildLapakDurianScene(): DurianSceneHandle {
  const group = new THREE.Group();

  const asphaltTex = createAsphaltTexture();
  asphaltTex.repeat.set(6, 3);
  const sidewalkTex = createSidewalkTexture();
  const wood = createSlattedWoodTextures();
  const awningTex = createAwningTexture('#C6432F', '#FAF7F0');
  const roofTex = createZincRoofTexture();
  const weaveTex = createBambooWeaveTexture();
  const dialTex = createDialTexture();
  const sealTex = createSealStickerTexture();
  const concrete = createWeatheredConcreteTextures('#E2DACE');
  const roll = createRollingDoorTextures();

  // ── 01 Kerangka: Bright Road, Curb, Sidewalk, Opposite Ruko Row ──
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 22),
    new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.76, metalness: 0.08, envMapIntensity: 0.75 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, 8.2);
  road.receiveShadow = true;
  group.add(road);

  const dashMat = new THREE.MeshStandardMaterial({ color: '#F5F1E8', roughness: 0.72 });
  for (let x = -16; x <= 16; x += 2.6) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.14), dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.012, 3.85);
    group.add(dash);
  }

  const sidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(40, 0.08, 7.8),
    new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.86 })
  );
  sidewalk.position.set(0, 0.04, -2.5);
  sidewalk.receiveShadow = true;
  group.add(sidewalk);

  const curbMatA = new THREE.MeshStandardMaterial({ color: '#F0ECE2', roughness: 0.82 });
  const curbMatB = new THREE.MeshStandardMaterial({ color: '#272A30', roughness: 0.84 });
  for (let i = -18; i <= 18; i++) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.11, 0.18), i % 2 === 0 ? curbMatA : curbMatB);
    curb.position.set(i * 0.96, 0.055, 1.38);
    curb.receiveShadow = true;
    group.add(curb);
  }

  // Opposite Shophouse Row (bright cheerful tropical Indonesian colors!)
  const rukoColors = ['#EAE0CE', '#D2E2EC', '#F2D9C9'];
  for (let u = -1; u <= 1; u++) {
    const rx = u * 4.95;
    const rz = -7.6;
    const ruko = new THREE.Group();
    ruko.position.set(rx, 0.08, rz);

    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 6.2, 4.2),
      new THREE.MeshStandardMaterial({
        color: rukoColors[u + 1],
        map: concrete,
        bumpMap: concrete,
        bumpScale: 0.018,
        roughness: 0.84,
      })
    );
    wall.position.y = 3.1;
    wall.castShadow = true;
    wall.receiveShadow = true;
    ruko.add(wall);

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(4.86, 0.42, 4.28),
      new THREE.MeshStandardMaterial({ color: '#8C8477', roughness: 0.92 })
    );
    plinth.position.y = 0.21;
    ruko.add(plinth);
    const cornice = new THREE.Mesh(
      new THREE.BoxGeometry(4.96, 0.24, 4.44),
      new THREE.MeshStandardMaterial({ color: '#7D7468', roughness: 0.82 })
    );
    cornice.position.y = 6.2;
    ruko.add(cornice);

    const shutter = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 2.55, 0.14),
      new THREE.MeshStandardMaterial({
        map: roll.map,
        bumpMap: roll.bumpMap,
        bumpScale: 0.03,
        metalness: 0.42,
        roughness: 0.48,
        envMapIntensity: 0.95,
      })
    );
    shutter.position.set(0, 1.32, 2.12);
    ruko.add(shutter);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(4.1, 0.08, 1.25),
      new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.72 })
    );
    awning.position.set(0, 2.86, 2.58);
    awning.rotation.x = 0.26;
    awning.castShadow = true;
    ruko.add(awning);

    // Reflective glass windows (PMREM sky reflections!)
    for (const wx of [-1.1, 1.1]) {
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 1.48, 0.12),
        new THREE.MeshStandardMaterial({ color: '#58412F', roughness: 0.72 })
      );
      frame.position.set(wx, 4.45, 2.11);
      ruko.add(frame);
      const glass = new THREE.Mesh(
        new THREE.PlaneGeometry(0.96, 1.26),
        new THREE.MeshPhysicalMaterial({
          color: '#3B668E',
          roughness: 0.08,
          metalness: 0.75,
          clearcoat: 1.0,
          envMapIntensity: 1.5,
        })
      );
      glass.position.set(wx, 4.45, 2.18);
      ruko.add(glass);
      const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.28, 0.05), new THREE.MeshStandardMaterial({ color: '#F5F2EC' }));
      mullV.position.set(wx, 4.45, 2.2);
      ruko.add(mullV);
      const mullH = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.05, 0.05), new THREE.MeshStandardMaterial({ color: '#F5F2EC' }));
      mullH.position.set(wx, 4.45, 2.2);
      ruko.add(mullH);
    }

    const ac = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.46, 0.28),
      new THREE.MeshStandardMaterial({ color: '#EEF0F2', roughness: 0.55 })
    );
    ac.position.set(1.9, 3.65, 2.24);
    ruko.add(ac);

    group.add(ruko);
  }

  // Flanking trees, parked scooters, electric utility pole & catenary wires
  const treeL = buildTree(1.25);
  treeL.position.set(-4.3, 0.08, -2.5);
  group.add(treeL);
  const treeR = buildTree(1.12);
  treeR.position.set(4.2, 0.08, -2.8);
  group.add(treeR);

  const motor1 = buildParkedMotor('#C2392B');
  motor1.position.set(-3.15, 0.08, -1.55);
  motor1.rotation.y = 0.28;
  group.add(motor1);
  const motor2 = buildParkedMotor('#2D6CA2');
  motor2.position.set(3.25, 0.08, -1.75);
  motor2.rotation.y = -0.35;
  group.add(motor2);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.11, 7.8, 10),
    new THREE.MeshStandardMaterial({ color: '#61666C', roughness: 0.68, metalness: 0.35 })
  );
  pole.position.set(2.95, 3.98, -1.65);
  pole.castShadow = true;
  group.add(pole);

  const wireMat = new THREE.MeshBasicMaterial({ color: '#1E2024' });
  for (let w = 0; w < 2; w++) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-10, 5.5 + w * 0.28, -2.2),
      new THREE.Vector3(-2.5, 5.0 + w * 0.25, -1.9),
      new THREE.Vector3(2.95, 5.55 + w * 0.28, -1.65),
      new THREE.Vector3(10, 5.15 + w * 0.26, -2.1),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.014, 5, false), wireMat));
  }

  // ── 02 Stall Canopy (FIX #1: Signboard mounted CLEARLY IN FRONT of roof edge!) ──
  const canopyGrp = new THREE.Group();
  canopyGrp.position.set(0, 0.08, -0.32);

  const postMat = new THREE.MeshStandardMaterial({ color: '#45515C', metalness: 0.55, roughness: 0.45, envMapIntensity: 1.0 });
  const postCoords: Array<[number, number]> = [
    [-1.72, -0.95],
    [1.72, -0.95],
    [-1.72, 0.98],
    [1.72, 0.98],
  ];
  for (const [px, pz] of postCoords) {
    const h = pz < 0 ? 2.76 : 2.56;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, h, 8), postMat);
    p.position.set(px, h / 2, pz);
    p.castShadow = true;
    canopyGrp.add(p);
  }

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(3.96, 0.06, 2.55),
    new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.54, metalness: 0.48, envMapIntensity: 1.15 })
  );
  roof.position.set(0, 2.68, 0.0);
  roof.rotation.x = 0.09;
  roof.castShadow = true;
  roof.receiveShadow = true;
  canopyGrp.add(roof);

  // Clean fascia behind signboard
  const fascia = new THREE.Mesh(
    new THREE.BoxGeometry(3.78, 0.11, 0.08),
    new THREE.MeshStandardMaterial({ color: '#78502C', roughness: 0.78 })
  );
  fascia.position.set(0, 2.50, 1.02);
  canopyGrp.add(fascia);

  // FIX #1: Signboard placed cleanly at z = 1.40, y = 2.34 (100% OUTSIDE roof edge, ZERO CLIPPING!)
  const signboard = createSignboardMesh({
    width: 2.58,
    height: 0.58,
    bgColor: '#16355C',
    borderColor: '#F0C75E',
    title: 'TIMBANGAN JUJUR',
    subtitle: 'SEJAK 1998 • DURIAN PILIHAN',
  });
  signboard.position.set(0, 2.34, 1.40);
  canopyGrp.add(signboard);

  // Support brackets holding signboard cleanly forward
  for (const bx of [-0.95, 0.95]) {
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.40), postMat);
    br.position.set(bx, 2.48, 1.20);
    canopyGrp.add(br);
  }

  // Hanging golden warm bulbs (gentle wind sway!)
  const bulbHandles: THREE.Group[] = [];
  const bulbGlowMat = new THREE.MeshStandardMaterial({
    color: '#FFF6D6',
    emissive: new THREE.Color('#FFBE55'),
    emissiveIntensity: 2.2,
    roughness: 0.18,
  });
  for (const bx of [-1.35, 0, 1.35]) {
    const bPivot = new THREE.Group();
    bPivot.position.set(bx, 2.46, 0.88);
    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.24, 6),
      new THREE.MeshBasicMaterial({ color: '#1E1D1C' })
    );
    cord.position.y = -0.12;
    bPivot.add(cord);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), bulbGlowMat);
    bulb.position.y = -0.25;
    bPivot.add(bulb);
    canopyGrp.add(bPivot);
    bulbHandles.push(bPivot);
  }
  const stallLight = new THREE.PointLight('#FFE2B0', 3.4, 8.8, 1.5);
  stallLight.position.set(0, 2.15, 0.95);
  canopyGrp.add(stallLight);

  group.add(canopyGrp);

  // ── Wooden Stall Table (FIX #2: Slightly lower tabletop @ y = 0.70 so ZERO faces occluded!) ──
  const tableGrp = new THREE.Group();
  tableGrp.position.set(0, 0.08, 0.28);

  const woodMat = new THREE.MeshStandardMaterial({
    map: wood.map,
    bumpMap: wood.bumpMap,
    bumpScale: 0.02,
    roughness: 0.78,
  });
  const tabletop = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.065, 0.78), woodMat);
  tabletop.position.y = 0.5875; // top surface = 0.08 + 0.62 = 0.70 m!
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  tableGrp.add(tabletop);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(2.20, 0.11, 0.64), new THREE.MeshStandardMaterial({ color: '#78502C', roughness: 0.85 }));
  apron.position.y = 0.50;
  tableGrp.add(apron);

  for (const [lx, lz] of [
    [-1.08, -0.29],
    [1.08, -0.29],
    [-1.08, 0.29],
    [1.08, 0.29],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.56, 0.082), woodMat);
    leg.position.set(lx, 0.28, lz);
    leg.castShadow = true;
    tableGrp.add(leg);
  }
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.032, 0.54), woodMat);
  shelf.position.y = 0.20;
  shelf.receiveShadow = true;
  tableGrp.add(shelf);

  // Bamboo durian baskets clutter
  const basketL = buildBambooBasket(weaveTex, 0.26, 0.32);
  basketL.position.set(-1.42, 0, 0.16);
  tableGrp.add(basketL);
  const bDur1 = buildDurian(0.11, '#849636');
  bDur1.position.set(-1.46, 0.32, 0.12);
  tableGrp.add(bDur1);
  const bDur2 = buildDurian(0.10, '#96A440');
  bDur2.position.set(-1.34, 0.35, 0.22);
  tableGrp.add(bDur2);

  const basketR = buildBambooBasket(weaveTex, 0.26, 0.32);
  basketR.position.set(1.42, 0, 0.18);
  tableGrp.add(basketR);
  const bDur3 = buildDurian(0.11, '#8C9D3A');
  bDur3.position.set(1.40, 0.33, 0.14);
  tableGrp.add(bDur3);

  const spareDur = buildDurian(0.10, '#92A03D');
  spareDur.position.set(-0.78, 0.72, 0.02);
  tableGrp.add(spareDur);
  const spareDur2 = buildDurian(0.095, '#7F8F34');
  spareDur2.position.set(0.78, 0.71, 0.04);
  tableGrp.add(spareDur2);

  const waterCup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.035, 0.105, 12),
    new THREE.MeshPhysicalMaterial({ color: '#E6F4FC', transparent: true, opacity: 0.76, roughness: 0.08, clearcoat: 1.0, envMapIntensity: 1.5 })
  );
  waterCup.position.set(0.96, 0.675, -0.18);
  tableGrp.add(waterCup);

  group.add(tableGrp);

  // ── HERO PROP: Classic Green Sitting Scale (y = 0.70 m, compact 0.88x so ALL faces shine clearly!) ──
  const scaleGrp = new THREE.Group();
  scaleGrp.position.set(0, 0.70, 0.36);
  scaleGrp.scale.setScalar(0.88);

  const greenBodyMat = new THREE.MeshStandardMaterial({
    color: '#2D7B59',
    metalness: 0.48,
    roughness: 0.30,
    envMapIntensity: 1.25,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: '#242A2F',
    metalness: 0.82,
    roughness: 0.28,
    envMapIntensity: 1.3,
  });
  const brushedSteelMat = new THREE.MeshStandardMaterial({
    color: '#DFE6ED',
    metalness: 0.90,
    roughness: 0.18,
    envMapIntensity: 1.55,
  });

  const sBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.24), greenBodyMat);
  sBase.position.y = 0.0275;
  sBase.castShadow = true;
  scaleGrp.add(sBase);

  const drumGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.14, 32);
  drumGeo.rotateX(Math.PI / 2);
  const drum = new THREE.Mesh(drumGeo, greenBodyMat);
  drum.position.set(0, 0.19, 0);
  drum.castShadow = true;
  scaleGrp.add(drum);

  const dialFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.132, 32),
    new THREE.MeshBasicMaterial({ map: dialTex })
  );
  dialFace.position.set(0, 0.19, 0.072);
  scaleGrp.add(dialFace);

  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, 0.19, 0.076);
  const needleBlade = new THREE.Mesh(
    new THREE.BoxGeometry(0.011, 0.112, 0.005),
    new THREE.MeshStandardMaterial({ color: '#D62828', roughness: 0.25 })
  );
  needleBlade.position.y = 0.044;
  needlePivot.add(needleBlade);
  const needleCap = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 12), darkMetalMat);
  needleCap.rotation.x = Math.PI / 2;
  needlePivot.add(needleCap);
  scaleGrp.add(needlePivot);

  const dialGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.134, 32),
    new THREE.MeshPhysicalMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.16,
      roughness: 0.06,
      metalness: 0.2,
      clearcoat: 1.0,
      envMapIntensity: 1.7,
    })
  );
  dialGlass.position.set(0, 0.19, 0.081);
  scaleGrp.add(dialGlass);

  const neckL = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.16, 10), brushedSteelMat);
  neckL.position.set(-0.07, 0.365, -0.02);
  scaleGrp.add(neckL);
  const neckR = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.16, 10), brushedSteelMat);
  neckR.position.set(0.07, 0.365, -0.02);
  scaleGrp.add(neckR);

  // Reflective stainless steel concave pan (LatheGeometry + RTX-like sky envMap!)
  const panProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.12, 0.0),
    new THREE.Vector2(0.20, 0.024),
    new THREE.Vector2(0.245, 0.055),
    new THREE.Vector2(0.252, 0.064),
    new THREE.Vector2(0.238, 0.066),
    new THREE.Vector2(0.188, 0.032),
    new THREE.Vector2(0.0, 0.008),
  ];
  const pan = new THREE.Mesh(new THREE.LatheGeometry(panProfile, 36), brushedSteelMat);
  pan.position.set(0, 0.435, 0);
  pan.castShadow = true;
  pan.receiveShadow = true;
  scaleGrp.add(pan);

  // Secret Cloth Curtain hiding the underside magnet until Beat 7!
  const clothCover = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.15, 0.11, 18, 1, true),
    new THREE.MeshStandardMaterial({ color: '#8F362C', roughness: 0.92, side: THREE.DoubleSide })
  );
  clothCover.position.set(0, 0.38, 0.0);
  scaleGrp.add(clothCover);

  // Removable Secret Black Neodymium Magnet Group
  const magnetGrp = new THREE.Group();
  magnetGrp.position.set(0, 0.422, 0.01);
  const magnet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, 0.028, 24),
    new THREE.MeshStandardMaterial({ color: '#171A1F', metalness: 0.78, roughness: 0.24, envMapIntensity: 1.3 })
  );
  magnet.castShadow = true;
  magnetGrp.add(magnet);
  const magnetRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.052, 0.0045, 8, 24),
    new THREE.MeshStandardMaterial({ color: '#E64239', emissive: '#9B1F1B', emissiveIntensity: 0.42 })
  );
  magnetRing.rotation.x = Math.PI / 2;
  magnetRing.position.y = -0.013;
  magnetGrp.add(magnetRing);
  scaleGrp.add(magnetGrp);

  const heroDurian = buildDurian(0.112, '#8F9F3C');
  heroDurian.position.set(0, 0.562, 0);
  scaleGrp.add(heroDurian);

  const sealMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.165, 0.085),
    new THREE.MeshBasicMaterial({ map: sealTex })
  );
  sealMesh.position.set(0.095, 0.062, 0.123);
  sealMesh.rotation.z = -0.06;
  sealMesh.visible = false;
  scaleGrp.add(sealMesh);

  const macroKey = buildIronKey();
  macroKey.visible = false;
  scaleGrp.add(macroKey);

  const shockRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.065, 0.0085, 10, 28),
    new THREE.MeshBasicMaterial({ color: '#FFE055', transparent: true, opacity: 0.92 })
  );
  shockRing.rotation.x = Math.PI / 2;
  shockRing.position.set(0, 0.402, 0.01);
  shockRing.visible = false;
  scaleGrp.add(shockRing);

  const sparkCount = 16;
  const sparkGeo = new THREE.OctahedronGeometry(0.015, 0);
  const sparkMat = new THREE.MeshBasicMaterial({ color: '#FFE577' });
  const sparks = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
  sparks.visible = false;
  scaleGrp.add(sparks);

  group.add(scaleGrp);

  // ── 3D FX: Key Glint Star, Sweatdrop + "!", Clouds, Dust, Confetti, Flies ──
  const glintGrp = new THREE.Group();
  const glintMat = new THREE.MeshBasicMaterial({ color: '#FFF7B0' });
  const gH = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), glintMat);
  gH.scale.set(2.2, 0.28, 0.28);
  const gV = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), glintMat);
  gV.scale.set(0.28, 2.2, 0.28);
  glintGrp.add(gH, gV);
  glintGrp.visible = false;
  group.add(glintGrp);

  const sweatGrp = new THREE.Group();
  const dropProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.036, 0.012),
    new THREE.Vector2(0.044, 0.046),
    new THREE.Vector2(0.025, 0.095),
    new THREE.Vector2(0.0, 0.135),
  ];
  const sweatMat = new THREE.MeshPhysicalMaterial({
    color: '#8CD8FF',
    emissive: '#3CA7E6',
    emissiveIntensity: 0.42,
    roughness: 0.08,
    clearcoat: 1.0,
    envMapIntensity: 1.6,
  });
  sweatGrp.add(new THREE.Mesh(new THREE.LatheGeometry(dropProfile, 14), sweatMat));
  sweatGrp.visible = false;
  group.add(sweatGrp);

  const bangGrp = new THREE.Group();
  const bangMat = new THREE.MeshStandardMaterial({
    color: '#E6392E',
    emissive: '#9B1610',
    emissiveIntensity: 0.35,
    roughness: 0.28,
  });
  const bangBar = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.22, 0.055), bangMat);
  bangBar.position.y = 0.16;
  const bangDot = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.072, 0.055), bangMat);
  bangDot.position.y = -0.02;
  bangGrp.add(bangBar, bangDot);
  bangGrp.visible = false;
  group.add(bangGrp);

  const cloudMat = new THREE.MeshBasicMaterial({ color: '#FFFBF4', transparent: true, opacity: 0.88 });
  const clouds: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const cg = new THREE.Group();
    for (let b = 0; b < 3; b++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(2.3 + b * 0.45, 10, 8), cloudMat);
      puff.scale.set(1.55, 0.56, 0.72);
      puff.position.set((b - 1) * 2.5, b === 1 ? 0.65 : 0, 0);
      cg.add(puff);
    }
    cg.position.set(-26 + i * 11, 13 + (i % 2) * 3.2, -32 - (i % 3) * 8);
    group.add(cg);
    clouds.push(cg);
  }

  const dustCount = 42;
  const dustGeo = new THREE.SphereGeometry(0.015, 6, 6);
  const dustMat = new THREE.MeshBasicMaterial({ color: '#FFF0BD', transparent: true, opacity: 0.72 });
  const dust = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
  const dustSeeds = Array.from({ length: dustCount }, (_, i) => ({
    x: ((i * 73) % 100) / 22 - 2.2,
    y: 0.65 + ((i * 41) % 100) / 42,
    z: ((i * 59) % 100) / 34 - 1.2,
    ph: i * 1.13,
  }));
  group.add(dust);

  const confCount = 32;
  const confGeo = new THREE.BoxGeometry(0.032, 0.032, 0.008);
  const confMat = new THREE.MeshStandardMaterial({ color: '#FFE055', emissive: '#D49A18', emissiveIntensity: 0.4 });
  const confetti = new THREE.InstancedMesh(confGeo, confMat, confCount);
  confetti.visible = false;
  group.add(confetti);

  const flies: THREE.Mesh[] = [];
  const flyGeo = new THREE.SphereGeometry(0.014, 6, 6);
  const flyMat = new THREE.MeshBasicMaterial({ color: '#1F1B18' });
  for (let i = 0; i < 3; i++) {
    const fl = new THREE.Mesh(flyGeo, flyMat);
    group.add(fl);
    flies.push(fl);
  }

  // ── 4 Plump 2D Characters (Zero-Robot v2!) ──
  const defaultPose: PlumpPoseOpts = { expr: 'neutral' };
  const chars: Record<DurianRole, PlumpCharHandle> = {
    hendra: createPlumpCharacter('hendra', defaultPose, 1.72),
    ningsih: createPlumpCharacter('ningsih', defaultPose, 1.64),
    slamet: createPlumpCharacter('slamet', defaultPose, 1.71),
    arif: createPlumpCharacter('arif', defaultPose, 1.73),
  };
  (Object.keys(chars) as DurianRole[]).forEach((r) => {
    chars[r].group.position.set(0, 0.08, -0.46);
    group.add(chars[r].group);
  });

  const dummy = new THREE.Object3D();

  return {
    group,
    update(st, camPos) {
      const t = st.t;

      // 1. Scale needle + subtle durian settle bounce
      needlePivot.rotation.z = -(st.needleKg / 5.0) * Math.PI * 2;
      heroDurian.rotation.y = Math.sin(t * 0.45) * 0.14;

      // 2. Cloth curtain hiding underside magnet (pulls away cleanly in Beat 7!)
      clothCover.visible = st.showClothCover;
      if (st.showClothCover) {
        clothCover.position.x = st.clothPeelP * 0.38;
        clothCover.position.y = 0.38 - st.clothPeelP * 0.12;
        clothCover.rotation.z = -st.clothPeelP * 0.7;
      }

      // 3. Magnet removal in Beat 11
      magnetGrp.position.y = st.magnetRemoved ? 0.16 : 0.422;
      magnetGrp.visible = !st.magnetRemoved;

      // 4. Official Seal Sticker
      sealMesh.visible = st.showSeal;

      // 5. Bulbs sway, clouds drift, dust motes, flies
      bulbHandles.forEach((bh, idx) => {
        bh.rotation.z = Math.sin(t * 1.5 + idx * 1.1) * 0.068;
        bh.rotation.x = Math.cos(t * 1.15 + idx * 0.8) * 0.032;
      });
      clouds.forEach((cg, idx) => {
        cg.position.x = -28 + (((idx * 11 + t * 0.42) % 56) + 56) % 56;
      });
      for (let i = 0; i < dustCount; i++) {
        const sd = dustSeeds[i];
        dummy.position.set(
          sd.x + Math.sin(t * 0.58 + sd.ph) * 0.20,
          sd.y + Math.sin(t * 0.44 + sd.ph * 1.4) * 0.14,
          sd.z + Math.cos(t * 0.50 + sd.ph) * 0.16
        );
        dummy.scale.setScalar(0.65 + 0.42 * Math.sin(t * 2.1 + sd.ph));
        dummy.updateMatrix();
        dust.setMatrixAt(i, dummy.matrix);
      }
      dust.instanceMatrix.needsUpdate = true;

      flies.forEach((fl, i) => {
        const side = i === 0 ? -1.4 : 1.4;
        fl.position.set(
          side + Math.cos(t * (4.2 + i) + i * 2) * 0.20,
          0.58 + Math.sin(t * (6.1 + i)) * 0.12,
          0.44 + Math.sin(t * (3.7 + i) + i) * 0.18
        );
      });

      // 6. Celebration confetti sparkles in Beat 12
      confetti.visible = st.showConfetti;
      if (st.showConfetti) {
        for (let i = 0; i < confCount; i++) {
          const ph = i * 0.91;
          dummy.position.set(
            Math.sin(ph * 3.1) * 1.85,
            2.35 - (((t * 0.72 + ph) % 2.1) + 2.1) % 2.1,
            -0.25 + Math.cos(ph * 2.3) * 0.9
          );
          dummy.rotation.set(t * 2.4 + ph, t * 3.1, ph);
          dummy.scale.setScalar(0.85 + 0.3 * Math.sin(t * 5 + ph));
          dummy.updateMatrix();
          confetti.setMatrixAt(i, dummy.matrix);
        }
        confetti.instanceMatrix.needsUpdate = true;
      }

      // 7. Shot Key Glint Star
      glintGrp.visible = st.showKeyGlint;
      if (st.showKeyGlint) {
        glintGrp.position.set(st.actorPos.ningsih[0] + 0.34, 1.56 + Math.sin(t * 3.5) * 0.02, st.actorPos.ningsih[2] + 0.14);
        glintGrp.rotation.z = t * 3.0;
        glintGrp.scale.setScalar(0.75 + Math.sin(t * 11) * 0.36);
      }

      // 8. Macro Iron Key -> Magnet Snap + 3D Sparks + Shock Ring!
      macroKey.visible = st.showMacroFX;
      if (st.showMacroFX) {
        const e = 1 - Math.pow(1 - st.keyAttachP, 3);
        macroKey.position.set(
          THREE.MathUtils.lerp(0.24, 0.0, e),
          THREE.MathUtils.lerp(0.23, 0.365, e),
          THREE.MathUtils.lerp(0.16, 0.01, e)
        );
        macroKey.rotation.set(0, 0.35 * (1 - e), THREE.MathUtils.lerp(-0.55, 0.0, e));
      }

      shockRing.visible = st.snapBurstP > 0 && st.snapBurstP < 1;
      sparks.visible = st.snapBurstP > 0 && st.snapBurstP < 1;
      if (shockRing.visible) {
        const bp = st.snapBurstP;
        shockRing.scale.setScalar(0.6 + bp * 3.0);
        (shockRing.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - bp);
        for (let i = 0; i < sparkCount; i++) {
          const ang = (i / sparkCount) * Math.PI * 2;
          const spd = 0.06 + (i % 3) * 0.04;
          dummy.position.set(
            Math.cos(ang) * spd * bp * 3.1,
            0.405 + Math.sin(bp * Math.PI) * 0.035 - bp * 0.06,
            0.01 + Math.sin(ang) * spd * bp * 3.1
          );
          dummy.scale.setScalar(Math.max(0.01, 1 - bp));
          dummy.rotation.set(bp * 6, i, bp * 4);
          dummy.updateMatrix();
          sparks.setMatrixAt(i, dummy.matrix);
        }
        sparks.instanceMatrix.needsUpdate = true;
      }

      // 9. Sweatdrop + "!" Mark next to Hendra
      sweatGrp.visible = st.showSweatBang;
      bangGrp.visible = st.showSweatBang;
      if (st.showSweatBang) {
        const hx = st.actorPos.hendra[0];
        const hz = st.actorPos.hendra[2];
        const dropCycle = ((t * 1.1) % 1.2 + 1.2) % 1.2;
        sweatGrp.position.set(hx + 0.25, 1.56 - dropCycle * 0.14, hz + 0.14);
        bangGrp.position.set(hx + 0.34, 1.74 + Math.sin(t * 16) * 0.025, hz + 0.12);
        bangGrp.lookAt(camPos);
      }

      // 10. Dynamic Human Actors (walk-in world positions + organic blink + breathing sway!)
      (Object.keys(chars) as DurianRole[]).forEach((role) => {
        const ch = chars[role];
        const vis = st.actorVisible[role];
        ch.group.visible = vis;
        if (!vis) return;
        const p = st.actorPos[role];
        ch.group.position.set(p[0], p[1], p[2]);
        const rawPose = st.poses[role] || { expr: 'neutral' as PlumpExpr };
        const roleSeed = role.length * 0.71;
        const blinkPhase = ((t + roleSeed) % 2.45 + 2.45) % 2.45;
        const allowBlink =
          rawPose.expr === 'neutral' ||
          rawPose.expr === 'smile' ||
          rawPose.expr === 'smirk' ||
          rawPose.expr === 'sly' ||
          rawPose.expr === 'stern' ||
          rawPose.expr === 'curious';
        const expr: PlumpExpr = allowBlink && blinkPhase > 2.33 ? 'blink' : rawPose.expr;
        ch.update(camPos, {
          ...rawPose,
          expr,
          tilt: (rawPose.tilt ?? 0) + Math.sin(t * 1.85 + roleSeed) * 0.018,
        });
      });
    },
    dispose() {
      (Object.keys(chars) as DurianRole[]).forEach((r) => chars[r].dispose());
    },
  };
}
