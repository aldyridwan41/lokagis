import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service.js';

type JwtPayload = {
  sub: string;
  email: string;
  ver?: number;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: Request | undefined) => {
          const cookies = request?.cookies as
            | Record<string, unknown>
            | undefined;
          const token = cookies?.access_token;
          return typeof token === 'string' ? token : null;
        },
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: JwtPayload) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, email: true, sessionVersion: true },
      });

      if (!user) {
        throw new UnauthorizedException('Sesi login tidak valid');
      }

      const tokenVersion = typeof payload.ver === 'number' ? payload.ver : 0;
      if (tokenVersion !== user.sessionVersion) {
        throw new UnauthorizedException(
          'Sesi login sudah tidak valid. Silakan masuk kembali.',
        );
      }

      return {
        userId: user.id,
        email: user.email,
      };
    } catch (error: unknown) {
      if (error instanceof UnauthorizedException) throw error;

      if (
        process.env.NODE_ENV !== 'production' &&
        process.env.AUTH_LOCAL_FALLBACK === 'true'
      ) {
        return {
          userId: payload.sub,
          email: payload.email,
        };
      }

      throw new UnauthorizedException('Sesi login tidak valid');
    }
  }
}
