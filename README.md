<div align="center">

# 🌸 Bloomcraft AI — Web Client

**Rangkai buket bunga impianmu secara interaktif langsung di browser, cek estimasi harga otomatis, konsultasi dengan Bloom AI, hingga pesan via WhatsApp dalam beberapa klik.**

[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Fabric.js](https://img.shields.io/badge/Fabric.js-6.5-FF6B6B?style=flat-square)](https://fabricjs.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

[Live Demo](https://bloomcraft.perdfolio.space) · [Fitur Utama](#-fitur-utama) · [Mulai Cepat](#-mulai-cepat) · [Konfigurasi Environment](#-konfigurasi-environment)

</div>

---

## Daftar Isi

- [Tentang Project](#-tentang-project)
- [Fitur Utama](#-fitur-utama)
- [Tech Stack](#-tech-stack)
- [Struktur Folder](#-struktur-folder)
- [Mulai Cepat](#-mulai-cepat)
- [Konfigurasi Environment](#-konfigurasi-environment)
- [Integrasi REST API](#-integrasi-rest-api)
- [Perintah yang Tersedia](#-perintah-yang-tersedia)
- [Deployment](#-deployment)

---

## 🌷 Tentang Project

Memesan buket bunga *custom* sering kali bikin bingung—pembeli sulit membayangkan hasil akhirnya, sementara florist harus bolak-balik menjelaskan kombinasi bunga dan perkiraan harga lewat chat.

**Bloomcraft AI (Web Client)** hadir untuk menjembatani masalah tersebut. Ini adalah aplikasi frontend berbasis React & TypeScript yang menghadirkan pengalaman *florist* modern dalam satu antarmuka responsif: mulai dari kanvas merangkai bunga 2D secara bebas, kalkulasi estimasi harga otomatis, katalog buket siap pesan, asisten AI untuk mencari inspirasi, sampai pendaftaran kelas workshop.

---

## ✨ Fitur Utama

### 1. Kanvas Merangkai Bunga Interaktif (`BloomCraft Studio`)
- **Bebas Berkreasi di Atas Fabric.js v6**: Pilih berbagai jenis bunga dan kertas *wrapping*, lalu atur posisi, rotasi, ukuran, serta urutan layer langsung di kanvas.
- **Sistem Dual-Layer Wrapping**: Kertas *wrapping* terdiri dari lapisan belakang (`wrapping-back`) dan depan (`wrapping-front`) yang saling terhubung, sehingga tangkai bunga terlihat benar-benar masuk ke dalam buket secara natural.
- **Riwayat Undo & Redo**: Bebas bereksperimen tanpa takut salah langkah berkat manajemen histori kanvas.
- **State Tetap Terjaga**: Pindah ke halaman Katalog atau ChatBot tidak akan menghapus rangkaian yang sedang kamu buat.
- **Unduh Desain Ber-Watermark & QR Code**: Hasil rangkaian bisa diekspor menjadi gambar siap bagikan lengkap dengan watermark halus dan QR Code yang mengarah ke situs Bloomcraft AI.

### 2. Prediksi Harga Otomatis & Pesan via WhatsApp
- Memindai otomatis setiap tangkai bunga dan skala ukuran *wrapping* (`Small`, `Medium`, `Large`) yang ada di kanvas.
- Menghitung rincian estimasi biaya secara *real-time* berdasarkan harga aset, *multiplier* ukuran wrapping, biaya jasa rangkai, dan rentang toleransi harga dari server.
- Ringkasan pesanan bisa langsung dikirim ke WhatsApp toko tanpa perlu mengetik ulang dari nol.

### 3. Katalog Buket Siap Pesan
- Menampilkan koleksi buket siap kirim lengkap dengan detail jenis bunga, rekomendasi acara (*occasion*), tag, dan tampilan modal detail produk.
- Terhubung langsung dengan rekomendasi dari Bloom AI sehingga pengguna bisa langsung membuka detail produk dari dalam percakapan chat.

### 4. Konsultasi dengan Bloom AI (ChatBot)
- Asisten virtual untuk membantu memilih buket berdasarkan acara (wisuda, *anniversary*, ulang tahun, dll.) maupun *budget*.
- Dilengkapi saran pertanyaan lanjutan (*suggested follow-ups*) dan kartu rekomendasi produk kontekstual.

### 5. Jadwal & Pendaftaran Workshop Florist
- Menyajikan daftar sesi workshop merangkai bunga lengkap dengan informasi fasilitas yang didapatkan serta formulir pendaftaran langsung dari aplikasi.

### 6. Responsif & Mendukung Tema Terang/Gelap
- Tata letak adaptif untuk desktop, tablet (*landscape* & *portrait*), hingga ponsel—menggunakan *sidebar* di layar lebar dan *bottom dock/navbar* di perangkat mobile.

---

## 🛠️ Tech Stack

| Kategori | Teknologi |
| :--- | :--- |
| **Core** | React 18, TypeScript 5.6, Vite 6 |
| **Canvas Engine** | Fabric.js v6 (`fabric`) |
| **Styling & UI** | Tailwind CSS 3, Radix UI (`Dialog`, `Tabs`, `Separator`, `Slot`), Lucide Icons |
| **Utilitas** | `qrcode`, `class-variance-authority`, `clsx`, `tailwind-merge` |
| **Hosting / CI** | AWS Amplify (`amplify.yml`) / Static SPA Hosting |

---

## 📁 Struktur Folder

```text
client-web/
├── public/                     # Aset statis publik (favicon, aturan _redirects SPA)
├── src/
│   ├── components/
│   │   ├── canvas/             # Workspace utama kanvas Fabric.js
│   │   ├── chatbot/            # Tampilan chat konsultasi Bloom AI
│   │   ├── home/               # Halaman Beranda
│   │   ├── katalog/            # Halaman Katalog & modal detail produk
│   │   ├── layout/             # TopNavbar, AssetCatalogMenu, QuickActionBar
│   │   ├── navigation/         # BottomNavbar untuk mobile & tablet portrait
│   │   ├── order/              # Modal prediksi harga & pemesanan WhatsApp
│   │   ├── ui/                 # Komponen UI dasar reusable (Radix + Tailwind)
│   │   └── workshop/           # Halaman daftar & modal pendaftaran workshop
│   ├── config/
│   │   └── env.ts              # Validasi & single source of truth environment variables
│   ├── context/
│   │   └── CanvasContext.tsx   # State global aplikasi, rute aktif, dan sinkronisasi kanvas
│   ├── data/
│   │   └── navigationConfig.ts # Konfigurasi menu navigasi
│   ├── hooks/                  # Custom hooks (useCanvasHistory, useResponsiveCanvas)
│   ├── lib/                    # Helper utilitas (Tailwind class merging)
│   ├── services/               # Layer komunikasi REST API (apiClient, asset, store, chat)
│   ├── types/                  # Definisi tipe TypeScript (API & Canvas)
│   └── utils/                  # Asset preloader, canvas exporter, layer manager, price predictor
├── .env.example                # Template variabel environment
├── amplify.yml                 # Konfigurasi build AWS Amplify
└── vite.config.ts              # Konfigurasi bundler Vite
```

---

## 🚀 Mulai Cepat

### Prasyarat

Pastikan perangkatmu sudah terpasang:
- **Node.js** versi `18.x` atau lebih baru (disarankan versi LTS)
- **npm** (biasanya sudah termasuk bersama Node.js)

### Langkah Instalasi

1. **Clone repository ini**
   ```bash
   git clone git@github.com:agusperdii/2d-bouquet.git
   cd 2d-bouquet
   ```

2. **Pasang seluruh dependensi**
   ```bash
   npm install
   ```

3. **Siapkan file environment**
   ```bash
   cp .env.example .env
   ```
   Sesuaikan isi `.env` bila kamu menggunakan server API lokal atau staging.

4. **Jalankan server pengembangan**
   ```bash
   npm run dev
   ```
   Buka alamat lokal yang muncul di terminal (biasanya `http://localhost:5173`).

---

## ⚙️ Konfigurasi Environment

Seluruh konfigurasi environment divalidasi secara ketat saat aplikasi dijalankan melalui [`src/config/env.ts`](src/config/env.ts). Berikut daftar variabel yang didukung:

| Variabel | Deskripsi | Nilai Default / Contoh |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Base URL backend REST API Bloomcraft AI | `https://apibloom.perdfolio.space/api/v1` |
| `VITE_APP_PUBLIC_URL` | URL publik web aplikasi (dipakai untuk QR Code pada gambar hasil unduhan kanvas) | `https://bloomcraft.perdfolio.space` |
| `VITE_API_TIMEOUT_MS` | Batas waktu *timeout* request API dalam milidetik (`1000`–`60000`) | `15000` |
| `VITE_ENABLE_MOCK_FALLBACK` | Opsi fallback mock untuk pengembangan lokal (otomatis dipaksa `false` pada mode produksi) | `false` |

---

## 🔌 Integrasi REST API

Aplikasi ini mengambil seluruh data aset, katalog, pengaturan toko, dan respons AI langsung dari backend REST API:

| Method | Endpoint | Kegunaan |
| :--- | :--- | :--- |
| `GET` | `/health` | Memeriksa status kesehatan server & database |
| `GET` | `/settings` | Mengambil profil toko, nomor WhatsApp, aturan harga kanvas, dan konfigurasi sambutan AI |
| `GET` | `/assets/flowers` | Daftar aset bunga (gambar, harga satuan, tinggi default) untuk kanvas |
| `GET` | `/assets/wrappings` | Daftar aset wrapping (gambar depan & belakang, harga dasar) |
| `GET` | `/catalog` | Daftar produk buket siap pesan |
| `GET` | `/workshops` | Daftar jadwal workshop merangkai bunga |
| `POST` | `/chat` | Mengirim riwayat percakapan dan prompt ke Bloom AI |

> **Catatan tentang CORS Aset Gambar:** Untuk memastikan fitur ekspor kanvas (`toDataURL`) berjalan lancar tanpa *tainted canvas*, server penyimpanan aset (misal AWS S3 / CDN) perlu mengizinkan header CORS yang sesuai. Aplikasi juga sudah dilengkapi mekanisme *asset preloading* dan *retry* CORS otomatis di [`src/utils/canvasLayerManager.ts`](src/utils/canvasLayerManager.ts).

---

## 📜 Perintah yang Tersedia

| Perintah | Deskripsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server pengembangan Vite dengan Hot Module Replacement (HMR) |
| `npm run build` | Melakukan pemeriksaan tipe TypeScript (`tsc -b`) lalu membuat bundle produksi di folder `dist/` |
| `npm run preview` | Menjalankan server lokal untuk pratinjau hasil build produksi |

---

## ☁️ Deployment

Project ini sudah siap dideploy ke **AWS Amplify** maupun platform *static hosting* lainnya (seperti Netlify, Vercel, atau Cloudflare Pages):

- **AWS Amplify**: Konfigurasi build sudah tersedia di [`amplify.yml`](amplify.yml) dengan perintah `npm ci` → `npm run build` dan direktori output `dist`.
- **SPA Routing**: File [`public/_redirects`](public/_redirects) sudah disediakan untuk menangani *fallback* rute SPA.
- Jangan lupa mengatur variabel environment (`VITE_API_BASE_URL`, `VITE_APP_PUBLIC_URL`, dll.) di dashboard platform hosting yang digunakan.

---

<div align="center">
  <strong>Bloomcraft AI</strong> — Private Repository · Hak cipta dilindungi.
</div>
