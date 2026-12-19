/**
 * threejs-drama-short — Procedural 2D-in-3D Bean-Capsule Character Rig
 * High-res Canvas2D (640x1024) billboard with thick espresso outer silhouette,
 * procedural fabric patterns, lanyard ID card, 16 expressions, real 3D shadow casting.
 */
import * as THREE from 'three';

export type Expression =
  | 'neutral'
  | 'smug_grin'
  | 'calm_smirk'
  | 'suspicious'
  | 'angry'
  | 'shock'
  | 'caught_sweat'
  | 'pale_panic'
  | 'sad_plead'
  | 'talking_mid'
  | 'laugh_mock'
  | 'stern_glare'
  | 'blink'
  | 'tired_sigh'
  | 'eyebrow_raise'
  | 'cold_win';

export type OutfitStyle =
  | 'batik_maroon'
  | 'office_blue'
  | 'office_slate'
  | 'flannel_red'
  | 'cardigan_mustard'
  | 'bpn_vest'
  | 'batik_vest_rt';

export interface CharacterConfig {
  id: string;
  label?: string; // Short ID card text, e.g. "DEDI", "ARMAN", "RT 04"
  skin?: string;
  hair?: string;
  outfit: OutfitStyle;
  trousers?: string;
  lanyardColor?: string;
  glasses?: boolean;
  mustache?: boolean;
  headband?: string;
  heightMeters?: number; // Default 1.62m
  expression?: Expression;
  armLeftAngle?: number; // radians from down
  armRightAngle?: number;
}

const W = 640;
const H = 1024;
const INK = '#261B17';
const CX = W / 2;
const HEAD_CY = 335;
const HEAD_RX = 138;
const HEAD_RY = 128;

function mixHex(hexA: string, hexB: string, t: number): string {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t);
  const g = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
  const bl = Math.round((a & 255) * (1 - t) + (b & 255) * t);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

function drawOutfitFill(
  ctx: CanvasRenderingContext2D,
  outfit: OutfitStyle,
  x: number,
  y: number,
  w: number,
  h: number
) {
  if (outfit === 'batik_maroon') {
    ctx.fillStyle = '#541E22';
    ctx.fillRect(x, y, w, h);
    // Kawung-inspired gold/cream motif
    const step = 42;
    for (let gy = y - 10; gy < y + h + step; gy += step) {
      for (let gx = x - 10; gx < x + w + step; gx += step) {
        const ox = gx + (((Math.round(gy / step) % 2) * step) / 2);
        ctx.fillStyle = '#E1B24C';
        for (let k = 0; k < 4; k++) {
          const ang = (k * Math.PI) / 2 + Math.PI / 4;
          ctx.beginPath();
          ctx.ellipse(
            ox + Math.cos(ang) * 11,
            gy + Math.sin(ang) * 11,
            9,
            5,
            ang,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
        ctx.fillStyle = '#F0E2C6';
        ctx.beginPath();
        ctx.arc(ox, gy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Center placket
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(CX, y);
    ctx.lineTo(CX, y + h);
    ctx.stroke();
    return;
  }

  if (outfit === 'flannel_red') {
    ctx.fillStyle = '#7A2D24';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(40, 18, 16, 0.55)';
    for (let gx = x; gx < x + w; gx += 36) ctx.fillRect(gx, y, 12, h);
    for (let gy = y; gy < y + h; gy += 36) ctx.fillRect(x, gy, w, 12);
    ctx.fillStyle = 'rgba(232, 220, 200, 0.35)';
    for (let gx = x + 18; gx < x + w; gx += 36) ctx.fillRect(gx, y, 3, h);
    for (let gy = y + 18; gy < y + h; gy += 36) ctx.fillRect(x, gy, w, 3);
    // White inner tee V strip
    ctx.fillStyle = '#ECE6DC';
    ctx.fillRect(CX - 28, y, 56, h);
    return;
  }

  if (outfit === 'bpn_vest') {
    ctx.fillStyle = '#2A3340';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#E66E24';
    ctx.fillRect(x + 14, y, w - 28, h - 18);
    // Twin reflective bands
    ctx.fillStyle = '#E4ECEF';
    ctx.fillRect(x + 10, y + 135, w - 20, 18);
    ctx.fillRect(x + 10, y + 182, w - 20, 18);
    return;
  }

  if (outfit === 'batik_vest_rt') {
    ctx.fillStyle = '#2E2623';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#6E472D';
    ctx.fillRect(x + 12, y, w - 24, h);
    ctx.strokeStyle = '#DFBC78';
    ctx.lineWidth = 4;
    for (let gy = y + 18; gy < y + h; gy += 34) {
      for (let gx = x + 22; gx < x + w - 12; gx += 34) {
        ctx.beginPath();
        ctx.arc(gx, gy, 9, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    return;
  }

  const baseColor =
    outfit === 'office_blue'
      ? '#24539A'
      : outfit === 'office_slate'
      ? '#9FB8C9'
      : '#D6B44A';

  ctx.fillStyle = baseColor;
  ctx.fillRect(x, y, w, h);

  // Inner top for cardigan
  if (outfit === 'cardigan_mustard') {
    ctx.fillStyle = '#F3E9D4';
    ctx.fillRect(CX - 34, y, 68, h);
  } else {
    // Button placket & chest pocket
    ctx.strokeStyle = 'rgba(38,27,23,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(CX, y);
    ctx.lineTo(CX, y + h);
    ctx.stroke();
    for (let by = y + 48; by < y + h - 75; by += 42) {
      ctx.fillStyle = '#F4EFE6';
      ctx.beginPath();
      ctx.arc(CX, by, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.strokeRect(CX + 26, y + 66, 46, 52);
  }

  // Leather belt & gold buckle
  if (outfit === 'office_slate' || outfit === 'office_blue') {
    const beltY = y + h - 68;
    ctx.fillStyle = '#4B3124';
    ctx.fillRect(x, beltY, w, 24);
    ctx.fillStyle = '#DFB64E';
    ctx.fillRect(CX - 18, beltY - 2, 36, 28);
    ctx.fillStyle = '#4B3124';
    ctx.fillRect(CX - 8, beltY + 5, 16, 14);
  }
}

function drawFace(
  ctx: CanvasRenderingContext2D,
  expr: Expression,
  skinColor: string,
  opts: { glasses?: boolean; mustache?: boolean }
) {
  const eyeDX = 68;
  const eyeY = HEAD_CY - 8;
  const mouthY = HEAD_CY + 62;

  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Eyes
  if (expr === 'blink') {
    ctx.lineWidth = 10;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(CX + side * eyeDX, eyeY + 4, 18, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  } else if (expr === 'laugh_mock') {
    ctx.lineWidth = 10;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(CX + side * eyeDX, eyeY + 12, 18, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
    }
  } else if (expr === 'shock' || expr === 'caught_sweat' || expr === 'pale_panic') {
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(CX + side * eyeDX, eyeY, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(CX + side * eyeDX, eyeY, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (
    expr === 'calm_smirk' ||
    expr === 'suspicious' ||
    expr === 'cold_win' ||
    expr === 'tired_sigh'
  ) {
    for (const side of [-1, 1]) {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(CX + side * eyeDX, eyeY + 4, 12, 10, 0, 0, Math.PI);
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(CX + side * eyeDX - 20, eyeY - 1);
      ctx.lineTo(CX + side * eyeDX + 20, eyeY - 1);
      ctx.stroke();
    }
  } else {
    for (const side of [-1, 1]) {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(CX + side * eyeDX, eyeY, 13, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Eyebrows
  ctx.lineWidth = 9;
  const browY = eyeY - 46;
  for (const side of [-1, 1]) {
    const bx = CX + side * eyeDX;
    ctx.beginPath();
    if (expr === 'angry' || expr === 'stern_glare') {
      ctx.moveTo(bx - side * 24, browY + 14);
      ctx.lineTo(bx + side * 22, browY - 10);
    } else if (expr === 'sad_plead' || expr === 'caught_sweat' || expr === 'pale_panic') {
      ctx.moveTo(bx - side * 22, browY - 8);
      ctx.lineTo(bx + side * 22, browY + 10);
    } else if (expr === 'eyebrow_raise') {
      const lift = side === 1 ? -14 : 4;
      ctx.moveTo(bx - 22, browY + lift);
      ctx.lineTo(bx + 22, browY + lift - 4);
    } else if (expr === 'smug_grin' || expr === 'laugh_mock') {
      ctx.moveTo(bx - 22, browY + 4);
      ctx.quadraticCurveTo(bx, browY - 14, bx + 22, browY + 4);
    } else {
      ctx.moveTo(bx - 22, browY);
      ctx.quadraticCurveTo(bx, browY - 6, bx + 22, browY);
    }
    ctx.stroke();
  }

  // Glasses (optional)
  if (opts.glasses) {
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (const side of [-1, 1]) {
      const gx = CX + side * eyeDX - 34;
      const gy = eyeY - 26;
      ctx.beginPath();
      ctx.roundRect(gx, gy, 68, 52, 10);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(CX - eyeDX + 34, eyeY - 2);
    ctx.lineTo(CX + eyeDX - 34, eyeY - 2);
    ctx.stroke();
  }

  // Mustache (optional)
  if (opts.mustache) {
    ctx.fillStyle = '#251C18';
    ctx.beginPath();
    ctx.moveTo(CX, mouthY - 28);
    ctx.quadraticCurveTo(CX - 34, mouthY - 40, CX - 56, mouthY - 12);
    ctx.quadraticCurveTo(CX - 26, mouthY - 14, CX, mouthY - 20);
    ctx.quadraticCurveTo(CX + 26, mouthY - 14, CX + 56, mouthY - 12);
    ctx.quadraticCurveTo(CX + 34, mouthY - 40, CX, mouthY - 28);
    ctx.fill();
  }

  // Mouth
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  if (expr === 'smug_grin' || expr === 'laugh_mock') {
    const mw = 132;
    const mh = 54;
    ctx.beginPath();
    ctx.moveTo(CX - mw / 2, mouthY - 14);
    ctx.lineTo(CX + mw / 2, mouthY - 14);
    ctx.quadraticCurveTo(CX + mw / 2 - 12, mouthY + mh, CX, mouthY + mh);
    ctx.quadraticCurveTo(CX - mw / 2 + 12, mouthY + mh, CX - mw / 2, mouthY - 14);
    ctx.closePath();
    ctx.fill();
    // Crisp white tooth grid
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(CX - mw / 2 + 6, mouthY - 10, mw - 12, 34);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(CX - mw / 2, mouthY + 7);
    ctx.lineTo(CX + mw / 2, mouthY + 7);
    for (let tx = CX - 48; tx <= CX + 48; tx += 19) {
      ctx.moveTo(tx, mouthY - 14);
      ctx.lineTo(tx, mouthY + 34);
    }
    ctx.stroke();
    ctx.restore();
  } else if (expr === 'talking_mid') {
    ctx.fillStyle = '#3B1B1B';
    ctx.beginPath();
    ctx.ellipse(CX, mouthY, 26, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.stroke();
  } else if (expr === 'angry') {
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(CX, mouthY + 26, 30, 1.18 * Math.PI, 1.82 * Math.PI);
    ctx.stroke();
  } else if (expr === 'sad_plead') {
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(CX, mouthY + 22, 24, 1.2 * Math.PI, 1.8 * Math.PI);
    ctx.stroke();
  } else if (expr === 'calm_smirk' || expr === 'cold_win') {
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(CX - 22, mouthY + 4);
    ctx.quadraticCurveTo(CX + 8, mouthY + 14, CX + 30, mouthY - 4);
    ctx.stroke();
  } else if (expr === 'shock' || expr === 'caught_sweat' || expr === 'pale_panic') {
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(CX - 24, mouthY + 4);
    ctx.lineTo(CX + 24, mouthY + 4);
    ctx.stroke();
  } else {
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(CX, mouthY - 14, 30, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  }

  // Glossy cyan sweatdrop on caught/panic
  if (expr === 'caught_sweat' || expr === 'pale_panic') {
    const sx = CX + 98;
    const sy = HEAD_CY - 58;
    ctx.fillStyle = '#7BD8F8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 24);
    ctx.bezierCurveTo(sx + 18, sy - 4, sx + 18, sy + 20, sx, sy + 20);
    ctx.bezierCurveTo(sx - 18, sy + 20, sx - 18, sy - 4, sx, sy - 24);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(sx - 5, sy + 2, 3.5, 7, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle face color wash for unused param check avoidance
  void skinColor;
}

function drawLanyard(
  ctx: CanvasRenderingContext2D,
  color: string,
  label: string,
  skinColor: string,
  hairColor: string
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(CX - 48, 468);
  ctx.lineTo(CX, 578);
  ctx.lineTo(CX + 48, 468);
  ctx.stroke();

  const cw = 68;
  const ch = 84;
  const cx0 = CX - cw / 2;
  const cy0 = 576;
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(cx0, cy0, cw, ch, 8);
  ctx.fill();
  ctx.stroke();

  // Top stripe
  ctx.fillStyle = color;
  ctx.fillRect(cx0 + 2, cy0 + 2, cw - 4, 15);

  // Tiny mini-portrait circle
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.arc(CX, cy0 + 38, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hairColor;
  ctx.beginPath();
  ctx.arc(CX, cy0 + 35, 13, Math.PI, Math.PI * 2);
  ctx.fill();

  // Label
  ctx.fillStyle = INK;
  ctx.font = '900 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label.slice(0, 6), CX, cy0 + 68);
}

export function paintCharacterCanvas(
  canvas: HTMLCanvasElement,
  cfg: CharacterConfig
) {
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, W, H);

  const expr = cfg.expression ?? 'neutral';
  const baseSkin = cfg.skin ?? '#F0DEC5';
  const skinColor =
    expr === 'pale_panic' ? mixHex(baseSkin, '#DCE3E2', 0.35) : baseSkin;
  const hairColor = cfg.hair ?? '#2B1F1A';
  const trousers = cfg.trousers ?? '#2F333B';

  // 1. Legs (drawn behind torso)
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const lx = CX + side * 42;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 30;
    ctx.beginPath();
    ctx.moveTo(lx, 725);
    ctx.lineTo(lx, 968);
    ctx.stroke();

    ctx.strokeStyle = trousers;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(lx, 725);
    ctx.lineTo(lx, 968);
    ctx.stroke();
  }

  // 2. Arms (behind body silhouette edge)
  const leftAng = cfg.armLeftAngle ?? 0.25;
  const rightAng = cfg.armRightAngle ?? -0.25;
  for (const [side, ang] of [
    [-1, leftAng],
    [1, rightAng],
  ] as const) {
    const sx = CX + side * 88;
    const sy = 520;
    const len = 175;
    const ex = sx + Math.sin(ang) * len;
    const ey = sy + Math.cos(ang) * len;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + ex) / 2 + side * 20, (sy + ey) / 2, ex, ey);
    ctx.stroke();
    // Ink-dot hand
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(ex, ey, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Thick outer espresso silhouette for torso + head
  const drawTorsoPath = () => {
    ctx.beginPath();
    ctx.roundRect(CX - 98, 456, 196, 294, 96);
  };
  const drawHeadPath = () => {
    ctx.beginPath();
    ctx.ellipse(CX, HEAD_CY, HEAD_RX, HEAD_RY, 0, 0, Math.PI * 2);
  };

  ctx.strokeStyle = INK;
  ctx.lineWidth = 38;
  drawTorsoPath();
  ctx.stroke();
  drawHeadPath();
  ctx.stroke();

  // 4. Torso fill + clothing texture
  ctx.save();
  drawTorsoPath();
  ctx.clip();
  drawOutfitFill(ctx, cfg.outfit, CX - 102, 452, 204, 304);
  ctx.restore();

  // Inner torso outline
  ctx.strokeStyle = INK;
  ctx.lineWidth = 14;
  drawTorsoPath();
  ctx.stroke();

  // Optional lanyard ID card
  if (cfg.label) {
    drawLanyard(
      ctx,
      cfg.lanyardColor ?? '#248C9E',
      cfg.label,
      skinColor,
      hairColor
    );
  }

  // 5. Head fill + hair cap
  ctx.save();
  drawHeadPath();
  ctx.clip();
  ctx.fillStyle = skinColor;
  ctx.fillRect(CX - 150, HEAD_CY - 140, 300, 280);

  // Hair cap (sits cleanly ABOVE eyebrows so eyes & expressions are 100% open & readable!)
  ctx.fillStyle = hairColor;
  ctx.beginPath();
  ctx.ellipse(CX, HEAD_CY - 118, 152, 72, 0, 0, Math.PI * 2);
  ctx.fill();
  // Clean narrow sideburns framing cheeks
  ctx.fillRect(CX - 144, HEAD_CY - 96, 22, 88);
  ctx.fillRect(CX + 122, HEAD_CY - 96, 22, 88);
  // Subtle rounded hair top crown curve
  ctx.beginPath();
  ctx.arc(CX - 55, HEAD_CY - 78, 36, Math.PI * 0.9, Math.PI * 1.9);
  ctx.fill();

  // Subtle horizontal specular highlight across hair crown
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(CX - 58, HEAD_CY - 108);
  ctx.quadraticCurveTo(CX, HEAD_CY - 120, CX + 58, HEAD_CY - 108);
  ctx.stroke();

  // Optional headband
  if (cfg.headband) {
    ctx.strokeStyle = cfg.headband;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(CX, HEAD_CY + 14, 136, 1.18 * Math.PI, 1.82 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();

  // Head crisp border
  ctx.strokeStyle = INK;
  ctx.lineWidth = 16;
  drawHeadPath();
  ctx.stroke();

  // 6. Face expression
  drawFace(ctx, expr, skinColor, {
    glasses: cfg.glasses,
    mustache: cfg.mustache,
  });
}

export interface CharacterHandle {
  group: THREE.Group;
  billboard: THREE.Mesh;
  shadowBlob: THREE.Mesh;
  setExpression: (expr: Expression) => void;
  update: (
    time: number,
    cameraPos: THREE.Vector3,
    opts?: { talkRms?: number; walking?: boolean; blink?: boolean }
  ) => void;
  dispose: () => void;
}

export function createCharacterBillboard(cfg: CharacterConfig): CharacterHandle {
  const height = cfg.heightMeters ?? 1.62;
  const width = height * (W / H);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  let currentExpr: Expression = cfg.expression ?? 'neutral';
  paintCharacterCanvas(canvas, { ...cfg, expression: currentExpr });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const geo = new THREE.PlaneGeometry(width, height);
  // Shift pivot to character soles
  geo.translate(0, height / 2, 0);

  const mat = new THREE.MeshStandardMaterial({
    map: texture,
    emissive: new THREE.Color('#FFFFFF'),
    emissiveMap: texture,
    emissiveIntensity: 0.22, // Keeps faces crisp in deep shade while reacting to sun/room light
    roughness: 0.92,
    metalness: 0.0,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
  });

  const billboard = new THREE.Mesh(geo, mat);
  billboard.castShadow = true;
  billboard.receiveShadow = false;
  billboard.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: texture,
    alphaTest: 0.45,
  });

  // Contact AO shadow blob right beneath soles
  const blobCanvas = document.createElement('canvas');
  blobCanvas.width = 128;
  blobCanvas.height = 128;
  const bctx = blobCanvas.getContext('2d')!;
  const grad = bctx.createRadialGradient(64, 64, 6, 64, 64, 58);
  grad.addColorStop(0, 'rgba(0,0,0,0.45)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  bctx.fillStyle = grad;
  bctx.fillRect(0, 0, 128, 128);
  const blobTex = new THREE.CanvasTexture(blobCanvas);
  const blobGeo = new THREE.PlaneGeometry(width * 0.72, width * 0.42);
  blobGeo.rotateX(-Math.PI / 2);
  const shadowBlob = new THREE.Mesh(
    blobGeo,
    new THREE.MeshBasicMaterial({
      map: blobTex,
      transparent: true,
      depthWrite: false,
    })
  );
  shadowBlob.position.y = 0.015;

  const group = new THREE.Group();
  group.name = `char_${cfg.id}`;
  group.add(billboard);
  group.add(shadowBlob);

  let popTimer = 0;
  let lastBlink = false;
  const seed = cfg.id.split('').reduce((s, c) => s + c.charCodeAt(0), 0) * 0.37;

  const redraw = (expr: Expression) => {
    paintCharacterCanvas(canvas, { ...cfg, expression: expr });
    texture.needsUpdate = true;
  };

  return {
    group,
    billboard,
    shadowBlob,
    setExpression(expr: Expression) {
      if (expr === currentExpr) return;
      currentExpr = expr;
      popTimer = 0.22;
      redraw(lastBlink ? 'blink' : currentExpr);
    },
    update(time, cameraPos, opts = {}) {
      // Yaw-only billboard facing active camera
      const dx = cameraPos.x - group.position.x;
      const dz = cameraPos.z - group.position.z;
      billboard.rotation.y = Math.atan2(dx, dz);

      const blink = Boolean(opts.blink);
      if (blink !== lastBlink) {
        lastBlink = blink;
        redraw(blink ? 'blink' : currentExpr);
      }

      // Micro-life: breathing + audio RMS talk pulse + spring pop
      let sy = 1 + Math.sin(time * 2.1 + seed) * 0.012;
      let py = 0;
      const rms = opts.talkRms ?? 0;
      if (rms > 0) {
        sy += rms * 0.035;
        py += rms * 0.025;
      }
      if (opts.walking) {
        py += Math.abs(Math.sin(time * 9 + seed)) * 0.05;
        billboard.rotation.z = Math.sin(time * 4.5 + seed) * 0.04;
      } else {
        billboard.rotation.z = 0;
      }
      if (popTimer > 0) {
        popTimer = Math.max(0, popTimer - 1 / 60);
        sy += Math.sin(popTimer * 28) * (popTimer / 0.22) * 0.09;
      }
      billboard.scale.set(1 / Math.sqrt(sy), sy, 1);
      billboard.position.y = py;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      texture.dispose();
      blobGeo.dispose();
      blobTex.dispose();
      (billboard.customDepthMaterial as THREE.Material).dispose();
    },
  };
}
