# SKILS 3D — Three.js Vertical 9:16 Drama Short Studio

Dibangun dari hasil bedah 2 full video referensi (`@garispustaka_`) + integrasi disiplin **`cinetic-studio`** dan skill **`threejs-drama-short`**.

## Isi Paket
- `dist/` — Build produksi Vite siap dibuka langsung di browser / HP / Colab.
- `src/` — Kode sumber TypeScript + Three.js + template skill (`character-rig.ts`, `indonesian-world.ts`, `post-pipeline.ts`).
- `render_colab.ipynb` — Notebook Google Colab untuk render otomatis **`1080×1920 @ 30fps`** H.264 CRF 16 via Playwright + FFmpeg.
- `skill-threejs-drama-short/` — Salinan lengkap skill + referensi forensik + template kode.

## Jalankan Lokal
```bash
cd ~/projects/skils-3d
npm install
npm run dev      # preview interaktif 9:16
npm run build    # tsc --noEmit && vite build
```
