import 'server-only';
import { cache } from 'react';
import { getStartPageHref } from '@/lib/startPage';

export const getStartPageFromServer = cache(async (cookie: string) => {
  try {
    if (!process.env.API_BASE_URL) return '/dashboard';
    const response = await fetch(
      `${process.env.API_BASE_URL.replace(/\/$/, '')}/api/mypage/settings`,
      {
        headers: { Cookie: cookie, Accept: 'application/json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!response.ok) return '/dashboard';
    const data: unknown = await response.json();
    return getStartPageHref(
      data && typeof data === 'object' && 'startPage' in data ? data.startPage : undefined,
    );
  } catch {
    return '/dashboard';
  }
});
