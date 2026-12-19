/**
 * Procedural PBR Canvas Textures for Hyper-Local Indonesian 3D Worlds
 * Crisp albedo + bump maps without heavy external asset downloads.
 */
import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function finalizeTex(
  c: HTMLCanvasElement,
  opts?: { repeatX?: number; repeatY?: number; srgb?: boolean }
): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  if (opts?.repeatX || opts?.repeatY) {
    t.repeat.set(opts.repeatX ?? 1, opts.repeatY ?? 1);
  }
  t.colorSpace = opts?.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function createSlattedWoodTextures(repeatX = 1, repeatY = 2) {
  const [c, ctx] = makeCanvas(512, 512);
  const [b, bctx] = makeCanvas(512, 512);
  const slats = 8;
  const sh = 512 / slats;

  for (let i = 0; i < slats; i++) {
    const y = i * sh;
    const tone = 148 + ((i * 19) % 24) - 12;
    ctx.fillStyle = `rgb(${tone}, ${Math.round(tone * 0.63)}, ${Math.round(tone * 0.34)})`;
    ctx.fillRect(0, y + 3, 512, sh - 6);
    // Fine grain
    ctx.strokeStyle = 'rgba(55, 28, 12, 0.22)';
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 16; g++) {
      const gy = y + 6 + g * ((sh - 12) / 16);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + ((g % 3) - 1) * 3, 340, gy - ((g % 2) * 2), 512, gy);
      ctx.stroke();
    }
    // Deep dark gap seam
    ctx.fillStyle = '#2B180B';
    ctx.fillRect(0, y, 512, 3);
    ctx.fillRect(0, y + sh - 3, 512, 3);

    bctx.fillStyle = '#DADADA';
    bctx.fillRect(0, y + 4, 512, sh - 8);
    bctx.fillStyle = '#181818';
    bctx.fillRect(0, y, 512, 4);
    bctx.fillRect(0, y + sh - 4, 512, 4);
  }
  return {
    map: finalizeTex(c, { repeatX, repeatY }),
    bumpMap: finalizeTex(b, { repeatX, repeatY, srgb: false }),
  };
}

export function createWeatheredConcreteTextures(baseHex = '#9CA1A6', dampBottom = true) {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle plaster mottling
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 8 + Math.random() * 28;
    const v = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(28,32,38,0.05)';
    ctx.fillStyle = v;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Vertical rain streaks
  for (let i = 0; i < 28; i++) {
    const x = Math.random() * 512;
    const w = 3 + Math.random() * 14;
    const grad = ctx.createLinearGradient(0, 0, 0, 220 + Math.random() * 240);
    grad.addColorStop(0, 'rgba(34, 38, 42, 0.22)');
    grad.addColorStop(1, 'rgba(34, 38, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, w, 420);
  }

  if (dampBottom) {
    const dg = ctx.createLinearGradient(0, 320, 0, 512);
    dg.addColorStop(0, 'rgba(42, 46, 40, 0)');
    dg.addColorStop(1, 'rgba(38, 44, 34, 0.42)');
    ctx.fillStyle = dg;
    ctx.fillRect(0, 320, 512, 192);
  }

  return finalizeTex(c);
}

export function createTerracottaRoofTextures(repeatX = 3, repeatY = 2) {
  const [c, ctx] = makeCanvas(512, 512);
  const [b, bctx] = makeCanvas(512, 512);
  const cols = 12;
  const rows = 8;
  const cw = 512 / cols;
  const rh = 512 / rows;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = col * cw;
      const y = r * rh;
      const shade = 165 + ((r * 7 + col * 13) % 34) - 16;
      const g = ctx.createLinearGradient(x, y, x + cw, y);
      g.addColorStop(0, `rgb(${shade - 26}, ${Math.round(shade * 0.34)}, ${Math.round(shade * 0.16)})`);
      g.addColorStop(0.5, `rgb(${shade + 18}, ${Math.round(shade * 0.48)}, ${Math.round(shade * 0.22)})`);
      g.addColorStop(1, `rgb(${shade - 32}, ${Math.round(shade * 0.30)}, ${Math.round(shade * 0.14)})`);
      ctx.fillStyle = g;
      ctx.fillRect(x, y, cw, rh);

      ctx.fillStyle = 'rgba(20, 8, 4, 0.38)';
      ctx.fillRect(x, y + rh - 5, cw, 5);

      const bg = bctx.createLinearGradient(x, y, x + cw, y);
      bg.addColorStop(0, '#303030');
      bg.addColorStop(0.5, '#F0F0F0');
      bg.addColorStop(1, '#303030');
      bctx.fillStyle = bg;
      bctx.fillRect(x, y, cw, rh - 4);
      bctx.fillStyle = '#141414';
      bctx.fillRect(x, y + rh - 4, cw, 4);
    }
  }
  return {
    map: finalizeTex(c, { repeatX, repeatY }),
    bumpMap: finalizeTex(b, { repeatX, repeatY, srgb: false }),
  };
}

export function createRollingDoorTextures() {
  const [c, ctx] = makeCanvas(512, 512);
  const [b, bctx] = makeCanvas(512, 512);
  const slats = 24;
  const h = 512 / slats;
  for (let i = 0; i < slats; i++) {
    const y = i * h;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#85909B');
    g.addColorStop(0.45, '#B4BFC9');
    g.addColorStop(1, '#5F6973');
    ctx.fillStyle = g;
    ctx.fillRect(0, y, 512, h);
    const bg = bctx.createLinearGradient(0, y, 0, y + h);
    bg.addColorStop(0, '#303030');
    bg.addColorStop(0.5, '#FFFFFF');
    bg.addColorStop(1, '#202020');
    bctx.fillStyle = bg;
    bctx.fillRect(0, y, 512, h);
  }
  return {
    map: finalizeTex(c),
    bumpMap: finalizeTex(b, { srgb: false }),
  };
}

export function createAsphaltTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#3C4045';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const lum = 44 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgb(${lum},${lum + 2},${lum + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // Subtle oil & tire wear bands
  ctx.fillStyle = 'rgba(18, 20, 24, 0.25)';
  ctx.fillRect(0, 120, 512, 65);
  ctx.fillRect(0, 315, 512, 65);
  // Crisp white edge lines
  ctx.fillStyle = 'rgba(236, 240, 244, 0.82)';
  ctx.fillRect(0, 28, 512, 14);
  ctx.fillRect(0, 470, 512, 14);
  return finalizeTex(c, { repeatX: 4, repeatY: 1 });
}

export function createTileFloorTexture(repeatX = 6, repeatY = 6) {
  const [c, ctx] = makeCanvas(512, 512);
  const cells = 4;
  const s = 512 / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const base = 186 + ((x + y) % 2) * 8;
      ctx.fillStyle = `rgb(${base}, ${base - 8}, ${base - 20})`;
      ctx.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
    }
  }
  return finalizeTex(c, { repeatX, repeatY });
}

export function createWhiteboardTexture() {
  const [c, ctx] = makeCanvas(1024, 640);
  ctx.fillStyle = '#F5F6F2';
  ctx.fillRect(0, 0, 1024, 640);
  ctx.strokeStyle = '#9EA4AD';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, 1002, 618);

  ctx.fillStyle = '#202630';
  ctx.font = '900 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ARISAN KANTOR 2026', 512, 92);

  ctx.fillStyle = '#4B5563';
  ctx.font = '700 30px sans-serif';
  ctx.fillText('12 orang × Rp500rb = Rp6 JUTA · Ketua: Pak Dedi', 512, 144);

  const rows = [
    ['SEP', 'Darsono', '(titipan Pak Dedi)'],
    ['OKT', 'Rina', '(titipan Pak Dedi)'],
    ['NOV', 'Bu Yati', '(titipan Pak Dedi)'],
    ['DES', 'DEDI  ?', ''],
  ];
  rows.forEach((r, idx) => {
    const ry = 235 + idx * 92;
    ctx.strokeStyle = '#D7DBE0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(64, ry + 34);
    ctx.lineTo(960, ry + 34);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#1E293B';
    ctx.font = '800 36px sans-serif';
    ctx.fillText(r[0], 78, ry);
    ctx.fillStyle = idx === 3 ? '#C22A23' : '#1E293B';
    ctx.fillText(r[1], 210, ry);
    ctx.fillStyle = '#6B7280';
    ctx.font = '600 26px sans-serif';
    ctx.fillText(r[2], 460, ry);

    if (idx < 3) {
      ctx.strokeStyle = '#249154';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(875, ry - 4);
      ctx.lineTo(898, ry + 16);
      ctx.lineTo(936, ry - 26);
      ctx.stroke();
    }
  });

  return finalizeTex(c);
}

export function createPaperSlipTexture(label: string) {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#F7F7F5';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#D6D6D2';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 248);
  ctx.fillStyle = '#183C85';
  ctx.font = '900 84px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 130);
  return finalizeTex(c);
}

export function createBanknoteTexture() {
  const [c, ctx] = makeCanvas(512, 220);
  ctx.fillStyle = '#D94348';
  ctx.fillRect(0, 0, 512, 220);
  ctx.fillStyle = '#EE6A6E';
  ctx.fillRect(20, 20, 472, 180);
  ctx.fillStyle = '#FFF4E8';
  ctx.font = '900 62px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('100.000', 466, 92);
  ctx.textAlign = 'left';
  ctx.font = '700 28px sans-serif';
  ctx.fillText('RUPIAH', 42, 178);
  return finalizeTex(c);
}

export function createAwningTexture(colorA: string, colorB = '#F6F4EF') {
  const [c, ctx] = makeCanvas(256, 128);
  const stripes = 8;
  const w = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.fillRect(i * w, 0, w, 128);
  }
  return finalizeTex(c);
}
