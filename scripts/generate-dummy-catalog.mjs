/**
 * Generator katalog dummy Toko Mertani.
 * Membuat 80 produk: 10 produk untuk setiap 8 kategori resmi.
 * Memperbarui seed ERP, toko, worker, dan gambar kategori.
 * Jalankan: node scripts/generate-dummy-catalog.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CATEGORIES = [
  {
    "name": "Produk Pertanian",
    "prefix": "PST",
    "items": [
      [
        "Pestisida Nabati Neem Oil 500 ml",
        52000,
        "botol"
      ],
      [
        "Herbisida Glifosat 480 SL 1 L",
        61000,
        "botol"
      ],
      [
        "Insektisida Abamektin 100 ml",
        39000,
        "botol"
      ],
      [
        "Fungisida Mankozeb 500 g",
        45000,
        "pak"
      ],
      [
        "Fungisida Tembaga 250 g",
        42000,
        "pak"
      ],
      [
        "Rodentisida Umpan Tikus 100 g",
        18000,
        "pak"
      ],
      [
        "Moluskisida Pengendali Keong 250 g",
        17000,
        "pak"
      ],
      [
        "Pestisida Nabati Serai Wangi 500 ml",
        36000,
        "botol"
      ],
      [
        "Perangkap Lalat Buah 10 pcs",
        25000,
        "pak"
      ],
      [
        "Perekat Perata Tanaman 100 ml",
        22000,
        "botol"
      ]
    ]
  },
  {
    "name": "Pupuk",
    "prefix": "PPK",
    "items": [
      [
        "Pupuk Urea 50 kg",
        185000,
        "karung"
      ],
      [
        "Pupuk NPK 16-16-16 1 kg",
        25000,
        "pak"
      ],
      [
        "Pupuk SP-36 50 kg",
        195000,
        "karung"
      ],
      [
        "Pupuk KCL 50 kg",
        285000,
        "karung"
      ],
      [
        "Pupuk ZA 50 kg",
        165000,
        "karung"
      ],
      [
        "Pupuk Kompos Organik 10 kg",
        38000,
        "karung"
      ],
      [
        "Pupuk Kandang Fermentasi 20 kg",
        48000,
        "karung"
      ],
      [
        "Pupuk Dolomit 25 kg",
        68000,
        "karung"
      ],
      [
        "Pupuk Cair Organik 1 L",
        30000,
        "botol"
      ],
      [
        "Pupuk MKP 1 kg",
        62000,
        "pak"
      ]
    ]
  },
  {
    "name": "Benih dan Bibit",
    "prefix": "BNH",
    "items": [
      [
        "Benih Padi Inpari 32 5 kg",
        78000,
        "pak"
      ],
      [
        "Benih Jagung Hibrida 1 kg",
        65000,
        "pak"
      ],
      [
        "Benih Cabai Rawit 100 g",
        48000,
        "pak"
      ],
      [
        "Benih Tomat Servo F1 50 g",
        39000,
        "pak"
      ],
      [
        "Benih Terong Ungu 50 g",
        28000,
        "pak"
      ],
      [
        "Benih Mentimun 100 g",
        34000,
        "pak"
      ],
      [
        "Benih Kangkung 250 g",
        22000,
        "pak"
      ],
      [
        "Benih Bayam Hijau 100 g",
        18000,
        "pak"
      ],
      [
        "Bibit Jeruk Siam",
        35000,
        "batang"
      ],
      [
        "Bibit Alpukat Mentega",
        55000,
        "batang"
      ]
    ]
  },
  {
    "name": "Peralatan Pertanian",
    "prefix": "ALT",
    "items": [
      [
        "Cangkul Baja Gagang Kayu",
        98000,
        "unit"
      ],
      [
        "Sprayer Manual 16 L",
        165000,
        "unit"
      ],
      [
        "Sprayer Elektrik 16 L",
        485000,
        "unit"
      ],
      [
        "Pompa Air Irigasi 1 PK",
        1250000,
        "unit"
      ],
      [
        "Arit Baja Tajam",
        58000,
        "unit"
      ],
      [
        "Parang Kebun 40 cm",
        85000,
        "unit"
      ],
      [
        "Sekop Tanah Baja",
        78000,
        "unit"
      ],
      [
        "Garpu Pengolah Tanah",
        72000,
        "unit"
      ],
      [
        "Gembor Siram 10 L",
        45000,
        "unit"
      ],
      [
        "Mesin Pemotong Rumput",
        875000,
        "unit"
      ]
    ]
  },
  {
    "name": "Perlengkapan Pertanian",
    "prefix": "PLK",
    "items": [
      [
        "Selang Irigasi 1 inch 50 m",
        215000,
        "roll"
      ],
      [
        "Mulsa Plastik Hitam Perak 80 cm",
        225000,
        "roll"
      ],
      [
        "Terpal Plastik 3 x 4 m",
        118000,
        "lembar"
      ],
      [
        "Tali Rafia 1 kg",
        26000,
        "gulung"
      ],
      [
        "Polybag Tanaman 20 x 20 cm",
        18000,
        "pak"
      ],
      [
        "Tray Semai 105 Lubang",
        22000,
        "pcs"
      ],
      [
        "Jaring Pelindung Tanaman 2 x 10 m",
        98000,
        "roll"
      ],
      [
        "Gunting Pangkas Tanaman",
        42000,
        "unit"
      ],
      [
        "Pot Plastik Tanaman 30 cm",
        15000,
        "pcs"
      ],
      [
        "Ajir Bambu Tanaman 1 m",
        12000,
        "ikat"
      ]
    ]
  },
  {
    "name": "Produk Perikanan",
    "prefix": "IKN",
    "items": [
      [
        "Pelet Ikan Lele Protein 30% 1 kg",
        14500,
        "pak"
      ],
      [
        "Pelet Ikan Nila 1 kg",
        13500,
        "pak"
      ],
      [
        "Pakan Ikan Gurame 1 kg",
        16000,
        "pak"
      ],
      [
        "Pakan Ikan Mas 1 kg",
        14000,
        "pak"
      ],
      [
        "Pelet Apung Ikan 5 kg",
        72000,
        "karung"
      ],
      [
        "Pelet Tenggelam Ikan 5 kg",
        65000,
        "karung"
      ],
      [
        "Pakan Benih Ikan Starter 500 g",
        18000,
        "pak"
      ],
      [
        "Probiotik Kolam Ikan 1 L",
        48000,
        "botol"
      ],
      [
        "Vitamin Ikan 100 ml",
        26000,
        "botol"
      ],
      [
        "Kapur Dolomit Kolam 5 kg",
        25000,
        "pak"
      ]
    ]
  },
  {
    "name": "Produk Peternakan",
    "prefix": "TRN",
    "items": [
      [
        "Pur Ayam Pedaging Starter 50 kg",
        425000,
        "karung"
      ],
      [
        "Pur Ayam Pedaging Finisher 50 kg",
        410000,
        "karung"
      ],
      [
        "Pur Ayam Petelur 50 kg",
        395000,
        "karung"
      ],
      [
        "Pur Bebek Petelur 50 kg",
        385000,
        "karung"
      ],
      [
        "Pakan Konsentrat Sapi 25 kg",
        185000,
        "karung"
      ],
      [
        "Pakan Kambing Fermentasi 20 kg",
        68000,
        "karung"
      ],
      [
        "Pakan Burung Puyuh 25 kg",
        195000,
        "karung"
      ],
      [
        "Dedak Halus 25 kg",
        95000,
        "karung"
      ],
      [
        "Jagung Giling Pakan Ternak 25 kg",
        135000,
        "karung"
      ],
      [
        "Mineral Blok Ternak 2 kg",
        32000,
        "pcs"
      ]
    ]
  },
  {
    "name": "Produk Hewan Peliharaan",
    "prefix": "PET",
    "items": [
      [
        "Makanan Kucing Adult Tuna 1 kg",
        38000,
        "pak"
      ],
      [
        "Makanan Kucing Kitten 1 kg",
        42000,
        "pak"
      ],
      [
        "Makanan Kucing Adult Chicken 1 kg",
        39000,
        "pak"
      ],
      [
        "Makanan Anjing Adult 1 kg",
        45000,
        "pak"
      ],
      [
        "Makanan Anjing Puppy 1 kg",
        48000,
        "pak"
      ],
      [
        "Pasir Kucing Bentonite 5 L",
        32000,
        "pak"
      ],
      [
        "Pasir Kucing Wangi 10 L",
        58000,
        "pak"
      ],
      [
        "Snack Kucing Tuna 60 g",
        18000,
        "pak"
      ],
      [
        "Shampoo Kucing 250 ml",
        28000,
        "botol"
      ],
      [
        "Vitamin Kucing 30 tablet",
        35000,
        "botol"
      ]
    ]
  }
];
const products = [];
let id = 2001;
for (const category of CATEGORIES) {
  category.items.forEach(([name, price, unit], index) => {
    const n = id++;
    const sku = category.prefix + '-' + String(index + 1).padStart(2, '0');
    const shelfMax = 12 + (n % 15);
    products.push({ id: 'PRD-' + n, sku, name, category: category.name, price, unit,
      stock: price >= 300000 ? 12 + (n % 17) : 25 + (n % 61),
      cost: Math.round(price * 0.72 / 100) * 100, shelfMax,
      shelfMin: Math.max(2, Math.round(shelfMax * 0.25)),
      image: '/assets/products/category-' + category.prefix.toLowerCase() + '.svg', active: true });
  });
}
if (products.length !== 80 || CATEGORIES.some(c => c.items.length !== 10)) throw new Error('Katalog harus 80 produk, 10 per kategori.');
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const q = s => JSON.stringify(String(s));
function replaceBlock(file, lines, indent) {
  const path = join(ROOT, file), src = readFileSync(path, 'utf8');
  const start = src.indexOf('/* DUMMY-CATALOG:START'), end = src.indexOf('/* DUMMY-CATALOG:END */', start);
  if (start < 0 || end < 0) throw new Error('Penanda katalog tidak ditemukan: ' + file);
  const head = src.slice(0, src.indexOf('\n', start) + 1);
  writeFileSync(path, head + lines.join('\n') + '\n  ' + src.slice(end), 'utf8');
}
replaceBlock('page/erp/assets/data.js', products.map(p => `    { id: '${p.id}', sku: '${p.sku}', name: ${q(p.name)}, category: '${p.category}', price: ${p.price}, cost: ${p.cost}, unit: '${p.unit}', image: '${p.image}', shelfMax: ${p.shelfMax}, shelfMin: ${p.shelfMin} },`), '  ');
replaceBlock('page/shop/store.js', products.map(p => `      { id: '${p.id}', sku: '${p.sku}', name: ${q(p.name)}, category: '${p.category}', price: ${p.price}, unit: '${p.unit}', stock: ${p.stock}, image: '${p.image}' },`), '  ');
replaceBlock('worker.js', products.map(p => `  { id: "${p.id}", sku: "${p.sku}", name: ${q(p.name)}, category: "${p.category}", price: ${p.price}, unit: "${p.unit}", stock: ${p.stock}, image: "${p.image}", active: true },`), '  ');
const out = join(ROOT, 'assets', 'products'); mkdirSync(out, { recursive: true });
for (const c of CATEGORIES) {
 const label = esc(c.name);
 const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450"><rect width="600" height="450" fill="#e2f6d5"/><rect width="600" height="64" fill="#163300"/><text x="28" y="42" font-family="Arial" font-size="24" font-weight="700" fill="#fff">${label.toUpperCase()}</text><circle cx="300" cy="235" r="92" fill="#9fe870"/><text x="300" y="258" text-anchor="middle" font-family="Arial" font-size="34" font-weight="700" fill="#163300">MERTANI</text><text x="300" y="390" text-anchor="middle" font-family="Arial" font-size="22" fill="#163300">${label}</text></svg>`;
 writeFileSync(join(out, 'category-' + c.prefix.toLowerCase() + '.svg'), svg, 'utf8');
}
console.log('80 produk dummy, 8 kategori, 10 produk per kategori.');
