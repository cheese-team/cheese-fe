import { cache } from 'react';

import { apiClient, ApiError } from './client';

import type { ProfileType } from '@/types/profile';

export type LoginRequest = {
  email: string;
  password: string;
};

export function getDemoStatus(signal?: AbortSignal) {
  return apiClient<{ isDemo: boolean }>('/backend-api/auth/demo-status', {
    signal,
    cache: 'no-store',
  });
}
export function loginDemo(data: { profileType: ProfileType }) {
  return apiClient<{ success: boolean }>('/backend-api/auth/demo-login', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export type AuthUser = {
  id: string;
  email: string;
  profileType: ProfileType;
  nickname?: string;
  companyName?: string;
};

export type CurrentUser = {
  account: {
    userId: string;
    email: string;
    profileType: ProfileType;
    isAdmin: boolean;
  };
  profile: {
    profileType: ProfileType;
    displayName: string;
    profileImageUrl: string;
  };
};

export function login(data: LoginRequest) {
  return apiClient<AuthUser>('/backend-api/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function getMe() {
  return apiClient<CurrentUser>('/backend-api/auth/me', {
    method: 'GET',
    cache: 'no-store',
  });
}

export async function getMeFromServer(cookie: string, signal?: AbortSignal) {
  const apiBaseUrl = process.env.API_BASE_URL;

  if (!apiBaseUrl) {
    throw new Error('API_BASE_URL이 설정되지 않았습니다.');
  }

  const response = await fetch(`${apiBaseUrl}/api/auth/me`, {
    method: 'GET',
    cache: 'no-store',
    signal,
    headers: {
      Accept: 'application/json',
      Cookie: cookie,
    },
  });

  if (!response.ok) {
    throw new ApiError('사용자 인증에 실패했습니다.', response.status);
  }

  return (await response.json()) as CurrentUser;
}

export const getCachedMeFromServer = cache(async (cookie: string) => {
  return getMeFromServer(cookie);
});

export type LogoutResponse = {
  success: boolean;
};

export function logout() {
  return apiClient<LogoutResponse>('/backend-api/auth/logout', {
    method: 'POST',
  });
}

export type SignupRequest = {
  email: string;
  password: string;
  passwordConfirmation: string;
  termsAgreed: boolean;
} & (
  | { profileType: 'personal'; nickname: string; companyName?: never }
  | { profileType: 'company'; companyName: string; nickname?: never }
);

export function signup(data: SignupRequest) {
  return apiClient<AuthUser>('/backend-api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export type EmailVerificationPurpose = 'signup' | 'password-reset' | 'contact-change';

export type SendEmailCodeRequest = {
  email: string;
  purpose: EmailVerificationPurpose;
};

export type SendEmailCodeResponse = {
  success: boolean;
  expiresInSeconds: number;
};

export function sendEmailCode(data: SendEmailCodeRequest) {
  return apiClient<SendEmailCodeResponse>('/backend-api/auth/email/send-code', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export type VerifyEmailCodeRequest = {
  email: string;
  code: string;
};

export type VerifyEmailCodeResponse = {
  verified: boolean;
};

export function verifyEmailCode(data: VerifyEmailCodeRequest) {
  return apiClient<VerifyEmailCodeResponse>('/backend-api/auth/email/verify-code', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export type CheckNicknameResponse = {
  available: boolean;
};

export function checkNickname(nickname: string) {
  return apiClient<CheckNicknameResponse>('/backend-api/auth/check-nickname', {
    method: 'GET',
    cache: 'no-store',
    query: {
      nickname,
    },
  });
}

export type ResetPasswordRequest = {
  email: string;
  newPassword: string;
  newPasswordConfirmation: string;
};

export type ResetPasswordResponse = {
  success: boolean;
};

export function resetPassword(data: ResetPasswordRequest) {
  return apiClient<ResetPasswordResponse>('/backend-api/auth/password-reset', {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export type DeleteMeResponse = {
  success: boolean;
};

export function deleteMe() {
  return apiClient<DeleteMeResponse>('/backend-api/auth/me', {
    method: 'DELETE',
  });
}

/* ================================
     Social Login / Signup
   ================================ */

export type OAuthProvider = 'google' | 'kakao';

export type OAuthSignupSession = {
  provider: OAuthProvider;
  email: string | null;
  emailRequired: boolean;
};

export type OAuthSignupRequest = {
  profileType: ProfileType;
  nickname?: string;
  companyName?: string;
  termsAgreed: boolean;
  email?: string;
};

export type OAuthSignupResponse = {
  id: string;
  nickname: string | null;
  email: string;
  profileType: ProfileType;
  companyName: string | null;
};

/** OAuth 회원가입 세션 조회 */
export async function getOAuthSignupSession(): Promise<OAuthSignupSession> {
  return apiClient<OAuthSignupSession>('/backend-api/auth/oauth/signup', {
    method: 'GET',
  });
}

/** OAuth 회원가입 완료 */
export async function signupWithOAuth(data: OAuthSignupRequest): Promise<OAuthSignupResponse> {
  return apiClient<OAuthSignupResponse>('/backend-api/auth/oauth/signup', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}
