import { useQuery } from '@tanstack/react-query';

import { getMemos, getWidgetMemos } from '@/api/memo.api';

import { memoQueryKeys, type MemoSource } from './memoQueryKeys';

const WIDGET_MEMO_LIMIT = 5;

type UseMemosParams = {
  userId: string | undefined;
  source: MemoSource;
  enabled: boolean;
};

export function useMemos({ userId, source, enabled }: UseMemosParams) {
  return useQuery({
    queryKey: memoQueryKeys.list(userId, source),
    queryFn: ({ signal }) =>
      source === 'widget'
        ? getWidgetMemos({ limit: WIDGET_MEMO_LIMIT, signal })
        : getMemos({ deleted: source === 'deleted', signal }),
    enabled: Boolean(userId) && enabled,
  });
}
