# AdsCenter

SaaS **AI Advertising Intelligence** — semua akun iklan, semua performa, semua insight dalam satu tempat.

## Stack

- Frontend: Next.js 15, Tailwind, TanStack Query
- API + worker: NestJS, BullMQ, Prisma
- PostgreSQL, Redis

## Menjalankan lokal

```bash
# PostgreSQL & Redis harus berjalan (lihat docker-compose.yml)
cp .env.example .env
pnpm install
pnpm db:generate
pnpm db:push
pnpm db:seed
pnpm dev
```

- Web: http://localhost:3000
- API: http://localhost:4000/v1/health

Akun demo:

- `demo@adscenter.local` / `Demo1234!`
- `admin@adscenter.local` / `Admin1234!`

Tanpa credential Meta/Google/TikTok, daftar dengan **data demo** atau tombol **Connect Demo**. Token OAuth disimpan terenkripsi AES-256-GCM dan tidak dikirim ke browser.

## Integrasi nyata

Isi credential di `.env` (lihat `.env.example`). Versi API tidak di-hardcode — gunakan `META_GRAPH_API_VERSION`, `GOOGLE_ADS_API_VERSION`, dll. Tokopedia memakai TikTok Shop Partner Center, bukan legacy Open API.
