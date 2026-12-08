import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { getMeFromServer } from '@/api/auth.api';
import { ApiError } from '@/api/client';
import { getStartPageFromServer } from '@/api/settings.server';

import { LandingPage } from './_components/landing/LandingPage';

export const metadata: Metadata = {
  title: '치즈 | 취업 준비를 한 곳에서',
  description:
    '일정 관리, 메모, 문제풀이부터 커뮤니티까지. 취업 준비에 필요한 모든 기능을 치즈에서 만나보세요.',
};

export default async function Home() {
  const cookieStore = await cookies();
  const cookie = cookieStore.toString();

  if (!cookie) {
    return <LandingPage />;
  }

  try {
    await getMeFromServer(cookie);
  } catch (error) {
    const isUnauthenticated = error instanceof ApiError && error.status === 401;
    const isServerError = error instanceof ApiError && error.status >= 500 && error.status < 600;
    // Node.js fetch의 네트워크 실패만 허용하고 설정·파싱 등의 오류는 전파한다.
    const isNetworkError = error instanceof TypeError && error.message === 'fetch failed';

    if (isUnauthenticated || isServerError || isNetworkError) {
      return <LandingPage />;
    }

    throw error;
  }

  redirect(await getStartPageFromServer(cookie));
}
