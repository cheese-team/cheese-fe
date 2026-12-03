import type { NewProblemQuestion } from '@/api/problem.api';

export type QuestionDraft = {
  id: string;
  title: string;
  type: 'multipleChoice' | 'shortAnswer';
  gradingMode: 'auto' | 'self';
  question: string;
  description: string;
  hint: string;
  explanation: string;
  correctAnswer: string;
  choices: { id: string; content: string }[];
  correctChoiceId: string;
};

export type QuestionDraftErrors = Partial<
  Record<'title' | 'question' | 'choices' | 'correctChoiceId' | 'correctAnswer', string>
>;

/** 보기 두 개가 있는 빈 객관식 문항을 생성한다. */
export function createQuestionDraft(id: string): QuestionDraft {
  return {
    id,
    title: '',
    type: 'multipleChoice',
    gradingMode: 'auto',
    question: '',
    description: '',
    hint: '',
    explanation: '',
    correctAnswer: '',
    choices: [
      { id: `${id}-choice-1`, content: '' },
      { id: `${id}-choice-2`, content: '' },
    ],
    correctChoiceId: '',
  };
}

/** 선택한 문제 유형에 필요한 본문, 보기와 정답만 검증한다. */
export function validateQuestionDraft(draft: QuestionDraft): QuestionDraftErrors {
  const errors: QuestionDraftErrors = {};

  if (!draft.title.trim()) errors.title = '문항 제목을 입력해 주세요.';
  if (!draft.question.trim()) errors.question = '질문 내용을 입력해 주세요.';

  if (draft.type === 'multipleChoice') {
    const contents = draft.choices.map(({ content }) => content.trim());
    if (contents.length < 2) {
      errors.choices = '객관식 보기는 두 개 이상 입력해 주세요.';
    } else if (contents.some((content) => !content)) {
      errors.choices = '모든 보기의 내용을 입력해 주세요.';
    } else if (new Set(contents).size !== contents.length) {
      errors.choices = '보기의 내용이 중복되지 않도록 입력해 주세요.';
    }

    if (draft.choices.filter(({ id }) => id === draft.correctChoiceId).length !== 1) {
      errors.correctChoiceId = '정답 보기를 선택해 주세요.';
    }
  } else if (draft.gradingMode === 'auto' && !draft.correctAnswer.trim()) {
    errors.correctAnswer = '자동 채점에 사용할 정답을 입력해 주세요.';
  }

  return errors;
}

/** 입력을 정리하고 다른 문제 유형의 숨겨진 답안 필드는 요청에서 제외한다. */
export function toProblemQuestionInput(draft: QuestionDraft): NewProblemQuestion {
  const description = draft.description.trim();
  const hint = draft.hint.trim();
  const explanation = draft.explanation.trim();
  const correctAnswer = draft.correctAnswer.trim();

  const common = {
    title: draft.title.trim(),
    question: draft.question.trim(),
    ...(description ? { description } : {}),
    ...(hint ? { hint } : {}),
    ...(explanation ? { explanation } : {}),
  };

  if (draft.type === 'multipleChoice') {
    return {
      ...common,
      type: 'multipleChoice',
      gradingMode: 'auto',
      choices: draft.choices.map(({ id, content }) => ({
        content: content.trim(),
        isCorrect: id === draft.correctChoiceId,
      })),
    };
  }

  return {
    ...common,
    type: 'shortAnswer',
    gradingMode: draft.gradingMode,
    ...(correctAnswer ? { correctAnswer } : {}),
  };
}
