import { apiClient } from './client';

export type ApiProblemStatus = 'notStarted' | 'correct' | 'wrong' | 'skipped' | 'awaitingSelfGrade';

export type ApiProblemGradingMode = 'auto' | 'self';

export type ApiProblemAnswer = {
  choiceId?: string;
  text?: string;
};

export type ApiProblemSetSummary = {
  id: string;
  title: string;
  description?: string;
  category: string;
  subCategory: string;
  thumbnailUrl?: string;
  totalQuestionCount: number;
  solvedQuestionCount: number;
  correctQuestionCount: number;
  lastSolvedAt?: string;
  createdAt: string;
};

export type CreateProblemSetInput = {
  title: string;
  category: string;
  subCategory: string;
  description?: string;
  thumbnailFileId?: string;
};

export type ApiCreatedProblemSet = CreateProblemSetInput & {
  id: string;
  questionCount: number;
};

export type CreateProblemQuestionInput = {
  order: number;
  title: string;
  type: 'multipleChoice' | 'shortAnswer';
  gradingMode: ApiProblemGradingMode;
  question: string;
  description?: string;
  hint?: string;
  explanation?: string;
  correctAnswer?: string;
  choices?: { content: string; isCorrect: boolean }[];
};

export type NewProblemQuestion = Omit<CreateProblemQuestionInput, 'order'>;

export type ApiCreatedProblemQuestions = {
  problemSetId: string;
  createdCount: number;
  questionIds: string[];
};

export type ApiProblemQuestionSummary = {
  id: string;
  order: number;
  title: string;
  type: 'multipleChoice' | 'shortAnswer';
  status?: ApiProblemStatus;
};

export type ApiProblemSetDetail = ApiProblemSetSummary & {
  questions: ApiProblemQuestionSummary[];
};

export type ApiProblemChoice = {
  id: string;
  text: string;
};

export type ApiProblemQuestion = {
  id: string;
  problemSetId: string;
  order: number;
  title: string;
  type: 'multipleChoice' | 'shortAnswer';
  gradingMode: ApiProblemGradingMode;
  question: string;
  description?: string;
  hint?: string;
  choices?: ApiProblemChoice[];
  myAnswer?: ApiProblemAnswer;
  status?: ApiProblemStatus;
  elapsedSeconds?: number;
  correctAnswer?: ApiProblemAnswer;
  explanation?: string;
};

export type ApiProblemResultQuestion = {
  questionId: string;
  order: number;
  title: string;
  type: 'multipleChoice' | 'shortAnswer';
  gradingMode: ApiProblemGradingMode;
  status: ApiProblemStatus;
  elapsedSeconds?: number;
  myAnswer?: ApiProblemAnswer;
  correctAnswer?: ApiProblemAnswer;
  explanation?: string;
};

export type ApiProblemSetResult = {
  problemSetId: string;
  title: string;
  totalQuestionCount: number;
  solvedQuestionCount: number;
  correctQuestionCount: number;
  wrongQuestionCount: number;
  skippedQuestionCount: number;
  awaitingSelfGradeCount: number;
  accuracy: number;
  totalElapsedSeconds: number;
  completedAt?: string;
  questions: ApiProblemResultQuestion[];
};

export type SaveProblemAnswer = {
  selectedChoiceId?: string;
  answer?: string;
  elapsedSeconds: number;
};

export type ApiProblemQuestionRetry = {
  problemSetId: string;
  questionId: string;
  status: 'notStarted';
  myAnswer?: ApiProblemAnswer | null;
  elapsedSeconds: number;
  message: string;
};

type ProblemRequest = {
  signal?: AbortSignal;
};

type ProblemSetRequest = ProblemRequest & {
  problemSetId: string;
};

type ProblemQuestionRequest = ProblemSetRequest & {
  questionId: string;
};

type ProblemAnswerRequest = ProblemQuestionRequest & {
  answer: SaveProblemAnswer;
};

function toSaveAnswerBody(answer: SaveProblemAnswer) {
  return {
    choiceId: answer.selectedChoiceId,
    text: answer.answer,
    elapsedSeconds: answer.elapsedSeconds,
  };
}

export function getProblemSets({ signal }: ProblemRequest = {}) {
  return apiClient<ApiProblemSetSummary[]>('/backend-api/problem-sets', {
    method: 'GET',
    signal,
    cache: 'no-store',
  });
}

/** 관리자 권한으로 문제집의 기본 정보를 등록한다. */
export function createProblemSet(input: CreateProblemSetInput) {
  return apiClient<ApiCreatedProblemSet>('/backend-api/problem-sets', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

/** 관리자 권한으로 선택한 문제집을 삭제한다. */
export function deleteProblemSet({ problemSetId }: { problemSetId: string }) {
  return apiClient<{ success: boolean }>(
    `/backend-api/problem-sets/${encodeURIComponent(problemSetId)}`,
    { method: 'DELETE' },
  );
}

/** 관리자 권한으로 문제집에 하나 이상의 문항을 등록한다. */
export function createProblemQuestions({
  problemSetId,
  questions,
}: {
  problemSetId: string;
  questions: CreateProblemQuestionInput[];
}) {
  return apiClient<ApiCreatedProblemQuestions>(
    `/backend-api/problem-sets/${encodeURIComponent(problemSetId)}/questions/bulk`,
    {
      method: 'POST',
      body: JSON.stringify({ questions }),
    },
  );
}

export function getProblemSetDetail({ problemSetId, signal }: ProblemSetRequest) {
  return apiClient<ApiProblemSetDetail>(`/backend-api/problem-sets/${problemSetId}`, {
    method: 'GET',
    signal,
    cache: 'no-store',
  });
}

export function getProblemQuestion({ problemSetId, questionId, signal }: ProblemQuestionRequest) {
  return apiClient<ApiProblemQuestion>(
    `/backend-api/problem-sets/${problemSetId}/questions/${questionId}`,
    {
      method: 'GET',
      signal,
      cache: 'no-store',
    },
  );
}

export function saveProblemAnswer({ problemSetId, questionId, answer }: ProblemAnswerRequest) {
  return apiClient<ApiProblemQuestion>(
    `/backend-api/problem-sets/${problemSetId}/questions/${questionId}/answer`,
    {
      method: 'PUT',
      body: JSON.stringify(toSaveAnswerBody(answer)),
    },
  );
}

export function submitProblemAnswer({ problemSetId, questionId, answer }: ProblemAnswerRequest) {
  return apiClient<ApiProblemQuestion>(
    `/backend-api/problem-sets/${problemSetId}/questions/${questionId}/submit`,
    {
      method: 'POST',
      body: JSON.stringify(toSaveAnswerBody(answer)),
    },
  );
}

export function skipProblemQuestion({ problemSetId, questionId, answer }: ProblemAnswerRequest) {
  return apiClient<ApiProblemQuestion>(
    `/backend-api/problem-sets/${problemSetId}/questions/${questionId}/skip`,
    {
      method: 'POST',
      body: JSON.stringify(toSaveAnswerBody(answer)),
    },
  );
}

export function getProblemSetResult({ problemSetId, signal }: ProblemSetRequest) {
  return apiClient<ApiProblemSetResult>(`/backend-api/problem-sets/${problemSetId}/result`, {
    method: 'GET',
    signal,
    cache: 'no-store',
  });
}

export function retryProblemSet({ problemSetId }: ProblemSetRequest) {
  return apiClient<ApiProblemSetDetail>(`/backend-api/problem-sets/${problemSetId}/retry`, {
    method: 'POST',
  });
}

export function retryProblemQuestion({ problemSetId, questionId }: ProblemQuestionRequest) {
  return apiClient<ApiProblemQuestionRetry>(
    `/backend-api/problem-sets/${problemSetId}/questions/${questionId}/retry`,
    { method: 'POST' },
  );
}

export function selfGradeProblemQuestion({
  problemSetId,
  questionId,
  status,
}: ProblemQuestionRequest & { status: 'correct' | 'wrong' }) {
  return apiClient<ApiProblemQuestion>(
    `/backend-api/problem-sets/${problemSetId}/questions/${questionId}/self-grade`,
    {
      method: 'PUT',
      body: JSON.stringify({ status }),
    },
  );
}
