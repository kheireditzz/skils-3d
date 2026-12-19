# Metode 8 Tahap Fotorealistik & Audit "3 Hal Palsu" (Untuk Three.js & Blender)

Disarikan dari analisa penuh video referensi **`@kemal.hibatullah`** (`Jalan Thamrin 3D`, `117 s`, 8 tahap iteratif + audit visual mandiri) dan diterapkan langsung ke pipeline **Three.js** (`SKILS 3D` & skill **`threejs-drama-short`**).

> **Aturan emas:** DILARANG membangun seluruh dunia 3D dalam 1 kali jalan/prompt! Pecah selalu menjadi **8 tahap berurutan** — dan tiap tahap **WAJIB cek visual sendiri sebelum lanjut.**

---

## 1. Formula Prompt & Framing Awal (Sebelum Tahap 01)
Wajib tulis 5 parameter ini secara eksplisit di brief scene:
1. **Lokasi & Suasana Waktu:** mis. *"jalan protokol Jakarta / komplek perumahan sore hari"*.
2. **Keberagaman Bangunan:** tinggi berbeda, gaya kaca vs beton/plester, jangan seragam.
3. **Detail Lajur & Jalanan:** jumlah lajur, marka/zebra cross, trotoar lebar, tactile paving kuning, bollard, hidran, halte, pohon pinggir jalan.
4. **Tanpa Logo Asal / Merek Palsu Berlebihan:** hanya papan tanda diegetik relevan cerita.
5. **Kamera Realistis:** setinggi mata manusia (`1.55–1.65 m`), **lensa `35 mm` (`fov ≈ 38–42°`)**, rasio **`1080×1920` (9:16)**, **menghadap ke ujung jalan / titik hilang** supaya gedung/bangunan terlihat menjulang megah.

---

## 2. Pipeline 8 Tahap Wajib (Three.js Build Order)

| Tahap | Fokus | Yang Dibangun | Gate Verifikasi |
| --- | --- | --- | --- |
| **01 · Kerangka** | Blockout & proporsi skala meter asli | Jalan, trotoar, massa gedung, posisi kamera, titik hilang | Skala 1:1 sesuai dunia nyata; kamera tidak nabrak tembok |
| **02 · Bentuk** | Detail siluet & geometri asli | Kusen/mullion, balkon, bollard, halte, bangku, kanopi, hidran, pohon multi-cabang, bevel/LatheGeometry | **Tidak ada tiang/pohon membelah tengah frame!** |
| **03 · Warna** | Palet albedo realistis | Warna beton hangat, aspal abu gelap, atap terakota, signage akurat (bukan neon/polos) | Minimal `≥ 4` keluarga warna harmonis per frame |
| **04 · Tekstur** | Wear & noise prosedural dari kode | Retak aspal, jejak ban, noda lembap bawah dinding, garis hujan, serat kayu, tactile paving kuning | Zero permukaan polos 100% datar |
| **05 · Material** | Respons PBR cahaya | `roughness`/`metalness` akurat, kaca reflektif (`envMap`), logam bollard berkilau tepi, aspal doff | Benda kaca ≠ plastik ≠ beton ≠ logam |
| **06 · Langit** | Sky dome & awan berlapis | Gradien langit sesuai waktu + awan berlapis bergerak pelan | **Dilarang langit putih polos!** |
| **07 · Matahari** | Arah key light & bayangan | Sudut rendah dramatis, bayangan lembut memanjang, kontras terang-gelap | **Lampu jendela/gedung alami** (tidak acak seperti *confetti*!) |
| **08 · Udara** | Kabut 2 lapis & atmosfer | Kabut jarak jauh + haze hangat/sejuk tipis dekat horizon (*aerial perspective*) | Gedung/pohon belakang memudar lembut berlapis |

---

## 3. Gerbang Audit Wajib Tiap Tahap: "Sebutin 3 Hal yang Bikin Kelihatan Palsu!"

Di **setiap tahap** (terutama 02, 04, 06, 07, 08), render preview PNG lalu lakukan kritik diri singkat:
1. Tulis **3 hal paling bikin adegan terlihat palsu/AI** (contoh nyata dari video: *1. Tiang lampu membelah tengah frame → geser; 2. Langit putih polos → pasang awan berlapis; 3. Lampu kantor seperti confetti → kelompokkan per lantai & ruangan!*).
2. **Perbaiki ketiganya dulu** sebelum naik ke tahap berikutnya.
3. Setelah Tahap 08 lolos, baru kunci animasi & jalankan render (`contoh: 4 detik, 24 fps, awan gerak, kamera maju 1 m` → lalu penuh 10–65 detik sesuai **`STORYBOARD_CAMERA_LOCK.json`**).

---

## 4. Perbandingan Efisiensi: Blender Cycles vs Three.js Kita
| Aspek | Blender Cycles (Video Ref, GTX 1650) | Three.js Pipeline Kita (`SKILS 3D`) |
| --- | --- | --- |
| Render 1 frame | ~`3 menit` (`96 frame = 5+ jam!`) | **~`1 detik` di cloud CI (`1080×1920`)** |
| Penguasaan iterasi | Via Blender MCP + Claude Desktop | Langsung kode `threejs-drama-short` + preview browser + GitHub Actions |
| Kekuatan terbaik | Still ultra-fotorealistis & refleksi raytraced | Animasi cerita 2D-berisi-in-3D (`10–65 s`), cepat, hemat, 1:1 storyboard lock |
