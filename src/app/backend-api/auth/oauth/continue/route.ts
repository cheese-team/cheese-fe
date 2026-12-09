import { AUTH_SESSION_COOKIE } from '@/lib/authSession';
import type { NextRequest } from 'next/server';
import { continueOAuthFromServer } from '@/api/oauth.server';

export async function GET(request: NextRequest) {
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  let destination = new URL('/login', request.nextUrl.origin);
  const ticket = request.nextUrl.searchParams.get('ticket');
  if (ticket) {
    try {
      const upstream = await continueOAuthFromServer(ticket, request.headers.get('cookie') ?? '');
      const location = upstream.headers.get('location');
      if (upstream.status >= 300 && upstream.status < 400 && location) {
        const target = new URL(location, request.nextUrl.origin);
        // 백엔드의 기본 로그인 목적지만 교체한다. 가입 및 오류 리다이렉트는 유지한다.
        if (target.origin === request.nextUrl.origin) {
          if (target.pathname === '/dashboard' && !target.search && !target.hash) {
            target.pathname = '/auth/complete';
          }
          destination = target;
          headers.append(
            'Set-Cookie',
            AUTH_SESSION_COOKIE + '=' + crypto.randomUUID() + '; Path=/; SameSite=Lax',
          );
          upstream.headers.getSetCookie().forEach((cookie) => headers.append('Set-Cookie', cookie));
        }
      }
    } catch {
      // 핸드오프 티켓, 쿠키와 백엔드 응답은 노출하지 않는다.
    }
  }
  headers.set('Location', destination.href);
  return new Response(null, { status: 302, headers });
}
