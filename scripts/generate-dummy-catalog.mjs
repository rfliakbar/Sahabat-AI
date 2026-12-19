/**
 * Generator katalog dummy Toko Mertani.
 * Satu sumber kebenaran untuk 100 produk (5 kategori x 20 item).
 * Menulis blok katalog di antara penanda DUMMY-CATALOG:START/END pada:
 *   - page/erp/assets/data.js      (PRODUCTS, dengan cost & rak)
 *   - page/shop/store.js           (SEED_PRODUCTS, dengan stok)
 *   - worker.js                    (SEED_CATALOG server)
 * dan menghasilkan gambar produk lokal assets/products/<SKU>.svg.
 * Jalankan: node scripts/generate-dummy-catalog.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// 14 produk lama dipertahankan (id & harga sama), 86 sisanya baru.
const EXISTING = [
  { id: 'PRD-1001', sku: 'BNH-PADI-32', name: 'Benih Padi Unggul Inpari 32 (5kg)', category: 'Benih', price: 75000, unit: 'karung' },
  { id: 'PRD-1002', sku: 'PPK-NPK-16', name: 'Pupuk NPK Mutiara 16-16-16 (1kg)', category: 'Pupuk', price: 22000, unit: 'karung' },
  { id: 'PRD-1003', sku: 'PST-ORG-500', name: 'Pestisida Nabati Neem Oil 500ml', category: 'Pestisida', price: 48000, unit: 'botol' },
  { id: 'PRD-1004', sku: 'ALT-SPRY-16L', name: 'Tangki Sprayer Elektrik Pertanian 16L', category: 'Alat Pertanian', price: 465000, unit: 'unit' },
  { id: 'PRD-1005', sku: 'PPK-UREA-50', name: 'Pupuk Urea Premium (50kg)', category: 'Pupuk', price: 185000, unit: 'karung' },
  { id: 'PRD-1006', sku: 'BNH-JAGUNG-1', name: 'Benih Jagung Hibrida Bisi-18 (1kg)', category: 'Benih', price: 62000, unit: 'pak' },
  { id: 'PRD-1007', sku: 'PST-GLIF-1L', name: 'Herbisida Glifosat 480 SL (1L)', category: 'Pestisida', price: 58000, unit: 'botol' },
  { id: 'PRD-1008', sku: 'ALT-CANGKUL', name: 'Cangkul Baja Handle Kayu', category: 'Alat Pertanian', price: 95000, unit: 'unit' },
  { id: 'PRD-1009', sku: 'ALT-SELANG-50', name: 'Selang Irigasi PE 1 inch (50m)', category: 'Alat Pertanian', price: 210000, unit: 'roll' },
  { id: 'PRD-1010', sku: 'HSL-BERAS-25', name: 'Beras Premium Hasil Tani (25kg)', category: 'Hasil Tani', price: 320000, unit: 'karung' },
  { id: 'PRD-1011', sku: 'PPK-KMPK-25', name: 'Pupuk KCL / MOP (25kg)', category: 'Pupuk', price: 145000, unit: 'karung' },
  { id: 'PRD-1012', sku: 'PST-INSEK-250', name: 'Insektisida Cair 250ml', category: 'Pestisida', price: 39000, unit: 'botol' },
  { id: 'PRD-1013', sku: 'HSL-JAGUNG-50', name: 'Jagung Pipil Kering (50kg)', category: 'Hasil Tani', price: 385000, unit: 'karung' },
  { id: 'PRD-1014', sku: 'ALT-GEMBOR', name: 'Gembor Semprot 5L', category: 'Alat Pertanian', price: 68000, unit: 'unit' },
];

// [nama, sku, harga, satuan] per kategori, tanpa 14 item lama di atas.
const NEW_BY_CATEGORY = {
  Benih: [
    ['Benih Padi Ciherang (5kg)', 'BNH-PADI-CIH', 72000, 'karung'],
    ['Benih Padi Mikongga (5kg)', 'BNH-PADI-MIK', 69000, 'karung'],
    ['Benih Jagung Hibrida Pioneer P36 (1kg)', 'BNH-JGB-P36', 185000, 'pak'],
    ['Benih Jagung Manis Asia (1kg)', 'BNH-JGM-ASIA', 54000, 'pak'],
    ['Benih Cabai Rawit Unggulan (100g)', 'BNH-CABAI-100', 48000, 'pak'],
    ['Benih Cabai Merah Besar (100g)', 'BNH-CABM-100', 65000, 'pak'],
    ['Benih Tomat Servo F1 (50g)', 'BNH-TOMAT-50', 39000, 'pak'],
    ['Benih Terong Ungu (50g)', 'BNH-TERONG-50', 28000, 'pak'],
    ['Benih Mentimun Hercules (100g)', 'BNH-MENTIM-100', 34000, 'pak'],
    ['Benih Kacang Panjang (250g)', 'BNH-KCPJ-250', 31000, 'pak'],
    ['Benih Bayam Hijau (100g)', 'BNH-BAYAM-100', 18000, 'pak'],
    ['Benih Kangkung Bangkok (250g)', 'BNH-KANGK-250', 22000, 'pak'],
    ['Benih Sawi Hijau (100g)', 'BNH-SAWI-100', 20000, 'pak'],
    ['Benih Semangka Inul (100g)', 'BNH-SEMANG-100', 88000, 'pak'],
    ['Benih Melon Golden (50g)', 'BNH-MELON-50', 56000, 'pak'],
    ['Benih Kedelai Anjasmoro (1kg)', 'BNH-KDEL-1', 45000, 'kg'],
    ['Benih Kacang Tanah (1kg)', 'BNH-KCTG-1', 52000, 'kg'],
    ['Benih Bawang Merah (1kg)', 'BNH-BWM-1', 78000, 'kg'],
  ],
  Pupuk: [
    ['Pupuk Urea Non Subsidi (50kg)', 'PPK-UREA-NS50', 210000, 'karung'],
    ['Pupuk ZA Amonium Sulfat (50kg)', 'PPK-ZA-50', 165000, 'karung'],
    ['Pupuk TSP SP36 (50kg)', 'PPK-SP36-50', 195000, 'karung'],
    ['Pupuk Kompos Organik (10kg)', 'PPK-KOMP-10', 38000, 'karung'],
    ['Pupuk Kandang Kambing Fermentasi (20kg)', 'PPK-KK-20', 45000, 'karung'],
    ['Pupuk NPK Phonska (25kg)', 'PPK-PHONSKA-25', 135000, 'karung'],
    ['Pupuk NPK Grower (1kg)', 'PPK-GROW-1', 26000, 'pak'],
    ['Pupuk Daun Gondasil D (100g)', 'PPK-GOND-100', 15000, 'pak'],
    ['Pupuk Gandasil B Buah (100g)', 'PPK-GAND-B100', 17000, 'pak'],
    ['Pupuk MKP Pak Tani (1kg)', 'PPK-MKP-1', 58000, 'pak'],
    ['Pupuk Kalsium Dolomit (25kg)', 'PPK-DOLOM-25', 68000, 'karung'],
    ['Pupuk Kieserit Magnesium (1kg)', 'PPK-KIES-1', 32000, 'pak'],
    ['Pupuk Mikronutrien Multimicro (500g)', 'PPK-MICRO-500', 42000, 'botol'],
    ['Pupuk Cair Organik POC (1L)', 'PPK-POC-1', 28000, 'botol'],
    ['Pupuk Humus Tanah (10kg)', 'PPK-HUMUS-10', 35000, 'karung'],
    ['Pupuk BioBoost Hayati (500ml)', 'PPK-BIO-500', 46000, 'botol'],
    ['Pupuk NPK 15-15-15 Cap Pak Tani (1kg)', 'PPK-NPK15-1', 24000, 'pak'],
  ],
  Pestisida: [
    ['Insektisida Imidakloprid 250ml', 'PST-IMID-250', 52000, 'botol'],
    ['Fungisida Mankozeb 80 WP (500g)', 'PST-MANK-500', 64000, 'pak'],
    ['Fungisida Tembaga Hidroksida (250g)', 'PST-TEMB-250', 44000, 'pak'],
    ['Akarisida Abamektin (100ml)', 'PST-ABAM-100', 38000, 'botol'],
    ['Herbisida Paraquat 276 SL (1L)', 'PST-PARA-1', 72000, 'botol'],
    ['Herbisida Pra Tumbuh Atrazin (500ml)', 'PST-ATRA-500', 54000, 'botol'],
    ['Rodentisida Umpan Tikus (100g)', 'PST-TIKUS-100', 18000, 'pak'],
    ['Moluskisida Keong Mas (250g)', 'PST-KEONG-250', 16000, 'pak'],
    ['Zat Pengatur Tumbuh Giberelin (10ml)', 'PST-GIB-10', 22000, 'botol'],
    ['Pestisida Nabati Serai Wangi (500ml)', 'PST-SERAI-500', 35000, 'botol'],
    ['Lembar Perekat Kuning Perangkap Lalat (10 lembar)', 'PST-LEM-10', 15000, 'pak'],
    ['Perangkap Lalat Buah Metil Eugenol (100ml)', 'PST-METIL-100', 26000, 'botol'],
    ['Fungisida Belerang WP (500g)', 'PST-BEL-500', 30000, 'pak'],
    ['Bakterisida Antibiotik Tanaman (100g)', 'PST-BAKT-100', 34000, 'pak'],
    ['Insektisida Granul Sistemik (1kg)', 'PST-GRAN-1', 42000, 'pak'],
    ['Minyak Atsiri Pengusir Hama (250ml)', 'PST-ATSIRI-250', 31000, 'botol'],
    ['Kapur Belerang Pembasmi Jamur (1L)', 'PST-KAPUR-1', 29000, 'botol'],
  ],
  'Alat Pertanian': [
    ['Sprayer Manual Tekan 14L', 'ALT-SPRY-14M', 145000, 'unit'],
    ['Nozzle Sprayer Kuningan Set', 'ALT-NOZ-SET', 38000, 'set'],
    ['Selang Sprayer Pertanian 50m', 'ALT-SELSPR-50', 165000, 'roll'],
    ['Mesin Pompa Air Irigasi 1 PK', 'ALT-POMPA-1', 1250000, 'unit'],
    ['Pompa Air Celup Listrik', 'ALT-POMPCL-1', 685000, 'unit'],
    ['Parang Baja Punggung Tebal', 'ALT-PARANG', 88000, 'unit'],
    ['Arit Rumput Baja', 'ALT-ARIT', 62000, 'unit'],
    ['Garpu Tanah Baja', 'ALT-GARPU', 74000, 'unit'],
    ['Sekop Tanah Baja', 'ALT-SEKOP', 79000, 'unit'],
    ['Timba Irigasi Plastik', 'ALT-TIMBA', 25000, 'unit'],
    ['Gembor Besi 10L', 'ALT-GEMB-10', 92000, 'unit'],
    ['Ember Plastik 20L', 'ALT-EMBER-20', 28000, 'unit'],
    ['Terpal PE Ukuran 3x4m', 'ALT-TERPAL-34', 115000, 'lembar'],
    ['Jaring Pengaman Tanaman 2x10m', 'ALT-JARING', 95000, 'roll'],
    ['Mulsa Plastik Hitam Perak 80cm', 'ALT-MULSA-80', 210000, 'roll'],
    ['Tali Rafia Pertanian 1kg', 'ALT-TALI-1', 24000, 'gulung'],
  ],
  'Hasil Tani': [
    ['Beras Medium Hasil Tani (25kg)', 'HSL-BERAS-M25', 275000, 'karung'],
    ['Beras Merah Organik (5kg)', 'HSL-BERASMR-5', 115000, 'pak'],
    ['Gabah Kering Panen (50kg)', 'HSL-GABAH-50', 295000, 'karung'],
    ['Jagung Pipil Premium (25kg)', 'HSL-JAGUNG-25', 205000, 'karung'],
    ['Kedelai Kering (25kg)', 'HSL-KDEL-25', 320000, 'karung'],
    ['Kacang Tanah Kering (25kg)', 'HSL-KCTG-25', 410000, 'karung'],
    ['Singkong Kering Gaplek (25kg)', 'HSL-GAPLEK-25', 145000, 'karung'],
    ['Ubi Kayu Segar (10kg)', 'HSL-UBI-10', 65000, 'karung'],
    ['Bawang Merah Kupas (5kg)', 'HSL-BWM-5', 185000, 'karung'],
    ['Bawang Putih (5kg)', 'HSL-BWP-5', 235000, 'karung'],
    ['Cabai Merah Segar (5kg)', 'HSL-CABM-5', 165000, 'karung'],
    ['Cabai Rawit Segar (5kg)', 'HSL-CABR-5', 145000, 'karung'],
    ['Tomat Segar (10kg)', 'HSL-TOMAT-10', 85000, 'karung'],
    ['Kentang Granola (10kg)', 'HSL-KENT-10', 125000, 'karung'],
    ['Wortel Segar (10kg)', 'HSL-WORT-10', 95000, 'karung'],
    ['Pisang Raja (1 sisir)', 'HSL-PISANG-1', 28000, 'sisir'],
    ['Kelapa Tua (10 butir)', 'HSL-KELAPA-10', 75000, 'karung'],
    ['Telur Ayam Kampung (30 butir)', 'HSL-TELUR-30', 95000, 'pak'],
  ],
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rnd = mulberry32(20261219);
const products = [...EXISTING];
let nextId = 1015;
for (const [category, items] of Object.entries(NEW_BY_CATEGORY)) {
  for (const [name, sku, price, unit] of items) {
    products.push({ id: `PRD-${nextId++}`, sku, name, category, price, unit });
  }
}

// Validasi: tepat 20 per kategori, SKU unik.
const counts = {};
for (const p of products) counts[p.category] = (counts[p.category] || 0) + 1;
for (const [cat, n] of Object.entries(counts)) {
  if (n !== 20) throw new Error(`Kategori ${cat} berisi ${n}, harus 20`);
}
if (new Set(products.map((p) => p.sku)).size !== products.length) throw new Error('SKU duplikat');
if (products.length !== 100) throw new Error(`Total ${products.length}, harus 100`);

const bulky = (p) => /karung|roll/.test(p.unit) || p.category === 'Pupuk' || p.category === 'Hasil Tani';
for (const p of products) {
  p.cost = Math.round(p.price * 0.72 / 100) * 100;
  p.stock = p.price >= 300000 ? 6 + Math.floor(rnd() * 26)
    : p.price >= 100000 ? 10 + Math.floor(rnd() * 40)
    : bulky(p) ? 20 + Math.floor(rnd() * 110)
    : 25 + Math.floor(rnd() * 110);
  p.shelfMax = p.category === 'Alat Pertanian' ? 6 + Math.floor(rnd() * 8) : bulky(p) ? 12 + Math.floor(rnd() * 14) : 15 + Math.floor(rnd() * 16);
  p.shelfMin = Math.max(2, Math.round(p.shelfMax * 0.25));
  p.image = `/assets/products/${p.sku}.svg`;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const q = (s) => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const dq = (s) => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

function erpLine(p) {
  return `    { id: '${p.id}', sku: '${p.sku}', name: ${q(p.name)}, category: '${p.category}', price: ${p.price}, cost: ${p.cost}, unit: '${p.unit}', image: '${p.image}', shelfMax: ${p.shelfMax}, shelfMin: ${p.shelfMin} },`;
}
function shopLine(p) {
  return `    { id: '${p.id}', sku: '${p.sku}', name: ${q(p.name)}, category: '${p.category}', price: ${p.price}, unit: '${p.unit}', stock: ${p.stock}, image: '${p.image}' },`;
}
function workerLine(p) {
  return `  { id: "${p.id}", sku: "${p.sku}", name: ${dq(p.name)}, category: "${p.category}", price: ${p.price}, unit: "${p.unit}", stock: ${p.stock}, image: "${p.image}", active: true },`;
}

function replaceBlock(file, lines, indent) {
  const path = join(ROOT, file);
  const src = readFileSync(path, 'utf8');
  const start = '/* DUMMY-CATALOG:START';
  const end = '/* DUMMY-CATALOG:END */';
  const si = src.indexOf(start), ei = src.indexOf(end);
  if (si < 0 || ei < 0) throw new Error(`Penanda katalog tidak ditemukan di ${file}`);
  const head = src.slice(0, src.indexOf('\n', si) + 1);
  const tail = src.slice(ei);
  const block = `${indent}${lines.join('\n' + indent)}\n  `;
  writeFileSync(path, head + block + tail, 'utf8');
  console.log(`updated ${file} (${lines.length} produk)`);
}

replaceBlock('page/erp/assets/data.js', products.map(erpLine), '  ');
replaceBlock('page/shop/store.js', products.map(shopLine), '  ');
replaceBlock('worker.js', products.map(workerLine), '');

// --- Gambar produk SVG lokal per kategori ---
const ICONS = {
  Benih: '<ellipse cx="262" cy="196" rx="42" ry="24" fill="#054d28" transform="rotate(-32 262 196)"/><ellipse cx="340" cy="196" rx="42" ry="24" fill="#2e7d32" transform="rotate(32 340 196)"/><path d="M300 330 V210" stroke="#054d28" stroke-width="12" stroke-linecap="round" fill="none"/><path d="M238 330 H362" stroke="#054d28" stroke-width="12" stroke-linecap="round"/>',
  Pupuk: '<rect x="238" y="178" width="124" height="168" rx="20" fill="#163300"/><rect x="238" y="178" width="124" height="34" rx="17" fill="#9fe870"/><path d="M268 268 H332" stroke="#e2f6d5" stroke-width="12" stroke-linecap="round"/><path d="M268 300 H332" stroke="#e2f6d5" stroke-width="12" stroke-linecap="round"/>',
  Pestisida: '<rect x="276" y="132" width="48" height="30" rx="6" fill="#163300"/><rect x="284" y="160" width="32" height="44" fill="#054d28"/><rect x="256" y="202" width="88" height="148" rx="16" fill="#cb272f"/><rect x="272" y="244" width="56" height="52" rx="8" fill="#ffffff"/>',
  'Alat Pertanian': '<g fill="#454745">' + Array.from({ length: 8 }, (_, i) => `<rect x="288" y="150" width="24" height="34" rx="6" transform="rotate(${i * 45} 300 245)"/>`).join('') + '<circle cx="300" cy="245" r="58"/><circle cx="300" cy="245" r="26" fill="#e2f6d5"/></g>',
  'Hasil Tani': '<path d="M300 348 V170" stroke="#054d28" stroke-width="12" stroke-linecap="round" fill="none"/>' + [0, 1, 2, 3].map((i) => {
    const y = 190 + i * 36;
    return `<ellipse cx="272" cy="${y}" rx="34" ry="15" fill="#054d28" transform="rotate(-38 272 ${y})"/><ellipse cx="328" cy="${y}" rx="34" ry="15" fill="#2e7d32" transform="rotate(38 328 ${y})"/>`;
  }).join(''),
};

const outDir = join(ROOT, 'assets', 'products');
mkdirSync(outDir, { recursive: true });
for (const p of products) {
  const label = p.name.length > 26 ? p.name.slice(0, 25) + '…' : p.name;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450" role="img" aria-label="${esc(p.name)}">
  <rect width="600" height="450" fill="#e2f6d5"/>
  <rect width="600" height="64" fill="#163300"/>
  <text x="28" y="42" font-family="Inter, Arial, sans-serif" font-size="24" font-weight="700" fill="#ffffff">${esc(p.category.toUpperCase())}</text>
  <text x="572" y="42" font-family="Inter, Arial, sans-serif" font-size="18" fill="#9fe870" text-anchor="end">TOKO MERTANI</text>
  ${ICONS[p.category]}
  <text x="300" y="392" font-family="Inter, Arial, sans-serif" font-size="27" font-weight="700" fill="#163300" text-anchor="middle">${esc(label)}</text>
  <text x="300" y="424" font-family="Inter, Arial, sans-serif" font-size="19" fill="#6a6c6a" text-anchor="middle">${esc(p.sku)} · ${esc(p.unit)}</text>
</svg>
`;
  writeFileSync(join(outDir, `${p.sku}.svg`), svg, 'utf8');
}
console.log(`generated ${products.length} gambar di assets/products/`);
