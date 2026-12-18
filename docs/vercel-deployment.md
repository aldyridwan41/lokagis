# Deployment LokaGIS ke Vercel

Dokumen ini menyiapkan deployment percobaan frontend Next.js dan backend NestJS dalam satu project Vercel menggunakan **Vercel Services** (Beta). Struktur `frontend/` dan `backend/` tetap dipisahkan agar project dapat dipindahkan ke deployment Hybrid atau VPS di kemudian hari.

## 1. Arsitektur deployment

```text
https://<domain>/
├─ /api/*  -> Vercel Services: service "backend" (NestJS / Vercel Function)
│             route transform: /api/foo -> /foo
└─ /*      -> Vercel Services: service "frontend" (Next.js)
```

- `vercel.json` di root mendefinisikan dua service:
  - `frontend` dengan root `frontend/`, framework `nextjs`.
  - `backend` dengan root `backend/`, framework `nestjs`.
- Top-level rewrite mengarahkan `/api/(.*)` ke service `backend`. Karena service menerima path asli `/api/...`, service `backend` memiliki `routes` transform `request.path` yang menghapus prefix `/api` sehingga NestJS tetap menerima `/auth/...` dan `/market-potential/...`.
- Semua request lain diarahkan ke service `frontend`.
- Frontend dan backend berbagi satu domain, sehingga cookie sesi `httpOnly` bekerja same-origin tanpa konfigurasi CORS khusus.
- Pada development lokal (`pnpm dev`), `frontend/next.config.ts` tetap memakai rewrite `/api/:path*` ke `http://localhost:4000` bila `API_INTERNAL_URL` tidak diisi. Pada production, fallback localhost tidak dipakai.
- Backend menggunakan entrypoint standar NestJS `backend/src/main.ts` dan build output standar `backend/dist/main.js` agar kompatibel dengan deteksi otomatis Vercel.

## 2. Langkah manual di Vercel

1. Import repository `aldyridwan41/lokagis` ke Vercel.
2. Pilih **Framework Preset: Services** jika diminta. Root Directory dibiarkan di root repository (jangan diarahkan ke `frontend/` atau `backend/`).
3. Pastikan **Node.js Version** project menggunakan **22.x** (selaras dengan `engines.node` di `frontend/package.json` dan `backend/package.json`).
4. Isi environment variables pada **Project Settings → Environment Variables** untuk environment yang diinginkan (Production/Preview/Development). Gunakan daftar pada bagian 4; jangan menyalin secret ke repository.
5. Biarkan **Install Command**, **Build Command**, dan **Output Directory** mengikuti `vercel.json` (Services mengatur build per service).
6. Deploy ke **Preview** terlebih dahulu. Jangan langsung ke production sebelum checklist pengujian lolos.
7. Setelah database siap, jalankan migration secara manual dari mesin/CI yang memiliki `DIRECT_URL` (migration tidak dijalankan otomatis oleh build Vercel).

## 3. Konfigurasi Vercel Services

File `vercel.json` di root:

- `services.frontend`: `root: "frontend/"`, `framework: "nextjs"`, `installCommand`, `buildCommand`.
- `services.backend`: `root: "backend/"`, `framework: "nestjs"`, `installCommand`, `buildCommand: "pnpm run build"`.
  - Script `backend/package.json` `build` menjalankan `prisma generate && nest build`.
  - Prisma Client di-generate ke `backend/src/generated/prisma` (tidak di-commit) sehingga output build tetap standar `dist/main.js`.
- `rewrites` top-level:

```json
[
  { "source": "/api/(.*)", "destination": { "service": "backend" } },
  { "source": "/(.*)", "destination": { "service": "frontend" } }
]
```

- Transform path pada service `backend`:

```json
{
  "src": "/api/(.*)",
  "transforms": [{ "type": "request.path", "op": "set", "args": "/$1" }]
}
```

## 4. Environment variables

### Frontend (service `frontend`)

| Variabel | Publik? | Wajib | Keterangan |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | Ya (inline ke browser) | Ya | Isi `/api` agar browser memanggil backend melalui domain yang sama. |
| `API_INTERNAL_URL` | Tidak (server-only) | Tidak untuk Vercel Services | Hanya diperlukan bila frontend dan backend dideploy sebagai project Vercel terpisah. Jangan pernah isi `http://localhost:4000` di production. |
| `NEXT_PUBLIC_APP_NAME` | Ya | Opsional | Nama aplikasi. |
| `NEXT_PUBLIC_APP_ENV` | Ya | Opsional | Gunakan `production` pada production. |
| `NEXT_PUBLIC_SENTRY_DSN` | Ya | Opsional | DSN monitoring bila dipakai. |

### Backend (service `backend`)

| Variabel | Rahasia? | Wajib | Keterangan |
|---|---|---|---|
| `DATABASE_URL` | Ya | Ya | URL Supabase transaction pooler (port `6543`, `pgbouncer=true&sslmode=require`) untuk runtime Prisma. |
| `DIRECT_URL` | Ya | Ya untuk migration / disarankan | URL langsung Supabase (port `5432`) untuk `prisma migrate deploy`. Build `prisma generate` dapat fallback ke `DATABASE_URL`. |
| `DATABASE_POOL_MAX` | Tidak | Opsional | Maksimum koneksi pool `pg` per instance function; default `3`. |
| `DATABASE_SCHEMA` | Tidak | Opsional | Nama schema PostgreSQL non-default untuk isolasi pengujian/multi-schema; default `public`. |
| `JWT_SECRET` | Ya | Ya | Secret penandatanganan JWT production (acak kuat). |
| `JWT_EXPIRES_IN` | Tidak | Ya | Contoh `7d`. |
| `EMAIL_PROVIDER` | Tidak | Ya | Isi `resend` untuk provider utama. Nilai `smtp` hanya untuk fallback legacy sementara. |
| `RESEND_API_KEY` | Ya | Ya untuk Resend | API Key Resend, hanya di backend; jangan pernah diletakkan di frontend atau `NEXT_PUBLIC_*`. |
| `RESEND_API_BASE_URL` | Tidak | Opsional | Hanya untuk pengujian lokal dengan mock Resend API; default `https://api.resend.com`. |
| `MAIL_FROM` | Tidak | Ya | Alamat pengirim, gunakan domain `lokagis.com` yang terverifikasi di Resend: `LokaGIS <no-reply@lokagis.com>`. |
| `COOKIE_SECURE` | Tidak | Ya (production) | Isi `true` untuk HTTPS Vercel. Backend juga otomatis `secure` di production kecuali diset `false`. |
| `CORS_ORIGIN` | Tidak | Disarankan | Isi origin publik, contoh `https://<domain>`. Bila kosong di production, CORS lintas-origin dinonaktifkan; same-origin Vercel Services tetap bekerja. |
| `FRONTEND_URL` | Tidak | Ya | URL publik frontend tanpa trailing slash, contoh `https://<domain>`. Dipakai untuk redirect OAuth dan tautan Magic Link. |
| `GOOGLE_CLIENT_ID` | Tidak (tapi backend-only) | Ya untuk Google OAuth | Client ID OAuth Google. |
| `GOOGLE_CLIENT_SECRET` | Ya | Ya untuk Google OAuth | Client secret Google, hanya di backend. |
| `GOOGLE_CALLBACK_URL` | Tidak | Ya untuk Google OAuth | `https://<domain>/api/auth/google/callback`. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` | Sebagian ya | Tidak (legacy) | Dipertahankan sementara hanya untuk fallback `EMAIL_PROVIDER=smtp`; bukan jalur utama pengiriman email baru. |
| `ANTHROPIC_API_KEY` | Ya | Opsional | Bila kosong, endpoint AI memakai fallback response. |
| `NODE_ENV` | Tidak | Otomatis | Vercel mengisi `production`. |
| `PORT` | Tidak | Otomatis | Disediakan runtime Vercel; jangan diisi manual. |
| `AUTH_LOCAL_FALLBACK` | Tidak | Jangan diisi | Harus nonaktif di production. Backend tidak boleh memakai `.data/local-users.json` di serverless. |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Ya untuk key | Opsional | Belum dipakai runtime auth/analisis saat ini; hanya isi bila fitur Supabase SDK akan dipakai. |

Catatan: `THROTTLE_TTL` dan `THROTTLE_LIMIT` ada di `.env.example` lama, tetapi rate limit aplikasi saat ini memakai `AuthRateLimitService` dan data token di database.

## 5. Database Supabase PostgreSQL

- Tetap gunakan database Supabase yang sudah ada. **Jangan** membuat database baru, menghapus data, atau menjalankan reset.
- Runtime memakai `DATABASE_URL` (transaction pooler port `6543`) dengan adapter `@prisma/adapter-pg`.
- `DIRECT_URL` dipakai untuk migration (`prisma migrate deploy`) melalui `backend/prisma.config.ts`.
- Build backend menjalankan `prisma generate`; folder generated berada di `backend/src/generated/prisma` dan tidak di-commit.
- Jalankan migration secara manual dari mesin yang memiliki akses database:

```bash
pnpm -C backend exec prisma migrate deploy
```

atau untuk membuat migration baru saat development:

```bash
pnpm -C backend exec prisma migrate dev
```

- Migration terbaru menambahkan tabel `email_verification_tokens`, `password_reset_tokens`, dan kolom `users.sessionVersion`; tabel `email_otps` lama beserta datanya tetap dipertahankan (tidak dihapus).
- Alur passwordless memakai kembali `email_verification_tokens` untuk tautan registrasi dan login, sehingga tidak memerlukan migration baru. Kolom `users.passwordHash` tetap nullable dan nilai hash pengguna lama tidak diubah.
- Tabel `password_reset_tokens` beserta datanya tetap dipertahankan meskipun endpoint reset password lama sudah dinonaktifkan.
- Dalam deployment Vercel, jangan menjalankan `prisma migrate deploy` otomatis di build function tanpa persetujuan; lakukan sebagai langkah rilis terpisah.
- Pool per instance dibatasi `DATABASE_POOL_MAX` (default 3) untuk menghindari kehabisan koneksi pada serverless.

## 6. Google OAuth di production

1. Buka **Google Cloud Console → APIs & Services → Credentials** untuk OAuth Client ID tipe **Web application**.
2. Tambahkan **Authorized JavaScript origins** production, contoh `https://<domain>`.
3. Tambahkan **Authorized redirect URIs**:
   - Production: `https://<domain>/api/auth/google/callback`
   - Preview (bila ingin menguji Google OAuth di preview): `https://<preview-domain>/api/auth/google/callback`
4. Set env backend:
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `GOOGLE_CALLBACK_URL=https://<domain>/api/auth/google/callback`
   - `FRONTEND_URL=https://<domain>`
5. Callback melewati domain publik `/api/...` sehingga cookie `oauth_state` dan `access_token` tersimpan same-origin pada domain Vercel.
6. `GOOGLE_CLIENT_SECRET` tidak boleh diletakkan di frontend atau env `NEXT_PUBLIC_*`.

Karena domain preview Vercel berubah per deployment, Google OAuth penuh paling aman diuji pada domain production/staging yang redirect URI-nya tetap terdaftar, atau gunakan Vercel Deployment Protection/alias yang stabil.

## 7. Email Delivery: Resend (utama) dan SMTP legacy

Konfigurasi Resend sebagai provider utama:

```env
EMAIL_PROVIDER=resend
RESEND_API_KEY=<resend-api-key>
MAIL_FROM="LokaGIS <no-reply@lokagis.com>"
FRONTEND_URL=https://<domain>
```

- Domain `lokagis.com` harus sudah terverifikasi di Resend sehingga pengirim `no-reply@lokagis.com` valid.
- `RESEND_API_KEY` hanya berada di environment backend dan tidak boleh muncul di log, frontend, atau repository.
- Registrasi dan login email mengirim tautan Magic Link melalui Resend Email API. Tautan mengarah ke `${FRONTEND_URL}/auth/verify-email#token=...`. Token berada di URL fragment sehingga tidak dikirim ke server/referer.
- Token disimpan sebagai hash SHA-256 di PostgreSQL, berlaku 15 menit, dan dikonsumsi secara atomik sekali pakai. Token lama diinvalidasi saat tautan baru diterbitkan.
- Jika pengiriman Resend gagal, backend mengembalikan error aman (503 untuk registrasi/resend verifikasi) atau respons generik untuk login dan tidak meninggalkan token aktif. Endpoint reset password lama mengembalikan `410 Gone`.
- Konfigurasi SMTP lama (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`) dipertahankan sementara sebagai fallback dengan `EMAIL_PROVIDER=smtp` sampai Resend teruji penuh. Jangan menggunakan Gmail SMTP untuk pengiriman email baru di production.
- Untuk pengujian lokal tanpa mengirim email nyata, `RESEND_API_BASE_URL` dapat diarahkan ke mock server Resend; default-nya `https://api.resend.com`.

## 8. HTTPS, cookie, dan sesi

- Cookie `access_token` dan `oauth_state` bersifat `httpOnly`, `sameSite=lax`, dan `secure` pada production/HTTPS.
- Set `COOKIE_SECURE=true` di environment production.
- Frontend memanggil `NEXT_PUBLIC_API_URL=/api` sehingga semua request API dan redirect OAuth melewati domain HTTPS yang sama.

## 9. Checklist verifikasi setelah deploy preview

1. `GET https://<domain>/api/auth/me` tanpa cookie mengembalikan `401` (bukan 404/502).
2. Halaman utama, `/auth`, `/dashboard`, `/potensi-pasar` dapat dibuka.
3. Registrasi dengan nama lengkap dan email (tanpa password) mengirim tautan verifikasi via Resend dan redirect ke halaman "Cek Email Anda".
4. Membuka tautan email menampilkan halaman konfirmasi; menekan tombol verifikasi mengonsumsi token sekali pakai, membuat session, lalu mengarahkan pengguna baru ke onboarding Profil Usaha dan pengguna dengan profil lengkap ke Dashboard.
5. Login email mengirim Magic Link via Resend dengan respons generik. Setelah konfirmasi, pengguna dengan Profil Usaha lengkap diarahkan ke Dashboard dan yang belum lengkap ke onboarding.
6. Tombol Google OAuth mengarah ke Google dan callback kembali ke domain deployment.
7. Tidak ada input atau tautan lupa password di UI; endpoint reset password lama mengembalikan `410 Gone`.
8. `sessionVersion` tetap divalidasi dan logout menghapus cookie (`Set-Cookie` dengan Max-Age=0).
9. Database menulis user/token/OAuth state ke Supabase (tidak ada file `.data`).
10. Tidak ada error batas ukuran function 250 MB di build log.
11. Cek Vercel Runtime Logs untuk error koneksi database/Prisma/Resend; pastikan tidak ada token atau API key tercatat.

## 10. Risiko dan batasan

- **Vercel Services masih Beta** (semua plan). Untuk produksi penuh, pertimbangkan deployment frontend dan backend sebagai dua project Vercel terpisah atau Hybrid/VPS.
- **Isu Vercel Services + NestJS ESM** ([vercel/vercel#17651](https://github.com/vercel/vercel/issues/17651)): layanan backend dengan `"type": "module"` dan output `dist` dapat mengalami error pemuatan ESM pada function root. Bila terjadi saat trial deploy:
  - Workaround sementara: tambahkan `"entrypoint": "src/main.ts"` dan `"outputDirectory": "."` pada service `backend` sehingga builder mengompilasi dari source (pastikan `buildCommand` tetap menjalankan `prisma generate`), atau
  - Gunakan backend sebagai project Vercel terpisah / VPS dengan frontend tetap di Vercel dan `API_INTERNAL_URL` diarahkan ke URL HTTPS backend.
- **Batas ukuran function 250 MB**: dependency backend mencakup `argon2` (native), `nodemailer`, `google-auth-library`, `@prisma/adapter-pg`, `pg`, dan `@anthropic-ai/sdk`. Pantau ukuran bundle di build log; bila mendekati batas, aktifkan Large Functions (beta) atau pindahkan backend ke container/VPS.
- **Native dependency `argon2`**: Vercel menginstal dependency di Linux saat build; pastikan Node.js version konsisten (22.x) antara local dan Vercel.
- **Connection pool database**: setiap instance function memiliki pool sendiri (default maksimal 3). Gunakan Supabase transaction pooler dan pantau koneksi saat traffic naik.
- **Rate limit in-memory**: bucket per-IP di `AuthRateLimitService` hanya berlaku per instance function. Untuk skala horizontal, pindahkan ke Redis/Upstash atau store bersama.
- **Pengiriman email sinkron (Resend/SMTP legacy)**: kegagalan/timeout pengiriman mengembalikan error aman (503 untuk registrasi/resend verifikasi, respons generik untuk login) dan tidak menyisakan token aktif. Timeout request dibatasi 10–15 detik; pertimbangkan antrean email asinkron bila volume tinggi.
- **Filesystem**: production tidak boleh memakai `backend/.data` atau data lokal; pastikan `AUTH_LOCAL_FALLBACK` tidak diisi `true`. Fallback data wilayah lokal juga dinonaktifkan saat `NODE_ENV=production`.
- **Preview OAuth**: domain preview berubah-ubah; Google callback harus didaftarkan atau pengujian OAuth dilakukan di domain staging tetap.

## 11. Migrasi ke Hybrid atau VPS

Struktur `frontend/` dan `backend/` dipertahankan agar mudah dipindah:

- Backend VPS:
  - `pnpm -C backend install --frozen-lockfile`
  - `pnpm -C backend build`
  - `pnpm -C backend start:prod` (menjalankan `node dist/main.js`)
  - Set environment variables yang sama, dengan `COOKIE_SECURE=true` di belakang HTTPS reverse proxy, `FRONTEND_URL`, `GOOGLE_CALLBACK_URL`, kecuali `API_INTERNAL_URL` frontend diisi URL backend.
  - Reverse proxy (Nginx/Caddy) dapat meneruskan `/api/*` ke backend sambil menghapus prefix `/api` agar perilaku sama dengan Vercel Services.
- Frontend tetap di Vercel (Hybrid):
  - Deploy `frontend/` sebagai project Next.js biasa (Root Directory `frontend`).
  - Set `NEXT_PUBLIC_API_URL=/api` dan `API_INTERNAL_URL=https://<backend-domain>` **tanpa** trailing slash; rewrite Next.js meneruskan `/api/:path*` ke backend HTTPS.
  - Pastikan `GOOGLE_CALLBACK_URL=https://<frontend-domain>/api/auth/google/callback` dan origin tersebut terdaftar di Google Cloud Console.
- Database tetap Supabase; migration tetap dijalankan manual dengan `DIRECT_URL`.
