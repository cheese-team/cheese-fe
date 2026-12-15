import type { ProblemQuestion, ProblemQuestionListItem } from '../_types/problemSolving';

export function isProblemQuestionComplete({ status }: Pick<ProblemQuestion, 'status'>) {
  return status === 'correct' || status === 'incorrect' || status === 'skipped';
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
