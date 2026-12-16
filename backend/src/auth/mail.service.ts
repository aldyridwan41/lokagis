import {
  HttpException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

type MailProvider = 'resend' | 'smtp';
type EmailPurpose = 'verifikasi' | 'reset kata sandi';

interface OutboundEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      case "'":
        return '&#39;';
      default:
        return character;
    }
  });
}

function buildEmailHtml(input: {
  fullName: string;
  intro: string;
  actionLabel: string;
  actionUrl: string;
  validityText: string;
  securityText: string;
}): string {
  const safeName = escapeHtml(input.fullName);
  const safeUrl = escapeHtml(input.actionUrl);

  return `
    <div style="margin:0;padding:24px;background-color:#0b1220;font-family:Arial,Helvetica,sans-serif;color:#e5e7eb;">
      <div style="max-width:560px;margin:0 auto;background-color:#111827;border:1px solid #1f2937;border-radius:16px;padding:32px;">
        <div style="margin:0 0 20px;font-size:22px;line-height:28px;font-weight:700;color:#34d399;">LokaGIS</div>
        <p style="margin:0 0 12px;font-size:14px;line-height:22px;">Halo ${safeName},</p>
        <p style="margin:0 0 20px;font-size:14px;line-height:22px;">${input.intro}</p>
        <div style="margin:24px 0;text-align:center;">
          <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 28px;border-radius:10px;background-color:#10b981;color:#03110b;font-size:14px;line-height:20px;font-weight:700;text-decoration:none;">${input.actionLabel}</a>
        </div>
        <p style="margin:0 0 12px;font-size:14px;line-height:22px;">${input.validityText}</p>
        <p style="margin:0 0 24px;font-size:13px;line-height:20px;color:#9ca3af;">${input.securityText}</p>
        <p style="margin:0;font-size:14px;line-height:22px;">Salam,<br/>Tim LokaGIS</p>
      </div>
    </div>
  `.trim();
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly provider: MailProvider;
  private readonly from: string;
  private readonly resendApiKey: string | null;
  private readonly resendBaseUrl: string;
  private readonly transporter: nodemailer.Transporter | null;

  constructor(private readonly configService: ConfigService) {
    const configuredProvider = this.configService
      .get<string>('EMAIL_PROVIDER')
      ?.trim()
      .toLowerCase();
    const resendApiKey =
      this.configService.get<string>('RESEND_API_KEY')?.trim() || null;
    const smtpHost = this.configService.get<string>('SMTP_HOST')?.trim();
    const port = Number(this.configService.get<string>('SMTP_PORT') ?? '587');
    const user = this.configService.get<string>('SMTP_USER');
    const pass = this.configService.get<string>('SMTP_PASSWORD');
    const secureSetting = this.configService.get<string>('SMTP_SECURE');

    this.from =
      this.configService.get<string>('MAIL_FROM')?.trim() ||
      'LokaGIS <no-reply@lokagis.com>';
    this.resendApiKey = resendApiKey;
    this.resendBaseUrl = (
      this.configService.get<string>('RESEND_API_BASE_URL')?.trim() ||
      'https://api.resend.com'
    ).replace(/\/+$/, '');

    this.provider =
      configuredProvider === 'smtp'
        ? 'smtp'
        : configuredProvider === 'resend'
          ? 'resend'
          : resendApiKey
            ? 'resend'
            : smtpHost
              ? 'smtp'
              : 'resend';

    if (this.provider === 'smtp' && smtpHost) {
      this.transporter = nodemailer.createTransport({
        host: smtpHost,
        port,
        secure: secureSetting === 'true' || port === 465,
        auth: user ? { user, pass } : undefined,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      });
    } else {
      this.transporter = null;
    }
  }

  getProvider(): MailProvider {
    return this.provider;
  }

  isConfigured(): boolean {
    return this.provider === 'resend'
      ? Boolean(this.resendApiKey)
      : this.transporter !== null;
  }

  async sendVerificationEmail(
    to: string,
    fullName: string,
    verificationUrl: string,
  ): Promise<void> {
    const subject = 'Verifikasi Email Akun LokaGIS';
    const intro =
      'Terima kasih telah mendaftar di LokaGIS. Tekan tombol di bawah ini untuk memverifikasi alamat email Anda.';
    const validityText =
      'Tautan ini berlaku selama 15 menit dan hanya dapat digunakan sekali.';
    const securityText =
      'Jika Anda tidak merasa melakukan pendaftaran, abaikan email ini.';

    const html = buildEmailHtml({
      fullName,
      intro,
      actionLabel: 'Verifikasi Email',
      actionUrl: verificationUrl,
      validityText,
      securityText,
    });

    const text = [
      `Halo ${fullName},`,
      '',
      'Terima kasih telah mendaftar di LokaGIS.',
      '',
      'Tekan tombol di bawah ini untuk memverifikasi alamat email Anda:',
      verificationUrl,
      '',
      validityText,
      '',
      securityText,
      '',
      'Salam,',
      'Tim LokaGIS',
    ].join('\n');

    await this.sendEmail({ to, subject, html, text }, 'verifikasi');
  }

  async sendPasswordResetEmail(
    to: string,
    fullName: string,
    resetUrl: string,
  ): Promise<void> {
    const subject = 'Reset Kata Sandi Akun LokaGIS';
    const intro =
      'Kami menerima permintaan untuk mengatur ulang kata sandi akun LokaGIS Anda. Tekan tombol di bawah ini untuk membuat kata sandi baru.';
    const validityText =
      'Tautan ini berlaku selama 15 menit dan hanya dapat digunakan sekali.';
    const securityText =
      'Jika Anda tidak meminta reset kata sandi, abaikan email ini. Kata sandi Anda tidak akan berubah.';

    const html = buildEmailHtml({
      fullName,
      intro,
      actionLabel: 'Reset Kata Sandi',
      actionUrl: resetUrl,
      validityText,
      securityText,
    });

    const text = [
      `Halo ${fullName},`,
      '',
      'Kami menerima permintaan untuk mengatur ulang kata sandi akun LokaGIS Anda.',
      '',
      'Tekan tombol di bawah ini untuk membuat kata sandi baru:',
      resetUrl,
      '',
      validityText,
      '',
      securityText,
      '',
      'Salam,',
      'Tim LokaGIS',
    ].join('\n');

    await this.sendEmail({ to, subject, html, text }, 'reset kata sandi');
  }

  private async sendEmail(
    message: OutboundEmail,
    purpose: EmailPurpose,
  ): Promise<void> {
    if (this.provider === 'resend') {
      await this.sendWithResend(message, purpose);
      return;
    }

    await this.sendWithSmtp(message, purpose);
  }

  private async sendWithResend(
    message: OutboundEmail,
    purpose: EmailPurpose,
  ): Promise<void> {
    if (!this.resendApiKey) {
      this.logger.error(
        'RESEND_API_KEY belum dikonfigurasi; email tidak dapat dikirim.',
      );
      throw new ServiceUnavailableException(
        'Layanan email belum dikonfigurasi. Silakan coba lagi nanti.',
      );
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(`${this.resendBaseUrl}/emails`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: this.from,
          to: [message.to],
          subject: message.subject,
          html: message.html,
          text: message.text,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let errorName = 'unknown_error';
        try {
          const body = (await response.json()) as { name?: string };
          if (body.name) errorName = body.name;
        } catch {
          // ignore malformed error body
        }
        this.logger.error(
          `Resend gagal mengirim email ${purpose} (status ${response.status}, ${errorName}).`,
        );
        throw new ServiceUnavailableException(
          `Gagal mengirim email ${purpose}. Silakan coba lagi.`,
        );
      }
    } catch (error: unknown) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        `Resend gagal menghubungi layanan email untuk ${purpose}.`,
      );
      throw new ServiceUnavailableException(
        `Gagal mengirim email ${purpose}. Silakan coba lagi.`,
      );
    } finally {
      clearTimeout(timeout);
    }
  }

  private async sendWithSmtp(
    message: OutboundEmail,
    purpose: EmailPurpose,
  ): Promise<void> {
    if (!this.transporter) {
      this.logger.error('SMTP belum dikonfigurasi; email tidak dapat dikirim.');
      throw new ServiceUnavailableException(
        'Layanan email belum dikonfigurasi. Silakan coba lagi nanti.',
      );
    }

    try {
      await this.transporter.sendMail({
        from: this.from,
        to: message.to,
        subject: message.subject,
        html: message.html,
        text: message.text,
      });
    } catch (error: unknown) {
      this.logger.error(
        `Gagal mengirim email ${purpose} melalui SMTP: ${
          error instanceof Error ? error.name : 'unknown error'
        }.`,
      );
      throw new ServiceUnavailableException(
        `Gagal mengirim email ${purpose}. Silakan coba lagi.`,
      );
    }
  }
}
