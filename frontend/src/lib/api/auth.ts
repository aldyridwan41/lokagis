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

export type VerifyEmailResponse = {
  user: PublicUser;
};

export type ResendOtpResponse = {
  success: true;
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

type ForgotPasswordResponse = {
  message: string;
  resetToken?: string;
  development?: boolean;
};

export class AuthApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AuthApiError";
    this.status = status;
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

async function parseErrorResponse(res: Response, fallbackMessage: string) {
  try {
    const data = (await res.json()) as { message?: string | string[] };
    const message = Array.isArray(data.message)
      ? data.message.join(", ")
      : data.message;

    if (message) return message;
  } catch {
    // fall through to status-based fallback
  }

  if (res.status === 502 || res.status === 503 || res.status === 504) {
    return "Server API (port 4000) belum berjalan atau tidak dapat dihubungi.";
  }

  return fallbackMessage;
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
    const message = await parseErrorResponse(res, "Gagal mendaftarkan akun");
    throw new AuthApiError(message, res.status);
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
    const message = await parseErrorResponse(res, "Login gagal");
    throw new AuthApiError(message, res.status);
  }

  return res.json();
}

export async function verifyEmail(payload: {
  email: string;
  otp: string;
}): Promise<VerifyEmailResponse> {
  const res = await request("/auth/verify-email", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const message = await parseErrorResponse(res, "Verifikasi email gagal");
    throw new AuthApiError(message, res.status);
  }

  return res.json();
}

export async function resendOtp(email: string): Promise<ResendOtpResponse> {
  const res = await request("/auth/resend-otp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });

  if (!res.ok) {
    const message = await parseErrorResponse(res, "Gagal mengirim ulang kode");
    throw new AuthApiError(message, res.status);
  }

  return res.json();
}

export async function me(): Promise<MeResponse> {
  const res = await request("/auth/me", {
    method: "GET",
  });

  if (!res.ok) {
    const message = await parseErrorResponse(res, "Gagal memeriksa sesi");
    throw new AuthApiError(message, res.status);
  }

  return res.json();
}

export async function getBusinessProfile(): Promise<BusinessProfileResponse> {
  const res = await request("/auth/profile", {
    method: "GET",
  });

  if (!res.ok) {
    const message = await parseErrorResponse(res, "Gagal memuat profil usaha");
    throw new AuthApiError(message, res.status);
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
    const message = await parseErrorResponse(res, "Gagal menyimpan profil usaha");
    throw new AuthApiError(message, res.status);
  }

  return res.json();
}

export async function logout(): Promise<LogoutResponse> {
  const res = await request("/auth/logout", {
    method: "POST",
  });

  if (!res.ok) {
    const message = await parseErrorResponse(res, "Gagal logout");
    throw new AuthApiError(message, res.status);
  }

  return res.json();
}

export async function forgotPassword(email: string): Promise<ForgotPasswordResponse> {
  const res = await request("/auth/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });

  if (!res.ok) {
    const message = await parseErrorResponse(res, "Permintaan reset gagal");
    throw new AuthApiError(message, res.status);
  }

  return res.json();
}

export async function resetPassword(token: string, password: string) {
  const res = await request("/auth/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, password }),
  });

  if (!res.ok) {
    const message = await parseErrorResponse(res, "Reset kata sandi gagal");
    throw new AuthApiError(message, res.status);
  }

  return res.json() as Promise<{ success: true; message: string }>;
}
