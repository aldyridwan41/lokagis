import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { ConflictException } from '@nestjs/common';

export interface LocalBusinessProfileRecord {
  namaUsaha: string | null;
  alamatUsaha: string | null;
  kecamatanUsaha: string | null;
  belumMemilikiLokasi: boolean;
  memilikiUsahaKuliner: boolean | null;
  kecamatanUsahaId: string | null;
  kecamatanDiminatiId: string | null;
  kecamatanDomisiliId: string | null;
  alamatRumah: string | null;
}

export interface LocalUserRecord {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string | null;
  plan: string;
  emailVerifiedAt?: string | null;
  hasCompletedBusinessProfile?: boolean;
  businessProfile?: LocalBusinessProfileRecord | null;
  createdAt: string;
}

export class LocalAuthStore {
  private readonly backendRoot =
    basename(process.cwd()).toLowerCase() === 'backend'
      ? process.cwd()
      : join(process.cwd(), 'backend');
  private readonly directory = join(this.backendRoot, '.data');
  private readonly file = join(this.directory, 'local-users.json');

  async findByEmail(email: string): Promise<LocalUserRecord | null> {
    const users = await this.readUsers();
    return users.find((user) => user.email === email) ?? null;
  }

  async findById(id: string): Promise<LocalUserRecord | null> {
    const users = await this.readUsers();
    return users.find((user) => user.id === id) ?? null;
  }

  async create(input: {
    fullName: string;
    email: string;
    passwordHash: string;
  }): Promise<LocalUserRecord> {
    const users = await this.readUsers();

    if (users.some((user) => user.email === input.email)) {
      throw new ConflictException('Email sudah terdaftar');
    }

    const user: LocalUserRecord = {
      id: randomUUID(),
      fullName: input.fullName,
      email: input.email,
      passwordHash: input.passwordHash,
      plan: 'free',
      hasCompletedBusinessProfile: false,
      businessProfile: null,
      createdAt: new Date().toISOString(),
    };

    await mkdir(this.directory, { recursive: true });
    await writeFile(
      this.file,
      JSON.stringify([...users, user], null, 2),
      'utf8',
    );

    return user;
  }

  async updatePassword(email: string, passwordHash: string): Promise<boolean> {
    const users = await this.readUsers();
    const index = users.findIndex((user) => user.email === email);

    if (index === -1) return false;

    users[index] = { ...users[index], passwordHash };
    await mkdir(this.directory, { recursive: true });
    await writeFile(this.file, JSON.stringify(users, null, 2), 'utf8');
    return true;
  }

  async saveBusinessProfile(
    userId: string,
    profile: LocalBusinessProfileRecord,
  ): Promise<LocalUserRecord | null> {
    const users = await this.readUsers();
    const index = users.findIndex((user) => user.id === userId);

    if (index === -1) return null;

    const updated: LocalUserRecord = {
      ...users[index],
      hasCompletedBusinessProfile: true,
      businessProfile: profile,
    };
    users[index] = updated;

    await mkdir(this.directory, { recursive: true });
    await writeFile(this.file, JSON.stringify(users, null, 2), 'utf8');
    return updated;
  }

  private async readUsers(): Promise<LocalUserRecord[]> {
    try {
      const content = await readFile(this.file, 'utf8');
      const parsed: unknown = JSON.parse(content);
      return Array.isArray(parsed) ? (parsed as LocalUserRecord[]) : [];
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? (error as { code?: unknown }).code
          : undefined;
      if (code === 'ENOENT') {
        return [];
      }

      throw error;
    }
  }
}
