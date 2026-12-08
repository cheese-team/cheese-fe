import { cookies } from 'next/headers';
import { getMeFromServer } from '@/api/auth.api';
import { ApiError } from '@/api/client';
import { isDemoEmail } from '@/api/demoAuth.server';

export async function GET() {
  const headers = { 'Cache-Control': 'no-store' };
  try {
    const user = await getMeFromServer((await cookies()).toString());
    return Response.json({ isDemo: isDemoEmail(user.account.email) }, { headers });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401)
      return Response.json({ message: '로그인이 필요합니다.' }, { status: 401, headers });
    return Response.json({ message: '체험 계정 확인에 실패했습니다.' }, { status: 502, headers });
  }
}
