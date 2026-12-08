import { cookies } from 'next/headers';
import { getMeFromServer } from '@/api/auth.api';
import { ApiError } from '@/api/client';
import { isDemoEmail } from '@/api/demoAuth.server';

import type { ReactNode } from 'react';

export default async function ResetPasswordLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  if (!cookieStore.get('cheese_access_token')?.value) return children;

  let isDemo = false;
  try {
    const user = await getMeFromServer(cookieStore.toString(), AbortSignal.timeout(10000));
    isDemo = isDemoEmail(user.account.email);
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 401)) throw error;
  }
  if (isDemo)
    return (
      <p className="p-6 text-center text-gray-700">
        공유 체험 계정은 비밀번호를 변경할 수 없습니다.
      </p>
    );
  return children;
}
