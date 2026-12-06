import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';

import type { QuestionDraft, QuestionDraftErrors } from '../_utils/problemQuestionForm';

const TYPE_OPTIONS = [
  { label: '객관식', value: 'multipleChoice' },
  { label: '주관식', value: 'shortAnswer' },
];
const GRADING_OPTIONS = [
  { label: '자동 채점', value: 'auto' },
  { label: '직접 채점', value: 'self' },
];
const SELECT_STYLE =
  'h-10 gap-2 px-2 data-[state=open]:rounded-none data-[state=open]:border-0 data-[state=open]:border-b-2 data-[state=open]:pl-2';
const TEXTAREA_STYLE =
  'focus:outline-secondary-600 min-h-24 w-full resize-y rounded-[5px] border border-gray-400 p-3 disabled:text-text-muted';
const OPTIONAL_FIELDS = [
  { key: 'description', label: '추가 설명' },
  { key: 'hint', label: '힌트' },
  { key: 'explanation', label: '해설' },
] as const;

type ProblemQuestionEditorProps = {
  id: string;
  draft: QuestionDraft;
  index: number;
  errors: QuestionDraftErrors;
  disabled: boolean;
  canRemove: boolean;
  onChange: (patch: Partial<QuestionDraft>) => void;
  onRemove: () => void;
  onAddChoice: () => void;
};

/** 문제 유형에 맞는 입력란과 객관식 보기·정답 선택을 표시한다. */
export default function ProblemQuestionEditor({
  id,
  draft,
  index,
  errors,
  disabled,
  canRemove,
  onChange,
  onRemove,
  onAddChoice,
}: ProblemQuestionEditorProps) {
  const prefix = `${id}-${draft.id}`;
  const isMultipleChoice = draft.type === 'multipleChoice';
  const isAutoGraded = draft.gradingMode === 'auto';

  return (
    <section
      aria-labelledby={`${prefix}-heading`}
      className="border-border flex flex-col gap-4 rounded-[10px] border p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h3 id={`${prefix}-heading`} className="font-bold">
          새 문항 {index + 1}
        </h3>
        <Button
          type="button"
          size={28}
          paddingX={12}
          variant="outlineGray"
          disabled={disabled || !canRemove}
          onClick={onRemove}
          aria-label={`새 문항 ${index + 1} 제거`}
        >
          제거
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={`${prefix}-title`} className="font-medium">
          문항 제목 <span className="text-text-error">*</span>
        </label>
        <Input
          id={`${prefix}-title`}
          value={draft.title}
          onChange={(event) => onChange({ title: event.target.value })}
          required
          disabled={disabled}
          errorMessage={errors.title}
          placeholder="목록에 표시할 문항 제목"
          className="h-10"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor={`${prefix}-type`} className="font-medium">
            문제 유형
          </label>
          <Select
            id={`${prefix}-type`}
            value={draft.type}
            options={TYPE_OPTIONS}
            disabled={disabled}
            triggerClassName={SELECT_STYLE}
            onChange={(value) => {
              if (value === 'multipleChoice' || value === 'shortAnswer')
                onChange({ type: value, gradingMode: 'auto' });
            }}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={`${prefix}-grading`} className="font-medium">
            채점 방식
          </label>
          <Select
            id={`${prefix}-grading`}
            value={isMultipleChoice ? 'auto' : draft.gradingMode}
            options={GRADING_OPTIONS}
            disabled={disabled || isMultipleChoice}
            triggerClassName={SELECT_STYLE}
            onChange={(value) => {
              if (value === 'auto' || value === 'self') onChange({ gradingMode: value });
            }}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={`${prefix}-question`} className="font-medium">
          문제 내용 <span className="text-text-error">*</span>
        </label>
        <textarea
          id={`${prefix}-question`}
          value={draft.question}
          onChange={(event) => onChange({ question: event.target.value })}
          required
          disabled={disabled}
          aria-invalid={Boolean(errors.question)}
          aria-describedby={`${prefix}-markdown-help${errors.question ? ` ${prefix}-question-error` : ''}`}
          placeholder="풀이 화면에 표시할 질문을 입력해 주세요"
          className={TEXTAREA_STYLE}
        />
        <div id={`${prefix}-markdown-help`} className="text-text-muted text-xs leading-5">
          <p>문제 내용과 추가 설명·힌트·해설에 Markdown을 사용할 수 있습니다.</p>
          <p>
            코드는 아래처럼 언어명(python, javascript, typescript, java, sql 등)과 함께 감싸 주세요.
          </p>
          <pre className="mt-2 overflow-x-auto rounded-[5px] bg-gray-100 p-3 font-mono">
            {'```python\nprint("Hello, Cheese!")\n```'}
          </pre>
        </div>
        {errors.question && (
          <p id={`${prefix}-question-error`} role="alert" className="text-text-error text-xs">
            {errors.question}
          </p>
        )}
      </div>

      {isMultipleChoice ? (
        <>
          <fieldset
            id={`${prefix}-choices`}
            tabIndex={-1}
            className="flex min-w-0 flex-col gap-3"
            aria-invalid={Boolean(errors.choices)}
            aria-describedby={errors.choices ? `${prefix}-choices-error` : undefined}
          >
            <legend className="mb-2 font-medium">
              보기 <span className="text-text-error">*</span>
            </legend>
            {draft.choices.map((choice, choiceIndex) => (
              <div key={choice.id} className="flex items-center gap-3">
                <Input
                  id={`${prefix}-${choice.id}`}
                  label={`보기 ${choiceIndex + 1}`}
                  value={choice.content}
                  required
                  disabled={disabled}
                  aria-invalid={Boolean(errors.choices)}
                  aria-describedby={errors.choices ? `${prefix}-choices-error` : undefined}
                  placeholder={`보기 ${choiceIndex + 1}`}
                  className="h-10"
                  onChange={(event) =>
                    onChange({
                      choices: draft.choices.map((item) =>
                        item.id === choice.id ? { ...item, content: event.target.value } : item,
                      ),
                    })
                  }
                />
                <Button
                  type="button"
                  size={28}
                  paddingX={12}
                  variant="outlineGray"
                  disabled={disabled || draft.choices.length <= 2}
                  aria-label={`보기 ${choiceIndex + 1} 제거`}
                  onClick={() => {
                    const nextFocus =
                      draft.choices[choiceIndex + 1] ?? draft.choices[choiceIndex - 1];
                    onChange({
                      choices: draft.choices.filter((item) => item.id !== choice.id),
                      correctChoiceId:
                        draft.correctChoiceId === choice.id ? '' : draft.correctChoiceId,
                    });
                    requestAnimationFrame(() =>
                      document.getElementById(`${prefix}-${nextFocus.id}`)?.focus(),
                    );
                  }}
                >
                  제거
                </Button>
              </div>
            ))}
            {errors.choices && (
              <p id={`${prefix}-choices-error`} role="alert" className="text-text-error text-xs">
                {errors.choices}
              </p>
            )}
            <Button
              type="button"
              variant="outlineGray"
              size={28}
              paddingX={12}
              disabled={disabled}
              onClick={onAddChoice}
              className="self-start"
            >
              보기 추가
            </Button>
          </fieldset>
          <div className="flex flex-col gap-2">
            <label htmlFor={`${prefix}-correctChoiceId`} className="font-medium">
              정답 보기 <span className="text-text-error">*</span>
            </label>
            <Select
              id={`${prefix}-correctChoiceId`}
              value={draft.correctChoiceId}
              options={draft.choices.map((choice, choiceIndex) => ({
                value: choice.id,
                label: `보기 ${choiceIndex + 1}`,
              }))}
              placeholder="정답 보기 선택"
              required
              disabled={disabled}
              aria-invalid={errors.correctChoiceId ? true : undefined}
              aria-describedby={
                errors.correctChoiceId ? `${prefix}-correctChoiceId-error` : undefined
              }
              triggerClassName={SELECT_STYLE}
              onChange={(value) => onChange({ correctChoiceId: value })}
            />
            {errors.correctChoiceId && (
              <p
                id={`${prefix}-correctChoiceId-error`}
                role="alert"
                className="text-text-error text-xs"
              >
                {errors.correctChoiceId}
              </p>
            )}
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-2">
          <label htmlFor={`${prefix}-correctAnswer`} className="font-medium">
            {isAutoGraded ? (
              <>
                정답 <span className="text-text-error">*</span>
              </>
            ) : (
              <>
                모범 답안 <span className="text-text-muted font-normal">(선택)</span>
              </>
            )}
          </label>
          <textarea
            id={`${prefix}-correctAnswer`}
            value={draft.correctAnswer}
            onChange={(event) => onChange({ correctAnswer: event.target.value })}
            required={isAutoGraded}
            disabled={disabled}
            aria-invalid={Boolean(errors.correctAnswer)}
            aria-describedby={`${prefix}-answer-help${errors.correctAnswer ? ` ${prefix}-answer-error` : ''}`}
            className={TEXTAREA_STYLE}
            placeholder={
              isAutoGraded
                ? '자동 채점에 사용할 정답을 입력해 주세요'
                : '학습자가 자신의 답안과 비교할 모범 답안을 입력해 주세요'
            }
          />
          <p id={`${prefix}-answer-help`} className="text-text-muted text-xs">
            {isAutoGraded
              ? '입력한 정답을 기준으로 서버에서 채점합니다.'
              : '답안 제출 후 학습자가 모범 답안과 해설을 확인하고 직접 채점합니다.'}
          </p>
          {errors.correctAnswer && (
            <p id={`${prefix}-answer-error`} role="alert" className="text-text-error text-xs">
              {errors.correctAnswer}
            </p>
          )}
        </div>
      )}

      <details className="border-border border-t pt-3">
        <summary className="cursor-pointer font-medium">설명·힌트·해설 (선택)</summary>
        <div className="mt-4 flex flex-col gap-4">
          {OPTIONAL_FIELDS.map(({ key, label }) => (
            <div key={key} className="flex flex-col gap-2">
              <label htmlFor={`${prefix}-${key}`} className="font-medium">
                {label}
              </label>
              <textarea
                id={`${prefix}-${key}`}
                value={draft[key]}
                onChange={(event) => onChange({ [key]: event.target.value })}
                disabled={disabled}
                aria-describedby={`${prefix}-markdown-help`}
                className={TEXTAREA_STYLE}
              />
            </div>
          ))}
        </div>
      </details>
    </section>
  );
}
