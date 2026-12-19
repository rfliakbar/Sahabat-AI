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
      { id: 'PRD-2001', sku: 'PST-01', name: "Pestisida Nabati Neem Oil 500 ml", category: 'Produk Pertanian', price: 52000, unit: 'botol', stock: 74, image: '/assets/products/category-pst.svg' },
      { id: 'PRD-2002', sku: 'PST-02', name: "Herbisida Glifosat 480 SL 1 L", category: 'Produk Pertanian', price: 61000, unit: 'botol', stock: 75, image: '/assets/products/category-pst.svg' },
      { id: 'PRD-2003', sku: 'PST-03', name: "Insektisida Abamektin 100 ml", category: 'Produk Pertanian', price: 39000, unit: 'botol', stock: 76, image: '/assets/products/category-pst.svg' },
      { id: 'PRD-2004', sku: 'PST-04', name: "Fungisida Mankozeb 500 g", category: 'Produk Pertanian', price: 45000, unit: 'pak', stock: 77, image: '/assets/products/category-pst.svg' },
      { id: 'PRD-2005', sku: 'PST-05', name: "Fungisida Tembaga 250 g", category: 'Produk Pertanian', price: 42000, unit: 'pak', stock: 78, image: '/assets/products/category-pst.svg' },
      { id: 'PRD-2006', sku: 'PST-06', name: "Rodentisida Umpan Tikus 100 g", category: 'Produk Pertanian', price: 18000, unit: 'pak', stock: 79, image: '/assets/products/category-pst.svg' },
      { id: 'PRD-2007', sku: 'PST-07', name: "Moluskisida Pengendali Keong 250 g", category: 'Produk Pertanian', price: 17000, unit: 'pak', stock: 80, image: '/assets/products/category-pst.svg' },
      { id: 'PRD-2008', sku: 'PST-08', name: "Pestisida Nabati Serai Wangi 500 ml", category: 'Produk Pertanian', price: 36000, unit: 'botol', stock: 81, image: '/assets/products/category-pst.svg' },
      { id: 'PRD-2009', sku: 'PST-09', name: "Perangkap Lalat Buah 10 pcs", category: 'Produk Pertanian', price: 25000, unit: 'pak', stock: 82, image: '/assets/products/category-pst.svg' },
      { id: 'PRD-2010', sku: 'PST-10', name: "Perekat Perata Tanaman 100 ml", category: 'Produk Pertanian', price: 22000, unit: 'botol', stock: 83, image: '/assets/products/category-pst.svg' },
      { id: 'PRD-2011', sku: 'PPK-01', name: "Pupuk Urea 50 kg", category: 'Pupuk', price: 185000, unit: 'karung', stock: 84, image: '/assets/products/category-ppk.svg' },
      { id: 'PRD-2012', sku: 'PPK-02', name: "Pupuk NPK 16-16-16 1 kg", category: 'Pupuk', price: 25000, unit: 'pak', stock: 85, image: '/assets/products/category-ppk.svg' },
      { id: 'PRD-2013', sku: 'PPK-03', name: "Pupuk SP-36 50 kg", category: 'Pupuk', price: 195000, unit: 'karung', stock: 25, image: '/assets/products/category-ppk.svg' },
      { id: 'PRD-2014', sku: 'PPK-04', name: "Pupuk KCL 50 kg", category: 'Pupuk', price: 285000, unit: 'karung', stock: 26, image: '/assets/products/category-ppk.svg' },
      { id: 'PRD-2015', sku: 'PPK-05', name: "Pupuk ZA 50 kg", category: 'Pupuk', price: 165000, unit: 'karung', stock: 27, image: '/assets/products/category-ppk.svg' },
      { id: 'PRD-2016', sku: 'PPK-06', name: "Pupuk Kompos Organik 10 kg", category: 'Pupuk', price: 38000, unit: 'karung', stock: 28, image: '/assets/products/category-ppk.svg' },
      { id: 'PRD-2017', sku: 'PPK-07', name: "Pupuk Kandang Fermentasi 20 kg", category: 'Pupuk', price: 48000, unit: 'karung', stock: 29, image: '/assets/products/category-ppk.svg' },
      { id: 'PRD-2018', sku: 'PPK-08', name: "Pupuk Dolomit 25 kg", category: 'Pupuk', price: 68000, unit: 'karung', stock: 30, image: '/assets/products/category-ppk.svg' },
      { id: 'PRD-2019', sku: 'PPK-09', name: "Pupuk Cair Organik 1 L", category: 'Pupuk', price: 30000, unit: 'botol', stock: 31, image: '/assets/products/category-ppk.svg' },
      { id: 'PRD-2020', sku: 'PPK-10', name: "Pupuk MKP 1 kg", category: 'Pupuk', price: 62000, unit: 'pak', stock: 32, image: '/assets/products/category-ppk.svg' },
      { id: 'PRD-2021', sku: 'BNH-01', name: "Benih Padi Inpari 32 5 kg", category: 'Benih dan Bibit', price: 78000, unit: 'pak', stock: 33, image: '/assets/products/category-bnh.svg' },
      { id: 'PRD-2022', sku: 'BNH-02', name: "Benih Jagung Hibrida 1 kg", category: 'Benih dan Bibit', price: 65000, unit: 'pak', stock: 34, image: '/assets/products/category-bnh.svg' },
      { id: 'PRD-2023', sku: 'BNH-03', name: "Benih Cabai Rawit 100 g", category: 'Benih dan Bibit', price: 48000, unit: 'pak', stock: 35, image: '/assets/products/category-bnh.svg' },
      { id: 'PRD-2024', sku: 'BNH-04', name: "Benih Tomat Servo F1 50 g", category: 'Benih dan Bibit', price: 39000, unit: 'pak', stock: 36, image: '/assets/products/category-bnh.svg' },
      { id: 'PRD-2025', sku: 'BNH-05', name: "Benih Terong Ungu 50 g", category: 'Benih dan Bibit', price: 28000, unit: 'pak', stock: 37, image: '/assets/products/category-bnh.svg' },
      { id: 'PRD-2026', sku: 'BNH-06', name: "Benih Mentimun 100 g", category: 'Benih dan Bibit', price: 34000, unit: 'pak', stock: 38, image: '/assets/products/category-bnh.svg' },
      { id: 'PRD-2027', sku: 'BNH-07', name: "Benih Kangkung 250 g", category: 'Benih dan Bibit', price: 22000, unit: 'pak', stock: 39, image: '/assets/products/category-bnh.svg' },
      { id: 'PRD-2028', sku: 'BNH-08', name: "Benih Bayam Hijau 100 g", category: 'Benih dan Bibit', price: 18000, unit: 'pak', stock: 40, image: '/assets/products/category-bnh.svg' },
      { id: 'PRD-2029', sku: 'BNH-09', name: "Bibit Jeruk Siam", category: 'Benih dan Bibit', price: 35000, unit: 'batang', stock: 41, image: '/assets/products/category-bnh.svg' },
      { id: 'PRD-2030', sku: 'BNH-10', name: "Bibit Alpukat Mentega", category: 'Benih dan Bibit', price: 55000, unit: 'batang', stock: 42, image: '/assets/products/category-bnh.svg' },
      { id: 'PRD-2031', sku: 'ALT-01', name: "Cangkul Baja Gagang Kayu", category: 'Peralatan Pertanian', price: 98000, unit: 'unit', stock: 43, image: '/assets/products/category-alt.svg' },
      { id: 'PRD-2032', sku: 'ALT-02', name: "Sprayer Manual 16 L", category: 'Peralatan Pertanian', price: 165000, unit: 'unit', stock: 44, image: '/assets/products/category-alt.svg' },
      { id: 'PRD-2033', sku: 'ALT-03', name: "Sprayer Elektrik 16 L", category: 'Peralatan Pertanian', price: 485000, unit: 'unit', stock: 22, image: '/assets/products/category-alt.svg' },
      { id: 'PRD-2034', sku: 'ALT-04', name: "Pompa Air Irigasi 1 PK", category: 'Peralatan Pertanian', price: 1250000, unit: 'unit', stock: 23, image: '/assets/products/category-alt.svg' },
      { id: 'PRD-2035', sku: 'ALT-05', name: "Arit Baja Tajam", category: 'Peralatan Pertanian', price: 58000, unit: 'unit', stock: 47, image: '/assets/products/category-alt.svg' },
      { id: 'PRD-2036', sku: 'ALT-06', name: "Parang Kebun 40 cm", category: 'Peralatan Pertanian', price: 85000, unit: 'unit', stock: 48, image: '/assets/products/category-alt.svg' },
      { id: 'PRD-2037', sku: 'ALT-07', name: "Sekop Tanah Baja", category: 'Peralatan Pertanian', price: 78000, unit: 'unit', stock: 49, image: '/assets/products/category-alt.svg' },
      { id: 'PRD-2038', sku: 'ALT-08', name: "Garpu Pengolah Tanah", category: 'Peralatan Pertanian', price: 72000, unit: 'unit', stock: 50, image: '/assets/products/category-alt.svg' },
      { id: 'PRD-2039', sku: 'ALT-09', name: "Gembor Siram 10 L", category: 'Peralatan Pertanian', price: 45000, unit: 'unit', stock: 51, image: '/assets/products/category-alt.svg' },
      { id: 'PRD-2040', sku: 'ALT-10', name: "Mesin Pemotong Rumput", category: 'Peralatan Pertanian', price: 875000, unit: 'unit', stock: 12, image: '/assets/products/category-alt.svg' },
      { id: 'PRD-2041', sku: 'PLK-01', name: "Selang Irigasi 1 inch 50 m", category: 'Perlengkapan Pertanian', price: 215000, unit: 'roll', stock: 53, image: '/assets/products/category-plk.svg' },
      { id: 'PRD-2042', sku: 'PLK-02', name: "Mulsa Plastik Hitam Perak 80 cm", category: 'Perlengkapan Pertanian', price: 225000, unit: 'roll', stock: 54, image: '/assets/products/category-plk.svg' },
      { id: 'PRD-2043', sku: 'PLK-03', name: "Terpal Plastik 3 x 4 m", category: 'Perlengkapan Pertanian', price: 118000, unit: 'lembar', stock: 55, image: '/assets/products/category-plk.svg' },
      { id: 'PRD-2044', sku: 'PLK-04', name: "Tali Rafia 1 kg", category: 'Perlengkapan Pertanian', price: 26000, unit: 'gulung', stock: 56, image: '/assets/products/category-plk.svg' },
      { id: 'PRD-2045', sku: 'PLK-05', name: "Polybag Tanaman 20 x 20 cm", category: 'Perlengkapan Pertanian', price: 18000, unit: 'pak', stock: 57, image: '/assets/products/category-plk.svg' },
      { id: 'PRD-2046', sku: 'PLK-06', name: "Tray Semai 105 Lubang", category: 'Perlengkapan Pertanian', price: 22000, unit: 'pcs', stock: 58, image: '/assets/products/category-plk.svg' },
      { id: 'PRD-2047', sku: 'PLK-07', name: "Jaring Pelindung Tanaman 2 x 10 m", category: 'Perlengkapan Pertanian', price: 98000, unit: 'roll', stock: 59, image: '/assets/products/category-plk.svg' },
      { id: 'PRD-2048', sku: 'PLK-08', name: "Gunting Pangkas Tanaman", category: 'Perlengkapan Pertanian', price: 42000, unit: 'unit', stock: 60, image: '/assets/products/category-plk.svg' },
      { id: 'PRD-2049', sku: 'PLK-09', name: "Pot Plastik Tanaman 30 cm", category: 'Perlengkapan Pertanian', price: 15000, unit: 'pcs', stock: 61, image: '/assets/products/category-plk.svg' },
      { id: 'PRD-2050', sku: 'PLK-10', name: "Ajir Bambu Tanaman 1 m", category: 'Perlengkapan Pertanian', price: 12000, unit: 'ikat', stock: 62, image: '/assets/products/category-plk.svg' },
      { id: 'PRD-2051', sku: 'IKN-01', name: "Pelet Ikan Lele Protein 30% 1 kg", category: 'Produk Perikanan', price: 14500, unit: 'pak', stock: 63, image: '/assets/products/category-ikn.svg' },
      { id: 'PRD-2052', sku: 'IKN-02', name: "Pelet Ikan Nila 1 kg", category: 'Produk Perikanan', price: 13500, unit: 'pak', stock: 64, image: '/assets/products/category-ikn.svg' },
      { id: 'PRD-2053', sku: 'IKN-03', name: "Pakan Ikan Gurame 1 kg", category: 'Produk Perikanan', price: 16000, unit: 'pak', stock: 65, image: '/assets/products/category-ikn.svg' },
      { id: 'PRD-2054', sku: 'IKN-04', name: "Pakan Ikan Mas 1 kg", category: 'Produk Perikanan', price: 14000, unit: 'pak', stock: 66, image: '/assets/products/category-ikn.svg' },
      { id: 'PRD-2055', sku: 'IKN-05', name: "Pelet Apung Ikan 5 kg", category: 'Produk Perikanan', price: 72000, unit: 'karung', stock: 67, image: '/assets/products/category-ikn.svg' },
      { id: 'PRD-2056', sku: 'IKN-06', name: "Pelet Tenggelam Ikan 5 kg", category: 'Produk Perikanan', price: 65000, unit: 'karung', stock: 68, image: '/assets/products/category-ikn.svg' },
      { id: 'PRD-2057', sku: 'IKN-07', name: "Pakan Benih Ikan Starter 500 g", category: 'Produk Perikanan', price: 18000, unit: 'pak', stock: 69, image: '/assets/products/category-ikn.svg' },
      { id: 'PRD-2058', sku: 'IKN-08', name: "Probiotik Kolam Ikan 1 L", category: 'Produk Perikanan', price: 48000, unit: 'botol', stock: 70, image: '/assets/products/category-ikn.svg' },
      { id: 'PRD-2059', sku: 'IKN-09', name: "Vitamin Ikan 100 ml", category: 'Produk Perikanan', price: 26000, unit: 'botol', stock: 71, image: '/assets/products/category-ikn.svg' },
      { id: 'PRD-2060', sku: 'IKN-10', name: "Kapur Dolomit Kolam 5 kg", category: 'Produk Perikanan', price: 25000, unit: 'pak', stock: 72, image: '/assets/products/category-ikn.svg' },
      { id: 'PRD-2061', sku: 'TRN-01', name: "Pur Ayam Pedaging Starter 50 kg", category: 'Produk Peternakan', price: 425000, unit: 'karung', stock: 16, image: '/assets/products/category-trn.svg' },
      { id: 'PRD-2062', sku: 'TRN-02', name: "Pur Ayam Pedaging Finisher 50 kg", category: 'Produk Peternakan', price: 410000, unit: 'karung', stock: 17, image: '/assets/products/category-trn.svg' },
      { id: 'PRD-2063', sku: 'TRN-03', name: "Pur Ayam Petelur 50 kg", category: 'Produk Peternakan', price: 395000, unit: 'karung', stock: 18, image: '/assets/products/category-trn.svg' },
      { id: 'PRD-2064', sku: 'TRN-04', name: "Pur Bebek Petelur 50 kg", category: 'Produk Peternakan', price: 385000, unit: 'karung', stock: 19, image: '/assets/products/category-trn.svg' },
      { id: 'PRD-2065', sku: 'TRN-05', name: "Pakan Konsentrat Sapi 25 kg", category: 'Produk Peternakan', price: 185000, unit: 'karung', stock: 77, image: '/assets/products/category-trn.svg' },
      { id: 'PRD-2066', sku: 'TRN-06', name: "Pakan Kambing Fermentasi 20 kg", category: 'Produk Peternakan', price: 68000, unit: 'karung', stock: 78, image: '/assets/products/category-trn.svg' },
      { id: 'PRD-2067', sku: 'TRN-07', name: "Pakan Burung Puyuh 25 kg", category: 'Produk Peternakan', price: 195000, unit: 'karung', stock: 79, image: '/assets/products/category-trn.svg' },
      { id: 'PRD-2068', sku: 'TRN-08', name: "Dedak Halus 25 kg", category: 'Produk Peternakan', price: 95000, unit: 'karung', stock: 80, image: '/assets/products/category-trn.svg' },
      { id: 'PRD-2069', sku: 'TRN-09', name: "Jagung Giling Pakan Ternak 25 kg", category: 'Produk Peternakan', price: 135000, unit: 'karung', stock: 81, image: '/assets/products/category-trn.svg' },
      { id: 'PRD-2070', sku: 'TRN-10', name: "Mineral Blok Ternak 2 kg", category: 'Produk Peternakan', price: 32000, unit: 'pcs', stock: 82, image: '/assets/products/category-trn.svg' },
      { id: 'PRD-2071', sku: 'PET-01', name: "Makanan Kucing Adult Tuna 1 kg", category: 'Produk Hewan Peliharaan', price: 38000, unit: 'pak', stock: 83, image: '/assets/products/category-pet.svg' },
      { id: 'PRD-2072', sku: 'PET-02', name: "Makanan Kucing Kitten 1 kg", category: 'Produk Hewan Peliharaan', price: 42000, unit: 'pak', stock: 84, image: '/assets/products/category-pet.svg' },
      { id: 'PRD-2073', sku: 'PET-03', name: "Makanan Kucing Adult Chicken 1 kg", category: 'Produk Hewan Peliharaan', price: 39000, unit: 'pak', stock: 85, image: '/assets/products/category-pet.svg' },
      { id: 'PRD-2074', sku: 'PET-04', name: "Makanan Anjing Adult 1 kg", category: 'Produk Hewan Peliharaan', price: 45000, unit: 'pak', stock: 25, image: '/assets/products/category-pet.svg' },
      { id: 'PRD-2075', sku: 'PET-05', name: "Makanan Anjing Puppy 1 kg", category: 'Produk Hewan Peliharaan', price: 48000, unit: 'pak', stock: 26, image: '/assets/products/category-pet.svg' },
      { id: 'PRD-2076', sku: 'PET-06', name: "Pasir Kucing Bentonite 5 L", category: 'Produk Hewan Peliharaan', price: 32000, unit: 'pak', stock: 27, image: '/assets/products/category-pet.svg' },
      { id: 'PRD-2077', sku: 'PET-07', name: "Pasir Kucing Wangi 10 L", category: 'Produk Hewan Peliharaan', price: 58000, unit: 'pak', stock: 28, image: '/assets/products/category-pet.svg' },
      { id: 'PRD-2078', sku: 'PET-08', name: "Snack Kucing Tuna 60 g", category: 'Produk Hewan Peliharaan', price: 18000, unit: 'pak', stock: 29, image: '/assets/products/category-pet.svg' },
      { id: 'PRD-2079', sku: 'PET-09', name: "Shampoo Kucing 250 ml", category: 'Produk Hewan Peliharaan', price: 28000, unit: 'botol', stock: 30, image: '/assets/products/category-pet.svg' },
      { id: 'PRD-2080', sku: 'PET-10', name: "Vitamin Kucing 30 tablet", category: 'Produk Hewan Peliharaan', price: 35000, unit: 'botol', stock: 31, image: '/assets/products/category-pet.svg' },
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
