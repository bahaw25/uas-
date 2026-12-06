-- FW Parts Supabase Database Schema, Auth Profiles & RLS
-- Jalankan seluruh script ini di SQL Editor Supabase Anda.

create extension if not exists "uuid-ossp";

-- 0. Tabel Profil Pengguna (Memisahkan Role Admin vs User & Status Verifikasi)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text default '',
  address text default '',
  tier text not null default 'Reguler' check (tier in ('Reguler', 'Teknisi Konter', 'Grosir')),
  role text not null default 'user' check (role in ('user', 'admin')),
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Fungsi helper untuk mengecek apakah user saat ini adalah admin
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Trigger otomatis saat user mendaftar di auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone, address, tier, role, is_verified)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    coalesce(new.raw_user_meta_data->>'address', ''),
    case
      when (new.raw_user_meta_data->>'tier') in ('Reguler', 'Teknisi Konter', 'Grosir')
        then new.raw_user_meta_data->>'tier'
      else 'Reguler'
    end,
    -- Role selalu default 'user' saat sign up; admin hanya diset lewat SQL atau app_metadata
    case
      when coalesce(new.raw_app_meta_data->>'role', '') = 'admin' then 'admin'
      else 'user'
    end,
    new.email_confirmed_at is not null
  )
  on conflict (id) do update
    set email = excluded.email,
        is_verified = (new.email_confirmed_at is not null),
        updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Trigger sinkronisasi status verifikasi email saat user mengklik link verifikasi
create or replace function public.handle_user_verified()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
  set email = coalesce(new.email, email),
      is_verified = (new.email_confirmed_at is not null),
      updated_at = now()
  where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated
  after update of email_confirmed_at, email on auth.users
  for each row execute function public.handle_user_verified();

-- Backfill profil untuk akun auth.users yang sudah dibuat sebelumnya
insert into public.profiles (id, email, full_name, role, is_verified)
select
  u.id,
  coalesce(u.email, ''),
  coalesce(u.raw_user_meta_data->>'full_name', split_part(coalesce(u.email, 'admin'), '@', 1)),
  case
    when lower(coalesce(u.email, '')) = 'admin@fwparts.id'
      or coalesce(u.raw_app_meta_data->>'role', '') = 'admin'
      then 'admin'
    else 'user'
  end,
  u.email_confirmed_at is not null
from auth.users u
on conflict (id) do nothing;

-- 1. Tabel Produk Sparepart
create table if not exists public.products (
  id uuid primary key default uuid_generate_v4(),
  sku text unique not null,
  name text not null,
  category text not null,
  brand text not null default 'Universal',
  buy_price numeric(12,2) not null default 0,
  sell_price numeric(12,2) not null default 0,
  stock integer not null default 0,
  min_stock integer not null default 5,
  sold_count integer not null default 0,
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Tabel Pelanggan & Teknisi
create table if not exists public.customers (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  phone text not null,
  email text,
  tier text not null default 'Reguler' check (tier in ('Reguler', 'Teknisi Konter', 'Grosir')),
  address text,
  created_at timestamptz not null default now()
);

-- 3. Tabel Pesanan / Transaksi
create table if not exists public.orders (
  id uuid primary key default uuid_generate_v4(),
  order_code text unique not null,
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  shipping_address text,
  channel text not null default 'POS Kasir' check (channel in ('POS Kasir', 'Toko Online')),
  status text not null default 'Diproses' check (status in ('Menunggu Pembayaran', 'Diproses', 'Dikirim', 'Selesai', 'Dibatalkan')),
  discount numeric(12,2) not null default 0,
  shipping_cost numeric(12,2) not null default 0,
  total_amount numeric(12,2) not null default 0,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.orders
  add column if not exists user_id uuid references auth.users(id) on delete set null;

-- 4. Tabel Detail Item Pesanan
create table if not exists public.order_items (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  sku text not null,
  product_name text not null,
  qty integer not null check (qty > 0),
  unit_price numeric(12,2) not null,
  buy_price numeric(12,2) not null default 0,
  subtotal numeric(12,2) not null
);

-- 5. Tabel Retur & Garansi RMA
create table if not exists public.rma_claims (
  id uuid primary key default uuid_generate_v4(),
  rma_code text unique not null,
  user_id uuid references auth.users(id) on delete set null,
  order_code text not null,
  customer_name text not null,
  product_name text not null,
  issue_desc text not null,
  status text not null default 'Menunggu Pemeriksaan' check (status in ('Menunggu Pemeriksaan', 'Disetujui (Tukar Baru)', 'Ditolak')),
  created_at timestamptz not null default now()
);

alter table public.rma_claims
  add column if not exists user_id uuid references auth.users(id) on delete set null;

-- 6. Tabel Pengaturan Toko
create table if not exists public.store_settings (
  id integer primary key default 1,
  store_name text not null default 'FW Parts',
  tagline text not null default 'Solusi Lengkap Kebutuhan Sparepart HP Anda',
  whatsapp text not null default '0812-8890-1122',
  address text not null default 'Jl. Raya Serpong No. 88, Tangerang Selatan, Banten',
  low_stock_threshold integer not null default 5,
  updated_at timestamptz not null default now()
);

insert into public.store_settings (id, store_name, tagline, whatsapp, address, low_stock_threshold)
values (1, 'FW Parts', 'Solusi Lengkap Kebutuhan Sparepart HP Anda', '0812-8890-1122', 'Jl. Raya Serpong No. 88, Tangerang Selatan, Banten', 5)
on conflict (id) do nothing;

-- Aktifkan Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.rma_claims enable row level security;
alter table public.store_settings enable row level security;

-- Hapus policy lama jika ada agar script aman dijalankan ulang (idempotent)
drop policy if exists "Users read own profile" on public.profiles;
drop policy if exists "Users update own profile" on public.profiles;
drop policy if exists "Admin full profiles" on public.profiles;

drop policy if exists "Public read products" on public.products;
drop policy if exists "Admin full products" on public.products;

drop policy if exists "Public insert orders" on public.orders;
drop policy if exists "Public read orders by code" on public.orders;
drop policy if exists "Admin full orders" on public.orders;

drop policy if exists "Public insert order_items" on public.order_items;
drop policy if exists "Public read order_items" on public.order_items;
drop policy if exists "Admin full order_items" on public.order_items;

drop policy if exists "Admin full customers" on public.customers;

drop policy if exists "Users read own rma" on public.rma_claims;
drop policy if exists "Users insert own rma" on public.rma_claims;
drop policy if exists "Admin full rma" on public.rma_claims;

drop policy if exists "Public read settings" on public.store_settings;
drop policy if exists "Admin update settings" on public.store_settings;

-- Policy Profiles: user hanya bisa baca/edit profilnya sendiri (tidak bisa ubah role sendiri)
create policy "Users read own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Users update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

create policy "Admin full profiles"
  on public.profiles for all
  using (public.is_admin())
  with check (public.is_admin());

-- Policy Products: katalog publik read-only, admin penuh
create policy "Public read products" on public.products for select using (true);
create policy "Admin full products" on public.products for all
  using (public.is_admin()) with check (public.is_admin());

-- Policy Orders & Order Items: storefront & user bisa buat pesanan, admin penuh
create policy "Public insert orders" on public.orders for insert
  with check (user_id is null or user_id = auth.uid() or public.is_admin());
create policy "Public read orders by code" on public.orders for select using (true);
create policy "Admin full orders" on public.orders for all
  using (public.is_admin()) with check (public.is_admin());

create policy "Public insert order_items" on public.order_items for insert with check (true);
create policy "Public read order_items" on public.order_items for select using (true);
create policy "Admin full order_items" on public.order_items for all
  using (public.is_admin()) with check (public.is_admin());

-- Policy Customers: khusus admin
create policy "Admin full customers" on public.customers for all
  using (public.is_admin()) with check (public.is_admin());

-- Policy RMA: user terautentikasi bisa buat/lihat RMA miliknya, admin penuh
create policy "Users read own rma" on public.rma_claims for select
  using (user_id = auth.uid() or public.is_admin());
create policy "Users insert own rma" on public.rma_claims for insert
  with check (auth.uid() is not null and (user_id = auth.uid() or public.is_admin()));
create policy "Admin full rma" on public.rma_claims for all
  using (public.is_admin()) with check (public.is_admin());

-- Policy Store Settings: publik read-only, admin penuh
create policy "Public read settings" on public.store_settings for select using (true);
create policy "Admin update settings" on public.store_settings for all
  using (public.is_admin()) with check (public.is_admin());

-- Fungsi RPC untuk pemotongan stok atomik saat transaksi dibuat
create or replace function public.decrement_product_stock(p_id uuid, p_qty integer)
returns void
language plpgsql
security definer
as $$
begin
  update public.products
  set stock = greatest(0, stock - p_qty),
      sold_count = sold_count + p_qty,
      updated_at = now()
  where id = p_id;
end;
$$;

-- Seed Data Awal Sparepart FW Parts
insert into public.products (sku, name, category, brand, buy_price, sell_price, stock, min_stock, sold_count) values
  ('LCD-SAM-A55', 'LCD Samsung A55 OLED Original', 'LCD & Touchscreen', 'Samsung', 420000, 565000, 18, 5, 120),
  ('BAT-XIA-RN13', 'Baterai Xiaomi Redmi Note 13 BN5P', 'Baterai', 'Xiaomi', 95000, 145000, 32, 8, 95),
  ('FLX-OPP-A60', 'Flexibel Charger Oppo A60 Board', 'Flexibel', 'Oppo', 38000, 65000, 4, 6, 78),
  ('CAM-IPH-15', 'Kamera Belakang iPhone 15 Wide', 'Kamera', 'Apple', 680000, 890000, 9, 4, 62),
  ('SPK-REL-C67', 'Speaker Buzzer HP Realme C67', 'Speaker', 'Realme', 22000, 45000, 41, 10, 50),
  ('CON-TYP-C01', 'Konektor Charger Type-C Universal 16 Pin', 'Konektor Charger', 'Universal', 6500, 15000, 85, 20, 140),
  ('HSG-IPH-13P', 'Housing Backdoor iPhone 13 Pro Sierra Blue', 'Housing', 'Apple', 240000, 340000, 3, 5, 27),
  ('TLS-OBG-08', 'Set Obeng Presisi Teknisi 24 in 1', 'Lainnya', 'Mechanic', 55000, 89000, 14, 5, 34)
on conflict (sku) do nothing;

insert into public.customers (name, phone, email, tier, address) values
  ('Ahmad Fauzi', '081290011223', 'fauzi.cell@gmail.com', 'Teknisi Konter', 'Ruko Melati Blok B2, Serpong'),
  ('Siti Nurhaliza', '085711223344', 'siti.nur@gmail.com', 'Reguler', 'Perum Alam Sutera Jl. Kencana 4'),
  ('Budi Santoso', '081344556677', 'budi.repair@yahoo.com', 'Grosir', 'ITC BSD Lantai 1 Blok D12'),
  ('Dewi Anggraini', '087899887766', 'dewi.anggraini@gmail.com', 'Reguler', 'Graha Raya Bintaro Sektor 7');

-- CATATAN PENTING UNTUK MENJADIKAN AKUN SEBAGAI ADMIN:
-- Setelah membuat user admin di Supabase Authentication -> Users, jalankan:
-- update public.profiles set role = 'admin', is_verified = true where email = 'admin@fwparts.id';
