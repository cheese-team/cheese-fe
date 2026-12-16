import type { QueryClient } from '@tanstack/react-query';

import type { Memo } from '@/app/(app)/memo/_types/memo';

export type MemoSource = 'active' | 'deleted' | 'widget';

export const memoQueryKeys = {
  all: ['memo'] as const,
  data: (userId: string | undefined) => [...memoQueryKeys.all, 'data', userId] as const,
  list: (userId: string | undefined, source: MemoSource) =>
    [...memoQueryKeys.data(userId), source] as const,
};

const pendingRefreshes = new WeakMap<QueryClient, Map<string | undefined, Promise<void>>>();

/** 이전 조회가 취소돼도 편집 전환은 같은 사용자의 대체 조회까지 기다린다. */
export function refreshMemoLists(
  client: QueryClient,
  userId: string | undefined,
  changedMemo?: Memo,
) {
  const byUser = pendingRefreshes.get(client) ?? new Map<string | undefined, Promise<void>>();
  pendingRefreshes.set(client, byUser);

  const pending: Promise<void> = refetchMemoLists(client, userId, changedMemo).finally(() => {
    const latest = byUser.get(userId);
    if (latest !== pending) return latest;
    byUser.delete(userId);
  });
  byUser.set(userId, pending);
  return pending;
}

async function refetchMemoLists(
  client: QueryClient,
  userId: string | undefined,
  changedMemo?: Memo,
) {
  const queryKey = memoQueryKeys.data(userId);
  // 변경 전에 시작한 첫 조회가 갱신 요청으로 재사용되지 않도록 먼저 취소한다.
  await client.cancelQueries({ queryKey });
  // 재조회에 실패해도 저장 전 본문이 다시 열리지 않게 서버가 확정한 항목만 반영한다.
  if (changedMemo) {
    for (const source of ['active', 'widget'] as const) {
      client.setQueryData<Memo[]>(memoQueryKeys.list(userId, source), (memos) => {
        if (!memos?.some((memo) => memo.id === changedMemo.id)) return;
        return changedMemo.deleted
          ? memos.filter((memo) => memo.id !== changedMemo.id)
          : memos.map((memo) => (memo.id === changedMemo.id ? changedMemo : memo));
      });
    }
  }

  await Promise.all([
    client.resetQueries({ queryKey, type: 'inactive' }),
    client.invalidateQueries({ queryKey, type: 'active' }),
  ]);
}
