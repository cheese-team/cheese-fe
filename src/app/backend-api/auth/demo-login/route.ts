import type { NextRequest } from 'next/server';
import { isDemoEnabled, loginDemoFromServer } from '@/api/demoAuth.server';

export async function POST(request: NextRequest) {
  const headers = { 'Cache-Control': 'no-store' };
  const fail = (status: number) =>
    Response.json(
      { message: '체험 로그인을 이용할 수 없습니다. 잠시 후 다시 시도해 주세요.' },
      { status, headers },
    );
  if (
    request.headers.get('origin') !== request.nextUrl.origin ||
    ![null, 'same-origin'].includes(request.headers.get('sec-fetch-site'))
  )
    return fail(403);
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json')
    return fail(415);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400);
  }
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    !('profileType' in body) ||
    (body.profileType !== 'personal' && body.profileType !== 'company') ||
    Object.keys(body).length !== 1
  )
    return fail(400);
  if (!isDemoEnabled(body.profileType)) return fail(503);
  try {
    const upstream = await loginDemoFromServer(body.profileType);
    const cookies = upstream.headers.getSetCookie();
    if (!upstream.ok || !cookies.length) return fail(502);
    const responseHeaders = new Headers(headers);
    cookies.forEach((cookie) => responseHeaders.append('Set-Cookie', cookie));
    return Response.json({ success: true }, { headers: responseHeaders });
  } catch {
    return fail(502);
  }
}
