import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { CurrentUser } from '@/api/auth.api';
import {
  createProblemQuestions,
  getProblemSetDetail,
  type NewProblemQuestion,
} from '@/api/problem.api';
import { authQueryKeys } from '@/queries/auth/authQueryKeys';
import { problemQueryKeys } from '@/queries/problem/problemQueryKeys';

type AddAdminProblemQuestionsVariables = {
  userId: string;
  problemSetId: string;
  questions: NewProblemQuestion[];
};

/** 최신 문항의 마지막 순번부터 추가하고 해당 문제집과 목록의 캐시를 갱신한다. */
export function useAddAdminProblemQuestions() {
  const queryClient = useQueryClient();

  const isCurrentAdmin = (userId: string) => {
    const currentUser = queryClient.getQueryData<CurrentUser>(authQueryKeys.me());
    return currentUser?.account.userId === userId && currentUser.account.isAdmin === true;
  };

  return useMutation({
    mutationFn: async ({ userId, problemSetId, questions }: AddAdminProblemQuestionsVariables) => {
      if (!isCurrentAdmin(userId)) {
        throw new Error('관리자 로그인 정보를 다시 확인해 주세요.');
      }
      if (!problemSetId.trim() || questions.length === 0) {
        throw new Error('문제집과 추가할 문항을 확인해 주세요.');
      }

      const detail = await getProblemSetDetail({ problemSetId });
      if (!isCurrentAdmin(userId)) {
        throw new Error('관리자 로그인 정보를 다시 확인해 주세요.');
      }

      const lastOrder = detail.questions.reduce(
        (max, question) => Math.max(max, question.order),
        0,
      );
      return createProblemQuestions({
        problemSetId,
        questions: questions.map((question, index) => ({
          ...question,
          order: lastOrder + index + 1,
        })),
      });
    },
    retry: false,
    onSuccess: async (_, { userId, problemSetId }) => {
      if (!isCurrentAdmin(userId)) return;

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: problemQueryKeys.adminSets(userId) }),
        queryClient.invalidateQueries({ queryKey: problemQueryKeys.sets(userId) }),
        queryClient.invalidateQueries({ queryKey: problemQueryKeys.detail(userId, problemSetId) }),
        queryClient.invalidateQueries({ queryKey: problemQueryKeys.result(userId, problemSetId) }),
      ]);
    },
  });
}
