import 'server-only';

import { getMeFromServer } from './auth.api';
import { ApiError } from './client';
import { isDemoEmail } from './demoAuth.server';

export async function forwardAccountRequest(request: Request, path: string, guard = false) {
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  try {
    const cookie = request.headers.get('cookie') ?? '';
    const isPasswordReset = path === 'password-reset';
    const body = request.method === 'PATCH' ? await request.text() : undefined;
    if (guard) {
      // 검증과 변경에 같은 쿠키 스냅샷을 사용해 탭 전환 사이의 경쟁을 막는다.
      const hasSession = cookie
        .split(';')
        .some((value) => value.trim().startsWith('cheese_access_token='));
      if (!isPasswordReset || hasSession) {
        try {
          const user = await getMeFromServer(cookie, AbortSignal.timeout(10000));
          if (isDemoEmail(user.account.email)) {
            throw new ApiError('공유 체험 계정은 탈퇴 및 비밀번호 변경을 이용할 수 없습니다.', 403);
          }
        } catch (error) {
          // 재설정은 만료된 인증 쿠키가 있어도 이메일 검증을 계속 진행한다.
          if (!(isPasswordReset && error instanceof ApiError && error.status === 401)) {
            throw error;
          }
        }
      }
      if (isPasswordReset) {
        const data: unknown = JSON.parse(body ?? '{}');
        if (
          !data ||
          typeof data !== 'object' ||
          !('email' in data) ||
          typeof data.email !== 'string'
        ) {
          throw new ApiError('이메일을 확인해 주세요.', 400);
        }
        if (isDemoEmail(data.email)) {
          throw new ApiError('공유 체험 계정의 비밀번호는 변경할 수 없습니다.', 403);
        }
      }
    }
    const baseUrl = process.env.API_BASE_URL;
    if (!baseUrl) throw new Error('API 서버 설정이 없습니다.');
    const upstream = await fetch(`${baseUrl.replace(/\/$/, '')}/api/auth/${path}`, {
      method: request.method,
      headers: { Cookie: cookie, Accept: 'application/json', 'Content-Type': 'application/json' },
      body,
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(10000),
    });
    const contentType = upstream.headers.get('content-type');
    if (contentType) headers.set('Content-Type', contentType);
    upstream.headers.getSetCookie().forEach((value) => headers.append('Set-Cookie', value));
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch (error) {
    return Response.json(
      {
        message:
          error instanceof ApiError
            ? error.message
            : '계정 확인에 실패했습니다. 다시 시도해 주세요.',
      },
      { status: error instanceof ApiError ? error.status : 502, headers },
    );
  }
}
