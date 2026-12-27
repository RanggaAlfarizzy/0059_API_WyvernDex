# 0059_API_WyvernDex

Backend REST API untuk Aplikasi Ensiklopedia Ekologi Monster dan Perencanaan Loadout Berburu (*Monster Hunter*)

Proyek Tugas Akhir Mata Kuliah Pengembangan Aplikasi Mobile (2026) — Program Studi Teknologi Informasi, Universitas Muhammadiyah Yogyakarta (UMY).

- **Nama:** Rangga Alfarizzy
- **NIM:** 20240140059
- **Tema:** Gaming / Ensiklopedia & Companion App
- **Mobile Repository:** [0059_WyvernDex](https://github.com/RanggaAlfarizzy/0059_WyvernDex)

## 1. Deskripsi Singkat

**0059_API_WyvernDex** adalah layanan Backend REST API berbasis **Node.js**, **Express.js**, dan **MySQL** yang menangani autentikasi pengguna (**JWT Access Token**, **Refresh Token**, & **RBAC**), manajemen katalog seri game (*Monster Hunter*), ensiklopedia monster dengan relasi `series_id`, perencanaan *hunt loadout*, serta pencatatan riwayat *hunt log* untuk aplikasi Android **WyvernDex**.

## 2. Teknologi yang Digunakan

- **Runtime & Framework:** Node.js, Express.js (`nodemon` untuk pengembangan)
- **Database:** MySQL (via phpMyAdmin / MySQL Server)
- **Keamanan & Autentikasi:** JSON Web Token (`jsonwebtoken`), `bcryptjs`, Role-Based Access Control (`ADMIN` & `HUNTER`)
- **Konfigurasi:** `dotenv`, `cors`

## 3. Cara Menjalankan Server Secara Lokal

1. Clone repositori ini:

        git clone [https://github.com/RanggaAlfarizzy/0059_API_WyvernDex.git](https://github.com/RanggaAlfarizzy/0059_API_WyvernDex.git)

2. Masuk ke direktori proyek dan pasang dependencies:

        cd 0059_API_WyvernDex
        npm install

3. Salin file `.env.example` menjadi `.env`, lalu sesuaikan konfigurasi koneksi MySQL (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`) serta `JWT_ACCESS_SECRET` dan `JWT_REFRESH_SECRET`.
4. Buat database **`wyverndex_db`** di MySQL / phpMyAdmin, lalu jalankan/import **`database/schema.sql`** diikuti **`database/seed.sql`** untuk membuat tabel dan data awal.
5. Jalankan server:

        npm run dev

   atau:

        npm start

6. Server akan berjalan di `http://localhost:3000`.

## 4. Daftar Endpoint Tersedia

### Autentikasi & Sesi
- `POST /api/auth/register` — Registrasi akun baru; role otomatis `HUNTER`
- `POST /api/auth/login` — Autentikasi pengguna dan penerbitan `accessToken` serta `refreshToken`
- `POST /api/auth/refresh` — Memperbarui `accessToken` menggunakan `refreshToken`
- `POST /api/auth/logout` — Mencabut (*revoke*) `refresh_token` aktif di database saat pengguna keluar (memerlukan header `Authorization: Bearer <accessToken>`)

### Seri Game (`game_series`)
- `GET /api/series` — Mengambil seluruh daftar seri game (`ADMIN` & `HUNTER`)
- `POST /api/series` — Menambahkan seri game baru (khusus `ADMIN`)
- `PUT /api/series/:id` — Memperbarui data seri game berdasarkan ID (khusus `ADMIN`)
- `DELETE /api/series/:id` — Menghapus seri game berdasarkan ID (khusus `ADMIN`)

### Ensiklopedia Monster (`monsters`)
- `GET /api/monsters` — Mengambil daftar monster lengkap dengan `series_title` hasil SQL `JOIN` (`ADMIN` & `HUNTER`)
- `GET /api/monsters/:id` — Mengambil detail monster berdasarkan ID (`ADMIN` & `HUNTER`)
- `POST /api/monsters` — Menambahkan monster baru dengan referensi `series_id` (khusus `ADMIN`)
- `PUT /api/monsters/:id` — Memperbarui data monster berdasarkan ID (khusus `ADMIN`)
- `DELETE /api/monsters/:id` — Menghapus data monster berdasarkan ID (khusus `ADMIN`)

### Hunt Loadouts & Hunt Logs
- `GET /api/loadouts` — Mengambil daftar *hunt loadout* milik pengguna (`HUNTER` & `ADMIN`)
- `POST /api/loadouts` — Menambahkan *hunt loadout* baru
- `PUT /api/loadouts/:id` — Memperbarui *hunt loadout* berdasarkan ID
- `DELETE /api/loadouts/:id` — Menghapus *hunt loadout* berdasarkan ID
- `GET /api/logs` — Mengambil riwayat *hunt log* milik pengguna (`HUNTER` & `ADMIN`)
- `POST /api/logs` — Menambahkan *hunt log* baru
- `PUT /api/logs/:id` — Memperbarui *hunt log* berdasarkan ID
- `DELETE /api/logs/:id` — Menghapus *hunt log* berdasarkan ID

## 5. Catatan Kontrak Android & RBAC

- Prefix seluruh endpoint menggunakan `/api/`. Semua endpoint terproteksi mewajibkan header **`Authorization: Bearer <accessToken>`**.
- Hak akses **RBAC** diverifikasi melalui middleware `requireRole`: pengguna dengan role `HUNTER` yang mencoba mengakses operasi tulis (`POST`, `PUT`, `DELETE`) pada data master `/api/series` dan `/api/monsters` akan ditolak dengan HTTP **`403 Forbidden`**.
- Tabel `monsters` hanya menyimpan foreign key `series_id` (bukan `series_title`). Pada setiap request `GET`, backend otomatis melakukan SQL `JOIN` dengan tabel `game_series` sehingga respons JSON selalu menyertakan `series_title`.
- Monster yang sama dapat muncul di lebih dari satu seri game (misalnya *Zinogre* di *Monster Hunter: World* dan *Monster Hunter Rise*) dengan menyimpan entri terpisah menggunakan `series_id` masing-masing.
- Kegagalan autentikasi atau akses tanpa token yang valid mengembalikan HTTP **`401 Unauthorized`**.
