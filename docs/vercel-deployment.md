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
| `JWT_SECRET` | Ya | Ya | Secret penandatanganan JWT production (acak kuat). |
| `JWT_EXPIRES_IN` | Tidak | Ya | Contoh `7d`. |
| `OTP_HMAC_SECRET` | Ya | Ya (production) | Secret HMAC OTP; fallback ke `JWT_SECRET` bila kosong, tetapi production disarankan punya secret khusus. |
| `COOKIE_SECURE` | Tidak | Ya (production) | Isi `true` untuk HTTPS Vercel. Backend juga otomatis `secure` di production kecuali diset `false`. |
| `CORS_ORIGIN` | Tidak | Disarankan | Isi origin publik, contoh `https://<domain>`. Bila kosong di production, CORS lintas-origin dinonaktifkan; same-origin Vercel Services tetap bekerja. |
| `FRONTEND_URL` | Tidak | Ya | URL publik frontend tanpa trailing slash, contoh `https://<domain>`. Dipakai untuk redirect OAuth dan verifikasi. |
| `GOOGLE_CLIENT_ID` | Tidak (tapi backend-only) | Ya untuk Google OAuth | Client ID OAuth Google. |
| `GOOGLE_CLIENT_SECRET` | Ya | Ya untuk Google OAuth | Client secret Google, hanya di backend. |
| `GOOGLE_CALLBACK_URL` | Tidak | Ya untuk Google OAuth | `https://<domain>/api/auth/google/callback`. |
| `SMTP_HOST` | Tidak | Ya untuk OTP | Contoh Gmail: `smtp.gmail.com`. |
| `SMTP_PORT` | Tidak | Ya untuk OTP | Gmail: `465` (TLS langsung) atau `587` (STARTTLS). |
| `SMTP_SECURE` | Tidak | Ya untuk OTP | `true` untuk port `465`; `false` untuk `587`. |
| `SMTP_USER` | Ya (username) | Ya untuk OTP | Alamat Gmail atau username SMTP provider. |
| `SMTP_PASSWORD` | Ya | Ya untuk OTP | Google App Password (bukan password akun utama) atau password SMTP provider. |
| `MAIL_FROM` | Tidak | Ya untuk OTP | Alamat pengirim. Untuk Gmail gunakan alamat Gmail yang sama atau alias terverifikasi. |
| `ANTHROPIC_API_KEY` | Ya | Opsional | Bila kosong, endpoint AI memakai fallback response. |
| `NODE_ENV` | Tidak | Otomatis | Vercel mengisi `production`. |
| `PORT` | Tidak | Otomatis | Disediakan runtime Vercel; jangan diisi manual. |
| `AUTH_LOCAL_FALLBACK` | Tidak | Jangan diisi | Harus nonaktif di production. Backend tidak boleh memakai `.data/local-users.json` di serverless. |
| `RESET_PASSWORD_DELIVERY` | Tidak | Jangan `development` di production | Mode development membocorkan reset token di response. |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Ya untuk key | Opsional | Belum dipakai runtime auth/analisis saat ini; hanya isi bila fitur Supabase SDK akan dipakai. |

Catatan: `THROTTLE_TTL` dan `THROTTLE_LIMIT` ada di `.env.example` lama, tetapi rate limit aplikasi saat ini memakai `AuthRateLimitService` dan tabel OTP di database.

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

## 7. SMTP Gmail di Vercel

Contoh konfigurasi Gmail:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=<alamat-gmail>
SMTP_PASSWORD=<google-app-password>
MAIL_FROM=<alamat-gmail>
```

- Aktifkan 2-Step Verification di akun Google lalu buat **App Password**; gunakan App Password sebagai `SMTP_PASSWORD`.
- Port `465` dengan `SMTP_SECURE=true` atau port `587` dengan `SMTP_SECURE=false` (STARTTLS). Hindari port 25.
- Vercel Functions dapat melakukan koneksi outbound ke SMTP Gmail, tetapi pengiriman email berjalan sinkron di request registrasi/resend. Timeout koneksi di `MailService` adalah 10–15 detik.
- Untuk traffic production, provider email transaksional (SendGrid/Mailgun/SES/Postmark) lebih direkomendasikan untuk deliverability dan pengiriman asinkron. Kontrak SMTP di `MailService` sama.
- Uji pengiriman OTP melalui preview deployment sebelum production.

## 8. HTTPS, cookie, dan sesi

- Cookie `access_token` dan `oauth_state` bersifat `httpOnly`, `sameSite=lax`, dan `secure` pada production/HTTPS.
- Set `COOKIE_SECURE=true` di environment production.
- Frontend memanggil `NEXT_PUBLIC_API_URL=/api` sehingga semua request API dan redirect OAuth melewati domain HTTPS yang sama.

## 9. Checklist verifikasi setelah deploy preview

1. `GET https://<domain>/api/auth/me` tanpa cookie mengembalikan `401` (bukan 404/502).
2. Halaman utama, `/auth`, `/dashboard`, `/potensi-pasar` dapat dibuka.
3. Registrasi email mengirim OTP via SMTP dan redirect ke halaman verifikasi.
4. Verifikasi OTP membuat session, mengarahkan ke onboarding Profil Usaha, lalu Dashboard.
5. Login email setelah verifikasi tidak meminta OTP.
6. Tombol Google OAuth mengarah ke Google dan callback kembali ke domain deployment.
7. Logout menghapus cookie (`Set-Cookie` dengan Max-Age=0).
8. Database menulis user/OTP/OAuth state ke Supabase (tidak ada file `.data`).
9. Tidak ada error batas ukuran function 250 MB di build log.
10. Cek Vercel Runtime Logs untuk error koneksi database/Prisma/SMTP.

## 10. Risiko dan batasan

- **Vercel Services masih Beta** (semua plan). Untuk produksi penuh, pertimbangkan deployment frontend dan backend sebagai dua project Vercel terpisah atau Hybrid/VPS.
- **Isu Vercel Services + NestJS ESM** ([vercel/vercel#17651](https://github.com/vercel/vercel/issues/17651)): layanan backend dengan `"type": "module"` dan output `dist` dapat mengalami error pemuatan ESM pada function root. Bila terjadi saat trial deploy:
  - Workaround sementara: tambahkan `"entrypoint": "src/main.ts"` dan `"outputDirectory": "."` pada service `backend` sehingga builder mengompilasi dari source (pastikan `buildCommand` tetap menjalankan `prisma generate`), atau
  - Gunakan backend sebagai project Vercel terpisah / VPS dengan frontend tetap di Vercel dan `API_INTERNAL_URL` diarahkan ke URL HTTPS backend.
- **Batas ukuran function 250 MB**: dependency backend mencakup `argon2` (native), `nodemailer`, `google-auth-library`, `@prisma/adapter-pg`, `pg`, dan `@anthropic-ai/sdk`. Pantau ukuran bundle di build log; bila mendekati batas, aktifkan Large Functions (beta) atau pindahkan backend ke container/VPS.
- **Native dependency `argon2`**: Vercel menginstal dependency di Linux saat build; pastikan Node.js version konsisten (22.x) antara local dan Vercel.
- **Connection pool database**: setiap instance function memiliki pool sendiri (default maksimal 3). Gunakan Supabase transaction pooler dan pantau koneksi saat traffic naik.
- **Rate limit in-memory**: bucket per-IP di `AuthRateLimitService` hanya berlaku per instance function. Untuk skala horizontal, pindahkan ke Redis/Upstash atau store bersama.
- **Email OTP sinkron**: kegagalan/timeout SMTP akan mengembalikan 503 dan rollback pendaftaran. Pertimbangkan antrean email asinkron bila volume tinggi.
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
