/**
 * Warung Kopi Plump 2D Character Rig — Action-Driven Edition
 * Cast:
 *  - gilang (Cashier, sly smirk, brown apron, dark green tee, backward cap, thin mustache)
 *  - rani   (Buyer, smart calm, dusty-blue hijab, cream blouse, handbag/wallet)
 *  - herman (Pak RT, authoritative older man, batik shirt, black peci)
 * Features:
 *  - Articulated reach-into-bag, lift UV flashlight, thrust bill, slam cup, grab/yank bill, point, recoil pale!
 *  - STRICT per-character audio-driven 4-viseme lip-sync (0=closed, 1=small, 2=open A, 3=round O/U)
 */
import * as THREE from 'three';

export type WarungRole = 'gilang' | 'rani' | 'herman';
export type WarungExpr = 'neutral' | 'sly' | 'grin' | 'smirk' | 'curious' | 'stern' | 'angry' | 'shock' | 'pucat' | 'smile' | 'beam' | 'blink';

export interface WarungPose {
  expr: WarungExpr;
  viseme?: 0 | 1 | 2 | 3;
  lh?: [number, number];
  rh?: [number, number];
  tilt?: number;
  jumpY?: number;
  headTurn?: number;
  walkPhase?: number;
  walkAmp?: number;
  holdBag?: boolean;
  holdBill?: boolean;
  holdUV?: boolean;
  holdCup?: boolean;
  whisper?: boolean;
}

const INK = '#241915';
const CW = 560;
const CH = 840;

function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

const STYLES: Record<WarungRole, {
  top: string; pants: string; shoe: string; sole: string; skin: string;
  hijab?: string; hat?: 'cap_back' | 'peci'; mustache?: boolean;
  pattern: (g: CanvasRenderingContext2D) => void;
}> = {
  gilang: {
    top: '#2F6F54', pants: '#2B313B', shoe: '#2A2624', sole: '#E6E2DC', skin: '#F0D6B8',
    hat: 'cap_back', mustache: true,
    pattern(g) {
      g.fillStyle = '#6E4528';
      g.fillRect(-66, -242, 132, 148);
      g.fillRect(-46, -290, 13, 56);
      g.fillRect(33, -290, 13, 56);
      g.strokeStyle = '#E8B84A';
      g.lineWidth = 3;
      g.strokeRect(-28, -196, 56, 36);
    },
  },
  rani: {
    top: '#EFE2CF', pants: '#3D4654', shoe: '#8C6E58', sole: '#F3EFE9', skin: '#F6E1C8',
    hijab: '#4C7A9E',
    pattern(g) {
      g.fillStyle = '#D9B996';
      for (let y = -268; y < -120; y += 34) {
        for (let x = -68; x < 70; x += 38) {
          g.beginPath(); g.arc(x, y, 4.5, 0, Math.PI * 2); g.fill();
        }
      }
    },
  },
  herman: {
    top: '#8A4E2A', pants: '#2B303A', shoe: '#332219', sole: '#1A1816', skin: '#EBCDA8',
    hat: 'peci', mustache: true,
    pattern(g) {
      // Classic batik geometric diamond motif
      g.strokeStyle = '#F2CF82';
      g.lineWidth = 3.2;
      for (let y = -270; y < -115; y += 32) {
        for (let x = -72; x < 72; x += 34) {
          g.beginPath();
          g.moveTo(x, y - 10); g.lineTo(x + 11, y); g.lineTo(x, y + 10); g.lineTo(x - 11, y);
          g.closePath(); g.stroke();
        }
      }
    },
  },
};

function drawArm(g: CanvasRenderingContext2D, sx: number, sy: number, ex: number, ey: number, sleeve: string, skin: string, side: number) {
  const mx = (sx + ex) / 2 + side * 16;
  const my = (sy + ey) / 2 + 8;
  const ang = Math.atan2(ey - my, ex - mx);
  const strokePath = (w: number) => {
    g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(mx, my, ex, ey);
    g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = w; g.stroke();
  };
  g.strokeStyle = INK; strokePath(34);
  g.strokeStyle = skin; strokePath(22);
  const t = 0.45;
  const slx = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * mx + t * t * ex;
  const sly = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * my + t * t * ey;
  g.strokeStyle = INK; g.beginPath(); g.moveTo(sx, sy); g.lineTo(slx, sly); g.lineWidth = 42; g.stroke();
  g.strokeStyle = sleeve; g.beginPath(); g.moveTo(sx, sy); g.lineTo(slx, sly); g.lineWidth = 30; g.stroke();
  g.save(); g.translate(ex, ey); g.rotate(ang);
  g.fillStyle = skin; g.strokeStyle = INK; g.lineWidth = 5;
  g.beginPath(); g.ellipse(5, 0, 15, 12, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(2, side * -11, 7.5, 5, side * -0.5, 0, Math.PI * 2); g.fill(); g.stroke();
  g.restore();
}

function drawLeg(g: CanvasRenderingContext2D, lx: number, hipY: number, fxOff: number, lift: number, pants: string, shoe: string, sole: string, side: number) {
  const fy = -lift; const fx = lx + fxOff;
  g.beginPath();
  g.moveTo(lx - 18, hipY); g.quadraticCurveTo((lx + fx) / 2 - 20, (hipY + fy) / 2, fx - 13, fy - 11);
  g.lineTo(fx + 13, fy - 11); g.quadraticCurveTo((lx + fx) / 2 + 20, (hipY + fy) / 2, lx + 18, hipY);
  g.closePath();
  g.fillStyle = pants; g.fill(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke();
  const sx = fx + side * 5;
  g.fillStyle = shoe; g.beginPath(); g.roundRect(sx - 19, fy - 18, 46, 18, 8); g.fill(); g.stroke();
  g.fillStyle = sole; g.beginPath(); g.roundRect(sx - 20, fy - 2, 48, 9, 4); g.fill(); g.lineWidth = 3.8; g.stroke();
}

function paintRole(cv: HTMLCanvasElement, role: WarungRole, opts: WarungPose) {
  const g = cv.getContext('2d')!;
  g.clearRect(0, 0, CW, CH);
  const cfg = STYLES[role];
  const expr = opts.expr;
  const skin = expr === 'pucat' ? '#DFEAE4' : cfg.skin;
  const wA = opts.walkAmp ?? 0; const wP = opts.walkPhase ?? 0;
  const stride = Math.sin(wP) * 26 * wA;
  const bob = Math.abs(Math.sin(wP)) * 10 * wA;
  const swing = Math.sin(wP) * 22 * wA;

  g.save();
  g.translate(CW / 2, CH - 36 - (opts.jumpY ?? 0));
  g.scale(1.42, 1.42);
  if (opts.tilt) g.rotate(opts.tilt);

  drawLeg(g, -33, -132 - bob * 0.4, stride, Math.max(0, Math.sin(wP)) * 16 * wA, cfg.pants, cfg.shoe, cfg.sole, -1);
  drawLeg(g, 33, -132 - bob * 0.4, -stride, Math.max(0, -Math.sin(wP)) * 16 * wA, cfg.pants, cfg.shoe, cfg.sole, 1);

  g.save(); g.translate(0, -bob);
  const headY = -354;
  const lh: [number, number] = opts.lh ?? [-104, -172 - swing];
  const rh: [number, number] = opts.whisper ? [38, -318] : (opts.rh ?? [104, -182 + swing]);

  drawArm(g, -74, -258, lh[0], lh[1], cfg.top, skin, -1);

  // Purse / wallet held visibly on left side
  if (opts.holdBag) {
    g.save(); g.translate(lh[0] - 6, lh[1] + 20);
    g.strokeStyle = INK; g.lineWidth = 4.5;
    g.beginPath(); g.arc(0, -16, 14, Math.PI, 0); g.stroke();
    g.fillStyle = '#B85A4A'; g.beginPath(); g.roundRect(-26, -14, 52, 42, 8); g.fill(); g.stroke();
    g.fillStyle = '#E8BE5A'; g.fillRect(-7, -3, 14, 10);
    g.restore();
  }

  // Torso
  const bp = () => {
    g.beginPath();
    g.moveTo(-66, -284); g.bezierCurveTo(-92, -258, -104, -166, -84, -120);
    g.quadraticCurveTo(0, -94, 84, -120); g.bezierCurveTo(104, -166, 92, -258, 66, -284);
    g.quadraticCurveTo(0, -304, -66, -284); g.closePath();
  };
  g.save(); bp(); g.clip();
  g.fillStyle = cfg.top; g.fillRect(-124, -318, 248, 236);
  cfg.pattern(g);
  const vg = g.createRadialGradient(-30, -240, 14, 0, -188, 134);
  vg.addColorStop(0, 'rgba(255,255,255,0.22)'); vg.addColorStop(0.55, 'rgba(255,255,255,0)'); vg.addColorStop(1, 'rgba(18,12,10,0.28)');
  g.fillStyle = vg; g.fillRect(-124, -318, 248, 236);
  g.restore(); bp(); g.strokeStyle = INK; g.lineWidth = 9.5; g.stroke();

  drawArm(g, 74, -258, rh[0], rh[1], cfg.top, skin, 1);

  // Hand-held red Rp 100.000 bill!
  if (opts.holdBill) {
    g.save(); g.translate(rh[0] + 10, rh[1] - 10); g.rotate(-0.18);
    g.fillStyle = '#D6484C'; g.strokeStyle = INK; g.lineWidth = 4;
    g.fillRect(-26, -16, 52, 28); g.strokeRect(-26, -16, 52, 28);
    g.fillStyle = '#FFE8E0'; g.font = '900 10px sans-serif'; g.textAlign = 'center';
    g.fillText('100K', 0, 2);
    g.restore();
  }
  // Hand-held UV Flashlight!
  if (opts.holdUV) {
    g.save(); g.translate(rh[0] + 14, rh[1] - 12); g.rotate(-0.35);
    g.fillStyle = '#252B36'; g.strokeStyle = INK; g.lineWidth = 4;
    g.fillRect(-8, -20, 16, 40); g.strokeRect(-8, -20, 16, 40);
    g.fillStyle = '#A855F7'; g.fillRect(-7, -26, 14, 8); g.strokeRect(-7, -26, 14, 8);
    g.restore();
  }
  // Hand-held coffee mug!
  if (opts.holdCup) {
    g.save(); g.translate(lh[0] - 8, lh[1] - 4);
    g.fillStyle = '#F7F3EA'; g.strokeStyle = INK; g.lineWidth = 4;
    g.fillRect(-13, -18, 26, 30); g.strokeRect(-13, -18, 26, 30);
    g.fillStyle = '#3C2214'; g.fillRect(-10, -15, 20, 6);
    g.restore();
  }

  // Head
  const gx = (opts.headTurn ?? 0) * 10;
  if (cfg.hijab) {
    g.fillStyle = cfg.hijab; g.strokeStyle = INK; g.lineWidth = 9;
    g.beginPath(); g.ellipse(0, headY + 12, 112, 110, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  }
  const hp = () => { g.beginPath(); g.ellipse(0, headY, 94, 82, 0, 0, Math.PI * 2); };
  g.save(); hp(); g.clip();
  const hg = g.createRadialGradient(-26, headY - 24, 12, 0, headY + 8, 114);
  hg.addColorStop(0, mix(skin, '#FFFFFF', 0.28)); hg.addColorStop(0.66, skin); hg.addColorStop(1, mix(skin, '#8A5E42', 0.2));
  g.fillStyle = hg; g.fillRect(-114, headY - 102, 228, 204);
  if (expr !== 'pucat') {
    g.fillStyle = 'rgba(232,120,102,0.18)';
    g.beginPath(); g.ellipse(-54 + gx * 0.4, headY + 17, 17, 10, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(54 + gx * 0.4, headY + 17, 17, 10, 0, 0, Math.PI * 2); g.fill();
  }
  if (!cfg.hijab) {
    g.fillStyle = '#2B1F1A';
    g.beginPath(); g.ellipse(0, headY - 70, 100, 44, 0, 0, Math.PI * 2); g.fill();
    g.fillRect(-94, headY - 58, 16, 44); g.fillRect(78, headY - 58, 16, 44);
  }
  g.restore(); hp(); g.strokeStyle = INK; g.lineWidth = 10; g.stroke();

  g.strokeStyle = INK; g.lineWidth = 5.5;
  if (cfg.hat === 'cap_back') {
    g.fillStyle = '#2F3640';
    g.beginPath(); g.arc(0, headY - 58, 84, Math.PI, Math.PI * 2); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#1E232A'; g.beginPath(); g.ellipse(-42, headY - 58, 52, 12, 0.08, 0, Math.PI * 2); g.fill(); g.stroke();
  } else if (cfg.hat === 'peci') {
    g.fillStyle = '#1A191B';
    g.beginPath(); g.roundRect(-84, headY - 102, 168, 50, 10); g.fill(); g.stroke();
  }

  // Eyes & brows
  const ey = headY - 4; const my = headY + 32;
  g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = 'round';
  for (const s of [-1, 1]) {
    const ex = s * 32 + gx;
    if (expr === 'blink') {
      g.lineWidth = 6.5; g.beginPath(); g.arc(ex, ey + 4, 11, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    } else if (expr === 'shock' || expr === 'pucat') {
      g.fillStyle = '#FFFFFF'; g.lineWidth = 5; g.beginPath(); g.arc(ex, ey, 20, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = INK; g.beginPath(); g.arc(ex, ey, 4.6, 0, Math.PI * 2); g.fill();
    } else if (expr === 'smirk' || expr === 'sly' || expr === 'stern') {
      g.beginPath(); g.ellipse(ex, ey + 2, 8.8, 7.2, 0, 0, Math.PI); g.fill();
      g.lineWidth = 6; g.beginPath(); g.moveTo(ex - 14, ey - 1); g.lineTo(ex + 14, ey - 1); g.stroke();
    } else {
      g.beginPath(); g.ellipse(ex, ey, 8.8, 12, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(ex - 2.2, ey - 3.5, 2.8, 0, Math.PI * 2); g.fill();
      g.fillStyle = INK;
    }
    g.lineWidth = 6.2; g.beginPath();
    if (expr === 'angry') { g.moveTo(ex - s * 16, ey - 19); g.lineTo(ex + s * 16, ey - 33); }
    else if (expr === 'pucat') { g.moveTo(ex - s * 16, ey - 33); g.lineTo(ex + s * 16, ey - 21); }
    else { g.moveTo(ex - 14, ey - 26); g.quadraticCurveTo(ex, ey - 35, ex + 14, ey - 26); }
    g.stroke();
  }

  if (cfg.mustache) {
    g.fillStyle = '#241A15';
    g.beginPath();
    g.moveTo(gx * 0.6, my - 16);
    g.quadraticCurveTo(gx * 0.6 - 20, my - 25, gx * 0.6 - 32, my - 7);
    g.quadraticCurveTo(gx * 0.6 - 16, my - 9, gx * 0.6, my - 12);
    g.quadraticCurveTo(gx * 0.6 + 16, my - 9, gx * 0.6 + 32, my - 7);
    g.quadraticCurveTo(gx * 0.6 + 20, my - 25, gx * 0.6, my - 16);
    g.fill();
  }

  const mx = gx * 0.6;
  const v = opts.viseme ?? 0;
  if (v === 1) {
    g.fillStyle = '#3B1B1B'; g.beginPath(); g.ellipse(mx, my + 2, 16, 7, 0, 0, Math.PI * 2); g.fill();
    g.lineWidth = 4.2; g.stroke(); g.fillStyle = '#FFFFFF'; g.fillRect(mx - 10, my - 3, 20, 4);
  } else if (v === 2) {
    g.fillStyle = '#3B1616'; g.beginPath(); g.moveTo(mx - 22, my - 4); g.lineTo(mx + 22, my - 4);
    g.quadraticCurveTo(mx + 20, my + 20, mx, my + 22); g.quadraticCurveTo(mx - 20, my + 20, mx - 22, my - 4); g.closePath(); g.fill();
    g.fillStyle = '#E06B6B'; g.beginPath(); g.ellipse(mx, my + 14, 12, 6, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#FFFFFF'; g.fillRect(mx - 16, my - 3, 32, 6); g.lineWidth = 4.5; g.stroke();
  } else if (v === 3) {
    g.fillStyle = '#3B1616'; g.beginPath(); g.ellipse(mx, my + 5, 11, 15, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#E06B6B'; g.beginPath(); g.ellipse(mx, my + 13, 7, 4, 0, 0, Math.PI * 2); g.fill();
    g.lineWidth = 4.5; g.stroke();
  } else if (expr === 'grin' || expr === 'beam' || expr === 'sly') {
    g.fillStyle = INK; g.beginPath(); g.moveTo(mx - 30, my - 5); g.lineTo(mx + 30, my - 5);
    g.quadraticCurveTo(mx + 26, my + 21, mx, my + 21); g.quadraticCurveTo(mx - 26, my + 21, mx - 30, my - 5); g.fill();
    g.fillStyle = '#FFFFFF'; g.fillRect(mx - 23, my - 2, 46, 9);
  } else if (expr === 'pucat') {
    g.lineWidth = 5; g.beginPath(); g.moveTo(mx - 18, my + 7); g.quadraticCurveTo(mx - 9, my + 1, mx, my + 7);
    g.quadraticCurveTo(mx + 9, my + 13, mx + 18, my + 7); g.stroke();
  } else if (expr === 'shock') {
    g.fillStyle = '#3B1B1B'; g.beginPath(); g.ellipse(mx, my + 6, 13, 16, 0, 0, Math.PI * 2); g.fill(); g.lineWidth = 4.5; g.stroke();
  } else if (expr === 'angry' || expr === 'stern') {
    g.lineWidth = 5.5; g.beginPath(); g.arc(mx, my + 18, 20, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke();
  } else {
    g.lineWidth = 5.5; g.beginPath(); g.moveTo(mx - 14, my + 2); g.quadraticCurveTo(mx + 6, my + 8, mx + 20, my - 4); g.stroke();
  }

  g.restore();
  g.restore();
}

export interface WarungCharHandle {
  group: THREE.Group;
  update: (camPos: THREE.Vector3, pose: WarungPose) => void;
  dispose: () => void;
}

export function createWarungChar(role: WarungRole, heightM = 1.68): WarungCharHandle {
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
  paintRole(cv, role, { expr: 'neutral' });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const wM = heightM * (CW / CH);
  const geo = new THREE.PlaneGeometry(wM, heightM); geo.translate(0, heightM / 2, 0);
  const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.42, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.42 });

  const bc = document.createElement('canvas'); bc.width = 128; bc.height = 128;
  const bctx = bc.getContext('2d')!;
  const gr = bctx.createRadialGradient(64, 64, 8, 64, 64, 58);
  gr.addColorStop(0, 'rgba(0,0,0,0.44)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  bctx.fillStyle = gr; bctx.fillRect(0, 0, 128, 128);
  const btex = new THREE.CanvasTexture(bc);
  const bgeo = new THREE.PlaneGeometry(wM * 0.72, wM * 0.36); bgeo.rotateX(-Math.PI / 2);
  const blob = new THREE.Mesh(bgeo, new THREE.MeshBasicMaterial({ map: btex, transparent: true, depthWrite: false }));
  blob.position.y = 0.015;

  const group = new THREE.Group(); group.add(mesh, blob);
  let last = '';
  return {
    group,
    update(camPos, pose) {
      mesh.rotation.y = Math.atan2(camPos.x - group.position.x, camPos.z - group.position.z);
      const q: WarungPose = {
        ...pose,
        tilt: pose.tilt ? Math.round(pose.tilt * 100) / 100 : 0,
        jumpY: pose.jumpY ? Math.round(pose.jumpY) : 0,
        walkPhase: pose.walkPhase ? Math.round(pose.walkPhase * 12) / 12 : 0,
        walkAmp: pose.walkAmp ? Math.round(pose.walkAmp * 10) / 10 : 0,
      };
      const k = JSON.stringify(q);
      if (k !== last) { last = k; paintRole(cv, role, q); tex.needsUpdate = true; }
    },
    dispose() { geo.dispose(); mat.dispose(); tex.dispose(); bgeo.dispose(); btex.dispose(); },
  };
}
