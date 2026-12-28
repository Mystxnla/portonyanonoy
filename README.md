# Noya · Creative Portfolio

Portofolio interaktif Noya Dzakwan Rahman. Vite membangun halaman statis dengan GSAP, Lenis, dan Three.js.

## Menjalankan proyek

Gunakan Node.js 22.12+ dan npm. Dari direktori proyek, jalankan `npm ci` lalu `npm run dev`. Buka alamat yang dicetak Vite.

- `index.html` memuat konten dan urutan bagian.
- `studio/gallery.js` menyimpan data proyek. Simpan tangkapan layar di `beach/work/` dengan nama yang sama dengan ID proyek.
- `iris/` berisi animasi, navigasi, gaya, dan tiga ukuran ilustrasi hero.
- `public/` memuat aset dengan URL tetap. Saat menambah aset, periksa aturan pengecualian di `.gitignore`.

## Pemeriksaan

Jalankan `npm test` dengan Google Chrome terpasang. Playwright membangun situs, membuka preview lokal di port 4289, lalu memeriksa navigasi keyboard, akses proyek, dialog, dan mode gerak terbatas. Pemeriksaan axe mencakup bagian STEMY. GitHub Actions menggunakan Chromium.

Uji manual dengan Tab dan Enter dari logo ke Work, lalu buka album dan tutup preview dengan Escape. Coba juga tautan langsung `/#stemy` dan aktifkan pengurangan gerakan di sistem. Periksa animasi pada perangkat fisik sebelum rilis.

## Build dan deploy

Jalankan `npm run build` lalu `npm run preview` untuk memeriksa hasil di `dist/`. Untuk Vercel, impor repositori dengan preset Vite, direktori akar proyek, perintah build `npm run build`, dan direktori keluaran `dist`. Gunakan preview branch untuk meninjau perubahan sebelum menggabungkannya ke main.

Vite menyalin isi `public/` ke hasil build. Untuk rilis gunakan checkout bersih agar eksperimen lokal yang diabaikan Git tidak ikut terbit.

## Ilustrasi

Evelyn dan Astra Yao berasal dari Zenless Zone Zero milik HoYoverse. Ilustrasi di portofolio ini merupakan interpretasi karakter untuk bagian After Hours dan Contact.

## Aset Journey

Pohon sakura menggunakan [Cherry Blossom Tree v1, LOD1 dari tevy](https://tevy.dev/models/cherry-blossom-tree) dengan lisensi [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Versi lokal di `iris/cherry.glb` memakai tekstur WebP dan mesh yang sudah didekode agar browser tidak perlu memuat transcoder. Ketiga belas pohon berbagi geometri dan tekstur. Empat tekstur `brass-*.webp` menyimpan pantulan studio untuk piala dan ornamen observatorium.
