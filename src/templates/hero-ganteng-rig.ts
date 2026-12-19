/**
 * Reusable Stylish Slim Handsome Protagonist Rig ("Hero Ganteng — Raka")
 * - Lean athletic tapered torso (NOT chubby/pear-belly!)
 * - Crisp open navy smart-casual overshirt/jacket over clean white crew tee
 * - Tailored slim beige/khaki chino trousers w/ leather belt & buckle
 * - Sleek white-and-navy minimalist sneakers
 * - Neat modern swept hair w/ glossy sheen highlight, sharp confident brows & warm eyes
 * - Supports real 4-viseme audio-driven lip-sync, walk stride, reach/grab, whisper, point & props!
 */
import * as THREE from 'three';

export type HeroExpr =
  | 'confident'
  | 'smile'
  | 'smirk'
  | 'talk'
  | 'curious'
  | 'serious'
  | 'shock'
  | 'laugh'
  | 'blink';

export interface HeroPose {
  expr: HeroExpr;
  viseme?: 0 | 1 | 2 | 3;
  lh?: [number, number];
  rh?: [number, number];
  walkPhase?: number;
  walkAmp?: number;
  tilt?: number;
  headTurn?: number;
  whisper?: boolean;
  jacketColor?: string;
  pantsColor?: string;
  holdPhone?: boolean;
  holdKey?: boolean;
  holdCard?: boolean;
}

const INK = '#241612';
// Ultra-HD 2x supersampled canvas (1024x1600) — razor-sharp even in extreme close-ups!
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

function drawSlimArm(
  g: CanvasRenderingContext2D,
  sx: number, sy: number, ex: number, ey: number,
  jacket: string, skin: string, side: number
) {
  const mx = (sx + ex) / 2 + side * 12;
  const my = (sy + ey) / 2 + 6;
  const ang = Math.atan2(ey - my, ex - mx);

  const path = (w: number, col: string) => {
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
  };
  path(31, INK);
  path(21, jacket);
  // Crisp white cuff peeking out
  const t = 0.84;
  const cx = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * mx + t * t * ex;
  const cy = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * my + t * t * ey;
  g.strokeStyle = INK; g.lineWidth = 28;
  g.beginPath(); g.moveTo(cx, cy); g.lineTo(ex, ey); g.stroke();
  g.strokeStyle = '#F7F6F2'; g.lineWidth = 20;
  g.beginPath(); g.moveTo(cx, cy); g.lineTo(ex, ey); g.stroke();

  // Neat tapered hand
  g.save(); g.translate(ex, ey); g.rotate(ang);
  g.fillStyle = skin; g.strokeStyle = INK; g.lineWidth = 4.5;
  g.beginPath(); g.ellipse(6, 0, 14, 10.5, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(2, side * -9.5, 6.8, 4.4, side * -0.45, 0, Math.PI * 2); g.fill(); g.stroke();
  g.restore();
}

function drawTailoredLeg(
  g: CanvasRenderingContext2D,
  lx: number, hipY: number, fxOff: number, lift: number,
  pants: string, side: number
) {
  const fy = -lift; const fx = lx + fxOff;
  g.beginPath();
  g.moveTo(lx - 18, hipY);
  g.lineTo(fx - 13, fy - 12);
  g.lineTo(fx + 13, fy - 12);
  g.lineTo(lx + 18, hipY);
  g.closePath();
  const lg = g.createLinearGradient(lx - 18, 0, lx + 18, 0);
  lg.addColorStop(0, mix(pants, '#FFFFFF', 0.14));
  lg.addColorStop(0.65, pants);
  lg.addColorStop(1, mix(pants, '#000000', 0.18));
  g.fillStyle = lg; g.fill();
  g.strokeStyle = INK; g.lineWidth = 5.5; g.stroke();

  // Clean pressed trouser crease line
  g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 2.4;
  g.beginPath(); g.moveTo(lx, hipY + 12); g.lineTo(fx, fy - 20); g.stroke();

  // Sleek white-and-navy minimalist sneakers
  const sx = fx + side * 6;
  g.fillStyle = '#F7F7F5'; g.strokeStyle = INK; g.lineWidth = 4.8;
  g.beginPath();
  g.moveTo(sx - 18, fy - 4);
  g.quadraticCurveTo(sx - 16, fy - 19, sx + 2, fy - 17);
  g.quadraticCurveTo(sx + 25, fy - 16, sx + 28, fy - 4);
  g.lineTo(sx + 28, fy + 4); g.lineTo(sx - 18, fy + 4);
  g.closePath(); g.fill(); g.stroke();
  // Navy heel stripe + gum sole
  g.fillStyle = '#1E3A5F';
  g.beginPath(); g.roundRect(sx - 16, fy - 13, 14, 7, 3); g.fill();
  g.fillStyle = '#E5DFD3';
  g.beginPath(); g.roundRect(sx - 19, fy - 2, 48, 8, 4); g.fill();
  g.lineWidth = 3.5; g.stroke();
}

export function paintHeroGanteng(cv: HTMLCanvasElement, pose: HeroPose) {
  const g = cv.getContext('2d')!;
  g.clearRect(0, 0, CW, CH);

  const jacket = pose.jacketColor ?? '#1C2E4A'; // Deep sharp tailored navy
  const pants = pose.pantsColor ?? '#C7B293';   // Tailored slim warm khaki chino
  const skin = '#F2D6B8';
  const hair = '#1E1A18';

  const wA = pose.walkAmp ?? 0;
  const wP = pose.walkPhase ?? 0;
  const stride = Math.sin(wP) * 28 * wA;
  const bob = Math.abs(Math.sin(wP)) * 9 * wA;
  const swing = Math.sin(wP) * 22 * wA;

  g.save();
  g.scale(CW / BASE_W, CH / BASE_H);
  g.translate(BASE_W / 2, BASE_H - 34);
  g.scale(1.42, 1.42);
  if (pose.tilt) g.rotate(pose.tilt);

  // Tailored slim long legs (tall heroic proportion!)
  drawTailoredLeg(g, -24, -172 - bob * 0.35, stride, Math.max(0, Math.sin(wP)) * 18 * wA, pants, -1);
  drawTailoredLeg(g, 24, -172 - bob * 0.35, -stride, Math.max(0, -Math.sin(wP)) * 18 * wA, pants, 1);

  g.save();
  g.translate(0, -bob);

  // Torso (slim athletic V-taper: broad shoulders -> trim waist!)
  const headY = -414;
  const lh: [number, number] = pose.lh ?? [-88, -206 - swing];
  const rh: [number, number] = pose.whisper ? [34, -374] : (pose.rh ?? [88, -210 + swing]);

  drawSlimArm(g, -64, -326, lh[0], lh[1], jacket, skin, -1);

  // V-Tapered Shirt/Jacket Silhouette
  const body = () => {
    g.beginPath();
    g.moveTo(-66, -338);
    g.quadraticCurveTo(0, -356, 66, -338); // crisp shoulder line
    g.lineTo(48, -168);                     // trim athletic waist
    g.quadraticCurveTo(0, -158, -48, -168);
    g.closePath();
  };
  g.save(); body(); g.clip();
  // Crisp white crew tee inner center
  g.fillStyle = '#F8F7F3'; g.fillRect(-90, -365, 180, 210);
  // Open tailored navy overshirt/jacket panels
  g.fillStyle = jacket;
  g.fillRect(-90, -365, 68, 200);
  g.fillRect(22, -365, 68, 200);
  // Sharp lapels + pocket detail
  g.strokeStyle = mix(jacket, '#FFFFFF', 0.25); g.lineWidth = 3;
  g.beginPath(); g.moveTo(-22, -342); g.lineTo(-22, -172); g.stroke();
  g.beginPath(); g.moveTo(22, -342); g.lineTo(22, -172); g.stroke();
  g.fillStyle = mix(jacket, '#FFFFFF', 0.14);
  g.fillRect(-52, -296, 20, 22);
  g.fillRect(32, -296, 20, 22);
  // Subtle leather belt + brushed silver buckle at waist
  g.fillStyle = '#3B281B'; g.fillRect(-52, -182, 104, 16);
  g.fillStyle = '#DCE2E8'; g.fillRect(-10, -181, 20, 14);
  g.restore();
  body(); g.strokeStyle = INK; g.lineWidth = 7.5; g.stroke();

  // Neck + soft jawline shadow
  g.fillStyle = skin; g.strokeStyle = INK; g.lineWidth = 5;
  g.beginPath(); g.roundRect(-14, -362, 28, 24, 6); g.fill(); g.stroke();

  drawSlimArm(g, 64, -326, rh[0], rh[1], jacket, skin, 1);

  // Hand props
  if (pose.holdPhone) {
    g.save(); g.translate(rh[0] + 6, rh[1] - 18); g.rotate(-0.18);
    g.fillStyle = '#1C2026'; g.strokeStyle = INK; g.lineWidth = 3.5;
    g.beginPath(); g.roundRect(-12, -24, 24, 44, 5); g.fill(); g.stroke();
    g.fillStyle = '#5CC2FF'; g.fillRect(-9, -19, 18, 32);
    g.restore();
  }
  if (pose.holdCard) {
    g.save(); g.translate(rh[0] + 8, rh[1] - 12); g.rotate(-0.14);
    g.fillStyle = '#FFFDF7'; g.strokeStyle = '#1E3A5F'; g.lineWidth = 3.5;
    g.fillRect(-18, -12, 36, 22); g.strokeRect(-18, -12, 36, 22);
    g.restore();
  }

  // Sharp handsome oval head (cleaner jawline!)
  const gx = (pose.headTurn ?? 0) * 9;
  const headPath = () => {
    g.beginPath();
    g.moveTo(-66, headY - 22);
    g.quadraticCurveTo(-68, headY - 82, 0, headY - 82);
    g.quadraticCurveTo(68, headY - 82, 66, headY - 22);
    g.quadraticCurveTo(62, headY + 42, 0, headY + 58); // clean tapered handsome chin
    g.quadraticCurveTo(-62, headY + 42, -66, headY - 22);
    g.closePath();
  };
  g.save(); headPath(); g.clip();
  const hg = g.createRadialGradient(-20, headY - 28, 10, 0, headY, 92);
  hg.addColorStop(0, mix(skin, '#FFFFFF', 0.28));
  hg.addColorStop(0.68, skin);
  hg.addColorStop(1, mix(skin, '#8C6245', 0.20));
  g.fillStyle = hg; g.fillRect(-85, headY - 98, 170, 170);
  g.fillStyle = 'rgba(232,125,108,0.14)';
  g.beginPath(); g.ellipse(-36 + gx * 0.35, headY + 14, 13, 7, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(36 + gx * 0.35, headY + 14, 13, 7, 0, 0, Math.PI * 2); g.fill();
  g.restore();
  headPath(); g.strokeStyle = INK; g.lineWidth = 8.2; g.stroke();

  // Neat Modern Textured Hair (side-sweep volume + glossy sheen!)
  g.fillStyle = hair; g.strokeStyle = INK; g.lineWidth = 5;
  g.beginPath();
  g.moveTo(-69, headY - 20);
  g.quadraticCurveTo(-76, headY - 78, -28, headY - 98);
  g.quadraticCurveTo(28, headY - 114, 72, headY - 74);
  g.quadraticCurveTo(80, headY - 46, 68, headY - 18);
  g.lineTo(58, headY - 44);
  g.quadraticCurveTo(18, headY - 70, -28, headY - 56);
  g.quadraticCurveTo(-52, headY - 50, -58, headY - 26);
  g.closePath();
  g.fill(); g.stroke();
  // Glossy hair highlight arc
  g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 4.5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-22, headY - 82); g.quadraticCurveTo(16, headY - 94, 48, headY - 74); g.stroke();

  // Expressive sharp eyes & neat sculpted brows
  const ey = headY - 6; const my = headY + 28;
  g.fillStyle = INK; g.strokeStyle = INK;
  for (const s of [-1, 1]) {
    const ex = s * 24 + gx;
    if (pose.expr === 'blink') {
      g.lineWidth = 5; g.beginPath(); g.arc(ex, ey + 3, 9, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    } else if (pose.expr === 'shock') {
      g.fillStyle = '#FFFFFF'; g.lineWidth = 4.2; g.beginPath(); g.arc(ex, ey, 14, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = INK; g.beginPath(); g.arc(ex, ey, 4.2, 0, Math.PI * 2); g.fill();
    } else {
      g.fillStyle = INK; g.beginPath(); g.ellipse(ex, ey, 6.8, 9.2, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(ex - 2, ey - 3, 2.4, 0, Math.PI * 2); g.fill();
    }
    // Sharp handsome arched brows
    g.strokeStyle = INK; g.lineWidth = 5.4; g.lineCap = 'round';
    g.beginPath();
    if (pose.expr === 'serious') { g.moveTo(ex - s * 13, ey - 16); g.lineTo(ex + s * 13, ey - 24); }
    else { g.moveTo(ex - 12, ey - 21); g.quadraticCurveTo(ex, ey - 27, ex + 12, ey - 21); }
    g.stroke();
  }

  // Subtle nose bridge hint
  g.strokeStyle = mix(skin, '#6D4A33', 0.45); g.lineWidth = 3.2;
  g.beginPath(); g.moveTo(gx * 0.6, ey + 8); g.lineTo(gx * 0.6 + 3, ey + 20); g.stroke();

  // Real 4-viseme audio-driven mouth
  const mx = gx * 0.6;
  const v = pose.viseme ?? 0;
  g.strokeStyle = INK;
  if (v === 1) {
    g.fillStyle = '#3B1B1B'; g.beginPath(); g.ellipse(mx, my + 2, 13, 6, 0, 0, Math.PI * 2); g.fill();
    g.lineWidth = 3.6; g.stroke();
  } else if (v === 2) {
    g.fillStyle = '#3B1616'; g.beginPath(); g.ellipse(mx, my + 4, 15, 11, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#FFFFFF'; g.fillRect(mx - 10, my - 4, 20, 4.5); g.lineWidth = 3.8; g.stroke();
  } else if (v === 3) {
    g.fillStyle = '#3B1616'; g.beginPath(); g.ellipse(mx, my + 4, 9, 12, 0, 0, Math.PI * 2); g.fill(); g.lineWidth = 3.8; g.stroke();
  } else if (pose.expr === 'smile' || pose.expr === 'confident' || pose.expr === 'laugh') {
    g.lineWidth = 4.6; g.beginPath();
    g.moveTo(mx - 16, my); g.quadraticCurveTo(mx, my + 12, mx + 18, my - 3); g.stroke();
  } else if (pose.expr === 'smirk') {
    g.lineWidth = 4.6; g.beginPath();
    g.moveTo(mx - 10, my + 3); g.quadraticCurveTo(mx + 6, my + 6, mx + 18, my - 5); g.stroke();
  } else {
    g.lineWidth = 4.6; g.beginPath(); g.moveTo(mx - 12, my + 3); g.lineTo(mx + 12, my + 3); g.stroke();
  }

  g.restore();
  g.restore();
}

export function createHeroGanteng(heightM = 1.78) {
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
  paintHeroGanteng(cv, { expr: 'confident' });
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
    update(camPos: THREE.Vector3, pose: HeroPose) {
      mesh.rotation.y = Math.atan2(camPos.x - group.position.x, camPos.z - group.position.z);
      const k = JSON.stringify(pose);
      if (k !== last) { last = k; paintHeroGanteng(cv, pose); tex.needsUpdate = true; }
    },
    dispose() { geo.dispose(); mat.dispose(); tex.dispose(); },
  };
}
