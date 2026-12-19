/**
 * AgriShop — Lapisan data bersama untuk halaman Customer & Admin
 * Disimpan di localStorage (demo statis, tanpa server).
 */
(function (global) {
  'use strict';

  const KEY = 'agrisuite_shop_v2';
  const ADMIN_KEY = 'agrisuite_admin_session_v1';
  const ACCOUNTS_KEY = 'agrisuite_accounts_v1';
  const STAFF_SESSION_KEY = 'agrisuite_staff_session_v2';
  const CUSTOMER_SESSION_KEY = 'agrisuite_customer_session_v2';
  const ADMIN_EMAIL = 'admin@tokotani.id';
  const DEMO_ADMIN = { username: 'admin', email: ADMIN_EMAIL, password: 'admin123' };

  const SEED_PRODUCTS = [
    /* DUMMY-CATALOG:START digenerate scripts/generate-dummy-catalog.mjs, 100 produk (20 per kategori) */
      { id: 'PRD-1001', sku: 'BNH-PADI-32', name: 'Benih Padi Unggul Inpari 32 (5kg)', category: 'Benih', price: 75000, unit: 'karung', stock: 98, image: '/assets/products/BNH-PADI-32.svg' },
      { id: 'PRD-1002', sku: 'PPK-NPK-16', name: 'Pupuk NPK Mutiara 16-16-16 (1kg)', category: 'Pupuk', price: 22000, unit: 'karung', stock: 65, image: '/assets/products/PPK-NPK-16.svg' },
      { id: 'PRD-1003', sku: 'PST-ORG-500', name: 'Pestisida Nabati Neem Oil 500ml', category: 'Pestisida', price: 48000, unit: 'botol', stock: 131, image: '/assets/products/PST-ORG-500.svg' },
      { id: 'PRD-1004', sku: 'ALT-SPRY-16L', name: 'Tangki Sprayer Elektrik Pertanian 16L', category: 'Alat Pertanian', price: 465000, unit: 'unit', stock: 12, image: '/assets/products/ALT-SPRY-16L.svg' },
      { id: 'PRD-1005', sku: 'PPK-UREA-50', name: 'Pupuk Urea Premium (50kg)', category: 'Pupuk', price: 185000, unit: 'karung', stock: 30, image: '/assets/products/PPK-UREA-50.svg' },
      { id: 'PRD-1006', sku: 'BNH-JAGUNG-1', name: 'Benih Jagung Hibrida Bisi-18 (1kg)', category: 'Benih', price: 62000, unit: 'pak', stock: 94, image: '/assets/products/BNH-JAGUNG-1.svg' },
      { id: 'PRD-1007', sku: 'PST-GLIF-1L', name: 'Herbisida Glifosat 480 SL (1L)', category: 'Pestisida', price: 58000, unit: 'botol', stock: 34, image: '/assets/products/PST-GLIF-1L.svg' },
      { id: 'PRD-1008', sku: 'ALT-CANGKUL', name: 'Cangkul Baja Handle Kayu', category: 'Alat Pertanian', price: 95000, unit: 'unit', stock: 99, image: '/assets/products/ALT-CANGKUL.svg' },
      { id: 'PRD-1009', sku: 'ALT-SELANG-50', name: 'Selang Irigasi PE 1 inch (50m)', category: 'Alat Pertanian', price: 210000, unit: 'roll', stock: 17, image: '/assets/products/ALT-SELANG-50.svg' },
      { id: 'PRD-1010', sku: 'HSL-BERAS-25', name: 'Beras Premium Hasil Tani (25kg)', category: 'Hasil Tani', price: 320000, unit: 'karung', stock: 24, image: '/assets/products/HSL-BERAS-25.svg' },
      { id: 'PRD-1011', sku: 'PPK-KMPK-25', name: 'Pupuk KCL / MOP (25kg)', category: 'Pupuk', price: 145000, unit: 'karung', stock: 21, image: '/assets/products/PPK-KMPK-25.svg' },
      { id: 'PRD-1012', sku: 'PST-INSEK-250', name: 'Insektisida Cair 250ml', category: 'Pestisida', price: 39000, unit: 'botol', stock: 60, image: '/assets/products/PST-INSEK-250.svg' },
      { id: 'PRD-1013', sku: 'HSL-JAGUNG-50', name: 'Jagung Pipil Kering (50kg)', category: 'Hasil Tani', price: 385000, unit: 'karung', stock: 26, image: '/assets/products/HSL-JAGUNG-50.svg' },
      { id: 'PRD-1014', sku: 'ALT-GEMBOR', name: 'Gembor Semprot 5L', category: 'Alat Pertanian', price: 68000, unit: 'unit', stock: 72, image: '/assets/products/ALT-GEMBOR.svg' },
      { id: 'PRD-1015', sku: 'BNH-PADI-CIH', name: 'Benih Padi Ciherang (5kg)', category: 'Benih', price: 72000, unit: 'karung', stock: 76, image: '/assets/products/BNH-PADI-CIH.svg' },
      { id: 'PRD-1016', sku: 'BNH-PADI-MIK', name: 'Benih Padi Mikongga (5kg)', category: 'Benih', price: 69000, unit: 'karung', stock: 118, image: '/assets/products/BNH-PADI-MIK.svg' },
      { id: 'PRD-1017', sku: 'BNH-JGB-P36', name: 'Benih Jagung Hibrida Pioneer P36 (1kg)', category: 'Benih', price: 185000, unit: 'pak', stock: 12, image: '/assets/products/BNH-JGB-P36.svg' },
      { id: 'PRD-1018', sku: 'BNH-JGM-ASIA', name: 'Benih Jagung Manis Asia (1kg)', category: 'Benih', price: 54000, unit: 'pak', stock: 111, image: '/assets/products/BNH-JGM-ASIA.svg' },
      { id: 'PRD-1019', sku: 'BNH-CABAI-100', name: 'Benih Cabai Rawit Unggulan (100g)', category: 'Benih', price: 48000, unit: 'pak', stock: 60, image: '/assets/products/BNH-CABAI-100.svg' },
      { id: 'PRD-1020', sku: 'BNH-CABM-100', name: 'Benih Cabai Merah Besar (100g)', category: 'Benih', price: 65000, unit: 'pak', stock: 61, image: '/assets/products/BNH-CABM-100.svg' },
      { id: 'PRD-1021', sku: 'BNH-TOMAT-50', name: 'Benih Tomat Servo F1 (50g)', category: 'Benih', price: 39000, unit: 'pak', stock: 96, image: '/assets/products/BNH-TOMAT-50.svg' },
      { id: 'PRD-1022', sku: 'BNH-TERONG-50', name: 'Benih Terong Ungu (50g)', category: 'Benih', price: 28000, unit: 'pak', stock: 123, image: '/assets/products/BNH-TERONG-50.svg' },
      { id: 'PRD-1023', sku: 'BNH-MENTIM-100', name: 'Benih Mentimun Hercules (100g)', category: 'Benih', price: 34000, unit: 'pak', stock: 87, image: '/assets/products/BNH-MENTIM-100.svg' },
      { id: 'PRD-1024', sku: 'BNH-KCPJ-250', name: 'Benih Kacang Panjang (250g)', category: 'Benih', price: 31000, unit: 'pak', stock: 62, image: '/assets/products/BNH-KCPJ-250.svg' },
      { id: 'PRD-1025', sku: 'BNH-BAYAM-100', name: 'Benih Bayam Hijau (100g)', category: 'Benih', price: 18000, unit: 'pak', stock: 62, image: '/assets/products/BNH-BAYAM-100.svg' },
      { id: 'PRD-1026', sku: 'BNH-KANGK-250', name: 'Benih Kangkung Bangkok (250g)', category: 'Benih', price: 22000, unit: 'pak', stock: 107, image: '/assets/products/BNH-KANGK-250.svg' },
      { id: 'PRD-1027', sku: 'BNH-SAWI-100', name: 'Benih Sawi Hijau (100g)', category: 'Benih', price: 20000, unit: 'pak', stock: 31, image: '/assets/products/BNH-SAWI-100.svg' },
      { id: 'PRD-1028', sku: 'BNH-SEMANG-100', name: 'Benih Semangka Inul (100g)', category: 'Benih', price: 88000, unit: 'pak', stock: 43, image: '/assets/products/BNH-SEMANG-100.svg' },
      { id: 'PRD-1029', sku: 'BNH-MELON-50', name: 'Benih Melon Golden (50g)', category: 'Benih', price: 56000, unit: 'pak', stock: 120, image: '/assets/products/BNH-MELON-50.svg' },
      { id: 'PRD-1030', sku: 'BNH-KDEL-1', name: 'Benih Kedelai Anjasmoro (1kg)', category: 'Benih', price: 45000, unit: 'kg', stock: 122, image: '/assets/products/BNH-KDEL-1.svg' },
      { id: 'PRD-1031', sku: 'BNH-KCTG-1', name: 'Benih Kacang Tanah (1kg)', category: 'Benih', price: 52000, unit: 'kg', stock: 57, image: '/assets/products/BNH-KCTG-1.svg' },
      { id: 'PRD-1032', sku: 'BNH-BWM-1', name: 'Benih Bawang Merah (1kg)', category: 'Benih', price: 78000, unit: 'kg', stock: 51, image: '/assets/products/BNH-BWM-1.svg' },
      { id: 'PRD-1033', sku: 'PPK-UREA-NS50', name: 'Pupuk Urea Non Subsidi (50kg)', category: 'Pupuk', price: 210000, unit: 'karung', stock: 40, image: '/assets/products/PPK-UREA-NS50.svg' },
      { id: 'PRD-1034', sku: 'PPK-ZA-50', name: 'Pupuk ZA Amonium Sulfat (50kg)', category: 'Pupuk', price: 165000, unit: 'karung', stock: 42, image: '/assets/products/PPK-ZA-50.svg' },
      { id: 'PRD-1035', sku: 'PPK-SP36-50', name: 'Pupuk TSP SP36 (50kg)', category: 'Pupuk', price: 195000, unit: 'karung', stock: 38, image: '/assets/products/PPK-SP36-50.svg' },
      { id: 'PRD-1036', sku: 'PPK-KOMP-10', name: 'Pupuk Kompos Organik (10kg)', category: 'Pupuk', price: 38000, unit: 'karung', stock: 26, image: '/assets/products/PPK-KOMP-10.svg' },
      { id: 'PRD-1037', sku: 'PPK-KK-20', name: 'Pupuk Kandang Kambing Fermentasi (20kg)', category: 'Pupuk', price: 45000, unit: 'karung', stock: 112, image: '/assets/products/PPK-KK-20.svg' },
      { id: 'PRD-1038', sku: 'PPK-PHONSKA-25', name: 'Pupuk NPK Phonska (25kg)', category: 'Pupuk', price: 135000, unit: 'karung', stock: 13, image: '/assets/products/PPK-PHONSKA-25.svg' },
      { id: 'PRD-1039', sku: 'PPK-GROW-1', name: 'Pupuk NPK Grower (1kg)', category: 'Pupuk', price: 26000, unit: 'pak', stock: 36, image: '/assets/products/PPK-GROW-1.svg' },
      { id: 'PRD-1040', sku: 'PPK-GOND-100', name: 'Pupuk Daun Gondasil D (100g)', category: 'Pupuk', price: 15000, unit: 'pak', stock: 115, image: '/assets/products/PPK-GOND-100.svg' },
      { id: 'PRD-1041', sku: 'PPK-GAND-B100', name: 'Pupuk Gandasil B Buah (100g)', category: 'Pupuk', price: 17000, unit: 'pak', stock: 81, image: '/assets/products/PPK-GAND-B100.svg' },
      { id: 'PRD-1042', sku: 'PPK-MKP-1', name: 'Pupuk MKP Pak Tani (1kg)', category: 'Pupuk', price: 58000, unit: 'pak', stock: 23, image: '/assets/products/PPK-MKP-1.svg' },
      { id: 'PRD-1043', sku: 'PPK-DOLOM-25', name: 'Pupuk Kalsium Dolomit (25kg)', category: 'Pupuk', price: 68000, unit: 'karung', stock: 108, image: '/assets/products/PPK-DOLOM-25.svg' },
      { id: 'PRD-1044', sku: 'PPK-KIES-1', name: 'Pupuk Kieserit Magnesium (1kg)', category: 'Pupuk', price: 32000, unit: 'pak', stock: 127, image: '/assets/products/PPK-KIES-1.svg' },
      { id: 'PRD-1045', sku: 'PPK-MICRO-500', name: 'Pupuk Mikronutrien Multimicro (500g)', category: 'Pupuk', price: 42000, unit: 'botol', stock: 20, image: '/assets/products/PPK-MICRO-500.svg' },
      { id: 'PRD-1046', sku: 'PPK-POC-1', name: 'Pupuk Cair Organik POC (1L)', category: 'Pupuk', price: 28000, unit: 'botol', stock: 106, image: '/assets/products/PPK-POC-1.svg' },
      { id: 'PRD-1047', sku: 'PPK-HUMUS-10', name: 'Pupuk Humus Tanah (10kg)', category: 'Pupuk', price: 35000, unit: 'karung', stock: 21, image: '/assets/products/PPK-HUMUS-10.svg' },
      { id: 'PRD-1048', sku: 'PPK-BIO-500', name: 'Pupuk BioBoost Hayati (500ml)', category: 'Pupuk', price: 46000, unit: 'botol', stock: 45, image: '/assets/products/PPK-BIO-500.svg' },
      { id: 'PRD-1049', sku: 'PPK-NPK15-1', name: 'Pupuk NPK 15-15-15 Cap Pak Tani (1kg)', category: 'Pupuk', price: 24000, unit: 'pak', stock: 62, image: '/assets/products/PPK-NPK15-1.svg' },
      { id: 'PRD-1050', sku: 'PST-IMID-250', name: 'Insektisida Imidakloprid 250ml', category: 'Pestisida', price: 52000, unit: 'botol', stock: 28, image: '/assets/products/PST-IMID-250.svg' },
      { id: 'PRD-1051', sku: 'PST-MANK-500', name: 'Fungisida Mankozeb 80 WP (500g)', category: 'Pestisida', price: 64000, unit: 'pak', stock: 94, image: '/assets/products/PST-MANK-500.svg' },
      { id: 'PRD-1052', sku: 'PST-TEMB-250', name: 'Fungisida Tembaga Hidroksida (250g)', category: 'Pestisida', price: 44000, unit: 'pak', stock: 74, image: '/assets/products/PST-TEMB-250.svg' },
      { id: 'PRD-1053', sku: 'PST-ABAM-100', name: 'Akarisida Abamektin (100ml)', category: 'Pestisida', price: 38000, unit: 'botol', stock: 37, image: '/assets/products/PST-ABAM-100.svg' },
      { id: 'PRD-1054', sku: 'PST-PARA-1', name: 'Herbisida Paraquat 276 SL (1L)', category: 'Pestisida', price: 72000, unit: 'botol', stock: 66, image: '/assets/products/PST-PARA-1.svg' },
      { id: 'PRD-1055', sku: 'PST-ATRA-500', name: 'Herbisida Pra Tumbuh Atrazin (500ml)', category: 'Pestisida', price: 54000, unit: 'botol', stock: 117, image: '/assets/products/PST-ATRA-500.svg' },
      { id: 'PRD-1056', sku: 'PST-TIKUS-100', name: 'Rodentisida Umpan Tikus (100g)', category: 'Pestisida', price: 18000, unit: 'pak', stock: 131, image: '/assets/products/PST-TIKUS-100.svg' },
      { id: 'PRD-1057', sku: 'PST-KEONG-250', name: 'Moluskisida Keong Mas (250g)', category: 'Pestisida', price: 16000, unit: 'pak', stock: 54, image: '/assets/products/PST-KEONG-250.svg' },
      { id: 'PRD-1058', sku: 'PST-GIB-10', name: 'Zat Pengatur Tumbuh Giberelin (10ml)', category: 'Pestisida', price: 22000, unit: 'botol', stock: 71, image: '/assets/products/PST-GIB-10.svg' },
      { id: 'PRD-1059', sku: 'PST-SERAI-500', name: 'Pestisida Nabati Serai Wangi (500ml)', category: 'Pestisida', price: 35000, unit: 'botol', stock: 114, image: '/assets/products/PST-SERAI-500.svg' },
      { id: 'PRD-1060', sku: 'PST-LEM-10', name: 'Lembar Perekat Kuning Perangkap Lalat (10 lembar)', category: 'Pestisida', price: 15000, unit: 'pak', stock: 121, image: '/assets/products/PST-LEM-10.svg' },
      { id: 'PRD-1061', sku: 'PST-METIL-100', name: 'Perangkap Lalat Buah Metil Eugenol (100ml)', category: 'Pestisida', price: 26000, unit: 'botol', stock: 130, image: '/assets/products/PST-METIL-100.svg' },
      { id: 'PRD-1062', sku: 'PST-BEL-500', name: 'Fungisida Belerang WP (500g)', category: 'Pestisida', price: 30000, unit: 'pak', stock: 72, image: '/assets/products/PST-BEL-500.svg' },
      { id: 'PRD-1063', sku: 'PST-BAKT-100', name: 'Bakterisida Antibiotik Tanaman (100g)', category: 'Pestisida', price: 34000, unit: 'pak', stock: 90, image: '/assets/products/PST-BAKT-100.svg' },
      { id: 'PRD-1064', sku: 'PST-GRAN-1', name: 'Insektisida Granul Sistemik (1kg)', category: 'Pestisida', price: 42000, unit: 'pak', stock: 64, image: '/assets/products/PST-GRAN-1.svg' },
      { id: 'PRD-1065', sku: 'PST-ATSIRI-250', name: 'Minyak Atsiri Pengusir Hama (250ml)', category: 'Pestisida', price: 31000, unit: 'botol', stock: 92, image: '/assets/products/PST-ATSIRI-250.svg' },
      { id: 'PRD-1066', sku: 'PST-KAPUR-1', name: 'Kapur Belerang Pembasmi Jamur (1L)', category: 'Pestisida', price: 29000, unit: 'botol', stock: 47, image: '/assets/products/PST-KAPUR-1.svg' },
      { id: 'PRD-1067', sku: 'ALT-SPRY-14M', name: 'Sprayer Manual Tekan 14L', category: 'Alat Pertanian', price: 145000, unit: 'unit', stock: 28, image: '/assets/products/ALT-SPRY-14M.svg' },
      { id: 'PRD-1068', sku: 'ALT-NOZ-SET', name: 'Nozzle Sprayer Kuningan Set', category: 'Alat Pertanian', price: 38000, unit: 'set', stock: 71, image: '/assets/products/ALT-NOZ-SET.svg' },
      { id: 'PRD-1069', sku: 'ALT-SELSPR-50', name: 'Selang Sprayer Pertanian 50m', category: 'Alat Pertanian', price: 165000, unit: 'roll', stock: 21, image: '/assets/products/ALT-SELSPR-50.svg' },
      { id: 'PRD-1070', sku: 'ALT-POMPA-1', name: 'Mesin Pompa Air Irigasi 1 PK', category: 'Alat Pertanian', price: 1250000, unit: 'unit', stock: 6, image: '/assets/products/ALT-POMPA-1.svg' },
      { id: 'PRD-1071', sku: 'ALT-POMPCL-1', name: 'Pompa Air Celup Listrik', category: 'Alat Pertanian', price: 685000, unit: 'unit', stock: 22, image: '/assets/products/ALT-POMPCL-1.svg' },
      { id: 'PRD-1072', sku: 'ALT-PARANG', name: 'Parang Baja Punggung Tebal', category: 'Alat Pertanian', price: 88000, unit: 'unit', stock: 95, image: '/assets/products/ALT-PARANG.svg' },
      { id: 'PRD-1073', sku: 'ALT-ARIT', name: 'Arit Rumput Baja', category: 'Alat Pertanian', price: 62000, unit: 'unit', stock: 113, image: '/assets/products/ALT-ARIT.svg' },
      { id: 'PRD-1074', sku: 'ALT-GARPU', name: 'Garpu Tanah Baja', category: 'Alat Pertanian', price: 74000, unit: 'unit', stock: 61, image: '/assets/products/ALT-GARPU.svg' },
      { id: 'PRD-1075', sku: 'ALT-SEKOP', name: 'Sekop Tanah Baja', category: 'Alat Pertanian', price: 79000, unit: 'unit', stock: 52, image: '/assets/products/ALT-SEKOP.svg' },
      { id: 'PRD-1076', sku: 'ALT-TIMBA', name: 'Timba Irigasi Plastik', category: 'Alat Pertanian', price: 25000, unit: 'unit', stock: 82, image: '/assets/products/ALT-TIMBA.svg' },
      { id: 'PRD-1077', sku: 'ALT-GEMB-10', name: 'Gembor Besi 10L', category: 'Alat Pertanian', price: 92000, unit: 'unit', stock: 63, image: '/assets/products/ALT-GEMB-10.svg' },
      { id: 'PRD-1078', sku: 'ALT-EMBER-20', name: 'Ember Plastik 20L', category: 'Alat Pertanian', price: 28000, unit: 'unit', stock: 107, image: '/assets/products/ALT-EMBER-20.svg' },
      { id: 'PRD-1079', sku: 'ALT-TERPAL-34', name: 'Terpal PE Ukuran 3x4m', category: 'Alat Pertanian', price: 115000, unit: 'lembar', stock: 22, image: '/assets/products/ALT-TERPAL-34.svg' },
      { id: 'PRD-1080', sku: 'ALT-JARING', name: 'Jaring Pengaman Tanaman 2x10m', category: 'Alat Pertanian', price: 95000, unit: 'roll', stock: 23, image: '/assets/products/ALT-JARING.svg' },
      { id: 'PRD-1081', sku: 'ALT-MULSA-80', name: 'Mulsa Plastik Hitam Perak 80cm', category: 'Alat Pertanian', price: 210000, unit: 'roll', stock: 35, image: '/assets/products/ALT-MULSA-80.svg' },
      { id: 'PRD-1082', sku: 'ALT-TALI-1', name: 'Tali Rafia Pertanian 1kg', category: 'Alat Pertanian', price: 24000, unit: 'gulung', stock: 86, image: '/assets/products/ALT-TALI-1.svg' },
      { id: 'PRD-1083', sku: 'HSL-BERAS-M25', name: 'Beras Medium Hasil Tani (25kg)', category: 'Hasil Tani', price: 275000, unit: 'karung', stock: 18, image: '/assets/products/HSL-BERAS-M25.svg' },
      { id: 'PRD-1084', sku: 'HSL-BERASMR-5', name: 'Beras Merah Organik (5kg)', category: 'Hasil Tani', price: 115000, unit: 'pak', stock: 38, image: '/assets/products/HSL-BERASMR-5.svg' },
      { id: 'PRD-1085', sku: 'HSL-GABAH-50', name: 'Gabah Kering Panen (50kg)', category: 'Hasil Tani', price: 295000, unit: 'karung', stock: 18, image: '/assets/products/HSL-GABAH-50.svg' },
      { id: 'PRD-1086', sku: 'HSL-JAGUNG-25', name: 'Jagung Pipil Premium (25kg)', category: 'Hasil Tani', price: 205000, unit: 'karung', stock: 31, image: '/assets/products/HSL-JAGUNG-25.svg' },
      { id: 'PRD-1087', sku: 'HSL-KDEL-25', name: 'Kedelai Kering (25kg)', category: 'Hasil Tani', price: 320000, unit: 'karung', stock: 17, image: '/assets/products/HSL-KDEL-25.svg' },
      { id: 'PRD-1088', sku: 'HSL-KCTG-25', name: 'Kacang Tanah Kering (25kg)', category: 'Hasil Tani', price: 410000, unit: 'karung', stock: 14, image: '/assets/products/HSL-KCTG-25.svg' },
      { id: 'PRD-1089', sku: 'HSL-GAPLEK-25', name: 'Singkong Kering Gaplek (25kg)', category: 'Hasil Tani', price: 145000, unit: 'karung', stock: 27, image: '/assets/products/HSL-GAPLEK-25.svg' },
      { id: 'PRD-1090', sku: 'HSL-UBI-10', name: 'Ubi Kayu Segar (10kg)', category: 'Hasil Tani', price: 65000, unit: 'karung', stock: 107, image: '/assets/products/HSL-UBI-10.svg' },
      { id: 'PRD-1091', sku: 'HSL-BWM-5', name: 'Bawang Merah Kupas (5kg)', category: 'Hasil Tani', price: 185000, unit: 'karung', stock: 47, image: '/assets/products/HSL-BWM-5.svg' },
      { id: 'PRD-1092', sku: 'HSL-BWP-5', name: 'Bawang Putih (5kg)', category: 'Hasil Tani', price: 235000, unit: 'karung', stock: 11, image: '/assets/products/HSL-BWP-5.svg' },
      { id: 'PRD-1093', sku: 'HSL-CABM-5', name: 'Cabai Merah Segar (5kg)', category: 'Hasil Tani', price: 165000, unit: 'karung', stock: 46, image: '/assets/products/HSL-CABM-5.svg' },
      { id: 'PRD-1094', sku: 'HSL-CABR-5', name: 'Cabai Rawit Segar (5kg)', category: 'Hasil Tani', price: 145000, unit: 'karung', stock: 10, image: '/assets/products/HSL-CABR-5.svg' },
      { id: 'PRD-1095', sku: 'HSL-TOMAT-10', name: 'Tomat Segar (10kg)', category: 'Hasil Tani', price: 85000, unit: 'karung', stock: 96, image: '/assets/products/HSL-TOMAT-10.svg' },
      { id: 'PRD-1096', sku: 'HSL-KENT-10', name: 'Kentang Granola (10kg)', category: 'Hasil Tani', price: 125000, unit: 'karung', stock: 14, image: '/assets/products/HSL-KENT-10.svg' },
      { id: 'PRD-1097', sku: 'HSL-WORT-10', name: 'Wortel Segar (10kg)', category: 'Hasil Tani', price: 95000, unit: 'karung', stock: 67, image: '/assets/products/HSL-WORT-10.svg' },
      { id: 'PRD-1098', sku: 'HSL-PISANG-1', name: 'Pisang Raja (1 sisir)', category: 'Hasil Tani', price: 28000, unit: 'sisir', stock: 59, image: '/assets/products/HSL-PISANG-1.svg' },
      { id: 'PRD-1099', sku: 'HSL-KELAPA-10', name: 'Kelapa Tua (10 butir)', category: 'Hasil Tani', price: 75000, unit: 'karung', stock: 113, image: '/assets/products/HSL-KELAPA-10.svg' },
      { id: 'PRD-1100', sku: 'HSL-TELUR-30', name: 'Telur Ayam Kampung (30 butir)', category: 'Hasil Tani', price: 95000, unit: 'pak', stock: 89, image: '/assets/products/HSL-TELUR-30.svg' },
  /* DUMMY-CATALOG:END */];

  const rupiah = (n) => 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID');
  const pad = (n) => String(n).padStart(2, '0');
  const nowIso = () => new Date().toISOString();

  function seed() {
    return { version: 1, products: SEED_PRODUCTS.map((p) => ({ ...p, active: true })), orders: [], counter: 1 };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) {
        const fresh = seed();
        localStorage.setItem(KEY, JSON.stringify(fresh));
        return fresh;
      }
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.products)) throw new Error('invalid');
      if (!Array.isArray(data.orders)) data.orders = [];
      if (!data.counter) data.counter = data.orders.length + 1;
      return data;
    } catch (e) {
      const fresh = seed();
      localStorage.setItem(KEY, JSON.stringify(fresh));
      return fresh;
    }
  }

  function save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
    try {
      const ch = new BroadcastChannel('agrisuite_shop_sync');
      ch.postMessage({ type: 'SHOP_UPDATED', at: Date.now() });
      ch.close();
    } catch (e) { /* BroadcastChannel opsional */ }
    global.dispatchEvent(new CustomEvent('agrishop:updated', { detail: data }));
    return data;
  }

  function onChange(cb) {
    window.addEventListener('storage', (e) => { if (e.key === KEY) cb(load()); });
    window.addEventListener('agrishop:updated', (e) => cb(e.detail));
    try {
      const ch = new BroadcastChannel('agrisuite_shop_sync');
      ch.onmessage = () => cb(load());
    } catch (e) { /* ignore */ }
  }

  function nextOrderCode(data) {
    const d = new Date();
    const code = `AGS-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${String(data.counter).padStart(3, '0')}`;
    data.counter += 1;
    return code;
  }

  /** Buat pesanan; memotong stok produk. */
  function createOrder({ customer, items, note, payment }) {
    const data = load();
    if (!items || !items.length) throw new Error('Keranjang kosong');

    const lines = items.map((it) => {
      const p = data.products.find((x) => x.id === it.id);
      if (!p || !p.active) throw new Error('Produk tidak tersedia: ' + it.id);
      if (p.stock < it.qty) throw new Error(`Stok ${p.name} hanya ${p.stock}`);
      return { id: p.id, name: p.name, price: p.price, qty: it.qty, unit: p.unit, subtotal: p.price * it.qty };
    });

    const total = lines.reduce((s, l) => s + l.subtotal, 0);
    const order = {
      id: 'ord_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      code: nextOrderCode(data),
      customer: {
        name: (customer.name || '').trim(),
        email: (customer.email || '').trim().toLowerCase(),
        phone: (customer.phone || '').trim(),
        address: (customer.address || '').trim()
      },
      note: (note || '').trim(),
      payment: payment || 'cod',
      items: lines,
      total,
      status: 'baru',
      createdAt: nowIso(),
      history: [{ status: 'baru', at: nowIso() }]
    };

    lines.forEach((l) => {
      const p = data.products.find((x) => x.id === l.id);
      if (p) p.stock = Math.max(0, p.stock - l.qty);
    });
    data.orders.unshift(order);
    save(data);
    return order;
  }

  function updateOrderStatus(orderId, status) {
    const data = load();
    const o = data.orders.find((x) => x.id === orderId);
    if (!o) return null;
    if (o.status === 'batal' && status !== 'batal') return o; // stok sudah dikembalikan
    if (status === 'batal' && o.status !== 'batal') {
      o.items.forEach((l) => {
        const p = data.products.find((x) => x.id === l.id);
        if (p) p.stock += l.qty;
      });
    }
    o.status = status;
    o.history = o.history || [];
    o.history.push({ status, at: nowIso() });
    save(data);
    return o;
  }

  function upsertProduct(product) {
    const data = load();
    const idx = data.products.findIndex((p) => p.id === product.id);
    if (idx >= 0) data.products[idx] = { ...data.products[idx], ...product };
    else {
      data.products.push({
        id: product.id || 'PRD-' + Date.now().toString().slice(-6),
        sku: product.sku || 'SKU-' + Date.now().toString().slice(-5),
        name: product.name,
        category: product.category || 'Lainnya',
        price: Number(product.price) || 0,
        unit: product.unit || 'unit',
        stock: Number(product.stock) || 0,
        image: product.image || 'https://placehold.co/600x450/278b4d/ffffff?text=' + encodeURIComponent(product.name || 'Produk'),
        active: product.active !== false
      });
    }
    save(data);
  }

  function toggleProduct(id, active) {
    const data = load();
    const p = data.products.find((x) => x.id === id);
    if (p) { p.active = active; save(data); }
  }

  function resetDemo() {
    const fresh = seed();
    fresh.counter = 1;
    const sampleNames = ['Pak Sutrisno', 'Bu Rina Wati', 'Kelompok Tani Sumber Rejeki', 'Pak Hendra', 'Bu Siti Aminah', 'Bu Lastri', 'Pak Bambang Riyanto', 'Bu Dewi Anggraini', 'Gapoktan Makmur', 'Pak Joko Prasetyo', 'Bu Sri Wahyuni', 'Pak Agus Salim'];
    const cities = ['Jl. Raya Sawangan No. 12, Magelang', 'Dusun Krajan RT 3/RW 2, Temanggung', 'Jl. Pertanian No. 45, Salatiga', 'Desa Sumberejo, Boyolali', 'Jl. Pasar Baru No. 8, Ungaran', 'Dusun Karanganyar RT 1, Purworejo', 'Jl. Merdeka No. 21, Wonosobo', 'Desa Candiroto, Temanggung', 'Jl. Raya Kertek, Wonosobo', 'Dusun Sumberjo, Magelang', 'Jl. Ahmad Yani No. 3, Parakan', 'Desa Ngadirejo, Temanggung'];
    const payments = ['cod', 'transfer', 'qris'];
    const ORDER_COUNT = 180;
    for (let i = 0; i < ORDER_COUNT; i++) {
      const picks = [];
      const n = 1 + (i % 4);
      for (let j = 0; j < n; j++) {
        const p = fresh.products[(i * 7 + j * 13) % fresh.products.length];
        if (picks.find((x) => x.id === p.id)) continue;
        const bulky = /karung|roll/.test(p.unit);
        picks.push({ id: p.id, name: p.name, price: p.price, qty: bulky ? 1 + ((i + j) % 4) : 1 + ((i + j) % 5), unit: p.unit, subtotal: 0 });
      }
      picks.forEach((l) => { l.subtotal = l.price * l.qty; });
      // Tersebar merata selama 12 bulan terakhir, deterministik.
      const dayOffset = Math.floor((i / ORDER_COUNT) * 364);
      const createdDate = new Date(Date.now() - dayOffset * 86400000);
      createdDate.setHours(8 + (i % 10), (i * 7) % 60, 0, 0);
      const created = createdDate.toISOString();
      const ageDays = dayOffset;
      let status = 'selesai';
      if (ageDays <= 2) status = i % 3 === 0 ? 'baru' : 'diproses';
      else if (ageDays <= 14) status = i % 4 === 0 ? 'diproses' : 'selesai';
      else if (i % 23 === 0) status = 'batal';
      fresh.orders.push({
        id: 'ord_seed_' + i,
        code: `AGS-${createdDate.getFullYear()}${pad(createdDate.getMonth() + 1)}${pad(createdDate.getDate())}-${String(fresh.counter + i).padStart(3, '0')}`,
        customer: { name: sampleNames[i % sampleNames.length], phone: '0812' + (3000000 + (i % sampleNames.length) * 12345 + Math.floor(i / sampleNames.length) * 777), address: cities[i % cities.length] },
        note: i % 17 === 0 ? 'Tolong kirim pagi hari.' : '',
        payment: payments[i % payments.length],
        items: picks,
        total: picks.reduce((s, l) => s + l.subtotal, 0),
        status,
        createdAt: created,
        history: [{ status: 'baru', at: created }]
      });
    }
    fresh.orders.reverse();
    fresh.counter += ORDER_COUNT;
    save(fresh);
    return fresh;
  }

  function stats(data) {
    data = data || load();
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const valid = data.orders.filter((o) => o.status !== 'batal');
    const revenue = valid.reduce((s, o) => s + o.total, 0);
    const todayOrders = valid.filter((o) => new Date(o.createdAt) >= today);
    const lowStock = data.products.filter((p) => p.active && p.stock <= 10);
    return {
      orders: data.orders.length,
      baru: data.orders.filter((o) => o.status === 'baru').length,
      diproses: data.orders.filter((o) => o.status === 'diproses').length,
      selesai: data.orders.filter((o) => o.status === 'selesai').length,
      batal: data.orders.filter((o) => o.status === 'batal').length,
      revenue,
      todayRevenue: todayOrders.reduce((s, o) => s + o.total, 0),
      todayCount: todayOrders.length,
      lowStock,
      products: data.products.filter((p) => p.active).length
    };
  }

  const STATUS_META = {
    baru: { label: 'Baru', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
    diproses: { label: 'Diproses', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
    disiapkan: { label: 'Disiapkan Gudang', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
    dikemas: { label: 'Dikemas', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
    siap_dikirim: { label: 'Siap dikirim', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    dikirim: { label: 'Dikirim', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
    dalam_perjalanan: { label: 'Dalam perjalanan', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
    sampai: { label: 'Sudah sampai', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    selesai: { label: 'Selesai', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    batal: { label: 'Dibatalkan', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
  };

  function login(username, password) {
    if (username.trim().toLowerCase() === DEMO_ADMIN.username && password === DEMO_ADMIN.password) {
      sessionStorage.setItem(ADMIN_KEY, JSON.stringify({ user: DEMO_ADMIN.username, at: Date.now() }));
      return true;
    }
    return false;
  }
  function isLoggedIn() {
    try { return !!JSON.parse(sessionStorage.getItem(ADMIN_KEY) || 'null'); } catch (e) { return false; }
  }
  function logout() { sessionStorage.removeItem(ADMIN_KEY); }

  /* ------------------------------------------------------------------ */
  /* Akun & sesi terpadu (customer + admin)                              */
  /* ------------------------------------------------------------------ */
  const hash = (s) => btoa(unescape(encodeURIComponent('agrishop:' + s)));

  function isAdminEmail(email) {
    return String(email || '').trim().toLowerCase() === ADMIN_EMAIL;
  }

  function accounts() {
    try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '[]'); } catch (e) { return []; }
  }
  function saveAccounts(list) { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list)); }

  function register({ name, email, phone, password }) {
    name = (name || '').trim();
    email = (email || '').trim().toLowerCase();
    phone = (phone || '').trim();
    if (!name || !email || !phone || !password) throw new Error('Semua kolom wajib diisi.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Format email tidak valid.');
    if (password.length < 6) throw new Error('Password minimal 6 karakter.');
    if (isAdminEmail(email)) throw new Error('Email tersebut khusus admin toko. Silakan masuk lewat tab admin.');
    const list = accounts();
    if (list.some((a) => a.email === email)) throw new Error('Email sudah terdaftar. Silakan masuk.');
    const acc = { name, email, phone, password: hash(password), createdAt: nowIso() };
    list.push(acc); saveAccounts(list);
    setSession({ role: 'customer', name, email, phone });
    return acc;
  }

  function loginAccount(email, password) {
    email = (email || '').trim().toLowerCase();
    if (!email || !password) throw new Error('Email dan password wajib diisi.');
    if (isAdminEmail(email)) {
      if (password !== DEMO_ADMIN.password) throw new Error('Password admin salah.');
      setSession({ role: 'admin', name: 'Admin Toko Tani', email });
      return { role: 'admin', name: 'Admin Toko Tani', email };
    }
    const acc = accounts().find((a) => a.email === email);
    if (!acc) throw new Error('Email belum terdaftar. Silakan daftar terlebih dahulu.');
    if (acc.password !== hash(password)) throw new Error('Password salah.');
    setSession({ role: 'customer', name: acc.name, email: acc.email, phone: acc.phone });
    return { role: 'customer', name: acc.name, email: acc.email, phone: acc.phone };
  }

  function setSession(session) {
    const isCustomer = session && session.role === 'customer';
    localStorage.setItem(isCustomer ? CUSTOMER_SESSION_KEY : STAFF_SESSION_KEY, JSON.stringify({ ...session, at: Date.now() }));
  }
  function getSession() {
    const key = location.pathname.indexOf('/toko') === 0 ? CUSTOMER_SESSION_KEY : STAFF_SESSION_KEY;
    try {
      const s = JSON.parse(localStorage.getItem(key) || 'null');
      if (s && s.role === 'cashier') {
        s.erp_role = s.erp_role || 'cashier';
        s.role = 'warehouse';
        s.redirect = '/page/gudang/';
        localStorage.setItem(key, JSON.stringify(s));
      }
      return s && s.role ? s : null;
    } catch (e) { return null; }
  }
  function clearSession(type) {
    localStorage.removeItem(type === 'customer' ? CUSTOMER_SESSION_KEY : STAFF_SESSION_KEY);
  }

  /* ------------------------------------------------------------------ */
  /* Akun ERP (owner / kasir / gudang) melalui backend                   */
  /* ------------------------------------------------------------------ */
  const STAFF_LANDING = {
    owner: '/page/erp/',
    admin: '/page/erp/',
    cashier: '/page/gudang/',
    warehouse: '/page/gudang/',
    customer: '/toko/'
  };

  function landingFor(role) { return STAFF_LANDING[role] || '/toko/'; }

  async function apiRequest(path, options) {
    const opts = Object.assign({ credentials: 'same-origin' }, options || {});
    if (opts.body && typeof opts.body !== 'string') {
      opts.headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
      opts.body = JSON.stringify(opts.body);
    }
    const res = await fetch(path, opts);
    let data = {};
    try { data = await res.json(); } catch (e) { data = {}; }
    if (!res.ok) throw new Error(data.error || 'Permintaan gagal. Status ' + res.status);
    return data;
  }

  /* ------------------------------------------------------------------ */
  /* Toko (Customer) — autentikasi & data melalui backend yang sama     */
  /* ------------------------------------------------------------------ */

  async function customerMe() {
    try {
      const data = await apiRequest('/api/customer/me', { method: 'GET' });
      if (!data.user) return null;
      setSession({ role: 'customer', name: data.user.name, email: data.user.email, phone: data.user.phone, id: data.user.id });
      return data.user;
    } catch (e) {
      return null;
    }
  }

  async function loginCustomer(email, password) {
    const data = await apiRequest('/api/customer/login', {
      method: 'POST',
      body: { email, password }
    });
    const u = data.user;
    setSession({ role: 'customer', name: u.name, email: u.email, phone: u.phone, id: u.id });
    return u;
  }

  /** Cek ketersediaan email/telepon sebelum submit; backend tetap memeriksa ulang. */
  async function checkCustomerAvailability({ email, phone }) {
    return apiRequest('/api/customer/check-availability', {
      method: 'POST',
      body: { email: email || '', phone: phone || '' }
    });
  }

  async function registerCustomer({ name, email, phone, password }) {
    const data = await apiRequest('/api/customer/register', {
      method: 'POST',
      body: { name, email, phone, password }
    });
    const u = data.user;
    setSession({ role: 'customer', name: u.name, email: u.email, phone: u.phone, id: u.id });
    return u;
  }

  async function logoutCustomer() {
    try { await apiRequest('/api/customer/logout', { method: 'POST' }); } catch (e) { /* abaikan */ }
    clearSession('customer');
  }

  /** Ambil katalog dari backend (sumber yang dipakai Gudang). */
  async function fetchCatalog() {
    const data = await apiRequest('/api/catalog', { method: 'GET' });
    return Array.isArray(data.products) ? data.products : [];
  }

  /** Simpan katalog dari halaman utama (Gudang) ke backend. */
  async function pushCatalog(products) {
    if (!Array.isArray(products)) return null;
    try {
      const data = await apiRequest('/api/catalog', { method: 'PUT', body: { products } });
      return data.products || null;
    } catch (e) {
      return null; // halaman tetap jalan walau backend sedang offline
    }
  }

  async function fetchOrders() {
    const data = await apiRequest('/api/orders', { method: 'GET' });
    return Array.isArray(data.orders) ? data.orders : [];
  }

  async function createOrderRemote(payload) {
    const data = await apiRequest('/api/orders', { method: 'POST', body: payload });
    return data.order;
  }

  async function updateOrderStatusRemote(id, status) {
    const data = await apiRequest('/api/orders/' + encodeURIComponent(id), { method: 'PATCH', body: { status } });
    return data.order;
  }

  async function orderActionRemote(id, action, payload = {}) {
    const data = await apiRequest('/api/orders/' + encodeURIComponent(id) + '/action', {
      method: 'PATCH',
      body: Object.assign({ action }, payload)
    });
    return data.order;
  }

  async function updatePaymentStatusRemote(id, status) {
    const data = await apiRequest('/api/orders/' + encodeURIComponent(id) + '/payment', {
      method: 'PATCH',
      body: { status }
    });
    return data.order;
  }

  async function fetchPaymentMethods() {
    const data = await apiRequest('/api/payment-methods', { method: 'GET' });
    return Array.isArray(data.methods) ? data.methods : [];
  }

  async function recordPosSale(payload) {
    const data = await apiRequest('/api/pos/sales', { method: 'POST', body: payload });
    return data;
  }

  /** Cerminkan data backend ke cache localStorage lama (dipakai panel admin). */
  async function syncBackendSnapshot() {
    try {
      const [catalog, orders] = await Promise.all([
        apiRequest('/api/catalog', { method: 'GET' }),
        apiRequest('/api/orders', { method: 'GET' })
      ]);
      const data = load();
      data.products = Array.isArray(catalog.products) ? catalog.products : data.products;
      data.orders = Array.isArray(orders.orders) ? orders.orders : data.orders;
      save(data);
      return data;
    } catch (e) {
      return load();
    }
  }

  /** Login staf: role asli disimpan di erp_role, role 'admin' dipakai panel lama. */
  async function loginStaff(email, password, accountType) {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email, password, ...(accountType ? { accountType } : {}) }
    });
    const u = data.user;
    const sessionRole = u.role === 'owner' ? 'admin' : u.role;
    setSession({
      role: sessionRole,
      erp_role: u.role,
      name: u.name,
      email: u.email,
      redirect: u.redirect || landingFor(sessionRole)
    });
    return Object.assign({}, u, { role: sessionRole, redirect: u.redirect || landingFor(sessionRole) });
  }

  async function logoutAllAsync() {
    try { await apiRequest('/api/auth/logout', { method: 'POST' }); } catch (e) { /* abaikan */ }
    clearSession('staff');
    logout();
  }

  function logoutAll() {
    try {
      fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin', keepalive: true });
    } catch (e) { /* abaikan */ }
    clearSession('staff');
    logout();
  }

  /** Arahkan ke login bila sesi tidak sesuai; kembalikan sesi aktif. */
  function requireRole(role, nextPath) {
    const s = getSession();
    if (!s) {
      const next = encodeURIComponent(nextPath || location.pathname);
      const wantsCustomer = (Array.isArray(role) ? role : [role]).includes('customer');
      location.replace((wantsCustomer ? '/toko/login/' : '/page/login/') + '?next=' + next);
      return null;
    }
    const allowed = Array.isArray(role) ? role : [role];
    if (allowed.length && !allowed.includes(s.role)) {
      location.replace(landingFor(s.role));
      return null;
    }
    return s;
  }

  function ordersOf(email, phone) {
    const e = String(email || '').toLowerCase();
    const p = String(phone || '').replace(/\D/g, '');
    return load().orders.filter((o) => {
      const oe = (o.customer.email || '').toLowerCase();
      const op = (o.customer.phone || '').replace(/\D/g, '');
      return (e && oe === e) || (!oe && p && op === p);
    });
  }

  global.AgriShop = {
    KEY, DEMO_ADMIN, ADMIN_EMAIL, SEED_PRODUCTS, STATUS_META,
    rupiah, load, save, onChange, createOrder, updateOrderStatus,
    upsertProduct, toggleProduct, resetDemo, stats,
    login, isLoggedIn, logout,
    isAdminEmail, register, loginAccount, loginStaff, setSession, getSession, clearSession,
    logoutAll, logoutAllAsync, requireRole, landingFor, ordersOf,
    customerMe, loginCustomer, registerCustomer, checkCustomerAvailability, logoutCustomer,
    fetchCatalog, pushCatalog, fetchOrders, createOrderRemote, updateOrderStatusRemote,
    orderActionRemote, updatePaymentStatusRemote, fetchPaymentMethods, recordPosSale, syncBackendSnapshot
  };
})(window);
