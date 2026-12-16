import { createHash, randomBytes } from 'node:crypto';

export const AUTH_TOKEN_TTL_MS = 15 * 60 * 1000;

export function generateAuthToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashAuthToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
