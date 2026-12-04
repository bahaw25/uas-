# FW Parts — Admin Command Center & Storefront (Vercel + Supabase)

Paket aplikasi penuh untuk manajemen inventaris sparepart HP, kasir POS, transaksi online, klaim garansi RMA, dan katalog pelanggan berbasis **React + Vite + Tailwind CSS + Supabase** yang siap dideploy ke **Vercel**.

## 1. Struktur Proyek

- `supabase/schema.sql` — Skema tabel PostgreSQL (`products`, `customers`, `orders`, `order_items`, `rma_claims`, `store_settings`), kebijakan Row Level Security (RLS), fungsi pemotongan stok atomik, dan data awal sparepart.
- `src/lib/supabaseClient.js` — Inisialisasi klien `@supabase/supabase-js` dengan deteksi otomatis mode Cloud vs Local Fallback.
- `src/lib/dataService.js` — Lapisan akses data CRUD untuk produk, transaksi POS, update status pesanan, pelanggan, RMA, dan pengaturan toko.
- `src/App.jsx` — Antarmuka lengkap yang mencakup Login Admin, Dashboard Command Center, Inventaris CRUD, Kasir POS, Pelanggan, RMA, Laporan CSV, dan Storefront Katalog Pelanggan.
- `vercel.json` — Konfigurasi SPA routing agar tidak terjadi error 404 saat halaman di-refresh di Vercel.

## 2. Langkah Setup Supabase

1. Buat proyek baru di [Supabase](https://supabase.com).
2. Buka menu **SQL Editor** di dashboard Supabase, salin seluruh isi berkas `supabase/schema.sql`, lalu jalankan (**Run**).
3. Buka menu **Authentication -> Users**, lalu klik **Add User** untuk membuat akun admin pertama (misalnya `admin@fwparts.id`).
4. Buka menu **Project Settings -> API**, lalu salin **Project URL** dan **anon public key**.

## 3. Langkah Deploy ke Vercel

1. Unggah folder proyek ini ke repositori GitHub Anda (atau import langsung lewat Vercel CLI).
2. Buka [Vercel](https://vercel.com), klik **Add New Project**, dan pilih repositori tersebut.
3. Pada bagian **Environment Variables**, tambahkan dua variabel berikut:
   - `VITE_SUPABASE_URL` = *(Project URL dari Supabase)*
   - `VITE_SUPABASE_ANON_KEY` = *(anon public key dari Supabase)*
4. Klik **Deploy**. Vercel akan otomatis menjalankan `npm run build` dan menayangkan aplikasi.
