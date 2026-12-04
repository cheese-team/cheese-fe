import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { CurrentUser } from '@/api/auth.api';
import { ApiError } from '@/api/client';
import { deleteProblemSet, type ApiProblemSetSummary } from '@/api/problem.api';
import type { ProblemSet } from '@/app/(app)/problem/_types/problem';
import { authQueryKeys } from '@/queries/auth/authQueryKeys';
import { problemQueryKeys } from '@/queries/problem/problemQueryKeys';

type DeleteAdminProblemSetVariables = {
  userId: string;
  problemSetId: string;
};

/** 삭제 확인 후 목록과 해당 문제집 캐시를 정리하며 이미 삭제된 대상도 반영한다. */
export function useDeleteAdminProblemSet() {
  const queryClient = useQueryClient();

  const isCurrentAdmin = (userId: string) => {
    const currentUser = queryClient.getQueryData<CurrentUser>(authQueryKeys.me());
    return currentUser?.account.userId === userId && currentUser.account.isAdmin === true;
  };

  return useMutation({
    mutationFn: async ({ userId, problemSetId }: DeleteAdminProblemSetVariables) => {
      if (!isCurrentAdmin(userId)) {
        throw new Error('관리자 로그인 정보를 다시 확인해 주세요.');
      }
      if (!problemSetId.trim()) {
        throw new Error('삭제할 문제집을 확인해 주세요.');
      }

      try {
        const response = await deleteProblemSet({ problemSetId });
        if (!response.success) throw new Error('문제집을 삭제하지 못했습니다. 다시 시도해 주세요.');
        return { alreadyDeleted: false };
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return { alreadyDeleted: true };
        throw error;
      }
    },
    retry: false,
    onSuccess: async (_, { userId, problemSetId }) => {
      if (!isCurrentAdmin(userId)) return;

      const adminListKey = problemQueryKeys.adminSets(userId);
      const listKey = problemQueryKeys.sets(userId);
      const setKey = problemQueryKeys.bySet(userId, problemSetId);

      await Promise.all([
        queryClient.cancelQueries({ queryKey: adminListKey, exact: true }),
        queryClient.cancelQueries({ queryKey: listKey, exact: true }),
        queryClient.cancelQueries({ queryKey: setKey }),
      ]);
      if (!isCurrentAdmin(userId)) return;

      queryClient.removeQueries({ queryKey: setKey });
      queryClient.setQueryData<ApiProblemSetSummary[]>(adminListKey, (previous) =>
        previous?.filter((problemSet) => problemSet.id !== problemSetId),
      );
      queryClient.setQueryData<ProblemSet[]>(listKey, (previous) =>
        previous?.filter((problemSet) => problemSet.id !== problemSetId),
      );

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminListKey, exact: true }),
        queryClient.invalidateQueries({ queryKey: listKey, exact: true }),
      ]);
    },
  });
}
