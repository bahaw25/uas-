export const CATEGORIES = [
  'LCD & Touchscreen',
  'Baterai',
  'Kamera',
  'Flexibel',
  'Konektor Charger',
  'Speaker',
  'Housing',
  'Lainnya'
];

export const ORDER_STATUSES = [
  'Menunggu Pembayaran',
  'Diproses',
  'Dikirim',
  'Selesai',
  'Dibatalkan'
];

export const INITIAL_PRODUCTS = [
  {
    id: 'prod-1',
    sku: 'LCD-SAM-A55',
    name: 'LCD Samsung A55 OLED Original',
    category: 'LCD & Touchscreen',
    brand: 'Samsung',
    buy_price: 420000,
    sell_price: 565000,
    stock: 18,
    min_stock: 5,
    sold_count: 120
  },
  {
    id: 'prod-2',
    sku: 'BAT-XIA-RN13',
    name: 'Baterai Xiaomi Redmi Note 13 BN5P',
    category: 'Baterai',
    brand: 'Xiaomi',
    buy_price: 95000,
    sell_price: 145000,
    stock: 32,
    min_stock: 8,
    sold_count: 95
  },
  {
    id: 'prod-3',
    sku: 'FLX-OPP-A60',
    name: 'Flexibel Charger Oppo A60 Board',
    category: 'Flexibel',
    brand: 'Oppo',
    buy_price: 38000,
    sell_price: 65000,
    stock: 4,
    min_stock: 6,
    sold_count: 78
  },
  {
    id: 'prod-4',
    sku: 'CAM-IPH-15',
    name: 'Kamera Belakang iPhone 15 Wide',
    category: 'Kamera',
    brand: 'Apple',
    buy_price: 680000,
    sell_price: 890000,
    stock: 9,
    min_stock: 4,
    sold_count: 62
  },
  {
    id: 'prod-5',
    sku: 'SPK-REL-C67',
    name: 'Speaker Buzzer HP Realme C67',
    category: 'Speaker',
    brand: 'Realme',
    buy_price: 22000,
    sell_price: 45000,
    stock: 41,
    min_stock: 10,
    sold_count: 50
  },
  {
    id: 'prod-6',
    sku: 'CON-TYP-C01',
    name: 'Konektor Charger Type-C Universal 16 Pin',
    category: 'Konektor Charger',
    brand: 'Universal',
    buy_price: 6500,
    sell_price: 15000,
    stock: 85,
    min_stock: 20,
    sold_count: 140
  },
  {
    id: 'prod-7',
    sku: 'HSG-IPH-13P',
    name: 'Housing Backdoor iPhone 13 Pro Sierra Blue',
    category: 'Housing',
    brand: 'Apple',
    buy_price: 240000,
    sell_price: 340000,
    stock: 3,
    min_stock: 5,
    sold_count: 27
  },
  {
    id: 'prod-8',
    sku: 'TLS-OBG-08',
    name: 'Set Obeng Presisi Teknisi 24 in 1',
    category: 'Lainnya',
    brand: 'Mechanic',
    buy_price: 55000,
    sell_price: 89000,
    stock: 14,
    min_stock: 5,
    sold_count: 34
  }
];

export const INITIAL_CUSTOMERS = [
  {
    id: 'cust-1',
    name: 'Ahmad Fauzi',
    phone: '081290011223',
    email: 'fauzi.cell@gmail.com',
    tier: 'Teknisi Konter',
    address: 'Ruko Melati Blok B2, Serpong'
  },
  {
    id: 'cust-2',
    name: 'Siti Nurhaliza',
    phone: '085711223344',
    email: 'siti.nur@gmail.com',
    tier: 'Reguler',
    address: 'Perum Alam Sutera Jl. Kencana 4'
  },
  {
    id: 'cust-3',
    name: 'Budi Santoso',
    phone: '081344556677',
    email: 'budi.repair@yahoo.com',
    tier: 'Grosir',
    address: 'ITC BSD Lantai 1 Blok D12'
  },
  {
    id: 'cust-4',
    name: 'Dewi Anggraini',
    phone: '087899887766',
    email: 'dewi.anggraini@gmail.com',
    tier: 'Reguler',
    address: 'Graha Raya Bintaro Sektor 7'
  }
];

export const INITIAL_ORDERS = [
  {
    id: 'ord-1032',
    order_code: '#FWP-20261203-1032',
    customer_name: 'Ahmad Fauzi',
    customer_phone: '081290011223',
    shipping_address: 'Ruko Melati Blok B2, Serpong',
    channel: 'POS Kasir',
    status: 'Diproses',
    discount: 15000,
    shipping_cost: 0,
    total_amount: 550000,
    created_at: '2026-12-03T08:32:00Z',
    items: [
      {
        product_id: 'prod-1',
        sku: 'LCD-SAM-A55',
        product_name: 'LCD Samsung A55 OLED Original',
        qty: 1,
        unit_price: 565000,
        buy_price: 420000,
        subtotal: 565000
      }
    ]
  },
  {
    id: 'ord-1031',
    order_code: '#FWP-20261203-1031',
    customer_name: 'Siti Nurhaliza',
    customer_phone: '085711223344',
    shipping_address: 'Perum Alam Sutera Jl. Kencana 4',
    channel: 'Toko Online',
    status: 'Menunggu Pembayaran',
    discount: 0,
    shipping_cost: 12000,
    total_amount: 157000,
    created_at: '2026-12-03T07:50:00Z',
    items: [
      {
        product_id: 'prod-2',
        sku: 'BAT-XIA-RN13',
        product_name: 'Baterai Xiaomi Redmi Note 13 BN5P',
        qty: 1,
        unit_price: 145000,
        buy_price: 95000,
        subtotal: 145000
      }
    ]
  },
  {
    id: 'ord-1030',
    order_code: '#FWP-20261202-1030',
    customer_name: 'Budi Santoso',
    customer_phone: '081344556677',
    shipping_address: 'ITC BSD Lantai 1 Blok D12',
    channel: 'POS Kasir',
    status: 'Dikirim',
    discount: 10000,
    shipping_cost: 0,
    total_amount: 185000,
    created_at: '2026-12-02T14:45:00Z',
    items: [
      {
        product_id: 'prod-3',
        sku: 'FLX-OPP-A60',
        product_name: 'Flexibel Charger Oppo A60 Board',
        qty: 3,
        unit_price: 65000,
        buy_price: 38000,
        subtotal: 195000
      }
    ]
  },
  {
    id: 'ord-1029',
    order_code: '#FWP-20261202-1029',
    customer_name: 'Dewi Anggraini',
    customer_phone: '087899887766',
    shipping_address: 'Graha Raya Bintaro Sektor 7',
    channel: 'Toko Online',
    status: 'Selesai',
    discount: 0,
    shipping_cost: 15000,
    total_amount: 905000,
    created_at: '2026-12-02T11:20:00Z',
    items: [
      {
        product_id: 'prod-4',
        sku: 'CAM-IPH-15',
        product_name: 'Kamera Belakang iPhone 15 Wide',
        qty: 1,
        unit_price: 890000,
        buy_price: 680000,
        subtotal: 890000
      }
    ]
  }
];

export const INITIAL_RMAS = [
  {
    id: 'rma-1',
    rma_code: 'RMA-202612-001',
    order_code: '#FWP-20261202-1030',
    customer_name: 'Budi Santoso',
    product_name: 'Flexibel Charger Oppo A60 Board',
    issue_desc: 'Jalur mic tidak terbaca saat pengujian sebelum pasang lem',
    status: 'Menunggu Pemeriksaan',
    created_at: '2026-12-03T06:15:00Z'
  }
];

export const INITIAL_SETTINGS = {
  store_name: 'FW Parts',
  tagline: 'Solusi Lengkap Kebutuhan Sparepart HP Anda',
  whatsapp: '0812-8890-1122',
  address: 'Jl. Raya Serpong No. 88, Tangerang Selatan, Banten',
  low_stock_threshold: 5
};
