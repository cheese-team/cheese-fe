import { hashKey, type QueryClient, type QueryKey } from '@tanstack/react-query';

import type { CurrentUser } from '@/api/auth.api';

const deniedClients = new WeakSet<QueryClient>();

function isAccessDenied(error: unknown) {
  return (
    error instanceof Error && 'status' in error && (error.status === 401 || error.status === 403)
  );
}

/** 인증 거부 이후 네트워크 오류가 기존 오류를 덮어써도 재인증 전까지 이전 계정을 차단한다. */
export function trackUserAccess(client: QueryClient, userKey: QueryKey) {
  const userHash = hashKey(userKey);
  return client.getQueryCache().subscribe((event) => {
    if (event.query.queryHash !== userHash) return;

    // 재로그인 시 clear 후 서버 데이터가 복원되면 success 없이 새 쿼리가 추가된다.
    const action = event.type === 'updated' ? event.action : undefined;
    if (event.type === 'removed' || action?.type === 'success') {
      deniedClients.delete(client);
    } else if (action?.type === 'error' && isAccessDenied(action.error)) {
      deniedClients.add(client);
    }
  });
}

export function getCachedUserId(client: QueryClient, userKey: QueryKey) {
  const user = client.getQueryState<CurrentUser>(userKey);
  if (deniedClients.has(client) || isAccessDenied(user?.error)) return undefined;

  return user?.data?.account.userId;
}
