/**
 * SKILS 3D — "Kenapa Timbangan Durian Ini Selalu Lebih Berat 4 Ons"
 * 8-Stage Stylized-PBR Indonesian Stall World (LapakDurian)
 * Synced 1:1 to voice_clean.wav (21.85s, 6 locked shots).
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

export interface DurianTimelineState {
  t: number;
  shotId: number;
  needleKg: number;
  showMacroFX: boolean;
  keyAttachP: number; // 0 = far, 1 = snapped to magnet
  snapBurstP: number; // 0..1 spark/ring burst
  showKeyGlint: boolean;
  showSeal: boolean;
  showSweatBang: boolean;
  activeActors: DurianRole[];
  poses: Record<DurianRole, PlumpPoseOpts>;
}

export interface DurianSceneHandle {
  group: THREE.Group;
  update: (state: DurianTimelineState, camPos: THREE.Vector3) => void;
  dispose: () => void;
}

// ──────────────────── Procedural High-Res Textures ────────────────────

function createDialTexture(): THREE.CanvasTexture {
  const S = 1024;
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const g = cv.getContext('2d')!;
  const cx = S / 2;
  const cy = S / 2;

  // Classic cream enamel dial face
  const bg = g.createRadialGradient(cx, cy - 80, 40, cx, cy, 490);
  bg.addColorStop(0, '#FFFDF7');
  bg.addColorStop(0.84, '#EFE7D4');
  bg.addColorStop(1, '#D1C4A7');
  g.fillStyle = bg;
  g.beginPath();
  g.arc(cx, cy, 500, 0, Math.PI * 2);
  g.fill();

  // Outer green & dark bezel rings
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

  // Red cheat zone arc (2.0 -> 2.6 kg)
  const kgToRad = (kg: number) => -Math.PI * 0.5 + (kg / 5.0) * Math.PI * 2;
  g.strokeStyle = 'rgba(218, 48, 36, 0.85)';
  g.lineWidth = 26;
  g.beginPath();
  g.arc(cx, cy, 378, kgToRad(2.0), kgToRad(2.5));
  g.stroke();

  // Ticks 0..5.0 kg (every 0.1 kg = 50 ticks)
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

  // Sub labels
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
      g.fillStyle = even ? '#C79B59' : '#AE8040';
      g.fillRect(x + 2, y + 2, step - 4, step - 4);
      g.fillStyle = even ? 'rgba(255,240,200,0.28)' : 'rgba(40,24,8,0.22)';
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
  g.fillStyle = '#B2ACA2';
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const r = 1 + Math.random() * 4;
    g.fillStyle = i % 2 === 0 ? 'rgba(65,62,56,0.16)' : 'rgba(240,235,226,0.14)';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = 'rgba(58,54,48,0.45)';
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
  g.fillStyle = '#7A8590';
  g.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 24) {
    const grad = g.createLinearGradient(x, 0, x + 24, 0);
    grad.addColorStop(0, '#58626B');
    grad.addColorStop(0.45, '#9CA6B0');
    grad.addColorStop(1, '#58626B');
    g.fillStyle = grad;
    g.fillRect(x, 0, 24, S);
  }
  // Subtle rust patches
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(142, 74, 38, ${0.12 + Math.random() * 0.16})`;
    g.beginPath();
    g.ellipse(Math.random() * S, Math.random() * S, 18 + Math.random() * 34, 8 + Math.random() * 14, 0, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ──────────────────── Real-World 3D Prop Builders ────────────────────

function buildDurian(radius = 0.115, tintHex = '#829136'): THREE.Group {
  const grp = new THREE.Group();
  const bodyGeo = new THREE.SphereGeometry(radius, 18, 14);
  bodyGeo.scale(1.0, 1.18, 0.96);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: tintHex,
    roughness: 0.82,
    metalness: 0.04,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  grp.add(body);

  // Instanced pyramidal thorns across ovoid surface
  const count = 88;
  const thornGeo = new THREE.ConeGeometry(radius * 0.19, radius * 0.31, 4);
  thornGeo.translate(0, radius * 0.11, 0);
  const thornMat = new THREE.MeshStandardMaterial({
    color: '#A5A847',
    roughness: 0.72,
    metalness: 0.05,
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

  // Thick woody stem
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.12, radius * 0.16, radius * 0.42, 7),
    new THREE.MeshStandardMaterial({ color: '#5E4627', roughness: 0.9 })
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
    color: '#D7E0E9',
    metalness: 0.92,
    roughness: 0.16,
  });
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0065, 10, 20), metal);
  bow.position.set(0, -0.056, 0);
  bow.castShadow = true;
  grp.add(bow);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.088, 12), metal);
  shaft.position.set(0, 0.004, 0);
  shaft.castShadow = true;
  grp.add(shaft);

  const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.009, 0.0055), metal);
  tooth1.position.set(0.010, 0.036, 0);
  grp.add(tooth1);
  const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.0055), metal);
  tooth2.position.set(0.008, 0.020, 0);
  grp.add(tooth2);

  return grp;
}

function buildBambooBasket(weaveTex: THREE.CanvasTexture, r = 0.28, h = 0.34): THREE.Group {
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    map: weaveTex,
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.78, h, 18, 1, true), mat);
  wall.position.y = h / 2;
  wall.castShadow = true;
  wall.receiveShadow = true;
  grp.add(wall);

  const rimMat = new THREE.MeshStandardMaterial({ color: '#7D5728', roughness: 0.75 });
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
    new THREE.MeshStandardMaterial({ color: '#593F2B', roughness: 0.92 })
  );
  trunk.position.y = 1.35 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const greens = ['#3C742C', '#4E8C36', '#2D5C22'];
  for (let i = 0; i < 4; i++) {
    const foliage = new THREE.Mesh(
      new THREE.DodecahedronGeometry((0.92 + (i % 2) * 0.26) * scale, 1),
      new THREE.MeshStandardMaterial({ color: greens[i % greens.length], roughness: 0.85 })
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

// ──────────────────── Main LapakDurian World Builder ────────────────────

export function buildLapakDurianScene(): DurianSceneHandle {
  const group = new THREE.Group();

  const asphaltTex = createAsphaltTexture();
  asphaltTex.repeat.set(6, 3);
  const sidewalkTex = createSidewalkTexture();
  const wood = createSlattedWoodTextures();
  const awningTex = createAwningTexture('#B63A2A', '#F6F4EF');
  const roofTex = createZincRoofTexture();
  const weaveTex = createBambooWeaveTexture();
  const dialTex = createDialTexture();
  const sealTex = createSealStickerTexture();
  const concrete = createWeatheredConcreteTextures('#CFC7B8');
  const roll = createRollingDoorTextures();

  // ── 01 Kerangka: Road, Curb, Sidewalk, Background Ruko Row ──
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 18),
    new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.88, metalness: 0.04 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, 7.2);
  road.receiveShadow = true;
  group.add(road);

  // Road white dash stripes
  const dashMat = new THREE.MeshStandardMaterial({ color: '#ECE8DF', roughness: 0.78 });
  for (let x = -12; x <= 12; x += 2.6) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.14), dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.012, 3.85);
    group.add(dash);
  }

  // Sidewalk pad (y = 0.08) + Curb block
  const sidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(34, 0.08, 7.6),
    new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.9 })
  );
  sidewalk.position.set(0, 0.04, -2.4);
  sidewalk.receiveShadow = true;
  group.add(sidewalk);

  const curbMatA = new THREE.MeshStandardMaterial({ color: '#E8E4DA', roughness: 0.85 });
  const curbMatB = new THREE.MeshStandardMaterial({ color: '#27292E', roughness: 0.88 });
  for (let i = -14; i <= 14; i++) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.11, 0.18), i % 2 === 0 ? curbMatA : curbMatB);
    curb.position.set(i * 0.96, 0.055, 1.38);
    curb.receiveShadow = true;
    group.add(curb);
  }

  // Opposite Shophouse Row (Ruko — multi-part facades for depth & Celyxi quality!)
  const rukoColors = ['#DFD5C3', '#C9D6DE', '#E5CFC2'];
  for (let u = -1; u <= 1; u++) {
    const rx = u * 4.9;
    const rz = -7.6;
    const ruko = new THREE.Group();
    ruko.position.set(rx, 0.08, rz);

    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(4.75, 6.2, 4.2),
      new THREE.MeshStandardMaterial({
        color: rukoColors[u + 1],
        map: concrete,
        bumpMap: concrete,
        bumpScale: 0.02,
        roughness: 0.9,
      })
    );
    wall.position.y = 3.1;
    wall.castShadow = true;
    wall.receiveShadow = true;
    ruko.add(wall);

    // Cornice ledge & damp bottom plinth
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(4.82, 0.42, 4.28),
      new THREE.MeshStandardMaterial({ color: '#7D766A', roughness: 0.95 })
    );
    plinth.position.y = 0.21;
    ruko.add(plinth);
    const cornice = new THREE.Mesh(
      new THREE.BoxGeometry(4.92, 0.22, 4.42),
      new THREE.MeshStandardMaterial({ color: '#6E665C', roughness: 0.85 })
    );
    cornice.position.y = 6.2;
    ruko.add(cornice);

    // Ground-floor rolling shutter door
    const shutter = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 2.55, 0.14),
      new THREE.MeshStandardMaterial({
        map: roll.map,
        bumpMap: roll.bumpMap,
        bumpScale: 0.03,
        metalness: 0.45,
        roughness: 0.55,
      })
    );
    shutter.position.set(0, 1.32, 2.12);
    ruko.add(shutter);

    // Striped canopy awning
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(4.1, 0.08, 1.25),
      new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.78 })
    );
    awning.position.set(0, 2.86, 2.58);
    awning.rotation.x = 0.26;
    awning.castShadow = true;
    ruko.add(awning);

    // Upper floor windows with trim & mullions
    for (const wx of [-1.1, 1.1]) {
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 1.48, 0.12),
        new THREE.MeshStandardMaterial({ color: '#4E3929', roughness: 0.75 })
      );
      frame.position.set(wx, 4.45, 2.11);
      ruko.add(frame);
      const glass = new THREE.Mesh(
        new THREE.PlaneGeometry(0.96, 1.26),
        new THREE.MeshStandardMaterial({ color: '#2E4966', roughness: 0.2, metalness: 0.65 })
      );
      glass.position.set(wx, 4.45, 2.18);
      ruko.add(glass);
      const mullV = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 1.28, 0.05),
        new THREE.MeshStandardMaterial({ color: '#EFEBE2' })
      );
      mullV.position.set(wx, 4.45, 2.2);
      ruko.add(mullV);
      const mullH = new THREE.Mesh(
        new THREE.BoxGeometry(0.98, 0.05, 0.05),
        new THREE.MeshStandardMaterial({ color: '#EFEBE2' })
      );
      mullH.position.set(wx, 4.45, 2.2);
      ruko.add(mullH);
    }

    // AC outdoor box detail
    const ac = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.46, 0.28),
      new THREE.MeshStandardMaterial({ color: '#E6E8EA', roughness: 0.6 })
    );
    ac.position.set(1.9, 3.65, 2.24);
    ruko.add(ac);

    group.add(ruko);
  }

  // Flanking trees & electric utility pole
  const treeL = buildTree(1.25);
  treeL.position.set(-4.1, 0.08, -2.5);
  group.add(treeL);
  const treeR = buildTree(1.1);
  treeR.position.set(4.0, 0.08, -2.8);
  group.add(treeR);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.11, 7.6, 10),
    new THREE.MeshStandardMaterial({ color: '#5A5E63', roughness: 0.72, metalness: 0.3 })
  );
  pole.position.set(2.9, 3.88, -1.65);
  pole.castShadow = true;
  group.add(pole);

  // Power cables catenary
  const wireMat = new THREE.MeshBasicMaterial({ color: '#1B1C20' });
  for (let w = 0; w < 2; w++) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-8.5, 5.4 + w * 0.28, -2.2),
      new THREE.Vector3(-2.5, 4.95 + w * 0.25, -1.9),
      new THREE.Vector3(2.9, 5.5 + w * 0.28, -1.65),
      new THREE.Vector3(8.5, 5.1 + w * 0.26, -2.1),
    ]);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.014, 5, false), wireMat);
    group.add(wire);
  }

  // ── 02 Stall Canopy (Lapak Durian) ──
  const canopyGrp = new THREE.Group();
  canopyGrp.position.set(0, 0.08, -0.32);

  const postMat = new THREE.MeshStandardMaterial({ color: '#3E4852', metalness: 0.5, roughness: 0.55 });
  const postCoords: Array<[number, number]> = [
    [-1.65, -0.95],
    [1.65, -0.95],
    [-1.65, 0.98],
    [1.65, 0.98],
  ];
  for (const [px, pz] of postCoords) {
    const h = pz < 0 ? 2.72 : 2.52;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, h, 8), postMat);
    p.position.set(px, h / 2, pz);
    p.castShadow = true;
    canopyGrp.add(p);
  }

  // Slanted corrugated zinc roof
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(3.85, 0.06, 2.55),
    new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.62, metalness: 0.42 })
  );
  roof.position.set(0, 2.66, 0.04);
  roof.rotation.x = 0.095;
  roof.castShadow = true;
  roof.receiveShadow = true;
  canopyGrp.add(roof);

  // Front fascia beam + Hanging Papan "TIMBANGAN JUJUR SEJAK 1998"
  const fascia = new THREE.Mesh(
    new THREE.BoxGeometry(3.68, 0.11, 0.08),
    new THREE.MeshStandardMaterial({ color: '#6E4826', roughness: 0.8 })
  );
  fascia.position.set(0, 2.48, 0.98);
  canopyGrp.add(fascia);

  const signboard = createSignboardMesh({
    width: 2.38,
    height: 0.54,
    bgColor: '#16355C',
    borderColor: '#E8C15A',
    title: 'TIMBANGAN JUJUR',
    subtitle: 'SEJAK 1998 • DURIAN PILIHAN',
  });
  signboard.position.set(0, 2.54, 1.06);
  canopyGrp.add(signboard);

  // Hanging golden warm bulbs (swing gently in wind!)
  const bulbHandles: THREE.Group[] = [];
  const bulbGlowMat = new THREE.MeshStandardMaterial({
    color: '#FFF4C8',
    emissive: new THREE.Color('#FFB84A'),
    emissiveIntensity: 2.1,
    roughness: 0.2,
  });
  for (const bx of [-1.25, 0, 1.25]) {
    const bPivot = new THREE.Group();
    bPivot.position.set(bx, 2.46, 0.86);
    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.26, 6),
      new THREE.MeshBasicMaterial({ color: '#1E1D1C' })
    );
    cord.position.y = -0.13;
    bPivot.add(cord);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), bulbGlowMat);
    bulb.position.y = -0.28;
    bPivot.add(bulb);
    canopyGrp.add(bPivot);
    bulbHandles.push(bPivot);
  }
  const stallLight = new THREE.PointLight('#FFCA78', 2.4, 5.8, 1.6);
  stallLight.position.set(0, 2.18, 0.72);
  canopyGrp.add(stallLight);

  group.add(canopyGrp);

  // ── Wooden Stall Table (meja_lapak_kayu, top @ y = 0.84) ──
  const tableGrp = new THREE.Group();
  tableGrp.position.set(0, 0.08, 0.28);

  const woodMat = new THREE.MeshStandardMaterial({
    map: wood.map,
    bumpMap: wood.bumpMap,
    bumpScale: 0.02,
    roughness: 0.82,
  });
  const tabletop = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.07, 0.78), woodMat);
  tabletop.position.y = 0.725;
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  tableGrp.add(tabletop);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.14, 0.64), new THREE.MeshStandardMaterial({ color: '#6E4A2C', roughness: 0.88 }));
  apron.position.y = 0.62;
  tableGrp.add(apron);

  for (const [lx, lz] of [
    [-1.04, -0.29],
    [1.04, -0.29],
    [-1.04, 0.29],
    [1.04, 0.29],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.69, 0.085), woodMat);
    leg.position.set(lx, 0.345, lz);
    leg.castShadow = true;
    tableGrp.add(leg);
  }
  // Low shelf
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.035, 0.54), woodMat);
  shelf.position.y = 0.24;
  shelf.receiveShadow = true;
  tableGrp.add(shelf);

  // Blue plastic stool & bamboo durian baskets clutter
  const basketL = buildBambooBasket(weaveTex, 0.26, 0.32);
  basketL.position.set(-1.38, 0, 0.16);
  tableGrp.add(basketL);
  const basketDur1 = buildDurian(0.115, '#7E9134');
  basketDur1.position.set(-1.42, 0.32, 0.12);
  tableGrp.add(basketDur1);
  const basketDur2 = buildDurian(0.105, '#919E3E');
  basketDur2.position.set(-1.30, 0.35, 0.22);
  tableGrp.add(basketDur2);

  const basketR = buildBambooBasket(weaveTex, 0.26, 0.32);
  basketR.position.set(1.38, 0, 0.18);
  tableGrp.add(basketR);
  const basketDur3 = buildDurian(0.115, '#869539');
  basketDur3.position.set(1.36, 0.33, 0.14);
  tableGrp.add(basketDur3);

  // Spare table durians + bottle
  const spareDur = buildDurian(0.105, '#8F9B3B');
  spareDur.position.set(-0.66, 0.88, 0.02);
  tableGrp.add(spareDur);
  const spareDur2 = buildDurian(0.098, '#7A8930');
  spareDur2.position.set(0.68, 0.87, 0.04);
  tableGrp.add(spareDur2);

  const waterCup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.036, 0.11, 12),
    new THREE.MeshStandardMaterial({ color: '#DDEEF9', transparent: true, opacity: 0.72, roughness: 0.12 })
  );
  waterCup.position.set(0.86, 0.815, -0.18);
  tableGrp.add(waterCup);

  group.add(tableGrp);

  // ── HERO PROP: Classic Green Sitting Scale (timbangan_duduk) @ (0, 0.84, 0.34) ──
  const scaleGrp = new THREE.Group();
  scaleGrp.position.set(0, 0.84, 0.34);

  const greenBodyMat = new THREE.MeshStandardMaterial({
    color: '#2D7B59',
    metalness: 0.42,
    roughness: 0.38,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: '#242A2F',
    metalness: 0.78,
    roughness: 0.34,
  });
  const brushedSteelMat = new THREE.MeshStandardMaterial({
    color: '#D5DEE6',
    metalness: 0.82,
    roughness: 0.25,
  });

  // Base foot
  const sBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.24), greenBodyMat);
  sBase.position.y = 0.0275;
  sBase.castShadow = true;
  scaleGrp.add(sBase);

  // Main dial drum facing +Z (toward camera!)
  const drumGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.14, 32);
  drumGeo.rotateX(Math.PI / 2);
  const drum = new THREE.Mesh(drumGeo, greenBodyMat);
  drum.position.set(0, 0.19, 0);
  drum.castShadow = true;
  scaleGrp.add(drum);

  // Crisp 1024px Dial Face
  const dialFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.132, 32),
    new THREE.MeshBasicMaterial({ map: dialTex })
  );
  dialFace.position.set(0, 0.19, 0.072);
  scaleGrp.add(dialFace);

  // Animated 3D Red Needle Pivot!
  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, 0.19, 0.076);
  const needleBlade = new THREE.Mesh(
    new THREE.BoxGeometry(0.011, 0.112, 0.005),
    new THREE.MeshStandardMaterial({ color: '#D62828', roughness: 0.3 })
  );
  needleBlade.position.y = 0.044;
  needlePivot.add(needleBlade);
  const needleCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.012, 12),
    darkMetalMat
  );
  needleCap.rotation.x = Math.PI / 2;
  needlePivot.add(needleCap);
  scaleGrp.add(needlePivot);

  // Glass dial cover ring
  const dialGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.134, 32),
    new THREE.MeshPhysicalMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.14,
      roughness: 0.08,
      metalness: 0.1,
    })
  );
  dialGlass.position.set(0, 0.19, 0.081);
  scaleGrp.add(dialGlass);

  // Open Support Neck (leaves clean VISIBLE GAP for magnet in Shot 4 macro!)
  const neckL = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.16, 10), brushedSteelMat);
  neckL.position.set(-0.07, 0.365, -0.02);
  scaleGrp.add(neckL);
  const neckR = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.16, 10), brushedSteelMat);
  neckR.position.set(0.07, 0.365, -0.02);
  scaleGrp.add(neckR);

  // Brushed Stainless Steel Concave Pan (LatheGeometry!)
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
  const panGeo = new THREE.LatheGeometry(panProfile, 36);
  const pan = new THREE.Mesh(panGeo, brushedSteelMat);
  pan.position.set(0, 0.435, 0);
  pan.castShadow = true;
  pan.receiveShadow = true;
  scaleGrp.add(pan);

  // SECRET BLACK NEODYMIUM MAGNET glued underneath pan center (EXPOSED in Shot 4!)
  const magnet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, 0.028, 24),
    new THREE.MeshStandardMaterial({ color: '#171A1F', metalness: 0.72, roughness: 0.28 })
  );
  magnet.position.set(0, 0.422, 0.01);
  magnet.castShadow = true;
  scaleGrp.add(magnet);
  const magnetRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.052, 0.004, 8, 24),
    new THREE.MeshStandardMaterial({ color: '#E03E36', emissive: '#9B1F1B', emissiveIntensity: 0.35 })
  );
  magnetRing.rotation.x = Math.PI / 2;
  magnetRing.position.set(0, 0.409, 0.01);
  scaleGrp.add(magnetRing);

  // Hero Durian on Scale Pan
  const heroDurian = buildDurian(0.118, '#8B9A3A');
  heroDurian.position.set(0, 0.565, 0);
  scaleGrp.add(heroDurian);

  // Official Seal Sticker "DITERA ULANG" (revealed in Shot 6!)
  const sealMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.16, 0.08),
    new THREE.MeshBasicMaterial({ map: sealTex })
  );
  sealMesh.position.set(0.095, 0.06, 0.123);
  sealMesh.rotation.z = -0.06;
  sealMesh.visible = false;
  scaleGrp.add(sealMesh);

  // 3D Chrome Iron Key (glides up & SNAPS onto magnet in Shot 4!)
  const macroKey = buildIronKey();
  macroKey.visible = false;
  scaleGrp.add(macroKey);

  // 3D Snap FX: Shock Ring + Metallic Sparks (ALL REAL 3D!)
  const shockRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.065, 0.008, 10, 28),
    new THREE.MeshBasicMaterial({ color: '#FFE055', transparent: true, opacity: 0.9 })
  );
  shockRing.rotation.x = Math.PI / 2;
  shockRing.position.set(0, 0.402, 0.01);
  shockRing.visible = false;
  scaleGrp.add(shockRing);

  const sparkCount = 14;
  const sparkGeo = new THREE.OctahedronGeometry(0.014, 0);
  const sparkMat = new THREE.MeshBasicMaterial({ color: '#FFE577' });
  const sparks = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
  sparks.visible = false;
  scaleGrp.add(sparks);

  group.add(scaleGrp);

  // ── 3D FX: Key Glint Star (Shot 3), Sweatdrop + "!" Mark (Shot 5) ──
  const glintGrp = new THREE.Group();
  const glintMat = new THREE.MeshBasicMaterial({ color: '#FFF7B0' });
  const gH = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), glintMat);
  gH.scale.set(2.1, 0.28, 0.28);
  const gV = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), glintMat);
  gV.scale.set(0.28, 2.1, 0.28);
  glintGrp.add(gH, gV);
  glintGrp.visible = false;
  group.add(glintGrp);

  // Glossy 3D Sweatdrop + Exclamation Mark "!" next to Hendra
  const sweatGrp = new THREE.Group();
  const dropProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.036, 0.012),
    new THREE.Vector2(0.044, 0.046),
    new THREE.Vector2(0.025, 0.095),
    new THREE.Vector2(0.0, 0.135),
  ];
  const sweatMat = new THREE.MeshStandardMaterial({
    color: '#8CD8FF',
    emissive: '#3CA7E6',
    emissiveIntensity: 0.45,
    roughness: 0.1,
    metalness: 0.2,
  });
  const sweatDrop = new THREE.Mesh(new THREE.LatheGeometry(dropProfile, 14), sweatMat);
  sweatGrp.add(sweatDrop);
  sweatGrp.visible = false;
  group.add(sweatGrp);

  const bangGrp = new THREE.Group();
  const bangMat = new THREE.MeshStandardMaterial({
    color: '#E6392E',
    emissive: '#9B1610',
    emissiveIntensity: 0.3,
    roughness: 0.3,
  });
  const bangBar = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.22, 0.055), bangMat);
  bangBar.position.y = 0.16;
  const bangDot = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.072, 0.055), bangMat);
  bangDot.position.y = -0.02;
  bangGrp.add(bangBar, bangDot);
  bangGrp.visible = false;
  group.add(bangGrp);

  // ── 3D Living Environment: Layered Clouds, Golden Dust Motes, Buzzing Flies ──
  const cloudMat = new THREE.MeshBasicMaterial({ color: '#FFF7EC', transparent: true, opacity: 0.82 });
  const clouds: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) {
    const cg = new THREE.Group();
    for (let b = 0; b < 3; b++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(2.2 + b * 0.4, 10, 8), cloudMat);
      puff.scale.set(1.5, 0.55, 0.7);
      puff.position.set((b - 1) * 2.4, (b === 1 ? 0.6 : 0), 0);
      cg.add(puff);
    }
    cg.position.set(-22 + i * 11, 14 + (i % 2) * 3, -34 - (i % 3) * 8);
    group.add(cg);
    clouds.push(cg);
  }

  const dustCount = 36;
  const dustGeo = new THREE.SphereGeometry(0.016, 6, 6);
  const dustMat = new THREE.MeshBasicMaterial({ color: '#FFE8A8', transparent: true, opacity: 0.72 });
  const dust = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
  const dustSeeds = Array.from({ length: dustCount }, (_, i) => ({
    x: ((i * 73) % 100) / 25 - 2.0,
    y: 0.7 + ((i * 41) % 100) / 48,
    z: ((i * 59) % 100) / 35 - 1.2,
    ph: i * 1.13,
  }));
  group.add(dust);

  const flies: THREE.Mesh[] = [];
  const flyGeo = new THREE.SphereGeometry(0.014, 6, 6);
  const flyMat = new THREE.MeshBasicMaterial({ color: '#1F1B18' });
  for (let i = 0; i < 3; i++) {
    const fl = new THREE.Mesh(flyGeo, flyMat);
    group.add(fl);
    flies.push(fl);
  }

  // ── 4 Plump 2D Characters (Standar KARAKTER_2D_BERISI_DAN_DUNIA_REALISTIS.md) ──
  const defaultPose: PlumpPoseOpts = { expr: 'neutral' };
  const chars: Record<DurianRole, PlumpCharHandle> = {
    hendra: createPlumpCharacter('hendra', defaultPose, 1.68),
    ningsih: createPlumpCharacter('ningsih', defaultPose, 1.60),
    slamet: createPlumpCharacter('slamet', defaultPose, 1.67),
    arif: createPlumpCharacter('arif', defaultPose, 1.69),
  };
  (Object.keys(chars) as DurianRole[]).forEach((r) => {
    chars[r].group.position.set(0, 0.08, -0.46);
    group.add(chars[r].group);
  });

  // Reusable scratch objects (zero GC churn per frame)
  const dummy = new THREE.Object3D();

  return {
    group,
    update(st, camPos) {
      const t = st.t;

      // 1. Scale spring needle rotation (clockwise 0..5 KG)
      const needleAng = -(st.needleKg / 5.0) * Math.PI * 2;
      needlePivot.rotation.z = needleAng;

      // Subtle hero durian bob when scale reacts
      heroDurian.position.y = 0.565 + (st.shotId === 1 ? Math.sin(t * 14) * 0.008 * Math.exp(-Math.max(0, t - 2.05) * 3.0) : 0);
      heroDurian.rotation.y = Math.sin(t * 0.4) * 0.14;

      // 2. Seal sticker (Shot 6)
      sealMesh.visible = st.showSeal;

      // 3. Hanging bulbs gentle breeze sway
      bulbHandles.forEach((bh, idx) => {
        bh.rotation.z = Math.sin(t * 1.45 + idx * 1.1) * 0.065;
        bh.rotation.x = Math.cos(t * 1.1 + idx * 0.8) * 0.03;
      });

      // 4. Clouds drift
      clouds.forEach((cg, idx) => {
        cg.position.x = -24 + (((idx * 11 + t * 0.35) % 48) + 48) % 48;
      });

      // 5. Golden dust motes drift
      for (let i = 0; i < dustCount; i++) {
        const sd = dustSeeds[i];
        dummy.position.set(
          sd.x + Math.sin(t * 0.55 + sd.ph) * 0.18,
          sd.y + Math.sin(t * 0.42 + sd.ph * 1.4) * 0.14,
          sd.z + Math.cos(t * 0.48 + sd.ph) * 0.14
        );
        const sc = 0.65 + 0.4 * Math.sin(t * 2.1 + sd.ph);
        dummy.scale.setScalar(sc);
        dummy.updateMatrix();
        dust.setMatrixAt(i, dummy.matrix);
      }
      dust.instanceMatrix.needsUpdate = true;

      // 6. Buzzing 3D flies near baskets
      flies.forEach((fl, i) => {
        const side = i === 0 ? -1.36 : 1.36;
        fl.position.set(
          side + Math.cos(t * (4.2 + i) + i * 2) * 0.18,
          0.58 + Math.sin(t * (6.1 + i)) * 0.1,
          0.44 + Math.sin(t * (3.7 + i) + i) * 0.16
        );
      });

      // 7. Shot 3 Key Glint Star
      glintGrp.visible = st.showKeyGlint;
      if (st.showKeyGlint) {
        glintGrp.position.set(0.28, 1.48 + Math.sin(t * 3) * 0.015, -0.26);
        glintGrp.rotation.z = t * 2.8;
        const gs = 0.72 + Math.sin(t * 10) * 0.36;
        glintGrp.scale.setScalar(gs);
      }

      // 8. Shot 4 Macro Iron Key -> Magnet Snap + 3D Sparks + Shock Ring!
      macroKey.visible = st.showMacroFX;
      if (st.showMacroFX) {
        const p = st.keyAttachP;
        const e = 1 - Math.pow(1 - p, 3);
        macroKey.position.set(
          THREE.MathUtils.lerp(0.22, 0.0, e),
          THREE.MathUtils.lerp(0.24, 0.365, e),
          THREE.MathUtils.lerp(0.14, 0.01, e)
        );
        macroKey.rotation.set(0, 0.35 * (1 - e), THREE.MathUtils.lerp(-0.55, 0.0, e));
      }

      shockRing.visible = st.snapBurstP > 0 && st.snapBurstP < 1;
      sparks.visible = st.snapBurstP > 0 && st.snapBurstP < 1;
      if (shockRing.visible) {
        const bp = st.snapBurstP;
        shockRing.scale.setScalar(0.6 + bp * 2.8);
        (shockRing.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - bp);
        for (let i = 0; i < sparkCount; i++) {
          const ang = (i / sparkCount) * Math.PI * 2;
          const spd = 0.06 + (i % 3) * 0.04;
          dummy.position.set(
            Math.cos(ang) * spd * bp * 3.0,
            0.405 + Math.sin(bp * Math.PI) * 0.03 - bp * 0.06,
            0.01 + Math.sin(ang) * spd * bp * 3.0
          );
          dummy.scale.setScalar(Math.max(0.01, 1 - bp));
          dummy.rotation.set(bp * 6, i, bp * 4);
          dummy.updateMatrix();
          sparks.setMatrixAt(i, dummy.matrix);
        }
        sparks.instanceMatrix.needsUpdate = true;
      }

      // 9. Shot 5 Sweatdrop + "!" Mark next to Hendra
      sweatGrp.visible = st.showSweatBang;
      bangGrp.visible = st.showSweatBang;
      if (st.showSweatBang) {
        const dropCycle = ((t - 14.3) % 1.2 + 1.2) % 1.2;
        sweatGrp.position.set(0.24, 1.56 - dropCycle * 0.14, -0.34);
        bangGrp.position.set(0.32, 1.72 + Math.sin(t * 16) * 0.025, -0.34);
        bangGrp.lookAt(camPos);
      }

      // 10. Actor blocking & poses per locked shot
      const positionsByShot: Record<number, Partial<Record<DurianRole, [number, number, number]>>> = {
        1: { hendra: [0.36, 0.08, -0.34] },
        2: { slamet: [-0.74, 0.08, -0.45], ningsih: [0.0, 0.08, -0.42], hendra: [0.74, 0.08, -0.48] },
        3: { ningsih: [0.0, 0.08, -0.38] },
        4: {},
        5: { slamet: [-0.78, 0.08, -0.45], hendra: [0.0, 0.08, -0.48], arif: [0.78, 0.08, -0.45] },
        6: { hendra: [-1.02, 0.08, -0.52], ningsih: [-0.34, 0.08, -0.40], arif: [0.36, 0.08, -0.46], slamet: [1.02, 0.08, -0.48] },
      };
      const shotPos = positionsByShot[st.shotId] || {};

      (Object.keys(chars) as DurianRole[]).forEach((role) => {
        const ch = chars[role];
        const active = st.activeActors.includes(role);
        ch.group.visible = active;
        if (!active) return;
        const pos = shotPos[role];
        if (pos) {
          ch.group.position.set(pos[0], pos[1], pos[2]);
        }
        const rawPose = st.poses[role] || { expr: 'neutral' as PlumpExpr };
        // Gentle organic blink (~every 2.4s) unless expressing shock/laugh/nervous
        const roleSeed = role.length * 0.71;
        const blinkPhase = ((t + roleSeed) % 2.45 + 2.45) % 2.45;
        const allowBlink = rawPose.expr === 'neutral' || rawPose.expr === 'smile' || rawPose.expr === 'smirk' || rawPose.expr === 'sly' || rawPose.expr === 'stern';
        const expr: PlumpExpr = allowBlink && blinkPhase > 2.33 ? 'blink' : rawPose.expr;
        ch.update(camPos, {
          ...rawPose,
          expr,
          tilt: (rawPose.tilt ?? 0) + Math.sin(t * 1.9 + roleSeed) * 0.016,
        });
      });
    },
    dispose() {
      (Object.keys(chars) as DurianRole[]).forEach((r) => chars[r].dispose());
    },
  };
}
