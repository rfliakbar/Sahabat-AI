# Sahabat-AI

Sistem terpadu **AgriSuite** untuk toko saprotan & hasil tani: dashboard ERP, terminal kasir (POS), manajemen gudang (WMS), dan laporan keuangan dengan AI business insight.

## Live

- **Beranda:** <https://sahabat-ai.ridwanfatiya.workers.dev/>
- **Toko (Customer) — URL mandiri:** <https://sahabat-ai.ridwanfatiya.workers.dev/toko/>
- **Home:** <https://sahabat-ai.ridwanfatiya.workers.dev/toko/>
- **Produk:** <https://sahabat-ai.ridwanfatiya.workers.dev/toko/produk/>
- **Tentang Kami:** <https://sahabat-ai.ridwanfatiya.workers.dev/toko/tentang-kami/>
- **Checkout + Cek Ongkir:** <https://sahabat-ai.ridwanfatiya.workers.dev/toko/checkout/>
- **Pesanan Saya (login):** <https://sahabat-ai.ridwanfatiya.workers.dev/toko/pesanan-saya/>
- **Keranjang (tanpa login):** <https://sahabat-ai.ridwanfatiya.workers.dev/toko/keranjang/>
- **Akun pelanggan:** <https://sahabat-ai.ridwanfatiya.workers.dev/toko/akun/>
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
                    ├── order_timeline                     (11 tahap pesanan + waktu + pelaku)
                    ├── order_notifications                (templat WhatsApp A–H + status)
                    ├── order_prep_items                   (ambil/kemas barang oleh Gudang)
                    ├── order_reviews                      (1–5 bintang per produk per pesanan)
                    ├── pos_sales                          (penjualan Kasir + pelanggan terkait)
                     ├── web_visitors / web_sessions        (pengunjung & sesi anonim)
                     ├── analytics_events                   (page_view, view_item, … purchase)
                     └── shipping_checks / shipping_quotes  (kuota & tarif RajaOngkir)
```

- **Satu sumber katalog:** `GET /api/catalog` bersifat publik dan hanya mengembalikan field aman (`id`, `sku`, `name`, `category`, `price`, `unit`, `stock`, `image`, `active`, `updatedAt`). Gudang, Kasir, Admin, dan Toko membaca/menulis katalog yang sama lewat API; harga pokok/HPP tidak pernah dikirim ke publik.
- **Satu sumber transaksi:** checkout Toko memanggil `POST /api/orders`; penjualan kasir memanggil `POST /api/pos/sales`. Keduanya tersimpan di Durable Object yang sama, divalidasi backend (harga, stok, diskon, pajak, total), dan mengurangi stok `catalog`. Pembatalan pesanan Toko mengembalikan stok.
- **Satu database pelanggan:** akun pelanggan online dan pelanggan offline kasir disimpan pada tabel `customers` di Durable Object yang sama. Endpoint staf `/api/customers` membaca daftar gabungan dan mencatat pelanggan offline. `pos_sales.customer_id` mengaitkan transaksi POS ke pelanggan untuk rekap pembelian dan minat kategori.
- **Idempoten:** `clientId` pada checkout dan penjualan kasir mencegah dobel submit/dobel potong stok. Pengiriman ulang mengembalikan catatan yang sudah ada.
- **Autentikasi terpisah:** customer memakai `/api/customer/register`, `/api/customer/login`, `/api/customer/me`, dan `/api/customer/logout` dengan cookie `sa_customer_session`. Staf memakai `/api/auth/login`, `/api/auth/me`, dan `/api/auth/logout` dengan cookie `sa_staff_session`. Kedua cookie HttpOnly, SameSite=Lax, Secure pada HTTPS, Path=/, dan masa berlaku 12 jam. Logout satu jenis akun tidak menghapus sesi jenis lain. Keduanya memakai tabel sesi dan database pengguna yang sudah ada, tanpa membuat database akun baru. Role `customer` ditolak pada route internal dan API staf; route toko yang membutuhkan akun memvalidasi cookie customer secara khusus.
- **Same-origin:** karena `/toko/` berada di Worker yang sama, keranjang memakai `localStorage` browser yang sama dengan modul lain. `BroadcastChannel` (`agristock_pos_sync`) tetap dipakai untuk sinkronisasi antar halaman internal.

## Empat Peran: Staf ERP + Customer

Semua pengguna masuk lewat **`/login/`**. Pilih **Jenis akun** terlebih dahulu:

| Peran | Cara masuk | Diarahkan ke | Boleh mengakses |
|---|---|---|---|
| **Pemilik (Owner)** | Akun bawaan `admin@tokotani.id` / `admin123` | `/erp/` | Seluruh ERP, kasir, gudang, admin toko, **Manajemen Karyawan** |
| **Kasir** | Akun dibuat pemilik di menu Manajemen Karyawan | `/kasir/` | Terminal kasir, verifikasi pembayaran online, pengiriman & resi, riwayat/status pesanan |
| **Gudang** | Akun dibuat pemilik di menu Manajemen Karyawan | `/gudang/` | Stok, produk, dan **Persiapan Pesanan Online** (ambil/kemas/siap kirim) |
| **Customer** | Daftar/masuk di `/toko/login/` (atau `/login/` mode customer) | `/toko/` | Katalog, keranjang, checkout, lacak & pesanan saya |

- **Backend sungguhan:** akun, sesi, dan log aktivitas disimpan di SQLite-backed **Durable Object** (`worker.js`), bukan `localStorage`.
- Password di-hash dengan **PBKDF2-SHA256 (100.000 iterasi + salt acak 16 byte, batas maksimal WebCrypto Cloudflare Workers)**. Tidak ada password plain text di database maupun browser.
- Sesion memakai cookie `HttpOnly` + `SameSite=Lax` (`Secure` otomatis di HTTPS), berlaku 12 jam.
- **RBAC ditegakkan di Worker**: sebelum halaman internal dikirim, peran dicek dari sesi di database. Menu yang tidak diizinkan juga disembunyikan di frontend.
- Endpoint API: `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/employees` (GET/POST/PATCH/DELETE, owner only), `/api/activity` (owner only), `/api/customer/register`, `/api/customer/login`, `/api/customer/me`, `/api/catalog` (GET publik, PUT owner/warehouse), `/api/payment-methods` (publik), **`/api/orders`** (POST customer; GET customer/owner/cashier/warehouse), **`GET /api/orders/:id`** (detail + timeline + notifikasi + review + prep), **`PATCH /api/orders/:id/payment`** (owner/cashier), **`PATCH /api/orders/:id/action`** (customer/owner/cashier/warehouse), **`POST /api/orders/:id/reviews`** (customer, hanya setelah `selesai`), **`POST /api/orders/:id/notifications/:notificationId/retry`** (staf), `PATCH /api/orders/:id` (legacy owner/cashier), `/api/pos/sales` (POST owner/cashier), `/api/customers` (GET/POST owner/cashier), `/api/config` (publik; GA4, WhatsApp mode, kuota, ekspedisi), `/api/track` (publik), `/api/shipping/destinations` dan `/api/shipping/check` (publik; API key tetap di server), `/api/analytics/summary` (**owner only**).
- Akun bawaan pemilik hanya dipakai saat inisialisasi. Ganti lewat `vars` `INITIAL_OWNER_EMAIL` / `INITIAL_OWNER_PASSWORD` di `wrangler.jsonc` sebelum deploy pertama, lalu buat akun kasir/gudang lewat dashboard.
- Customer memakai akun backend sendiri (`customers`), sehingga bisa masuk dari perangkat lain tanpa bergantung pada `localStorage`.

### Toko (Customer) — `/toko/`

- **Tiga halaman utama:** Home di `/toko/`, katalog lengkap di `/toko/produk/`, dan profil toko di `/toko/tentang-kami/`. Header dan footer identik di seluruh halaman, termasuk halaman keranjang, checkout, akun, dan login. Link lama `/toko/#produk` dan `/toko/#tentang` tetap dialihkan ke halaman baru.
- **Publik tanpa login:** Home, Produk, detail produk, pencarian nama, filter kategori dari data backend, sorting A–Z/Z–A dan harga, harga jual, status stok, tambah ke keranjang, serta kelola keranjang di `/toko/keranjang/`.
- **Wajib login:** `/toko/checkout/`, `/toko/akun/`, dan `/toko/pesanan-saya/`. URL lama `/toko/pesanan/` kini mengalihkan ke Pesanan Saya. Jika belum login, halaman login menerima `?next=…` dan mengembalikan pelanggan ke halaman tujuan dengan keranjang tetap utuh. Ikon paket di header (sebelah keranjang) menampilkan badge jumlah pesanan yang perlu ditindaklanjuti.
- **Keranjang persisten:** `localStorage` menyimpan produk, jumlah, dan snapshot harga/gambar. Saat keranjang/checkout dibuka, backend membandingkan harga dan stok terbaru; produk habis atau harga berubah diberi peringatan dan tidak bisa dipesan jika stok kurang.
- **Checkout tervalidasi backend:** nama/HP/alamat diisi pelanggan, metode bayar diambil dari `/api/payment-methods`, total dihitung ulang server, stok dicek server, dan `clientId` mencegah pesanan dobel. Kode pesanan unik berbentuk `AGS-YYYYMMDD-NNN-XX`.
- **Pembayaran jujur:** hanya `cod` (Bayar di Tempat/Kasir) dan `transfer` yang tersedia. Status awal masing-masing `belum_dibayar` dan `menunggu_verifikasi`; status tidak otomatis `lunas` karena tidak ada gateway pembayaran online yang terhubung. Staf dapat mengubah status melalui `PATCH /api/orders/:id/payment`.
- **Pesanan Saya:** `/toko/pesanan-saya/` menampilkan Semua / Belum Dibayar / Dikemas / Dikirim / Selesai / Dibatalkan beserta jumlah. Kartu memuat nomor, tanggal, "Toko Mertani", foto/nama/jumlah/harga produk, total, ongkir, metode bayar, metode kirim, dan status. Detail menampilkan timeline 11 tahap (waktu, catatan, pelaku), riwayat notifikasi WhatsApp, dan aksi sesuai status. Tombol "KONFIRMASI PESANAN DITERIMA" hanya muncul saat status `sampai`, menyimpan waktu dan identitas penerima, lalu mengubah pesanan menjadi `selesai` dan mengirim notifikasi. Staf berwenang juga dapat melakukan konfirmasi yang sama dari Kasir.
- **Ulasan:** setelah `selesai`, pelanggan memberi 1–5 bintang, teks, dan memilih produk yang dinilai. Satu produk hanya bisa diulas sekali per pesanan (`rev_<orderId>_<productId>`). Penilaian tersimpan di `order_reviews`; belum ada agregasi bintang ke katalogproduk, sehingga kartu produk belum menampilkan rating rata-rata.
- **Cek ongkir di dalam checkout:** halaman `/toko/cek-ongkir/` kini mengalihkan ke `/toko/checkout/`. Form penerima (nama, HP, alamat, kecamatan, kabupaten/kota, provinsi, kode pos) dan pencarian wilayah ada di checkout. Tarif dihitung lewat endpoint server RajaOngkir V2 (`https://rajaongkir.komerce.id/api/v1/`, header `key`, form-urlencoded, berat gram dari katalog backend). Asal tetap Toko Mertani (Ngadisono, Kaliwiro, Wonosobo 56364). **Tidak ada tarif tiruan:** tanpa `RAJAONGKIR_API_KEY`, API menolak HTTP 503 dengan pesan "belum tersedia".
- **Kuota divalidasi backend:** 3–5 percobaan/hari (default 5, hari WIB). Pengunjung anonim dikenali dari cookie HttpOnly `sa_vid`; pelanggan login memakai `user:<id>`, sehingga kuota tidak bisa direset dengan menghapus cache. Sisa kuota ditampilkan di checkout dan dikembalikan `/api/config`; kelebihan kuota mendapat HTTP 429.
- **Ongkir ikut checkout:** tarif terpilih disimpan sebagai `quoteId`, dikirim saat `POST /api/orders`, lalu divalidasi ulang server (masa berlaku 24 jam, identitas/alamat penerima, isi dan berat keranjang, serta status pakai). Total = subtotal + ongkir; kutipan yang sudah terpakai tidak bisa dipakai ulang.
- **Notifikasi WhatsApp A–H:** templat dibuat dari perubahan status yang tersimpan backend, memakai nomor dari data pelanggan, dengan riwayat, deduplikasi per status, status Menunggu/Terkirim/Gagal, dan tombol coba ulang. Jika `WHATSAPP_API_URL`, `WHATSAPP_PHONE_NUMBER_ID`, dan `WHATSAPP_API_TOKEN` tidak lengkap, status tetap **Menunggu** dan UI menyediakan tautan "Kirim WhatsApp" (template otomatis, pengiriman manual). Status `terkirim` hanya ditulis setelah provider mengembalikan ID pesan; tanpa kredensial tidak ada klaim broadcast otomatis berhasil.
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
- **Kasir:** empat menu POS, CRM & Broadcast, Database Pelanggan, dan Pesanan Online. Workspace Pesanan Online memakai `/api/orders` yang sama dengan Toko/Gudang: filter nomor/nama/HP/resi/status/status bayar, detail lengkap (penerima, alamat, produk, ongkir, kurir, resi, timeline, riwayat), verifikasi pembayaran, teruskan ke Gudang, atur kurir/resi, tandai dikirim/dalam perjalanan/sampai, konfirmasi penerimaan, pembatalan, dan coba ulang notifikasi. CRM dapat menyaring penerima berdasarkan kanal online/offline dan kategori produk. Kampanye WhatsApp membuka `wa.me` untuk ditinjau petugas; broadcast otomatis hanya berjalan bila WhatsApp Business API dikonfigurasi.
- **Reset demo** untuk mengembalikan data contoh.

### Gudang — `/gudang/`

- Menu **Persiapan Pesanan Online** menampilkan pesanan yang diteruskan Kasir (`diproses`, `disiapkan`, `dikemas`, `siap_dikirim`) beserta penerima, alamat, produk, dan status pembayaran.
- Petugas Gudang memeriksa stok katalog backend, mencatat jumlah diambil/dikemas per produk serta catatan kendala, lalu `Mulai persiapan` → `Tandai selesai dikemas` → `Tandai siap dikirim`.
- Setiap aksi memanggil `PATCH /api/orders/:id/action`, sehingga Kasir, Pesanan Saya, timeline 11 tahap, notifikasi WhatsApp, dan activity log berubah bersamaan tanpa database terpisah.

### Model status & notifikasi

- Status pemenuhan: `baru → diproses → disiapkan → dikemas → siap_dikirim → dikirim → dalam_perjalanan → sampai → selesai`, plus `batal`. Status pembayaran (`belum_dibayar`, `menunggu_verifikasi`, `lunas`, `gagal`) disimpan terpisah dan tidak mengubah status pemenuhan.
- Timeline 11 tahap utama ditulis sekali per status (`UNIQUE(order_id, stage)`) dengan waktu, catatan, dan pelaku. `dikirim` hanya berarti paket diserahkan ke kurir; `sampai` adalah status terpisah dan satu-satunya prasyarat tombol konfirmasi penerimaan.
- Templat WhatsApp A–H dibuat backend dari perubahan status tersimpan. Notifikasi dibuat sekali per template per pesanan, memiliki status Menunggu/Terkirim/Gagal, dapat dicoba ulang oleh staf, dan tidak akan berubah menjadi `terkirim` tanpa message ID dari provider. Tanpa kredensial WhatsApp Business API, tombol "Kirim WhatsApp" membuka `wa.me` dengan teks template (manual).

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
| `WHATSAPP_API_URL` | secret/var opsional | Untuk broadcast otomatis | Endpoint Cloud API WhatsApp Business (mis. `https://graph.facebook.com/v21.0/<PHONE_NUMBER_ID>/messages`). |
| `WHATSAPP_PHONE_NUMBER_ID` | secret/var opsional | Untuk broadcast otomatis | ID nomor bisnis WhatsApp yang digunakan sebagai pengirim. |
| `WHATSAPP_API_TOKEN` | secret Worker | Untuk broadcast otomatis | Token akses Cloud API. Jangan pernah disimpan di browser/repositori. Tanpa ketiga variabel ini, notifikasi tetap dibuat dengan template backend tetapi hanya bisa dikirim manual melalui tautan WhatsApp. |

Contoh (Cloudflare):

```powershell
npx wrangler secret put RAJAONGKIR_API_KEY
npx wrangler secret put SHIPPING_ORIGIN_ID      # opsional
npx wrangler secret put SHIPPING_DAILY_LIMIT    # opsional, 3..5
npx wrangler secret put GA4_MEASUREMENT_ID      # opsional
npx wrangler secret put WHATSAPP_API_URL        # opsional, broadcast otomatis
npx wrangler secret put WHATSAPP_PHONE_NUMBER_ID # opsional
npx wrangler secret put WHATSAPP_API_TOKEN      # opsional
```

Identitas pengunjung memakai cookie HttpOnly `sa_vid` (30 hari) dan `sa_sid`; event yang dicatat adalah `page_view`, `session`, `view_item`, `add_to_cart`, `begin_checkout`, `purchase`, `whatsapp_click`, `search`, `category_click`, dan `shipping_check`. Hanya ID acak, path, kategori, dan nilai numerik yang disimpan — tidak ada nama/telepon pelanggan. `purchase` internal dicatat backend sekali per pesanan saat staf menandai pesanan `selesai` atau pembayaran `lunas`; GA4 `purchase` hanya dikirim saat pesanan benar-benar baru.

> Status saat ini: karena `RAJAONGKIR_API_KEY` dan `GA4_MEASUREMENT_ID` belum diisi di lingkungan deployment, tarif ongkir live dan GA4 belum dapat diverifikasi. Keduanya tidak dipalsukan; analytics internal sudah aktif.

## Menjalankan lokal

```powershell
python -m http.server 8080
```

Buka <http://localhost:8080/> untuk melihat tampilan statis. Halaman `/toko/`, `/toko/produk/`, `/toko/tentang-kami/`, `/toko/checkout/`, `/toko/pesanan-saya/`, `/toko/keranjang/`, dan `/toko/login/` dapat dirender, tetapi `/api/catalog`, `/api/orders`, `/api/shipping/*`, `/api/analytics/summary`, dan endpoint lain mengembalikan 404 tanpa Worker. `/toko/cek-ongkir/` dan `/toko/pesanan/` adalah halaman pengalih. Analitik butuh sesi owner dari Worker. Route pendek (`/erp`, `/kasir`, `/gudang`, `/toko`, `/admin`), RBAC, dan seluruh alur checkout hanya aktif saat dijalankan sebagai Worker.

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

## Safety Stock Berbasis Cuaca (Modul Gudang)

Fitur ini menyesuaikan batas minimal rak (`effective_min_stock`) dari cuaca harian lokasi toko. Default mode adalah `dry_run`: sistem mencatat simulasi ke `safety_stock_adjustments` dengan `mode=dry_run` tanpa mengubah katalog. Ubah menjadi `live` hanya setelah hasil simulasi diperiksa.

### Variabel lingkungan baru

| Variabel | Default | Keterangan |
| --- | --- | --- |
| `WEATHER_SAFETY_STOCK_MODE` | `dry_run` | `off`, `dry_run`, atau `live` |
| `WEATHER_PROVIDER` | `bmkg` | `bmkg` (utama) atau `openmeteo` |
| `BMKG_ADM4_CODE` | `33.07.09.1020` | Wonosobo Barat, Kec. Wonosobo, Kab. Wonosobo, Jawa Tengah. Endpoint yang dipakai: `https://www.bmkg.go.id/publik/cuaca/<kode>` |
| `BMKG_API_KEY` | kosong | Opsional, simpan sebagai secret Worker bila dibutuhkan |
| `WEATHER_CACHE_TTL_HOURS` | `4` | Cache snapshot di database, dibatasi 3 sampai 6 jam |
| `WEATHER_FALLBACK_OPEN_METEO` | `false` | Aktifkan hanya bila fallback Open-Meteo diinginkan |
| `WEATHER_LATITUDE` / `WEATHER_LONGITUDE` | kosong | Wajib bila fallback Open-Meteo aktif |

Atur secret dengan `npx wrangler secret put BMKG_API_KEY`. Cron Trigger di `wrangler.jsonc` berjalan tiap 4 jam dan memanggil sinkronisasi yang sama dengan endpoint `POST /api/weather/refresh` (khusus owner). Status terakhir tersedia di `GET /api/weather/status` (owner/warehouse).

### Migrasi database

Tidak ada langkah manual. Saat Durable Object pertama kali dibangun setelah deploy, Worker menjalankan migrasi additive di SQLite:

- Tabel baru `weather_snapshots` (`location_key`, `rain_mm`, `humidity_pct`, `temp_c`, `source`, `fetched_at`) sebagai cache cuaca.
- Tabel baru `safety_stock_adjustments` (`product_id`, `old_min_stock`, `new_min_stock`, `multiplier`, `reason`, `mode`, `created_at`) sebagai jejak penyesuaian, terpisah antara simulasi dan live.
- Field produk pada katalog JSON dinormalisasi secara lazy saat dibaca (`getCatalog`): `crop_type` default `umum`, `weather_sensitivity` default `medium`, `base_min_stock` dari batas minimal lama (`shelfMin`/`rackMinStock`), `effective_min_stock` awalnya sama dengan base, `max_weather_multiplier` default `1.6`, `manual_override_min_stock` dan `weather_override_expires_at` null. Data lama tetap terbaca tanpa downtime.

### Menjalankan test

```powershell
node --test test/weather-safety-stock.test.mjs
```

Test mencakup cuaca normal, hujan tinggi, kelembapan tinggi, suhu tinggi, cap rak dan pengali, override manual dan kedaluwarsanya, cooldown 24 jam, normalisasi BMKG/Open-Meteo, schema mismatch, dan fallback saat fetch gagal.

### Risiko saat deploy

- Kode `BMKG_ADM4_CODE` harus benar untuk lokasi toko, bila tidak cuaca yang dipakai adalah wilayah lain.
- Schema publik BMKG dapat berubah. Normalisasi dibuat defensif dan gagal dengan aman memakai snapshot terakhir, tetapi pantau log `WEATHER_REFRESH` setelah deploy pertama.
- Mode `live` mengubah batas notifikasi rak di halaman Gudang. Jalankan `dry_run` minimal satu siklus cron penuh sebelum beralih.
- Cron 4 jam membutuhkan cache TTL 3 sampai 6 jam di atas; refresh manual owner selalu mengambil data baru.
- Field katalog baru dikirim ke `GET /api/catalog`. Field tersebut bukan rahasia, tetapi periksa kembali bila di masa depan ada field sensitif yang ditambahkan ke objek produk yang sama.

### Bukti Pembelian Stok (Modul Gudang)

Setiap pembelian stok dapat dicatat sebagai bukti pembelian dengan rincian barang masuk, informasi pembayaran, lampiran bukti bayar, dan jejak audit verifikasi di halaman Gudang, menu **Bukti Pembelian**.

- Tabel additive di Durable Object SQLite: `purchase_receipts` (transaksi, status `draft|pending_verification|verified|rejected|missing_proof`, `stock_applied_at`, kolom `idempotency_key` unik), `purchase_receipt_items` (SKU, qty, harga satuan, total baris), dan `purchase_receipt_attachments` (metadata berkas plus data berkas sebagai BLOB di SQLite agar tidak perlu bucket eksternal). Migrasi berjalan otomatis saat worker pertama kali dibangun setelah deploy, tanpa mengubah data katalog lama.
- Endpoint terproteksi: `GET /api/purchases` dan `GET /api/purchases/:id` (owner/warehouse, dengan filter pencarian, tanggal, metode bayar, status, dan ringkasan KPI), `POST /api/purchases` (header `Idempotency-Key` mencegah stok ganda; opsi `apply_to_warehouse_stock` menambahkan stok gudang berdasarkan SKU), `POST /api/purchases/:id/attachments` (JPG/PNG/WebP/PDF, maks 5 MB, dikirim sebagai JSON base64), `GET /api/purchases/:id/attachments/:attachmentId` untuk pratinjau/unduh, serta `POST /api/purchases/:id/verify` dan `POST /api/purchases/:id/reject` khusus owner.
- Total (baris, subtotal, total) selalu dihitung ulang di server oleh `purchase-receipts.js`. Bila stok diterapkan, metode bukan `tempo`, dan belum ada lampiran, status menjadi `missing_proof`; lampiran pertama menaikkannya ke `pending_verification`. Transaksi `verified` bersifat immutable: nominal, SKU, dan lampiran tidak dapat diubah lagi.
- Bila nanti volume lampiran besar, data berkas dapat dipindahkan ke R2: isi `file_key` dengan kunci objek R2 dan baca dari bucket pada endpoint unduhan. Binding R2 belum dikonfigurasi di project ini, dan tidak ada kredensial yang disimpan di kode.
- Test: `node --test test/purchase-receipts.test.mjs` (perhitungan total, validasi item, `missing_proof`, immutability, validasi lampiran/MIME/ukuran, kontrak idempotency, dan penegasan RBAC owner pada endpoint verifikasi di `worker.js`).
