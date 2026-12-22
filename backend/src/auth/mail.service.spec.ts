import {
  HttpException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { MailService } from './mail.service.js';

function createConfig(values: Record<string, string | undefined>) {
  return {
    get: jest.fn((key: string) => values[key]),
  } as unknown as ConfigService;
}

function createResendConfig(
  overrides: Record<string, string | undefined> = {},
) {
  return createConfig({
    EMAIL_PROVIDER: 'resend',
    RESEND_API_KEY: 're_test_key_not_real',
    MAIL_FROM: 'LokaGIS <no-reply@verified.example>',
    RESEND_API_BASE_URL: 'https://mail.test',
    ...overrides,
  });
}

function getSentEmail(fetchMock: jest.Mock) {
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  const rawBody = typeof init.body === 'string' ? init.body : '';
  const body = JSON.parse(rawBody) as {
    from: string;
    to: string[];
    subject: string;
    html: string;
    text: string;
  };
  return { url, init, body };
}

describe('MailService template dan konfigurasi', () => {
  const originalFetch = global.fetch;
  let fetchMock: jest.Mock;

  beforeEach(() => {
    fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({}),
    });
    global.fetch = fetchMock as typeof fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('mengirim email pendaftaran dengan judul, CTA, TTL, link cadangan, dan escaping', async () => {
    const service = new MailService(createResendConfig());
    const actionUrl =
      'https://lokagis.example/auth/verify-email#token=TOKEN_REGISTER_123';
    const fullName = '<img src=x onerror="alert(1)"> & Pengguna';

    await service.sendVerificationEmail(
      'baru@example.com',
      fullName,
      actionUrl,
    );

    const { url, init, body } = getSentEmail(fetchMock);
    expect(url).toBe('https://mail.test/emails');
    expect(init.method).toBe('POST');
    expect(body.from).toBe('LokaGIS <no-reply@verified.example>');
    expect(body.to).toEqual(['baru@example.com']);
    expect(body.subject).toBe('Selamat Datang di LokaGIS');

    expect(body.html).toContain('Selamat Datang di LokaGIS');
    expect(body.html).toContain('Verifikasi dan Masuk ke LokaGIS');
    expect(body.html).toContain('15 menit');
    expect(body.html).toContain('hanya dapat digunakan sekali');
    expect(body.html).toContain('Tombol tidak berfungsi?');
    expect(body.html).toContain('LokaGIS');
    expect(body.html).toContain(actionUrl);
    expect(body.html).toContain(
      '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;',
    );
    expect(body.html).not.toContain('<img src=x');
    expect(body.html).not.toContain('<link');
    expect(body.html).not.toContain('<style');
    expect(body.html).not.toContain('@import');
    expect(body.html).toContain(
      'Jika Anda tidak merasa membuat pendaftaran ini',
    );
    expect(body.html).toContain('Email ini dikirim otomatis oleh LokaGIS');

    expect(body.text).toContain('Selamat Datang di LokaGIS');
    expect(body.text).toContain('Verifikasi dan Masuk ke LokaGIS');
    expect(body.text).toContain(actionUrl);
    expect(body.text).toContain('15 menit');
    expect(body.text).toContain('Email ini dikirim otomatis oleh LokaGIS');
  });

  it('mengirim email login dengan judul dan CTA yang sesuai', async () => {
    const service = new MailService(createResendConfig());
    const actionUrl =
      'https://lokagis.example/auth/verify-email#token=TOKEN_LOGIN_456';

    await service.sendLoginEmail(
      'lama@example.com',
      'Pengguna Lama',
      actionUrl,
    );

    const { body } = getSentEmail(fetchMock);
    expect(body.subject).toBe('Selamat Datang Kembali di LokaGIS');
    expect(body.html).toContain('Selamat Datang Kembali');
    expect(body.html).toContain('>Masuk ke LokaGIS<');
    expect(body.html).not.toContain('Verifikasi dan Masuk ke LokaGIS');
    expect(body.html).toContain(actionUrl);
    expect(body.text).toContain('Selamat Datang Kembali');
    expect(body.text).toContain('Masuk ke LokaGIS:');
    expect(body.text).not.toContain('Verifikasi dan Masuk ke LokaGIS');
  });

  it('meng-escape nama dan URL dinamis di HTML tanpa mengubah link cadangan', async () => {
    const service = new MailService(createResendConfig());
    const unsafeUrl =
      'https://lokagis.example/auth/verify-email?next=1&token=TOKEN"BAD';
    const fullName = 'Nama <b>"Tebal"</b> & Script';

    await service.sendVerificationEmail(
      'user@example.com',
      fullName,
      unsafeUrl,
    );

    const { body } = getSentEmail(fetchMock);
    expect(body.html).not.toContain('<b>"Tebal"</b>');
    expect(body.html).toContain(
      'Nama &lt;b&gt;&quot;Tebal&quot;&lt;/b&gt; &amp; Script',
    );
    expect(body.html).toContain(
      'https://lokagis.example/auth/verify-email?next=1&amp;token=TOKEN&quot;BAD',
    );
    expect(body.html).toContain('Tombol tidak berfungsi?');
    expect(body.html.match(/Tombol tidak berfungsi\?/g)?.length).toBe(1);
  });

  it('meneruskan kegagalan provider sebagai 503 tanpa mencetak token ke log', async () => {
    const errorSpy = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.resolve({ name: 'internal_server_error' }),
    });
    const service = new MailService(createResendConfig());

    await expect(
      service.sendLoginEmail(
        'user@example.com',
        'Pengguna',
        'https://lokagis.example/auth/verify-email#token=SUPER_SECRET_TOKEN',
      ),
    ).rejects.toMatchObject({
      status: 503,
    });

    const logText = errorSpy.mock.calls.flat().join(' ');
    expect(logText).not.toContain('SUPER_SECRET_TOKEN');
    expect(errorSpy).toHaveBeenCalled();
  });

  it('menolak pengiriman bila MAIL_FROM belum dikonfigurasi', async () => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const service = new MailService(
      createResendConfig({ MAIL_FROM: undefined }),
    );

    expect(service.isConfigured()).toBe(false);
    await expect(
      service.sendVerificationEmail(
        'user@example.com',
        'Pengguna',
        'https://lokagis.example/auth/verify-email#token=TOKEN',
      ),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('menganggap kegagalan HTTP provider sebagai HttpException 503', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 422,
      json: () => Promise.resolve({ name: 'validation_error' }),
    });
    const service = new MailService(createResendConfig());

    try {
      await service.sendVerificationEmail(
        'user@example.com',
        'Pengguna',
        'https://lokagis.example/auth/verify-email#token=TOKEN',
      );
      throw new Error('Seharusnya gagal');
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(503);
    }
  });
});
