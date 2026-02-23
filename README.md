<p align="center">
  <img src="https://img.icons8.com/3d-fluency/94/washing-machine.png" alt="LaundryPOS Logo" width="94" height="94"/>
</p>

<h1 align="center">🧺 LaundryPOS</h1>

<p align="center">
  <strong>Sistem Point of Sale (POS) Modern untuk Usaha Laundry</strong><br/>
  Offline-First • Progressive Web App • Multi-Bahasa
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js" alt="Next.js"/>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react" alt="React"/>
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript" alt="TypeScript"/>
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss" alt="Tailwind"/>
  <img src="https://img.shields.io/badge/PWA-Ready-5A0FC8?style=for-the-badge&logo=pwa" alt="PWA"/>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="License"/>
  <img src="https://img.shields.io/badge/status-Active%20Development-blue?style=flat-square" alt="Status"/>
  <img src="https://img.shields.io/badge/bahasa-Indonesia%20%7C%20English-orange?style=flat-square" alt="Language"/>
</p>

---

## 📋 Daftar Isi

- [Tentang](#-tentang)
- [Fitur Utama](#-fitur-utama)
- [Tech Stack](#-tech-stack)
- [Arsitektur](#-arsitektur)
- [Instalasi & Setup](#-instalasi--setup)
- [Panduan Penggunaan](#-panduan-penggunaan)
- [Struktur Proyek](#-struktur-proyek)
- [Database Schema](#-database-schema)
- [Role & Akses](#-role--akses)
- [Konfigurasi](#-konfigurasi)
- [Roadmap](#-roadmap)
- [Kontribusi](#-kontribusi)
- [Lisensi](#-lisensi)

---

## 🧾 Tentang

**LaundryPOS** adalah sistem Point of Sale (POS) berbasis web yang dirancang khusus untuk bisnis laundry. Dibangun dengan pendekatan **offline-first**, aplikasi ini dapat beroperasi penuh tanpa koneksi internet — data tersimpan di IndexedDB browser dan otomatis sinkronisasi ketika kembali online.

Aplikasi ini mendukung fitur PWA (Progressive Web App) sehingga dapat di-install langsung di smartphone atau desktop seperti aplikasi native.

### ✨ Mengapa LaundryPOS?

| | Keunggulan |
|---|---|
| 🔌 | **Offline-First** — Tetap berjalan tanpa internet, sinkronisasi otomatis |
| 📱 | **PWA** — Install di HP/desktop layaknya aplikasi native |
| 🌐 | **Multi-Bahasa** — Indonesia & English |
| 🎨 | **Tema Gelap/Terang** — Sesuaikan tampilan sesuai keinginan |
| 📊 | **Laporan Lengkap** — Revenue, pesanan, pelanggan, keuangan |
| 📲 | **QR Code** — Generate & scan untuk tracking pesanan |
| 🖨️ | **Cetak Struk** — Support printer thermal 58mm/80mm |
| 💬 | **WhatsApp** — Kirim notifikasi status pesanan langsung |

---

## 🚀 Fitur Utama

### 📊 Dashboard
- Ringkasan pendapatan & pesanan hari ini
- Grafik revenue 7 hari terakhir (Area Chart)
- Breakdown layanan berdasarkan tipe (Pie Chart)
- 10 pesanan terbaru dengan status real-time
- Quick Action: Pesanan Baru & Scan QR

### 📦 Manajemen Pesanan
- **Wizard 4 langkah** untuk buat pesanan baru:
  1. Pilih / buat pelanggan baru
  2. Pilih layanan & tambah ke keranjang
  3. Detail (kecepatan, alamat pickup, promo, catatan)
  4. Pembayaran (Cash, Transfer, QRIS, E-Wallet, Deposit)
- **Tracking status** lengkap:
  
  ```
  Diterima → Dicuci → Dikeringkan → Disetrika → Siap Ambil → Diantar → Selesai
  ```
- Filter pesanan berdasarkan status (tabbed view)
- Pencarian berdasarkan nomor order / nama pelanggan
- Pagination (15 item per halaman)
- Update status dengan satu klik
- Timeline riwayat status per pesanan
- Generate QR Code per pesanan
- Cetak struk thermal receipt
- Kirim notifikasi WhatsApp ke pelanggan

### 👥 Manajemen Pelanggan
- CRUD lengkap data pelanggan
- Sistem **Member** dengan diskon otomatis
- Sistem **Deposit** (saldo) untuk pembayaran
- Riwayat transaksi deposit per pelanggan
- Riwayat order per pelanggan
- Filter: Member / Non-Member

### 🧹 Manajemen Layanan
- 5 kategori layanan:
  - ⚖️ **Kiloan** — Cuci berdasarkan berat
  - 👔 **Satuan** — Per item (kemeja, celana, dll)
  - 🧥 **Dry Cleaning** — Cuci kering premium
  - 🔥 **Setrika Saja** — Layanan setrika
  - 👟 **Sepatu & Tas** — Cuci sepatu/tas
- 3 tingkat kecepatan: **Ekonomi** (0.8×), **Reguler** (1×), **Express** (1.5×)
- Harga dan estimasi hari yang dapat dikonfigurasi
- Nama layanan dalam 2 bahasa (ID & EN)

### 👨‍💼 Manajemen Karyawan
- Kelola data staf dengan role management
- 3 role: Pemilik, Kasir, Pekerja
- Toggle status aktif/nonaktif
- Pencarian karyawan

### 💰 Manajemen Pengeluaran
- Catat pengeluaran harian dengan kategori:
  - 🧴 Deterjen | ⚡ Listrik | 💧 Air | 🏠 Sewa | 💵 Gaji | 🔧 Peralatan | 📎 Lainnya
- Grafik pengeluaran bulanan (Bar Chart per kategori)
- Total pengeluaran bulan berjalan
- Filter & pencarian

### 🏷️ Promo & Voucher
- Buat kode promo: **Persentase** atau **Potongan Tetap**
- Konfigurasi: minimal order, batas maks diskon, kuota penggunaan
- Periode aktif (tanggal mulai & selesai)
- Status otomatis: Aktif, Nonaktif, Belum Mulai, Kedaluwarsa, Kuota Habis

### 📈 Laporan & Analitik
- **4 tab laporan** lengkap:
  - 💰 **Pendapatan** — Tren line chart + pie chart metode pembayaran
  - 📦 **Pesanan** — Bar chart status + breakdown tipe layanan
  - 👥 **Pelanggan** — Statistik + Top 10 pelanggan
  - 📊 **Keuangan** — Revenue vs pengeluaran, profit bersih
- Rentang waktu: Hari Ini, Minggu Ini, Bulan Ini, Custom
- **Export CSV** data pendapatan

### ⚙️ Pengaturan
- Informasi toko (nama, alamat, telepon, logo)
- Kustomisasi struk (footer text)
- Toggle notifikasi WhatsApp
- Diskon member default
- Bahasa: Indonesia / English
- Tema: Terang / Gelap / Sistem
- Manajemen data (seed sample / clear all)

---

## 🛠️ Tech Stack

| Kategori | Teknologi |
|---|---|
| **Framework** | [Next.js 16](https://nextjs.org/) (App Router) |
| **UI Library** | [React 19](https://react.dev/) |
| **Bahasa** | [TypeScript 5](https://www.typescriptlang.org/) |
| **Styling** | [Tailwind CSS 4](https://tailwindcss.com/) |
| **State Management** | [Zustand](https://zustand-demo.pmnd.rs/) (persisted) |
| **Database Lokal** | [Dexie.js](https://dexie.org/) (IndexedDB) |
| **Charts** | [Recharts](https://recharts.org/) |
| **QR Code** | [qrcode](https://www.npmjs.com/package/qrcode) + [html5-qrcode](https://www.npmjs.com/package/html5-qrcode) |
| **Internationalization** | [next-intl](https://next-intl-docs.vercel.app/) |
| **Icons** | [Lucide React](https://lucide.dev/) |
| **Tema** | [next-themes](https://github.com/pacocoursey/next-themes) |
| **Print** | [react-to-print](https://www.npmjs.com/package/react-to-print) |
| **PWA** | Service Worker + Web App Manifest |
| **Backend (Planned)** | [Supabase](https://supabase.com/) |

---

## 🏗️ Arsitektur

```
┌─────────────────────────────────────────────────┐
│                    Browser                       │
│  ┌───────────┐  ┌──────────┐  ┌──────────────┐ │
│  │  Next.js   │  │  Zustand  │  │   Dexie.js   │ │
│  │  App Router│  │  Store    │  │  (IndexedDB) │ │
│  │  (Pages)   │  │(Persisted)│  │  13 Tables   │ │
│  └─────┬─────┘  └─────┬────┘  └──────┬───────┘ │
│        │               │              │          │
│        └───────────────┼──────────────┘          │
│                        │                         │
│  ┌─────────────────────┼─────────────────────┐   │
│  │           Service Worker (PWA)             │   │
│  │     Network-First + Cache Fallback         │   │
│  └─────────────────────┼─────────────────────┘   │
└────────────────────────┼─────────────────────────┘
                         │
                   ┌─────┴─────┐
                   │  Supabase  │  ← Sync Queue Ready
                   │  (Planned) │
                   └───────────┘
```

**Alur Data Offline-First:**
1. Semua operasi CRUD berjalan langsung di **IndexedDB** (Dexie.js)
2. Setiap perubahan ditambahkan ke **Sync Queue**
3. Ketika online, queue diproses dan disinkronkan ke backend
4. Service Worker meng-cache assets untuk akses offline

---

## 📦 Instalasi & Setup

### Prerequisites

- **Node.js** >= 18.x
- **npm** atau **yarn** atau **pnpm**
- **Git**

### Langkah Instalasi

```bash
# 1. Clone repository
git clone https://github.com/naradaagastyajiwanta/LaundryPOS.git

# 2. Masuk ke direktori proyek
cd LaundryPOS

# 3. Install dependencies
npm install

# 4. Jalankan development server
npm run dev

# 5. Buka di browser
# http://localhost:3000
```

### Build untuk Production

```bash
# Build aplikasi
npm run build

# Jalankan production server
npm start
```

### Install sebagai PWA

1. Buka aplikasi di browser Chrome/Edge
2. Klik ikon **Install** (⊕) di address bar
3. Atau buka **Menu → Install App**
4. Aplikasi akan muncul seperti native app di desktop/home screen

---

## 📖 Panduan Penggunaan

### Login

Gunakan salah satu akun demo berikut:

| Role | Email | Password |
|---|---|---|
| 🔑 **Owner** | `owner@laundry.com` | `password` |
| 💳 **Kasir** | `kasir@laundry.com` | `password` |
| 🔧 **Pekerja** | `pekerja@laundry.com` | `password` |

### Alur Kerja Dasar

```
1. Login → Dashboard
2. Klik "Pesanan Baru"
3. Pilih / Buat Pelanggan
4. Pilih Layanan & Jumlah
5. Atur Detail (kecepatan, promo, dll)
6. Proses Pembayaran
7. Cetak Struk / Kirim WA
8. Update Status Pesanan Seiring Progres
```

### Load Sample Data

Untuk mencoba dengan data contoh:
1. Buka **Pengaturan** (⚙️)
2. Scroll ke bagian **Manajemen Data**
3. Klik **"Seed Sample Data"**
4. Data contoh (pelanggan, pesanan, pengeluaran) akan dimuat

---

## 📁 Struktur Proyek

```
laundry-pos/
├── public/
│   ├── manifest.json          # PWA manifest
│   ├── sw.js                  # Service Worker
│   └── icons/                 # App icons (192x192, 512x512)
│
├── src/
│   ├── app/                   # Next.js App Router
│   │   ├── layout.tsx         # Root layout + metadata
│   │   ├── page.tsx           # Root redirect
│   │   ├── providers.tsx      # Theme, Toast, DB init, SW
│   │   ├── globals.css        # Global styles
│   │   │
│   │   ├── login/             # Halaman login
│   │   ├── dashboard/         # Dashboard + layout
│   │   ├── orders/            # Daftar pesanan
│   │   │   ├── new/           # Buat pesanan baru (4-step wizard)
│   │   │   └── [id]/          # Detail pesanan
│   │   ├── customers/         # Daftar pelanggan
│   │   │   └── [id]/          # Detail pelanggan
│   │   ├── services/          # Manajemen layanan
│   │   ├── employees/         # Manajemen karyawan
│   │   ├── expenses/          # Pengeluaran
│   │   ├── promos/            # Promo & voucher
│   │   ├── reports/           # Laporan & analitik
│   │   ├── settings/          # Pengaturan aplikasi
│   │   │
│   │   └── api/               # API routes
│   │       ├── customers/     # API pelanggan
│   │       ├── employees/     # API karyawan
│   │       ├── expenses/      # API pengeluaran
│   │       ├── orders/        # API pesanan
│   │       ├── promos/        # API promo
│   │       ├── reports/       # API laporan
│   │       ├── services/      # API layanan
│   │       └── whatsapp/      # API WhatsApp
│   │
│   ├── components/
│   │   ├── layout/            # AppShell, Sidebar, Header, MobileNav
│   │   ├── shared/            # Receipt, QRScanner
│   │   └── ui/                # Reusable UI components (shadcn-inspired)
│   │       ├── badge.tsx
│   │       ├── button.tsx
│   │       ├── card.tsx
│   │       ├── dialog.tsx
│   │       ├── dropdown-menu.tsx
│   │       ├── input.tsx
│   │       ├── select.tsx
│   │       ├── table.tsx
│   │       ├── tabs.tsx
│   │       ├── toast.tsx
│   │       └── ...
│   │
│   ├── hooks/
│   │   └── useOnlineStatus.ts # Hook deteksi online/offline
│   │
│   ├── lib/
│   │   ├── store/index.ts     # Zustand store (auth, locale, theme, sync)
│   │   ├── db/
│   │   │   ├── offline.ts     # Dexie database schema & seed
│   │   │   ├── operations.ts  # CRUD operations
│   │   │   └── sync.ts        # Sync queue processing
│   │   ├── utils/
│   │   │   ├── cn.ts          # Class name utility
│   │   │   ├── format.ts      # Currency & date formatting
│   │   │   ├── print.ts       # Print utilities
│   │   │   └── qrcode-utils.ts# QR code generation
│   │   ├── i18n/              # i18n configuration
│   │   └── whatsapp/          # WhatsApp message helpers
│   │
│   ├── messages/
│   │   ├── id.json            # Bahasa Indonesia (241 keys)
│   │   └── en.json            # English (241 keys)
│   │
│   └── types/
│       └── index.ts           # TypeScript type definitions
│
├── package.json
├── tsconfig.json
├── next.config.ts
├── tailwind.config (via postcss)
└── eslint.config.mjs
```

---

## 🗄️ Database Schema

LaundryPOS menggunakan **13 tabel** di IndexedDB (via Dexie.js):

```
┌──────────────────┐    ┌──────────────────┐    ┌──────────────────┐
│      users       │    │    customers      │    │    services      │
├──────────────────┤    ├──────────────────┤    ├──────────────────┤
│ id, name, email  │    │ id, name, phone  │    │ id, name, type   │
│ phone, role      │    │ email, address   │    │ speed, price     │
│ is_active        │    │ is_member        │    │ unit, est_days   │
│ created/updated  │    │ deposit_balance  │    │ is_active        │
└──────────────────┘    │ member_discount  │    └──────────────────┘
                        └────────┬─────────┘
                                 │ 1:N
┌──────────────────┐    ┌────────┴─────────┐    ┌──────────────────┐
│   order_items    │◄───│     orders       │───►│ status_history   │
├──────────────────┤    ├──────────────────┤    ├──────────────────┤
│ id, order_id     │    │ id, order_number │    │ id, order_id     │
│ service_id       │    │ customer_id      │    │ status           │
│ quantity, weight │    │ status, total    │    │ changed_by       │
│ unit_price       │    │ payment_status   │    │ notes, timestamp │
└──────────────────┘    │ promo_id         │    └──────────────────┘
                        │ created_by       │
                        └────────┬─────────┘
                                 │ 1:N
┌──────────────────┐    ┌────────┴─────────┐    ┌──────────────────┐
│    expenses      │    │    payments       │    │     promos       │
├──────────────────┤    ├──────────────────┤    ├──────────────────┤
│ id, category     │    │ id, order_id     │    │ id, code, name   │
│ description      │    │ amount, method   │    │ type, value      │
│ amount, date     │    │ reference        │    │ min_order        │
│ created_by       │    │ received_by      │    │ start/end_date   │
└──────────────────┘    └──────────────────┘    │ usage_count      │
                                                 └──────────────────┘
┌──────────────────┐    ┌──────────────────┐
│   deposit_txns   │    │   sync_queue     │
├──────────────────┤    ├──────────────────┤
│ id, customer_id  │    │ id, table_name   │
│ amount, type     │    │ record_id        │
│ order_id         │    │ action, data     │
│ balance_after    │    │ synced           │
└──────────────────┘    └──────────────────┘
```

---

## 👤 Role & Akses

| Fitur | 🔑 Owner | 💳 Kasir | 🔧 Pekerja |
|---|:---:|:---:|:---:|
| Dashboard | ✅ | ✅ | ✅ |
| Buat Pesanan | ✅ | ✅ | ❌ |
| Kelola Pesanan | ✅ | ✅ | ✅ |
| Update Status | ✅ | ✅ | ✅ |
| Manajemen Pelanggan | ✅ | ✅ | ❌ |
| Manajemen Layanan | ✅ | ❌ | ❌ |
| Manajemen Karyawan | ✅ | ❌ | ❌ |
| Laporan & Analitik | ✅ | ❌ | ❌ |
| Pengeluaran | ✅ | ❌ | ❌ |
| Promo & Voucher | ✅ | ❌ | ❌ |
| Pengaturan | ✅ | ❌ | ❌ |

---

## ⚙️ Konfigurasi

### Environment Variables (Opsional)

Untuk integrasi Supabase (sync), buat file `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_key
```

### Konfigurasi Toko

Bisa dikonfigurasi melalui halaman **Pengaturan**:

| Setting | Default | Keterangan |
|---|---|---|
| Nama Toko | LaundryPOS | Tampil di struk & header |
| Alamat | - | Tampil di struk |
| Telepon | - | Tampil di struk |
| Logo | - | URL logo toko |
| Footer Struk | - | Teks bawah struk |
| Diskon Member | 10% | Diskon otomatis untuk member |
| WhatsApp | ON | Toggle notifikasi otomatis |
| Bahasa | Indonesia | Indonesia / English |
| Tema | Light | Light / Dark / System |

---

## 🗺️ Roadmap

- [x] Dashboard dengan statistik & grafik
- [x] CRUD Pesanan dengan wizard 4 langkah
- [x] Tracking status pesanan (7 tahap)
- [x] Manajemen pelanggan & sistem member
- [x] Sistem deposit pelanggan
- [x] 5 kategori layanan laundry
- [x] 3 tingkat kecepatan layanan
- [x] QR Code generation & scanning
- [x] Cetak struk thermal receipt
- [x] Integrasi WhatsApp notification
- [x] Sistem promo & voucher
- [x] Laporan lengkap (4 kategori)
- [x] Export CSV
- [x] Offline-first dengan IndexedDB
- [x] PWA (installable)
- [x] Multi-bahasa (ID/EN)
- [x] Dark/Light theme
- [x] Responsive (desktop & mobile)
- [x] Manajemen karyawan & role
- [x] Pencatatan pengeluaran
- [ ] Integrasi backend Supabase (real-time sync)
- [ ] Notifikasi push
- [ ] Barcode scanner untuk item
- [ ] Fitur antrian pelanggan
- [ ] Dashboard analitik lanjutan (AI insights)
- [ ] Multi-outlet support
- [ ] Integrasi payment gateway

---

## 🤝 Kontribusi

Kontribusi sangat diterima! Berikut langkah-langkahnya:

1. **Fork** repository ini
2. **Buat branch** fitur baru
   ```bash
   git checkout -b feature/fitur-baru
   ```
3. **Commit** perubahan
   ```bash
   git commit -m "feat: tambah fitur baru"
   ```
4. **Push** ke branch
   ```bash
   git push origin feature/fitur-baru
   ```
5. Buat **Pull Request**

### Konvensi Commit

```
feat:     Fitur baru
fix:      Perbaikan bug
docs:     Dokumentasi
style:    Formatting (tanpa perubahan kode)
refactor: Refactoring kode
test:     Menambah/memperbaiki test
chore:    Maintenance
```

---

## 📄 Lisensi

Proyek ini dilisensikan di bawah [MIT License](LICENSE).

---

<p align="center">
  Dibuat dengan ❤️ menggunakan <strong>Next.js</strong>, <strong>TypeScript</strong>, dan <strong>Tailwind CSS</strong>
</p>

<p align="center">
  <a href="#-laundrypos">⬆️ Kembali ke Atas</a>
</p>

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
