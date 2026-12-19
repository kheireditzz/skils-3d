/**
 * Ultra-HD (1024x1600, 2x supersampled!) Friend Rigs for "Detik Terakhir di Perlintasan Kereta"
 * - dina: Pastel coral-cream hoodie, blue jeans, crossbody bag, cute ponytail/bob + bangs
 * - bimo: Mustard jacket, grey cargo pants, black bucket hat, energetic expressive face
 * Smooth dark-espresso ink outlines #241612, blush ovals, nose hint, real 4-viseme lip-sync!
 */
import * as THREE from 'three';

export type FriendRole = 'dina' | 'bimo';
export type FriendExpr = 'smile' | 'laugh' | 'happy' | 'curious' | 'shock' | 'panic' | 'pucat' | 'cry' | 'relieved' | 'blink';

export interface FriendPose {
  expr: FriendExpr;
  viseme?: 0 | 1 | 2 | 3;
  lh?: [number, number];
  rh?: [number, number];
  walkPhase?: number;
  walkAmp?: number;
  tilt?: number;
  headTurn?: number;
  jumpY?: number;
  holdPhone?: boolean;
}

const INK = '#241612';
const CW = 1024;
const CH = 1600;
const BASE_W = 560;
const BASE_H = 880;

function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

function drawArm(g: CanvasRenderingContext2D, sx: number, sy: number, ex: number, ey: number, sleeve: string, skin: string, side: number) {
  const mx = (sx + ex) / 2 + side * 14;
  const my = (sy + ey) / 2 + 6;
  const ang = Math.atan2(ey - my, ex - mx);
  const p = (w: number, c: string) => {
    g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
  };
  p(30, INK); p(20, sleeve);
  g.save(); g.translate(ex, ey); g.rotate(ang);
  g.fillStyle = skin; g.strokeStyle = INK; g.lineWidth = 4.6;
  g.beginPath(); g.ellipse(5, 0, 13.5, 10.5, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(2, side * -9.5, 6.5, 4.3, side * -0.45, 0, Math.PI * 2); g.fill(); g.stroke();
  g.restore();
}

function drawLeg(g: CanvasRenderingContext2D, lx: number, hipY: number, fxOff: number, lift: number, pants: string, shoe: string, side: number) {
  const fy = -lift; const fx = lx + fxOff;
  g.beginPath();
  g.moveTo(lx - 17, hipY); g.lineTo(fx - 13, fy - 11); g.lineTo(fx + 13, fy - 11); g.lineTo(lx + 17, hipY);
  g.closePath();
  g.fillStyle = pants; g.fill(); g.strokeStyle = INK; g.lineWidth = 5.5; g.stroke();
  const sx = fx + side * 5;
  g.fillStyle = shoe; g.beginPath(); g.roundRect(sx - 18, fy - 16, 44, 16, 7); g.fill(); g.stroke();
  g.fillStyle = '#F6F3EC'; g.beginPath(); g.roundRect(sx - 19, fy - 2, 46, 8, 4); g.fill(); g.lineWidth = 3.2; g.stroke();
}

function paintFriend(cv: HTMLCanvasElement, role: FriendRole, pose: FriendPose) {
  const g = cv.getContext('2d')!;
  g.clearRect(0, 0, CW, CH);
  const isDina = role === 'dina';
  const top = isDina ? '#E88C7D' : '#D9A434';
  const pants = isDina ? '#4D6B8C' : '#535A64';
  const shoe = isDina ? '#FFFFFF' : '#2E3138';
  const skinBase = isDina ? '#F7E1C8' : '#EFCFA9';
  const skin = pose.expr === 'pucat' ? '#DEE9E4' : skinBase;

  const wA = pose.walkAmp ?? 0; const wP = pose.walkPhase ?? 0;
  const stride = Math.sin(wP) * 26 * wA;
  const bob = Math.abs(Math.sin(wP)) * 10 * wA;
  const swing = Math.sin(wP) * 22 * wA;

  g.save();
  g.scale(CW / BASE_W, CH / BASE_H);
  g.translate(BASE_W / 2, BASE_H - 34 - (pose.jumpY ?? 0));
  g.scale(1.42, 1.42);
  if (pose.tilt) g.rotate(pose.tilt);

  drawLeg(g, -23, -158 - bob * 0.35, stride, Math.max(0, Math.sin(wP)) * 18 * wA, pants, shoe, -1);
  drawLeg(g, 23, -158 - bob * 0.35, -stride, Math.max(0, -Math.sin(wP)) * 18 * wA, pants, shoe, 1);

  g.save(); g.translate(0, -bob);
  const headY = -392;
  const lh: [number, number] = pose.lh ?? [-84, -196 - swing];
  const rh: [number, number] = pose.rh ?? [84, -198 + swing];

  // Hair behind head for Dina
  if (isDina) {
    g.fillStyle = '#2B1D19'; g.strokeStyle = INK; g.lineWidth = 6.5;
    g.beginPath(); g.ellipse(0, headY + 12, 82, 88, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  }

  drawArm(g, -60, -310, lh[0], lh[1], top, skin, -1);

  // Slim torso (hoodie / jacket)
  const bp = () => {
    g.beginPath();
    g.moveTo(-60, -326); g.quadraticCurveTo(0, -342, 60, -326);
    g.lineTo(48, -154); g.quadraticCurveTo(0, -142, -48, -154); g.closePath();
  };
  g.save(); bp(); g.clip();
  g.fillStyle = top; g.fillRect(-85, -355, 170, 220);
  if (isDina) {
    // Cream drawstring hoodie pocket + crossbody strap
    g.fillStyle = '#F7E7DA'; g.fillRect(-26, -322, 52, 16);
    g.strokeStyle = '#6B4834'; g.lineWidth = 7;
    g.beginPath(); g.moveTo(-42, -330); g.lineTo(36, -156); g.stroke();
    g.fillStyle = '#D97262'; g.beginPath(); g.roundRect(-34, -220, 68, 44, 12); g.fill();
  } else {
    // Bimo mustard jacket zipper + white tee stripe
    g.fillStyle = '#F6F4EE'; g.fillRect(-16, -338, 32, 195);
    g.strokeStyle = '#9C721D'; g.lineWidth = 3.5;
    g.beginPath(); g.moveTo(-16, -334); g.lineTo(-16, -150); g.stroke();
    g.beginPath(); g.moveTo(16, -334); g.lineTo(16, -150); g.stroke();
  }
  const vg = g.createRadialGradient(-20, -270, 12, 0, -220, 110);
  vg.addColorStop(0, 'rgba(255,255,255,0.22)'); vg.addColorStop(1, 'rgba(20,12,10,0.20)');
  g.fillStyle = vg; g.fillRect(-85, -355, 170, 220);
  g.restore(); bp(); g.strokeStyle = INK; g.lineWidth = 7.5; g.stroke();

  g.fillStyle = skin; g.strokeStyle = INK; g.lineWidth = 4.6;
  g.beginPath(); g.roundRect(-13, -346, 26, 22, 5); g.fill(); g.stroke();

  drawArm(g, 60, -310, rh[0], rh[1], top, skin, 1);

  if (pose.holdPhone) {
    g.save(); g.translate(rh[0] + 6, rh[1] - 18); g.rotate(-0.18);
    g.fillStyle = '#1D222B'; g.strokeStyle = INK; g.lineWidth = 3.8;
    g.beginPath(); g.roundRect(-13, -24, 26, 46, 5); g.fill(); g.stroke();
    g.fillStyle = '#6BD4FF'; g.fillRect(-9, -19, 18, 34);
    g.restore();
  }

  // Head
  const gx = (pose.headTurn ?? 0) * 9;
  const hp = () => { g.beginPath(); g.ellipse(0, headY, 68, 66, 0, 0, Math.PI * 2); };
  g.save(); hp(); g.clip();
  const hg = g.createRadialGradient(-20, headY - 22, 10, 0, headY + 4, 88);
  hg.addColorStop(0, mix(skin, '#FFFFFF', 0.28)); hg.addColorStop(0.68, skin); hg.addColorStop(1, mix(skin, '#8A5E42', 0.20));
  g.fillStyle = hg; g.fillRect(-82, headY - 82, 164, 164);
  if (pose.expr !== 'pucat') {
    g.fillStyle = 'rgba(235,118,104,0.22)';
    g.beginPath(); g.ellipse(-36 + gx * 0.35, headY + 14, 13, 7, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(36 + gx * 0.35, headY + 14, 13, 7, 0, 0, Math.PI * 2); g.fill();
  }
  if (isDina) {
    // Cute bangs
    g.fillStyle = '#2B1D19';
    g.beginPath(); g.ellipse(0, headY - 56, 72, 34, 0, 0, Math.PI * 2); g.fill();
  } else {
    g.fillStyle = '#261B17';
    g.beginPath(); g.ellipse(0, headY - 54, 72, 30, 0, 0, Math.PI * 2); g.fill();
  }
  g.restore(); hp(); g.strokeStyle = INK; g.lineWidth = 8.2; g.stroke();

  // Bimo's Bucket Hat!
  if (!isDina) {
    g.fillStyle = '#24262C'; g.strokeStyle = INK; g.lineWidth = 5;
    g.beginPath(); g.roundRect(-62, headY - 94, 124, 42, 14); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(0, headY - 54, 82, 13, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  }

  // Eyes & brows
  const ey = headY - 4; const my = headY + 26;
  for (const s of [-1, 1]) {
    const ex = s * 24 + gx;
    if (pose.expr === 'blink') {
      g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(ex, ey + 3, 9, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    } else if (pose.expr === 'shock' || pose.expr === 'panic' || pose.expr === 'pucat' || pose.expr === 'cry') {
      g.fillStyle = '#FFFFFF'; g.strokeStyle = INK; g.lineWidth = 4.2;
      g.beginPath(); g.arc(ex, ey, 15, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = INK; g.beginPath(); g.arc(ex, ey, 4.2, 0, Math.PI * 2); g.fill();
      if (pose.expr === 'cry') {
        g.fillStyle = '#7CD4FF'; g.beginPath(); g.ellipse(ex + s * 6, ey + 18, 4.5, 8, 0, 0, Math.PI * 2); g.fill();
      }
    } else {
      g.fillStyle = INK; g.beginPath(); g.ellipse(ex, ey, 6.8, 9.2, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(ex - 2, ey - 3, 2.5, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = INK; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath();
    if (pose.expr === 'panic' || pose.expr === 'pucat' || pose.expr === 'cry') {
      g.moveTo(ex - s * 12, ey - 24); g.lineTo(ex + s * 12, ey - 16);
    } else {
      g.moveTo(ex - 12, ey - 20); g.quadraticCurveTo(ex, ey - 27, ex + 12, ey - 20);
    }
    g.stroke();
  }

  // Real 4-viseme mouth
  const mx = gx * 0.6;
  const v = pose.viseme ?? 0;
  g.strokeStyle = INK;
  if (v === 1) {
    g.fillStyle = '#3B1B1B'; g.beginPath(); g.ellipse(mx, my + 2, 12, 6, 0, 0, Math.PI * 2); g.fill(); g.lineWidth = 3.6; g.stroke();
  } else if (v === 2) {
    g.fillStyle = '#3B1616'; g.beginPath(); g.ellipse(mx, my + 4, 15, 11, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#FFFFFF'; g.fillRect(mx - 10, my - 4, 20, 4.5); g.lineWidth = 3.8; g.stroke();
  } else if (v === 3) {
    g.fillStyle = '#3B1616'; g.beginPath(); g.ellipse(mx, my + 4, 9, 12, 0, 0, Math.PI * 2); g.fill(); g.lineWidth = 3.8; g.stroke();
  } else if (pose.expr === 'shock' || pose.expr === 'panic' || pose.expr === 'cry') {
    g.fillStyle = '#3B1B1B'; g.beginPath(); g.ellipse(mx, my + 4, 11, 13, 0, 0, Math.PI * 2); g.fill(); g.lineWidth = 4; g.stroke();
  } else if (pose.expr === 'pucat') {
    g.lineWidth = 4.4; g.beginPath(); g.moveTo(mx - 14, my + 5); g.quadraticCurveTo(mx, my - 1, mx + 14, my + 5); g.stroke();
  } else {
    g.lineWidth = 4.4; g.beginPath(); g.moveTo(mx - 14, my); g.quadraticCurveTo(mx, my + 12, mx + 16, my - 2); g.stroke();
  }

  g.restore();
  g.restore();
}

export function createFriendChar(role: FriendRole, heightM = 1.66) {
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
  paintFriend(cv, role, { expr: 'smile' });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const wM = heightM * (CW / CH);
  const geo = new THREE.PlaneGeometry(wM, heightM); geo.translate(0, heightM / 2, 0);
  const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.42, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.42 });
  const group = new THREE.Group(); group.add(mesh);
  let last = '';
  return {
    group,
    update(camPos: THREE.Vector3, pose: FriendPose) {
      mesh.rotation.y = Math.atan2(camPos.x - group.position.x, camPos.z - group.position.z);
      const q: FriendPose = {
        ...pose,
        tilt: pose.tilt ? Math.round(pose.tilt * 100) / 100 : 0,
        jumpY: pose.jumpY ? Math.round(pose.jumpY) : 0,
        walkPhase: pose.walkPhase ? Math.round(pose.walkPhase * 12) / 12 : 0,
        walkAmp: pose.walkAmp ? Math.round(pose.walkAmp * 10) / 10 : 0,
      };
      const k = JSON.stringify(q);
      if (k !== last) { last = k; paintFriend(cv, role, q); tex.needsUpdate = true; }
    },
    dispose() { geo.dispose(); mat.dispose(); tex.dispose(); },
  };
}
