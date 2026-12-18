<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Konfigurasi Autentikasi LokaGIS (Magic Link Passwordless & Google OAuth)

Panduan deployment Vercel/Services, environment variables production, Supabase, Resend, dan migrasi Hybrid/VPS tersedia di [`../docs/vercel-deployment.md`](../docs/vercel-deployment.md).

Salin variabel berikut ke file `.env` backend. Jangan pernah commit nilai secret ke repository.

### Email Delivery — Resend (utama)

```env
EMAIL_PROVIDER=resend
RESEND_API_KEY=<resend-api-key>
MAIL_FROM="LokaGIS <no-reply@lokagis.com>"
FRONTEND_URL=http://localhost:3000
```

- Registrasi dan login email memakai tautan Magic Link passwordless yang dikirim melalui Resend Email API. Token disimpan sebagai hash di PostgreSQL, berlaku 15 menit, dan hanya dapat digunakan sekali. Endpoint reset password lama sudah dinonaktifkan (`410 Gone`) dan tabel/data lama tidak dihapus.
- `RESEND_API_KEY` hanya berada di backend; jangan pernah diletakkan di frontend atau env `NEXT_PUBLIC_*`.
- `MAIL_FROM` menggunakan domain `lokagis.com` yang sudah terverifikasi di Resend.
- Konfigurasi SMTP lama (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`) tetap dipertahankan sementara sebagai fallback jika `EMAIL_PROVIDER=smtp`, tetapi bukan jalur utama untuk pengiriman email baru.
- `RESEND_API_BASE_URL` opsional hanya untuk pengujian lokal dengan mock server; default `https://api.resend.com`.

### Google OAuth 2.0 / OpenID Connect

```env
GOOGLE_CLIENT_ID=<client-id>.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=<client-secret>
GOOGLE_CALLBACK_URL=http://localhost:3000/api/auth/google/callback
FRONTEND_URL=http://localhost:3000
```

Langkah konfigurasi Google Cloud Console:

1. Buat project atau pilih project di Google Cloud Console.
2. Buka **APIs & Services → OAuth consent screen**, pilih External/Internal sesuai kebutuhan, lalu tambahkan scope `openid`, `email`, dan `profile`.
3. Buka **APIs & Services → Credentials → Create Credentials → OAuth client ID**, pilih tipe **Web application**.
4. Tambahkan **Authorized JavaScript origins**: `http://localhost:3000` (development) dan domain production.
5. Tambahkan **Authorized redirect URIs**: `http://localhost:3000/api/auth/google/callback` (development) dan `https://<domain-production>/api/auth/google/callback` (production).
6. Isi `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, dan `FRONTEND_URL` di `.env` backend. Client secret tidak boleh diletakkan di frontend.
7. Jalankan migration database: `pnpm exec prisma migrate deploy`.

Callback OAuth melewati origin frontend (`/api/auth/google/callback`) yang di-rewrite Next.js ke backend, sehingga cookie `httpOnly` sesi tetap tersimpan pada origin aplikasi.

## Project setup

```bash
$ pnpm install
```

## Compile and run the project

```bash
# development
$ pnpm run start

# watch mode
$ pnpm run start:dev

# production mode
$ pnpm run start:prod
```

## Run tests

```bash
# unit tests
$ pnpm run test

# e2e tests
$ pnpm run test:e2e

# test coverage
$ pnpm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ pnpm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
