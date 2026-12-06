# FW Parts - Admin Command Center & Storefront (Vercel + Supabase)

Aplikasi manajemen inventaris sparepart HP, kasir POS, transaksi online, klaim garansi RMA, katalog pelanggan, serta sistem autentikasi terpisah untuk **User/Pelanggan** (dengan registrasi dan verifikasi email) dan **Admin** berbasis **React + Vite + Tailwind CSS + Supabase** untuk **Vercel**.

## 1. Struktur Proyek & Rute Aplikasi

- `/` - Storefront Katalog Sparepart & Lacak Pesanan
- `/login` - Login khusus User / Pelanggan (terpisah dari Admin)
- `/register` - Pendaftaran Akun User Baru (wajib verifikasi sebelum dapat masuk)
- `/verify` - Halaman Verifikasi Akun (mendukung tautan email Supabase & kode 6 digit)
- `/account` - Portal Akun User (Riwayat Pesanan, Klaim Garansi RMA, Profil & Alamat)
- `/admin/login` - Login khusus Administrator (terpisah dari User)
- `/admin` - Dashboard Admin Command Center

Berkas utama:
- `supabase/schema.sql` - Skema PostgreSQL (`profiles`, `products`, `customers`, `orders`, `order_items`, `rma_claims`, `store_settings`), trigger pembuatan profil otomatis, dan kebijakan RLS berbasis role (`admin` vs `user`).
- `src/lib/supabaseClient.js` - Inisialisasi klien `@supabase/supabase-js` dengan deteksi otomatis mode Supabase Cloud vs Preview Lokal.
- `src/lib/authService.js` - Layanan login terpisah User/Admin, registrasi akun baru, verifikasi email/OTP, dan kirim ulang verifikasi.
- `src/lib/dataService.js` - Lapisan akses data CRUD untuk produk, pesanan, pelanggan, RMA, dan pengaturan toko.
- `src/components/AuthViews.jsx` & `src/components/UserAccountView.jsx` - Antarmuka Login User, Buat Akun, Verifikasi Akun, Login Admin, dan Portal Akun Pelanggan.
- `vercel.json` - Konfigurasi SPA routing agar semua rute (`/login`, `/register`, `/verify`, `/admin/login`, dll.) tidak error 404 saat di-refresh di Vercel.

## 2. Langkah Setup Supabase (Penting untuk Verifikasi & Role)

1. Buka proyek Anda di [Supabase](https://supabase.com).
2. Buka menu **SQL Editor**, salin seluruh isi berkas `supabase/schema.sql`, lalu jalankan (**Run**).
3. Buka menu **Authentication -> Users**, lalu buat akun admin pertama (misalnya `admin@fwparts.id`), kemudian jalankan perintah berikut di **SQL Editor** agar akun tersebut memiliki hak `admin`:
   ```sql
   update public.profiles
   set role = 'admin', is_verified = true
   where email = 'admin@fwparts.id';
   ```
4. Buka menu **Authentication -> Providers -> Email**:
   - Pastikan **Confirm email** dalam keadaan **AKTIF (ON)** agar setiap user baru wajib memverifikasi email sebelum bisa login.
5. Buka menu **Authentication -> URL Configuration**:
   - Set **Site URL** ke `https://uasbahaw.vercel.app`
   - Tambahkan ke **Redirect URLs**:
     - `https://uasbahaw.vercel.app/verify`
     - `https://uasbahaw.vercel.app/**`
6. Buka menu **Project Settings -> API**, lalu salin **Project URL** dan **anon public key**.

## 3. Langkah Deploy ke Vercel

1. Push perubahan ke repositori GitHub yang terhubung ke proyek Vercel (`https://uasbahaw.vercel.app/`), atau jalankan `vercel --prod`.
2. Pada **Project Settings -> Environment Variables** di Vercel, pastikan variabel berikut terisi:
   - `VITE_SUPABASE_URL` = *(Project URL dari Supabase)*
   - `VITE_SUPABASE_ANON_KEY` = *(anon public key dari Supabase)*
3. Redeploy agar perubahan aktif di produksi.
