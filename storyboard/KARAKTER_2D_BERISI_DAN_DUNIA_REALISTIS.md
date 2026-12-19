# Standar Karakter 2D Berisi & Dunia 3D Realistis

Dokumen spesifikasi resmi untuk proyek **SKILS 3D** dan skill **`threejs-drama-short`**.
Semua karakter tetap **2D** agar ekspresif, tajam, dan hemat render, **TETAPI wajib gemuk/berisi, proporsional, rapi, dan sempurna dari ujung rambut sampai sepatu** — dipadukan dengan **pakaian akurat sesuai profesi**, **benda (props) realistis**, dan **suasana sinematik**.

---

## 1. Anatomi Karakter 2D Gemuk & Berisi (Anti-Kurus / Anti-Stik)

| Bagian Tubuh | Aturan Wajib (Berisi & Rapi) | Yang Dilarang |
| --- | --- | --- |
| **Kepala & Muka** | Oval chubby agak lebar (`w/h ≈ 1.12–1.18`), pipi penuh lembut, dagu membulat, **tanpa hidung**, gradasi bayangan halus satu sisi + highlight tipis di dahi/rambut. **Alis tebal selalu terlihat.** | Kepala lonjong kurus, rambut/topi menutupi alis, garis outline tipis pudar. |
| **Badan (Torso)** | **Pear-belly / kapsul berisi** — bahu membulat lebar (`±0.62 headW`), perut sedikit membuncit alami di bawah dada (`±0.72 headW`), pinggul kokoh (`±0.66 headW`). **Wajib ada shading volume** (terang kiri-atas, bayangan lembut kanan-bawah) agar terasa "3D berisi". | Kotak kaku, garis lurus pipih tanpa volume, warna datar 100%. |
| **Lengan & Tangan** | **Lengan berisi** dengan bentuk kapsul meruncing halus (pangkal bahu tebal `≈ 26–30 px` → pergelangan `≈ 18–20 px` pada skala kanvas `headR=100`), bahu tertutup lengan baju puffy/pendek. **Tangan berbentuk rounded mitten lembut + lengkungan jempol** (warna kulit hangat, outline rapi). | Garis stik kawat tipis, tangan titik hitam kecil tanpa bentuk, siku patah tajam. |
| **Kaki & Sepatu** | **Kaki berisi & kokoh** mengikuti bentuk celana/rok (paha `≈ 30–34 px` → betis `≈ 24–26 px`), lekuk lutut natural, **sepatu/boots/pantofel tebal berdetail sol + highlight** (warna sesuai profesi!). | Dua garis lurus kurus melayang, kaki tanpa sepatu/sol. |
| **Outline (Garis Tepi)** | **Espresso brush outline tebal & rapi (`#261B17`)** — tebal luar `~5.5–6.5%` lebar kepala, sedikit lebih tebal di sisi bawah/bayangan (`inkRing`), garis detail dalam tipis (`2–3 px`) agar pakaian tetap bersih terbaca di ukuran HP (`360 px`). | Hitam pekat `#000000` kaku dengan ketebalan sama rata atau garis bergerigi. |
| **Ekspresi & Kehidupan** | 16 ekspresi tajam (`smirk`, `grin`, `beam`, `shock`, `nervous`, `angry`, `sly`, `laugh`, `cold_win`, dst.), mata selalu punya ruang napas, blink alami 4 frame, **squash & stretch lembut saat kaget/tertawa**. | Wajah datar beku, mulut/kumis saling bertabrakan. |

### Checklist Kesempurnaan Karakter di Dalam Video
- [ ] Bahu, lengan, perut, pinggul, paha, betis, dan sepatu semuanya **terlihat berisi dan menyatu halus** (zero sambungan patah/putus).
- [ ] **Tangan benar-benar menggenggam properti** (lapisan jari/jempol depan menutup sebagian pegangan toples/gelas/tablet/nota).
- [ ] **Contact shadow AO lembut** menempel persis di bawah kedua sol sepatu (zero efek melayang).
- [ ] Proporsi antar-karakter **konsisten** di semua shot (wide, medium, close-up).

---

## 2. Pakaian & Properti Wajib Sesuai Profesi (Contoh 6 Archetype)

| Profesi | Pakaian & Aksesori Khas | Sepatu / Alas | Properti Tangan Realistis |
| --- | --- | --- | --- |
| **Pak RT / Ketua Arisan** | Batik kawung marun-emas (lengan pendek rapi), peci hitam beludru, lanyard `RT 04` + ID foto mini, kumis rapi | Pantofel kulit cokelat gelap mengilap + sol hitam | Amplop kas cokelat-kuning & stempel kayu |
| **Petugas BPN / Surveyor** | Kemeja kerja abu-biru, rompi proyek oranye reflektif 2 pita perak, helm kuning proyek, lanyard `BPN` | Boots kerja cokelat tebal bersol karet | Tongkat GPS Geodetik berdome putih & tablet peta satelit |
| **Kasir / Barista Warung** | Kaos putih rapi + apron kanvas cokelat bertali kulit & saku depan, topi baseball merah, jam tangan | Sneakers putih-navy bersol tebal | Toples kas kaca tutup merah & gelas es kopi susu sedotan hijau |
| **Ibu Kantor / Bendahara** | Hijab/sanggul rapi, blazer mustard hangat, inner krem, kacamata bulat tipis, bros kecil | Flats/loafers cokelat rapi | Buku kas bersampul & pulpen metalik |
| **Mandor / Operator** | Kemeja flanel kotak-kotak merah-cokelat di atas kaos putih, rompi gelap, helm putih, ID saku | Boots lapangan gelap kokoh | Walkie-talkie berantena & kunci pas logam |
| **Pedagang Bakso** | Polo hijau zamrud, celemek biru tua ber-pita pinggang, handuk kecil putih di bahu | Sepatu santai anti-slip gelap | Mangkuk bakso putih-merah berasap + sendok + bakso/mie |

*Aturan tambahan: untuk setiap video baru, **WAJIB desain cast baru** dan sesuaikan profesi, warna baju (`≥ 4 keluarga warna/frame`), serta ID card dengan tema cerita.*

---

## 3. Standar Benda / Props Realistis (3D Geometry / High-Detail Texture)

Semua benda di dunia 3D **WAJIB punya material, ketebalan, pantulan, dan detail nyata** — dilarang memakai kotak polos satu warna:
1. **Toples Kas Kaca:** dinding kaca transparan (`roughness 0.08–0.12`, specular rim putih), tutup ulir merah mengilap, label kertas cetak sedikit melengkung, isi gulungan kertas & uang kelihatan di dalam.
2. **Uang & Nota/Struk:** warna akurat (Rp100.000 merah tua ber-angka tajam & motif pita; nota putih dengan header toko, nomor seri `#041`, tanggal, nominal, stempel merah transparan `GANDA!`).
3. **Minuman & Makanan (Kantin/Warung):** gelas plastik bening ber-lapis warna (es batu transparan, susu putih bawah, kopi cokelat atas, sedotan hijau miring, embun titik air tipis), piring keramik mengilap, mangkuk ayam/bakso dengan kuah reflektif & **uap asap 3D**.
4. **Alat Digital & Survei:** tablet/HP ber-bezel gelap tipis dengan pantulan layar miring, UI peta satelit tajam (jalan aspal, atap terakota, pohon, garis batas putus-putus, pin merah), tiang GPS geodetik kuning berskala & dome receiver putih.
5. **Furniture & Arsitektur (Standar Celyxi):** meja kayu bersekat nyata dengan alur celah gelap & serat kayu bump map, kursi besi doff, kaca jendela bermullion aluminium yang memantulkan ruko luar, rolling door bergelombang metalik, genteng terakota ber-ridge, toren air oranye ber-ribs + pipa PVC.

---

## 4. Standar Suasana & Pencahayaan (4 Mood Sinematik)

| Mood Suasana | Cahaya Utama & Bayangan | Elemen Atmosfer (Layer F + G) | Cocok Untuk |
| --- | --- | --- | --- |
| **Pagi Golden (Hook)** | Matahari rendah hangat (`#FFCA88`) + bayangan biru panjang dramatis (`#3C507E`) | Kabut hangat jauh, debu halus di sinar, rumput ilalang goyang | Opening aerial, konflik jalanan, klimaks |
| **Siang Cerah Realistis** | Cahaya siang bersih (`#FFF4DE`) + langit biru gradien awan lembut + bounce tanah hangat | Awan bergerak pelan, jemuran berkibar, burung/lalat jauh | Pembuktian, dialog luar, backyard toren |
| **Kantin / Indoor Hangat** | Lampu plafon hangat lembut + cahaya siang sejuk masuk lewat kaca jendela besar | Pantulan kaca, uap makanan, kipas angin plafon berputar | Arisan kantor, warung kopi, rapat |
| **Malam Biru Dramatis** | Moonlight biru jenuh (`#6EA4F0`, **bukan hitam abu**) + praktikal lampu jalan/warung oranye (`#FFB35C`) | Halo lampu hangat, bayangan kontras, jendela menyala | Plot twist, pengakuan, sidak malam |

**Aturan Wajib Kedalaman:**
- **Haze/fog jarak jauh** selalu senada warna horizon.
- **Depth of Field (DOF)** lembut pada dialog & close-up agar latar tampak seperti lukisan kamera asli.
- **Face Glow halus (`screen 0.4`, `gblur sigma=20`)** agar wajah karakter 2D tetap hidup & menyatu rapi dengan suasana 3D tanpa tampak seperti tempelan kasar.

---

## 5. Aturan Kunci 1:1 Storyboard → Video (Zero Drift)

Storyboard **BUKAN sketsa kasar** — storyboard adalah **kontrak teknis 1:1** yang wajib diikuti persis di video Three.js final (`STORYBOARD_CAMERA_LOCK.json`):
- **Kamera identik:** `posStart`, `posEnd`, `lookStart`, `lookEnd`, `fov`, `rollDeg`, `dofAperture`, dan jenis transisi (`fast_pull_back`, `orbit_right`, `push_in_tight_cu`, `topdown_macro_tilt`, `whip_pan_to_drift`, `pull_back_wide_spectacle`) wajib dibaca langsung dari JSON storyboard.
- **Blocking & ekspresi identik:** posisi XZ tiap aktor, arah pandang, pose tangan, ekspresi wajah, dan pakaian profesi tidak boleh melenceng dari panel storyboard.
- **Props, FX 3D, caption, & SFX identik:** semua benda di meja, efek 3D (keringat, debu, uap), posisi subtitle (`yPct: 74%`), serta waktu SFX wajib mengikuti timecode `t0..t1` storyboard secara presisi.
- **Gerbang wajib:** tidak boleh lanjut render video sebelum **Cast Sheet (`karakter_2d_berisi_sheet.png`) + Storyboard (`storyboard_10s.png`) + `STORYBOARD_CAMERA_LOCK.json`** disetujui Dev.
