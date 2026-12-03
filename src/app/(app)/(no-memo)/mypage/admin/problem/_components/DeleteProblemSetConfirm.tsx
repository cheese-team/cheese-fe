'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

import { ApiError } from '@/api/client';
import type { ApiProblemSetSummary } from '@/api/problem.api';
import { useDeleteAdminProblemSet } from '@/queries/admin/useDeleteAdminProblemSet';

import ConfirmModal from '../../../_components/Modal/ConfirmModal';

type DeleteProblemSetConfirmProps = {
  userId: string;
  problemSet: Pick<ApiProblemSetSummary, 'id' | 'title' | 'totalQuestionCount'>;
  fallbackFocusRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  onDeleted: (alreadyDeleted: boolean) => void;
};

/** 기존 확인 모달에서 삭제 대상을 안내하고 확정한 문제집만 삭제한다. */
export default function DeleteProblemSetConfirm({
  userId,
  problemSet,
  fallbackFocusRef,
  onClose,
  onDeleted,
}: DeleteProblemSetConfirmProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const submittingRef = useRef(false);
  const mountedRef = useRef(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const { mutateAsync: deleteProblemSet } = useDeleteAdminProblemSet();

  useEffect(() => {
    mountedRef.current = true;
    const trigger = document.activeElement;
    const fallbackFocus = fallbackFocusRef.current;
    const dialog = dialogRef.current;
    const frame = requestAnimationFrame(() => dialog?.focus());

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !dialog) return;
      const controls = Array.from(
        dialog.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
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
    };
    dialog?.addEventListener('keydown', handleKeyDown);
    return () => {
      mountedRef.current = false;
      cancelAnimationFrame(frame);
      dialog?.removeEventListener('keydown', handleKeyDown);
      requestAnimationFrame(() => {
        if (document.activeElement !== document.body) return;
        const target =
          trigger instanceof HTMLElement && trigger.isConnected ? trigger : fallbackFocus;
        if (target?.isConnected) target.focus({ preventScroll: true });
      });
    };
  }, [fallbackFocusRef]);

  const handleClose = () => {
    if (!submittingRef.current) onClose();
  };

  const handleDelete = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsDeleting(true);
    setErrorMessage('');
    dialogRef.current?.focus();
    try {
      const result = await deleteProblemSet({ userId, problemSetId: problemSet.id });
      if (mountedRef.current) onDeleted(result.alreadyDeleted);
    } catch (error) {
      if (!mountedRef.current) return;
      setErrorMessage(
        error instanceof ApiError && error.status === 401
          ? '로그인이 만료되었습니다. 다시 로그인한 후 삭제해 주세요.'
          : error instanceof ApiError && error.status === 403
            ? '관리자 계정만 문제집을 삭제할 수 있습니다.'
            : error instanceof Error
              ? error.message
              : '문제집 삭제에 실패했습니다. 다시 시도해 주세요.',
      );
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) setIsDeleting(false);
    }
  };

  return (
    <ConfirmModal
      isOpen
      title="문제집 삭제"
      description={`“${problemSet.title}” 문제집을 삭제하시겠습니까?\n등록된 문항: ${problemSet.totalQuestionCount}개\n삭제하면 문제집 목록에서 사라집니다.`}
      buttonText={isDeleting ? '삭제 중…' : '삭제'}
      buttonClassName="bg-error text-gray-50"
      cancelText="취소"
      closeDisabled={isDeleting}
      disabled={isDeleting}
      errorMessage={errorMessage}
      dialogRef={dialogRef}
      onClose={handleClose}
      onConfirm={() => void handleDelete()}
    />
  );
}
