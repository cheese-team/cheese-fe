import type { QueryClient } from '@tanstack/react-query';

export type MemoSource = 'active' | 'deleted' | 'widget';

export const memoQueryKeys = {
  all: ['memo'] as const,
  data: (userId: string | undefined) => [...memoQueryKeys.all, 'data', userId] as const,
  list: (userId: string | undefined, source: MemoSource) =>
    [...memoQueryKeys.data(userId), source] as const,
};

const pendingRefreshes = new WeakMap<QueryClient, Map<string | undefined, Promise<void>>>();

/** 이전 조회가 취소돼도 편집 전환은 같은 사용자의 대체 조회까지 기다린다. */
export function refreshMemoLists(client: QueryClient, userId: string | undefined) {
  const byUser = pendingRefreshes.get(client) ?? new Map<string | undefined, Promise<void>>();
  pendingRefreshes.set(client, byUser);

  const pending: Promise<void> = refetchMemoLists(client, userId).finally(() => {
    const latest = byUser.get(userId);
    if (latest !== pending) return latest;
    byUser.delete(userId);
  });
  byUser.set(userId, pending);
  return pending;
}

async function refetchMemoLists(client: QueryClient, userId: string | undefined) {
  const queryKey = memoQueryKeys.data(userId);
  // 변경 전에 시작한 첫 조회가 갱신 요청으로 재사용되지 않도록 먼저 취소한다.
  await client.cancelQueries({ queryKey });
  await Promise.all([
    client.resetQueries({ queryKey, type: 'inactive' }),
    client.invalidateQueries({ queryKey, type: 'active' }),
  ]);
}
