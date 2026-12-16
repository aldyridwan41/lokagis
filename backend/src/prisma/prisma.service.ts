import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '../generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error(
        'DATABASE_URL environment variable is not defined. Please check your configuration.',
      );
    }

    const parsedUrl = new URL(databaseUrl);
    parsedUrl.searchParams.delete('sslmode');
    const configuredPoolMax = Number(process.env.DATABASE_POOL_MAX ?? '3');
    const poolMax =
      Number.isFinite(configuredPoolMax) && configuredPoolMax > 0
        ? Math.floor(configuredPoolMax)
        : 3;
    const databaseSchema = process.env.DATABASE_SCHEMA?.trim();

    const adapter = new PrismaPg(
      {
        connectionString: parsedUrl.toString(),
        ssl: {
          rejectUnauthorized: false,
        },
        max: poolMax,
        idleTimeoutMillis: 10_000,
        connectionTimeoutMillis: 10_000,
      },
      {
        ...(databaseSchema ? { schema: databaseSchema } : {}),
      },
    );

    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
