/**
 * SKILS 3D — "Detik Terakhir di Perlintasan Kereta"
 * Unique Brand-New Indonesian Railway Crossing World w/ Comic 3D Ink Outlines + HDR Bloom!
 * - Twin reflective steel rails + wooden sleepers + textured gravel ballast bed
 * - Animated red-white striped crossing gate swinging down + blinking HDR red sirens!
 * - Pos Jaga 04 guardhouse w/ ribbed terracotta roof, green iron fence, banana trees, signboard
 * - 3D Glowing Smartphone tumbling onto rails & snatched back by Raka!
 * - Long 3D Indonesian Passenger Train (locomotive + 2 carriages + blinding HDR headlights!)
 */
import * as THREE from 'three';
import { createHeroGanteng, type HeroPose } from '../templates/hero-ganteng-rig';
import { createFriendChar, type FriendPose } from '../templates/perlintasan-rig';
import { createSignboardMesh } from '../templates/indonesian-world';
import { createAsphaltTexture, createTerracottaRoofTextures, createWeatheredConcreteTextures } from '../textures';

export interface KeretaState {
  t: number;
  gateDownP: number;       // 0 = upright open, 1 = lowered closed
  sirenOn: boolean;
  trainX: number;          // moves smoothly from -55 -> +55
  trainVisible: boolean;
  phoneVisible: boolean;
  phonePos: [number, number, number];
  phoneRot: [number, number, number];
  showDustBurst: number;   // 0..1 when phone hits ballast / Raka dives out
  showWindStreaks: boolean;
  showBangOnDina: boolean;
  showSweatOnBimo: boolean;
  rakaPos: [number, number, number];
  dinaPos: [number, number, number];
  bimoPos: [number, number, number];
  rakaPose: HeroPose;
  dinaPose: FriendPose;
  bimoPose: FriendPose;
}

const INK_LINE = new THREE.LineBasicMaterial({ color: '#201512' });
function addInkEdges(mesh: THREE.Mesh, thresholdDeg = 28) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdDeg);
  mesh.add(new THREE.LineSegments(edges, INK_LINE));
}

function makeBallastTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#756F68'; g.fillRect(0, 0, 512, 512);
  const cols = ['#5E5851', '#8C857C', '#4A453F', '#A39C92', '#685F55'];
  for (let i = 0; i < 1600; i++) {
    g.fillStyle = cols[i % cols.length];
    g.beginPath();
    g.ellipse(Math.random() * 512, Math.random() * 512, 3 + Math.random() * 7, 2 + Math.random() * 5, Math.random() * 3, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(14, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGateStripeTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64;
  const g = cv.getContext('2d')!;
  for (let x = 0; x < 512; x += 64) {
    g.fillStyle = (x / 64) % 2 === 0 ? '#E63B32' : '#FAF8F5';
    g.fillRect(x, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBananaTree(scale = 1): THREE.Group {
  const grp = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11 * scale, 0.16 * scale, 2.5 * scale, 8),
    new THREE.MeshStandardMaterial({ color: '#6E7A42', roughness: 0.85 })
  );
  trunk.position.y = 1.25 * scale; trunk.castShadow = true; grp.add(trunk);
  const leafMat = new THREE.MeshStandardMaterial({ color: '#3F8E34', roughness: 0.72, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.55 * scale, 0.04 * scale, 0.42 * scale), leafMat);
    leaf.position.set(Math.cos(a) * 0.68 * scale, (2.35 + (i % 2) * 0.25) * scale, Math.sin(a) * 0.68 * scale);
    leaf.rotation.y = -a; leaf.rotation.z = -0.35;
    leaf.castShadow = true; addInkEdges(leaf, 30); grp.add(leaf);
  }
  return grp;
}

function buildTrain(): THREE.Group {
  const train = new THREE.Group();
  const bodyWhite = new THREE.MeshStandardMaterial({ color: '#F5F6F8', roughness: 0.35, metalness: 0.25, envMapIntensity: 1.2 });
  const kaiOrange = new THREE.MeshStandardMaterial({ color: '#E86A24', roughness: 0.38, metalness: 0.2 });
  const kaiBlue = new THREE.MeshStandardMaterial({ color: '#1B3F72', roughness: 0.4, metalness: 0.25 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#223E5C', roughness: 0.08, metalness: 0.78, clearcoat: 1.0, envMapIntensity: 1.5 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#2A2D34', metalness: 0.7, roughness: 0.35 });

  // Locomotive + 2 Passenger Carriages (total ~24m long!)
  for (let c = 0; c < 3; c++) {
    const car = new THREE.Group();
    car.position.x = -c * 8.4; // nose leads along +X direction!
    const h = 3.1; const w = 2.6; const len = 7.8;

    const hull = new THREE.Mesh(new THREE.BoxGeometry(len, h, w), bodyWhite);
    hull.position.y = 2.15; hull.castShadow = true; addInkEdges(hull); car.add(hull);

    // Lower navy band + orange racing stripe
    const bandB = new THREE.Mesh(new THREE.BoxGeometry(len + 0.04, 0.72, w + 0.04), kaiBlue);
    bandB.position.y = 1.05; car.add(bandB);
    const bandO = new THREE.Mesh(new THREE.BoxGeometry(len + 0.05, 0.42, w + 0.05), kaiOrange);
    bandO.position.y = 1.62; car.add(bandO);

    // Roof cap
    const roof = new THREE.Mesh(new THREE.BoxGeometry(len + 0.1, 0.32, w + 0.08), new THREE.MeshStandardMaterial({ color: '#58626C', roughness: 0.6 }));
    roof.position.y = 3.82; car.add(roof);

    // Side windows
    for (let wi = -2; wi <= 2; wi++) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.88), glassMat);
      win.position.set(wi * 1.42, 2.58, w / 2 + 0.02);
      car.add(win);
    }

    // Bogies / wheels
    for (const wx of [-2.4, 2.4]) {
      const bog = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.48, 2.0), wheelMat);
      bog.position.set(wx, 0.46, 0); car.add(bog);
    }

    // Locomotive nose front details + Twin Blinding HDR Headlights!
    if (c === 0) {
      const nose = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, w - 0.1), kaiOrange);
      nose.position.set(len / 2 + 0.55, 1.75, 0); addInkEdges(nose); car.add(nose);
      const frontWin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 2.0), glassMat);
      frontWin.position.set(len / 2 + 0.04, 2.86, 0); car.add(frontWin);

      const hlMat = new THREE.MeshStandardMaterial({ color: '#FFFBE6', emissive: '#FFE88A', emissiveIntensity: 3.6 });
      for (const lz of [-0.62, 0.62]) {
        const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 16), hlMat);
        hl.rotation.z = Math.PI / 2; hl.position.set(len / 2 + 1.18, 1.65, lz);
        car.add(hl);
      }
      // Volumetric headlight cone sweeping ahead along +X!
      const beamMat = new THREE.MeshBasicMaterial({ color: '#FFF2B0', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
      const beam = new THREE.Mesh(new THREE.ConeGeometry(2.2, 12.5, 18, 1, true), beamMat);
      beam.rotation.z = Math.PI / 2; beam.position.set(len / 2 + 7.2, 1.5, 0);
      car.add(beam);
      const lLight = new THREE.PointLight('#FFF0B8', 8.0, 16, 1.3);
      lLight.position.set(len / 2 + 2.4, 1.8, 0);
      car.add(lLight);
    }

    train.add(car);
  }
  return train;
}

export function buildPerlintasanScene() {
  const group = new THREE.Group();
  const ballastTex = makeBallastTexture();
  const asphaltTex = createAsphaltTexture(); asphaltTex.repeat.set(6, 2);
  const concrete = createWeatheredConcreteTextures('#E8DEC8');
  const roofTex = createTerracottaRoofTextures();

  // Grass ground plane
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 46),
    new THREE.MeshStandardMaterial({ color: '#7CA354', roughness: 0.92 })
  );
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; group.add(grass);

  // Asphalt pedestrian/crossing road running Z across the tracks
  const road = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.04, 18),
    new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.82 })
  );
  road.position.set(0, 0.02, 2.0); road.receiveShadow = true; group.add(road);

  // Raised gravel railway ballast bed along X (centered at z = -0.55)
  const trackZ = -0.55;
  const ballast = new THREE.Mesh(
    new THREE.BoxGeometry(72, 0.14, 3.1),
    new THREE.MeshStandardMaterial({ map: ballastTex, roughness: 0.94 })
  );
  ballast.position.set(0, 0.07, trackZ); ballast.receiveShadow = true; group.add(ballast);

  // Wooden sleepers + Twin Reflective Steel Rails (PMREM sky gleam!)
  const sleeperMat = new THREE.MeshStandardMaterial({ color: '#5A412C', roughness: 0.92 });
  for (let x = -28; x <= 28; x += 0.72) {
    const sl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 2.0), sleeperMat);
    sl.position.set(x, 0.16, trackZ); sl.receiveShadow = true; group.add(sl);
  }
  const railMat = new THREE.MeshStandardMaterial({ color: '#C6D0D9', metalness: 0.92, roughness: 0.22, envMapIntensity: 1.55 });
  for (const rz of [trackZ - 0.65, trackZ + 0.65]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(72, 0.11, 0.085), railMat);
    rail.position.set(0, 0.23, rz); rail.castShadow = true; addInkEdges(rail, 35); group.add(rail);
  }

  // Indonesian Pos Jaga 04 Guardhouse (comic ink outlined + ribbed terracotta roof!)
  const posGrp = new THREE.Group();
  posGrp.position.set(-2.95, 0.0, -3.55);
  const posWall = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 2.75, 2.2),
    new THREE.MeshStandardMaterial({ color: '#EFE1C2', map: concrete, bumpMap: concrete, bumpScale: 0.02, roughness: 0.85 })
  );
  posWall.position.y = 1.375; posWall.castShadow = true; posWall.receiveShadow = true; addInkEdges(posWall); posGrp.add(posWall);

  const posTrim = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.65, 2.26), new THREE.MeshStandardMaterial({ color: '#1B3F72', roughness: 0.72 }));
  posTrim.position.y = 0.35; addInkEdges(posTrim); posGrp.add(posTrim);

  const posWin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.95, 0.12), new THREE.MeshPhysicalMaterial({ color: '#2E5880', roughness: 0.1, metalness: 0.72, clearcoat: 1.0 }));
  posWin.position.set(0, 1.72, 1.12); addInkEdges(posWin); posGrp.add(posWin);

  const posRoof = new THREE.Mesh(
    new THREE.ConeGeometry(2.35, 1.15, 4),
    new THREE.MeshStandardMaterial({ map: roofTex.map, bumpMap: roofTex.bumpMap, bumpScale: 0.03, roughness: 0.78 })
  );
  posRoof.rotation.y = Math.PI / 4; posRoof.position.y = 3.28; posRoof.castShadow = true; addInkEdges(posRoof); posGrp.add(posRoof);
  group.add(posGrp);

  // Painted green iron fence along background
  const fenceMat = new THREE.MeshStandardMaterial({ color: '#2C7A4B', roughness: 0.62, metalness: 0.3 });
  for (let fx = -10; fx <= 10; fx += 1.2) {
    if (Math.abs(fx) < 2.2) continue;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 0.08), fenceMat);
    post.position.set(fx, 0.55, -2.55); addInkEdges(post); group.add(post);
  }
  const railH = new THREE.Mesh(new THREE.BoxGeometry(22, 0.07, 0.06), fenceMat);
  railH.position.set(0, 0.98, -2.55); addInkEdges(railH); group.add(railH);

  // Banana trees swaying overhead for authentic Indonesian vibe!
  const treeL = makeBananaTree(1.3); treeL.position.set(-4.8, 0, -4.6); group.add(treeL);
  const treeR = makeBananaTree(1.2); treeR.position.set(3.8, 0, -4.2); group.add(treeR);
  const treeBack = makeBananaTree(1.1); treeBack.position.set(1.2, 0, -5.2); group.add(treeBack);

  // Signboard cleanly mounted high & unobstructed!
  const sign = createSignboardMesh({
    width: 2.85, height: 0.62, bgColor: '#16355C', borderColor: '#F0C75E',
    title: 'PERLINTASAN 04', subtitle: 'UTAMAKAN SELAMAT',
  });
  sign.position.set(0.5, 3.05, -2.65);
  group.add(sign);

  // Crossing Gate Post + Animated Red-White Gate Arm + Blinking HDR Red Sirens!
  const gateBase = new THREE.Group();
  gateBase.position.set(-1.68, 0, 1.32);
  const gPost = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 2.55, 0.24),
    new THREE.MeshStandardMaterial({ color: '#E8B838', roughness: 0.55 })
  );
  gPost.position.y = 1.275; gPost.castShadow = true; addInkEdges(gPost); gateBase.add(gPost);

  const gatePivot = new THREE.Group();
  gatePivot.position.set(0.12, 1.12, 0);
  const gateArm = new THREE.Mesh(
    new THREE.BoxGeometry(3.45, 0.14, 0.08),
    new THREE.MeshStandardMaterial({ map: makeGateStripeTexture(), roughness: 0.45 })
  );
  gateArm.position.set(1.72, 0, 0); gateArm.castShadow = true; addInkEdges(gateArm); gatePivot.add(gateArm);
  gateBase.add(gatePivot);

  const sirenMatL = new THREE.MeshStandardMaterial({ color: '#5A1111', emissive: '#FF2A2A', emissiveIntensity: 0.0 });
  const sirenMatR = new THREE.MeshStandardMaterial({ color: '#5A1111', emissive: '#FF2A2A', emissiveIntensity: 0.0 });
  const sL = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), sirenMatL); sL.position.set(-0.22, 2.35, 0.16);
  const sR = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), sirenMatR); sR.position.set(0.22, 2.35, 0.16);
  gateBase.add(sL, sR);
  const sirenLight = new THREE.PointLight('#FF2828', 0, 7.5, 1.6);
  sirenLight.position.set(0, 2.35, 0.5); gateBase.add(sirenLight);
  group.add(gateBase);

  // HERO PROP: 3D Glowing Smartphone!
  const phoneGrp = new THREE.Group();
  const pBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.02, 0.22),
    new THREE.MeshStandardMaterial({ color: '#1A1E24', metalness: 0.78, roughness: 0.22, envMapIntensity: 1.5 })
  );
  pBody.castShadow = true; addInkEdges(pBody, 35); phoneGrp.add(pBody);
  const pScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.102, 0.19),
    new THREE.MeshStandardMaterial({ color: '#78DCFF', emissive: '#58C4FF', emissiveIntensity: 2.2 })
  );
  pScreen.rotation.x = -Math.PI / 2; pScreen.position.y = 0.012; phoneGrp.add(pScreen);
  phoneGrp.visible = false;
  group.add(phoneGrp);

  // 3D Passenger Train!
  const train = buildTrain();
  train.position.set(-55, 0.18, trackZ);
  train.visible = false;
  group.add(train);

  // 3D Dust puffs (phone landing / Raka jump escape) + Wind streaks (train pass!)
  const dustCount = 14;
  const dust = new THREE.InstancedMesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: '#E8DFCF', transparent: true, opacity: 0.7 }), dustCount);
  dust.visible = false; group.add(dust);
  const dummy = new THREE.Object3D();

  const windGrp = new THREE.Group();
  const wMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.55 });
  for (let i = 0; i < 8; i++) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 0.04), wMat);
    line.position.set(-2 + i * 0.7, 0.9 + (i % 3) * 0.8, 0.65 + (i % 2) * 0.5);
    windGrp.add(line);
  }
  windGrp.visible = false; group.add(windGrp);

  // 3D Exclamation "!" on Dina & Glossy Sweatdrop on Bimo
  const bangGrp = new THREE.Group();
  const bangMat = new THREE.MeshStandardMaterial({ color: '#E6392E', emissive: '#A51812', emissiveIntensity: 0.45 });
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.055), bangMat); b1.position.y = 0.16;
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.074, 0.055), bangMat); b2.position.y = -0.02;
  bangGrp.add(b1, b2); bangGrp.visible = false; group.add(bangGrp);

  const sweatGrp = new THREE.Group();
  const dp = [new THREE.Vector2(0,0), new THREE.Vector2(0.036,0.012), new THREE.Vector2(0.044,0.046), new THREE.Vector2(0.024,0.095), new THREE.Vector2(0,0.135)];
  sweatGrp.add(new THREE.Mesh(new THREE.LatheGeometry(dp, 14), new THREE.MeshPhysicalMaterial({ color: '#8CD8FF', emissive: '#3CA7E6', emissiveIntensity: 0.45, roughness: 0.08, clearcoat: 1.0 })));
  sweatGrp.visible = false; group.add(sweatGrp);

  // Cast (Raka Ultra-HD + Dina Ultra-HD + Bimo Ultra-HD!)
  const raka = createHeroGanteng(1.78);
  const dina = createFriendChar('dina', 1.66);
  const bimo = createFriendChar('bimo', 1.70);
  group.add(raka.group, dina.group, bimo.group);

  return {
    group,
    update(st: KeretaState, camPos: THREE.Vector3) {
      const t = st.t;

      // Gate arm swings smoothly upright (1.42 rad) -> closed horizontal (0.0 rad)!
      gatePivot.rotation.z = THREE.MathUtils.lerp(1.42, 0.0, st.gateDownP);

      // Blinking alternating HDR red siren lamps!
      if (st.sirenOn) {
        const alt = Math.sin(t * 14.0) > 0;
        sirenMatL.emissiveIntensity = alt ? 4.2 : 0.1;
        sirenMatR.emissiveIntensity = alt ? 0.1 : 4.2;
        sirenLight.intensity = 6.0;
      } else {
        sirenMatL.emissiveIntensity = 0; sirenMatR.emissiveIntensity = 0; sirenLight.intensity = 0;
      }

      // Train roar!
      train.visible = st.trainVisible;
      if (st.trainVisible) train.position.x = st.trainX;

      // Smartphone 3D prop!
      phoneGrp.visible = st.phoneVisible;
      phoneGrp.position.set(...st.phonePos);
      phoneGrp.rotation.set(...st.phoneRot);

      // Dust burst
      dust.visible = st.showDustBurst > 0 && st.showDustBurst < 1;
      if (dust.visible) {
        const p = st.showDustBurst;
        for (let i = 0; i < dustCount; i++) {
          const ang = (i / dustCount) * Math.PI * 2;
          dummy.position.set(st.phonePos[0] + Math.cos(ang) * p * 0.75, 0.18 + Math.sin(p * Math.PI) * 0.25, st.phonePos[2] + Math.sin(ang) * p * 0.65);
          dummy.scale.setScalar(Math.max(0.01, (1 - p) * 1.1));
          dummy.updateMatrix(); dust.setMatrixAt(i, dummy.matrix);
        }
        dust.instanceMatrix.needsUpdate = true;
      }

      // Wind streaks during train flyby
      windGrp.visible = st.showWindStreaks;
      if (st.showWindStreaks) {
        windGrp.position.x = ((t * 18) % 8) - 4;
      }

      // Banana trees gentle wind sway
      treeL.rotation.z = Math.sin(t * 1.4) * 0.025;
      treeR.rotation.z = Math.cos(t * 1.3) * 0.025;

      // "!" & sweatdrop FX
      bangGrp.visible = st.showBangOnDina;
      if (st.showBangOnDina) {
        bangGrp.position.set(st.dinaPos[0] + 0.28, 1.85 + Math.sin(t * 18) * 0.03, st.dinaPos[2] + 0.14);
        bangGrp.lookAt(camPos);
      }
      sweatGrp.visible = st.showSweatOnBimo;
      if (st.showSweatOnBimo) {
        const dc = ((t * 1.6) % 0.9 + 0.9) % 0.9;
        sweatGrp.position.set(st.bimoPos[0] + 0.25, 1.66 - dc * 0.18, st.bimoPos[2] + 0.14);
      }

      // Cast positions + organic blink
      raka.group.position.set(...st.rakaPos);
      dina.group.position.set(...st.dinaPos);
      bimo.group.position.set(...st.bimoPos);

      const blink = (seed: number, expr: string) =>
        (expr === 'smile' || expr === 'confident' || expr === 'curious') && (((t + seed) % 2.5 + 2.5) % 2.5) > 2.38;

      raka.update(camPos, { ...st.rakaPose, expr: blink(0.3, st.rakaPose.expr) ? 'blink' : st.rakaPose.expr });
      dina.update(camPos, { ...st.dinaPose, expr: blink(1.1, st.dinaPose.expr) ? 'blink' : st.dinaPose.expr });
      bimo.update(camPos, { ...st.bimoPose, expr: blink(1.9, st.bimoPose.expr) ? 'blink' : st.bimoPose.expr });
    },
  };
}
