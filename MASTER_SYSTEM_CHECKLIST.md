# MASTER SYSTEM CHECKLIST — SKILS 3D (10-Second Training → Full Production)

Dokumen pengunci **SEMUA sistem** yang ada di folder `/sdcard/Download/Skils 3D/` agar **nol meleset** saat dipakai membuat skill & video 3D ke depannya.

> **Strategi utama:** Latih & sempurnakan dulu **1 video training 10 detik (6 shot)** sampai **100% lolos semua gerbang di bawah ini**. Begitu video 10 detik sudah sempurna, barulah template dipakai bebas untuk video penuh `55–65 detik`.

---

## Peta Lengkap 12/12 Folder di `/sdcard/Download/Skils 3D/` (Zero Terlewat)

| Folder | Peran Wajib dalam Pipeline Training 10 Detik → Produksi |
| --- | --- |
| `Storybord/` | Cast 18 profesi gemuk & berisi, katalog 110+ benda 3D, metode 8 tahap, storyboard PNG, & **`STORYBOARD_CAMERA_LOCK.json` (1:1 lock)**. |
| `blender/` | Pipeline Blender EEVEE opsional (`a_lib..f_drive.py`, pool **3D FX `c_fx.py`**, `export.mjs`). |
| `characters/` | Renderer karakter **`rick.js` LOCKED** + `rick_ext.js` + sheet perbandingan `faces_vs_ricks.jpg` & `roster.jpg`. |
| `docs/` | `01_STYLE_BIBLE`..`08_SET_QUALITY_CELYXI_STUDY` (script formula, triple hook, 19-video deep study, lessons log). |
| `engine/` | Engine Three.js lengkap (`main_template.js`, `motion.js`, `paint.js`, `roman.js`, `toonbase.js`, `three.module.js`). |
| `kit/` | Fondasi `cartoon-short-kit` (referensi vendor & contoh struktur proyek). |
| `reference/` | **Studi privat saja** (side-by-side comparison `ricks-study/`, `celyxi/`, `kit-reports/` — tidak ikut di-publish). |
| `tools/` | `new_project.py`, `tts.py`, `tighten_voice.py`, `timing.py`, `captions.py`, `sheet.py`, `fonts/`, **`study/qa_motion.py`**. |
| `src/` | Kode aplikasi Three.js strict TypeScript (`main.ts`, `drama-scenes.ts`, `textures.ts`, `sfx.ts`, `templates/`, `vendor/`). |
| `dist/` | Build produksi Vite siap jalan / upload. |
| `render/` | Arsip QA stills PNG hasil render cloud. |
| `skill-threejs-drama-short/` | Paket skill portabel lengkap yang sudah menyatukan semua standar di atas + `cinetic-studio`. |

---

## Peta Semua Sistem Wajib yang Terpakai (Zero Yang Terlewat)

| # | Sistem / File di `Skils 3D` | Fungsi Wajib di Setiap Video |
| --- | --- | --- |
| **1** | `RULEBOOK.md` + `CLAUDE.md` + `docs/01..08` | 51 aturan keras: 7 motion layer, `≤ 2.2 s`/komposisi, `≤ 2` hard cut, **hanya karakter yang 2D**, **Celyxi set bar** (`#49`), audio `−20 dB / −12 dB / −14 LUFS / −2 dBTP`, face glow `screen 0.4`. |
| **2** | `Storybord/KARAKTER_2D_BERISI_DAN_DUNIA_REALISTIS.md` + `karakter_master_18_profesi.png` + `characters/rick.js` | Karakter **2D gemuk & berisi** (tangan berjempol, kaki & sepatu tebal bersol, shading volume, alis selalu terlihat, pakaian sesuai profesi). Setiap cerita baru desain cast baru dari 18 profesi ini. |
| **3** | `Storybord/KATALOG_DUNIA_DAN_BENDA_LENGKAP.md` + `katalog_benda_dunia_sheet.png` | 10 kategori, 110+ aset dunia nyata, **skala meter asli 1:1** (`LatheGeometry` / `ExtrudeGeometry` / multi-part / GLB), **nol kotak mainan polos**. |
| **4** | `Storybord/METODE_8_TAHAP_REALISTIS.md` | Bangun dunia **8 tahap berurutan** (`01 Kerangka → 02 Bentuk → 03 Warna → 04 Tekstur → 05 Material → 06 Langit → 07 Matahari → 08 Udara`) + audit wajib **"Sebutin 3 hal yang bikin kelihatan palsu!"** di tiap tahap. |
| **5** | `Storybord/STORYBOARD_CAMERA_LOCK.json` + `storyboard_10s.png` | Kontrak **1:1 zero drift** — kamera, `fov`, `roll`, posisi aktor, ekspresi, props, FX 3D, caption `yPct: 74%`, dan timecode SFX di video final **WAJIB identik** dengan storyboard. |
| **6** | `engine/web/` + `src/templates/` (+ opsional `blender/`) | Engine Three.js (`three.module.js`, `motion.js`, `paint.js`, `toonbase.js`, `character-rig.ts`, `rick-billboard.ts`, `indonesian-world.ts`, `post-pipeline.ts`). |
| **7** | `tools/` (`tts.py`, `tighten_voice.py`, `timing.py`, `captions.py`, `sheet.py`) | Suara 1 take, trim hening saja (`−58 dB`, guard `90 ms`), Word timing Whisper, subtitle `Lilita One` pop (`y = 1250 / 1920`). |
| **8** | `tools/study/qa_motion.py` + `motion.py` | Gate otomatis sebelum render final: `moving ≥ 95%`, `local ≥ 91%`, `dead ≤ 4.5%`, `longest dead ≤ 0.7 s`, `area ≥ 30%`, `comp change ≤ 2.2 s`, `hard cuts ≤ 2`. |
| **9** | Skill `cinetic-studio` | *Start in action* di frame 0, lulus uji *mute* di lebar HP `360 px`, *one place to read*, tempo review, verifikasi file hasil decode. |

---

## Alur Latihan Video 10 Detik (Checklist Eksekusi 1–8)

1. **[ ] Cast & Prop Design:** Pilih/modifikasi karakter berisi dari 18 profesi + daftar props skala asli 1:1.
2. **[ ] Storyboard 1:1 Lock:** Kunci 6 shot (`0.0–10.0 s`, rata-rata `1.67 s/shot`) ke `storyboard_10s.png` + `STORYBOARD_CAMERA_LOCK.json`. **Tunggu OK Dev.**
3. **[ ] Bangun Dunia 8 Tahap:** Kerjakan `01..08` satu per satu; tiap tahap tulis & perbaiki **3 hal yang kelihatan palsu**.
4. **[ ] 7 Motion Layers & 3D-Only FX:** Pastikan tiap shot punya `≥ 4` layer (`A`/`D` + `F` + `G`), tanpa *beat-pulse nod/hop*, dan semua efek (keringat, uap, uang, debu, `"!"`) berupa geometri 3D.
5. **[ ] Preview & Mid-Shot Stills:** Cek **setiap** shot dari tengah durasinya — nol frame kosong, terpotong, *hat-only*, atau tembus tembok.
6. **[ ] Gate `qa_motion.py`:** Jalankan di PC / GitHub Actions (`opencv-python-headless`) → wajib **PASS**.
7. **[ ] Audio & Post:** Musik `−20 dB`, SFX nyata `~8 hits/10 s` di `−12 dB`, face glow `screen 0.4` (`gblur sigma=20`), master **`−14 LUFS` / `−2 dBTP`**.
8. **[ ] Evaluasi Video 10 Detik:** Tonton *mute* di ukuran HP + pakai suara; catat koreksi ke `docs/05_LESSONS_AND_FEEDBACK.md` lalu kunci ke skill!
