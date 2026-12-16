import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  AUTH_TOKEN_TTL_MS,
  generateAuthToken,
  hashAuthToken,
} from './auth-token.util.js';

const PASSWORD_RESET_INVALID = {
  code: 'PASSWORD_RESET_INVALID',
  message: 'Tautan reset kata sandi tidak valid.',
};

const PASSWORD_RESET_EXPIRED = {
  code: 'PASSWORD_RESET_EXPIRED',
  message:
    'Tautan reset kata sandi sudah kedaluwarsa. Silakan minta tautan baru.',
};

const PASSWORD_RESET_USED = {
  code: 'PASSWORD_RESET_USED',
  message:
    'Tautan reset kata sandi sudah digunakan. Silakan minta tautan baru.',
};

@Injectable()
export class PasswordResetService {
  constructor(private readonly prisma: PrismaService) {}

  async issueToken(userId: string, email: string) {
    const token = generateAuthToken();
    const tokenHash = hashAuthToken(token);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + AUTH_TOKEN_TTL_MS);

    const record = await this.prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.updateMany({
        where: { userId, consumedAt: null },
        data: { consumedAt: now },
      });

      return tx.passwordResetToken.create({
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
    await this.prisma.passwordResetToken.deleteMany({
      where: { id: tokenId, consumedAt: null },
    });
  }

  async getLatestToken(userId: string) {
    return this.prisma.passwordResetToken.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async countRequestsSince(userId: string, since: Date): Promise<number> {
    return this.prisma.passwordResetToken.count({
      where: { userId, createdAt: { gte: since } },
    });
  }

  async consumeToken(rawToken: string, passwordHash: string) {
    const tokenHash = hashAuthToken(rawToken);
    const record = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    });

    if (!record) {
      throw new BadRequestException(PASSWORD_RESET_INVALID);
    }

    if (record.consumedAt) {
      throw new BadRequestException(PASSWORD_RESET_USED);
    }

    if (record.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException(PASSWORD_RESET_EXPIRED);
    }

    const now = new Date();

    try {
      return await this.prisma.$transaction(async (tx) => {
        const consumed = await tx.passwordResetToken.updateMany({
          where: {
            id: record.id,
            consumedAt: null,
            expiresAt: { gt: now },
          },
          data: { consumedAt: now },
        });

        if (consumed.count !== 1) {
          const current = await tx.passwordResetToken.findUnique({
            where: { id: record.id },
            select: { consumedAt: true, expiresAt: true },
          });

          if (current?.consumedAt) {
            throw new BadRequestException(PASSWORD_RESET_USED);
          }
          if (current && current.expiresAt.getTime() <= now.getTime()) {
            throw new BadRequestException(PASSWORD_RESET_EXPIRED);
          }
          throw new BadRequestException(PASSWORD_RESET_INVALID);
        }

        const user = await tx.user.update({
          where: { id: record.userId },
          data: {
            passwordHash,
            sessionVersion: { increment: 1 },
          },
          select: { id: true },
        });

        return user;
      });
    } catch (error: unknown) {
      if (error instanceof BadRequestException) throw error;
      if (this.getErrorCode(error) === 'P2025') {
        throw new BadRequestException(PASSWORD_RESET_INVALID);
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
