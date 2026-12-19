import type { ProblemQuestion, ProblemQuestionListItem } from '../_types/problemSolving';

export function isProblemQuestionComplete({ status }: Pick<ProblemQuestion, 'status'>) {
  return status === 'correct' || status === 'incorrect' || status === 'skipped';
}

/** 상세에서 생략된 상태는 결과 응답으로 확인하고, 명시된 미완료 문항은 먼저 풀도록 한다. */
export function canRequestProblemResult(questions: readonly ProblemQuestionListItem[]) {
  return (
    questions.length > 0 &&
    questions.every((item) => item.status === undefined || isProblemQuestionComplete(item))
  );
}

/** 결과의 정렬 순서와 무관하게 상세 목차의 각 문항에 채점 상태만 반영한다. */
export function resolveResultQuestions(
  questions: readonly ProblemQuestionListItem[],
  results: readonly ProblemQuestionListItem[],
) {
  const statuses = new Map(results.map(({ id, status }) => [id, status]));
  return questions.map((item) => ({ ...item, status: statuses.get(item.id) }));
}

/** 문항별 상태를 기준으로 판단해 제출 후 자가채점 대기 중인 답안을 구분한다. */
export function canViewProblemResult(
  questions: readonly ProblemQuestionListItem[],
  awaitingSelfGradeCount = 0,
) {
  return (
    awaitingSelfGradeCount === 0 &&
    questions.length > 0 &&
    questions.every(isProblemQuestionComplete)
  );
}

export function getNextProblemQuestion(
  questions: readonly ProblemQuestionListItem[],
  currentIndex: number,
) {
  return (
    questions.at(currentIndex + 1) ??
    questions.find((item, index) => index !== currentIndex && !isProblemQuestionComplete(item))
  );
}
