-- FW Parts Supabase Database Schema & Seed Data
-- Jalankan seluruh script ini di SQL Editor Supabase Anda.

create extension if not exists "uuid-ossp";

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
  order_code text not null,
  customer_name text not null,
  product_name text not null,
  issue_desc text not null,
  status text not null default 'Menunggu Pemeriksaan' check (status in ('Menunggu Pemeriksaan', 'Disetujui (Tukar Baru)', 'Ditolak')),
  created_at timestamptz not null default now()
);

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
alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.rma_claims enable row level security;
alter table public.store_settings enable row level security;

-- Kebijakan Akses Publik (Katalog Storefront & Cek Pesanan) + Admin Authenticated
create policy "Public read products" on public.products for select using (true);
create policy "Admin full products" on public.products for all to authenticated using (true) with check (true);

create policy "Public insert orders" on public.orders for insert with check (true);
create policy "Public read orders by code" on public.orders for select using (true);
create policy "Admin full orders" on public.orders for all to authenticated using (true) with check (true);

create policy "Public insert order_items" on public.order_items for insert with check (true);
create policy "Public read order_items" on public.order_items for select using (true);
create policy "Admin full order_items" on public.order_items for all to authenticated using (true) with check (true);

create policy "Admin full customers" on public.customers for all to authenticated using (true) with check (true);
create policy "Admin full rma" on public.rma_claims for all to authenticated using (true) with check (true);

create policy "Public read settings" on public.store_settings for select using (true);
create policy "Admin update settings" on public.store_settings for all to authenticated using (true) with check (true);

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
