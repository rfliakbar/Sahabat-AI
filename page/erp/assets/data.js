/**
 * AgriERP — Lapisan Data Terpadu
 * -------------------------------------------------
 * Menyatukan aktivitas Kasir (AgriPOS) & Gudang (AgriStock WMS)
 * ke dalam satu sumber kebenaran (single source of truth) di localStorage.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'agripos_erp_v1';
  const SCHEMA_VERSION = 4;
  const CHANNEL_NAME = 'agristock_pos_sync';

  /* ------------------------------------------------------------------ */
  /* Utilitas                                                            */
  /* ------------------------------------------------------------------ */
  const pad = (n) => String(n).padStart(2, '0');

  /* ------------------------------------------------------------------ */
  /* Waktu Indonesia Barat (WIB / UTC+7)                                 */
  /* ------------------------------------------------------------------ */
  const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
  const HOUR_MS = 60 * 60 * 1000;
  const DAY_MS = 24 * HOUR_MS;

  // Geser instan ke "jam dinding" WIB lalu baca lewat getter UTC.
  const wibParts = (value) => {
    const d = value instanceof Date ? value : new Date(value);
    const shifted = new Date(d.getTime() + WIB_OFFSET_MS);
    return {
      y: shifted.getUTCFullYear(),
      m: shifted.getUTCMonth() + 1,
      d: shifted.getUTCDate(),
      h: shifted.getUTCHours(),
      min: shifted.getUTCMinutes(),
      dow: shifted.getUTCDay()
    };
  };

  // Buat instan dari komponen tanggal/jam WIB.
  const wibDate = (y, m, d, h = 0, min = 0, s = 0, ms = 0) =>
    new Date(Date.UTC(y, m - 1, d, h, min, s, ms) - WIB_OFFSET_MS);

  const wibDateKey = (value) => {
    const p = wibParts(value);
    return `${p.y}-${pad(p.m)}-${pad(p.d)}`;
  };
  const wibMonthKey = (value) => {
    const p = wibParts(value);
    return `${p.y}-${pad(p.m)}`;
  };
  const wibYearKey = (value) => String(wibParts(value).y);
  const wibHour = (value) => wibParts(value).h;

  const wibDateFromKey = (key, end = false) => {
    const parts = String(key || '').split('-').map(Number);
    if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
    const [y, m, d] = parts;
    return end ? wibDate(y, m, d, 23, 59, 59, 999) : wibDate(y, m, d, 0, 0, 0, 0);
  };

  const dateKey = wibDateKey;
  const monthKey = wibMonthKey;
  const rupiah = (n) =>
    'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID');

  const rupiahShort = (n) => {
    n = Number(n) || 0;
    if (Math.abs(n) >= 1e9) return 'Rp ' + (n / 1e9).toFixed(1).replace('.', ',') + ' M';
    if (Math.abs(n) >= 1e6) return 'Rp ' + (n / 1e6).toFixed(1).replace('.', ',') + ' jt';
    if (Math.abs(n) >= 1e3) return 'Rp ' + Math.round(n / 1e3) + ' rb';
    return 'Rp ' + n;
  };

  const num = (n) => (Number(n) || 0).toLocaleString('id-ID');

  // RNG deterministik agar data demo konsisten antar reload
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const PRODUCTS = [
    /* DUMMY-CATALOG:START digenerate scripts/generate-dummy-catalog.mjs, 100 produk (20 per kategori) */
    { id: 'PRD-2001', sku: 'PST-01', name: "Pestisida Nabati Neem Oil 500 ml", category: 'Produk Pertanian', price: 52000, cost: 37400, unit: 'botol', image: '/assets/products/category-pst.svg', shelfMax: 18, shelfMin: 5 },
    { id: 'PRD-2002', sku: 'PST-02', name: "Herbisida Glifosat 480 SL 1 L", category: 'Produk Pertanian', price: 61000, cost: 43900, unit: 'botol', image: '/assets/products/category-pst.svg', shelfMax: 19, shelfMin: 5 },
    { id: 'PRD-2003', sku: 'PST-03', name: "Insektisida Abamektin 100 ml", category: 'Produk Pertanian', price: 39000, cost: 28100, unit: 'botol', image: '/assets/products/category-pst.svg', shelfMax: 20, shelfMin: 5 },
    { id: 'PRD-2004', sku: 'PST-04', name: "Fungisida Mankozeb 500 g", category: 'Produk Pertanian', price: 45000, cost: 32400, unit: 'pak', image: '/assets/products/category-pst.svg', shelfMax: 21, shelfMin: 5 },
    { id: 'PRD-2005', sku: 'PST-05', name: "Fungisida Tembaga 250 g", category: 'Produk Pertanian', price: 42000, cost: 30200, unit: 'pak', image: '/assets/products/category-pst.svg', shelfMax: 22, shelfMin: 6 },
    { id: 'PRD-2006', sku: 'PST-06', name: "Rodentisida Umpan Tikus 100 g", category: 'Produk Pertanian', price: 18000, cost: 13000, unit: 'pak', image: '/assets/products/category-pst.svg', shelfMax: 23, shelfMin: 6 },
    { id: 'PRD-2007', sku: 'PST-07', name: "Moluskisida Pengendali Keong 250 g", category: 'Produk Pertanian', price: 17000, cost: 12200, unit: 'pak', image: '/assets/products/category-pst.svg', shelfMax: 24, shelfMin: 6 },
    { id: 'PRD-2008', sku: 'PST-08', name: "Pestisida Nabati Serai Wangi 500 ml", category: 'Produk Pertanian', price: 36000, cost: 25900, unit: 'botol', image: '/assets/products/category-pst.svg', shelfMax: 25, shelfMin: 6 },
    { id: 'PRD-2009', sku: 'PST-09', name: "Perangkap Lalat Buah 10 pcs", category: 'Produk Pertanian', price: 25000, cost: 18000, unit: 'pak', image: '/assets/products/category-pst.svg', shelfMax: 26, shelfMin: 7 },
    { id: 'PRD-2010', sku: 'PST-10', name: "Perekat Perata Tanaman 100 ml", category: 'Produk Pertanian', price: 22000, cost: 15800, unit: 'botol', image: '/assets/products/category-pst.svg', shelfMax: 12, shelfMin: 3 },
    { id: 'PRD-2011', sku: 'PPK-01', name: "Pupuk Urea 50 kg", category: 'Pupuk', price: 185000, cost: 133200, unit: 'karung', image: '/assets/products/category-ppk.svg', shelfMax: 13, shelfMin: 3 },
    { id: 'PRD-2012', sku: 'PPK-02', name: "Pupuk NPK 16-16-16 1 kg", category: 'Pupuk', price: 25000, cost: 18000, unit: 'pak', image: '/assets/products/category-ppk.svg', shelfMax: 14, shelfMin: 4 },
    { id: 'PRD-2013', sku: 'PPK-03', name: "Pupuk SP-36 50 kg", category: 'Pupuk', price: 195000, cost: 140400, unit: 'karung', image: '/assets/products/category-ppk.svg', shelfMax: 15, shelfMin: 4 },
    { id: 'PRD-2014', sku: 'PPK-04', name: "Pupuk KCL 50 kg", category: 'Pupuk', price: 285000, cost: 205200, unit: 'karung', image: '/assets/products/category-ppk.svg', shelfMax: 16, shelfMin: 4 },
    { id: 'PRD-2015', sku: 'PPK-05', name: "Pupuk ZA 50 kg", category: 'Pupuk', price: 165000, cost: 118800, unit: 'karung', image: '/assets/products/category-ppk.svg', shelfMax: 17, shelfMin: 4 },
    { id: 'PRD-2016', sku: 'PPK-06', name: "Pupuk Kompos Organik 10 kg", category: 'Pupuk', price: 38000, cost: 27400, unit: 'karung', image: '/assets/products/category-ppk.svg', shelfMax: 18, shelfMin: 5 },
    { id: 'PRD-2017', sku: 'PPK-07', name: "Pupuk Kandang Fermentasi 20 kg", category: 'Pupuk', price: 48000, cost: 34600, unit: 'karung', image: '/assets/products/category-ppk.svg', shelfMax: 19, shelfMin: 5 },
    { id: 'PRD-2018', sku: 'PPK-08', name: "Pupuk Dolomit 25 kg", category: 'Pupuk', price: 68000, cost: 49000, unit: 'karung', image: '/assets/products/category-ppk.svg', shelfMax: 20, shelfMin: 5 },
    { id: 'PRD-2019', sku: 'PPK-09', name: "Pupuk Cair Organik 1 L", category: 'Pupuk', price: 30000, cost: 21600, unit: 'botol', image: '/assets/products/category-ppk.svg', shelfMax: 21, shelfMin: 5 },
    { id: 'PRD-2020', sku: 'PPK-10', name: "Pupuk MKP 1 kg", category: 'Pupuk', price: 62000, cost: 44600, unit: 'pak', image: '/assets/products/category-ppk.svg', shelfMax: 22, shelfMin: 6 },
    { id: 'PRD-2021', sku: 'BNH-01', name: "Benih Padi Inpari 32 5 kg", category: 'Benih dan Bibit', price: 78000, cost: 56200, unit: 'pak', image: '/assets/products/category-bnh.svg', shelfMax: 23, shelfMin: 6 },
    { id: 'PRD-2022', sku: 'BNH-02', name: "Benih Jagung Hibrida 1 kg", category: 'Benih dan Bibit', price: 65000, cost: 46800, unit: 'pak', image: '/assets/products/category-bnh.svg', shelfMax: 24, shelfMin: 6 },
    { id: 'PRD-2023', sku: 'BNH-03', name: "Benih Cabai Rawit 100 g", category: 'Benih dan Bibit', price: 48000, cost: 34600, unit: 'pak', image: '/assets/products/category-bnh.svg', shelfMax: 25, shelfMin: 6 },
    { id: 'PRD-2024', sku: 'BNH-04', name: "Benih Tomat Servo F1 50 g", category: 'Benih dan Bibit', price: 39000, cost: 28100, unit: 'pak', image: '/assets/products/category-bnh.svg', shelfMax: 26, shelfMin: 7 },
    { id: 'PRD-2025', sku: 'BNH-05', name: "Benih Terong Ungu 50 g", category: 'Benih dan Bibit', price: 28000, cost: 20200, unit: 'pak', image: '/assets/products/category-bnh.svg', shelfMax: 12, shelfMin: 3 },
    { id: 'PRD-2026', sku: 'BNH-06', name: "Benih Mentimun 100 g", category: 'Benih dan Bibit', price: 34000, cost: 24500, unit: 'pak', image: '/assets/products/category-bnh.svg', shelfMax: 13, shelfMin: 3 },
    { id: 'PRD-2027', sku: 'BNH-07', name: "Benih Kangkung 250 g", category: 'Benih dan Bibit', price: 22000, cost: 15800, unit: 'pak', image: '/assets/products/category-bnh.svg', shelfMax: 14, shelfMin: 4 },
    { id: 'PRD-2028', sku: 'BNH-08', name: "Benih Bayam Hijau 100 g", category: 'Benih dan Bibit', price: 18000, cost: 13000, unit: 'pak', image: '/assets/products/category-bnh.svg', shelfMax: 15, shelfMin: 4 },
    { id: 'PRD-2029', sku: 'BNH-09', name: "Bibit Jeruk Siam", category: 'Benih dan Bibit', price: 35000, cost: 25200, unit: 'batang', image: '/assets/products/category-bnh.svg', shelfMax: 16, shelfMin: 4 },
    { id: 'PRD-2030', sku: 'BNH-10', name: "Bibit Alpukat Mentega", category: 'Benih dan Bibit', price: 55000, cost: 39600, unit: 'batang', image: '/assets/products/category-bnh.svg', shelfMax: 17, shelfMin: 4 },
    { id: 'PRD-2031', sku: 'ALT-01', name: "Cangkul Baja Gagang Kayu", category: 'Peralatan Pertanian', price: 98000, cost: 70600, unit: 'unit', image: '/assets/products/category-alt.svg', shelfMax: 18, shelfMin: 5 },
    { id: 'PRD-2032', sku: 'ALT-02', name: "Sprayer Manual 16 L", category: 'Peralatan Pertanian', price: 165000, cost: 118800, unit: 'unit', image: '/assets/products/category-alt.svg', shelfMax: 19, shelfMin: 5 },
    { id: 'PRD-2033', sku: 'ALT-03', name: "Sprayer Elektrik 16 L", category: 'Peralatan Pertanian', price: 485000, cost: 349200, unit: 'unit', image: '/assets/products/category-alt.svg', shelfMax: 20, shelfMin: 5 },
    { id: 'PRD-2034', sku: 'ALT-04', name: "Pompa Air Irigasi 1 PK", category: 'Peralatan Pertanian', price: 1250000, cost: 900000, unit: 'unit', image: '/assets/products/category-alt.svg', shelfMax: 21, shelfMin: 5 },
    { id: 'PRD-2035', sku: 'ALT-05', name: "Arit Baja Tajam", category: 'Peralatan Pertanian', price: 58000, cost: 41800, unit: 'unit', image: '/assets/products/category-alt.svg', shelfMax: 22, shelfMin: 6 },
    { id: 'PRD-2036', sku: 'ALT-06', name: "Parang Kebun 40 cm", category: 'Peralatan Pertanian', price: 85000, cost: 61200, unit: 'unit', image: '/assets/products/category-alt.svg', shelfMax: 23, shelfMin: 6 },
    { id: 'PRD-2037', sku: 'ALT-07', name: "Sekop Tanah Baja", category: 'Peralatan Pertanian', price: 78000, cost: 56200, unit: 'unit', image: '/assets/products/category-alt.svg', shelfMax: 24, shelfMin: 6 },
    { id: 'PRD-2038', sku: 'ALT-08', name: "Garpu Pengolah Tanah", category: 'Peralatan Pertanian', price: 72000, cost: 51800, unit: 'unit', image: '/assets/products/category-alt.svg', shelfMax: 25, shelfMin: 6 },
    { id: 'PRD-2039', sku: 'ALT-09', name: "Gembor Siram 10 L", category: 'Peralatan Pertanian', price: 45000, cost: 32400, unit: 'unit', image: '/assets/products/category-alt.svg', shelfMax: 26, shelfMin: 7 },
    { id: 'PRD-2040', sku: 'ALT-10', name: "Mesin Pemotong Rumput", category: 'Peralatan Pertanian', price: 875000, cost: 630000, unit: 'unit', image: '/assets/products/category-alt.svg', shelfMax: 12, shelfMin: 3 },
    { id: 'PRD-2041', sku: 'PLK-01', name: "Selang Irigasi 1 inch 50 m", category: 'Perlengkapan Pertanian', price: 215000, cost: 154800, unit: 'roll', image: '/assets/products/category-plk.svg', shelfMax: 13, shelfMin: 3 },
    { id: 'PRD-2042', sku: 'PLK-02', name: "Mulsa Plastik Hitam Perak 80 cm", category: 'Perlengkapan Pertanian', price: 225000, cost: 162000, unit: 'roll', image: '/assets/products/category-plk.svg', shelfMax: 14, shelfMin: 4 },
    { id: 'PRD-2043', sku: 'PLK-03', name: "Terpal Plastik 3 x 4 m", category: 'Perlengkapan Pertanian', price: 118000, cost: 85000, unit: 'lembar', image: '/assets/products/category-plk.svg', shelfMax: 15, shelfMin: 4 },
    { id: 'PRD-2044', sku: 'PLK-04', name: "Tali Rafia 1 kg", category: 'Perlengkapan Pertanian', price: 26000, cost: 18700, unit: 'gulung', image: '/assets/products/category-plk.svg', shelfMax: 16, shelfMin: 4 },
    { id: 'PRD-2045', sku: 'PLK-05', name: "Polybag Tanaman 20 x 20 cm", category: 'Perlengkapan Pertanian', price: 18000, cost: 13000, unit: 'pak', image: '/assets/products/category-plk.svg', shelfMax: 17, shelfMin: 4 },
    { id: 'PRD-2046', sku: 'PLK-06', name: "Tray Semai 105 Lubang", category: 'Perlengkapan Pertanian', price: 22000, cost: 15800, unit: 'pcs', image: '/assets/products/category-plk.svg', shelfMax: 18, shelfMin: 5 },
    { id: 'PRD-2047', sku: 'PLK-07', name: "Jaring Pelindung Tanaman 2 x 10 m", category: 'Perlengkapan Pertanian', price: 98000, cost: 70600, unit: 'roll', image: '/assets/products/category-plk.svg', shelfMax: 19, shelfMin: 5 },
    { id: 'PRD-2048', sku: 'PLK-08', name: "Gunting Pangkas Tanaman", category: 'Perlengkapan Pertanian', price: 42000, cost: 30200, unit: 'unit', image: '/assets/products/category-plk.svg', shelfMax: 20, shelfMin: 5 },
    { id: 'PRD-2049', sku: 'PLK-09', name: "Pot Plastik Tanaman 30 cm", category: 'Perlengkapan Pertanian', price: 15000, cost: 10800, unit: 'pcs', image: '/assets/products/category-plk.svg', shelfMax: 21, shelfMin: 5 },
    { id: 'PRD-2050', sku: 'PLK-10', name: "Ajir Bambu Tanaman 1 m", category: 'Perlengkapan Pertanian', price: 12000, cost: 8600, unit: 'ikat', image: '/assets/products/category-plk.svg', shelfMax: 22, shelfMin: 6 },
    { id: 'PRD-2051', sku: 'IKN-01', name: "Pelet Ikan Lele Protein 30% 1 kg", category: 'Produk Perikanan', price: 14500, cost: 10400, unit: 'pak', image: '/assets/products/category-ikn.svg', shelfMax: 23, shelfMin: 6 },
    { id: 'PRD-2052', sku: 'IKN-02', name: "Pelet Ikan Nila 1 kg", category: 'Produk Perikanan', price: 13500, cost: 9700, unit: 'pak', image: '/assets/products/category-ikn.svg', shelfMax: 24, shelfMin: 6 },
    { id: 'PRD-2053', sku: 'IKN-03', name: "Pakan Ikan Gurame 1 kg", category: 'Produk Perikanan', price: 16000, cost: 11500, unit: 'pak', image: '/assets/products/category-ikn.svg', shelfMax: 25, shelfMin: 6 },
    { id: 'PRD-2054', sku: 'IKN-04', name: "Pakan Ikan Mas 1 kg", category: 'Produk Perikanan', price: 14000, cost: 10100, unit: 'pak', image: '/assets/products/category-ikn.svg', shelfMax: 26, shelfMin: 7 },
    { id: 'PRD-2055', sku: 'IKN-05', name: "Pelet Apung Ikan 5 kg", category: 'Produk Perikanan', price: 72000, cost: 51800, unit: 'karung', image: '/assets/products/category-ikn.svg', shelfMax: 12, shelfMin: 3 },
    { id: 'PRD-2056', sku: 'IKN-06', name: "Pelet Tenggelam Ikan 5 kg", category: 'Produk Perikanan', price: 65000, cost: 46800, unit: 'karung', image: '/assets/products/category-ikn.svg', shelfMax: 13, shelfMin: 3 },
    { id: 'PRD-2057', sku: 'IKN-07', name: "Pakan Benih Ikan Starter 500 g", category: 'Produk Perikanan', price: 18000, cost: 13000, unit: 'pak', image: '/assets/products/category-ikn.svg', shelfMax: 14, shelfMin: 4 },
    { id: 'PRD-2058', sku: 'IKN-08', name: "Probiotik Kolam Ikan 1 L", category: 'Produk Perikanan', price: 48000, cost: 34600, unit: 'botol', image: '/assets/products/category-ikn.svg', shelfMax: 15, shelfMin: 4 },
    { id: 'PRD-2059', sku: 'IKN-09', name: "Vitamin Ikan 100 ml", category: 'Produk Perikanan', price: 26000, cost: 18700, unit: 'botol', image: '/assets/products/category-ikn.svg', shelfMax: 16, shelfMin: 4 },
    { id: 'PRD-2060', sku: 'IKN-10', name: "Kapur Dolomit Kolam 5 kg", category: 'Produk Perikanan', price: 25000, cost: 18000, unit: 'pak', image: '/assets/products/category-ikn.svg', shelfMax: 17, shelfMin: 4 },
    { id: 'PRD-2061', sku: 'TRN-01', name: "Pur Ayam Pedaging Starter 50 kg", category: 'Produk Peternakan', price: 425000, cost: 306000, unit: 'karung', image: '/assets/products/category-trn.svg', shelfMax: 18, shelfMin: 5 },
    { id: 'PRD-2062', sku: 'TRN-02', name: "Pur Ayam Pedaging Finisher 50 kg", category: 'Produk Peternakan', price: 410000, cost: 295200, unit: 'karung', image: '/assets/products/category-trn.svg', shelfMax: 19, shelfMin: 5 },
    { id: 'PRD-2063', sku: 'TRN-03', name: "Pur Ayam Petelur 50 kg", category: 'Produk Peternakan', price: 395000, cost: 284400, unit: 'karung', image: '/assets/products/category-trn.svg', shelfMax: 20, shelfMin: 5 },
    { id: 'PRD-2064', sku: 'TRN-04', name: "Pur Bebek Petelur 50 kg", category: 'Produk Peternakan', price: 385000, cost: 277200, unit: 'karung', image: '/assets/products/category-trn.svg', shelfMax: 21, shelfMin: 5 },
    { id: 'PRD-2065', sku: 'TRN-05', name: "Pakan Konsentrat Sapi 25 kg", category: 'Produk Peternakan', price: 185000, cost: 133200, unit: 'karung', image: '/assets/products/category-trn.svg', shelfMax: 22, shelfMin: 6 },
    { id: 'PRD-2066', sku: 'TRN-06', name: "Pakan Kambing Fermentasi 20 kg", category: 'Produk Peternakan', price: 68000, cost: 49000, unit: 'karung', image: '/assets/products/category-trn.svg', shelfMax: 23, shelfMin: 6 },
    { id: 'PRD-2067', sku: 'TRN-07', name: "Pakan Burung Puyuh 25 kg", category: 'Produk Peternakan', price: 195000, cost: 140400, unit: 'karung', image: '/assets/products/category-trn.svg', shelfMax: 24, shelfMin: 6 },
    { id: 'PRD-2068', sku: 'TRN-08', name: "Dedak Halus 25 kg", category: 'Produk Peternakan', price: 95000, cost: 68400, unit: 'karung', image: '/assets/products/category-trn.svg', shelfMax: 25, shelfMin: 6 },
    { id: 'PRD-2069', sku: 'TRN-09', name: "Jagung Giling Pakan Ternak 25 kg", category: 'Produk Peternakan', price: 135000, cost: 97200, unit: 'karung', image: '/assets/products/category-trn.svg', shelfMax: 26, shelfMin: 7 },
    { id: 'PRD-2070', sku: 'TRN-10', name: "Mineral Blok Ternak 2 kg", category: 'Produk Peternakan', price: 32000, cost: 23000, unit: 'pcs', image: '/assets/products/category-trn.svg', shelfMax: 12, shelfMin: 3 },
    { id: 'PRD-2071', sku: 'PET-01', name: "Makanan Kucing Adult Tuna 1 kg", category: 'Produk Hewan Peliharaan', price: 38000, cost: 27400, unit: 'pak', image: '/assets/products/category-pet.svg', shelfMax: 13, shelfMin: 3 },
    { id: 'PRD-2072', sku: 'PET-02', name: "Makanan Kucing Kitten 1 kg", category: 'Produk Hewan Peliharaan', price: 42000, cost: 30200, unit: 'pak', image: '/assets/products/category-pet.svg', shelfMax: 14, shelfMin: 4 },
    { id: 'PRD-2073', sku: 'PET-03', name: "Makanan Kucing Adult Chicken 1 kg", category: 'Produk Hewan Peliharaan', price: 39000, cost: 28100, unit: 'pak', image: '/assets/products/category-pet.svg', shelfMax: 15, shelfMin: 4 },
    { id: 'PRD-2074', sku: 'PET-04', name: "Makanan Anjing Adult 1 kg", category: 'Produk Hewan Peliharaan', price: 45000, cost: 32400, unit: 'pak', image: '/assets/products/category-pet.svg', shelfMax: 16, shelfMin: 4 },
    { id: 'PRD-2075', sku: 'PET-05', name: "Makanan Anjing Puppy 1 kg", category: 'Produk Hewan Peliharaan', price: 48000, cost: 34600, unit: 'pak', image: '/assets/products/category-pet.svg', shelfMax: 17, shelfMin: 4 },
    { id: 'PRD-2076', sku: 'PET-06', name: "Pasir Kucing Bentonite 5 L", category: 'Produk Hewan Peliharaan', price: 32000, cost: 23000, unit: 'pak', image: '/assets/products/category-pet.svg', shelfMax: 18, shelfMin: 5 },
    { id: 'PRD-2077', sku: 'PET-07', name: "Pasir Kucing Wangi 10 L", category: 'Produk Hewan Peliharaan', price: 58000, cost: 41800, unit: 'pak', image: '/assets/products/category-pet.svg', shelfMax: 19, shelfMin: 5 },
    { id: 'PRD-2078', sku: 'PET-08', name: "Snack Kucing Tuna 60 g", category: 'Produk Hewan Peliharaan', price: 18000, cost: 13000, unit: 'pak', image: '/assets/products/category-pet.svg', shelfMax: 20, shelfMin: 5 },
    { id: 'PRD-2079', sku: 'PET-09', name: "Shampoo Kucing 250 ml", category: 'Produk Hewan Peliharaan', price: 28000, cost: 20200, unit: 'botol', image: '/assets/products/category-pet.svg', shelfMax: 21, shelfMin: 5 },
    { id: 'PRD-2080', sku: 'PET-10', name: "Vitamin Kucing 30 tablet", category: 'Produk Hewan Peliharaan', price: 35000, cost: 25200, unit: 'botol', image: '/assets/products/category-pet.svg', shelfMax: 22, shelfMin: 6 },
  /* DUMMY-CATALOG:END */];

  const CASHIERS = ['Rina', 'Bagus', 'Sari'];
  const PAYMENTS = [
    { id: 'cash', label: 'Tunai', weight: 0.38, fee: 0 },
    { id: 'qris', label: 'QRIS', weight: 0.34, fee: 0.007 },
    { id: 'transfer', label: 'Transfer Bank', weight: 0.20, fee: 0 },
    { id: 'card', label: 'Kartu Debit/Kredit', weight: 0.08, fee: 0.02 }
  ];

  const OPS_TEMPLATE = [
    { name: 'Gaji Karyawan', amount: 4500000 },
    { name: 'Sewa Toko & Gudang', amount: 2000000 },
    { name: 'Listrik & Air', amount: 620000 },
    { name: 'Transport & Distribusi', amount: 480000 },
    { name: 'Pemasaran & Promosi', amount: 350000 },
    { name: 'Perawatan & Lain-lain', amount: 260000 }
  ];

  function pickPayment(rnd) {
    let r = rnd(), acc = 0;
    for (const p of PAYMENTS) { acc += p.weight; if (r <= acc) return p; }
    return PAYMENTS[0];
  }

  function seasonality(d) {
    const m = d.getMonth(); // 0..11
    // Musim tanam: Mar–Apr & Sep–Okt (permintaan benih/pupuk naik)
    const planting = (m === 2 || m === 3) ? 1.55 : (m === 8 || m === 9) ? 1.45 : 1;
    const panen = (m === 4 || m === 5 || m === 10 || m === 11) ? 1.25 : 1; // hasil tani
    const dow = d.getDay();
    const weekend = (dow === 0 || dow === 6) ? 1.18 : 1;
    return planting * panen * weekend;
  }

  /* ------------------------------------------------------------------ */
  /* Seeding data demo                                                   */
  /* ------------------------------------------------------------------ */
  function seed() {
    const rnd = mulberry32(20261117);
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - 11, 1);

    const products = PRODUCTS.map((p) => ({
      ...p,
      warehouseStock: 40 + Math.floor(rnd() * 120),
      shelfCurrent: Math.max(p.shelfMin - 1, Math.floor(rnd() * p.shelfMax))
    }));

    const sales = [];
    const purchases = [];
    const expenses = [];
    const stockMoves = [];
    const soldSkus = new Set();
    let invoiceSeq = 1;

    const cursor = new Date(start);
    const dayMs = 86400000;

    while (cursor <= now) {
      const dayFactor = seasonality(cursor);
      const trend = 1 + (cursor - start) / (dayMs * 620); // pertumbuhan bisnis bertahap
      const isClosed = cursor.getDay() === 1 ? false : true; // tutup tiap Senin (variasi realistis)

      if (isClosed) {
        const txs = Math.max(2, Math.round((5 + rnd() * 6) * dayFactor * trend));
        for (let t = 0; t < txs; t++) {
          const hour = 8 + Math.floor(rnd() * 9);
          const minute = Math.floor(rnd() * 60);
          const ts = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate(), hour, minute, Math.floor(rnd() * 60));

          const lineCount = 1 + Math.floor(rnd() * 3);
          const chosen = new Set();
          const items = [];
          for (let l = 0; l < lineCount; l++) {
            let p = products[Math.floor(rnd() * products.length)];
            // Jaminan cakupan: produk yang belum pernah terjual diprioritaskan berkala.
            if (l === 0 && invoiceSeq % 12 === 0) {
              const unsold = products.find((x) => !soldSkus.has(x.sku));
              if (unsold) p = unsold;
            }
            if (chosen.has(p.sku)) continue;
            chosen.add(p.sku);
            soldSkus.add(p.sku);
            const bulky = /Pupuk|Hasil Tani/.test(p.category);
            const qty = bulky ? 1 + Math.floor(rnd() * 6) : 1 + Math.floor(rnd() * 4);
            items.push({ sku: p.sku, name: p.name, category: p.category, qty, price: p.price, cost: p.cost });
          }
          if (!items.length) continue;

          const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
          const discountPct = rnd() < 0.22 ? (rnd() < 0.6 ? 5 : 10) : 0;
          const discount = Math.round((subtotal * discountPct) / 100);
          const after = subtotal - discount;
          const tax = Math.round(after * 0.11);
          const total = after + tax;
          const isOnline = rnd() < 0.3;
          const onlinePayments = PAYMENTS.filter((x) => x.id !== 'cash');
          const pay = isOnline ? onlinePayments[Math.floor(rnd() * onlinePayments.length)] : pickPayment(rnd);
          const hpp = items.reduce((s, i) => s + i.cost * i.qty, 0);

          sales.push({
            id: 'SLS-' + String(invoiceSeq).padStart(5, '0'),
            invoice: 'INV/' + ts.getFullYear() + pad(ts.getMonth() + 1) + '/' + String(invoiceSeq).padStart(4, '0'),
            ts: ts.toISOString(),
            items, subtotal, discount, discountPct, tax, total, hpp,
            payment: pay.id, paymentLabel: pay.label, paymentFee: Math.round(total * pay.fee),
            cashier: isOnline ? 'Online' : CASHIERS[Math.floor(rnd() * CASHIERS.length)],
            channel: isOnline ? 'online' : 'offline'
          });
          invoiceSeq++;
        }
      }

      // Restock gudang: setiap ±10 hari per produk prioritas
      if (rnd() < 0.16) {
        const p = products[Math.floor(rnd() * products.length)];
        const qty = 20 + Math.floor(rnd() * 60);
        stockMoves.push({
          id: 'SM-' + stockMoves.length,
          ts: new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate(), 7, 15).toISOString(),
          sku: p.sku, name: p.name, type: 'IN', qty,
          note: 'Penerimaan barang dari supplier',
          by: 'Gudang'
        });
        const purchaseCost = qty * p.cost;
        purchases.push({
          id: 'PO-' + String(purchases.length + 1).padStart(4, '0'),
          ts: new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate(), 7, 15).toISOString(),
          sku: p.sku, name: p.name, qty, unitCost: p.cost, total: purchaseCost
        });
      }

      cursor.setDate(cursor.getDate() + 1);
    }

    // Biaya operasional bulanan selama periode data
    const mc = new Date(start.getFullYear(), start.getMonth(), 1);
    while (mc <= now) {
      OPS_TEMPLATE.forEach((o) => {
        const jitter = 0.9 + rnd() * 0.22;
        expenses.push({
          id: 'EXP-' + expenses.length,
          ts: new Date(mc.getFullYear(), mc.getMonth(), 3, 10, 0).toISOString(),
          name: o.name,
          amount: Math.round((o.amount * jitter) / 1000) * 1000,
          category: 'Operasional'
        });
      });
      mc.setMonth(mc.getMonth() + 1);
    }

    return {
      version: SCHEMA_VERSION,
      createdAt: new Date().toISOString(),
      products,
      sales,
      purchases,
      expenses,
      stockMoves,
      settings: {
        storeName: 'Toko Saprotan & Hasil Tani Sejahtera',
        taxPct: 11,
        aiProvider: 'local',
        aiEndpoint: 'https://api.openai.com/v1/chat/completions',
        aiModel: 'gpt-4o-mini',
        aiKey: '',
        lastSyncAt: null,
        lastKasirSync: null,
        lastGudangSync: null,
        lastCatalogSync: null
      },
      liveLog: [
        { ts: new Date().toISOString(), source: 'Sistem', message: 'ERP Agri terhubung dengan Kasir (AgriPOS) dan Gudang (AgriStock).' }
      ]
    };
  }

  /* ------------------------------------------------------------------ */
  /* Penyimpanan                                                         */
  /* ------------------------------------------------------------------ */
  let db = null;

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === SCHEMA_VERSION && Array.isArray(parsed.sales)) {
          db = parsed;
          syncExternalSources();
          return db;
        }
      }
    } catch (e) {
      console.warn('[AgriERP] Gagal membaca penyimpanan, membuat data baru.', e);
    }
    db = seed();
    save();
    syncExternalSources();
    return db;
  }

  /* Menarik aktivitas Kasir/Gudang yang tersimpan saat ERP tidak terbuka */
  function syncExternalSources() {
    // 1. Antrean transaksi kasir
    try {
      const KEY = 'agripos_pending_sales';
      const queue = JSON.parse(localStorage.getItem(KEY) || '[]');
      if (Array.isArray(queue) && queue.length) {
        queue.forEach((p) => recordExternalSale(p, true));
        localStorage.removeItem(KEY);
      }
    } catch (e) { /* ignore */ }

    // 2. Snapshot stok terakhir dari gudang
    try {
      const snap = JSON.parse(localStorage.getItem('agripos_catalog_snapshot') || 'null');
      if (snap && Array.isArray(snap.products)) {
        const d = get();
        if (!d.settings.lastCatalogSync || snap.ts > d.settings.lastCatalogSync) {
          snap.products.forEach((p) => {
            const local = d.products.find((x) => x.sku === p.sku);
            if (!local) return;
            if (typeof p.availableStock === 'number') local.warehouseStock = p.availableStock;
            if (typeof p.shelfStock === 'number') local.shelfCurrent = p.shelfStock;
            if (typeof p.price === 'number') local.price = p.price;
          });
          d.settings.lastCatalogSync = snap.ts;
          d.settings.lastGudangSync = new Date().toISOString();
          d.settings.lastSyncAt = d.settings.lastGudangSync;
          save();
        }
      }
    } catch (e) { /* ignore */ }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (e) {
      console.warn('[AgriERP] Penyimpanan penuh / gagal menyimpan.', e);
    }
  }

  function reset() {
    localStorage.removeItem(STORAGE_KEY);
    db = seed();
    save();
    return db;
  }

  function get() { return db || load(); }

  function log(source, message) {
    const d = get();
    d.liveLog.unshift({ ts: new Date().toISOString(), source, message });
    d.liveLog = d.liveLog.slice(0, 120);
  }

  /* ------------------------------------------------------------------ */
  /* Filter periode                                                      */
  /* ------------------------------------------------------------------ */
  function parseWibDate(str) {
    return wibDateFromKey(str);
  }

  // Granularitas otomatis mengikuti panjang rentang.
  function autoGranularity(start, end) {
    if (!start || !end) return 'day';
    const days = Math.round((end.getTime() - start.getTime()) / DAY_MS);
    if (days <= 0) return 'hour';
    if (days <= 62) return 'day';
    return 'month';
  }

  function periodRange(preset, granularity, opts = {}) {
    const nowParts = wibParts(new Date());
    const todayStart = wibDate(nowParts.y, nowParts.m, nowParts.d, 0, 0, 0, 0);
    const todayEnd = wibDate(nowParts.y, nowParts.m, nowParts.d, 23, 59, 59, 999);
    const fmtFull = (d) => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });
    let start = todayStart;
    let end = todayEnd;
    let label = 'Hari ini';
    let gran = 'hour';

    switch (preset) {
      case 'day':
      case 'today': {
        const key = opts.date && /^\d{4}-\d{2}-\d{2}$/.test(opts.date) ? opts.date : dateKey(todayStart);
        start = wibDateFromKey(key);
        end = wibDateFromKey(key, true);
        const yesterdayKey = dateKey(new Date(todayStart.getTime() - DAY_MS));
        if (key === dateKey(todayStart)) label = `Hari ini (${fmtFull(start)})`;
        else if (key === yesterdayKey) label = `Kemarin (${fmtFull(start)})`;
        else label = fmtFull(start);
        gran = 'hour';
        break;
      }
      case '7d':
        start = new Date(todayStart.getTime() - 6 * DAY_MS);
        end = todayEnd;
        label = `7 hari terakhir (${fmtFull(start)} – ${fmtFull(end)})`;
        gran = 'day';
        break;
      case 'month': {
        const [y, m] = (opts.month || monthKey(todayStart)).split('-').map(Number);
        const isCurrent = y === nowParts.y && m === nowParts.m;
        const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
        start = wibDate(y, m, 1, 0, 0, 0, 0);
        end = wibDate(y, m, lastDay, 23, 59, 59, 999);
        const monthName = start.toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
        label = isCurrent ? `Bulan ini (${monthName})` : monthName;
        gran = 'day';
        break;
      }
      case 'year': {
        const y = Number(opts.year) || nowParts.y;
        const isCurrent = y === nowParts.y;
        start = wibDate(y, 1, 1, 0, 0, 0, 0);
        end = wibDate(y, 12, 31, 23, 59, 59, 999);
        label = isCurrent ? `Tahun ini (${y})` : `Tahun ${y}`;
        gran = 'month';
        break;
      }
      case 'custom': {
        let startKey = opts.startDate;
        let endKey = opts.endDate;
        if (!wibDateFromKey(startKey)) startKey = dateKey(new Date(todayStart.getTime() - 6 * DAY_MS));
        if (!wibDateFromKey(endKey)) endKey = dateKey(todayStart);
        if (startKey > endKey) { const tmp = startKey; startKey = endKey; endKey = tmp; }
        start = wibDateFromKey(startKey);
        end = wibDateFromKey(endKey, true);
        gran = autoGranularity(start, end);
        label = startKey === endKey ? fmtFull(start) : `${fmtFull(start)} – ${fmtFull(end)}`;
        break;
      }
      default: {
        start = wibDate(nowParts.y, nowParts.m, 1, 0, 0, 0, 0);
        end = todayEnd;
        label = `Bulan ini (${start.toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' })})`;
        gran = 'day';
      }
    }

    if (granularity && granularity !== 'auto') gran = granularity;
    return { start, end, label, gran, preset };
  }

  function previousRange(range) {
    const span = range.end.getTime() - range.start.getTime();
    return {
      start: new Date(range.start.getTime() - span - 1),
      end: new Date(range.start.getTime() - 1),
      gran: range.gran
    };
  }

  const inRange = (iso, r) => {
    const t = new Date(iso).getTime();
    return t >= r.start.getTime() && t <= r.end.getTime();
  };

  function salesIn(range) {
    return get().sales.filter((s) => inRange(s.ts, range));
  }

  function expensesIn(range) {
    return get().expenses.filter((e) => inRange(e.ts, range));
  }

  function purchasesIn(range) {
    return get().purchases.filter((p) => inRange(p.ts, range));
  }

  function stockMovesIn(range) {
    return get().stockMoves.filter((m) => inRange(m.ts, range));
  }

  /* ------------------------------------------------------------------ */
  /* Agregasi                                                            */
  /* ------------------------------------------------------------------ */
  function summarize(sales, expenses) {
    const revenue = sales.reduce((s, x) => s + x.total, 0);
    const gross = sales.reduce((s, x) => s + (x.subtotal - x.discount - x.hpp), 0);
    const hpp = sales.reduce((s, x) => s + x.hpp, 0);
    const discount = sales.reduce((s, x) => s + x.discount, 0);
    const tax = sales.reduce((s, x) => s + x.tax, 0);
    const fees = sales.reduce((s, x) => s + (x.paymentFee || 0), 0);
    const opex = (expenses || []).reduce((s, e) => s + e.amount, 0);
    const items = sales.reduce((s, x) => s + x.items.reduce((a, i) => a + i.qty, 0), 0);
    return {
      revenue, hpp, gross, discount, tax, fees, opex,
      net: gross - fees - opex,
      transactions: sales.length,
      items,
      avgTicket: sales.length ? revenue / sales.length : 0,
      margin: revenue ? ((gross - fees) / revenue) * 100 : 0,
      unitsPerTx: sales.length ? items / sales.length : 0
    };
  }

  const weekKey = (value) => {
    const p = wibParts(value);
    const mondayOffset = (p.dow + 6) % 7;
    return dateKey(new Date(wibDate(p.y, p.m, p.d).getTime() - mondayOffset * DAY_MS));
  };

  function series(sales, range) {
    const buckets = new Map();
    const gran = range.gran || 'day';
    const labelFmt = (d, hour) =>
      gran === 'hour'
        ? `${pad(hour)}:00`
        : gran === 'month'
          ? d.toLocaleDateString('id-ID', { month: 'short', year: '2-digit', timeZone: 'Asia/Jakarta' })
          : gran === 'year'
            ? String(wibParts(d).y)
            : d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', timeZone: 'Asia/Jakarta' });

    const keyFor = (value) => {
      if (gran === 'hour') return `${dateKey(value)}T${pad(wibHour(value))}`;
      if (gran === 'month') return monthKey(value);
      if (gran === 'year') return wibYearKey(value);
      if (gran === 'week') return weekKey(value);
      return dateKey(value);
    };

    sales.forEach((s) => {
      const key = keyFor(s.ts);
      const cur = buckets.get(key) || { key, revenue: 0, gross: 0, tx: 0, hpp: 0 };
      cur.revenue += s.total;
      cur.gross += s.subtotal - s.discount - s.hpp;
      cur.hpp += s.hpp;
      cur.tx += 1;
      buckets.set(key, cur);
    });

    // Isi bucket kosong (jam/hari/bulan/tahun) agar garis grafik tetap kontinu.
    const out = [];
    let cursor;
    if (gran === 'hour') {
      const p = wibParts(range.start);
      cursor = wibDate(p.y, p.m, p.d, p.h, 0, 0, 0);
    } else if (gran === 'month') {
      const p = wibParts(range.start);
      cursor = wibDate(p.y, p.m, 1, 0, 0, 0, 0);
    } else if (gran === 'year') {
      cursor = wibDate(wibParts(range.start).y, 1, 1, 0, 0, 0, 0);
    } else if (gran === 'week') {
      cursor = new Date(wibDateFromKey(weekKey(range.start)).getTime());
    } else {
      const p = wibParts(range.start);
      cursor = wibDate(p.y, p.m, p.d, 0, 0, 0, 0);
    }

    const seen = new Set();
    while (cursor <= range.end && out.length < 2000) {
      const key = keyFor(cursor);
      if (!seen.has(key)) {
        seen.add(key);
        const v = buckets.get(key) || { key, revenue: 0, gross: 0, tx: 0, hpp: 0 };
        out.push({ ...v, label: labelFmt(cursor, wibHour(cursor)) });
      }
      if (gran === 'hour') cursor = new Date(cursor.getTime() + HOUR_MS);
      else if (gran === 'month') {
        const p = wibParts(cursor);
        cursor = wibDate(p.y, p.m + 1, 1, 0, 0, 0, 0);
      } else if (gran === 'year') {
        cursor = wibDate(wibParts(cursor).y + 1, 1, 1, 0, 0, 0, 0);
      } else if (gran === 'week') cursor = new Date(cursor.getTime() + 7 * DAY_MS);
      else cursor = new Date(cursor.getTime() + DAY_MS);
    }
    return out;
  }

  function topProducts(sales, limit = 8) {
    const map = new Map();
    sales.forEach((s) =>
      s.items.forEach((i) => {
        const cur = map.get(i.sku) || { sku: i.sku, name: i.name, category: i.category, qty: 0, revenue: 0, gross: 0 };
        cur.qty += i.qty;
        cur.revenue += i.price * i.qty;
        cur.gross += (i.price - i.cost) * i.qty;
        map.set(i.sku, cur);
      })
    );
    return [...map.values()].sort((a, b) => b.revenue - a.revenue).slice(0, limit);
  }

  function categoryMix(sales) {
    const map = new Map();
    sales.forEach((s) =>
      s.items.forEach((i) => {
        const cur = map.get(i.category) || { category: i.category, revenue: 0, qty: 0 };
        cur.revenue += i.price * i.qty;
        cur.qty += i.qty;
        map.set(i.category, cur);
      })
    );
    return [...map.values()].sort((a, b) => b.revenue - a.revenue);
  }

  function paymentMix(sales) {
    const map = new Map();
    sales.forEach((s) => {
      const cur = map.get(s.payment) || { id: s.payment, label: s.paymentLabel, revenue: 0, tx: 0, fee: 0 };
      cur.revenue += s.total;
      cur.tx += 1;
      cur.fee += s.paymentFee || 0;
      map.set(s.payment, cur);
    });
    return [...map.values()].sort((a, b) => b.revenue - a.revenue);
  }

  function stockStatus() {
    const d = get();
    // Hitung penjualan 30 hari untuk velocity
    const now = new Date();
    const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);
    const recent = d.sales.filter((s) => new Date(s.ts) >= from);
    const sold = new Map();
    recent.forEach((s) => s.items.forEach((i) => sold.set(i.sku, (sold.get(i.sku) || 0) + i.qty)));

    return d.products.map((p) => {
      const qty30 = sold.get(p.sku) || 0;
      const velocity = qty30 / 30;
      const cover = velocity > 0 ? p.warehouseStock / velocity : null;
      const status =
        p.warehouseStock <= p.shelfMin * 2
          ? 'critical'
          : cover !== null && cover < 14
          ? 'warning'
          : cover !== null && cover > 120
          ? 'overstock'
          : 'healthy';
      return { ...p, qty30, velocity, cover, status, inventoryValue: p.warehouseStock * p.cost };
    });
  }

  function monthlyFinancials() {
    const d = get();
    const map = new Map();
    d.sales.forEach((s) => {
      const k = monthKey(new Date(s.ts));
      const cur = map.get(k) || { key: k, revenue: 0, hpp: 0, gross: 0, fees: 0, opex: 0, tx: 0 };
      cur.revenue += s.total;
      cur.hpp += s.hpp;
      cur.gross += s.subtotal - s.discount - s.hpp;
      cur.fees += s.paymentFee || 0;
      cur.tx += 1;
      map.set(k, cur);
    });
    d.expenses.forEach((e) => {
      const k = monthKey(new Date(e.ts));
      const cur = map.get(k) || { key: k, revenue: 0, hpp: 0, gross: 0, fees: 0, opex: 0, tx: 0 };
      cur.opex += e.amount;
      map.set(k, cur);
    });
    return [...map.values()]
      .sort((a, b) => (a.key < b.key ? -1 : 1))
      .map((m) => ({
        ...m,
        net: m.gross - m.fees - m.opex,
        label: new Date(m.key + '-01').toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })
      }));
  }

  /* ------------------------------------------------------------------ */
  /* Integrasi real-time Kasir & Gudang                                  */
  /* ------------------------------------------------------------------ */
  function recordExternalSale(payload, silent) {
    const d = get();
    if (payload.clientId && d.sales.some((s) => s.clientId === payload.clientId)) return;
    const ts = payload.timestamp ? new Date(payload.timestamp) : new Date();
    const items = (payload.items || []).map((i) => {
      const prod = d.products.find((p) => p.sku === i.sku) || {};
      return {
        sku: i.sku,
        name: i.name || prod.name || i.sku,
        category: i.category || prod.category || 'Lainnya',
        qty: Number(i.qty) || 0,
        price: Number(i.price) || prod.price || 0,
        cost: Number(i.cost) || prod.cost || 0
      };
    });
    if (!items.length) return;

    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    const total = Number(payload.total) || subtotal;
    const sale = {
      id: 'SLS-EXT-' + Date.now(),
      clientId: payload.clientId || null,
      invoice: payload.invoice || 'INV/POS/' + d.sales.length,
      ts: ts.toISOString(),
      items, subtotal, discount: 0, discountPct: 0,
      tax: Math.max(0, total - subtotal),
      total,
      hpp: items.reduce((s, i) => s + i.cost * i.qty, 0),
      payment: payload.payment || 'cash',
      paymentLabel: payload.paymentLabel || 'Tunai',
      paymentFee: 0,
      cashier: payload.cashier || 'Kasir',
      channel: 'pos'
    };
    d.sales.push(sale);

    items.forEach((i) => {
      const p = d.products.find((x) => x.sku === i.sku);
      if (p) {
        p.warehouseStock = Math.max(0, p.warehouseStock - i.qty);
        p.shelfCurrent = Math.max(0, p.shelfCurrent - i.qty);
      }
    });

    const syncAt = new Date().toISOString();
    d.settings.lastKasirSync = syncAt;
    d.settings.lastSyncAt = syncAt;
    log('Kasir', `Transaksi ${sale.invoice} tercatat — ${items.length} item, ${rupiah(total)}`);
    save();
    dispatchUpdate('sale');
    return sale;
  }

  function recordStockAdjust(sku, qty, type, note) {
    const d = get();
    const p = d.products.find((x) => x.sku === sku);
    if (!p) return;
    d.stockMoves.push({
      id: 'SM-' + Date.now(),
      ts: new Date().toISOString(),
      sku, name: p.name, type, qty: Number(qty), note: note || '',
      by: 'Gudang'
    });
    if (type === 'IN') p.warehouseStock += Number(qty);
    if (type === 'OUT') p.warehouseStock = Math.max(0, p.warehouseStock - Number(qty));
    if (type === 'ADJ') p.warehouseStock = Number(qty);
    const syncAt = new Date().toISOString();
    d.settings.lastGudangSync = syncAt;
    d.settings.lastSyncAt = syncAt;
    log('Gudang', `${type === 'IN' ? 'Barang masuk' : type === 'OUT' ? 'Barang keluar' : 'Penyesuaian stok'} ${p.name} (${qty})`);
    save();
    dispatchUpdate('stock');
  }

  function upsertProduct(product) {
    const d = get();
    const idx = d.products.findIndex((p) => p.sku === product.sku);
    if (idx >= 0) d.products[idx] = { ...d.products[idx], ...product };
    else d.products.push({ ...product, id: 'PRD-' + (1000 + d.products.length + 1) });
    const syncAt = new Date().toISOString();
    d.settings.lastGudangSync = syncAt;
    d.settings.lastSyncAt = syncAt;
    log('Gudang', `Produk ${product.name} diperbarui dari modul gudang.`);
    save();
    dispatchUpdate('product');
  }

  function dispatchUpdate(kind) {
    window.dispatchEvent(new CustomEvent('erp:update', { detail: { kind } }));
  }

  let channel = null;
  function connectRealtime() {
    if (typeof BroadcastChannel === 'undefined') return false;
    try {
      if (channel) {
        try { channel.close(); } catch (e) { /* abaikan */ }
        channel = null;
      }
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (ev) => {
        const data = ev.data || {};
        if (data.type === 'POS_SALE_COMPLETED') recordExternalSale(data);
        else if (data.type === 'CATALOG_UPDATED' && Array.isArray(data.products)) {
          const d = get();
          data.products.forEach((p) => {
            const local = d.products.find((x) => x.sku === p.sku);
            if (local) {
              if (typeof p.availableStock === 'number') local.warehouseStock = p.availableStock;
              if (typeof p.shelfStock === 'number') local.shelfCurrent = p.shelfStock;
              if (typeof p.price === 'number') local.price = p.price;
            } else {
              upsertProduct({
                sku: p.sku, name: p.name, price: p.price, cost: Math.round(p.price * 0.7),
                category: p.category || 'Lainnya', image: p.image,
                warehouseStock: p.availableStock || 0, shelfCurrent: p.shelfStock || 0,
                shelfMin: 3, shelfMax: 10, unit: 'unit'
              });
            }
          });
          const syncAt = new Date().toISOString();
          d.settings.lastGudangSync = syncAt;
          d.settings.lastSyncAt = syncAt;
          log('Gudang', 'Sinkronisasi katalog diterima dari AgriStock WMS.');
          save();
          dispatchUpdate('catalog');
        }
      };
      return true;
    } catch (e) {
      console.warn('[AgriERP] BroadcastChannel tidak tersedia.', e);
      channel = null;
      return false;
    }
  }

  function exportSnapshot() {
    const d = get();
    return {
      exportedAt: new Date().toISOString(),
      store: d.settings.storeName,
      products: d.products,
      sales: d.sales,
      purchases: d.purchases,
      expenses: d.expenses,
      stockMoves: d.stockMoves
    };
  }

  global.AgriERPData = {
    STORAGE_KEY,
    load, save, reset, get, log,
    periodRange, previousRange, inRange, autoGranularity,
    wibDate, wibDateFromKey, wibDateKey, wibMonthKey, wibYearKey, wibHour, wibParts,
    WIB_OFFSET_MS, HOUR_MS, DAY_MS,
    salesIn, expensesIn, purchasesIn, stockMovesIn,
    summarize, series, topProducts, categoryMix, paymentMix,
    stockStatus, monthlyFinancials,
    recordExternalSale, recordStockAdjust, upsertProduct, connectRealtime,
    syncExternalSources,
    exportSnapshot,
    rupiah, rupiahShort, num, dateKey, monthKey,
    PAYMENTS, CASHIERS
  };
})(window);
