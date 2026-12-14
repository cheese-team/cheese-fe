import type { UseQueryResult } from '@tanstack/react-query';
import type { CurrentUser } from '@/api/auth.api';

import type { ProblemQuestion, ProblemSetDetail } from '../_types/problemSolving';

type QueryState<T> = Pick<UseQueryResult<T>, 'data' | 'error' | 'isPending'>;

/** 문제 카드 표시와 풀이 세션 시작에 같은 조회 결과를 사용한다. */
export function resolveProblemQuestionState(
  userQuery: QueryState<CurrentUser>,
  detailQuery: QueryState<ProblemSetDetail>,
  questionQuery: QueryState<ProblemQuestion>,
) {
  const userId = userQuery.data?.account.userId;
  const detail = detailQuery.data;
  const question = questionQuery.data;
  const error = userQuery.error ?? detailQuery.error ?? questionQuery.error;

  if (
    !error &&
    (userQuery.isPending || (userId && (detailQuery.isPending || questionQuery.isPending)))
  ) {
    return { status: 'loading' } as const;
  }

  if (!userId || !detail || !question || error) {
    return {
      status: 'error',
      errorMessage: error instanceof Error ? error.message : '문제를 찾을 수 없습니다.',
    } as const;
  }

  const questionIndex = detail.questions.findIndex((item) => item.id === question.id);
  if (questionIndex < 0) {
    return { status: 'not-in-set' } as const;
  }

  return { status: 'ready', userId, detail, question, questionIndex } as const;
}
