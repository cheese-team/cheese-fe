import 'server-only';

export async function continueOAuthFromServer(ticket: string, cookie: string) {
  const baseUrl = process.env.API_BASE_URL;
  if (!baseUrl) throw new Error('OAuth 서버 설정이 없습니다.');
  const url = new URL(`${baseUrl.replace(/\/$/, '')}/api/auth/oauth/continue`);
  url.searchParams.set('ticket', ticket);
  return fetch(url, {
    headers: { Cookie: cookie },
    redirect: 'manual',
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  });
}
