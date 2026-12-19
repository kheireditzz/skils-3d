/**
 * Strict-TypeScript Three.js wrapper around the LOCKED Ricks Clips renderer (rick.js).
 * Pure white UNLIT head/face so scene lights & grades never muddy character expressions.
 */
import * as THREE from 'three';

export interface RickOutfit {
  skin?: string;
  body?: string;
  body2?: string;
  shirt?: string;
  hat?: string;
  hatCol?: string;
  hair?: string;
  hairCol?: string;
  glasses?: string;
  stache?: boolean;
  beard?: boolean;
  badge?: boolean;
  kid?: boolean;
  [key: string]: unknown;
}

export interface RickOpts {
  pose?: 'stand' | 'sit';
  expr?:
    | 'neutral'
    | 'grin'
    | 'beam'
    | 'smile'
    | 'smugsmile'
    | 'smirk'
    | 'sly'
    | 'bored'
    | 'sleepy'
    | 'stern'
    | 'angry'
    | 'shock'
    | 'nervous'
    | 'think'
    | 'laugh'
    | 'wink';
  look?: number;
  L?: string | { a: string; b: string; t: number };
  R?: string | { a: string; b: string; t: number };
  propL?: string;
  propR?: string;
  headTilt?: number;
  weight?: number;
  blink?: boolean;
  talk?: number;
  walk?: number;
  squash?: number;
}

export type RickDrawFn = (g: CanvasRenderingContext2D, o: RickOutfit, opts?: RickOpts) => void;

export interface RickBillboardHandle {
  group: THREE.Group;
  mesh: THREE.Mesh;
  update: (cameraPos: THREE.Vector3, opts?: RickOpts) => void;
  dispose: () => void;
}

const CW = 512;
const CH = 768;

/**
 * Creates a Three.js Y-yawed unlit billboard using the locked rick() Canvas2D draw function.
 * Pass `rick` imported from `../vendor/characters/rick.js`.
 */
export function createRickBillboard(
  drawRick: RickDrawFn,
  outfit: RickOutfit,
  initialOpts: RickOpts = {},
  heightMeters = 1.68
): RickBillboardHandle {
  const canvas = document.createElement('canvas');
  canvas.width = CW;
  canvas.height = CH;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const paint = (opts: RickOpts) => {
    ctx.clearRect(0, 0, CW, CH);
    ctx.save();
    // rick.js units: head radius = 100, origin = feet (0, 0), up = negative y
    ctx.translate(CW / 2, CH - 36);
    ctx.scale(1.08, 1.08);
    drawRick(ctx, outfit, opts);
    ctx.restore();
    texture.needsUpdate = true;
  };
  paint(initialOpts);

  const widthMeters = heightMeters * (CW / CH);
  const geo = new THREE.PlaneGeometry(widthMeters, heightMeters);
  geo.translate(0, heightMeters / 2, 0);

  // MeshBasicMaterial keeps white faces PURE WHITE untouched by scene tints (RULEBOOK #20)
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: texture,
    alphaTest: 0.42,
  });

  const group = new THREE.Group();
  group.add(mesh);

  let lastKey = JSON.stringify(initialOpts);

  return {
    group,
    mesh,
    update(cameraPos, opts) {
      mesh.rotation.y = Math.atan2(cameraPos.x - group.position.x, cameraPos.z - group.position.z);
      if (opts) {
        const key = JSON.stringify(opts);
        if (key !== lastKey) {
          lastKey = key;
          paint(opts);
        }
      }
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      texture.dispose();
      (mesh.customDepthMaterial as THREE.Material).dispose();
    },
  };
}
