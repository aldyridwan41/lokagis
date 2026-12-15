import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: nodemailer.Transporter | null;
  private readonly from: string;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('SMTP_HOST');
    const port = Number(this.configService.get<string>('SMTP_PORT') ?? '587');
    const user = this.configService.get<string>('SMTP_USER');
    const pass = this.configService.get<string>('SMTP_PASSWORD');
    const secureSetting = this.configService.get<string>('SMTP_SECURE');

    this.from =
      this.configService.get<string>('MAIL_FROM') ??
      'LokaGIS <no-reply@lokagis.local>';

    if (host) {
      this.transporter = nodemailer.createTransport({
        host,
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

  isConfigured(): boolean {
    return this.transporter !== null;
  }

  async sendOtpEmail(to: string, otp: string): Promise<void> {
    if (!this.transporter) {
      this.logger.error(
        'SMTP belum dikonfigurasi; email OTP tidak dapat dikirim.',
      );
      throw new ServiceUnavailableException(
        'Layanan email belum dikonfigurasi. Silakan coba lagi nanti.',
      );
    }

    const subject = 'Kode Verifikasi Akun Lokagis';
    const text = [
      'Halo,',
      '',
      'Terima kasih telah mendaftar di Lokagis.',
      '',
      'Gunakan kode berikut untuk memverifikasi alamat email Anda:',
      '',
      otp,
      '',
      'Kode ini berlaku selama 10 menit.',
      '',
      'Jika Anda tidak melakukan pendaftaran, abaikan email ini.',
      '',
      'Salam,',
      'Tim Lokagis',
    ].join('\n');

    const html = `
      <div style="margin:0;padding:24px;background-color:#0b1220;font-family:Arial,Helvetica,sans-serif;color:#e5e7eb;">
        <div style="max-width:560px;margin:0 auto;background-color:#111827;border:1px solid #1f2937;border-radius:16px;padding:32px;">
          <h1 style="margin:0 0 16px;font-size:20px;line-height:28px;color:#34d399;">LokaGIS</h1>
          <p style="margin:0 0 12px;font-size:14px;line-height:22px;">Halo,</p>
          <p style="margin:0 0 16px;font-size:14px;line-height:22px;">Terima kasih telah mendaftar di Lokagis.</p>
          <p style="margin:0 0 12px;font-size:14px;line-height:22px;">Gunakan kode berikut untuk memverifikasi alamat email Anda:</p>
          <div style="margin:20px 0;padding:18px 12px;text-align:center;background-color:#0f172a;border:1px solid #334155;border-radius:12px;">
            <span style="font-size:32px;line-height:40px;font-weight:700;letter-spacing:8px;color:#ffffff;">${otp}</span>
          </div>
          <p style="margin:0 0 16px;font-size:14px;line-height:22px;">Kode ini berlaku selama 10 menit.</p>
          <p style="margin:0 0 24px;font-size:13px;line-height:20px;color:#9ca3af;">Jika Anda tidak melakukan pendaftaran, abaikan email ini.</p>
          <p style="margin:0;font-size:14px;line-height:22px;">Salam,<br/>Tim Lokagis</p>
        </div>
      </div>
    `.trim();

    try {
      await this.transporter.sendMail({
        from: this.from,
        to,
        subject,
        text,
        html,
      });
    } catch (error) {
      this.logger.error(
        `Gagal mengirim email verifikasi ke ${to}: ${
          error instanceof Error ? error.name : 'unknown error'
        }`,
      );
      throw new ServiceUnavailableException(
        'Gagal mengirim kode verifikasi. Silakan coba lagi.',
      );
    }
  }
}
