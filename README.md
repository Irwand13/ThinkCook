# ThinkCook

ThinkCook adalah aplikasi resep masakan untuk HP (Android/iOS) dan web, dibangun dengan Expo dan React Native. Pengguna bisa menjelajahi resep dari TheMealDB, menyimpan favorit, membagikan resep sendiri ke pengguna lain, menyusun rencana masak hemat ala anak kos, dan menerima pengingat masak harian. Akun dan resep berbagi disimpan di Supabase.

## Fitur

Aplikasi punya lima tab utama, ditambah halaman detail resep, detail resep berbagi, kamera, dan halaman masuk/daftar.

### Beranda

- Resep pilihan dan kategori masakan dari TheMealDB.
- Goyangkan HP (shake) untuk mengacak resep unggulan.
- Cache offline: resep yang sudah dimuat tetap bisa dibuka saat tidak ada internet, dengan banner penanda offline dan refresh otomatis saat aplikasi kembali ke depan.

### Cari

- Pencarian resep dengan kata kunci Bahasa Indonesia (nama bahan diterjemahkan otomatis, misalnya "ayam" menjadi "chicken").
- Riwayat pencarian tersimpan di perangkat.
- Hasil pencarian membuka detail resep yang sama seperti dari Beranda.

### Koleksi

Tab Koleksi punya dua segmen:

- **Favorit** — resep TheMealDB yang disimpan pengguna, tersimpan lokal di perangkat. Menyimpan favorit memicu notifikasi lokal "Resep disimpan" bila izin notifikasi sudah diberikan.
- **Berbagi** — resep buatan pengguna yang diterbitkan ke Supabase dan bisa dibaca semua pengguna yang sudah masuk. Pengguna bisa menambah resep (judul, kategori, bahan, langkah, foto), membuka detailnya, serta mengedit dan menghapus resep miliknya sendiri. Resep bisa dibagikan lewat menu Share bawaan HP.

### Anak Kos

- Atur budget belanja mingguan.
- Cari resep dari bahan yang ada di kos (nama bahan Bahasa Indonesia diterjemahkan otomatis).
- Susun rencana menu dan gabungkan daftar belanjanya. Rencana dan budget tersimpan lokal di perangkat.

### Profil

- Lihat dan ubah nama serta bio akun (tersimpan di metadata pengguna Supabase).
- Pasang foto profil dari galeri (tersimpan lokal di perangkat).
- Nyalakan/matikan pengingat masak harian pukul 05.00 (notifikasi lokal, hanya di aplikasi HP).
- Keluar dari akun.

### Detail resep

- Bahan dan langkah memasak lengkap dengan checklist yang bisa dicentang.
- Mode masak untuk mengikuti langkah satu per satu.
- Simpan ke favorit, potret hasil masakan dengan kamera atau pilih dari galeri, dan kirim resep lewat SMS.

### Akun

- Daftar dan masuk dengan email + kata sandi lewat Supabase Auth. Pesan error ditampilkan spesifik per kasus (email/kata sandi salah, email belum diverifikasi, tidak ada koneksi, dan sebagainya).
- Sesi tersimpan aman: SecureStore di Android/iOS, penyimpanan lokal browser di web. Halaman aplikasi hanya bisa dibuka setelah masuk.

## Teknologi

- **Expo SDK 58** + **React Native 0.88** + **React 19**, routing file-based dengan **Expo Router**.
- **TypeScript** untuk seluruh kode aplikasi.
- **Supabase** (`@supabase/supabase-js`) untuk autentikasi dan tabel resep berbagi, dengan Row Level Security.
- **TheMealDB** sebagai sumber data resep publik.
- **AsyncStorage** untuk data lokal (favorit, rencana anak kos, cache resep, riwayat pencarian), **SecureStore** untuk sesi di HP.
- Modul perangkat Expo: kamera, galeri foto, notifikasi lokal, sensor gerak (shake), SMS, NetInfo (deteksi offline), dan lokasi (lihat catatan keterbatasan).
- Font Fraunces dan Plus Jakarta Sans.
- Build APK/AAB dengan **EAS Build**; lint dengan ESLint konfigurasi Expo.

## Struktur folder

```
ThinkCook/
├── app.json                  # Konfigurasi Expo (nama, ikon, plugin, paket Android)
├── eas.json                  # Profil build EAS (development, preview, production)
├── .env.example              # Contoh variabel lingkungan (tanpa nilai)
├── assets/                   # Ikon, splash screen, dan logo
├── supabase/
│   └── user_recipes.sql      # Skema tabel resep berbagi + policy RLS
└── src/
    ├── app/                  # Halaman (Expo Router)
    │   ├── _layout.tsx       # Layout akar + penjaga rute (wajib masuk)
    │   ├── login.tsx         # Halaman masuk / daftar
    │   ├── camera.tsx        # Halaman kamera
    │   ├── (tabs)/           # Lima tab: index (Beranda), search (Cari),
    │   │                     # koleksi (Koleksi), hemat (Anak Kos), profile (Profil)
    │   ├── recipes/[id].tsx  # Detail resep TheMealDB
    │   └── berbagi/[id].tsx  # Detail resep berbagi
    ├── components/           # Komponen UI (kartu resep, segmen Favorit/Berbagi, form resep, dll.)
    ├── contexts/             # Context React (mis. sesi pengguna)
    ├── hooks/                # Hook khusus
    ├── lib/                  # Klien Supabase dan konfigurasi bersama
    ├── services/             # Logika data: auth, resep TheMealDB, resep berbagi,
    │                         # favorit, rencana anak kos, cache, notifikasi, lokasi
    ├── constants/            # Konstanta (warna, tema)
    ├── types/                # Tipe TypeScript bersama
    └── utils/                # Fungsi bantu
```

## Prasyarat

- Node.js dan npm versi LTS terbaru.
- Akun Supabase dan satu project Supabase (untuk akun dan resep berbagi).
- Untuk menjalankan di HP: aplikasi Expo Go, atau development build.
- Untuk build APK: akun Expo dan EAS CLI (`npm install -g eas-cli`).

## Instalasi

```bash
git clone https://github.com/Irwand13/ThinkCook.git
cd ThinkCook
npm install
```

## Variabel lingkungan

Salin `.env.example` menjadi `.env`, lalu isi nilainya dari project Supabase kamu (Dashboard > Settings > API):

```
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
```

- `EXPO_PUBLIC_SUPABASE_URL` — URL project Supabase.
- `EXPO_PUBLIC_SUPABASE_ANON_KEY` — anon/public key project Supabase.

File `.env` tidak ikut ter-commit ke Git. Tanpa kedua variabel ini aplikasi menampilkan pesan bahwa Supabase belum dikonfigurasi dan login tidak bisa dipakai. Setelah mengubah `.env`, jalankan ulang aplikasinya.

## Database Supabase

Resep berbagi disimpan di tabel `public.user_recipes` dengan kolom: `id`, `user_id` (mengacu ke `auth.users`), `author_name`, `title`, `category`, `ingredients`, `instructions`, `image_url`, dan `created_at`.

Cara menyiapkan:

1. Buka Supabase Dashboard > SQL Editor.
2. Jalankan isi file [`supabase/user_recipes.sql`](supabase/user_recipes.sql), lalu klik Run.

Skrip itu membuat tabel (bila belum ada), menyalakan Row Level Security, dan memasang empat policy untuk pengguna yang sudah masuk:

- `user_recipes_select_all` — semua pengguna yang masuk boleh membaca resep semua orang.
- `user_recipes_insert_own` — pengguna hanya boleh menambah resep atas namanya sendiri.
- `user_recipes_update_own` — pengguna hanya boleh mengedit resepnya sendiri.
- `user_recipes_delete_own` — pengguna hanya boleh menghapus resepnya sendiri.

Skrip aman dijalankan ulang; policy lama dihapus dulu sebelum dibuat lagi. Bila tabel sudah terlanjur dibuat sebelum ada kolom foto, skrip juga menambahkan kolom `image_url`.

## Menjalankan aplikasi

```bash
npm start          # Expo dev server (scan QR dengan Expo Go)
npm run android    # buka di emulator/perangkat Android
npm run ios        # buka di simulator iOS (macOS)
npm run web        # jalankan versi web di browser
npm run lint       # periksa kode dengan ESLint
```

Catatan: notifikasi pengingat dan shake hanya berjalan di aplikasi HP, bukan di web.

## Build APK (EAS)

Profil build ada di `eas.json`: `development` (development client, APK), `preview` (APK untuk dibagikan/didemo), dan `production` (AAB untuk Play Store).

```bash
eas login
eas build --platform android --profile preview
```

Hal yang perlu diketahui soal build:

- Variabel `EXPO_PUBLIC_SUPABASE_URL` dan `EXPO_PUBLIC_SUPABASE_ANON_KEY` harus tersedia di environment EAS yang dipakai build (misalnya environment `preview`), karena file `.env` di komputer lokal tidak ikut terunggah ke EAS. Atur lewat `eas env:create` atau dashboard Expo. APK yang dibangun tanpa kedua variabel ini tidak bisa login.
- `googleServicesFile` sengaja dilepas dari `app.json` karena file `google-services.json` tidak ter-track Git dan membuat build EAS gagal. Akibatnya push notification jarak jauh lewat Firebase ditunda; pengingat masak harian tetap jalan karena itu notifikasi lokal.
- Paket Android aplikasi ini adalah `com.thinkcook`, versi `1.0.0`.

## Akun demo

Tidak ada akun demo bawaan di kode. Buat akun sendiri lewat halaman daftar di aplikasi (nama, email, kata sandi minimal 6 karakter). Bila project Supabase mengaktifkan verifikasi email, cek kotak masuk untuk tautan verifikasi sebelum masuk.

## Keterbatasan yang diketahui

- **Login Google belum selesai.** Tombol "Masuk dengan Google" ada dan membuka browser Google, tetapi rute callback `auth/callback` belum dibuat dan token hasil login belum ditukar menjadi sesi, jadi pengguna kembali ke aplikasi dalam keadaan belum masuk. Gunakan login email + kata sandi.
- **Resep Berbagi yang ditambah saat offline belum tersinkronisasi.** Resep tersimpan lokal lebih dulu, tetapi belum ada antrean unggah otomatis; salinan lokal bisa tertimpa data server saat kembali online. Tambah dan edit resep Berbagi sebaiknya saat online.
- **Edit/hapus resep Berbagi bergantung pada policy SQL.** Bila `supabase/user_recipes.sql` belum dijalankan ulang setelah policy update ditambahkan, edit bisa terlihat berhasil di aplikasi padahal data di server tidak berubah. Pastikan skrip SQL versi terbaru sudah dijalankan.
- **Fitur lokasi (LBS) belum tersambung ke UI.** Service lokasi (izin, GPS, reverse geocode) sudah ada di `src/services/locationService.ts`, tetapi belum ada halaman/tombol yang memakainya dan izin lokasi belum didaftarkan di `app.json`.
- **Data lokal belum per akun.** Favorit, rencana Anak Kos, budget, dan status pengingat tersimpan global di perangkat, jadi berganti akun di HP yang sama akan tetap menampilkan data akun sebelumnya. Foto profil juga hanya tersimpan lokal dan tidak tampil di perangkat lain.
- **Foto resep Berbagi disimpan sebagai base64** di kolom `image_url`, belum memakai Supabase Storage, sehingga daftar resep makin berat seiring banyaknya resep berfoto.
- **Status switch pengingat** dibaca dari penyimpanan lokal dan tidak diverifikasi ulang ke jadwal notifikasi asli; bila izin notifikasi dicabut dari pengaturan HP, switch bisa tetap terlihat menyala.

## Tim

Proyek kelompok Pemrograman Mobile:

- **Irwand** — autentikasi dan integrasi.
- **Alfin** (ketua kelompok) — API client, DTO, dan cache offline.
- **Vio** — UI/UX dan pengujian di HP.
- **Ibrahim** — LBS, sensor, dan notifikasi.

## Lisensi

Lihat file [LICENSE](LICENSE).
