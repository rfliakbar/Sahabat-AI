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
      { id: 'PRD-1001', sku: 'BNH-PADI-32', name: 'Benih Padi Unggul Inpari 32 (5kg)', category: 'Benih', price: 75000, cost: 54000, unit: 'karung', image: '/assets/products/BNH-PADI-32.svg', shelfMax: 14, shelfMin: 4 },
      { id: 'PRD-1002', sku: 'PPK-NPK-16', name: 'Pupuk NPK Mutiara 16-16-16 (1kg)', category: 'Pupuk', price: 22000, cost: 15800, unit: 'karung', image: '/assets/products/PPK-NPK-16.svg', shelfMax: 23, shelfMin: 6 },
      { id: 'PRD-1003', sku: 'PST-ORG-500', name: 'Pestisida Nabati Neem Oil 500ml', category: 'Pestisida', price: 48000, cost: 34600, unit: 'botol', image: '/assets/products/PST-ORG-500.svg', shelfMax: 24, shelfMin: 6 },
      { id: 'PRD-1004', sku: 'ALT-SPRY-16L', name: 'Tangki Sprayer Elektrik Pertanian 16L', category: 'Alat Pertanian', price: 465000, cost: 334800, unit: 'unit', image: '/assets/products/ALT-SPRY-16L.svg', shelfMax: 10, shelfMin: 3 },
      { id: 'PRD-1005', sku: 'PPK-UREA-50', name: 'Pupuk Urea Premium (50kg)', category: 'Pupuk', price: 185000, cost: 133200, unit: 'karung', image: '/assets/products/PPK-UREA-50.svg', shelfMax: 17, shelfMin: 4 },
      { id: 'PRD-1006', sku: 'BNH-JAGUNG-1', name: 'Benih Jagung Hibrida Bisi-18 (1kg)', category: 'Benih', price: 62000, cost: 44600, unit: 'pak', image: '/assets/products/BNH-JAGUNG-1.svg', shelfMax: 17, shelfMin: 4 },
      { id: 'PRD-1007', sku: 'PST-GLIF-1L', name: 'Herbisida Glifosat 480 SL (1L)', category: 'Pestisida', price: 58000, cost: 41800, unit: 'botol', image: '/assets/products/PST-GLIF-1L.svg', shelfMax: 28, shelfMin: 7 },
      { id: 'PRD-1008', sku: 'ALT-CANGKUL', name: 'Cangkul Baja Handle Kayu', category: 'Alat Pertanian', price: 95000, cost: 68400, unit: 'unit', image: '/assets/products/ALT-CANGKUL.svg', shelfMax: 13, shelfMin: 3 },
      { id: 'PRD-1009', sku: 'ALT-SELANG-50', name: 'Selang Irigasi PE 1 inch (50m)', category: 'Alat Pertanian', price: 210000, cost: 151200, unit: 'roll', image: '/assets/products/ALT-SELANG-50.svg', shelfMax: 10, shelfMin: 3 },
      { id: 'PRD-1010', sku: 'HSL-BERAS-25', name: 'Beras Premium Hasil Tani (25kg)', category: 'Hasil Tani', price: 320000, cost: 230400, unit: 'karung', image: '/assets/products/HSL-BERAS-25.svg', shelfMax: 12, shelfMin: 3 },
      { id: 'PRD-1011', sku: 'PPK-KMPK-25', name: 'Pupuk KCL / MOP (25kg)', category: 'Pupuk', price: 145000, cost: 104400, unit: 'karung', image: '/assets/products/PPK-KMPK-25.svg', shelfMax: 16, shelfMin: 4 },
      { id: 'PRD-1012', sku: 'PST-INSEK-250', name: 'Insektisida Cair 250ml', category: 'Pestisida', price: 39000, cost: 28100, unit: 'botol', image: '/assets/products/PST-INSEK-250.svg', shelfMax: 29, shelfMin: 7 },
      { id: 'PRD-1013', sku: 'HSL-JAGUNG-50', name: 'Jagung Pipil Kering (50kg)', category: 'Hasil Tani', price: 385000, cost: 277200, unit: 'karung', image: '/assets/products/HSL-JAGUNG-50.svg', shelfMax: 24, shelfMin: 6 },
      { id: 'PRD-1014', sku: 'ALT-GEMBOR', name: 'Gembor Semprot 5L', category: 'Alat Pertanian', price: 68000, cost: 49000, unit: 'unit', image: '/assets/products/ALT-GEMBOR.svg', shelfMax: 10, shelfMin: 3 },
      { id: 'PRD-1015', sku: 'BNH-PADI-CIH', name: 'Benih Padi Ciherang (5kg)', category: 'Benih', price: 72000, cost: 51800, unit: 'karung', image: '/assets/products/BNH-PADI-CIH.svg', shelfMax: 19, shelfMin: 5 },
      { id: 'PRD-1016', sku: 'BNH-PADI-MIK', name: 'Benih Padi Mikongga (5kg)', category: 'Benih', price: 69000, cost: 49700, unit: 'karung', image: '/assets/products/BNH-PADI-MIK.svg', shelfMax: 25, shelfMin: 6 },
      { id: 'PRD-1017', sku: 'BNH-JGB-P36', name: 'Benih Jagung Hibrida Pioneer P36 (1kg)', category: 'Benih', price: 185000, cost: 133200, unit: 'pak', image: '/assets/products/BNH-JGB-P36.svg', shelfMax: 21, shelfMin: 5 },
      { id: 'PRD-1018', sku: 'BNH-JGM-ASIA', name: 'Benih Jagung Manis Asia (1kg)', category: 'Benih', price: 54000, cost: 38900, unit: 'pak', image: '/assets/products/BNH-JGM-ASIA.svg', shelfMax: 15, shelfMin: 4 },
      { id: 'PRD-1019', sku: 'BNH-CABAI-100', name: 'Benih Cabai Rawit Unggulan (100g)', category: 'Benih', price: 48000, cost: 34600, unit: 'pak', image: '/assets/products/BNH-CABAI-100.svg', shelfMax: 27, shelfMin: 7 },
      { id: 'PRD-1020', sku: 'BNH-CABM-100', name: 'Benih Cabai Merah Besar (100g)', category: 'Benih', price: 65000, cost: 46800, unit: 'pak', image: '/assets/products/BNH-CABM-100.svg', shelfMax: 30, shelfMin: 8 },
      { id: 'PRD-1021', sku: 'BNH-TOMAT-50', name: 'Benih Tomat Servo F1 (50g)', category: 'Benih', price: 39000, cost: 28100, unit: 'pak', image: '/assets/products/BNH-TOMAT-50.svg', shelfMax: 25, shelfMin: 6 },
      { id: 'PRD-1022', sku: 'BNH-TERONG-50', name: 'Benih Terong Ungu (50g)', category: 'Benih', price: 28000, cost: 20200, unit: 'pak', image: '/assets/products/BNH-TERONG-50.svg', shelfMax: 19, shelfMin: 5 },
      { id: 'PRD-1023', sku: 'BNH-MENTIM-100', name: 'Benih Mentimun Hercules (100g)', category: 'Benih', price: 34000, cost: 24500, unit: 'pak', image: '/assets/products/BNH-MENTIM-100.svg', shelfMax: 17, shelfMin: 4 },
      { id: 'PRD-1024', sku: 'BNH-KCPJ-250', name: 'Benih Kacang Panjang (250g)', category: 'Benih', price: 31000, cost: 22300, unit: 'pak', image: '/assets/products/BNH-KCPJ-250.svg', shelfMax: 25, shelfMin: 6 },
      { id: 'PRD-1025', sku: 'BNH-BAYAM-100', name: 'Benih Bayam Hijau (100g)', category: 'Benih', price: 18000, cost: 13000, unit: 'pak', image: '/assets/products/BNH-BAYAM-100.svg', shelfMax: 16, shelfMin: 4 },
      { id: 'PRD-1026', sku: 'BNH-KANGK-250', name: 'Benih Kangkung Bangkok (250g)', category: 'Benih', price: 22000, cost: 15800, unit: 'pak', image: '/assets/products/BNH-KANGK-250.svg', shelfMax: 20, shelfMin: 5 },
      { id: 'PRD-1027', sku: 'BNH-SAWI-100', name: 'Benih Sawi Hijau (100g)', category: 'Benih', price: 20000, cost: 14400, unit: 'pak', image: '/assets/products/BNH-SAWI-100.svg', shelfMax: 26, shelfMin: 7 },
      { id: 'PRD-1028', sku: 'BNH-SEMANG-100', name: 'Benih Semangka Inul (100g)', category: 'Benih', price: 88000, cost: 63400, unit: 'pak', image: '/assets/products/BNH-SEMANG-100.svg', shelfMax: 26, shelfMin: 7 },
      { id: 'PRD-1029', sku: 'BNH-MELON-50', name: 'Benih Melon Golden (50g)', category: 'Benih', price: 56000, cost: 40300, unit: 'pak', image: '/assets/products/BNH-MELON-50.svg', shelfMax: 20, shelfMin: 5 },
      { id: 'PRD-1030', sku: 'BNH-KDEL-1', name: 'Benih Kedelai Anjasmoro (1kg)', category: 'Benih', price: 45000, cost: 32400, unit: 'kg', image: '/assets/products/BNH-KDEL-1.svg', shelfMax: 23, shelfMin: 6 },
      { id: 'PRD-1031', sku: 'BNH-KCTG-1', name: 'Benih Kacang Tanah (1kg)', category: 'Benih', price: 52000, cost: 37400, unit: 'kg', image: '/assets/products/BNH-KCTG-1.svg', shelfMax: 16, shelfMin: 4 },
      { id: 'PRD-1032', sku: 'BNH-BWM-1', name: 'Benih Bawang Merah (1kg)', category: 'Benih', price: 78000, cost: 56200, unit: 'kg', image: '/assets/products/BNH-BWM-1.svg', shelfMax: 18, shelfMin: 5 },
      { id: 'PRD-1033', sku: 'PPK-UREA-NS50', name: 'Pupuk Urea Non Subsidi (50kg)', category: 'Pupuk', price: 210000, cost: 151200, unit: 'karung', image: '/assets/products/PPK-UREA-NS50.svg', shelfMax: 14, shelfMin: 4 },
      { id: 'PRD-1034', sku: 'PPK-ZA-50', name: 'Pupuk ZA Amonium Sulfat (50kg)', category: 'Pupuk', price: 165000, cost: 118800, unit: 'karung', image: '/assets/products/PPK-ZA-50.svg', shelfMax: 22, shelfMin: 6 },
      { id: 'PRD-1035', sku: 'PPK-SP36-50', name: 'Pupuk TSP SP36 (50kg)', category: 'Pupuk', price: 195000, cost: 140400, unit: 'karung', image: '/assets/products/PPK-SP36-50.svg', shelfMax: 24, shelfMin: 6 },
      { id: 'PRD-1036', sku: 'PPK-KOMP-10', name: 'Pupuk Kompos Organik (10kg)', category: 'Pupuk', price: 38000, cost: 27400, unit: 'karung', image: '/assets/products/PPK-KOMP-10.svg', shelfMax: 16, shelfMin: 4 },
      { id: 'PRD-1037', sku: 'PPK-KK-20', name: 'Pupuk Kandang Kambing Fermentasi (20kg)', category: 'Pupuk', price: 45000, cost: 32400, unit: 'karung', image: '/assets/products/PPK-KK-20.svg', shelfMax: 24, shelfMin: 6 },
      { id: 'PRD-1038', sku: 'PPK-PHONSKA-25', name: 'Pupuk NPK Phonska (25kg)', category: 'Pupuk', price: 135000, cost: 97200, unit: 'karung', image: '/assets/products/PPK-PHONSKA-25.svg', shelfMax: 22, shelfMin: 6 },
      { id: 'PRD-1039', sku: 'PPK-GROW-1', name: 'Pupuk NPK Grower (1kg)', category: 'Pupuk', price: 26000, cost: 18700, unit: 'pak', image: '/assets/products/PPK-GROW-1.svg', shelfMax: 14, shelfMin: 4 },
      { id: 'PRD-1040', sku: 'PPK-GOND-100', name: 'Pupuk Daun Gondasil D (100g)', category: 'Pupuk', price: 15000, cost: 10800, unit: 'pak', image: '/assets/products/PPK-GOND-100.svg', shelfMax: 23, shelfMin: 6 },
      { id: 'PRD-1041', sku: 'PPK-GAND-B100', name: 'Pupuk Gandasil B Buah (100g)', category: 'Pupuk', price: 17000, cost: 12200, unit: 'pak', image: '/assets/products/PPK-GAND-B100.svg', shelfMax: 24, shelfMin: 6 },
      { id: 'PRD-1042', sku: 'PPK-MKP-1', name: 'Pupuk MKP Pak Tani (1kg)', category: 'Pupuk', price: 58000, cost: 41800, unit: 'pak', image: '/assets/products/PPK-MKP-1.svg', shelfMax: 16, shelfMin: 4 },
      { id: 'PRD-1043', sku: 'PPK-DOLOM-25', name: 'Pupuk Kalsium Dolomit (25kg)', category: 'Pupuk', price: 68000, cost: 49000, unit: 'karung', image: '/assets/products/PPK-DOLOM-25.svg', shelfMax: 15, shelfMin: 4 },
      { id: 'PRD-1044', sku: 'PPK-KIES-1', name: 'Pupuk Kieserit Magnesium (1kg)', category: 'Pupuk', price: 32000, cost: 23000, unit: 'pak', image: '/assets/products/PPK-KIES-1.svg', shelfMax: 20, shelfMin: 5 },
      { id: 'PRD-1045', sku: 'PPK-MICRO-500', name: 'Pupuk Mikronutrien Multimicro (500g)', category: 'Pupuk', price: 42000, cost: 30200, unit: 'botol', image: '/assets/products/PPK-MICRO-500.svg', shelfMax: 19, shelfMin: 5 },
      { id: 'PRD-1046', sku: 'PPK-POC-1', name: 'Pupuk Cair Organik POC (1L)', category: 'Pupuk', price: 28000, cost: 20200, unit: 'botol', image: '/assets/products/PPK-POC-1.svg', shelfMax: 19, shelfMin: 5 },
      { id: 'PRD-1047', sku: 'PPK-HUMUS-10', name: 'Pupuk Humus Tanah (10kg)', category: 'Pupuk', price: 35000, cost: 25200, unit: 'karung', image: '/assets/products/PPK-HUMUS-10.svg', shelfMax: 22, shelfMin: 6 },
      { id: 'PRD-1048', sku: 'PPK-BIO-500', name: 'Pupuk BioBoost Hayati (500ml)', category: 'Pupuk', price: 46000, cost: 33100, unit: 'botol', image: '/assets/products/PPK-BIO-500.svg', shelfMax: 25, shelfMin: 6 },
      { id: 'PRD-1049', sku: 'PPK-NPK15-1', name: 'Pupuk NPK 15-15-15 Cap Pak Tani (1kg)', category: 'Pupuk', price: 24000, cost: 17300, unit: 'pak', image: '/assets/products/PPK-NPK15-1.svg', shelfMax: 20, shelfMin: 5 },
      { id: 'PRD-1050', sku: 'PST-IMID-250', name: 'Insektisida Imidakloprid 250ml', category: 'Pestisida', price: 52000, cost: 37400, unit: 'botol', image: '/assets/products/PST-IMID-250.svg', shelfMax: 21, shelfMin: 5 },
      { id: 'PRD-1051', sku: 'PST-MANK-500', name: 'Fungisida Mankozeb 80 WP (500g)', category: 'Pestisida', price: 64000, cost: 46100, unit: 'pak', image: '/assets/products/PST-MANK-500.svg', shelfMax: 24, shelfMin: 6 },
      { id: 'PRD-1052', sku: 'PST-TEMB-250', name: 'Fungisida Tembaga Hidroksida (250g)', category: 'Pestisida', price: 44000, cost: 31700, unit: 'pak', image: '/assets/products/PST-TEMB-250.svg', shelfMax: 29, shelfMin: 7 },
      { id: 'PRD-1053', sku: 'PST-ABAM-100', name: 'Akarisida Abamektin (100ml)', category: 'Pestisida', price: 38000, cost: 27400, unit: 'botol', image: '/assets/products/PST-ABAM-100.svg', shelfMax: 15, shelfMin: 4 },
      { id: 'PRD-1054', sku: 'PST-PARA-1', name: 'Herbisida Paraquat 276 SL (1L)', category: 'Pestisida', price: 72000, cost: 51800, unit: 'botol', image: '/assets/products/PST-PARA-1.svg', shelfMax: 17, shelfMin: 4 },
      { id: 'PRD-1055', sku: 'PST-ATRA-500', name: 'Herbisida Pra Tumbuh Atrazin (500ml)', category: 'Pestisida', price: 54000, cost: 38900, unit: 'botol', image: '/assets/products/PST-ATRA-500.svg', shelfMax: 25, shelfMin: 6 },
      { id: 'PRD-1056', sku: 'PST-TIKUS-100', name: 'Rodentisida Umpan Tikus (100g)', category: 'Pestisida', price: 18000, cost: 13000, unit: 'pak', image: '/assets/products/PST-TIKUS-100.svg', shelfMax: 16, shelfMin: 4 },
      { id: 'PRD-1057', sku: 'PST-KEONG-250', name: 'Moluskisida Keong Mas (250g)', category: 'Pestisida', price: 16000, cost: 11500, unit: 'pak', image: '/assets/products/PST-KEONG-250.svg', shelfMax: 24, shelfMin: 6 },
      { id: 'PRD-1058', sku: 'PST-GIB-10', name: 'Zat Pengatur Tumbuh Giberelin (10ml)', category: 'Pestisida', price: 22000, cost: 15800, unit: 'botol', image: '/assets/products/PST-GIB-10.svg', shelfMax: 18, shelfMin: 5 },
      { id: 'PRD-1059', sku: 'PST-SERAI-500', name: 'Pestisida Nabati Serai Wangi (500ml)', category: 'Pestisida', price: 35000, cost: 25200, unit: 'botol', image: '/assets/products/PST-SERAI-500.svg', shelfMax: 22, shelfMin: 6 },
      { id: 'PRD-1060', sku: 'PST-LEM-10', name: 'Lembar Perekat Kuning Perangkap Lalat (10 lembar)', category: 'Pestisida', price: 15000, cost: 10800, unit: 'pak', image: '/assets/products/PST-LEM-10.svg', shelfMax: 29, shelfMin: 7 },
      { id: 'PRD-1061', sku: 'PST-METIL-100', name: 'Perangkap Lalat Buah Metil Eugenol (100ml)', category: 'Pestisida', price: 26000, cost: 18700, unit: 'botol', image: '/assets/products/PST-METIL-100.svg', shelfMax: 18, shelfMin: 5 },
      { id: 'PRD-1062', sku: 'PST-BEL-500', name: 'Fungisida Belerang WP (500g)', category: 'Pestisida', price: 30000, cost: 21600, unit: 'pak', image: '/assets/products/PST-BEL-500.svg', shelfMax: 28, shelfMin: 7 },
      { id: 'PRD-1063', sku: 'PST-BAKT-100', name: 'Bakterisida Antibiotik Tanaman (100g)', category: 'Pestisida', price: 34000, cost: 24500, unit: 'pak', image: '/assets/products/PST-BAKT-100.svg', shelfMax: 22, shelfMin: 6 },
      { id: 'PRD-1064', sku: 'PST-GRAN-1', name: 'Insektisida Granul Sistemik (1kg)', category: 'Pestisida', price: 42000, cost: 30200, unit: 'pak', image: '/assets/products/PST-GRAN-1.svg', shelfMax: 21, shelfMin: 5 },
      { id: 'PRD-1065', sku: 'PST-ATSIRI-250', name: 'Minyak Atsiri Pengusir Hama (250ml)', category: 'Pestisida', price: 31000, cost: 22300, unit: 'botol', image: '/assets/products/PST-ATSIRI-250.svg', shelfMax: 23, shelfMin: 6 },
      { id: 'PRD-1066', sku: 'PST-KAPUR-1', name: 'Kapur Belerang Pembasmi Jamur (1L)', category: 'Pestisida', price: 29000, cost: 20900, unit: 'botol', image: '/assets/products/PST-KAPUR-1.svg', shelfMax: 24, shelfMin: 6 },
      { id: 'PRD-1067', sku: 'ALT-SPRY-14M', name: 'Sprayer Manual Tekan 14L', category: 'Alat Pertanian', price: 145000, cost: 104400, unit: 'unit', image: '/assets/products/ALT-SPRY-14M.svg', shelfMax: 7, shelfMin: 2 },
      { id: 'PRD-1068', sku: 'ALT-NOZ-SET', name: 'Nozzle Sprayer Kuningan Set', category: 'Alat Pertanian', price: 38000, cost: 27400, unit: 'set', image: '/assets/products/ALT-NOZ-SET.svg', shelfMax: 8, shelfMin: 2 },
      { id: 'PRD-1069', sku: 'ALT-SELSPR-50', name: 'Selang Sprayer Pertanian 50m', category: 'Alat Pertanian', price: 165000, cost: 118800, unit: 'roll', image: '/assets/products/ALT-SELSPR-50.svg', shelfMax: 12, shelfMin: 3 },
      { id: 'PRD-1070', sku: 'ALT-POMPA-1', name: 'Mesin Pompa Air Irigasi 1 PK', category: 'Alat Pertanian', price: 1250000, cost: 900000, unit: 'unit', image: '/assets/products/ALT-POMPA-1.svg', shelfMax: 9, shelfMin: 2 },
      { id: 'PRD-1071', sku: 'ALT-POMPCL-1', name: 'Pompa Air Celup Listrik', category: 'Alat Pertanian', price: 685000, cost: 493200, unit: 'unit', image: '/assets/products/ALT-POMPCL-1.svg', shelfMax: 13, shelfMin: 3 },
      { id: 'PRD-1072', sku: 'ALT-PARANG', name: 'Parang Baja Punggung Tebal', category: 'Alat Pertanian', price: 88000, cost: 63400, unit: 'unit', image: '/assets/products/ALT-PARANG.svg', shelfMax: 7, shelfMin: 2 },
      { id: 'PRD-1073', sku: 'ALT-ARIT', name: 'Arit Rumput Baja', category: 'Alat Pertanian', price: 62000, cost: 44600, unit: 'unit', image: '/assets/products/ALT-ARIT.svg', shelfMax: 12, shelfMin: 3 },
      { id: 'PRD-1074', sku: 'ALT-GARPU', name: 'Garpu Tanah Baja', category: 'Alat Pertanian', price: 74000, cost: 53300, unit: 'unit', image: '/assets/products/ALT-GARPU.svg', shelfMax: 12, shelfMin: 3 },
      { id: 'PRD-1075', sku: 'ALT-SEKOP', name: 'Sekop Tanah Baja', category: 'Alat Pertanian', price: 79000, cost: 56900, unit: 'unit', image: '/assets/products/ALT-SEKOP.svg', shelfMax: 13, shelfMin: 3 },
      { id: 'PRD-1076', sku: 'ALT-TIMBA', name: 'Timba Irigasi Plastik', category: 'Alat Pertanian', price: 25000, cost: 18000, unit: 'unit', image: '/assets/products/ALT-TIMBA.svg', shelfMax: 12, shelfMin: 3 },
      { id: 'PRD-1077', sku: 'ALT-GEMB-10', name: 'Gembor Besi 10L', category: 'Alat Pertanian', price: 92000, cost: 66200, unit: 'unit', image: '/assets/products/ALT-GEMB-10.svg', shelfMax: 7, shelfMin: 2 },
      { id: 'PRD-1078', sku: 'ALT-EMBER-20', name: 'Ember Plastik 20L', category: 'Alat Pertanian', price: 28000, cost: 20200, unit: 'unit', image: '/assets/products/ALT-EMBER-20.svg', shelfMax: 8, shelfMin: 2 },
      { id: 'PRD-1079', sku: 'ALT-TERPAL-34', name: 'Terpal PE Ukuran 3x4m', category: 'Alat Pertanian', price: 115000, cost: 82800, unit: 'lembar', image: '/assets/products/ALT-TERPAL-34.svg', shelfMax: 11, shelfMin: 3 },
      { id: 'PRD-1080', sku: 'ALT-JARING', name: 'Jaring Pengaman Tanaman 2x10m', category: 'Alat Pertanian', price: 95000, cost: 68400, unit: 'roll', image: '/assets/products/ALT-JARING.svg', shelfMax: 12, shelfMin: 3 },
      { id: 'PRD-1081', sku: 'ALT-MULSA-80', name: 'Mulsa Plastik Hitam Perak 80cm', category: 'Alat Pertanian', price: 210000, cost: 151200, unit: 'roll', image: '/assets/products/ALT-MULSA-80.svg', shelfMax: 8, shelfMin: 2 },
      { id: 'PRD-1082', sku: 'ALT-TALI-1', name: 'Tali Rafia Pertanian 1kg', category: 'Alat Pertanian', price: 24000, cost: 17300, unit: 'gulung', image: '/assets/products/ALT-TALI-1.svg', shelfMax: 6, shelfMin: 2 },
      { id: 'PRD-1083', sku: 'HSL-BERAS-M25', name: 'Beras Medium Hasil Tani (25kg)', category: 'Hasil Tani', price: 275000, cost: 198000, unit: 'karung', image: '/assets/products/HSL-BERAS-M25.svg', shelfMax: 24, shelfMin: 6 },
      { id: 'PRD-1084', sku: 'HSL-BERASMR-5', name: 'Beras Merah Organik (5kg)', category: 'Hasil Tani', price: 115000, cost: 82800, unit: 'pak', image: '/assets/products/HSL-BERASMR-5.svg', shelfMax: 22, shelfMin: 6 },
      { id: 'PRD-1085', sku: 'HSL-GABAH-50', name: 'Gabah Kering Panen (50kg)', category: 'Hasil Tani', price: 295000, cost: 212400, unit: 'karung', image: '/assets/products/HSL-GABAH-50.svg', shelfMax: 21, shelfMin: 5 },
      { id: 'PRD-1086', sku: 'HSL-JAGUNG-25', name: 'Jagung Pipil Premium (25kg)', category: 'Hasil Tani', price: 205000, cost: 147600, unit: 'karung', image: '/assets/products/HSL-JAGUNG-25.svg', shelfMax: 15, shelfMin: 4 },
      { id: 'PRD-1087', sku: 'HSL-KDEL-25', name: 'Kedelai Kering (25kg)', category: 'Hasil Tani', price: 320000, cost: 230400, unit: 'karung', image: '/assets/products/HSL-KDEL-25.svg', shelfMax: 13, shelfMin: 3 },
      { id: 'PRD-1088', sku: 'HSL-KCTG-25', name: 'Kacang Tanah Kering (25kg)', category: 'Hasil Tani', price: 410000, cost: 295200, unit: 'karung', image: '/assets/products/HSL-KCTG-25.svg', shelfMax: 17, shelfMin: 4 },
      { id: 'PRD-1089', sku: 'HSL-GAPLEK-25', name: 'Singkong Kering Gaplek (25kg)', category: 'Hasil Tani', price: 145000, cost: 104400, unit: 'karung', image: '/assets/products/HSL-GAPLEK-25.svg', shelfMax: 19, shelfMin: 5 },
      { id: 'PRD-1090', sku: 'HSL-UBI-10', name: 'Ubi Kayu Segar (10kg)', category: 'Hasil Tani', price: 65000, cost: 46800, unit: 'karung', image: '/assets/products/HSL-UBI-10.svg', shelfMax: 24, shelfMin: 6 },
      { id: 'PRD-1091', sku: 'HSL-BWM-5', name: 'Bawang Merah Kupas (5kg)', category: 'Hasil Tani', price: 185000, cost: 133200, unit: 'karung', image: '/assets/products/HSL-BWM-5.svg', shelfMax: 16, shelfMin: 4 },
      { id: 'PRD-1092', sku: 'HSL-BWP-5', name: 'Bawang Putih (5kg)', category: 'Hasil Tani', price: 235000, cost: 169200, unit: 'karung', image: '/assets/products/HSL-BWP-5.svg', shelfMax: 25, shelfMin: 6 },
      { id: 'PRD-1093', sku: 'HSL-CABM-5', name: 'Cabai Merah Segar (5kg)', category: 'Hasil Tani', price: 165000, cost: 118800, unit: 'karung', image: '/assets/products/HSL-CABM-5.svg', shelfMax: 25, shelfMin: 6 },
      { id: 'PRD-1094', sku: 'HSL-CABR-5', name: 'Cabai Rawit Segar (5kg)', category: 'Hasil Tani', price: 145000, cost: 104400, unit: 'karung', image: '/assets/products/HSL-CABR-5.svg', shelfMax: 24, shelfMin: 6 },
      { id: 'PRD-1095', sku: 'HSL-TOMAT-10', name: 'Tomat Segar (10kg)', category: 'Hasil Tani', price: 85000, cost: 61200, unit: 'karung', image: '/assets/products/HSL-TOMAT-10.svg', shelfMax: 14, shelfMin: 4 },
      { id: 'PRD-1096', sku: 'HSL-KENT-10', name: 'Kentang Granola (10kg)', category: 'Hasil Tani', price: 125000, cost: 90000, unit: 'karung', image: '/assets/products/HSL-KENT-10.svg', shelfMax: 12, shelfMin: 3 },
      { id: 'PRD-1097', sku: 'HSL-WORT-10', name: 'Wortel Segar (10kg)', category: 'Hasil Tani', price: 95000, cost: 68400, unit: 'karung', image: '/assets/products/HSL-WORT-10.svg', shelfMax: 15, shelfMin: 4 },
      { id: 'PRD-1098', sku: 'HSL-PISANG-1', name: 'Pisang Raja (1 sisir)', category: 'Hasil Tani', price: 28000, cost: 20200, unit: 'sisir', image: '/assets/products/HSL-PISANG-1.svg', shelfMax: 22, shelfMin: 6 },
      { id: 'PRD-1099', sku: 'HSL-KELAPA-10', name: 'Kelapa Tua (10 butir)', category: 'Hasil Tani', price: 75000, cost: 54000, unit: 'karung', image: '/assets/products/HSL-KELAPA-10.svg', shelfMax: 18, shelfMin: 5 },
      { id: 'PRD-1100', sku: 'HSL-TELUR-30', name: 'Telur Ayam Kampung (30 butir)', category: 'Hasil Tani', price: 95000, cost: 68400, unit: 'pak', image: '/assets/products/HSL-TELUR-30.svg', shelfMax: 25, shelfMin: 6 },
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
