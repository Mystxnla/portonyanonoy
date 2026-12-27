# Porto Folio — Urban Pop Studio

Jalankan `npm run dev` dari folder utama. Untuk menguji versi produksi, jalankan `npm run build` lalu `npm run preview`.

[Poster](../public/porto-folio.jpg) · [Desktop](./urban-studio-desktop.jpg) · [HP](./urban-studio-mobile.jpg) · [Galeri](./urban-studio-gallery.jpg) · [Piringan](./urban-studio-vinyl.jpg)

## Interaksi

- Seret kartu Remielle atau ketuk untuk melihat wallpaper. Ketuk nama Noya untuk membuka profil dan CV.
- Gulir atau geser mendatar untuk menelusuri lima karya. Saat fokus ada di galeri, gunakan tombol panah kiri dan kanan. Tekan Enter untuk membuka proyek pilihan.
- Simpan proyek favorit di browser, lalu sertakan judulnya dalam draf email melalui amplop di Kontak. Pengunjung mengirim sendiri dari aplikasi email.
- Putar piringan untuk memilih bab cerita. Bab STEMY memuat tautan ke sertifikat.
- Kumpulkan tiga stiker senyum dalam satu kunjungan untuk mengunduh poster. Mode minim gerakan mengikuti pengaturan perangkat dan menampilkan karya dalam kisi.

## Aset dan kode

Halaman utama ada di `index.html`. Gaya dan tata letak ada di `studio/styles.css`. Ubah urutan cerita di `studio/main.js` dan data proyek di `studio/gallery.js`. Foto Noya dan tangkapan layar proyek di `beach/work/` berasal dari portofolio sebelumnya.

Kartu Remielle memakai [wallpaper resmi HoYoverse](https://zenless.hoyoverse.com/en-us/news/165585) dalam ukuran [3840 × 2160](https://fastcdn.hoyoverse.com/content-v2/nap/165585/1a6678ee8180549baa2eb76cb46db453_5332433830865279188.jpg). Ilustrasi tetap statis. Gerakan diterapkan pada kartu dan tali.

Sampul berbagi di `public/porto-folio.jpg` berukuran 1200 × 630. Saat domain publik tersedia, gunakan URL lengkap untuk `og:image` di `index.html`.

## Arsip konsep

[Summer Splash](../beach.html) dapat dibuka melalui `/beach.html` saat server dev berjalan. Build utama hanya memakai halaman studio.

Referensi yang menyertai v04 hanya untuk gaya ilustrasi. Buat komposisi, sudut kamera, pose, properti, serta adegan sendiri sesuai kebutuhan portofolio.

[Midnight Festival](../festival/index.html) dan konsep kamar v01–v03 diarsipkan.

[Noya's Sketchbook v04](./noyas-sketchbook-v04.png) disimpan sebagai alternatif saja. Pose tokoh besar dan dunia mini di atas buku tidak menjadi arahan untuk desain berikutnya.

