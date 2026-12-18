'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { useCurrentUser } from '@/queries/auth/useCurrentUser';
import {
  useSaveProblemAnswerMutation,
  useRetryProblemQuestionMutation,
  useSelfGradeProblemQuestionMutation,
  useSubmitProblemAnswerMutation,
} from '@/queries/problem/useProblemMutations';
import {
  useProblemQuestion,
  useProblemSetDetail,
  useProblemSetResult,
} from '@/queries/problem/useProblemQueries';

import { useProblemSolvingSession } from '../_contexts/ProblemSolvingSessionContext';
import type { ProblemAttempt, ProblemSolveStatus } from '../_types/problemSolving';
import { mapProblemAttempt } from '../_utils/mapProblemAttempt';
import {
  canRequestProblemResult,
  canViewProblemResult,
  getNextProblemQuestion,
  isProblemQuestionComplete,
  resolveResultQuestions,
} from '../_utils/problemNavigation';
import { resolveProblemAttempt } from '../_utils/resolveProblemAttempt';
import { resolveProblemQuestionState } from '../_utils/resolveProblemQuestionState';

type UseProblemQuestionControllerOptions = {
  problemSetId: string;
  questionId: string;
  isReviewMode?: boolean;
};

type AnswerSubmission = Pick<ProblemAttempt, 'answer' | 'selectedChoiceId'>;
type GradedStatus = Exclude<ProblemSolveStatus, 'pending'>;

export function useProblemQuestionController({
  problemSetId,
  questionId,
  isReviewMode: reviewRequested = false,
}: UseProblemQuestionControllerOptions) {
  const router = useRouter();
  const {
    totalElapsedSeconds,
    attempts,
    isHydrated,
    startQuestion,
    saveDraft,
    submitQuestion,
    gradeQuestion,
    pauseSession,
    finishSession,
    resetSession,
    resetQuestion,
  } = useProblemSolvingSession();

  const [isTocOpen, setIsTocOpen] = useState(false);
  const [isExitModalOpen, setIsExitModalOpen] = useState(false);
  const [isNavigating, startNavigation] = useTransition();
  const navigationPending = useRef(false);

  const currentUserQuery = useCurrentUser();
  const detailQuery = useProblemSetDetail({
    problemSetId,
    enabled: currentUserQuery.isSuccess,
  });
  const questionQuery = useProblemQuestion({
    problemSetId,
    questionId,
    enabled: currentUserQuery.isSuccess,
  });
  const saveAnswerMutation = useSaveProblemAnswerMutation();
  const submitAnswerMutation = useSubmitProblemAnswerMutation();
  const selfGradeMutation = useSelfGradeProblemQuestionMutation();
  const retryQuestionMutation = useRetryProblemQuestionMutation();
  const isBusy =
    isNavigating ||
    saveAnswerMutation.isPending ||
    submitAnswerMutation.isPending ||
    selfGradeMutation.isPending ||
    retryQuestionMutation.isPending;

  const state = resolveProblemQuestionState(currentUserQuery, detailQuery, questionQuery);
  const readyQuestion = state.status === 'ready' ? state.question : undefined;
  const isCurrentComplete = readyQuestion !== undefined && isProblemQuestionComplete(readyQuestion);
  const summaries = state.status === 'ready' ? state.detail.questions : [];
  const needsResultCheck =
    state.status === 'ready' &&
    isCurrentComplete &&
    (reviewRequested || state.questionIndex === summaries.length - 1) &&
    summaries.some((item) => item.status === undefined) &&
    canRequestProblemResult(summaries);
  const resultQuery = useProblemSetResult({ problemSetId, enabled: needsResultCheck });
  const result = needsResultCheck && resultQuery.isSuccess ? resultQuery.data : undefined;
  const questions = result ? resolveResultQuestions(summaries, result.questions) : summaries;
  const canViewResult =
    isCurrentComplete && canViewProblemResult(questions, result?.awaitingSelfGradeCount);
  const isReviewMode = reviewRequested && canViewResult;
  const waitingForResult = needsResultCheck && !result;
  const apiAttempt = useMemo(
    () => (readyQuestion ? mapProblemAttempt(readyQuestion) : undefined),
    [readyQuestion],
  );

  useEffect(() => {
    if (!readyQuestion || !isHydrated || isExitModalOpen || isBusy || waitingForResult) return;

    startQuestion(readyQuestion.id, { review: isReviewMode, initialAttempt: apiAttempt });
    return pauseSession;
  }, [
    readyQuestion,
    isHydrated,
    isExitModalOpen,
    isBusy,
    waitingForResult,
    startQuestion,
    isReviewMode,
    apiAttempt,
    pauseSession,
  ]);

  const handleReload = () => {
    if (currentUserQuery.error) {
      void currentUserQuery.refetch();
      return;
    }

    void Promise.all([detailQuery.refetch(), questionQuery.refetch()]);
  };

  if (state.status === 'error') {
    return { ...state, handleReload };
  }

  if (state.status !== 'ready') {
    return state;
  }

  if (waitingForResult) {
    if (resultQuery.error) {
      return {
        status: 'error',
        errorMessage: resultQuery.error.message,
        handleReload: () => void resultQuery.refetch(),
      } as const;
    }
    return { status: 'loading' } as const;
  }

  const { userId, detail, question, questionIndex } = state;
  const previousQuestion = detail.questions[questionIndex - 1];
  const nextQuestion = getNextProblemQuestion(questions, questionIndex);
  const isLastQuestion = !nextQuestion;
  const reviewQuery = isReviewMode ? '?from=result' : '';
  const resultHref = `/problem/${problemSetId}/result`;
  const nextHref = nextQuestion
    ? `/problem/${problemSetId}/questions/${nextQuestion.id}${reviewQuery}`
    : canViewResult
      ? resultHref
      : undefined;
  const canMoveNext = isCurrentComplete && Boolean(nextHref);
  const attempt = resolveProblemAttempt({
    serverAttempt: apiAttempt,
    sessionAttempt: attempts[question.id],
  });

  const handleNext = () => {
    if (isBusy || !canMoveNext || !nextHref) return;
    if (isLastQuestion) finishSession();
    router.push(nextHref);
  };

  const handleOpenToc = () => {
    if (!isBusy) setIsTocOpen(true);
  };

  const handleCloseToc = () => {
    setIsTocOpen(false);
  };

  const handleOpenExitModal = () => {
    if (isBusy) return;
    setIsTocOpen(false);
    setIsExitModalOpen(true);
  };

  const handleCloseExitModal = () => {
    if (isBusy) return;
    setIsExitModalOpen(false);
  };

  const handleHeaderBack = () => {
    if (isBusy) return;
    if (isReviewMode) {
      pauseSession();
      router.push(resultHref);
      return;
    }

    handleOpenExitModal();
  };

  const handleSaveAndNavigate = async (href: string) => {
    if (isBusy || navigationPending.current) return;
    if (href === resultHref && !canViewResult) return;
    if (href === `/problem/${problemSetId}/questions/${question.id}${reviewQuery}`) {
      handleCloseToc();
      return;
    }
    navigationPending.current = true;

    try {
      if (!attempt.submitted && !isReviewMode) {
        await saveAnswerMutation.mutateAsync({
          userId,
          problemSetId,
          questionId: question.id,
          answer: {
            answer: question.type === 'shortAnswer' ? attempt.answer : undefined,
            selectedChoiceId:
              question.type === 'multipleChoice' ? attempt.selectedChoiceId : undefined,
            elapsedSeconds: attempt.elapsedSeconds,
          },
        });
      }

      setIsTocOpen(false);
      startNavigation(() => router.push(href));
    } catch (saveError) {
      window.alert(
        saveError instanceof Error
          ? saveError.message
          : '진행도를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.',
      );
    } finally {
      navigationPending.current = false;
    }
  };

  const handleSaveAndExit = () => {
    void handleSaveAndNavigate(`/problem/${problemSetId}`);
  };

  const handleExitWithoutSave = () => {
    if (isBusy) return;
    resetSession();
    router.push(`/problem/${problemSetId}`);
  };

  const handleDraftChange = (draft: Partial<AnswerSubmission>) => {
    saveDraft(question.id, draft);
  };

  const handleSubmitAnswer = async (submission: AnswerSubmission) => {
    const submittedQuestion = await submitAnswerMutation.mutateAsync({
      userId,
      problemSetId,
      questionId: question.id,
      answer: {
        answer: question.type === 'shortAnswer' ? submission.answer : undefined,
        selectedChoiceId:
          question.type === 'multipleChoice' ? submission.selectedChoiceId : undefined,
        elapsedSeconds: attempt.elapsedSeconds,
      },
    });

    const status =
      submittedQuestion.status === 'correct'
        ? 'correct'
        : submittedQuestion.status === 'incorrect'
          ? 'incorrect'
          : null;
    const submittedAnswer = {
      answer: submittedQuestion.myAnswer?.answer ?? submission.answer,
      selectedChoiceId: submittedQuestion.myAnswer?.selectedChoiceId ?? submission.selectedChoiceId,
    };

    if (
      submittedQuestion.gradingMode === 'self' &&
      submittedQuestion.status === 'awaitingSelfGrade'
    ) {
      submitQuestion(question.id, { ...submittedAnswer, status: 'pending' });
      return;
    }

    if (!status) {
      throw new Error('채점 결과를 확인할 수 없습니다.');
    }

    submitQuestion(question.id, { ...submittedAnswer, status });
  };

  const handleSelfCheck = async (status: GradedStatus) => {
    const gradedQuestion = await selfGradeMutation.mutateAsync({
      userId,
      problemSetId,
      questionId: question.id,
      status: status === 'correct' ? 'correct' : 'wrong',
    });
    if (gradedQuestion.status !== 'correct' && gradedQuestion.status !== 'incorrect') {
      throw new Error('채점 결과를 확인할 수 없습니다.');
    }
    gradeQuestion(question.id, gradedQuestion.status);
  };

  const handleRetry = async () => {
    await retryQuestionMutation.mutateAsync({
      userId,
      problemSetId,
      questionId: question.id,
    });
    resetQuestion(question.id);
    if (isReviewMode) {
      router.replace(`/problem/${problemSetId}/questions/${question.id}`);
    }
  };

  return {
    status: 'ready',
    question,
    questions,
    attempt,
    totalElapsedSeconds,
    completedCount: detail.summary.solvedCount,
    isHydrated,
    isBusy,
    isSubmitting: submitAnswerMutation.isPending,
    isRetrying: retryQuestionMutation.isPending,
    isLastQuestion,
    canMoveNext,
    isReviewMode,
    isTocOpen,
    isExitModalOpen,
    reviewQuery,
    backHref: isReviewMode ? resultHref : `/problem/${problemSetId}`,
    previousHref: previousQuestion
      ? `/problem/${problemSetId}/questions/${previousQuestion.id}${reviewQuery}`
      : undefined,
    nextHref,
    handleNext,
    handleOpenToc,
    handleCloseToc,
    handleOpenExitModal,
    handleCloseExitModal,
    handleHeaderBack,
    handleSaveAndNavigate,
    handleSaveAndExit,
    handleExitWithoutSave,
    handleDraftChange,
    handleSubmitAnswer,
    handleSelfCheck,
    handleRetry,
  } as const;
}
