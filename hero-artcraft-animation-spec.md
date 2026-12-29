# Hero ArtCraft Animation Spec

Status: Draft spesifikasi, belum implementasi.  
Tanggal: 2026-12-28  
Proyek: Portfolio Achmad Ichzan  
Referensi: https://getartcraft.com

## 1. Ringkasan

Ganti animasi dan susunan Hero portfolio dengan animasi Hero ArtCraft:
intro wordmark yang membentuk nama, galaxy kartu logo tech stack yang berputar mengelilingi wordmark, efek pointer, efek klik, dan gerakan yang terhubung scroll. Konten tetap milik Achmad Ichzan, sedangkan tema matrix dan Windows 95 dihapus total.

"Persis" berarti mengikuti koreografi, easing, timing, layer, dan perilaku interaksi ArtCraft sedekat mungkin, tetapi konten, logo, dan glyph A disesuaikan untuk portfolio. Tidak ada penyalinan aset atau logo ArtCraft.

## 2. Keputusan Pengguna

| Topik | Keputusan |
|---|---|
| Scope animasi | Semua bagian: intro wordmark, galaxy cards, pointer/click, dan scroll-linked motion. |
| Tingkat kemiripan | Persis sesuai referensi, dengan konten portfolio. |
| Layout hero | Seperti ArtCraft: satu kolom di tengah. |
| Isi kartu | Logo programming language, framework, dan tools. |
| Library | Boleh menambah library sekecil mungkin. |
| Copy hero | Teks sekarang: headline, lead, Email me, WhatsApp, GitHub, LinkedIn. |
| Sumber logo | Stack section, hanya item yang punya logo resmi. |
| Jumlah kartu | Sepadan ArtCraft: sampai 64 desktop, 14 mobile, logo berulang. |
| Intro berulang | Seperti ArtCraft: penuh pada kunjungan pertama, lebih singkat pada kunjungan berikutnya, fast-forward saat interaksi. |
| Repeat speed | 2x lebih cepat. |
| Tema | Hanya light dan dark. Matrix dan Windows 95 dihapus total. |
| Mobile / reduced motion | Mobile memakai profil ArtCraft (3 arms, 14 cards). Reduced-motion mendapat hero statis tanpa kartu. |
| Fakta hero | Status, Stack, Base tetap ada sebagai proof row. |
| Gaya kartu | Tile logo monokrom, rounded, hairline frame, warna ink tema. |
| Pointer / click | Ikuti semua fisika ArtCraft. |
| Rendering | Custom WebGL tanpa library besar; fallback ke hero statis tanpa kartu. |
| Performance | Aktifkan adaptive performance governor. |
| Bentuk proof row | Tiga item centered dengan label di atas nilai. |
| Gaya tombol | ArtCraft: sudut siku, uppercase monospace, tracking lebar, pasangan solid + outline. |
| Aksi | Dua tombol utama (Email me solid, WhatsApp outline), lalu icon button GitHub dan LinkedIn. |
| Glyph A | Buat glyph A monogram SVG khusus bergaya ArtCraft, bukan salinan logo ArtCraft. |
| Glyph A di navbar | Ganti logo teks "AI" di navbar dengan glyph A baru. |
| Lebar konten | Maks 896px. Wordmark satu baris. |
| Logo source | Simple Icons inline SVG, self-hosted. |
| CLI theme | Hapus semua command dan alias theme dari CLI. |
| Ruler | Sesuaikan tick cascade dan section label dengan intro baru. |
| Tilt | Miring ringan 8° untuk kartu di dekat pointer. |
| Underlay galaxy | Ikuti ArtCraft: guide lines, construction circle, ticks, dan pulses tetap ada. |

## 3. Hasil Riset Referensi ArtCraft

Hero ArtCraft terdiri dari dua sistem utama:

1. **Wordmark intro**: logo A memimpin, huruf lain keluar dari belakang logo dengan clip, lalu semua huruf duduk di posisi akhir.
2. **Galaxy field**: kartu-kartu tersebar di spiral arms, muncul lewat gelombang dari tengah, bergerak terus seperti conveyor, bereaksi ke pointer, dan bereaksi ke klik.

### 3.1 Layout referensi

- Hero setinggi `calc(100svh - tinggi navbar)`.
- Konten utama berada di tengah: wordmark, headline, subline, CTA, social buttons, proof row.
- Layer visual memakai `pointer-events: none`; konten dan tombol tetap bisa diklik.
- Ada scrim radial di belakang wordmark.
- Ada backdrop blur di area wordmark dengan mask radial.
- Kartu dan garis galaxy berada di belakang konten.
- Container teks referensi memakai lebar sekitar 672px; untuk portfolio dilebarkan menjadi maks 896px agar "ACHMAD ICHZAN" muat satu baris.

### 3.2 Timeline intro referensi

Nilai default ArtCraft yang dipakai:

| Fase | Waktu | Durasi / detail |
|---|---:|---|
| Logo A fade in | 0.0s | Fade selesai sekitar 0.3s. |
| Wordmark formation mulai | 0.35s | `wordAt = 0.35`. |
| Wordmark formation | 0.35s–1.20s | `wordDur = 0.85`. |
| Instrument / ruler ticks | 0.70s | Tick cascade mulai; durasi 1s, stagger 0.01s. |
| Navbar stagger | 0.70s | Durasi 0.5s, stagger 0.08s. |
| Cards reveal | 1.00s | `cardsAt = 1.0`; gelombang reveal berjalan 4s. |
| Copy reveal | 1.05s | `copyAt = 1.05`; headline, lead, CTA, proof row. |
| Intro selesai | 4.00s | Ditandai selesai setelah `cardsAt + 3s`. |
| Fast-forward | saat interaksi | `ffScale = 4`; timeline dipercepat, bukan lompat instan. |
| Repeat visit | kunjungan berikutnya | Timeline 2x lebih cepat. |

Fast-forward dipicu oleh `wheel`, `pointerdown`, `keydown`, dan `touchstart` selama intro masih berjalan. Setelah intro selesai, listener dilepas.

### 3.3 Mekanika wordmark formation

- Ukuran font dihitung dari lebar container, memakai Archivo dengan weight 750, stretch 125%, line-height 1, uppercase.
- Setiap huruf diukur lebarnya setelah font siap, lalu disimpan sebagai advance per huruf.
- Glyph A adalah elemen SVG tersendiri; huruf setelahnya adalah huruf teks biasa.
- Glyph A muncul di tengah, lalu meluncur ke slot kiri saat huruf lain keluar dari belakang sisi kanan glyph A.
- Huruf yang keluar dari belakang A dipotong dengan `clip-path` sampai melewati tepi kanan A, lalu bergerak ke posisi akhir.
- Easing glyph A memakai ease-in-out cubic; easing huruf memakai cubic ease-out.
- Setelah formation selesai, semua inline transform, opacity, dan clip-path dibersihkan.
- Pada layar referensi, efek ini memakai `translate3d`, `opacity`, dan `clipPath` per huruf.

### 3.4 Galaxy field referensi

Nilai default ArtCraft yang menjadi acuan:

| Grup | Parameter | Nilai |
|---|---|---:|
| Layout desktop | Arms | 6 |
| Layout desktop | Turns per arm | 1.05 |
| Layout desktop | Track pitch (`rMaxFrac`) | 0.70 |
| Layout desktop | Birth radius | 0.08 |
| Layout desktop | Card count maksimum | 64 |
| Layout desktop | Tuned viewport area | 1.65 Mpx |
| Layout desktop | Card height cap | 0.25 viewport height |
| Layout desktop | Arm jitter | 0.76 |
| Layout desktop | Ticks per arm | 16 |
| Layout desktop | Construction circle | 0.56 radius |
| Layout desktop | Guide lines | 1x per arm |
| Layout mobile | Mobile profile threshold | < 0.6 Mpx |
| Layout mobile | Arms | 3 |
| Layout mobile | Turns | 0.70 |
| Layout mobile | Card count | 14 |
| Layout mobile | Outer radius | 0.80 half-diagonal |
| Layout mobile | Card height cap | 0.30 viewport height |
| Layout mobile | Birth radius | 0.08 |
| Layout mobile | Density multiplier | 1.15 |
| Motion | Idle conveyor | 0.57 cycles/min |
| Motion | Scroll scrub | 0.20 journey per 1000px |
| Motion | Spin | -50°/min |
| Motion | Wobble | 6px pada 0.25 Hz |
| Motion | Intro wave duration | 4s |
| Motion | Roll chunk | 0.12 journey |
| Motion | Burst multiplier | 3x |
| Motion | Burst ease duration | 2.5s |
| Motion | Wave band | 220px |
| Motion | Wave flare | 0.20 |
| Motion | Wave lag | 0.40s |
| Motion | FPS floor | 30 |
| Look | Density | 0.82 |
| Look | Corner radius | 10px |
| Look | Inner cap | 0.45 |
| Look | Square-until | 0.30 journey |
| Look | Blur max | 0.12 card UV |
| Look | Blur end | 0.18 journey |
| Look | Birth fade band | 0.15 journey |
| Look | Chromatic aberration | 0.019 |
| Look | Curve warp | 32px |
| Look | Frame alpha | 0.22 |
| Look | Guide line alpha | 0.15 |
| Look | Tick alpha | 0.30 |
| Look | Line width | 2px |
| Look | Pulse alpha | 0.72 |
| Look | Pulse speed | 0.19 |
| Look | Pulse width | 0.05 |
| Look | Pulse thickness | 3.5px |
| Look | Pulses per arm | 3 |
| Look | Light-theme pulse gray | 0.62 |
| Look | Dark-theme pulse hue spread | 0.40 |

Catatan:
- Kartu lahir di dekat tengah, mulai sebagai kotak rounded, lalu bermorfosis ke aspect 16:9.
- Kartu tidak fade out saat keluar layar; kartu mati setelah sepenuhnya di luar layar.
- Kartu tetap tegak; hanya sistem spiral yang berputar.
- Arah gerak dan scroll scrub reversible.
- Underlay menampilkan spiral guide lines, construction circle, tick marks, dan pulses.
- Light theme: pulses abu-abu tanpa warna. Dark theme: pulses memakai accent dengan variasi hue.

### 3.5 Pointer dan click physics referensi

| Parameter | Nilai |
|---|---:|
| Field radius | 320px |
| Tilt | 8° untuk portfolio; default ArtCraft 0° |
| Tug | 8px |
| Mouse warp | 200px |
| Flare add | 0.032 |
| Flare decay | 3/s |
| Hold tau | 0.15s |
| Rest tau | 1s |
| Hold wobble multiplier | 1.2 |
| Target tau | 0.25s |
| Ripple speed | 900px/s |
| Ripple width | 140px |
| Ripple amplitude | 0.016 |
| Ripple warp | 22px |
| Ripple life | 1.8s |
| Click punch amplitude | 20px |
| Click punch duration | 0.75s |
| Click punch width | 0.14 |
| Click boost scale | 3x |
| Click boost tau | 0.18s |

Perilaku:
- Kartu yang sedang ditunjuk pointer berhenti dari conveyor (hold), lalu kartu lain ikut melambat dengan tau lebih lambat sehingga efeknya menyebar dari kartu target.
- Kartu di sekitar pointer menarik ke arah pointer (tug), miring sampai 8°, melengkung ke kamera, dan mendapat chromatic flare.
- Klik kartu yang sedang di-hold membesar ke 3x dengan easing cepat. Klik berikutnya membutuhkan hold baru.
- Klik mengirim ripple chromatic melintasi galaxy; ripple bisa menumpuk.
- Klik juga memberi punch lokal pada kartu yang diklik.
- Saat pointer pergi, kartu kembali normal.
- Efek hover hanya aktif pada pointer halus. Touch tidak memakai hover hold.
- Klik pada tombol atau link hero tidak boleh terblokir; canvas tetap `pointer-events: none`.

## 4. Layout Hero Baru

Urutan konten dari atas ke bawah, semuanya centered:

1. Wordmark `ACHMAD ICHZAN` satu baris.
2. Headline `Full-stack developer`.
3. Lead `I build web and Android apps, from database to interface.`
4. Action row:
   - Tombol solid `Email me`.
   - Tombol outline `WhatsApp`.
   - Dua icon button kotak: GitHub dan LinkedIn.
5. Proof row tiga item:
   - `Status` / `Open to work and freelance`.
   - `Stack` / `Laravel, Kotlin, FastAPI`.
   - `Base` / `Makassar, Indonesia`.

Aturan layout:
- Container teks utama maksimal 896px.
- Wordmark satu baris; ukuran font responsif berbasis container (`cqw`) agar tidak overflow.
- Gaya tombol mengikuti ArtCraft:
  - Sudut siku.
  - Font Geist Mono, bold, uppercase, letter-spacing sekitar 0.12em.
  - Tinggi tombol utama 48px, padding horizontal 24px.
  - Tombol solid memakai warna invert tema; tombol outline memakai border kuat dan background paper.
  - Icon button 48px, border hairline, ikon 16px.
  - Hover memakai opacity atau invert, durasi 150ms.
- Mobile kecil: tombol utama bisa full-width dan ditumpuk vertikal seperti ArtCraft.
- Proof row: label kecil muted uppercase, nilai lebih besar sedikit; di mobile ditumpuk atau wrap rapi.
- Copy tetap memakai i18n EN/ID. Tambahkan key i18n untuk label tombol dan aria-label icon button jika belum ada.
- Hero memakai scrim radial dan backdrop blur di belakang wordmark seperti referensi.

### 4.1 Glyph A dan navbar

- Buat glyph A SVG geometris khusus untuk Achmad Ichzan.
- Bentuk harus terasa satu keluarga dengan wordmark Archivo berat, tetapi bukan jiplakan logo A ArtCraft.
- Glyph dipakai sebagai huruf pertama di wordmark hero.
- Glyph yang sama menggantikan teks "AI" di `.nav-logo`.
- `.nav-logo` tetap punya `aria-label="Achmad Ichzan"` dan perilaku klik scroll ke atas.
- Ukuran glyph di navbar sekitar 24–28px dan mengikuti `currentColor`.

## 5. Kartu Logo Tech Stack

Gunakan 17 logo dari Stack section; WSL2 dikecualikan karena tidak punya logo resmi yang bersih.

| Kategori | Logo |
|---|---|
| Core | PHP, Kotlin, Python, Node.js, Bun, Rust |
| Frameworks | Laravel, Vue, Svelte, Tailwind CSS, FastAPI |
| Database | MySQL, PostgreSQL, SQLite |
| Tools | Docker, VS Code, Android Studio |

Aturan:
- Sumber path: Simple Icons, disimpan inline atau sebagai aset lokal. Tidak ada request ke CDN saat runtime.
- Semua logo monokrom dengan `currentColor`; tidak memakai warna brand.
- Kartu berbentuk tile rounded 10px dengan hairline frame, background surface tema.
- Logo berada di tengah kartu. Ukuran logo dibatasi agar tetap punya ruang napas, sekitar 36–44% lebar kartu.
- Card count tetap 64 desktop / 14 mobile; 17 logo diulang secara seimbang.
- Hindari dua kartu bersebelahan dengan logo sama bila memungkinkan.
- Kartu dekoratif dan tidak bisa difokus atau diklik sebagai link. Semua interaksi kartu lewat canvas.
- Simpan atribusi/license Simple Icons di README atau file catatan aset.

## 6. Perubahan Tema

Hapus matrix dan Windows 95 secara total:

- `tokens.css`: hapus blok `:root.theme-matrix` dan `:root.theme-win95`.
- `style.css`: hapus semua selector matrix dan win95, termasuk matrix canvas, cursor matrix, dan ikon FAB win95.
- `theme.js`: `VALID_THEMES = ['light', 'dark']`; hapus matrix rain dan state terkait.
- `index.html`: hapus `<canvas id="heroMatrixCanvas">` dan ikon FAB win95.
- `theme-init.js`: hanya terima `light` dan `dark`; saved theme `matrix`/`win95` dimigrasi ke `dark`.
- `404.html`: tetap memakai theme-init yang sudah dibersihkan.
- `assets/`: hapus tiga file `cursor-matrix-*.svg`; hapus referensinya di `sw.js`.
- `src/modules/cli.js`: hapus command `theme`, `win95`, `matrix`, dan `dark`; hapus autocomplete dan bantuan terkait. Tema hanya diubah lewat FAB.
- `src/modules/i18n.js` dan teks CLI: hapus pesan/label matrix dan win95.
- `README.md`: perbarui daftar tema menjadi light dan dark; hapus dokumentasi CLI theme.
- `manifest.webmanifest` dan meta theme-color: hanya light/dark.
- `localStorage` key lama tetap `portfolio_theme`; nilai lama yang tidak valid dibaca sebagai `dark`.

Default tetap:
- Kunjungan pertama: dark.
- Preferensi tersimpan: menang.
- FAB tetap toggle light/dark dengan crossfade yang sudah ada.

## 7. Integrasi Ruler dan Motion

- Ruler ArtCraft-style tetap dipertahankan.
- Buat satu clock intro bersama untuk hero dan ruler, sehingga:
  - Tick cascade mulai 0.7s, durasi 1s, stagger 0.01s.
  - Section label siap setelah font dan layout wordmark selesai diukur.
  - Fast-forward dari scroll, klik, atau keyboard selama intro juga mempercepat tick cascade ruler.
  - Repeat visit 2x juga berlaku ke intro ruler atau minimal tick cascade selesai lebih cepat.
- Section label hero tetap `Achmad Ichzan`, dibaca dari `.hero-wordmark`.
- Posisi `heroWordmarkBottom` diukur ulang saat resize, font ready, dan setelah wordmark formation selesai.
- Ruler tetap desktop-only, tetap bisa drag/click/keyboard, dan tetap static untuk reduced motion.
- Section reveal di luar hero tetap memakai sistem GSAP/ScrollTrigger yang ada.
- Hero copy reveal dijalankan oleh timeline intro baru pada 1.05s, bukan oleh `initScrollReveals()` lama, agar tidak dobel animasi.

## 8. Arsitektur yang Diusulkan

File baru:
- `src/modules/hero-intro.js` — shared intro clock, timeline wordmark, fast-forward, localStorage repeat flag, integrasi dengan ruler.
- `src/modules/hero-galaxy.js` — custom WebGL renderer, spiral layout, cards, underlay, pointer/click physics, performance governor.
- `src/modules/hero-logos.js` — daftar 17 logo dan path SVG Simple Icons.

File yang diubah:
- `index.html` — struktur hero baru, hapus matrix canvas dan ikon win95, logo navbar glyph A.
- `style.css` — layout hero centered, tombol ArtCraft, proof row, wordmark, scrim, hapus CSS matrix/win95, aturan canvas galaxy.
- `tokens.css` — hapus token matrix/win95; tambah token motion hero bila perlu.
- `src/main.js` — init hero intro dan galaxy; hapus pemanggilan matrix rain.
- `src/modules/theme.js` — hanya light/dark.
- `src/modules/ruler.js` — pakai shared intro clock dan fast-forward.
- `src/modules/motion.js` — keluarkan hero dari reveal generik; biarkan section lain.
- `src/modules/cli.js` — hapus command theme.
- `src/modules/i18n.js` — update label dan hapus label matrix/win95.
- `src/modules/ui.js` — cek apakah ada handler tema yang perlu dibersihkan.
- `theme-init.js`, `404.html`, `sw.js`, `README.md`, `manifest.webmanifest`.
- `assets/` — hapus cursor matrix; tambah aset logo/atribusi jika perlu.

Catatan build:
- Custom WebGL tidak menambah dependency besar. Jangan tambah Three.js.
- Semua modul harus lolos bundling esbuild yang ada.
- Update cache service worker setelah daftar aset final ditetapkan.

## 9. WebGL, Performance, dan Fallback

- Gunakan custom WebGL; utamakan WebGL2, fallback ke WebGL1 bila perlu.
- Jika WebGL tidak tersedia atau context gagal dibuat:
  - Tetap tampilkan hero statis: wordmark, headline, lead, tombol, proof row.
  - Jangan tampilkan kartu galaxy.
  - Intro wordmark DOM tetap boleh berjalan bila motion diizinkan.
- Batasi device pixel ratio (disarankan maks 2) agar tidak membebani layar high-DPI.
- Pause render saat tab tersembunyi, saat hero keluar viewport, dan saat reduced motion.
- Performance governor:
  - Ukur FPS berkelanjutan.
  - Di bawah 30 FPS, kurangi kartu/dekoder secara bertahap.
  - Setelah stabil, tambahkan kembali perlahan.
- Preload dan cache tekstur logo sekali; jangan decode ulang tiap frame.
- Tidak ada request jaringan runtime untuk logo atau library.
- Jaga agar Lenis/GSAP tetap berjalan normal; galaxy membaca `window.scrollY` dan event pointer sendiri.

## 10. Aksesibilitas dan Reduced Motion

- Wordmark: `role="img"` dan `aria-label="Achmad Ichzan"`; huruf individual `aria-hidden="true"`.
- Canvas galaxy: `aria-hidden="true"`, `pointer-events: none`.
- Tombol dan link tetap elemen semantik; icon button wajib punya `aria-label` dan `title`.
- Focus-visible ring tetap terlihat.
- Urutan tab masuk akal: skip link, navbar, tombol hero, link sosial.
- `prefers-reduced-motion: reduce`:
  - Tidak ada intro.
  - Tidak ada galaxy cards.
  - Hero langsung pada state statis: wordmark, copy, tombol, proof row.
  - Ruler tetap static tanpa tick cascade.
- Jangan mengandalkan warna saja untuk status atau fokus.
- Jangan memakai `#fff` atau `#000` murni di token; ikuti aturan palet proyek.

## 11. Responsif

- Desktop >= 64rem: ruler aktif; galaxy desktop profile; container maks 896px.
- Mobile dan layar sentuh: galaxy mobile profile (3 arms, 0.7 turns, 14 cards, density 1.15); tanpa hover hold; tap ripple boleh berjalan bila bukan reduced motion.
- Threshold profil mobile mengikuti referensi: area viewport < 0.6 Mpx.
- Tablet 768px: pastikan tidak overflow, kartu dan teks tetap terbaca.
- Wordmark harus tetap satu baris di semua ukuran; hitung ukuran berbasis container dan uji pada 320px, 390px, 768px, 1440px.
- Tombol utama di layar sempit ditumpuk penuh; icon button tetap satu baris.

## 12. Acceptance Criteria

1. Intro pertama kali mengikuti urutan dan timing referensi: A fade pada 0.3s, formation mulai 0.35s, ruler 0.7s, cards 1.0s, copy 1.05s, selesai sekitar 4s.
2. Huruf lain keluar dari belakang glyph A dengan clip, lalu duduk di posisi akhir tanpa sisa transform.
3. Kunjungan berikutnya menjalankan intro 2x lebih cepat; status repeat disimpan di localStorage.
4. Scroll, klik, sentuhan, atau tombol selama intro mempercepat timeline 4x, termasuk tick ruler, tanpa lompatan instan.
5. Galaxy desktop menampilkan sampai 64 kartu pada 6 arms; mobile menampilkan 14 kartu pada 3 arms.
6. Semua kartu memakai 17 logo Stack yang disetujui; WSL2 tidak muncul.
7. Semua logo monokrom, berada di tile rounded dengan hairline frame, dan tidak ada request eksternal.
8. Underlay spiral, circle, ticks, dan pulses terlihat sesuai tema.
9. Pointer hold, tug, tilt 8°, warp, flare, click ripple, click punch, dan click boost bekerja; tombol hero tetap bisa diklik.
10. Teks hero, tombol, dan proof row centered dengan lebar maks 896px; wordmark satu baris.
11. Navbar memakai glyph A baru dan tetap scroll ke atas.
12. Tema matrix dan Windows 95 hilang dari UI, CLI, CSS, JS, aset, service worker, dan README.
13. Saved theme `matrix` atau `win95` dimigrasi menjadi dark.
14. Light dan dark sama-sama benar; transisi tema tetap halus.
15. Ruler sinkron dengan intro dan tetap berfungsi untuk drag, klik, dan keyboard.
16. Reduced motion menampilkan hero statis tanpa kartu dan tanpa intro.
17. Tanpa WebGL, hero tetap tampil statis tanpa error konsol.
18. Mobile 390px dan tablet 768px tidak overflow horizontal; tidak ada error konsol.
19. `npm run build` lulus.
20. Sloplint tetap baseline `0 FAIL, 1 WARN, 2 NOTE` dengan `--render --kept`.
21. Service worker cache dinaikkan dan tidak mereferensikan aset matrix/win95 yang sudah dihapus.
22. `prefers-reduced-motion`, keyboard, dan screen reader tetap mendapat konten lengkap.

## 13. Di Luar Scope

- Tidak menyalin logo, gambar, atau aset ArtCraft.
- Tidak menambah theme baru.
- Tidak mengubah konten proyek, pengalaman, atau bagian lain di luar dampak penghapusan tema dan sinkronisasi ruler/hero.
- Tidak mengubah backend, CI/CD, atau hosting.
- Tidak membuat panel tuner internal seperti ArtCraft.
