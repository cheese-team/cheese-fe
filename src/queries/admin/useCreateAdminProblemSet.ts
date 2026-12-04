import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { CurrentUser } from '@/api/auth.api';
import { createProblemSet, type CreateProblemSetInput } from '@/api/problem.api';
import { authQueryKeys } from '@/queries/auth/authQueryKeys';
import { problemQueryKeys } from '@/queries/problem/problemQueryKeys';

type CreateAdminProblemSetVariables = {
  userId: string;
  input: CreateProblemSetInput;
};

/** 관리자 계정을 확인하고 등록 후 해당 계정의 문제집 목록을 갱신한다. */
export function useCreateAdminProblemSet() {
  const queryClient = useQueryClient();

  const isCurrentAdmin = (userId: string) => {
    const currentUser = queryClient.getQueryData<CurrentUser>(authQueryKeys.me());
    return currentUser?.account.userId === userId && currentUser.account.isAdmin === true;
  };

  return useMutation({
    mutationFn: ({ userId, input }: CreateAdminProblemSetVariables) => {
      if (!isCurrentAdmin(userId)) {
        throw new Error('관리자 로그인 정보를 다시 확인해 주세요.');
      }

      return createProblemSet(input);
    },
    retry: false,
    onSuccess: async (_, { userId }) => {
      if (!isCurrentAdmin(userId)) return;

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: problemQueryKeys.adminSets(userId) }),
        queryClient.invalidateQueries({ queryKey: problemQueryKeys.sets(userId) }),
      ]);
    },
  });
}
