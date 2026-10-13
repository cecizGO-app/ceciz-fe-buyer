# AUDIT VISUAL PROTOTYPE & REPOSITORY — CECIZ GO BUYER BUDDY

**Tanggal Audit:** 13 Oktober 2026  
**Dokumen Referensi:**
- Prototype Lovable: `ceciz-go-buyer-buddy/ceciz-go-buyer-buddy-main` (Export Source Code & Asset)
- PRD Group A Buyer Side v1.3 (`PRD_Group_A_Buyer_Side_v1.3.md`)
- Master Prompt (`prompt_ai_coding_ceciz_go_buyer_buddy.md`)

---

## A. Audit Visual Prototype (Lovable Source Code & Asset)

### 1. Desain & Komposisi Visual
- **Tema & Nuansa:** Ramah, ceria, estetik K-pop pastel (*clean & modern*), bukan dashboard admin generik hitam-putih atau dark-navy.
- **Tipografi:**
  - Font Display: `Nunito`, sans-serif (tebal, membulat, ramah).
  - Font Body: `Nunito Sans`, sans-serif (sangat nyaman dibaca).
  - Variabel tabular untuk nominal angka.
- **Design Tokens (OKLCH Color System):**
  - Brand Primary: `oklch(0.735 0.105 247)` (Ceciz Blue pastel / #86B0E6).
  - Primary Soft: `oklch(0.94 0.035 245)`.
  - Primary Deep: `oklch(0.48 0.115 249)` (untuk teks di atas background soft).
  - Cream: `oklch(0.91 0.047 93)` / Foreground `oklch(0.43 0.055 82)` (Cheese Cream aksen).
  - Sky Soft: `oklch(0.955 0.025 235)`.
  - Mint: `oklch(0.93 0.047 159)` / Mint Foreground `oklch(0.4 0.075 158)` (status Success/Paid).
  - Peach: `oklch(0.94 0.047 56)` / Peach Foreground `oklch(0.49 0.095 45)` (status Unpaid).
  - Lilac: `oklch(0.94 0.035 300)` / Lilac Foreground `oklch(0.46 0.075 300)`.
  - Danger Soft: `oklch(0.95 0.035 22)` / Alert `oklch(0.68 0.19 30)` (Overdue / Penolakan).
  - Border & Input: `oklch(0.91 0.012 248)` & `oklch(0.89 0.018 248)`.
  - Radius: `0.75rem` (12px rounded).
  - Shadows:
    - Card: `0 1px 2px oklch(0.3 0.02 250 / 0.04), 0 6px 20px oklch(0.3 0.02 250 / 0.035)`
    - Soft: `0 10px 35px oklch(0.48 0.1 248 / 0.13)`
    - Nav: `0 -8px 25px oklch(0.3 0.02 250 / 0.06)`

### 2. Layout Structure & Shell
- **Desktop:**
  - Sidebar di sebelah kiri (`w-64 fixed inset-y-0`), menampilkan Brand logo CECIZ GO, 7 navigasi utama, dan info card bantuan CS berlatar Cream.
  - Header sticky di atas (`h-16`) dengan penanda "Buyer portal", ikon notifikasi dengan badge merah titik `bg-alert`, dan avatar lingkaran user berinisial "NA" dengan latar cream.
  - Kontainer utama: `max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8`.
- **Mobile (Mobile-first, 375px+):**
  - Header atas menampilkan Brand logo versi compact (`Brand compact`), notifikasi bell ber-badge, dan avatar bulat.
  - Bottom navigation bar 5 item: **Home**, **Orders**, **Tax**, **Tracking**, **Profile** (`fixed inset-x-0 bottom-0 z-40 bg-surface/95 shadow-nav backdrop-blur-xl`).
  - Active item ber-highlight pill `bg-primary-soft text-primary-deep`.
  - Padding bawah `pb-24 lg:pb-0` agar konten tidak tertutup bottom bar.

### 3. Komponen Inti Lovable
1. `Brand`: Logo CECIZ GO asli.
2. `StoryCarousel`: Carousel auto-scroll dengan pause/play, swipe support, indikator baris dot, dan animasi `story-enter`.
3. `PublicStats`: Counter interaktif (1+ Years, 600+ Batch, 1k+ Paket, 300+ Testimoni).
4. `Announcements`: Pengumuman periode checkout, form detail barang, dan Shopee checkout lock/unlock state.
5. `PayDialog`: Modal upload bukti transfer (rekening tujuan, nominal, upload foto dropzone, dan state pending verifikasi).
6. `OrderCard`: Card dengan bendera negara, nomor batch, nama item, tanggal order, total nominal, dan dua `StatusBadge`.
7. `StatusBadge`: Badge status pesanan dan pembayaran dengan warna pastel terkalibrasi.
8. `PageHeader`: Judul font display, deskripsi muted, dan action button/badge.

---

## B. Audit Halaman & Rute

| Rute Lovable | Rute PRD | Deskripsi & Komponen Lovable |
|---|---|---|
| `/login` | `/` (belum login) | Landing hero dengan StoryCarousel 3 slide, PublicStats, Marquee, Google Login CTA |
| `/register` | Onboarding | Form pengajuan akun buyer (DN LINE, ID LINE, Group GO 1/2), simulasi admin approve |
| `/` | `/` (sudah login) | Dashboard ringkasan: 4 KPI summary cards, CECIZ Updates, Current orders, Next payment card, Latest shipment card |
| `/orders` | `/batches` & `/orders` | Daftar order aktif dengan filter negara dan filter status, grid OrderCard |
| `/orders/:orderId` | Detail Order | Detail pesanan, stepper progress 7 tahap, ringkasan harga, PayDialog |
| `/invoices` | `/tagihan` (Tax) | List rilis tagihan tax + detail breakdown per batch & rate per pc, tombol upload bukti tax |
| `/payments` | `/tagihan` (Bills) | Tab Bills & Payment History, BillCard dengan breakdown accordion & PayDialog |
| `/tracking` | `/tracking` | Pelacakan paket (read-only), stepper perjalanan 6-7 tahap, nomor resi CECIZ-XXX-ID, status warehouse |
| `/history` | `/riwayat` | Riwayat pesanan selesai, filter periode bulan/tahun, total akhir |
| `/notifications` | `/notifikasi` | Daftar notifikasi unread & read dengan ikon per tipe (invoice, tracking, payment, tax, late) |
| `/profile` | `/profil` | Avatar dengan upload foto, edit nama & nomor HP, email Google read-only, FAQ accordion, link WhatsApp CS |

---

## C. Audit Repository `ceciz-fe-buyer`

1. **Stack Saat Ini:**
   - Framework: React 19 + Vite (`@vitejs/plugin-react`)
   - Styling: Tailwind CSS v4 (`@tailwindcss/vite`), `tw-animate-css`, `shadcn`
   - Language: TypeScript Strict Mode
   - Routing: React Router v8 (`react-router`)
   - State & Data: Zustand, TanStack React Query v5
   - Auth: Better Auth (`better-auth`)
   - Package Manager: `pnpm` (lockfile `pnpm-lock.yaml`)
2. **Kelemahan Implementasi Sebelumnya:**
   - Styling sebelumnya meng-override font menjadi default Inter/System Font, merusak estetika visual Lovable.
   - Variabel warna menggunakan hex generik dan tidak mengadopsi sistem OKLCH pastel milik Lovable (`--primary-soft`, `--cream`, `--mint`, `--peach`, dll.).
   - Halaman login dibuat split-screen gelap yang jauh berbeda dari hero pastel Lovable.
   - Halaman dashboard tidak memiliki cards KPI pastel, announcements carousel, dan micro-interactions asli Lovable.
3. **Rencana Integrasi:**
   - Mengadopsi konfigurasi CSS token OKLCH dari Lovable `styles.css` ke `src/index.css`.
   - Mengimpor font `Nunito` & `Nunito Sans` via Google Fonts / Fontsource.
   - Mengadopsi aset logo asli dari Lovable / `go-dashboard`.
   - Mengintegrasikan seluruh komponen visual Lovable (`AppShell`, `StoryCarousel`, `PublicStats`, `Announcements`, `PayDialog`, `OrderCard`, `StatusBadge`, dll.) ke `src/components/`.
   - Mengimplementasikan seluruh halaman buyer sesuai Lovable dan memperkaya fungsionalitasnya dengan aturan bisnis PRD v1.3.
