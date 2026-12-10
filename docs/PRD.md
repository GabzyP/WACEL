# PRD WACEL — Aplikasi Manajemen Usaha PWA (Offline-First)

Dokumen ini adalah Product Requirements Document (PRD) lengkap untuk membangun aplikasi **WACEL** dari tahap desain prototipe hingga menjadi aplikasi web progresif (PWA) siap pakai.

---

## 1. Ringkasan Produk

**WACEL** adalah aplikasi manajemen usaha berbasis website responsif / Progressive Web App (PWA) dengan arsitektur **offline-first** yang dirancang khusus untuk penggunaan satu tangan di HP Android. Pengguna utamanya adalah satu orang pemilik usaha (non-teknis) yang mengelola empat lini usaha sekaligus dalam satu aplikasi:

1. **Warung Sembako** (penjualan barang fisik harian & manajemen stok)
2. **Kue Pesanan (*Made-to-Order*)** (pencatatan pesanan, uang muka/DP, dan pelunasan)
3. **Penjualan Pulsa** (terhubung dengan saldo aplikasi JOLONA)
4. **Agen BRILink** (transfer, tarik tunai, setor tunai, dan pencatatan fee admin)

| Aspek | Ketentuan |
|---|---|
| Nama Aplikasi | **WACEL** |
| Platform | Mobile-first PWA (Android, dapat di-install ke *home screen*) |
| Arsitektur Data | **Offline-First** (seluruh data tersimpan lokal di perangkat menggunakan IndexedDB) |
| Pengguna Utama | Pemilik usaha tunggal, non-teknis |
| Bahasa & Format | Bahasa Indonesia sehari-hari, Rupiah (`Rp 150.000`) |
| Gaya Visual | Fintech Rapi (biru fintech, bersih, ruang kosong lega, angka besar) |

---

## 2. Rekomendasi Tech Stack & Arsitektur

Tech stack berikut dipilih agar aplikasi ringan di HP Android kelas menengah ke bawah, cepat saat dijalankan tanpa sinyal internet, dan mudah dibangun menggunakan *agentic coding*:

| Lapisan | Teknologi Rekomendasi | Alasan Pemilihan |
|---|---|---|
| **Framework UI** | **React + Vite + TypeScript** | Ringan, *build* cepat, aman secara tipe data (*type-safe*) untuk kalkulasi uang. |
| **Styling** | **Tailwind CSS** | Memudahkan konversi 1:1 dari hasil ekspor HTML Google Stitch. |
| **Ikon & Font** | **Lucide React** + **Plus Jakarta Sans** | Ikon garis konsisten dan tipografi angka Rupiah yang sangat mudah dibaca. |
| **Routing** | **React Router (`react-router-dom`)** | Navigasi mulus antara 4 tab utama dan sub-halaman di `Lainnya`. |
| **Database Lokal** | **Dexie.js (IndexedDB)** + `dexie-react-hooks` | Penyimpanan lokal *offline-first* berkapasitas besar, reaktif secara *real-time* di UI. |
| **PWA & Offline** | **`vite-plugin-pwa`** | Otomatis menghasilkan *Service Worker* dan *Web Manifest* agar bisa dibuka 100% offline. |
| **Ekspor & Backup** | JSON (Backup/Restore), `jspdf` (PDF), `xlsx` (Excel/CSV) | Memungkinkan pengguna mencadangkan data lokal ke penyimpanan HP dan mengunduh laporan. |
| **Pengujian** | **Vitest** (unit test logika) & **Playwright** (UI mobile test) | Memastikan perhitungan laba/rugi, stok, dan saldo BRILink tidak pernah meleset. |

---

## 3. Sistem Desain & Aturan Visual

Seluruh tampilan wajib mengikuti referensi di `docs/stitch-reference/` dengan token desain berikut:

- **Warna Utama:** Biru Fintech (header avatar, kartu laba positif, tombol utama, tab aktif).
- **Warna Latar:** Putih (`#FFFFFF`) untuk kartu dan abu-abu sangat muda (`#F8FAFC` / `#F3F4F6`) untuk latar halaman.
- **Warna Semantik:**
  - Pemasukan / Laba: Hijau (`+`)
  - Pengeluaran / Rugi: Merah (`-`)
  - Peringatan Stok Menipis: Kuning / Oranye
  - Transaksi Pindah Saldo: Netral (biru/abu-abu) dengan ikon panah tukar
- **Tipografi:** `Plus Jakarta Sans`, teks isi minimal 14–16 pt, nominal uang berukuran besar dan tebal.
- **Format Angka:** Selalu tampilkan awalan `Rp ` dengan pemisah titik ribuan (contoh: `Rp 18.450.000`).
- **Aksesibilitas:** Warna tidak boleh menjadi satu-satunya penanda; selalu sertakan tanda `+` / `-` dan ikon arah.

---

## 4. Struktur Navigasi & Tata Letak

- **Top Header (4 Halaman Utama):** Identik di `Ringkasan`, `Etalase`, `Aset`, dan `Lainnya` — berisi avatar profil bulat, sapaan pengguna + tanggal hari ini, dan ikon notifikasi di kanan atas. Posisi tetap (*fixed*) di atas.
- **Bottom Navigation (4 Tab Tetap):** Posisi tetap (*fixed*) di bawah dengan tepat 4 tab (jangan tambah tab kelima):
  1. `Ringkasan`
  2. `Etalase`
  3. `Aset`
  4. `Lainnya`
- **Sub-Halaman:** Halaman turunan dari `Lainnya` memakai top bar dengan tombol kembali (`←`) + judul halaman, **tanpa** bottom navigation.
- **Scrolling:** Area konten di tengah dapat digulir (*scrollable*) mengikuti tinggi layar HP Android.

---

## 5. Spesifikasi Fitur per Halaman

### 5.1 Halaman 1 — Ringkasan
1. **Kartu Laba / Rugi Bersih Hari Ini:**
   - Satu-satunya kartu berwarna penuh di halaman ini.
   - **Warna dinamis:** Biru fintech jika nilai `>= Rp 0`, berubah menjadi **merah** jika minus (`< Rp 0`).
   - Menampilkan angka `Laba / Rugi Bersih Hari Ini` (paling besar), serta dua angka pendukung: `Pemasukan Hari Ini` dan `Pengeluaran Hari Ini`.
2. **Ringkasan Total Aset:** Satu baris ringkas `Total Semua Aset` (Cash + BRI + JOLONA) yang berfungsi sebagai pintasan ke tab `Aset`.
3. **Riwayat Kegiatan Terakhir:**
   - Daftar campuran semua transaksi terbaru di atas (sembako, kue, kulakan, kebutuhan pribadi, pulsa, BRILink, pindah saldo).
   - Setiap baris dapat diketuk untuk membuka *bottom sheet* detail transaksi dengan tombol **Edit** dan **Hapus**.
   - Diakhiri tombol teks `Lihat Semua Riwayat`.
4. **Keadaan Kosong:** Jika belum ada transaksi hari ini, kartu biru menampilkan `Rp 0` dan daftar menampilkan pesan ramah + tombol pintasan ke `Etalase`.

### 5.2 Halaman 2 — Etalase
Hanya menampilkan **Sembako** dan **Kue Pesanan** (Pulsa & BRILink tidak boleh ada di sini).
1. **Bagian Atas:** Kolom pencarian produk + filter pill (`Semua`, `Sembako`, `Kue`).
2. **Kelompok Atas — Produk Sembako (Grid 2 kolom):**
   - Setiap kartu menampilkan: foto rasio seragam, nama, deskripsi singkat (maks 2 baris), harga jual, label stok (`Stok: 12`, `Stok menipis`, atau `Habis`), dan baris kontrol `- [angka] +` (**tanpa tombol konfirmasi di dalam kartu**).
   - Pengguna dapat memilih jumlah di beberapa kartu sekaligus. Tombol `-` nonaktif jika stok `Habis` atau sudah mencapai batas stok.
3. **Kelompok Bawah — Kue Pesanan / Made-to-Order (Grid 2 kolom):**
   - **Tanpa label stok** dan tanpa tombol `+/-`.
   - Menampilkan foto, nama kue, deskripsi, harga jual, dan tombol **`+ Pesanan`** (membuka form: nama pemesan, jumlah, tanggal ambil, total harga, uang muka/DP, aset penerima, catatan).
4. **Tombol Konfirmasi Mengambang (Sticky Bottom Bar):**
   - Muncul di tengah bawah layar (tepat di atas bottom nav) begitu minimal 1 kartu sembako memiliki jumlah `> 0` (misal: `Konfirmasi Stok Keluar (3 barang)`).
5. **Popup Konfirmasi Transaksi (Bottom Sheet):**
   - Menampilkan daftar produk terpilih, total nilai, pilihan aset wajib (`Cash`, `BRI`, `JOLONA`), catatan opsional, tombol `Batal` & `Simpan Transaksi`.
   - **Khusus Stok Masuk (Kulakan):** Sediakan kolom input manual **`Total Belanja Sesuai Struk`** agar pengguna mengisi sendiri nominal harga beli sesuai struk belanja.

### 5.3 Halaman 3 — Aset
Hanya terdiri dari **tepat 3 aset**: `Cash`, `BRI` (tampil tersamar `BRI ••••1234`), dan `JOLONA`.
1. **Bagian Atas:** Kartu `Total Semua Aset` dan tombol aksi **`Pindahkan Saldo`**.
2. **Tiga Kartu Aset Vertikal:** Masing-masing menampilkan ikon, nama aset, saldo besar, ringkasan masuk/keluar hari ini, tombol `+ Transaksi`, dan riwayat transaksi terakhir aset tersebut (bisa diketuk untuk Edit/Hapus).
3. **Formulir Transaksi (Bottom Sheet):**
   - **Pindahkan Saldo:** Pilih `Dari Aset` → `Ke Aset`, `Nominal`, `Catatan`. Netral (tidak memengaruhi laba/rugi).
   - **BRI (BRILink):** Pilih layanan (`Transfer`, `Tarik Tunai`, `Setor Tunai`), `Nominal Transaksi`, kolom terpisah **`Fee / Biaya Admin`**, pilihan aset penerima fee (`Cash`/`BRI`), dan `Catatan`.
   - **JOLONA (Pulsa):** Nomor/nama pembeli (opsional), `Modal Pulsa`, `Harga Jual`, aset penerima pembayaran (`Cash`/`BRI`), dan `Catatan`.
   - **Cash (Tunai Umum):** Pilih `Pemasukan` / `Pengeluaran`, `Nominal`, `Keterangan`, `Catatan`.

### 5.4 Halaman 4 — Lainnya & Sub-Halamannya
Berisi daftar menu vertikal terkelompok:
- **Profil:**
  - `Profil Saya` (edit foto/avatar, nama lengkap, nomor HP)
  - `Profil Usaha` (nama usaha, 4 lini usaha aktif, alamat warung, jam buka)
- **Usaha Saya:**
  - `Kelola Produk` (tambah, edit harga jual/deskripsi/stok awal, dan hapus produk sembako & kue)
  - `Kelola Kategori Produk` (kelola kategori di Etalase)
  - `Hutang dan Piutang` (2 tab: **Piutang Pelanggan** = kasbon pelanggan ke kita; **Hutang Pemasok** = utang kita ke agen/grosir; dilengkapi tombol `+ Catat` dan `Catat Bayar` untuk cicilan/pelunasan)
  - `Kelola Aset` (ubah nama tampilan, nomor tersamar BRI, dan saldo awal)
  - `Laporan` (filter Harian/Mingguan/Bulanan, kartu Laba/Rugi Bersih, grafik pemasukan vs pengeluaran, dan rincian per 4 usaha)
- **Data:**
  - `Ekspor & Cadangan Data` (status offline-first, cadangkan/pulihkan file JSON lokal, ekspor PDF & Excel/CSV)
  - `Riwayat Lengkap` (pencarian, filter tanggal/jenis/aset, dan fitur Edit/Hapus per baris)
- **Keamanan:** `Ganti Kata Sandi / PIN` (PIN 6 digit lokal), `Keluar Otomatis` (pilihan waktu kunci layar otomatis).
- **Tampilan:** `Ukuran Teks` (Normal / Besar), `Mode Gelap` (Aktif / Nonaktif).
- **Bantuan:** `Cara Pakai` (FAQ bahasa warung), `Tentang WACEL`.
- **Akun:** `Keluar` (tombol merah terpisah di paling bawah).

---

## 6. Aturan Logika Bisnis & Perhitungan Inti

1. **Laba / Rugi Bersih Hari Ini:**
   - Dihitung dari seluruh pemasukan bersih dikurangi pengeluaran operasional/belanja hari ini.
   - Transaksi **Pindahkan Saldo** bersikap **netral** (tidak menambah pemasukan dan tidak menambah pengeluaran).
2. **Otomatis Pindah Aset pada BRILink:**
   - `Tarik Tunai`: Saldo `BRI` **bertambah** sebesar nominal, saldo `Cash` **berkurang** sebesar nominal.
   - `Transfer` / `Setor Tunai`: Saldo `BRI` **berkurang** sebesar nominal, saldo `Cash` **bertambah** sebesar nominal.
   - `Fee / Biaya Admin`: Masuk ke aset penerima fee dan dihitung sebagai **pemasukan/laba bersih**.
3. **Penjualan Pulsa (JOLONA):**
   - Saldo `JOLONA` berkurang sebesar `Modal Pulsa`.
   - Aset penerima (`Cash`/`BRI`) bertambah sebesar `Harga Jual`.
   - Laba bersih = `Harga Jual - Modal Pulsa`.
4. **Integritas Edit & Hapus Riwayat:**
   - Setiap penghapusan atau pengeditan transaksi wajib melakukan *rollback* (mengembalikan) dampak stok produk dan saldo seluruh aset yang terlibat secara atomik dalam satu transaksi database.

---

## 7. Skema Database Lokal (IndexedDB / Dexie.js)

Struktur tabel minimal yang disarankan di IndexedDB:

- **`settings`**: Profil pengguna, profil usaha, PIN hash, preferensi tema (`modeGelap`, `ukuranTeks`, `autoLockMinutes`).
- **`assets`**: `id` (`cash` | `bri` | `jolona`), `name`, `maskedAccount`, `initialBalance`, `currentBalance`.
- **`categories`**: `id`, `name`, `type` (`sembako` | `kue`).
- **`products`**: `id`, `categoryId`, `type` (`sembako` | `kue`), `name`, `description`, `price`, `stock` (nullable untuk kue), `minStockAlert`, `imageUrl`.
- **`transactions`**: `id`, `type` (`sale_sembako` | `stock_in` | `cake_order` | `pulsa` | `brilink` | `cash_general` | `transfer_asset` | `debt_payment`), `timestamp`, `title`, `items` (JSON array produk/qty), `amount`, `fee`, `costAmount`, `fromAssetId`, `toAssetId`, `netProfitImpact`, `note`.
- **`debts`** (Hutang & Piutang): `id`, `type` (`piutang` | `hutang`), `personName`, `totalAmount`, `paidAmount`, `status` (`belum_lunas` | `lunas`), `dueDate`, `note`, `createdAt`.

---

## 8. Tahapan Pembuatan Program (Roadmap Agentic Coding)

1. **Fase 1 — Inisialisasi & Design System:** Setup Vite + React + TypeScript + Tailwind + `vite-plugin-pwa` + Lucide. Ekstrak token warna dan font dari `docs/stitch-reference/html/`. Bangun komponen global (`TopHeader`, `BottomNav`, `SubPageHeader`, `Card`).
2. **Fase 2 — Konversi UI Statis (1:1 dengan Stitch):** Bangun tampilan 4 halaman utama beserta seluruh *bottom sheet* dan sub-halaman `Lainnya` menggunakan data contoh (*mock data*). Lakukan pengecekan visual di ukuran layar HP (390×844 px).
3. **Fase 3 — Database Lokal Offline-First:** Implementasikan skema Dexie.js (`db.ts`), data awal (*seed data*), serta fungsi *backup/restore* JSON.
4. **Fase 4 — Integrasi Logika Transaksi & Pengujian:** Hubungkan seluruh formulir ke database lokal (multi-item Etalase, input struk stok masuk, auto-transfer BRILink, pulsa JOLONA, hutang-piutang, serta *rollback* Edit/Hapus riwayat). Uji seluruh alur dalam mode offline.