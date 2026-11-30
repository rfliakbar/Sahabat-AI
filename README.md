# Sahabat-AI

Sistem terpadu **AgriSuite** untuk toko saprotan & hasil tani: dashboard ERP, terminal kasir (POS), manajemen gudang (WMS), dan laporan keuangan dengan AI business insight.

## Live

- **Beranda:** <https://sahabat-ai.ridwanfatiya.workers.dev/>
- **Toko (Customer) — URL mandiri:** <https://sahabat-ai.ridwanfatiya.workers.dev/toko/>
- **Home:** <https://sahabat-ai.ridwanfatiya.workers.dev/toko/>
- **Produk:** <https://sahabat-ai.ridwanfatiya.workers.dev/toko/produk/>
- **Tentang Kami:** <https://sahabat-ai.ridwanfatiya.workers.dev/toko/tentang-kami/>
- **Cek Ongkir:** <https://sahabat-ai.ridwanfatiya.workers.dev/toko/cek-ongkir/>
- **Keranjang (tanpa login):** <https://sahabat-ai.ridwanfatiya.workers.dev/toko/keranjang/>
- **Akun & riwayat pesanan:** <https://sahabat-ai.ridwanfatiya.workers.dev/toko/akun/>
- **Login Toko:** <https://sahabat-ai.ridwanfatiya.workers.dev/toko/login/>
- **Dashboard ERP:** <https://sahabat-ai.ridwanfatiya.workers.dev/erp/>
- **Kasir:** <https://sahabat-ai.ridwanfatiya.workers.dev/kasir/>
- **Gudang:** <https://sahabat-ai.ridwanfatiya.workers.dev/gudang/>
- **Admin:** <https://sahabat-ai.ridwanfatiya.workers.dev/admin/>
- **Analitik E-Commerce (owner/admin):** <https://sahabat-ai.ridwanfatiya.workers.dev/analytics/> atau <https://sahabat-ai.ridwanfatiya.workers.dev/page/admin/?tab=analitik>
- **Satu pintu masuk staf (login):** <https://sahabat-ai.ridwanfatiya.workers.dev/login/>

## Arsitektur Integrasi Toko ↔ Website Utama

Toko memakai **origin, Worker, backend, dan database yang sama** dengan website utama — bukan sistem terpisah.

```
Browser ──> Cloudflare Worker (worker.js)
              ├── static assets: /, /erp/, /kasir/, /gudang/, /toko/
              ├── RBAC guard per halaman (cookie sa_session)
              └── Durable Object "sahabat-ai-auth" (SQLite)
                    ├── users / sessions / activity_log   (staf ERP)
                    ├── customers                          (akun pelanggan)
                    ├── catalog                            (katalog bersama)
                    ├── shop_orders                        (pesanan Toko + ongkir tervalidasi)
                    ├── pos_sales                          (penjualan Kasir + pelanggan terkait)
                     ├── web_visitors / web_sessions        (pengunjung & sesi anonim)
                     ├── analytics_events                   (page_view, view_item, … purchase)
                     └── shipping_checks / shipping_quotes  (kuota & tarif RajaOngkir)
```

- **Satu sumber katalog:** `GET /api/catalog` bersifat publik dan hanya mengembalikan field aman (`id`, `sku`, `name`, `category`, `price`, `unit`, `stock`, `image`, `active`, `updatedAt`). Gudang, Kasir, Admin, dan Toko membaca/menulis katalog yang sama lewat API; harga pokok/HPP tidak pernah dikirim ke publik.
- **Satu sumber transaksi:** checkout Toko memanggil `POST /api/orders`; penjualan kasir memanggil `POST /api/pos/sales`. Keduanya tersimpan di Durable Object yang sama, divalidasi backend (harga, stok, diskon, pajak, total), dan mengurangi stok `catalog`. Pembatalan pesanan Toko mengembalikan stok.
- **Satu database pelanggan:** akun pelanggan online dan pelanggan offline kasir disimpan pada tabel `customers` di Durable Object yang sama. Endpoint staf `/api/customers` membaca daftar gabungan dan mencatat pelanggan offline. `pos_sales.customer_id` mengaitkan transaksi POS ke pelanggan untuk rekap pembelian dan minat kategori.
- **Idempoten:** `clientId` pada checkout dan penjualan kasir mencegah dobel submit/dobel potong stok. Pengiriman ulang mengembalikan catatan yang sudah ada.
- **Satu sistem autentikasi:** customer memakai `/api/customer/register` dan `/api/customer/login`, sesi tetap cookie `sa_session` (HttpOnly, SameSite=Lax, 12 jam) dengan role `customer`. Staf tetap memakai `/api/auth/login`. Role `customer` tidak bisa membuka `/erp/`, `/kasir/`, `/gudang/`, atau `/admin/`; role staf tidak dipakai untuk checkout pelanggan.
- **Same-origin:** karena `/toko/` berada di Worker yang sama, keranjang memakai `localStorage` browser yang sama dengan modul lain. `BroadcastChannel` (`agristock_pos_sync`) tetap dipakai untuk sinkronisasi antar halaman internal.

## Empat Peran: Staf ERP + Customer

Semua pengguna masuk lewat **`/login/`**. Pilih **Jenis akun** terlebih dahulu:

| Peran | Cara masuk | Diarahkan ke | Boleh mengakses |
|---|---|---|---|
| **Pemilik (Owner)** | Akun bawaan `admin@tokotani.id` / `admin123` | `/erp/` | Seluruh ERP, kasir, gudang, admin toko, **Manajemen Karyawan** |
| **Kasir** | Akun dibuat pemilik di menu Manajemen Karyawan | `/kasir/` | Terminal kasir & riwayat penjualan |
| **Gudang** | Akun dibuat pemilik di menu Manajemen Karyawan | `/gudang/` | Stok, barang masuk/keluar, produk, pergerakan inventory |
| **Customer** | Daftar/masuk di `/toko/login/` (atau `/login/` mode customer) | `/toko/` | Katalog, keranjang, checkout, lacak & pesanan saya |

- **Backend sungguhan:** akun, sesi, dan log aktivitas disimpan di SQLite-backed **Durable Object** (`worker.js`), bukan `localStorage`.
- Password di-hash dengan **PBKDF2-SHA256 (100.000 iterasi + salt acak 16 byte, batas maksimal WebCrypto Cloudflare Workers)**. Tidak ada password plain text di database maupun browser.
- Sesion memakai cookie `HttpOnly` + `SameSite=Lax` (`Secure` otomatis di HTTPS), berlaku 12 jam.
- **RBAC ditegakkan di Worker**: sebelum halaman internal dikirim, peran dicek dari sesi di database. Menu yang tidak diizinkan juga disembunyikan di frontend.
- Endpoint API: `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/employees` (GET/POST/PATCH/DELETE, owner only), `/api/activity` (owner only), `/api/customer/register`, `/api/customer/login`, `/api/customer/me`, `/api/catalog` (GET publik, PUT owner/warehouse), `/api/payment-methods` (publik), `/api/orders` (POST customer, GET customer/owner/cashier), `/api/orders/:id` (PATCH owner/cashier), `/api/orders/:id/payment` (PATCH owner/cashier), `/api/pos/sales` (POST owner/cashier), `/api/customers` (GET/POST owner/cashier; pelanggan offline disimpan di tabel pelanggan yang sama), `/api/config` (publik; hanya ID GA4, kuota, dan daftar ekspedisi), `/api/track` (publik; event pengunjung), `/api/shipping/destinations` dan `/api/shipping/check` (publik; API key RajaOngkir tetap di server), `/api/analytics/summary` (**owner only**).
- Akun bawaan pemilik hanya dipakai saat inisialisasi. Ganti lewat `vars` `INITIAL_OWNER_EMAIL` / `INITIAL_OWNER_PASSWORD` di `wrangler.jsonc` sebelum deploy pertama, lalu buat akun kasir/gudang lewat dashboard.
- Customer memakai akun backend sendiri (`customers`), sehingga bisa masuk dari perangkat lain tanpa bergantung pada `localStorage`.

### Toko (Customer) — `/toko/`

- **Tiga halaman utama:** Home di `/toko/`, katalog lengkap di `/toko/produk/`, dan profil toko di `/toko/tentang-kami/`. Header dan footer identik di seluruh halaman, termasuk halaman keranjang, checkout, akun, dan login. Link lama `/toko/#produk` dan `/toko/#tentang` tetap dialihkan ke halaman baru.
- **Publik tanpa login:** Home, Produk, detail produk, pencarian nama, filter kategori dari data backend, sorting A–Z/Z–A dan harga, harga jual, status stok, tambah ke keranjang, serta kelola keranjang di `/toko/keranjang/`.
- **Wajib login:** `/toko/checkout/`, `/toko/akun/`, dan `/toko/pesanan/` (mengalihkan ke akun). Jika belum login saat checkout, halaman login menerima `?next=/toko/checkout/` dan mengembalikan pelanggan ke checkout dengan keranjang tetap utuh.
- **Keranjang persisten:** `localStorage` menyimpan produk, jumlah, dan snapshot harga/gambar. Saat keranjang/checkout dibuka, backend membandingkan harga dan stok terbaru; produk habis atau harga berubah diberi peringatan dan tidak bisa dipesan jika stok kurang.
- **Checkout tervalidasi backend:** nama/HP/alamat diisi pelanggan, metode bayar diambil dari `/api/payment-methods`, total dihitung ulang server, stok dicek server, dan `clientId` mencegah pesanan dobel. Kode pesanan unik berbentuk `AGS-YYYYMMDD-NNN-XX`.
- **Pembayaran jujur:** hanya `cod` (Bayar di Tempat/Kasir) dan `transfer` yang tersedia. Status awal masing-masing `belum_dibayar` dan `menunggu_verifikasi`; status tidak otomatis `lunas` karena tidak ada gateway pembayaran online yang terhubung. Staf dapat mengubah status melalui `PATCH /api/orders/:id/payment`.
- **Riwayat pelanggan:** `/toko/akun/` menampilkan profil, nomor pesanan, status pesanan, status pembayaran, metode bayar, total, dan item pesanan.
- **Cek ongkir nyata:** `/toko/cek-ongkir/` mencari kecamatan/kota/kode pos dan menghitung tarif lewat endpoint server yang memanggil RajaOngkir V2 (`https://rajaongkir.komerce.id/api/v1/`, header `key`, form-urlencoded, berat dalam gram). Asal tetap Toko Mertani (Ngadisono, Kaliwiro, Wonosobo 56364). **Tidak ada tarif tiruan:** bila `RAJAONGKIR_API_KEY` belum diisi, halaman dan API menampilkan pesan "belum tersedia" (HTTP 503).
- **Kuota divalidasi backend:** 3–5 percobaan/hari per pengunjung (default 5, hari WIB). Pengunjung anonim dikenali dari cookie HttpOnly `sa_vid`; pelanggan login memakai `user:<id>`, sehingga kuota tidak bisa direset dengan menghapus cache. Sisa kuota ditampilkan di halaman dan dikembalikan API; kelebihan kuota mendapat HTTP 429.
- **Ongkir ikut checkout:** tarif terpilih disimpan sebagai `quoteId`, dikirim saat `POST /api/orders`, lalu divalidasi ulang server (masa berlaku 24 jam, identitas pelanggan sama). Total = subtotal + ongkir; kutipan yang sudah terpakai tidak bisa dipakai ulang.
- **Foto asli:** Home dan foto utama Tentang Kami memakai `toko/assets/foto-toko-mertani.jpeg` (plang asli "TOKO PERTANIAN MERTANI"). Kalimat "Diambil langsung dari katalog penjualan Toko Mertani." dan tautan footer "Chat WhatsApp: 085259415631" sudah dihapus; nomor WhatsApp tetap ada di blok Kontak & Jam dan tombol mengambang.
- Identitas toko memakai logo/foto asli, alamat lengkap yang terhubung Google Maps, jam operasional `07.00–17.00 WIB`, WhatsApp `085259415631`, dan footer `© PT. MERTANI ID. All Rights Reserved.` dengan tahun otomatis. Halaman Tentang Kami menampilkan visi/misi, peta interaktif, dan kutipan penutup.
- Login/daftar di `/toko/login/`; tautan ke `/login/` tetap tersedia untuk staf. URL lama `/page/customer/` dan `/customer/` dialihkan permanen ke `/toko/`.

### Admin — `/page/admin/`

- Login admin lewat `/login/` dengan email **`admin@tokotani.id`** · password **`admin123`**.
- **Ringkasan:** omzet valid, pesanan baru, omzet hari ini, stok menipis, grafik omzet 7 hari, pesanan terbaru.
- **Pesanan:** filter status/pencarian, ubah status (Baru → Diproses → Dikirim → Selesai), batalkan (stok dikembalikan).
- **Produk:** tambah/edit produk, atur harga & stok, aktif/nonaktifkan dari toko.
- **Pelanggan:** rekap pelanggan dari pesanan (jumlah pesanan, total belanja, transaksi terakhir).
- **Analitik E-Commerce (owner/admin saja):** tab baru di `/page/admin/` (atau `/analytics/`). Filter hari ini / 7 hari / 30 hari / bulan ini dari `GET /api/analytics/summary`. Menampilkan traffic (pengunjung unik, sesi, page view, halaman teratas, sumber & perangkat), performa produk (dilihat, masuk keranjang, kategori), engagement (checkout, WhatsApp, pencarian), penjualan **toko online saja** (berhasil/menunggu/batal, omzet, AOV, conversion rate `(pesanan berhasil / pengunjung unik) × 100%`), dan ongkir (jumlah cek, tarif rata-rata, ekspedisi). Transaksi kasir tidak dimasukkan. Halaman dan API sama-sama dilindungi RBAC owner di Worker.
- **Kasir:** empat menu POS, CRM & Broadcast, Database Pelanggan, dan Status Pesanan Online. Status pesanan memakai `/api/orders` yang sama dengan admin. CRM dapat menyaring penerima berdasarkan kanal online/offline dan kategori dari produk yang pernah dibeli. Kampanye WhatsApp membentuk pesan per pelanggan dan membuka `wa.me` untuk ditinjau/dikirim petugas; pengiriman massal otomatis memerlukan integrasi WhatsApp Business API yang belum tersedia.
- **Reset demo** untuk mengembalikan data contoh.

> Catatan: autentikasi staf & RBAC memakai backend Worker + Durable Object. Analitik ERP masih membaca antrean `agripos_pending_sales` di `localStorage` (lihat `page/erp/README.md`), tetapi penjualan kasir kini **juga** dicatat di tabel backend `pos_sales` agar stok dan transaksi menjadi sumber bersama dengan Toko.

Data katalog, pesanan Toko, dan penjualan Kasir disimpan di Durable Object (`catalog`, `shop_orders`, `pos_sales`). `localStorage` (`agrisuite_shop_v1`, `agristock_products_v1`, `agripos_catalog_snapshot`) tetap dipakai modul ERP/Kasir/Gudang yang sudah ada sebagai cache antarmuka.


## Konfigurasi ongkir, analitik, dan tracking

Semua variabel di bawah dibaca di **Worker**; kunci API tidak pernah dikirim ke browser.

| Variabel | Jenis | Wajib | Fungsi |
|---|---|---|---|
| `RAJAONGKIR_API_KEY` | secret Worker | Untuk tarif live | APIKEY RajaOngkir V2 (Collaborator Dashboard → Developer → Settings → Api Key → Shipping Cost). Dikirim sebagai header `key`. Tanpa ini, pencarian wilayah dan kalkulasi ongkir menolak dengan HTTP 503 dan UI menjelaskan bahwa fitur belum tersedia. |
| `SHIPPING_ORIGIN_ID` | secret/var opsional | Tidak | ID wilayah asal RajaOngkir. Jika kosong, server mencari kode pos `56364` (Toko Mertani) sekali lalu menyimpannya di `shipping_settings`. |
| `SHIPPING_DAILY_LIMIT` | var opsional | Tidak | Batas cek ongkir per hari per pengunjung, dibatasi 3–5 (default 5). Di-set lewat `wrangler secret put` / `vars`; perubahan kuota tetap divalidasi backend. |
| `GA4_MEASUREMENT_ID` | var opsional | Tidak | ID ukuran Google Analytics 4 (format `G-…`). Jika diisi, `gtag` dimuat otomatis dari `/api/config`. Tanpa ini, GA4 tidak terhubung, tetapi seluruh event tetap tersimpan di tabel `analytics_events` backend. |

Contoh (Cloudflare):

```powershell
npx wrangler secret put RAJAONGKIR_API_KEY
npx wrangler secret put SHIPPING_ORIGIN_ID      # opsional
npx wrangler secret put SHIPPING_DAILY_LIMIT    # opsional, 3..5
npx wrangler secret put GA4_MEASUREMENT_ID      # opsional
```

Identitas pengunjung memakai cookie HttpOnly `sa_vid` (30 hari) dan `sa_sid`; event yang dicatat adalah `page_view`, `session`, `view_item`, `add_to_cart`, `begin_checkout`, `purchase`, `whatsapp_click`, `search`, `category_click`, dan `shipping_check`. Hanya ID acak, path, kategori, dan nilai numerik yang disimpan — tidak ada nama/telepon pelanggan. `purchase` internal dicatat backend sekali per pesanan saat staf menandai pesanan `selesai` atau pembayaran `lunas`; GA4 `purchase` hanya dikirim saat pesanan benar-benar baru.

> Status saat ini: karena `RAJAONGKIR_API_KEY` dan `GA4_MEASUREMENT_ID` belum diisi di lingkungan deployment, tarif ongkir live dan GA4 belum dapat diverifikasi. Keduanya tidak dipalsukan; analytics internal sudah aktif.

## Menjalankan lokal

```powershell
python -m http.server 8080
```

Buka <http://localhost:8080/> untuk melihat tampilan statis. Halaman `/toko/`, `/toko/produk/`, `/toko/tentang-kami/`, `/toko/cek-ongkir/`, `/toko/keranjang/`, dan `/toko/login/` dapat dirender, tetapi `/api/catalog`, `/api/orders`, `/api/shipping/*`, `/api/analytics/summary`, dan endpoint lain mengembalikan 404 tanpa Worker. Analitik butuh sesi owner dari Worker. Route pendek (`/erp`, `/kasir`, `/gudang`, `/toko`, `/admin`), RBAC, dan seluruh alur checkout hanya aktif saat dijalankan sebagai Worker.

> Untuk mencoba katalog, keranjang dengan data backend, login, checkout, dan RBAC secara lokal, jalankan `npx wrangler dev` (membutuhkan Node.js) atau langsung gunakan deployment Cloudflare.

## Deploy ke Cloudflare

Situs ini di-deploy sebagai **Cloudflare Worker** (`worker.js`) yang melayani API sekaligus static assets dari folder root repo. Akun/sesi memakai satu SQLite-backed Durable Object `AuthStore` yang dibuat otomatis lewat `exports` di `wrangler.jsonc`.

### Otomatis (utama)

Workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) berjalan setiap **push ke `main`** (dan bisa dipicu manual dari tab Actions).

```
git push origin main  →  GitHub Actions  →  Cloudflare (live ±1 menit)
```

Membutuhkan secret repo `CLOUDFLARE_API_TOKEN` (API token Cloudflare dengan izin **Workers Scripts: Edit** dan **Durable Objects: Edit**). Migration Durable Object dijalankan otomatis saat deploy; tidak perlu membuat database/manual step.

### Manual (cadangan)

```powershell
npx wrangler deploy --name sahabat-ai
```

Konfigurasi ada di `wrangler.jsonc` (`main: worker.js`, assets directory `.`, binding `AUTH_STORE`, `ASSETS`, `run_worker_first: true`, custom 404 page). File `.assetsignore` mengecualikan `.git`, `.github`, `node_modules`, `worker.js`, dan konfigurasi deploy dari publik.

Panduan modul ERP selengkapnya: [`page/erp/README.md`](page/erp/README.md).
