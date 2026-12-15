import type { QueryClient } from '@tanstack/react-query';

export type MemoSource = 'active' | 'deleted' | 'widget';

export const memoQueryKeys = {
  all: ['memo'] as const,
  data: (userId: string | undefined) => [...memoQueryKeys.all, 'data', userId] as const,
  list: (userId: string | undefined, source: MemoSource) =>
    [...memoQueryKeys.data(userId), source] as const,
};

/** 닫힌 위젯이나 휴지통을 다시 열 때 저장 전 내용으로 편집을 시작하지 않도록 한다. */
export async function refreshMemoLists(client: QueryClient, userId: string | undefined) {
  const queryKey = memoQueryKeys.data(userId);
  // 변경 전에 시작한 첫 조회가 갱신 요청으로 재사용되지 않도록 먼저 취소한다.
  await client.cancelQueries({ queryKey });
  await Promise.all([
    client.resetQueries({ queryKey, type: 'inactive' }),
    client.invalidateQueries({ queryKey, type: 'active' }),
  ]);
}
