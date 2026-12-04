'use client';

import { useEffect, useId, useRef, useState, type RefObject } from 'react';

import { ApiError } from '@/api/client';
import type { ApiProblemSetSummary } from '@/api/problem.api';
import { Button } from '@/components/common/Button';
import BaseModal from '@/components/common/Modal';
import { useAddAdminProblemQuestions } from '@/queries/admin/useAddAdminProblemQuestions';
import CloseIcon from '@/assets/icons/common/close.svg';

import {
  createQuestionDraft,
  toProblemQuestionInput,
  validateQuestionDraft,
  type QuestionDraft,
  type QuestionDraftErrors,
} from '../_utils/problemQuestionForm';
import ProblemQuestionEditor from './ProblemQuestionEditor';

type AddProblemQuestionsModalProps = {
  userId: string;
  problemSet: Pick<ApiProblemSetSummary, 'id' | 'title'>;
  fallbackFocusRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  onAdded: (count: number) => void;
};

/** 여러 문항의 입력값을 검증한 뒤 선택한 문제집에 함께 추가한다. */
export default function AddProblemQuestionsModal({
  userId,
  problemSet,
  fallbackFocusRef,
  onClose,
  onAdded,
}: AddProblemQuestionsModalProps) {
  const id = useId();
  const dialogRef = useRef<HTMLFormElement>(null);
  const submittingRef = useRef(false);
  const mountedRef = useRef(false);
  const nextQuestionId = useRef(1);
  const nextChoiceId = useRef(0);
  const [drafts, setDrafts] = useState(() => [createQuestionDraft('question-1')]);
  const [errors, setErrors] = useState<Record<string, QuestionDraftErrors>>({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { mutateAsync: addQuestions } = useAddAdminProblemQuestions();

  useEffect(() => {
    mountedRef.current = true;
    const trigger = document.activeElement;
    const fallbackFocus = fallbackFocusRef.current;
    const frame = requestAnimationFrame(() =>
      document.getElementById(`${id}-question-1-title`)?.focus(),
    );
    return () => {
      mountedRef.current = false;
      cancelAnimationFrame(frame);
      requestAnimationFrame(() => {
        if (document.activeElement !== document.body) return;
        const target =
          trigger instanceof HTMLElement && trigger.isConnected ? trigger : fallbackFocus;
        if (target?.isConnected) target.focus({ preventScroll: true });
      });
    };
  }, [id, fallbackFocusRef]);

  const handleClose = () => {
    if (!submittingRef.current) onClose();
  };

  const updateDraft = (draftId: string, patch: Partial<QuestionDraft>) => {
    setDrafts((previous) =>
      previous.map((draft) => (draft.id === draftId ? { ...draft, ...patch } : draft)),
    );
    setErrors((previous) => ({ ...previous, [draftId]: {} }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current) return;
    const nextErrors = Object.fromEntries(
      drafts.map((draft) => [draft.id, validateQuestionDraft(draft)]),
    );
    setErrors(nextErrors);
    setSubmitError('');
    const firstInvalid = drafts.find((draft) => Object.keys(nextErrors[draft.id]).length > 0);
    if (firstInvalid) {
      const field = Object.keys(nextErrors[firstInvalid.id])[0];
      document.getElementById(`${id}-${firstInvalid.id}-${field}`)?.focus();
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    dialogRef.current?.focus();
    try {
      const result = await addQuestions({
        userId,
        problemSetId: problemSet.id,
        questions: drafts.map(toProblemQuestionInput),
      });
      if (mountedRef.current) onAdded(result.createdCount);
    } catch (error) {
      if (!mountedRef.current) return;
      setSubmitError(
        error instanceof ApiError && error.status === 401
          ? '로그인이 만료되었습니다. 다시 로그인한 후 추가해 주세요.'
          : error instanceof ApiError && error.status === 403
            ? '관리자 계정만 문항을 추가할 수 있습니다.'
            : error instanceof ApiError && error.status === 404
              ? '문제집을 찾을 수 없습니다. 목록을 새로고침해 주세요.'
              : error instanceof Error
                ? error.message
                : '문항 추가에 실패했습니다. 다시 시도해 주세요.',
      );
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) setIsSubmitting(false);
    }
  };

  return (
    <BaseModal isOpen hasOverlay onClose={handleClose} closeOnEscape={!isSubmitting}>
      <form
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-heading`}
        aria-describedby={`${id}-description`}
        aria-busy={isSubmitting}
        tabIndex={-1}
        noValidate
        onSubmit={handleSubmit}
        className="flex max-h-[calc(100dvh-2.5rem)] w-[720px] max-w-full flex-col gap-5 overflow-hidden rounded-[10px] border border-gray-400 bg-white px-6 py-7 text-sm"
        onKeyDown={(event) => {
          const dialog = event.currentTarget;
          if (
            event.key !== 'Tab' ||
            !(event.target instanceof Node) ||
            !dialog.contains(event.target)
          )
            return;
          const controls = Array.from(
            dialog.querySelectorAll<HTMLElement>(
              'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), summary, [tabindex="0"]',
            ),
          ).filter(
            (element) => !element.matches(':disabled') && element.getClientRects().length > 0,
          );
          const first = controls[0];
          const last = controls[controls.length - 1];
          if (!first || !last) {
            event.preventDefault();
            dialog.focus();
          } else if (
            event.shiftKey &&
            (document.activeElement === first || document.activeElement === dialog)
          ) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }}
      >
        <div className="flex shrink-0 flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <h2 id={`${id}-heading`} className="text-[20px] font-medium">
              문항 추가
            </h2>
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              aria-label="문항 추가 닫기"
              className="flex h-5 w-5 items-center justify-center disabled:opacity-50"
            >
              <CloseIcon className="h-[15px] w-[15px] text-gray-700" aria-hidden="true" />
            </button>
          </div>
          <p className="font-medium wrap-anywhere">{problemSet.title}</p>
          <p id={`${id}-description`} className="text-text-muted">
            기존 문항 뒤에 입력한 순서대로 추가됩니다.
          </p>
        </div>

        <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-1">
          {drafts.map((draft, index) => (
            <ProblemQuestionEditor
              key={draft.id}
              id={id}
              draft={draft}
              index={index}
              errors={errors[draft.id] ?? {}}
              disabled={isSubmitting}
              canRemove={drafts.length > 1}
              onChange={(patch) => updateDraft(draft.id, patch)}
              onRemove={() => {
                const nextFocus = drafts[index + 1] ?? drafts[index - 1];
                setDrafts((previous) => previous.filter((item) => item.id !== draft.id));
                requestAnimationFrame(() =>
                  document.getElementById(`${id}-${nextFocus.id}-title`)?.focus(),
                );
              }}
              onAddChoice={() => {
                const choiceId = `${draft.id}-added-${++nextChoiceId.current}`;
                updateDraft(draft.id, {
                  choices: [...draft.choices, { id: choiceId, content: '' }],
                });
                requestAnimationFrame(() =>
                  document.getElementById(`${id}-${draft.id}-${choiceId}`)?.focus(),
                );
              }}
            />
          ))}
          <Button
            type="button"
            variant="outlineGray"
            size={36}
            paddingX={16}
            disabled={isSubmitting}
            onClick={() => {
              const draft = createQuestionDraft(`question-${++nextQuestionId.current}`);
              setDrafts((previous) => [...previous, draft]);
              requestAnimationFrame(() =>
                document.getElementById(`${id}-${draft.id}-title`)?.focus(),
              );
            }}
          >
            문항 더 추가
          </Button>
        </div>

        <div className="flex shrink-0 flex-col gap-3">
          {submitError && (
            <p role="alert" className="text-text-error">
              {submitError}
            </p>
          )}
          <div className="flex items-center justify-between gap-3">
            <p role="status" className="text-text-muted">
              추가할 문항 {drafts.length}개
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="gray"
                size={36}
                paddingX={16}
                onClick={handleClose}
                disabled={isSubmitting}
              >
                취소
              </Button>
              <Button type="submit" size={36} paddingX={16} disabled={isSubmitting}>
                {isSubmitting ? '추가 중…' : '문항 등록'}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </BaseModal>
  );
}
