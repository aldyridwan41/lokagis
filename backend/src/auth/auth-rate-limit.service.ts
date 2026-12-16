import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

const VERIFICATION_COOLDOWN_MS = 60 * 1000;
const VERIFICATION_EMAIL_LIMIT = 5;
const VERIFICATION_EMAIL_WINDOW_MS = 60 * 60 * 1000;
const VERIFICATION_IP_LIMIT = 10;
const VERIFICATION_IP_WINDOW_MS = 10 * 60 * 1000;
const MAGIC_VERIFY_IP_LIMIT = 30;
const MAGIC_VERIFY_IP_WINDOW_MS = 10 * 60 * 1000;
const REGISTER_IP_LIMIT = 10;
const REGISTER_IP_WINDOW_MS = 10 * 60 * 1000;
const PASSWORD_RESET_COOLDOWN_MS = 60 * 1000;
const PASSWORD_RESET_EMAIL_LIMIT = 5;
const PASSWORD_RESET_EMAIL_WINDOW_MS = 60 * 60 * 1000;
const PASSWORD_RESET_IP_LIMIT = 10;
const PASSWORD_RESET_IP_WINDOW_MS = 10 * 60 * 1000;
const PASSWORD_RESET_CONFIRM_IP_LIMIT = 20;
const PASSWORD_RESET_CONFIRM_IP_WINDOW_MS = 10 * 60 * 1000;

@Injectable()
export class AuthRateLimitService {
  private readonly buckets = new Map<string, number[]>();
  private readonly resendLastAttempt = new Map<string, number>();
  private readonly passwordResetLastAttempt = new Map<string, number>();

  assertResendAllowed(email: string, ip: string): void {
    const now = Date.now();
    this.assertCooldown(
      this.resendLastAttempt,
      email,
      VERIFICATION_COOLDOWN_MS,
      now,
      'Tunggu 60 detik sebelum meminta tautan verifikasi baru.',
    );

    this.assertSlidingWindow(
      `resend:email:${email}`,
      VERIFICATION_EMAIL_LIMIT,
      VERIFICATION_EMAIL_WINDOW_MS,
      now,
    );
    this.assertSlidingWindow(
      `resend:ip:${ip}`,
      VERIFICATION_IP_LIMIT,
      VERIFICATION_IP_WINDOW_MS,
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

  assertMagicLinkVerifyAllowed(ip: string): void {
    this.assertSlidingWindow(
      `magic-verify:ip:${ip}`,
      MAGIC_VERIFY_IP_LIMIT,
      MAGIC_VERIFY_IP_WINDOW_MS,
      Date.now(),
    );
  }

  assertPasswordResetRequestAllowed(email: string, ip: string): void {
    const now = Date.now();
    this.assertCooldown(
      this.passwordResetLastAttempt,
      email,
      PASSWORD_RESET_COOLDOWN_MS,
      now,
      'Tunggu 60 detik sebelum meminta tautan reset kata sandi baru.',
    );

    this.assertSlidingWindow(
      `password-reset:email:${email}`,
      PASSWORD_RESET_EMAIL_LIMIT,
      PASSWORD_RESET_EMAIL_WINDOW_MS,
      now,
    );
    this.assertSlidingWindow(
      `password-reset:ip:${ip}`,
      PASSWORD_RESET_IP_LIMIT,
      PASSWORD_RESET_IP_WINDOW_MS,
      now,
    );
  }

  recordPasswordResetCooldown(email: string): void {
    this.passwordResetLastAttempt.set(email, Date.now());
  }

  assertPasswordResetConfirmAllowed(ip: string): void {
    this.assertSlidingWindow(
      `password-reset-confirm:ip:${ip}`,
      PASSWORD_RESET_CONFIRM_IP_LIMIT,
      PASSWORD_RESET_CONFIRM_IP_WINDOW_MS,
      Date.now(),
    );
  }

  private assertCooldown(
    store: Map<string, number>,
    key: string,
    cooldownMs: number,
    now: number,
    message: string,
  ): void {
    const lastAttempt = store.get(key);

    if (lastAttempt !== undefined && now - lastAttempt < cooldownMs) {
      throw new HttpException(message, HttpStatus.TOO_MANY_REQUESTS);
    }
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
