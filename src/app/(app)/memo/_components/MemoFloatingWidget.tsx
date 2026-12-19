'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import ArrowIcon from '@/assets/icons/common/arrow.svg';
import EditIcon from '@/assets/icons/common/edit.svg';
import MemoDeleteIcon from '@/assets/icons/memo/delete.svg';
import MemoWidgetCloseIcon from '@/assets/icons/memo/memodelete.svg';
import MemoWidgetPlusIcon from '@/assets/icons/memo/memoplus.svg';
import MemoWidgetIcon from '@/assets/icons/memo/memowidget.svg';
import MemoPinIcon from '@/assets/icons/memo/pin.svg';
import MemoPinFilledIcon from '@/assets/icons/memo/pin-filled.svg';
import { cn } from '@/lib/cn';

import { getMemoPreview, stripHtml } from '@/lib/textPreview';
import { finishMemoWidgetDraft, type MemoWidgetDraft } from '../_lib/memoWidgetDraft';
import { useMemoSession, useMemoStore } from '../_store/MemoStoreProvider';
import type { Memo } from '../_types/memo';

function MemoWidgetHeaderArrow() {
  return (
    <span
      aria-hidden="true"
      className="relative inline-flex h-[14px] w-[8px] shrink-0 overflow-visible text-gray-500"
    >
      <span className="absolute top-1/2 left-1/2 flex h-[24px] w-[14px] -translate-x-1/2 -translate-y-1/2 items-center justify-center">
        <ArrowIcon className="block h-[24px] w-[14px] origin-center scale-[0.583] rotate-180 text-gray-500" />
      </span>
    </span>
  );
}

function WidgetActionButton({
  label,
  children,
  onClick,
}: {
  label: string;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      className="flex h-[20px] w-[20px] items-center justify-center text-gray-500 transition-colors hover:text-gray-950"
    >
      {children}
    </button>
  );
}

function WidgetCircleButton({
  label,
  children,
  onClick,
  disabled = false,
}: {
  label: string;
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="hover:border-secondary-700 hover:text-secondary-700 flex h-[70px] w-[70px] items-center justify-center rounded-full border border-gray-300 bg-white text-gray-700 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span className="flex h-[16px] w-[16px] items-center justify-center [&>svg]:block [&>svg]:h-[16px] [&>svg]:w-[16px] [&>svg]:shrink-0">
        {children}
      </span>
    </button>
  );
}

function WidgetMemoEditorCard({
  draft,
  editorRef,
  isPending,
  onChangeDraft,
  onTogglePin,
  onDelete,
}: {
  draft: MemoWidgetDraft;
  editorRef: RefObject<HTMLFieldSetElement | null>;
  isPending: boolean;
  onChangeDraft: (nextDraft: MemoWidgetDraft) => void;
  onTogglePin: () => void;
  onDelete: () => void;
}) {
  return (
    <fieldset
      ref={editorRef}
      disabled={isPending}
      aria-busy={isPending}
      aria-label="메모 편집"
      className="rounded-panel relative box-border h-[124px] w-full min-w-0 border border-gray-400 bg-white px-[16px] py-[14px] disabled:opacity-60"
    >
      <input
        aria-label="메모 제목"
        value={draft.title}
        onChange={(event) =>
          onChangeDraft({
            ...draft,
            title: event.target.value,
          })
        }
        placeholder="제목"
        autoFocus
        className="h-[22px] w-full bg-transparent text-[14px] leading-[20px] font-bold text-gray-950 outline-none placeholder:text-gray-500"
      />

      <textarea
        aria-label="메모 내용"
        value={draft.content}
        onChange={(event) =>
          onChangeDraft({
            ...draft,
            content: event.target.value,
          })
        }
        placeholder="내용"
        className="mt-[10px] h-[42px] w-full resize-none bg-transparent pr-[74px] text-[14px] leading-[21px] font-medium text-gray-800 outline-none [scrollbar-width:none] placeholder:text-gray-500 [&::-webkit-scrollbar]:hidden"
      />

      <div className="absolute right-[16px] bottom-[14px] flex items-center justify-end gap-[12px]">
        <WidgetActionButton label="메모 고정" onClick={onTogglePin}>
          {draft.pinned ? (
            <MemoPinFilledIcon className="h-[16px] w-[16px] text-gray-950" aria-hidden="true" />
          ) : (
            <MemoPinIcon className="h-[16px] w-[16px]" aria-hidden="true" />
          )}
        </WidgetActionButton>

        <span className="flex h-[20px] w-[20px] items-center justify-center text-gray-500">
          <EditIcon className="h-[16px] w-[16px]" aria-hidden="true" />
        </span>

        <WidgetActionButton label="메모 삭제" onClick={onDelete}>
          <MemoDeleteIcon className="h-[16px] w-[16px]" aria-hidden="true" />
        </WidgetActionButton>
      </div>
    </fieldset>
  );
}

function WidgetMemoCard({
  memo,
  expanded,
  onToggleExpand,
  onEdit,
  onTogglePin,
  onDelete,
}: {
  memo: Memo;
  expanded: boolean;
  onToggleExpand: () => void;
  onEdit: (memo: Memo) => void;
  onTogglePin: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const preview = getMemoPreview(memo);

  return (
    <article className="rounded-panel box-border w-full border border-gray-400 bg-white px-[16px] py-[14px] transition-colors hover:bg-gray-100">
      <button type="button" onClick={onToggleExpand} className="block w-full text-left">
        <h3 className="truncate text-[14px] leading-[20px] font-bold text-gray-950">
          {preview.title}
        </h3>

        <p
          className={cn(
            'mt-[10px] text-[14px] leading-[22px] font-medium text-gray-800',
            expanded
              ? 'break-words whitespace-pre-line'
              : '[display:-webkit-box] overflow-hidden [-webkit-box-orient:vertical] [-webkit-line-clamp:2]',
          )}
        >
          {preview.content || '내용'}
        </p>
      </button>

      <div className="mt-[14px] flex items-center justify-end gap-[12px]">
        <WidgetActionButton label="메모 고정" onClick={() => onTogglePin(memo.id)}>
          {memo.pinned ? (
            <MemoPinFilledIcon className="h-[16px] w-[16px] text-gray-950" aria-hidden="true" />
          ) : (
            <MemoPinIcon className="h-[16px] w-[16px]" aria-hidden="true" />
          )}
        </WidgetActionButton>

        <WidgetActionButton label="메모 수정" onClick={() => onEdit(memo)}>
          <EditIcon className="h-[16px] w-[16px]" aria-hidden="true" />
        </WidgetActionButton>

        <WidgetActionButton label="메모 삭제" onClick={() => onDelete(memo.id)}>
          <MemoDeleteIcon className="h-[16px] w-[16px]" aria-hidden="true" />
        </WidgetActionButton>
      </div>
    </article>
  );
}

export function MemoFloatingWidget() {
  const { sessionUserId } = useMemoSession();
  return <MemoWidgetPanel key={sessionUserId} />;
}

function MemoWidgetPanel() {
  const pathname = usePathname();
  const shouldHideWidget = pathname.startsWith('/mypage');
  const [open, setOpen] = useState(false);
  const {
    memos: widgetMemos,
    widgetEditRef,
    isLoading,
    isLoadError,
    errorMessage,
    saveMemo,
    togglePinMemo,
    deleteMemo,
  } = useMemoStore('widget', open && !shouldHideWidget);
  const [activeDraft, setActiveDraft] = useState<MemoWidgetDraft | null>(null);
  const [expandedMemoId, setExpandedMemoId] = useState<string | null>(null);
  const [isDraftPending, setIsDraftPending] = useState(false);

  const activeDraftRef = useRef<MemoWidgetDraft | null>(null);
  const failedDraftRef = useRef<MemoWidgetDraft | null>(null);
  const activeEditorRef = useRef<HTMLFieldSetElement | null>(null);
  const pendingRef = useRef<Promise<boolean> | null>(null);
  const nextEditorRef = useRef(0);

  const hasDraft = activeDraft !== null;
  const showDraftFirst =
    activeDraft && !widgetMemos.some((memo) => memo.id === activeDraft.original?.id);

  const handleChangeDraft = useCallback((draft: MemoWidgetDraft | null) => {
    activeDraftRef.current = draft;
    setActiveDraft(draft);
  }, []);

  const finishDraft = useCallback(
    (action: 'save' | 'delete') => {
      if (pendingRef.current) return pendingRef.current;
      const currentDraft = activeDraftRef.current;
      if (!currentDraft) return true;

      setIsDraftPending(true);
      const request = finishMemoWidgetDraft(currentDraft, action, { saveMemo, deleteMemo }).then(
        (remainingDraft) => {
          failedDraftRef.current = remainingDraft?.needsResave ? remainingDraft : null;
          handleChangeDraft(remainingDraft);
          setIsDraftPending(false);
          pendingRef.current = null;
          return remainingDraft === null;
        },
      );
      pendingRef.current = request;
      return request;
    },
    [handleChangeDraft, saveMemo, deleteMemo],
  );

  const commitActiveDraft = useCallback(() => {
    // 실패한 버전만 자동 재시도에서 제외한다. 입력을 바꾸거나 직접 저장하면 다시 시도할 수 있다.
    if (failedDraftRef.current && failedDraftRef.current === activeDraftRef.current) return;
    nextEditorRef.current++;
    void finishDraft('save');
  }, [finishDraft]);

  useEffect(() => {
    if (!hasDraft || !open || shouldHideWidget) return;

    const handlePointerDown = (event: MouseEvent) => {
      // 문서 리스너는 위젯이 비활성화돼도 편집 모달 안의 클릭을 받는다.
      const editor = activeEditorRef.current;
      if (!editor || editor.closest('[inert]') || pendingRef.current) return;
      const target = event.target;
      if (!(target instanceof Element) || editor.contains(target)) return;
      // 위젯 버튼과 같은 메모의 편집 전환은 클릭 핸들러가 저장을 맡는다.
      if (target.closest('[data-memo-widget] button, [data-memo-widget] a')) return;
      const editId = target
        .closest('button, [data-memo-edit-id]')
        ?.getAttribute('data-memo-edit-id');
      if (editId && editId === activeDraftRef.current?.original?.id) return;

      commitActiveDraft();
    };

    document.addEventListener('mousedown', handlePointerDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [hasDraft, open, shouldHideWidget, commitActiveDraft]);

  // 저장 중 연달아 누른 동작 중 마지막 요청만 실행한다. 실패하면 초안과 오류를 함께 유지한다.
  const finishBeforeAction = useCallback(async () => {
    const requestId = ++nextEditorRef.current;
    const finished = await finishDraft('save');
    return finished && requestId === nextEditorRef.current;
  }, [finishDraft]);

  const editingId = activeDraft?.original?.id;
  useEffect(() => {
    if (!editingId) return;
    widgetEditRef.current = { id: editingId, finish: finishBeforeAction };
    return () => {
      widgetEditRef.current = null;
    };
  }, [editingId, finishBeforeAction, widgetEditRef]);

  const handleOpenDraft = async (memo?: Memo) => {
    if (isLoading || !(await finishBeforeAction())) return;

    const content = memo ? stripHtml(memo.content) : '';
    setExpandedMemoId(null);
    handleChangeDraft({
      original: memo,
      initialContent: content,
      title: memo?.title ?? '',
      content,
      pinned: Boolean(memo?.pinned),
    });
  };

  const handleToggleDraftPin = () => {
    const currentDraft = activeDraftRef.current;

    if (!currentDraft) return;

    handleChangeDraft({ ...currentDraft, pinned: !currentDraft.pinned });
  };

  const handleDeleteDraft = () => {
    nextEditorRef.current++;
    void finishDraft('delete');
  };

  const handleCloseWidget = async () => {
    if (await finishBeforeAction()) setOpen(false);
  };

  if (shouldHideWidget) {
    return null;
  }

  const editor = activeDraft && (
    <WidgetMemoEditorCard
      key={activeDraft.original?.id}
      draft={activeDraft}
      editorRef={activeEditorRef}
      isPending={isDraftPending}
      onChangeDraft={handleChangeDraft}
      onTogglePin={handleToggleDraftPin}
      onDelete={handleDeleteDraft}
    />
  );

  return (
    <>
      {open ? (
        <aside
          data-memo-widget="open"
          className="keyboard-controls shadow-memo-widget fixed right-[15px] bottom-[15px] z-40 box-border flex h-[702px] max-h-[calc(100dvh-30px)] w-[450px] max-w-[calc(100%-30px)] flex-col rounded-[25px] border border-gray-300 bg-white px-[20px] py-[min(4dvh,20px)] max-md:z-50"
        >
          <header className="mb-2.5 flex h-8 shrink-0 items-center">
            <Link
              href="/memo"
              onClick={commitActiveDraft}
              className="flex h-[24px] items-center gap-[8px]"
            >
              <h2 className="text-[16px] leading-[24px] font-bold text-gray-950">메모</h2>

              <MemoWidgetHeaderArrow />
            </Link>
          </header>

          <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex w-full flex-col gap-2.5">
              {errorMessage || activeDraft?.isMissing ? (
                <div
                  role="alert"
                  className="bg-tag-red-100 text-feedback-error rounded-[8px] px-[14px] py-[10px] text-[13px] leading-[19px] font-medium"
                >
                  {activeDraft?.isMissing
                    ? '원본 메모를 찾을 수 없습니다. 필요한 내용을 복사한 뒤 삭제 버튼으로 초안을 닫아 주세요.'
                    : errorMessage}
                </div>
              ) : null}

              {showDraftFirst && editor}

              {isLoading ? (
                <div className="rounded-panel flex h-[160px] items-center justify-center border border-gray-300 bg-gray-50">
                  <p className="text-[14px] leading-[20px] font-medium text-gray-700">
                    메모를 불러오는 중...
                  </p>
                </div>
              ) : widgetMemos.length > 0 ? (
                widgetMemos.map((memo) => {
                  if (activeDraft?.original?.id === memo.id) return editor;

                  return (
                    <WidgetMemoCard
                      key={memo.id}
                      memo={memo}
                      expanded={expandedMemoId === memo.id}
                      onToggleExpand={() => {
                        commitActiveDraft();
                        setExpandedMemoId((prev) => (prev === memo.id ? null : memo.id));
                      }}
                      onEdit={handleOpenDraft}
                      onTogglePin={async (id) => {
                        if (await finishBeforeAction()) await togglePinMemo(id);
                      }}
                      onDelete={async (id) => {
                        if (await finishBeforeAction()) await deleteMemo(id);
                      }}
                    />
                  );
                })
              ) : !showDraftFirst && !isLoadError ? (
                <div className="rounded-panel flex h-[160px] items-center justify-center border border-gray-300 bg-gray-50">
                  <p className="text-[14px] leading-[20px] font-medium text-gray-700">
                    작성된 메모가 없습니다.
                  </p>
                </div>
              ) : null}
            </div>
          </div>

          <footer className="mt-[20px] flex shrink-0 justify-end gap-[12px]">
            <WidgetCircleButton
              label="메모 작성"
              onClick={() => handleOpenDraft()}
              disabled={isLoading}
            >
              <MemoWidgetPlusIcon aria-hidden="true" />
            </WidgetCircleButton>

            <WidgetCircleButton label="메모 위젯 닫기" onClick={handleCloseWidget}>
              <MemoWidgetCloseIcon aria-hidden="true" />
            </WidgetCircleButton>
          </footer>
        </aside>
      ) : (
        <button
          type="button"
          aria-label="메모 위젯 열기"
          data-memo-widget="closed"
          onClick={() => setOpen(true)}
          className="hover:border-secondary-700 hover:text-secondary-700 focus-visible:outline-secondary-800 fixed right-[36px] bottom-[36px] z-40 flex h-[70px] w-[70px] items-center justify-center rounded-full border border-gray-300 bg-white text-gray-600 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 max-sm:z-50"
        >
          <MemoWidgetIcon className="block h-[24px] w-[24px] shrink-0" aria-hidden="true" />
        </button>
      )}
    </>
  );
}
