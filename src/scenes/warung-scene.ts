/**
 * SKILS 3D — "Uang Kembalian Palsu di Warung Kopi"
 * Real Action-Verb-to-Animation 3D World!
 * - Sliding Rp 100.000 red bill (real 3D banknote w/ hidden UV "PALSU" watermark reveal!)
 * - 3D Cylindrical UV Flashlight w/ glowing purple UV beam cone sweeping across bill!
 * - Slamming coffee cup + 3D rising steam puffs
 * - Physical grab & yank of fake bill in final beat!
 * - Unobstructed signboard "WARUNG JUJUR • KEJUJURAN NO 1" in front of awning!
 */
import * as THREE from 'three';
import { createWarungChar, type WarungCharHandle, type WarungPose, type WarungRole } from '../templates/warung-rig';
import { createSignboardMesh } from '../templates/indonesian-world';
import { createAsphaltTexture, createAwningTexture, createSlattedWoodTextures, createWeatheredConcreteTextures } from '../textures';

export interface WarungState {
  t: number;
  billPos: [number, number, number];
  billRotZ: number;
  billVisible: boolean;
  uvOn: boolean;
  uvSweepP: number;      // 0..1 sweeps purple beam across banknote
  palsuGlow: number;     // 0..1 glowing red "PALSU" stamp on bill under UV!
  cupPosY: number;       // slam bounce animation
  showSweatBang: boolean;
  showSparkBurst: number; // 0..1
  actorPos: Record<WarungRole, [number, number, number]>;
  actorVis: Record<WarungRole, boolean>;
  poses: Record<WarungRole, WarungPose>;
}

export interface WarungSceneHandle {
  group: THREE.Group;
  update: (st: WarungState, camPos: THREE.Vector3) => void;
}

function makeBillTexture(isUVOverlay = false): THREE.CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const g = cv.getContext('2d')!;
  if (!isUVOverlay) {
    g.fillStyle = '#D94B50'; g.fillRect(0, 0, 512, 256);
    g.strokeStyle = '#9E262B'; g.lineWidth = 14; g.strokeRect(12, 12, 488, 232);
    g.fillStyle = '#F7DFDE'; g.beginPath(); g.arc(145, 128, 56, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#FFFFFF'; g.font = '900 58px serif'; g.textAlign = 'right';
    g.fillText('100.000', 476, 86);
    g.font = '700 24px sans-serif'; g.fillText('SERATUS RIBU', 474, 126);
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(216, 152, 252, 22);
    g.fillStyle = '#9E262B'; g.fillRect(228, 188, 228, 24);
  } else {
    g.clearRect(0, 0, 512, 256);
    g.save(); g.translate(256, 128); g.rotate(-0.18);
    g.strokeStyle = '#FF3850'; g.lineWidth = 14;
    g.strokeRect(-185, -58, 370, 116);
    g.fillStyle = '#FF3850'; g.font = '900 92px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('PALSU!', 0, 4);
    g.restore();
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

export function buildWarungScene(): WarungSceneHandle {
  const group = new THREE.Group();
  const wood = createSlattedWoodTextures();
  const concrete = createWeatheredConcreteTextures('#ECE2D0');
  const awningTex = createAwningTexture('#2B6E52', '#FAF6EE');
  const asphaltTex = createAsphaltTexture(); asphaltTex.repeat.set(6, 3);

  // Road + Sidewalk
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 20),
    new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.78 })
  );
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 7.6); road.receiveShadow = true;
  group.add(road);

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(36, 0.08, 7.5),
    new THREE.MeshStandardMaterial({ color: '#CFC6B8', roughness: 0.85 })
  );
  floor.position.set(0, 0.04, -2.3); floor.receiveShadow = true;
  group.add(floor);

  // Background Warung Kopi Building (bright cheerful cream & teal trim!)
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 5.2, 3.6),
    new THREE.MeshStandardMaterial({ color: '#EFE5D2', map: concrete, bumpMap: concrete, bumpScale: 0.015, roughness: 0.84 })
  );
  wall.position.set(0, 2.68, -4.6); wall.receiveShadow = true; wall.castShadow = true;
  group.add(wall);

  const wainscot = new THREE.Mesh(
    new THREE.BoxGeometry(9.26, 1.35, 3.66),
    new THREE.MeshStandardMaterial({ color: '#2B6E52', roughness: 0.78 })
  );
  wainscot.position.set(0, 0.75, -4.6);
  group.add(wainscot);

  // Decorative wall shelves w/ coffee jars behind counter
  const jarColors = ['#5B371F', '#E6B84A', '#D94B43', '#668B46'];
  const shelfBack = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 0.34), new THREE.MeshStandardMaterial({ color: '#7D4F2B', roughness: 0.75 }));
  shelfBack.position.set(0, 1.88, -2.72); group.add(shelfBack);
  for (let i = 0; i < 6; i++) {
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.22, 12),
      new THREE.MeshPhysicalMaterial({ color: jarColors[i % jarColors.length], roughness: 0.14, clearcoat: 1.0, envMapIntensity: 1.4 })
    );
    jar.position.set(-1.35 + i * 0.54, 2.02, -2.72); group.add(jar);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.084, 0.04, 12), new THREE.MeshStandardMaterial({ color: '#D7DCE0', metalness: 0.8, roughness: 0.2 }));
    lid.position.set(-1.35 + i * 0.54, 2.15, -2.72); group.add(lid);
  }

  // Awning & Unobstructed Signboard "WARUNG JUJUR • KEJUJURAN NO 1"
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.08, 2.1),
    new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.7 })
  );
  awning.position.set(0, 2.75, -0.75); awning.rotation.x = 0.2; awning.castShadow = true;
  group.add(awning);

  for (const px of [-2.1, 2.1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 2.65, 8), new THREE.MeshStandardMaterial({ color: '#3E4852', metalness: 0.55, roughness: 0.45 }));
    post.position.set(px, 1.40, 0.25); post.castShadow = true;
    group.add(post);
  }

  const sign = createSignboardMesh({
    width: 2.86, height: 0.60, bgColor: '#16355C', borderColor: '#F0C75E',
    title: 'WARUNG JUJUR', subtitle: 'KEJUJURAN NOMOR SATU',
  });
  sign.position.set(0, 2.48, 0.65); // 100% forward of awning edge!
  group.add(sign);

  // Wooden Counter Table (top @ y = 0.72 so ALL faces stay 100% visible!)
  const tableTopY = 0.72;
  const woodMat = new THREE.MeshStandardMaterial({ map: wood.map, bumpMap: wood.bumpMap, bumpScale: 0.02, roughness: 0.68, envMapIntensity: 0.9 });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.075, 0.88), woodMat);
  counter.position.set(0, tableTopY - 0.0375, 0.36); counter.castShadow = true; counter.receiveShadow = true;
  group.add(counter);

  const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.62, 0.72), new THREE.MeshStandardMaterial({ color: '#7D4E2A', roughness: 0.82 }));
  frontPanel.position.set(0, 0.38, 0.36); frontPanel.receiveShadow = true;
  group.add(frontPanel);

  // Coffee cup + saucer + rising 3D steam puffs!
  const cupGrp = new THREE.Group();
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.068, 0.014, 16), new THREE.MeshPhysicalMaterial({ color: '#FBF7F0', roughness: 0.14, clearcoat: 1.0 }));
  cupGrp.add(saucer);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.092, 16), new THREE.MeshPhysicalMaterial({ color: '#FBF7F0', roughness: 0.16, clearcoat: 1.0 }));
  mug.position.y = 0.052; mug.castShadow = true; cupGrp.add(mug);
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.046, 16), new THREE.MeshStandardMaterial({ color: '#2B150A', roughness: 0.12 }));
  coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.096; cupGrp.add(coffee);
  cupGrp.position.set(-0.74, tableTopY + 0.008, 0.42);
  group.add(cupGrp);

  const steamPuffs: THREE.Mesh[] = [];
  const steamMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.48 });
  for (let i = 0; i < 4; i++) {
    const sf = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), steamMat);
    group.add(sf); steamPuffs.push(sf);
  }

  // HERO PROP #1: Red Rp 100.000 Banknote + Hidden Glowing "PALSU!" UV Overlay!
  const billGrp = new THREE.Group();
  const billMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.006, 0.16),
    new THREE.MeshStandardMaterial({ map: makeBillTexture(false), roughness: 0.55 })
  );
  billMesh.castShadow = true; billGrp.add(billMesh);
  const palsuMat = new THREE.MeshBasicMaterial({ map: makeBillTexture(true), transparent: true, opacity: 0.0, depthWrite: false });
  const palsuOverlay = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.155), palsuMat);
  palsuOverlay.rotation.x = -Math.PI / 2; palsuOverlay.position.y = 0.005;
  billGrp.add(palsuOverlay);
  billGrp.position.set(0.0, tableTopY + 0.008, 0.44);
  group.add(billGrp);

  // HERO PROP #2: 3D UV Flashlight + Glowing Purple Beam Cone!
  const uvGrp = new THREE.Group();
  const uvBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.02, 0.15, 16),
    new THREE.MeshStandardMaterial({ color: '#242A34', metalness: 0.85, roughness: 0.22, envMapIntensity: 1.5 })
  );
  uvBody.rotation.z = Math.PI / 2; uvGrp.add(uvBody);
  const uvLens = new THREE.Mesh(
    new THREE.CircleGeometry(0.02, 16),
    new THREE.MeshBasicMaterial({ color: '#D08BFF' })
  );
  uvLens.rotation.y = Math.PI / 2; uvLens.position.x = 0.076; uvGrp.add(uvLens);
  const beamMat = new THREE.MeshBasicMaterial({ color: '#A855F7', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });
  const uvBeam = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.56, 20, 1, true), beamMat);
  uvBeam.rotation.z = Math.PI / 2; uvBeam.position.x = 0.35; uvGrp.add(uvBeam);
  uvGrp.visible = false;
  group.add(uvGrp);

  const uvLight = new THREE.PointLight('#B660FF', 0, 2.2, 1.8);
  group.add(uvLight);

  // 3D Sweatdrop & "!" Exclamation
  const sweatGrp = new THREE.Group();
  const dropProf = [new THREE.Vector2(0,0), new THREE.Vector2(0.036,0.012), new THREE.Vector2(0.044,0.046), new THREE.Vector2(0.024,0.095), new THREE.Vector2(0,0.135)];
  sweatGrp.add(new THREE.Mesh(new THREE.LatheGeometry(dropProf, 14), new THREE.MeshPhysicalMaterial({ color: '#8CD8FF', emissive: '#3CA7E6', emissiveIntensity: 0.42, roughness: 0.08, clearcoat: 1.0 })));
  sweatGrp.visible = false; group.add(sweatGrp);

  const bangGrp = new THREE.Group();
  const bangMat = new THREE.MeshStandardMaterial({ color: '#E6392E', emissive: '#9B1610', emissiveIntensity: 0.35 });
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.22, 0.055), bangMat); b1.position.y = 0.16;
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.072, 0.055), bangMat); b2.position.y = -0.02;
  bangGrp.add(b1, b2); bangGrp.visible = false; group.add(bangGrp);

  // Golden morning dust motes
  const dustCount = 28;
  const dust = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 6, 6), new THREE.MeshBasicMaterial({ color: '#FFF2C2', transparent: true, opacity: 0.72 }), dustCount);
  const dSeeds = Array.from({ length: dustCount }, (_, i) => ({ x: ((i * 73) % 100) / 22 - 2.2, y: 0.7 + ((i * 41) % 100) / 45, z: ((i * 59) % 100) / 36 - 1.0, ph: i * 1.1 }));
  group.add(dust);
  const dummy = new THREE.Object3D();

  // 3 Distinct Plump 2D Characters!
  const chars: Record<WarungRole, WarungCharHandle> = {
    gilang: createWarungChar('gilang', 1.70),
    rani: createWarungChar('rani', 1.64),
    herman: createWarungChar('herman', 1.73),
  };
  (Object.keys(chars) as WarungRole[]).forEach((r) => group.add(chars[r].group));

  return {
    group,
    update(st, camPos) {
      const t = st.t;

      // Banknote position + UV PALSU reveal!
      billGrp.visible = st.billVisible;
      billGrp.position.set(st.billPos[0], st.billPos[1], st.billPos[2]);
      billGrp.rotation.y = st.billRotZ;
      palsuMat.opacity = st.palsuGlow;

      // UV Flashlight beam sweep!
      uvGrp.visible = st.uvOn;
      if (st.uvOn) {
        const bx = THREE.MathUtils.lerp(-0.18, 0.16, st.uvSweepP);
        uvGrp.position.set(bx - 0.30, tableTopY + 0.24, 0.44);
        uvGrp.rotation.set(0, 0, -0.58);
        uvLight.intensity = 4.5;
        uvLight.position.set(bx, tableTopY + 0.16, 0.44);
      } else {
        uvLight.intensity = 0;
      }

      // Cup slam + steam rising
      cupGrp.position.y = tableTopY + 0.008 + st.cupPosY;
      steamPuffs.forEach((sf, i) => {
        const ph = ((t * 0.8 + i * 0.25) % 1.0 + 1.0) % 1.0;
        sf.position.set(-0.74 + Math.sin(t * 2.5 + i) * 0.03, tableTopY + 0.14 + ph * 0.34, 0.42);
        sf.scale.setScalar(0.6 + ph * 1.1);
      });

      // Dust motes
      for (let i = 0; i < dustCount; i++) {
        const sd = dSeeds[i];
        dummy.position.set(sd.x + Math.sin(t * 0.6 + sd.ph) * 0.16, sd.y + Math.sin(t * 0.45 + sd.ph) * 0.12, sd.z);
        dummy.scale.setScalar(0.7 + 0.35 * Math.sin(t * 2.2 + sd.ph));
        dummy.updateMatrix(); dust.setMatrixAt(i, dummy.matrix);
      }
      dust.instanceMatrix.needsUpdate = true;

      // Sweatdrop & "!" on Gilang when caught!
      sweatGrp.visible = st.showSweatBang;
      bangGrp.visible = st.showSweatBang;
      if (st.showSweatBang) {
        const gp = st.actorPos.gilang;
        const dc = ((t * 1.6) % 0.9 + 0.9) % 0.9;
        sweatGrp.position.set(gp[0] + 0.24, 1.56 - dc * 0.16, gp[2] + 0.12);
        bangGrp.position.set(gp[0] + 0.34, 1.75 + Math.sin(t * 18) * 0.025, gp[2] + 0.12);
        bangGrp.lookAt(camPos);
      }

      // Actors
      (Object.keys(chars) as WarungRole[]).forEach((r) => {
        const c = chars[r];
        c.group.visible = st.actorVis[r];
        if (!c.group.visible) return;
        const p = st.actorPos[r];
        c.group.position.set(p[0], p[1], p[2]);
        const roleSeed = r.length * 0.6;
        const raw = st.poses[r];
        const bp = ((t + roleSeed) % 2.4 + 2.4) % 2.4;
        const allowB = raw.expr === 'neutral' || raw.expr === 'smile' || raw.expr === 'smirk' || raw.expr === 'sly' || raw.expr === 'stern';
        c.update(camPos, {
          ...raw,
          expr: allowB && bp > 2.28 ? 'blink' : raw.expr,
          tilt: (raw.tilt ?? 0) + Math.sin(t * 2.0 + roleSeed) * 0.015,
        });
      });
    },
  };
}
