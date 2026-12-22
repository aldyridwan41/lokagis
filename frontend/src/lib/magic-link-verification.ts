import {
  AuthApiError,
  me,
  verifyMagicLink,
  type VerifyMagicLinkResponse,
} from "@/lib/api/auth";

export type MagicLinkFailureKind =
  | "expired"
  | "used"
  | "invalid"
  | "network"
  | "rate_limited";

export type MagicLinkVerificationOutcome =
  | { ok: true; response: VerifyMagicLinkResponse }
  | { ok: false; kind: MagicLinkFailureKind; message: string };

let pendingToken: string | null = null;
let cachedVerification: {
  token: string;
  promise: Promise<MagicLinkVerificationOutcome>;
} | null = null;
let sessionCheckPromise: Promise<{
  authenticated: boolean;
  networkError: boolean;
}> | null = null;

function classifyVerificationError(error: unknown): MagicLinkVerificationOutcome {
  if (error instanceof AuthApiError) {
    if (error.status === 0) {
      return {
        ok: false,
        kind: "network",
        message:
          "Tidak dapat terhubung ke server. Periksa koneksi internet Anda, lalu coba lagi.",
      };
    }
    if (
      error.code === "MAGIC_LINK_EXPIRED" ||
      /kedaluwarsa/i.test(error.message)
    ) {
      return {
        ok: false,
        kind: "expired",
        message:
          error.message ||
          "Tautan verifikasi sudah kedaluwarsa. Silakan minta tautan baru.",
      };
    }
    if (
      error.code === "MAGIC_LINK_USED" ||
      /sudah digunakan/i.test(error.message)
    ) {
      return {
        ok: false,
        kind: "used",
        message:
          error.message ||
          "Tautan verifikasi sudah digunakan. Silakan minta tautan baru.",
      };
    }
    if (error.status === 429) {
      return {
        ok: false,
        kind: "rate_limited",
        message:
          error.message ||
          "Terlalu banyak percobaan verifikasi. Silakan coba lagi nanti.",
      };
    }
    return {
      ok: false,
      kind: "invalid",
      message: error.message || "Tautan verifikasi tidak valid.",
    };
  }

  return {
    ok: false,
    kind: "invalid",
    message: "Tautan verifikasi tidak valid.",
  };
}

export function extractMagicLinkTokenAndClearFragment(): string | null {
  if (pendingToken) return pendingToken;
  if (typeof window === "undefined") return null;

  const rawHash = window.location.hash.startsWith("#")
    ? window.location.hash.slice(1)
    : window.location.hash;
  let token: string | null = null;

  try {
    token = new URLSearchParams(rawHash).get("token")?.trim() || null;
  } catch {
    token = null;
  }

  if (token) pendingToken = token;

  if (window.location.hash) {
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}`,
    );
  }

  return pendingToken;
}

export function verifyPendingMagicLink(options: { forceRetry?: boolean } = {}) {
  const token = pendingToken;
  if (!token) return null;

  if (!options.forceRetry && cachedVerification?.token === token) {
    return cachedVerification.promise;
  }

  if (options.forceRetry) {
    cachedVerification = null;
  }

  const promise = verifyMagicLink(token)
    .then((response): MagicLinkVerificationOutcome => {
      pendingToken = null;
      return { ok: true, response };
    })
    .catch((error: unknown): MagicLinkVerificationOutcome => {
      const outcome = classifyVerificationError(error);
      if (!outcome.ok && outcome.kind !== "network") {
        pendingToken = null;
      }
      return outcome;
    });

  cachedVerification = { token, promise };
  return promise;
}

export function clearMagicLinkMemory(): void {
  pendingToken = null;
  cachedVerification = null;
}

export async function checkExistingSession(): Promise<{
  authenticated: boolean;
  networkError: boolean;
}> {
  if (sessionCheckPromise) return sessionCheckPromise;

  const promise = me()
    .then(() => ({ authenticated: true, networkError: false }))
    .catch((error: unknown) => ({
      authenticated: false,
      networkError: error instanceof AuthApiError && error.status === 0,
    }));

  sessionCheckPromise = promise;
  try {
    return await promise;
  } finally {
    if (sessionCheckPromise === promise) {
      sessionCheckPromise = null;
    }
  }
}
