import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  AUTH_TOKEN_TTL_MS,
  generateAuthToken,
  hashAuthToken,
} from './auth-token.util.js';

const MAGIC_LINK_INVALID = {
  code: 'MAGIC_LINK_INVALID',
  message: 'Tautan verifikasi tidak valid.',
};

const MAGIC_LINK_EXPIRED = {
  code: 'MAGIC_LINK_EXPIRED',
  message:
    'Tautan verifikasi sudah kedaluwarsa. Silakan minta tautan baru untuk melanjutkan.',
};

const MAGIC_LINK_USED = {
  code: 'MAGIC_LINK_USED',
  message:
    'Tautan verifikasi sudah digunakan. Silakan masuk atau minta tautan baru.',
};

@Injectable()
export class EmailVerificationService {
  constructor(private readonly prisma: PrismaService) {}

  async issueToken(userId: string, email: string) {
    const token = generateAuthToken();
    const tokenHash = hashAuthToken(token);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + AUTH_TOKEN_TTL_MS);

    const record = await this.prisma.$transaction(async (tx) => {
      await tx.emailVerificationToken.updateMany({
        where: { userId, consumedAt: null },
        data: { consumedAt: now },
      });

      return tx.emailVerificationToken.create({
        data: {
          userId,
          email,
          tokenHash,
          expiresAt,
        },
        select: { id: true, expiresAt: true },
      });
    });

    return {
      id: record.id,
      token,
      expiresAt: record.expiresAt,
    };
  }

  async discardToken(tokenId: string): Promise<void> {
    await this.prisma.emailVerificationToken.deleteMany({
      where: { id: tokenId, consumedAt: null },
    });
  }

  async getLatestToken(userId: string) {
    return this.prisma.emailVerificationToken.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async countRequestsSince(userId: string, since: Date): Promise<number> {
    return this.prisma.emailVerificationToken.count({
      where: { userId, createdAt: { gte: since } },
    });
  }

  async consumeToken(rawToken: string) {
    const tokenHash = hashAuthToken(rawToken);
    const record = await this.prisma.emailVerificationToken.findUnique({
      where: { tokenHash },
    });

    if (!record) {
      throw new BadRequestException(MAGIC_LINK_INVALID);
    }

    if (record.consumedAt) {
      throw new BadRequestException(MAGIC_LINK_USED);
    }

    if (record.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException(MAGIC_LINK_EXPIRED);
    }

    const now = new Date();

    try {
      return await this.prisma.$transaction(async (tx) => {
        const consumed = await tx.emailVerificationToken.updateMany({
          where: {
            id: record.id,
            consumedAt: null,
            expiresAt: { gt: now },
          },
          data: { consumedAt: now },
        });

        if (consumed.count !== 1) {
          const current = await tx.emailVerificationToken.findUnique({
            where: { id: record.id },
            select: { consumedAt: true, expiresAt: true },
          });

          if (current?.consumedAt) {
            throw new BadRequestException(MAGIC_LINK_USED);
          }
          if (current && current.expiresAt.getTime() <= now.getTime()) {
            throw new BadRequestException(MAGIC_LINK_EXPIRED);
          }
          throw new BadRequestException(MAGIC_LINK_INVALID);
        }

        const currentUser = await tx.user.findUnique({
          where: { id: record.userId },
          select: { emailVerifiedAt: true },
        });

        if (!currentUser) {
          throw new BadRequestException(MAGIC_LINK_INVALID);
        }

        return tx.user.update({
          where: { id: record.userId },
          data: { emailVerifiedAt: currentUser.emailVerifiedAt ?? now },
          include: { businessProfile: true },
        });
      });
    } catch (error: unknown) {
      if (error instanceof BadRequestException) throw error;
      if (this.getErrorCode(error) === 'P2025') {
        throw new BadRequestException(MAGIC_LINK_INVALID);
      }
      throw error;
    }
  }

  private getErrorCode(error: unknown): string | undefined {
    if (error && typeof error === 'object' && 'code' in error) {
      return String((error as { code?: unknown }).code);
    }
    return undefined;
  }
}
