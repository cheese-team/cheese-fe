import { useQuery } from '@tanstack/react-query';

import { ApiError } from '@/api/client';
import { getProblemSets } from '@/api/problem.api';
import { problemQueryKeys } from '@/queries/problem/problemQueryKeys';

/** 관리자 목록에는 서버의 분류와 문항 수를 그대로 사용한다. */
export function useAdminProblemSets({ userId, enabled }: { userId?: string; enabled: boolean }) {
  return useQuery({
    queryKey: problemQueryKeys.adminSets(userId ?? ''),
    queryFn: ({ signal }) => getProblemSets({ signal }),
    enabled: enabled && Boolean(userId),
    retry: (failureCount, error) => {
      if (error instanceof ApiError && [401, 403, 404].includes(error.status)) return false;
      if (error.name === 'AbortError') return false;
      return failureCount < 1;
    },
  });
}
