import {
  HttpException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

type MailProvider = 'resend' | 'smtp';
type EmailPurpose = 'verifikasi' | 'tautan masuk';

interface OutboundEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
}

interface EmailTemplateInput {
  title: string;
  fullName: string;
  intro: string;
  actionLabel: string;
  actionUrl: string;
  validityText: string;
  securityText: string;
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

function buildEmailHtml(input: EmailTemplateInput): string {
  const safeTitle = escapeHtml(input.title);
  const safeName = escapeHtml(input.fullName);
  const safeIntro = escapeHtml(input.intro);
  const safeActionLabel = escapeHtml(input.actionLabel);
  const safeUrl = escapeHtml(input.actionUrl);
  const safeValidity = escapeHtml(input.validityText);
  const safeSecurity = escapeHtml(input.securityText);
  const year = new Date().getFullYear();

  return `<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${safeTitle}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f3f5f4;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f3f5f4;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#ffffff;border:1px solid #e4e7e5;border-radius:16px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;">
            <tr>
              <td style="padding:26px 32px 10px 32px;text-align:center;">
                <div style="font-size:20px;line-height:24px;font-weight:800;letter-spacing:0.08em;color:#111827;">LOKA<span style="color:#059669;">GIS</span></div>
                <div style="margin-top:5px;font-size:10px;line-height:14px;letter-spacing:0.16em;text-transform:uppercase;color:#6b7280;">Market Intelligence GIS</div>
              </td>
            </tr>
            <tr>
              <td style="height:3px;font-size:0;line-height:0;background-color:#059669;">&nbsp;</td>
            </tr>
            <tr>
              <td style="padding:30px 32px 8px 32px;text-align:center;">
                <h1 style="margin:0;font-size:26px;line-height:34px;font-weight:700;color:#111827;">${safeTitle}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:12px 32px 0 32px;font-size:15px;line-height:24px;color:#374151;">
                <p style="margin:0 0 14px 0;">Halo ${safeName},</p>
                <p style="margin:0 0 14px 0;">${safeIntro}</p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:14px 32px 8px 32px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="border-radius:10px;background-color:#047857;">
                      <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 28px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:20px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:10px;">${safeActionLabel}</a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:12px 32px 0 32px;text-align:center;font-size:13px;line-height:21px;color:#4b5563;">${safeValidity}</td>
            </tr>
            <tr>
              <td style="padding:24px 32px 0 32px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="border-top:1px solid #e5e7eb;padding-top:18px;font-size:12px;line-height:19px;color:#6b7280;text-align:center;">
                      <p style="margin:0 0 8px 0;">Tombol tidak berfungsi? Salin dan tempel tautan berikut ke browser Anda:</p>
                      <p style="margin:0;word-break:break-all;"><a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color:#047857;text-decoration:underline;">${safeUrl}</a></p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:22px 32px 0 32px;font-size:12px;line-height:19px;color:#6b7280;">${safeSecurity}</td>
            </tr>
            <tr>
              <td style="padding:26px 32px 28px 32px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="border-top:1px solid #e5e7eb;padding-top:16px;font-size:11px;line-height:18px;color:#9ca3af;text-align:center;">
                      <p style="margin:0;">Email ini dikirim otomatis oleh LokaGIS. Mohon tidak membalas email ini.</p>
                      <p style="margin:6px 0 0 0;">&copy; ${year} LokaGIS &middot; Market Intelligence GIS</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function buildEmailText(input: EmailTemplateInput): string {
  return [
    `LOKAGIS - Market Intelligence GIS`,
    '',
    input.title,
    '',
    `Halo ${input.fullName},`,
    '',
    input.intro,
    '',
    `${input.actionLabel}:`,
    input.actionUrl,
    '',
    input.validityText,
    '',
    'Tombol tidak berfungsi? Salin dan tempel tautan berikut ke browser Anda:',
    input.actionUrl,
    '',
    input.securityText,
    '',
    'Email ini dikirim otomatis oleh LokaGIS. Mohon tidak membalas email ini.',
    `© ${new Date().getFullYear()} LokaGIS - Market Intelligence GIS`,
  ].join('\n');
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

    this.from = this.configService.get<string>('MAIL_FROM')?.trim() || '';
    if (!this.from) {
      this.logger.warn(
        'MAIL_FROM belum dikonfigurasi; pengiriman email dinonaktifkan sampai domain pengirim terverifikasi diatur.',
      );
    }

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
    if (!this.from) return false;
    return this.provider === 'resend'
      ? Boolean(this.resendApiKey)
      : this.transporter !== null;
  }

  async sendVerificationEmail(
    to: string,
    fullName: string,
    verificationUrl: string,
  ): Promise<void> {
    const subject = 'Selamat Datang di LokaGIS';
    const input: EmailTemplateInput = {
      title: 'Selamat Datang di LokaGIS',
      fullName,
      intro:
        'Terima kasih telah mendaftar di LokaGIS. Tekan tombol di bawah ini untuk memverifikasi email Anda dan langsung masuk ke Dashboard.',
      actionLabel: 'Verifikasi dan Masuk ke LokaGIS',
      actionUrl: verificationUrl,
      validityText:
        'Tautan ini berlaku selama 15 menit dan hanya dapat digunakan sekali.',
      securityText:
        'Jika Anda tidak merasa membuat pendaftaran ini, abaikan email ini dan jangan meneruskan tautan kepada siapa pun. Tidak ada perubahan yang dilakukan pada akun Anda.',
    };

    await this.sendEmail(
      {
        to,
        subject,
        html: buildEmailHtml(input),
        text: buildEmailText(input),
      },
      'verifikasi',
    );
  }

  async sendLoginEmail(
    to: string,
    fullName: string,
    loginUrl: string,
  ): Promise<void> {
    const subject = 'Selamat Datang Kembali di LokaGIS';
    const input: EmailTemplateInput = {
      title: 'Selamat Datang Kembali',
      fullName,
      intro:
        'Kami menerima permintaan untuk masuk ke akun LokaGIS Anda. Tekan tombol di bawah ini untuk membuka sesi Anda dengan aman.',
      actionLabel: 'Masuk ke LokaGIS',
      actionUrl: loginUrl,
      validityText:
        'Tautan ini berlaku selama 15 menit dan hanya dapat digunakan sekali.',
      securityText:
        'Jika Anda tidak merasa meminta tautan masuk ini, abaikan email ini dan jangan meneruskan tautan kepada siapa pun. Tautan ini dapat mengakses akun Anda.',
    };

    await this.sendEmail(
      {
        to,
        subject,
        html: buildEmailHtml(input),
        text: buildEmailText(input),
      },
      'tautan masuk',
    );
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
    if (!this.resendApiKey || !this.from) {
      this.logger.error(
        'Konfigurasi Resend atau MAIL_FROM belum lengkap; email tidak dapat dikirim.',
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
    if (!this.transporter || !this.from) {
      this.logger.error(
        'Konfigurasi SMTP atau MAIL_FROM belum lengkap; email tidak dapat dikirim.',
      );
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
