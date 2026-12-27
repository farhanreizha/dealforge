# Blueprint MVP & Implementation Plan: **DealForge**
> **Creator & Brand Sponsorship Deal Room** — Satu ruang kerja terpadu untuk mengelola sponsorship dari *Pitching → Deal & Auto-MoU → Deliverable Revision Loop → Live Proof & Verifiable Payout*.

---

## 1. Tujuan & Nilai Produk (Goal Description)

### Masalah yang Diselesaikan
Kolaborasi sponsorship antara *Content Creator* dan *Brand/Agency* umumnya tercecer di banyak kanal (DM/WhatsApp untuk negosiasi, Google Docs untuk brief & kontrak, Google Drive untuk draft video, dan spreadsheet untuk invoice). Akibatnya:
- Revisi konten sulit dilacak (*"revisi keberapa dan bagian mana yang diubah?"*).
- Kontrak MoU dan nominal invoice sering dibuat manual dan rawan salah.
- Pencairan dana (*payout*) terhambat karena tim *Finance* tidak punya visibilitas apakah konten benar-benar sudah tayang sesuai brief.

### Solusi **DealForge**
Mengadaptasi pola arsitektur terbaik dari PINDAI (**RBAC 4-peran, workflow state machine, auto-document + QR verifikasi, external reputation enrichment, dan audit trail**) ke dalam niche **Creator Economy** yang modern dan visual:
1. **Media Kit & Auto-Enrichment**: Creator menyinkronkan statistik publik (YouTube Data API v3 + fallback manual) sebagai bukti kredibilitas saat *pitching*.
2. **Structured Deal Room**: Negosiasi, kontrak, deliverable, revisi ber-timestamp, dan histori aktivitas dalam 1 halaman terpusat.
3. **Verifiable MoU & Invoice Engine**: Otomatis membuat PDF **Kontrak MoU** dan **Invoice** (lengkap dengan nomor dokumen otomatis, *Terbilang*, perhitungan pajak opsional, dan **QR Code verifikasi publik**).
4. **Milestone-Gated Payout**: Tim *Finance* hanya memproses pembayaran setelah seluruh deliverable berstatus `Live Verified`.

---

## 2. Rekomendasi Tech Stack (Optimal untuk Portofolio & Kecepatan MVP)

Untuk proyek **portofolio / MVP eksplorasi**, menggunakan **Fullstack TypeScript Monolith/Modular** agar *end-to-end type safety* terjaga, iterasi UI cepat, dan mudah di-deploy untuk demo publik:

| Layer | Rekomendasi Teknologi | Alasan Pemilihan (Nilai Portofolio) |
| :--- | :--- | :--- |
| **Framework** | **Next.js 15** (App Router) + **React 19** + **TypeScript** | Standar industri modern, mendukung SSR/RSC + API Route Handlers/Server Actions dalam satu repo. |
| **UI & Visualisasi** | **Tailwind CSS** + **shadcn/ui** + **Lucide** + **Recharts** | Desain bersih & modern; Recharts untuk grafik *Campaign Budget Burn-Rate* & *Deal Funnel*. |
| **Database & ORM** | **SQLite Lokal (`@libsql/client`) / PostgreSQL** + **Drizzle ORM** | Drizzle sangat ringan, *SQL-first*, *type-safe*, jalan instan lokal dengan SQLite dan siap pindah ke Postgres/Turso. |
| **Auth & RBAC** | **JWT Session (`jose`) + `bcryptjs`** + Middleware RBAC Guard | Mendukung session aman, role guard per route/action, dan Demo Role Switcher. |
| **State & Form** | **TanStack Query v5** + **TanStack Table v8** + **React Hook Form + Zod** | Pola *discriminated schema* (Draft vs Final Submit) dan tabel filter/pagination profesional. |
| **Document & Export** | **`@react-pdf/renderer`** + **`qrcode`** + **`exceljs`** | Generate MoU & Invoice PDF dengan QR verifikasi + *Terbilang* + Ekspor laporan keuangan Excel. |
| **External API** | **YouTube Data API v3** (dengan mode mock fallback) | Menarik subscriber, total views, & video terbaru creator secara otomatis untuk Media Kit. |
| **File Storage** | **UploadThing / Cloudflare R2 / S3 (MinIO lokal)** | Menyimpan lampiran brief, aset brand, dan bukti transfer pembayaran. |
| **Testing** | **Vitest** (Unit) + **Playwright** (E2E 4-Role Flow) | Menguji state machine workflow, kalkulator *Terbilang*/pajak, dan alur approval lintas role. |

---

## 3. Matriks Peran Pengguna (4-Role RBAC)

| Role | Tanggung Jawab Utama | Aksi Kunci di MVP |
| :--- | :--- | :--- |
| **Creator** | Pembuat konten & pengusul pitch | Lengkapi Media Kit (sync YouTube stats), ajukan Pitch (`Draft`/`Submit`), respon negosiasi, upload draft deliverable, tandai revisi selesai, kirim link *Live Proof*, unduh MoU & Invoice. |
| **Campaign Manager** *(Reviewer)* | Pengelola eksekusi & kualitas konten | Review pitch creator (`Approve` / `Return` / `Reject`), definisikan item deliverable, beri **Timestamped Revision Notes** pada draft konten, verifikasi *Live Proof*. |
| **Brand / Agency Admin** | Pemilik campaign & master data | Buat & publikasikan **Campaign** (budget, periode, syarat deliverable), setujui deal final (*Lock Deal* → terbitkan MoU), kelola master kategori konten & konfigurasi penomoran dokumen. |
| **Finance** | Verifikator pembayaran & pelaporan | Lihat daftar deal yang siap bayar (`Ready for Finance`), terbitkan **Invoice PDF ber-QR**, catat pembayaran (`Paid` + bukti transfer), ekspor laporan Excel. |

---

## 4. Arsitektur & Alur Kerja (Workflow State Machine)

### A. Siklus Hidup Deal & Deliverable
```mermaid
stateDiagram-v2
    [*] --> Draft: Creator buat Pitch
    Draft --> Submitted: Submit Pitch + Snapshot Media Kit
    Submitted --> Returned: Campaign Manager minta negosiasi/revisi rate
    Returned --> Submitted: Creator perbarui penawaran
    Submitted --> Rejected: Ditolak
    Submitted --> Active: Brand Admin Approve & Lock Deal (Auto-Generate MoU)

    state Active {
        [*] --> DeliverablePending
        DeliverablePending --> InReview: Creator submit draft (script/video link)
        InReview --> RevisionRequested: Reviewer tambah Timestamped Note
        RevisionRequested --> InReview: Creator resolve revisi & resubmit
        InReview --> Approved: Draft disetujui untuk tayang
        Approved --> LiveVerified: Creator kirim URL tayang & Reviewer verifikasi
    }

    Active --> ReadyForFinance: Semua deliverable LiveVerified
    ReadyForFinance --> Paid: Finance terbitkan Invoice & konfirmasi transfer
    Paid --> [*]
```

### B. Skema Database Inti (ERD)
```mermaid
erDiagram
    USERS ||--o| CREATOR_PROFILES : has
    USERS ||--o{ CAMPAIGNS : manages
    CAMPAIGNS ||--o{ DEALS : receives
    USERS ||--o{ DEALS : pitches
    DEALS ||--o{ DELIVERABLES : contains
    DELIVERABLES ||--o{ REVISION_NOTES : has
    DEALS ||--o{ DOCUMENTS : generates
    DEALS ||--o| PAYOUTS : settles
    DEALS ||--o{ ACTIVITY_LOGS : tracks
```

---

## 5. Fitur "Wow-Factor" untuk Showcase Portofolio

1. **Public QR Document Verification (`/verify/[hash]`)**:
   - Setiap MoU dan Invoice PDF memiliki QR Code unik. Saat di-scan atau dibuka, tampil halaman verifikasi publik (*tanpa perlu login*) yang menampilkan validitas dokumen, nomor surat, pihak terkait, nominal (+ *Terbilang*), tanggal terbit, dan status deal.
2. **Timestamped Deliverable Revision Thread**:
   - Reviewer bisa menambahkan catatan revisi dengan referensi waktu (misal `01:15 — Tambahkan call-to-action link di deskripsi`), lalu Creator mencentang *Resolve* satu per satu sebelum *resubmit*.
3. **One-Click Media Kit Sync + Immutable Snapshot**:
   - Saat Creator klik *Submit Pitch*, sistem menyimpan `media_kit_snapshot` (jumlah subscriber & views pada saat pitching) agar data evaluasi tetap akurat secara historis.
4. **Demo Mode Role Switcher (Khusus Portofolio)**:
   - Di halaman login/navbar (aktif hanya jika `NEXT_PUBLIC_DEMO_MODE=true`), pengunjung portofolio/recruiter bisa **berpindah antar 4 akun demo** (`Creator`, `Campaign Manager`, `Brand Admin`, `Finance`) dengan 1 klik untuk langsung mencoba seluruh siklus end-to-end tanpa registrasi manual.

---

## 6. Roadmap Implementasi MVP (4 Fase)

### Fase 1: Fondasi, Auth, RBAC & Seed Demo *(Selesai)*
- Inisialisasi Next.js 15 + TypeScript + Tailwind + Drizzle + SQLite lokal.
- Implementasi skema database 9 tabel dan **Seeder realistis** (4 role demo, 2 campaign aktif, 3 deal di berbagai status).
- Implementasi Auth + RBAC Guard + **Demo Role Switcher** + 4 Dashboard + Unified Deal Room + Public QR Verify.

### Fase 2: Campaign, Media Kit Sync & Pitching Flow
- CRUD Campaign (Brand Admin) & halaman Explore Campaign (Creator).
- Media Kit Builder + integrasi **YouTube Data API v3** (dengan *mock fallback* jika API key tidak diset).
- Form Pitching (Draft vs Final Zod schema) + Review & Negosiasi (`Submit` → `Return` → `Approve/Lock Deal`).

### Fase 3: Unified Deal Room & Deliverable Revision Loop
- Halaman `/deals/[id]` sebagai pusat kolaborasi interaktif dengan **Activity Timeline**.
- Manajemen Deliverable (`Pending` → `In Review` → `Revision Requested` → `Approved` → `Live Verified`).
- Komponen **Timestamped Revision Notes** dengan checklist *resolve*.

### Fase 4: Document Engine (MoU/Invoice PDF + QR), Finance & Polish
- Generator PDF **MoU** & **Invoice** (`@react-pdf/renderer`, nomor dokumen otomatis, *Terbilang*, perhitungan pajak PPh opsional, embed QR Code).
- Dashboard Finance (konfirmasi payout + ekspor Excel via `exceljs`) + grafik analytics (Recharts).
- Unit test (Vitest) & E2E test 4-role (Playwright).
