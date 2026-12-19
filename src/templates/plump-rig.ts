/**
 * Plump / Rounded 2D Character Rig v2 (Zero-Robot Human Acting Edition)
 * - Alternating human walk stride (legs + opposing arms + hip bob + lean!)
 * - Active prop holding: key, durian, clipboard, shopping bag, official seal sticker
 * - Squash-stretch recoil/hop, pale-panic ('pucat'), shock, smirk, laugh, talk lip-sync
 * - Thick espresso outline #261B17 + crisp contact AO shadow blob
 */
import * as THREE from 'three';

export type PlumpExpr =
  | 'neutral'
  | 'smile'
  | 'grin'
  | 'beam'
  | 'laugh'
  | 'smirk'
  | 'sly'
  | 'stern'
  | 'angry'
  | 'shock'
  | 'nervous'
  | 'pucat'
  | 'curious'
  | 'blink';

export type DurianRole = 'hendra' | 'ningsih' | 'slamet' | 'arif';

const INK = '#261B17';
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

interface RoleStyle {
  top: string;
  pants: string;
  shoe: string;
  sole: string;
  skin: string;
  hair: string;
  hijab?: string;
  hat?: 'cap_brown' | 'helmet_w' | 'helmet_o';
  mustache?: boolean;
  idLabel?: string;
  lanyardCol?: string;
  pattern: (g: CanvasRenderingContext2D) => void;
}

const ROLES: Record<DurianRole, RoleStyle> = {
  hendra: {
    top: '#6E8540',
    pants: '#2F3640',
    shoe: '#2B2522',
    sole: '#4C433B',
    skin: '#F0D7BA',
    hair: '#2B1F1A',
    hat: 'cap_brown',
    mustache: true,
    pattern(g) {
      g.fillStyle = '#244E82';
      g.fillRect(-68, -240, 136, 145);
      g.fillRect(-48, -290, 14, 56);
      g.fillRect(34, -290, 14, 56);
      g.strokeStyle = '#EAB308';
      g.lineWidth = 3;
      g.strokeRect(-32, -192, 64, 38);
    },
  },
  ningsih: {
    top: '#D97B6C',
    pants: '#454B57',
    shoe: '#A1886E',
    sole: '#EFECE6',
    skin: '#F5E0C7',
    hair: '#2B1F1A',
    hijab: '#6C8B74',
    pattern(g) {
      g.fillStyle = '#FCE8DE';
      for (let y = -268; y < -120; y += 30) {
        for (let x = -72; x < 72; x += 34) {
          g.beginPath();
          g.arc(x, y, 4.5, 0, Math.PI * 2);
          g.fill();
        }
      }
    },
  },
  slamet: {
    top: '#8A2D24',
    pants: '#343A46',
    shoe: '#262322',
    sole: '#45403E',
    skin: '#ECCFAA',
    hair: '#2E231F',
    hat: 'helmet_w',
    mustache: true,
    pattern(g) {
      g.fillStyle = 'rgba(32,14,12,0.50)';
      for (let x = -92; x < 92; x += 26) g.fillRect(x, -295, 8, 195);
      for (let y = -282; y < -100; y += 26) g.fillRect(-98, y, 196, 8);
      g.fillStyle = '#F2EFEA';
      g.fillRect(-20, -295, 40, 195);
    },
  },
  arif: {
    top: '#4E5D6D',
    pants: '#2C3440',
    shoe: '#473022',
    sole: '#1D1B1A',
    skin: '#F2DAC0',
    hair: '#261D1A',
    hat: 'helmet_o',
    idLabel: 'METRO',
    lanyardCol: '#E66E24',
    pattern(g) {
      g.fillStyle = '#EC6E22';
      g.fillRect(-70, -295, 140, 205);
      g.fillStyle = '#EEF4F7';
      g.fillRect(-88, -200, 176, 13);
      g.fillRect(-88, -168, 176, 13);
      g.fillStyle = '#4E5D6D';
      g.fillRect(-10, -295, 20, 195);
    },
  },
};

function drawPlumpArm(
  g: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  ex: number,
  ey: number,
  sleeve: string,
  skin: string,
  side: number
) {
  const mx = (sx + ex) / 2 + side * 18;
  const my = (sy + ey) / 2 + 8;
  const ang = Math.atan2(ey - my, ex - mx);

  const strokeArm = (w: number) => {
    g.beginPath();
    g.moveTo(sx, sy);
    g.quadraticCurveTo(mx, my, ex, ey);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.lineWidth = w;
    g.stroke();
  };

  g.strokeStyle = INK;
  strokeArm(35);
  g.strokeStyle = skin;
  strokeArm(23);

  const t = 0.45;
  const slx = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * mx + t * t * ex;
  const sly = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * my + t * t * ey;
  g.strokeStyle = INK;
  g.beginPath();
  g.moveTo(sx, sy);
  g.lineTo(slx, sly);
  g.lineWidth = 42;
  g.stroke();
  g.strokeStyle = sleeve;
  g.beginPath();
  g.moveTo(sx, sy);
  g.lineTo(slx, sly);
  g.lineWidth = 30;
  g.stroke();

  g.save();
  g.translate(ex, ey);
  g.rotate(ang);
  g.fillStyle = skin;
  g.strokeStyle = INK;
  g.lineWidth = 5;
  g.beginPath();
  g.ellipse(5, 0, 15, 12, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.beginPath();
  g.ellipse(2, side * -11, 7.5, 5, side * -0.5, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.34)';
  g.beginPath();
  g.ellipse(8, -3, 4.5, 2.5, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function drawPlumpLeg(
  g: CanvasRenderingContext2D,
  lx: number,
  hipY: number,
  footXOff: number,
  footLift: number,
  pants: string,
  shoe: string,
  sole: string,
  side: number
) {
  const footY = -footLift;
  const fx = lx + footXOff;
  g.beginPath();
  g.moveTo(lx - 18, hipY);
  g.quadraticCurveTo((lx + fx) / 2 - 20, (hipY + footY) / 2, fx - 13, footY - 11);
  g.lineTo(fx + 13, footY - 11);
  g.quadraticCurveTo((lx + fx) / 2 + 20, (hipY + footY) / 2, lx + 18, hipY);
  g.closePath();
  const lg = g.createLinearGradient(lx - 18, 0, lx + 18, 0);
  lg.addColorStop(0, mix(pants, '#FFFFFF', 0.14));
  lg.addColorStop(0.66, pants);
  lg.addColorStop(1, mix(pants, '#000000', 0.24));
  g.fillStyle = lg;
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 6;
  g.stroke();

  const sx = fx + side * 5;
  g.beginPath();
  g.moveTo(sx - 19, footY - 4);
  g.quadraticCurveTo(sx - 17, footY - 21, sx + 2, footY - 19);
  g.quadraticCurveTo(sx + 25, footY - 18, sx + 27, footY - 4);
  g.lineTo(sx + 27, footY + 4);
  g.lineTo(sx - 19, footY + 4);
  g.closePath();
  g.fillStyle = shoe;
  g.fill();
  g.stroke();
  g.fillStyle = sole;
  g.beginPath();
  g.roundRect(sx - 20, footY - 2, 48, 9, 4);
  g.fill();
  g.lineWidth = 3.8;
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.38)';
  g.beginPath();
  g.ellipse(sx + 10, footY - 11, 7, 3, 0.2, 0, Math.PI * 2);
  g.fill();
}

export interface PlumpPoseOpts {
  expr: PlumpExpr;
  lh?: [number, number];
  rh?: [number, number];
  propKey?: boolean;
  propDurian?: boolean;
  propClipboard?: boolean;
  propBag?: boolean;
  propSeal?: boolean;
  gestureWhisper?: boolean; // hand cupped beside mouth leaning inward (animasi bisik!)
  talk?: number;
  viseme?: 0 | 1 | 2 | 3; // Real audio-driven mouth shape: 0=closed, 1=small, 2=open A, 3=round O/U
  tilt?: number;
  walkPhase?: number; // when defined (>0 active), animates full alternating stride + arm swing + bob!
  walkAmp?: number;   // 0..1 intensity
  jumpY?: number;     // vertical hop offset (px inside rig)
  scaleY?: number;    // squash-and-stretch factor
  headTurn?: number;  // -1..+1 horizontal gaze shift
}

export function paintPlumpRole(
  cv: HTMLCanvasElement,
  role: DurianRole,
  opts: PlumpPoseOpts
) {
  const g = cv.getContext('2d')!;
  g.clearRect(0, 0, CW, CH);
  const cfg = ROLES[role];
  const expr = opts.expr;

  const wAmp = opts.walkAmp ?? 0;
  const wPh = opts.walkPhase ?? 0;
  const stride = Math.sin(wPh) * 26 * wAmp;
  const liftL = Math.max(0, Math.sin(wPh)) * 18 * wAmp;
  const liftR = Math.max(0, -Math.sin(wPh)) * 18 * wAmp;
  const bob = Math.abs(Math.sin(wPh)) * 11 * wAmp;
  const armSwing = Math.sin(wPh) * 24 * wAmp;
  const skinColor = expr === 'pucat' ? '#DFE8E2' : cfg.skin;

  g.save();
  g.translate(CW / 2, CH - 36 - (opts.jumpY ?? 0));
  const sy = opts.scaleY ?? 1.0;
  const sx = 1 / Math.sqrt(Math.max(0.75, sy));
  g.scale(1.42 * sx, 1.42 * sy);
  if (opts.tilt) g.rotate(opts.tilt);

  // Legs (animated alternating walk stride!)
  drawPlumpLeg(g, -33, -132 - bob * 0.4, stride, liftL, cfg.pants, cfg.shoe, cfg.sole, -1);
  drawPlumpLeg(g, 33, -132 - bob * 0.4, -stride, liftR, cfg.pants, cfg.shoe, cfg.sole, 1);

  // Torso bob group
  g.save();
  g.translate(0, -bob);

  const headY = -354;
  const lh: [number, number] = opts.lh ?? [-104, -172 - armSwing];
  const rh: [number, number] = opts.gestureWhisper
    ? [38, -318] // cupped hand raised beside mouth for crisp whisper acting!
    : opts.rh ?? [104, -182 + armSwing];

  drawPlumpArm(g, -74, -258, lh[0], lh[1], cfg.top, skinColor, -1);

  // Shopping tote bag on left hand
  if (opts.propBag) {
    g.save();
    g.translate(lh[0] - 4, lh[1] + 22);
    g.rotate(Math.sin(wPh) * 0.09 * wAmp);
    g.strokeStyle = INK;
    g.lineWidth = 4.5;
    g.beginPath();
    g.arc(0, -18, 15, Math.PI, 0);
    g.stroke();
    g.fillStyle = '#C99652';
    g.beginPath();
    g.roundRect(-24, -16, 48, 52, 8);
    g.fill();
    g.stroke();
    g.fillStyle = '#9C6B32';
    g.fillRect(-20, 4, 40, 8);
    g.restore();
  }

  // Pear-belly torso w/ 3D shading
  const bp = () => {
    g.beginPath();
    g.moveTo(-66, -284);
    g.bezierCurveTo(-92, -258, -104, -166, -84, -120);
    g.quadraticCurveTo(0, -94, 84, -120);
    g.bezierCurveTo(104, -166, 92, -258, 66, -284);
    g.quadraticCurveTo(0, -304, -66, -284);
    g.closePath();
  };
  g.save();
  bp();
  g.clip();
  g.fillStyle = cfg.top;
  g.fillRect(-124, -318, 248, 236);
  cfg.pattern(g);
  const vg = g.createRadialGradient(-30, -240, 14, 0, -188, 134);
  vg.addColorStop(0, 'rgba(255,255,255,0.22)');
  vg.addColorStop(0.55, 'rgba(255,255,255,0)');
  vg.addColorStop(1, 'rgba(18,12,10,0.28)');
  g.fillStyle = vg;
  g.fillRect(-124, -318, 248, 236);
  g.restore();
  bp();
  g.strokeStyle = INK;
  g.lineWidth = 9.5;
  g.stroke();

  if (cfg.idLabel) {
    g.strokeStyle = cfg.lanyardCol ?? '#E66E24';
    g.lineWidth = 6.5;
    g.beginPath();
    g.moveTo(-28, -286);
    g.lineTo(0, -228);
    g.lineTo(28, -286);
    g.stroke();
    g.fillStyle = '#FFFFFF';
    g.strokeStyle = INK;
    g.lineWidth = 3.2;
    g.beginPath();
    g.roundRect(-25, -230, 50, 54, 6);
    g.fill();
    g.stroke();
    g.fillStyle = cfg.lanyardCol ?? '#E66E24';
    g.fillRect(-23, -228, 46, 10);
    g.fillStyle = INK;
    g.font = '900 9px sans-serif';
    g.textAlign = 'center';
    g.fillText(cfg.idLabel, 0, -190);
  }

  drawPlumpArm(g, 74, -258, rh[0], rh[1], cfg.top, skinColor, 1);

  // Hand-held crisp props
  if (opts.propKey) {
    g.save();
    g.translate(rh[0] + 10, rh[1] - 28);
    g.rotate(-0.35);
    g.fillStyle = '#DCE3EB';
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.beginPath();
    g.arc(0, -18, 16, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = '#73B1EE';
    g.beginPath();
    g.arc(0, -18, 6.5, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = '#DCE3EB';
    g.fillRect(-5, -2, 10, 48);
    g.strokeRect(-5, -2, 10, 48);
    g.fillRect(5, 28, 12, 8);
    g.restore();
  }
  if (opts.propDurian) {
    g.save();
    g.translate(rh[0] + 10, rh[1] - 10);
    g.fillStyle = '#7E9036';
    g.strokeStyle = INK;
    g.lineWidth = 3.5;
    g.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = i % 2 === 0 ? 28 : 20;
      if (i === 0) g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
  }
  if (opts.propClipboard) {
    g.save();
    g.translate(lh[0] - 8, lh[1] - 6);
    g.rotate(-0.18);
    g.fillStyle = '#8C5A32';
    g.strokeStyle = INK;
    g.lineWidth = 3.5;
    g.fillRect(-18, -28, 36, 48);
    g.strokeRect(-18, -28, 36, 48);
    g.fillStyle = '#F7F8FA';
    g.fillRect(-14, -22, 28, 36);
    g.fillStyle = '#D93B2B';
    g.fillRect(-8, -14, 16, 4);
    g.restore();
  }
  if (opts.propSeal) {
    g.save();
    g.translate(rh[0] + 8, rh[1] - 14);
    g.rotate(0.14);
    g.fillStyle = '#FFFDF7';
    g.strokeStyle = '#C92A2A';
    g.lineWidth = 4;
    g.fillRect(-20, -14, 40, 26);
    g.strokeRect(-20, -14, 40, 26);
    g.fillStyle = '#C92A2A';
    g.fillRect(-16, -9, 32, 6);
    g.restore();
  }
  if (opts.gestureWhisper) {
    // Subtle cupped-hand whisper sound arcs next to mouth
    g.save();
    g.strokeStyle = '#FFFFFF';
    g.lineWidth = 4;
    g.globalAlpha = 0.78;
    for (let r = 0; r < 2; r++) {
      g.beginPath();
      g.arc(62 + r * 14, headY + 26, 12 + r * 10, -0.55, 0.55);
      g.stroke();
    }
    g.restore();
  }

  // Head + Hijab / Hair
  const gazeX = (opts.headTurn ?? 0) * 10;
  if (cfg.hijab) {
    g.fillStyle = cfg.hijab;
    g.strokeStyle = INK;
    g.lineWidth = 9;
    g.beginPath();
    g.ellipse(0, headY + 12, 112, 110, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }
  const hp = () => {
    g.beginPath();
    g.ellipse(0, headY, 94, 82, 0, 0, Math.PI * 2);
  };
  g.save();
  hp();
  g.clip();
  const hg = g.createRadialGradient(-26, headY - 24, 12, 0, headY + 8, 114);
  hg.addColorStop(0, mix(skinColor, '#FFFFFF', 0.28));
  hg.addColorStop(0.66, skinColor);
  hg.addColorStop(1, mix(skinColor, '#8A5E42', 0.20));
  g.fillStyle = hg;
  g.fillRect(-114, headY - 102, 228, 204);
  if (expr !== 'pucat') {
    g.fillStyle = 'rgba(232,120,102,0.18)';
    g.beginPath();
    g.ellipse(-54 + gazeX * 0.4, headY + 17, 17, 10, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(54 + gazeX * 0.4, headY + 17, 17, 10, 0, 0, Math.PI * 2);
    g.fill();
  } else {
    // Pale stress lines on forehead!
    g.strokeStyle = '#6D8596';
    g.lineWidth = 3;
    for (let sxL = -30; sxL <= 30; sxL += 15) {
      g.beginPath();
      g.moveTo(sxL, headY - 58);
      g.lineTo(sxL, headY - 38);
      g.stroke();
    }
  }
  if (!cfg.hijab) {
    g.fillStyle = cfg.hair;
    g.beginPath();
    g.ellipse(0, headY - 70, 100, 44, 0, 0, Math.PI * 2);
    g.fill();
    g.fillRect(-94, headY - 58, 16, 44);
    g.fillRect(78, headY - 58, 16, 44);
    g.strokeStyle = 'rgba(255,255,255,0.22)';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(-36, headY - 65);
    g.quadraticCurveTo(0, headY - 74, 36, headY - 65);
    g.stroke();
  }
  g.restore();
  hp();
  g.strokeStyle = INK;
  g.lineWidth = 10;
  g.stroke();

  // Headwear (always cleanly on crown!)
  g.strokeStyle = INK;
  g.lineWidth = 5.5;
  if (cfg.hat === 'cap_brown') {
    g.fillStyle = '#7C5333';
    g.beginPath();
    g.arc(0, headY - 58, 84, Math.PI, Math.PI * 2);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#5E3D23';
    g.beginPath();
    g.ellipse(22, headY - 56, 78, 14, -0.05, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  } else if (cfg.hat === 'helmet_w' || cfg.hat === 'helmet_o') {
    g.fillStyle = cfg.hat === 'helmet_w' ? '#F3F5F8' : '#F28B25';
    g.beginPath();
    g.arc(0, headY - 58, 86, Math.PI, Math.PI * 2);
    g.closePath();
    g.fill();
    g.stroke();
    g.beginPath();
    g.roundRect(-100, headY - 64, 200, 14, 7);
    g.fill();
    g.stroke();
  }

  // Eyes & Brows (ALWAYS visible!)
  const ey = headY - 4;
  const my = headY + 32;
  g.fillStyle = INK;
  g.strokeStyle = INK;
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    const ex = s * 32 + gazeX;
    if (expr === 'blink') {
      g.lineWidth = 6.5;
      g.beginPath();
      g.arc(ex, ey + 4, 11, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
    } else if (expr === 'shock' || expr === 'nervous' || expr === 'pucat') {
      g.fillStyle = '#FFFFFF';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(ex, ey, 20, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = INK;
      g.beginPath();
      g.arc(ex + gazeX * 0.25, ey, expr === 'pucat' ? 4.0 : 5.2, 0, Math.PI * 2);
      g.fill();
    } else if (expr === 'laugh') {
      g.lineWidth = 6.5;
      g.beginPath();
      g.moveTo(ex - s * 12, ey - 7);
      g.lineTo(ex + s * 12, ey);
      g.lineTo(ex - s * 12, ey + 7);
      g.stroke();
    } else if (expr === 'smirk' || expr === 'sly' || expr === 'stern') {
      g.beginPath();
      g.ellipse(ex, ey + 2, 8.8, 7.2, 0, 0, Math.PI);
      g.fill();
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(ex - 14, ey - 1);
      g.lineTo(ex + 14, ey - 1);
      g.stroke();
    } else {
      g.beginPath();
      g.ellipse(ex, ey, 8.8, 12, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#FFFFFF';
      g.beginPath();
      g.arc(ex - 2.2, ey - 3.5, 2.8, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = INK;
    }

    g.lineWidth = 6.2;
    g.beginPath();
    if (expr === 'angry') {
      g.moveTo(ex - s * 16, ey - 19);
      g.lineTo(ex + s * 16, ey - 33);
    } else if (expr === 'nervous' || expr === 'pucat') {
      g.moveTo(ex - s * 16, ey - 33);
      g.lineTo(ex + s * 16, ey - 21);
    } else if (expr === 'curious') {
      const lift = s === 1 ? -7 : 0;
      g.moveTo(ex - 14, ey - 26 + lift);
      g.quadraticCurveTo(ex, ey - 37 + lift, ex + 14, ey - 26 + lift);
    } else {
      g.moveTo(ex - 14, ey - 26);
      g.quadraticCurveTo(ex, ey - 35, ex + 14, ey - 26);
    }
    g.stroke();
  }

  if (cfg.mustache) {
    g.fillStyle = '#251B16';
    g.beginPath();
    g.moveTo(gazeX * 0.6, my - 16);
    g.quadraticCurveTo(gazeX * 0.6 - 20, my - 25, gazeX * 0.6 - 33, my - 7);
    g.quadraticCurveTo(gazeX * 0.6 - 16, my - 9, gazeX * 0.6, my - 12);
    g.quadraticCurveTo(gazeX * 0.6 + 16, my - 9, gazeX * 0.6 + 33, my - 7);
    g.quadraticCurveTo(gazeX * 0.6 + 20, my - 25, gazeX * 0.6, my - 16);
    g.fill();
  }

  const mx = gazeX * 0.6;
  if (opts.viseme !== undefined && opts.viseme > 0) {
    // Real audio-driven 4-viseme cartoon lip-sync!
    if (opts.viseme === 1) {
      // Small E/I/consonant mouth
      g.fillStyle = '#3B1B1B';
      g.beginPath();
      g.ellipse(mx, my + 2, 16, 7, 0, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 4.2;
      g.stroke();
      g.fillStyle = '#FFFFFF';
      g.fillRect(mx - 10, my - 3, 20, 4);
    } else if (opts.viseme === 2) {
      // Wide open A vowel w/ upper teeth & warm tongue
      g.fillStyle = '#3B1616';
      g.beginPath();
      g.moveTo(mx - 22, my - 4);
      g.lineTo(mx + 22, my - 4);
      g.quadraticCurveTo(mx + 20, my + 20, mx, my + 22);
      g.quadraticCurveTo(mx - 20, my + 20, mx - 22, my - 4);
      g.closePath();
      g.fill();
      g.fillStyle = '#E06B6B';
      g.beginPath();
      g.ellipse(mx, my + 14, 12, 6, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#FFFFFF';
      g.fillRect(mx - 16, my - 3, 32, 6);
      g.lineWidth = 4.5;
      g.stroke();
    } else {
      // Round O/U vowel
      g.fillStyle = '#3B1616';
      g.beginPath();
      g.ellipse(mx, my + 5, 11, 15, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#E06B6B';
      g.beginPath();
      g.ellipse(mx, my + 13, 7, 4, 0, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 4.5;
      g.stroke();
    }
  } else if (opts.talk && opts.talk > 0.32) {
    g.fillStyle = '#3B1B1B';
    g.beginPath();
    g.ellipse(mx, my + 2, 17, 9 + opts.talk * 7, 0, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 4.5;
    g.stroke();
  } else if (expr === 'grin' || expr === 'laugh' || expr === 'beam' || expr === 'sly') {
    g.fillStyle = INK;
    g.beginPath();
    g.moveTo(mx - 32, my - 5);
    g.lineTo(mx + 32, my - 5);
    g.quadraticCurveTo(mx + 28, my + 22, mx, my + 22);
    g.quadraticCurveTo(mx - 28, my + 22, mx - 32, my - 5);
    g.fill();
    g.fillStyle = '#FFFFFF';
    g.fillRect(mx - 25, my - 2, 50, 10);
  } else if (expr === 'nervous' || expr === 'pucat') {
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(mx - 20, my + 7);
    g.quadraticCurveTo(mx - 10, my + 1, mx, my + 7);
    g.quadraticCurveTo(mx + 10, my + 13, mx + 20, my + 7);
    g.stroke();
  } else if (expr === 'shock') {
    g.fillStyle = '#3B1B1B';
    g.beginPath();
    g.ellipse(mx, my + 6, 13, 16, 0, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 4.5;
    g.stroke();
  } else if (expr === 'angry' || expr === 'stern') {
    g.lineWidth = 5.5;
    g.beginPath();
    g.arc(mx, my + 18, 20, 1.2 * Math.PI, 1.8 * Math.PI);
    g.stroke();
  } else {
    g.lineWidth = 5.5;
    g.beginPath();
    g.moveTo(mx - 14, my + 2);
    g.quadraticCurveTo(mx + 6, my + 8, mx + 20, my - 4);
    g.stroke();
  }

  g.restore(); // torso bob
  g.restore();
}

export interface PlumpCharHandle {
  group: THREE.Group;
  billboard: THREE.Mesh;
  update: (camPos: THREE.Vector3, opts: PlumpPoseOpts) => void;
  dispose: () => void;
}

export function createPlumpCharacter(
  role: DurianRole,
  initial: PlumpPoseOpts,
  heightMeters = 1.66
): PlumpCharHandle {
  const cv = document.createElement('canvas');
  cv.width = CW;
  cv.height = CH;
  paintPlumpRole(cv, role, initial);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const widthMeters = heightMeters * (CW / CH);
  const geo = new THREE.PlaneGeometry(widthMeters, heightMeters);
  geo.translate(0, heightMeters / 2, 0);

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
  });

  const billboard = new THREE.Mesh(geo, mat);
  billboard.castShadow = true;
  billboard.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: tex,
    alphaTest: 0.42,
  });

  const bc = document.createElement('canvas');
  bc.width = 128;
  bc.height = 128;
  const bctx = bc.getContext('2d')!;
  const grad = bctx.createRadialGradient(64, 64, 8, 64, 64, 58);
  grad.addColorStop(0, 'rgba(0,0,0,0.44)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  bctx.fillStyle = grad;
  bctx.fillRect(0, 0, 128, 128);
  const btex = new THREE.CanvasTexture(bc);
  const bgeo = new THREE.PlaneGeometry(widthMeters * 0.72, widthMeters * 0.36);
  bgeo.rotateX(-Math.PI / 2);
  const blob = new THREE.Mesh(
    bgeo,
    new THREE.MeshBasicMaterial({ map: btex, transparent: true, depthWrite: false })
  );
  blob.position.y = 0.015;

  const group = new THREE.Group();
  group.add(billboard);
  group.add(blob);

  let lastKey = JSON.stringify(initial);

  return {
    group,
    billboard,
    update(camPos, opts) {
      billboard.rotation.y = Math.atan2(camPos.x - group.position.x, camPos.z - group.position.z);
      // Quantize dynamic floats to 0.05 to keep Canvas2D crisp & fast while staying buttery smooth!
      const qOpts: PlumpPoseOpts = {
        ...opts,
        talk: opts.talk ? Math.round(opts.talk * 20) / 20 : 0,
        viseme: opts.viseme,
        tilt: opts.tilt ? Math.round(opts.tilt * 200) / 200 : 0,
        walkPhase: opts.walkPhase !== undefined ? Math.round(opts.walkPhase * 15) / 15 : 0,
        walkAmp: opts.walkAmp !== undefined ? Math.round(opts.walkAmp * 20) / 20 : 0,
        jumpY: opts.jumpY ? Math.round(opts.jumpY * 2) / 2 : 0,
        scaleY: opts.scaleY ? Math.round(opts.scaleY * 50) / 50 : 1,
        headTurn: opts.headTurn ? Math.round(opts.headTurn * 20) / 20 : 0,
      };
      const key = JSON.stringify(qOpts);
      if (key !== lastKey) {
        lastKey = key;
        paintPlumpRole(cv, role, qOpts);
        tex.needsUpdate = true;
      }
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      tex.dispose();
      bgeo.dispose();
      btex.dispose();
      (billboard.customDepthMaterial as THREE.Material).dispose();
    },
  };
}
