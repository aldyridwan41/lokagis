const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api";

type RegisterPayload = {
  fullName: string;
  email: string;
  password: string;
};

type LoginPayload = {
  email: string;
  password: string;
};

export type BusinessProfile = {
  namaUsaha: string;
  alamatUsaha: string;
  kecamatanUsaha: string;
  belumMemilikiLokasi: boolean;
};

export type AuthenticatedUser = {
  id: string;
  fullName: string;
  email: string;
  plan: string;
  hasCompletedBusinessProfile: boolean;
  businessProfile: BusinessProfile | null;
  createdAt?: string;
};

type PublicUser = AuthenticatedUser;

export type RegisterResponse = {
  requiresEmailVerification: true;
  email: string;
};

export type LoginResponse =
  | {
      user: PublicUser;
    }
  | {
      requiresEmailVerification: true;
      email: string;
    };

export type VerifyMagicLinkResponse = {
  user: PublicUser;
};

export type ResendVerificationResponse = {
  success: true;
  message: string;
};

export type ForgotPasswordResponse = {
  message: string;
};

export function getGoogleAuthUrl(mode: "login" | "register"): string {
  return `${BASE_URL}/auth/google?mode=${mode}`;
}

type MeResponse = {
  authenticated: true;
  user: AuthenticatedUser;
};

export type BusinessProfileResponse = {
  hasCompletedBusinessProfile: boolean;
  profile: BusinessProfile | null;
};

type LogoutResponse = {
  success: true;
  message: string;
};

export class AuthApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "AuthApiError";
    this.status = status;
    this.code = code;
  }
}

async function request(input: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(`${BASE_URL}${input}`, {
      ...init,
      credentials: "include",
    });
  } catch {
    throw new AuthApiError(
      "Server API belum dapat dihubungi. Pastikan backend berjalan pada port 4000.",
      0,
    );
  }
}

async function parseErrorResponse(
  res: Response,
  fallbackMessage: string,
): Promise<{ message: string; code?: string }> {
  try {
    const data = (await res.json()) as {
      message?: string | string[];
      code?: string;
    };
    const message = Array.isArray(data.message)
      ? data.message.join(", ")
      : data.message;

    if (message) {
      return {
        message,
        code: typeof data.code === "string" ? data.code : undefined,
      };
    }
  } catch {
    // fall through to status-based fallback
  }

  if (res.status === 502 || res.status === 503 || res.status === 504) {
    return {
      message:
        "Server API (port 4000) belum berjalan atau tidak dapat dihubungi.",
    };
  }

  return { message: fallbackMessage };
}

async function fail(res: Response, fallbackMessage: string): Promise<never> {
  const { message, code } = await parseErrorResponse(res, fallbackMessage);
  throw new AuthApiError(message, res.status, code);
}

export async function register(
  payload: RegisterPayload,
): Promise<RegisterResponse> {
  const res = await request("/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    await fail(res, "Gagal mendaftarkan akun");
  }

  return res.json();
}

export async function login(payload: LoginPayload): Promise<LoginResponse> {
  const res = await request("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    await fail(res, "Login gagal");
  }

  return res.json();
}

export async function verifyMagicLink(
  token: string,
): Promise<VerifyMagicLinkResponse> {
  const res = await request("/auth/verify-magic-link", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });

  if (!res.ok) {
    await fail(res, "Verifikasi email gagal");
  }

  return res.json();
}

export async function resendVerification(
  email: string,
): Promise<ResendVerificationResponse> {
  const res = await request("/auth/resend-verification", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });

  if (!res.ok) {
    await fail(res, "Gagal mengirim ulang tautan verifikasi");
  }

  return res.json();
}

export async function me(): Promise<MeResponse> {
  const res = await request("/auth/me", {
    method: "GET",
  });

  if (!res.ok) {
    await fail(res, "Gagal memeriksa sesi");
  }

  return res.json();
}

export async function getBusinessProfile(): Promise<BusinessProfileResponse> {
  const res = await request("/auth/profile", {
    method: "GET",
  });

  if (!res.ok) {
    await fail(res, "Gagal memuat profil usaha");
  }

  return res.json();
}

export async function updateBusinessProfile(
  payload: BusinessProfile,
): Promise<BusinessProfileResponse> {
  const res = await request("/auth/profile", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    await fail(res, "Gagal menyimpan profil usaha");
  }

  return res.json();
}

export async function logout(): Promise<LogoutResponse> {
  const res = await request("/auth/logout", {
    method: "POST",
  });

  if (!res.ok) {
    await fail(res, "Gagal logout");
  }

  return res.json();
}

export async function forgotPassword(
  email: string,
): Promise<ForgotPasswordResponse> {
  const res = await request("/auth/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });

  if (!res.ok) {
    await fail(res, "Permintaan reset gagal");
  }

  return res.json();
}

export async function resetPassword(
  token: string,
  password: string,
): Promise<{ success: true; message: string }> {
  const res = await request("/auth/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, password }),
  });

  if (!res.ok) {
    await fail(res, "Reset kata sandi gagal");
  }

  return res.json();
}
