import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

const RESEND_COOLDOWN_MS = 60 * 1000;
const RESEND_EMAIL_LIMIT = 5;
const RESEND_EMAIL_WINDOW_MS = 60 * 60 * 1000;
const RESEND_IP_LIMIT = 10;
const RESEND_IP_WINDOW_MS = 10 * 60 * 1000;
const VERIFY_EMAIL_LIMIT = 10;
const VERIFY_EMAIL_WINDOW_MS = 10 * 60 * 1000;
const VERIFY_IP_LIMIT = 30;
const VERIFY_IP_WINDOW_MS = 10 * 60 * 1000;
const REGISTER_IP_LIMIT = 10;
const REGISTER_IP_WINDOW_MS = 10 * 60 * 1000;

@Injectable()
export class AuthRateLimitService {
  private readonly buckets = new Map<string, number[]>();
  private readonly resendLastAttempt = new Map<string, number>();

  assertResendAllowed(email: string, ip: string): void {
    const now = Date.now();
    const lastAttempt = this.resendLastAttempt.get(email);

    if (lastAttempt !== undefined && now - lastAttempt < RESEND_COOLDOWN_MS) {
      throw new HttpException(
        'Tunggu 60 detik sebelum meminta kode verifikasi baru.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    this.assertSlidingWindow(
      `resend:email:${email}`,
      RESEND_EMAIL_LIMIT,
      RESEND_EMAIL_WINDOW_MS,
      now,
    );
    this.assertSlidingWindow(
      `resend:ip:${ip}`,
      RESEND_IP_LIMIT,
      RESEND_IP_WINDOW_MS,
      now,
    );
  }

  recordResendCooldown(email: string): void {
    this.resendLastAttempt.set(email, Date.now());
  }

  assertRegisterAllowed(ip: string): void {
    this.assertSlidingWindow(
      `register:ip:${ip}`,
      REGISTER_IP_LIMIT,
      REGISTER_IP_WINDOW_MS,
      Date.now(),
    );
  }

  assertVerifyAllowed(email: string, ip: string): void {
    const now = Date.now();

    this.assertSlidingWindow(
      `verify:email:${email}`,
      VERIFY_EMAIL_LIMIT,
      VERIFY_EMAIL_WINDOW_MS,
      now,
    );
    this.assertSlidingWindow(
      `verify:ip:${ip}`,
      VERIFY_IP_LIMIT,
      VERIFY_IP_WINDOW_MS,
      now,
    );
  }

  private assertSlidingWindow(
    key: string,
    limit: number,
    windowMs: number,
    now: number,
  ): void {
    const recent = (this.buckets.get(key) ?? []).filter(
      (timestamp) => now - timestamp < windowMs,
    );

    if (recent.length >= limit) {
      this.buckets.set(key, recent);
      throw new HttpException(
        'Terlalu banyak permintaan. Silakan coba lagi nanti.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    recent.push(now);
    this.buckets.set(key, recent);
  }
}
