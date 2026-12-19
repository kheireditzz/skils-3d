/**
 * SKILS 3D — 3 Hyper-Local Stylized PBR Indonesian Scenes
 * Built strictly on top of threejs-drama-short skill templates.
 */
import * as THREE from 'three';
import {
  createCharacterBillboard,
  type CharacterHandle,
  type Expression,
} from '../templates/character-rig';
import {
  createBoundaryLaser,
  createInteractiveGrass,
  createSignboardMesh,
  createTorenAir,
} from '../templates/indonesian-world';
import {
  createAsphaltTexture,
  createAwningTexture,
  createBanknoteTexture,
  createPaperSlipTexture,
  createRollingDoorTextures,
  createSlattedWoodTextures,
  createTerracottaRoofTextures,
  createTileFloorTexture,
  createWeatheredConcreteTextures,
  createWhiteboardTexture,
} from '../textures';

export type SceneId = 'kantin' | 'garasi' | 'toren';

export interface DramaSceneBundle {
  group: THREE.Group;
  hero: CharacterHandle;
  characters: CharacterHandle[];
  defaultLight: 'GOLDEN_AERIAL' | 'DAY_CLEAR' | 'INDOOR_CANTEEN' | 'NIGHT_DRAMATIC';
  update: (time: number, cameraPos: THREE.Vector3) => void;
  setHeroExpr: (expr: Expression) => void;
  defaultCam: { pos: [number, number, number]; look: [number, number, number]; fov: number };
}

function makeTree(x: number, z: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * scale, 0.22 * scale, 2.6 * scale, 8),
    new THREE.MeshStandardMaterial({ color: '#5E4431', roughness: 0.92 })
  );
  trunk.position.y = 1.3 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const greens = ['#3C742C', '#4A8834', '#2F5F23'];
  for (let i = 0; i < 4; i++) {
    const blob = new THREE.Mesh(
      new THREE.DodecahedronGeometry((0.95 + (i % 2) * 0.25) * scale, 1),
      new THREE.MeshStandardMaterial({ color: greens[i % greens.length], roughness: 0.85 })
    );
    blob.position.set(
      (Math.sin(i * 2.1) * 0.52) * scale,
      (2.7 + (i % 2) * 0.45) * scale,
      (Math.cos(i * 2.1) * 0.45) * scale
    );
    blob.castShadow = true;
    blob.receiveShadow = true;
    g.add(blob);
  }
  g.position.set(x, 0, z);
  return g;
}

function makeExcavator(): THREE.Group {
  const g = new THREE.Group();
  const yellow = new THREE.MeshStandardMaterial({ color: '#F0BD1A', roughness: 0.34, metalness: 0.22 });
  const dark = new THREE.MeshStandardMaterial({ color: '#272C33', roughness: 0.72, metalness: 0.35 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#9EC6DF',
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.58,
  });

  // Twin treads
  for (const side of [-0.62, 0.62]) {
    const tread = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 2.5), dark);
    tread.position.set(side, 0.23, 0);
    tread.castShadow = true;
    tread.receiveShadow = true;
    g.add(tread);
  }

  // Chassis + Rotating Cab Body
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.72, 1.95), yellow);
  body.position.set(0, 0.88, 0.15);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.15, 1.05), yellow);
  cab.position.set(-0.28, 1.56, -0.2);
  cab.castShadow = true;
  g.add(cab);

  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.92), glass);
  cabGlass.position.set(-0.28, 1.62, -0.25);
  g.add(cabGlass);

  // Articulated Boom
  const boom = new THREE.Group();
  boom.position.set(0.32, 1.18, -0.58);
  boom.rotation.x = 0.68;
  const boomMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.35, 0.32), yellow);
  boomMesh.position.y = 1.12;
  boomMesh.castShadow = true;
  boom.add(boomMesh);

  // Stick
  const stick = new THREE.Group();
  stick.position.set(0, 2.18, 0);
  stick.rotation.x = -1.65;
  const stickMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.85, 0.24), yellow);
  stickMesh.position.y = 0.92;
  stickMesh.castShadow = true;
  stick.add(stickMesh);

  // Hydraulic piston detail
  const piston = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 1.1, 8),
    new THREE.MeshStandardMaterial({ color: '#C8CFD8', metalness: 0.78, roughness: 0.22 })
  );
  piston.position.set(0, 1.35, -0.2);
  piston.rotation.x = 0.25;
  boom.add(piston);

  // Bucket
  const bucket = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.62), dark);
  bucket.position.set(0, 1.82, 0.26);
  bucket.rotation.x = 0.45;
  bucket.castShadow = true;
  stick.add(bucket);

  boom.add(stick);
  g.add(boom);
  return g;
}

function makeGpsPole(): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 2.15, 8),
    new THREE.MeshStandardMaterial({ color: '#F0BC24', roughness: 0.35 })
  );
  pole.position.y = 1.075;
  pole.castShadow = true;
  g.add(pole);

  const dome = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.16, 0.11, 16),
    new THREE.MeshStandardMaterial({ color: '#F2F5F8', roughness: 0.25 })
  );
  dome.position.y = 2.16;
  g.add(dome);
  return g;
}

/* ============================================================
 * SCENE 1: KANTIN KANTOR (Arisan Kantor Drama + Reflective Glass + Ruko Street)
 * ============================================================ */
export function buildKantinScene(): DramaSceneBundle {
  const group = new THREE.Group();

  // Floor (ceramic tiles)
  const tileTex = createTileFloorTexture(8, 8);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 14),
    new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.48 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Back glass storefront wall + aluminum mullions
  const frameMat = new THREE.MeshStandardMaterial({ color: '#8F98A2', metalness: 0.58, roughness: 0.35 });
  const lowerWall = new THREE.Mesh(
    new THREE.BoxGeometry(12, 1.05, 0.2),
    new THREE.MeshStandardMaterial({ color: '#7D2E20', roughness: 0.78 })
  );
  lowerWall.position.set(0, 0.525, -2.55);
  lowerWall.receiveShadow = true;
  group.add(lowerWall);

  // Glass panes
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 2.8),
    new THREE.MeshPhysicalMaterial({
      color: '#D7ECFF',
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.22,
    })
  );
  glass.position.set(0, 2.45, -2.54);
  group.add(glass);

  for (let mx = -4.5; mx <= 4.5; mx += 2.25) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.9, 0.16), frameMat);
    mullion.position.set(mx, 2.45, -2.54);
    group.add(mullion);
  }
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(12, 0.18, 0.22), frameMat);
  topBeam.position.set(0, 3.85, -2.54);
  group.add(topBeam);

  // Ironic overhead company plaque
  const jujurSign = createSignboardMesh({
    width: 3.6,
    height: 0.85,
    bgColor: '#1E3C7A',
    borderColor: '#F3B82B',
    title: 'JUJUR ITU BUDAYA',
    subtitle: 'Nilai Perusahaan No. 1 · PT Mitra Andalan',
  });
  jujurSign.position.set(0.4, 4.35, -2.42);
  group.add(jujurSign);

  // Left Whiteboard (ARISAN KANTOR 2026)
  const wbTex = createWhiteboardTexture();
  const whiteboard = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.65, 0.06),
    new THREE.MeshStandardMaterial({
      map: wbTex,
      emissive: '#FFFFFF',
      emissiveMap: wbTex,
      emissiveIntensity: 0.16,
      roughness: 0.35,
    })
  );
  whiteboard.position.set(-2.35, 2.55, -2.42);
  group.add(whiteboard);

  // Slatted Wooden Canteen Table & Benches
  const wood = createSlattedWoodTextures(1, 2);
  const woodMat = new THREE.MeshStandardMaterial({
    map: wood.map,
    bumpMap: wood.bumpMap,
    bumpScale: 0.025,
    roughness: 0.58,
  });
  const legMat = new THREE.MeshStandardMaterial({ color: '#22262C', roughness: 0.5, metalness: 0.4 });

  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.1, 1.28), woodMat);
  tableTop.position.set(0, 0.78, 0.3);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  group.add(tableTop);

  for (const lx of [-1.62, 1.62]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.78, 1.05), legMat);
    leg.position.set(lx, 0.39, 0.3);
    leg.castShadow = true;
    group.add(leg);
  }
  for (const bz of [-0.62, 1.22]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.07, 0.34), woodMat);
    bench.position.set(0, 0.46, bz);
    bench.castShadow = true;
    bench.receiveShadow = true;
    group.add(bench);
  }

  // Arisan Glass Jar with Red Lid
  const jar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 0.32, 20),
    new THREE.MeshPhysicalMaterial({ color: '#EDF4FA', transparent: true, opacity: 0.65, roughness: 0.12 })
  );
  jar.position.set(-0.55, 0.99, 0.48);
  jar.castShadow = true;
  group.add(jar);
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.06, 20),
    new THREE.MeshStandardMaterial({ color: '#D42D24', roughness: 0.35 })
  );
  lid.position.set(-0.55, 1.17, 0.48);
  group.add(lid);

  // Evidence Paper Slips scattered on table
  const slipDedi = createPaperSlipTexture('DEDI');
  const slipBu = createPaperSlipTexture('BU DEDI');
  const slipPos: Array<[number, number, number, THREE.CanvasTexture]> = [
    [-0.1, 0.2, 0.18, slipDedi],
    [0.32, 0.05, -0.12, slipBu],
    [0.12, 0.52, -0.05, slipBu],
    [0.62, 0.42, 0.14, slipDedi],
    [0.98, 0.22, -0.22, slipDedi],
    [-0.08, -0.1, 0.09, slipDedi],
  ];
  for (const [sx, sz, rot, tex] of slipPos) {
    const s = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.14),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide })
    );
    s.rotation.x = -Math.PI / 2;
    s.rotation.z = rot;
    s.position.set(sx, 0.838, sz);
    group.add(s);
  }

  // Red Rp100.000 banknote stack
  const noteTex = createBanknoteTexture();
  const note = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.14),
    new THREE.MeshStandardMaterial({ map: noteTex, roughness: 0.78 })
  );
  note.rotation.x = -Math.PI / 2;
  note.rotation.z = -0.35;
  note.position.set(-1.12, 0.84, 0.16);
  group.add(note);

  // Plate + snack + iced cup with green straw
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.12, 0.03, 20),
    new THREE.MeshStandardMaterial({ color: '#F5F6F8', roughness: 0.25 })
  );
  plate.position.set(1.25, 0.85, 0.45);
  group.add(plate);
  const bakpao = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65),
    new THREE.MeshStandardMaterial({ color: '#F7EFE0', roughness: 0.9 })
  );
  bakpao.position.set(1.25, 0.87, 0.45);
  group.add(bakpao);
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.042, 0.18, 14),
    new THREE.MeshPhysicalMaterial({ color: '#D3AE89', transparent: true, opacity: 0.88, roughness: 0.2 })
  );
  cup.position.set(0.9, 0.92, 0.72);
  group.add(cup);
  const straw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.28, 6),
    new THREE.MeshStandardMaterial({ color: '#27A844', roughness: 0.4 })
  );
  straw.position.set(0.91, 1.02, 0.72);
  straw.rotation.z = -0.18;
  group.add(straw);

  // Exterior Ruko Street visible through canteen window
  const streetAsphalt = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 10),
    new THREE.MeshStandardMaterial({ map: createAsphaltTexture(), roughness: 0.88 })
  );
  streetAsphalt.rotation.x = -Math.PI / 2;
  streetAsphalt.position.set(0, -0.02, -6.8);
  group.add(streetAsphalt);

  const rukoData = [
    { x: -3.2, col: '#BFA782', awning: '#E8A821', title: 'WARUNG BAHARI' },
    { x: 0.8, col: '#9B4837', awning: '#2A6CB8', title: 'BENGKEL MOTOR JAYA' },
    { x: 4.8, col: '#B6C0BA', awning: '#2E8C54', title: 'TOKO BERKAH' },
  ];
  for (const r of rukoData) {
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 5.2, 2.2),
      new THREE.MeshStandardMaterial({ map: createWeatheredConcreteTextures(r.col, false), roughness: 0.82 })
    );
    b.position.set(r.x, 2.6, -10.8);
    group.add(b);
    const aw = new THREE.Mesh(
      new THREE.BoxGeometry(3.5, 0.14, 1.15),
      new THREE.MeshStandardMaterial({ map: createAwningTexture(r.awning), roughness: 0.7 })
    );
    aw.position.set(r.x, 2.45, -9.25);
    aw.rotation.x = 0.25;
    group.add(aw);
    const sign = createSignboardMesh({
      width: 3.1,
      height: 0.6,
      bgColor: r.awning,
      title: r.title,
      textColor: r.awning === '#E8A821' ? '#1E1E1E' : '#FFFFFF',
    });
    sign.position.set(r.x, 3.0, -9.65);
    group.add(sign);
  }
  group.add(makeTree(-1.1, -6.6, 0.9));

  // Cast Characters (seated height boosted slightly so batik + lanyard shine above table!)
  const hero = createCharacterBillboard({
    id: 'dedi',
    label: 'DEDI',
    outfit: 'batik_maroon',
    lanyardColor: '#248C9E',
    mustache: true,
    expression: 'smug_grin',
    armLeftAngle: 0.35,
    armRightAngle: -0.75,
  });
  hero.group.position.set(0.05, 0.28, -0.72);
  group.add(hero.group);

  const arman = createCharacterBillboard({
    id: 'arman',
    label: 'ARMAN',
    outfit: 'office_blue',
    lanyardColor: '#2563EB',
    expression: 'calm_smirk',
  });
  arman.group.position.set(-1.12, 0.24, -0.46);
  group.add(arman.group);

  const siska = createCharacterBillboard({
    id: 'siska',
    outfit: 'cardigan_mustard',
    headband: '#DE5C63',
    expression: 'suspicious',
  });
  siska.group.position.set(1.18, 0.24, -0.44);
  group.add(siska.group);

  const characters = [hero, arman, siska];

  return {
    group,
    hero,
    characters,
    defaultLight: 'INDOOR_CANTEEN',
    defaultCam: { pos: [-0.22, 1.72, 4.45], look: [0.05, 1.52, -0.8], fov: 44 },
    update(time, cameraPos) {
      characters.forEach((c, idx) => {
        const blink = Math.sin(time * 2.1 + idx * 1.9) > 0.97;
        c.update(time, cameraPos, { blink, talkRms: idx === 0 ? Math.abs(Math.sin(time * 5.2)) * 0.45 : 0 });
      });
    },
    setHeroExpr(expr) {
      hero.setExpression(expr);
    },
  };
}

/* ============================================================
 * SCENE 2: KOMPLEK GARASI (Golden Aerial Hook + Excavator + Boundary Laser)
 * ============================================================ */
export function buildGarasiScene(): DramaSceneBundle {
  const group = new THREE.Group();

  // Base terrain + lawn
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 46),
    new THREE.MeshStandardMaterial({ color: '#455A2D', roughness: 0.96 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Asphalt street
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 6.2),
    new THREE.MeshStandardMaterial({ map: createAsphaltTexture(), roughness: 0.85 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.01, 4.6);
  road.receiveShadow = true;
  group.add(road);

  // Interactive wild grass kept strictly inside the grassy construction lot (clear of driveway & road!)
  const grass = createInteractiveGrass({ count: 2800, areaWidth: 8.2, areaDepth: 8.6, bladeHeight: 0.56 });
  grass.mesh.position.set(6.0, 0, -2.9);
  group.add(grass.mesh);

  // Left Neighbor House (Terracotta Roof)
  const concreteWhite = createWeatheredConcreteTextures('#CBC8C1', true);
  const roofTex = createTerracottaRoofTextures(3, 2);
  const mainHouse = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 3.6, 8.2),
    new THREE.MeshStandardMaterial({ map: concreteWhite, roughness: 0.86 })
  );
  mainHouse.position.set(-4.2, 1.8, -2.4);
  mainHouse.castShadow = true;
  mainHouse.receiveShadow = true;
  group.add(mainHouse);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(6.2, 2.3, 4),
    new THREE.MeshStandardMaterial({
      map: roofTex.map,
      bumpMap: roofTex.bumpMap,
      bumpScale: 0.05,
      roughness: 0.72,
    })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.set(-4.2, 4.7, -2.4);
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  // Disputed Garage with Corrugated Rolling Door
  const garage = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 3.25, 5.2),
    new THREE.MeshStandardMaterial({ map: createWeatheredConcreteTextures('#A4AAB0', true), roughness: 0.84 })
  );
  garage.position.set(-0.2, 1.625, -1.2);
  garage.castShadow = true;
  garage.receiveShadow = true;
  group.add(garage);

  const shutterTex = createRollingDoorTextures();
  const shutter = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.45),
    new THREE.MeshStandardMaterial({
      map: shutterTex.map,
      bumpMap: shutterTex.bumpMap,
      bumpScale: 0.06,
      metalness: 0.42,
      roughness: 0.48,
    })
  );
  shutter.position.set(-0.2, 1.25, 1.42);
  group.add(shutter);

  // Low front fence wall
  const fence = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 0.9, 0.25),
    new THREE.MeshStandardMaterial({ map: createWeatheredConcreteTextures('#D2CFC8', true), roughness: 0.9 })
  );
  fence.position.set(-5.8, 0.45, 1.5);
  fence.castShadow = true;
  fence.receiveShadow = true;
  group.add(fence);

  // Opposite foreground house roof for framing aerial shot
  const oppRoof = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 0.5, 5.0),
    new THREE.MeshStandardMaterial({ map: roofTex.map, bumpMap: roofTex.bumpMap, bumpScale: 0.05, roughness: 0.72 })
  );
  oppRoof.position.set(-3.2, 3.6, 10.2);
  oppRoof.castShadow = true;
  group.add(oppRoof);

  // Signboard inside construction lot
  const rukoSign = createSignboardMesh({
    width: 3.1,
    height: 1.15,
    bgColor: '#194FA3',
    borderColor: '#FFE047',
    title: 'RUKO 2 LANTAI',
    subtitle: 'SEGERA DIBANGUN',
  });
  rukoSign.position.set(5.4, 2.35, -3.5);
  rukoSign.rotation.y = -0.35;
  group.add(rukoSign);

  // Hero Articulated Yellow Excavator
  const excavator = makeExcavator();
  excavator.position.set(3.2, 0, -0.4);
  excavator.rotation.y = -1.12;
  group.add(excavator);

  // Glowing HDR vertical orange boundary laser stake
  const laser = createBoundaryLaser(3.4);
  laser.position.set(1.25, 0, 1.45);
  group.add(laser);

  // Rear concrete house with iconic Toren Air (ties Garasi -> Toren narrative continuity)
  const rearBlock = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 3.3, 4.4),
    new THREE.MeshStandardMaterial({ map: createWeatheredConcreteTextures('#9EA4A9', true), roughness: 0.88 })
  );
  rearBlock.position.set(0.3, 1.65, -7.8);
  rearBlock.castShadow = true;
  rearBlock.receiveShadow = true;
  group.add(rearBlock);
  const rearToren = createTorenAir(1.0);
  rearToren.position.set(0.75, 3.3, -7.6);
  group.add(rearToren);

  // Trees
  group.add(makeTree(8.5, -5.2, 1.25));
  group.add(makeTree(-9.5, -4.5, 1.15));

  // Cast Characters
  const hero = createCharacterBillboard({
    id: 'burhan',
    outfit: 'flannel_red',
    mustache: true,
    expression: 'angry',
    armLeftAngle: 0.85,
    armRightAngle: -0.95,
  });
  hero.group.position.set(0.65, 0, 2.05);
  group.add(hero.group);

  const hadi = createCharacterBillboard({
    id: 'hadi',
    outfit: 'office_slate',
    glasses: true,
    expression: 'calm_smirk',
  });
  hadi.group.position.set(1.95, 0, 2.65);
  group.add(hadi.group);

  const pakRt = createCharacterBillboard({
    id: 'rt04',
    label: 'RT 04',
    outfit: 'batik_vest_rt',
    lanyardColor: '#D47228',
    mustache: true,
    expression: 'suspicious',
  });
  pakRt.group.position.set(3.05, 0, 2.45);
  group.add(pakRt.group);

  const bpn = createCharacterBillboard({
    id: 'bpn',
    label: 'BPN',
    outfit: 'bpn_vest',
    lanyardColor: '#E66E24',
    expression: 'neutral',
  });
  bpn.group.position.set(4.55, 0, 1.65);
  group.add(bpn.group);

  const characters = [hero, hadi, pakRt, bpn];
  const charPosList = characters.map((c) => c.group.position);

  return {
    group,
    hero,
    characters,
    defaultLight: 'GOLDEN_AERIAL',
    defaultCam: { pos: [3.2, 13.5, 12.2], look: [1.1, 0.8, 0.2], fov: 40 },
    update(time, cameraPos) {
      grass.update(time, charPosList);
      characters.forEach((c, idx) => {
        const blink = Math.sin(time * 1.9 + idx * 2.3) > 0.97;
        c.update(time, cameraPos, { blink });
      });
    },
    setHeroExpr(expr) {
      hero.setExpression(expr);
    },
  };
}

/* ============================================================
 * SCENE 3: BELAKANG TOREN (Double-Twist Rear Yard + Clothesline + Interactive Grass Bend)
 * ============================================================ */
export function buildTorenScene(): DramaSceneBundle {
  const group = new THREE.Group();

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 36),
    new THREE.MeshStandardMaterial({ color: '#394E22', roughness: 0.96 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Dense tall interactive grass (bends away from characters!)
  const grass = createInteractiveGrass({ count: 4800, areaWidth: 16, areaDepth: 14, bladeHeight: 0.56 });
  grass.mesh.position.set(0, 0, 0.2);
  group.add(grass.mesh);

  // Weathered Concrete Rear Building
  const wallTex = createWeatheredConcreteTextures('#9EA4A8', true);
  const house = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 3.25, 4.6),
    new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.88 })
  );
  house.position.set(0, 1.625, -3.5);
  house.castShadow = true;
  house.receiveShadow = true;
  group.add(house);

  // Dark fascia roof trim
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(6.15, 0.22, 4.95),
    new THREE.MeshStandardMaterial({ color: '#272D36', roughness: 0.65 })
  );
  trim.position.set(0, 3.28, -3.5);
  group.add(trim);

  // Barred Security Windows
  const barMat = new THREE.MeshStandardMaterial({ color: '#1F252E', metalness: 0.55, roughness: 0.4 });
  for (const wx of [-1.45, 1.35]) {
    const win = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.95),
      new THREE.MeshStandardMaterial({ color: '#16202E', roughness: 0.2 })
    );
    win.position.set(wx, 1.75, -1.18);
    group.add(win);
    for (let bx = -0.45; bx <= 0.45; bx += 0.22) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.95, 0.04), barMat);
      bar.position.set(wx + bx, 1.75, -1.16);
      group.add(bar);
    }
  }

  // Iconic Orange Toren Air + PVC Pipe
  const toren = createTorenAir(1.08);
  toren.position.set(0.85, 3.38, -3.2);
  group.add(toren);

  const pvc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 3.1, 8),
    new THREE.MeshStandardMaterial({ color: '#DCE1E6', roughness: 0.45 })
  );
  pvc.position.set(1.92, 1.8, -1.14);
  group.add(pvc);

  // Glowing vertical orange boundary encroachment line cutting across rear kitchen wall
  const laser = createBoundaryLaser(3.65);
  laser.position.set(-1.95, 0, -1.06);
  group.add(laser);

  // Clothesline with swaying colorful sarongs/towels
  const clothColors = ['#B6372E', '#2A854B', '#E5B230', '#C9443B'];
  const cloths: THREE.Mesh[] = [];
  clothColors.forEach((col, i) => {
    const cm = new THREE.Mesh(
      new THREE.PlaneGeometry(0.4, 0.85, 1, 4),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.86, side: THREE.DoubleSide })
    );
    cm.position.set(1.9 + i * 0.44, 1.52, -0.5);
    cm.castShadow = true;
    group.add(cm);
    cloths.push(cm);
  });

  // Background lush trees (pushed back so toren silhouette stays crystal clear!)
  group.add(makeTree(-4.2, -11.5, 1.65));
  group.add(makeTree(4.6, -12.2, 1.5));

  // GPS Surveyor Pole
  const gps = makeGpsPole();
  gps.position.set(0.32, 0, 0.15);
  group.add(gps);

  // Cast Characters
  const hero = createCharacterBillboard({
    id: 'burhan_toren',
    outfit: 'flannel_red',
    mustache: true,
    expression: 'pale_panic',
  });
  hero.group.position.set(-1.05, 0, 1.35);
  group.add(hero.group);

  const bpn = createCharacterBillboard({
    id: 'bpn_toren',
    label: 'BPN',
    outfit: 'bpn_vest',
    lanyardColor: '#E66E24',
    expression: 'eyebrow_raise',
  });
  bpn.group.position.set(0.05, 0, 0.45);
  group.add(bpn.group);

  const hadi = createCharacterBillboard({
    id: 'hadi_toren',
    outfit: 'office_slate',
    glasses: true,
    expression: 'cold_win',
  });
  hadi.group.position.set(1.18, 0, 1.48);
  group.add(hadi.group);

  const characters = [hero, bpn, hadi];
  const charPosList = characters.map((c) => c.group.position);

  return {
    group,
    hero,
    characters,
    defaultLight: 'DAY_CLEAR',
    defaultCam: { pos: [0.08, 1.52, 4.95], look: [0.05, 1.48, -1.6], fov: 40 },
    update(time, cameraPos) {
      grass.update(time, charPosList);
      cloths.forEach((cm, i) => {
        cm.rotation.x = Math.sin(time * 2.2 + i * 0.9) * 0.08;
      });
      characters.forEach((c, idx) => {
        const blink = Math.sin(time * 1.8 + idx * 2.1) > 0.975;
        c.update(time, cameraPos, { blink });
      });
    },
    setHeroExpr(expr) {
      hero.setExpression(expr);
    },
  };
}
