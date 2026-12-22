/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { BadRequestException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { AUTH_TOKEN_TTL_MS } from './auth-token.util.js';
import { EmailVerificationService } from './email-verification.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

jest.mock('../prisma/prisma.service.js', () => ({
  PrismaService: class PrismaService {},
}));

function createVerificationTokenMocks() {
  const tokenFindUnique = jest.fn();
  const tokenCreate = jest.fn();
  const tokenUpdateMany = jest.fn();
  const tokenDeleteMany = jest.fn();
  const txTokenUpdateMany = jest.fn();
  const txTokenFindUnique = jest.fn();
  const txUserFindUnique = jest.fn();
  const txUserUpdate = jest.fn();

  const tx = {
    emailVerificationToken: {
      updateMany: txTokenUpdateMany,
      create: tokenCreate,
      findUnique: txTokenFindUnique,
    },
    user: { findUnique: txUserFindUnique, update: txUserUpdate },
  };

  const prismaMock = {
    emailVerificationToken: {
      findUnique: tokenFindUnique,
      create: tokenCreate,
      updateMany: tokenUpdateMany,
      deleteMany: tokenDeleteMany,
    },
    $transaction: jest.fn((callback: (client: typeof tx) => unknown) =>
      Promise.resolve(callback(tx)),
    ),
  };

  const service = new EmailVerificationService(
    prismaMock as unknown as PrismaService,
  );

  return {
    service,
    prismaMock,
    tokenFindUnique,
    tokenCreate,
    tokenUpdateMany,
    tokenDeleteMany,
    txTokenUpdateMany,
    txTokenFindUnique,
    txUserFindUnique,
    txUserUpdate,
  };
}

function expectBadRequestCode(error: unknown, code: string) {
  expect(error).toBeInstanceOf(BadRequestException);
  const response = (error as BadRequestException).getResponse();
  expect(response).toMatchObject({ code });
}

describe('EmailVerificationService magic link', () => {
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('menerbitkan token acak ter-hash dengan TTL 15 menit dan mengonsumsi token lama', async () => {
    jest.useFakeTimers();
    const now = new Date('2026-12-22T10:00:00.000Z');
    jest.setSystemTime(now);
    const mocks = createVerificationTokenMocks();
    mocks.txTokenUpdateMany.mockResolvedValue({ count: 1 });
    mocks.tokenCreate.mockImplementation(
      ({ data }: { data: { expiresAt: Date } }) =>
        Promise.resolve({
          id: 'token-id-1',
          expiresAt: data.expiresAt,
        }),
    );

    const result = await mocks.service.issueToken('user-1', 'user@example.com');

    expect(result.id).toBe('token-id-1');
    expect(result.token).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(result.expiresAt.getTime()).toBe(now.getTime() + AUTH_TOKEN_TTL_MS);
    expect(AUTH_TOKEN_TTL_MS).toBe(15 * 60 * 1000);

    expect(mocks.prismaMock.$transaction).toHaveBeenCalledTimes(1);
    expect(mocks.txTokenUpdateMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', consumedAt: null },
      data: { consumedAt: now },
    });
    expect(mocks.tokenCreate).toHaveBeenCalledWith({
      data: {
        userId: 'user-1',
        email: 'user@example.com',
        tokenHash: createHash('sha256').update(result.token).digest('hex'),
        expiresAt: result.expiresAt,
      },
      select: { id: true, expiresAt: true },
    });
  });

  it('menolak token yang tidak ditemukan tanpa membuka transaksi konsumsi', async () => {
    const mocks = createVerificationTokenMocks();
    mocks.tokenFindUnique.mockResolvedValue(null);

    try {
      await mocks.service.consumeToken('token-tidak-ada');
      throw new Error('Seharusnya gagal');
    } catch (error: unknown) {
      expectBadRequestCode(error, 'MAGIC_LINK_INVALID');
    }

    expect(mocks.prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it('menolak token yang sudah digunakan', async () => {
    const mocks = createVerificationTokenMocks();
    mocks.tokenFindUnique.mockResolvedValue({
      id: 'token-1',
      userId: 'user-1',
      consumedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
    });

    try {
      await mocks.service.consumeToken('token-terpakai');
      throw new Error('Seharusnya gagal');
    } catch (error: unknown) {
      expectBadRequestCode(error, 'MAGIC_LINK_USED');
    }

    expect(mocks.prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it('menolak token yang sudah kedaluwarsa', async () => {
    const mocks = createVerificationTokenMocks();
    mocks.tokenFindUnique.mockResolvedValue({
      id: 'token-1',
      userId: 'user-1',
      consumedAt: null,
      expiresAt: new Date(Date.now() - 1_000),
    });

    try {
      await mocks.service.consumeToken('token-kedaluwarsa');
      throw new Error('Seharusnya gagal');
    } catch (error: unknown) {
      expectBadRequestCode(error, 'MAGIC_LINK_EXPIRED');
    }

    expect(mocks.prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it('mengonsumsi token secara atomik dan memverifikasi email pengguna', async () => {
    const mocks = createVerificationTokenMocks();
    const expiresAt = new Date(Date.now() + 60_000);
    mocks.tokenFindUnique.mockResolvedValue({
      id: 'token-1',
      userId: 'user-1',
      consumedAt: null,
      expiresAt,
    });
    mocks.txTokenUpdateMany.mockResolvedValue({ count: 1 });
    mocks.txUserFindUnique.mockResolvedValue({ emailVerifiedAt: null });
    mocks.txUserUpdate.mockResolvedValue({
      id: 'user-1',
      emailVerifiedAt: new Date(),
      businessProfile: null,
    });

    const user = await mocks.service.consumeToken('token-valid');

    expect(mocks.txTokenUpdateMany).toHaveBeenCalledWith({
      where: {
        id: 'token-1',
        consumedAt: null,
        expiresAt: { gt: expect.any(Date) },
      },
      data: { consumedAt: expect.any(Date) },
    });
    expect(mocks.txUserUpdate).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { emailVerifiedAt: expect.any(Date) },
      include: { businessProfile: true },
    });
    expect(user.id).toBe('user-1');
  });

  it('mempertahankan emailVerifiedAt pengguna lama yang sudah terverifikasi', async () => {
    const mocks = createVerificationTokenMocks();
    const existingVerifiedAt = new Date('2026-01-01T00:00:00.000Z');
    mocks.tokenFindUnique.mockResolvedValue({
      id: 'token-1',
      userId: 'user-1',
      consumedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });
    mocks.txTokenUpdateMany.mockResolvedValue({ count: 1 });
    mocks.txUserFindUnique.mockResolvedValue({
      emailVerifiedAt: existingVerifiedAt,
    });
    mocks.txUserUpdate.mockResolvedValue({
      id: 'user-1',
      emailVerifiedAt: existingVerifiedAt,
      businessProfile: null,
    });

    await mocks.service.consumeToken('token-valid');

    expect(mocks.txUserUpdate).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { emailVerifiedAt: existingVerifiedAt },
      include: { businessProfile: true },
    });
  });

  it('menangani balapan konsumsi: token yang baru dipakai dilaporkan USED', async () => {
    const mocks = createVerificationTokenMocks();
    mocks.tokenFindUnique.mockResolvedValue({
      id: 'token-1',
      userId: 'user-1',
      consumedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });
    mocks.txTokenUpdateMany.mockResolvedValue({ count: 0 });
    mocks.txTokenFindUnique.mockResolvedValue({
      consumedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
    });

    try {
      await mocks.service.consumeToken('token-balapan');
      throw new Error('Seharusnya gagal');
    } catch (error: unknown) {
      expectBadRequestCode(error, 'MAGIC_LINK_USED');
    }
  });

  it('menangani balapan konsumsi: token yang kedaluwarsa saat transaksi dilaporkan EXPIRED', async () => {
    const mocks = createVerificationTokenMocks();
    mocks.tokenFindUnique.mockResolvedValue({
      id: 'token-1',
      userId: 'user-1',
      consumedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });
    mocks.txTokenUpdateMany.mockResolvedValue({ count: 0 });
    mocks.txTokenFindUnique.mockResolvedValue({
      consumedAt: null,
      expiresAt: new Date(Date.now() - 1_000),
    });

    try {
      await mocks.service.consumeToken('token-balapan');
      throw new Error('Seharusnya gagal');
    } catch (error: unknown) {
      expectBadRequestCode(error, 'MAGIC_LINK_EXPIRED');
    }
  });
});
