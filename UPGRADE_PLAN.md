# Upgrade Midnight Iris

## Audit

- Entry point `index.html` dengan Vite dan JavaScript. Tidak ada konfigurasi TypeScript. Font halaman adalah Space Grotesk dan serif sistem. Build proyek memakai `npm run build`.
- `iris/motion.js` menghubungkan Lenis dengan GSAP ScrollTrigger. `iris/temple.js` menjalankan satu konteks WebGL pada intro, sedangkan `iris/salon.js` memakai Canvas 2D. Kamera dan pencahayaan intro sudah mengikuti scroll. Bola belum merespons kursor.
- Proyek ditampilkan oleh `iris/main.js`. Ilustrasi aktif di `public/character-art/` berupa WebP 1672 × 941 dengan latar Art Nouveau berwarna teal gelap. Astra di GoldTech dan Evelyn di TemanKampus menggabungkan warna kulit hangat, bayangan lembut, dan aksen emas. Empat ilustrasi lain tersebar di STEMY, Lumina, Atur.in, dan Contact. Salon memakai aset terpisah di `public/salon/`.
- `iris/layers.js` menumpuk ilustrasi, objek depan, dan dekorasi latar. Bingkai iris memakai SVG yang diperbesar saat transisi. Beberapa adegan bergerak sekaligus di bagian proyek, sehingga bagian informasi perlu ritme yang lebih tenang.

## Implementasi

1. Pertahankan palet krem, ungu, dan emas pada pembuka serta teal gelap untuk bagian proyek. Tambah Fresnel dan distorsi lembut pada bola di `iris/temple.js`, dengan input posisi dan kecepatan kursor yang meluruh. Batasi DPR di layar kecil. Shader air tetap bekerja pada bidang datar.
2. Gunakan palet krem–emas pada pembuka dan ungu gelap di galeri. Filter di browser menggeser nuansa teal pada ilustrasi ke ungu. Fallback 2D dan preferensi gerak terbatas menjaga akses ke konten.
3. Gambar ulang portal di Canvas 2D lewat `createGate` di `iris/gate.js`. Metode `draw(progress)` menerima progres transisi dari GSAP. `createTemple` menerima `seek(progress)` dan `dispose()` sebagai antarmuka jika intro beralih ke render Blender.
4. Tampilkan Evelyn di TemanKampus dan Astra di penutup “Let's create together”. Pada STEMY, Lumina, Atur.in, dan GoldTech, tampilkan tangkapan layar proyek yang bisa dibuka untuk diperbesar.
5. Verifikasi dengan build Vite, tangkapan desktop di beberapa titik scroll, viewport 390 × 844, reduced motion, serta klik dan keyboard pada preview proyek. Catat hasil di `specs/qa_report.json`.
