'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import { MemoCard } from '../_components/MemoCard';
import { MemoEditorModal } from '../_components/MemoEditorModal';
import { MemoToolbar } from '../_components/MemoToolbar';
import { getMemoPreview } from '@/lib/textPreview';
import {
  createMemoListItem,
  filterMemoList,
  sortMemoList,
  type MemoFilter,
  type MemoSortOrder,
} from '../_lib/memoList';
import { useMemoSession, useMemoStore, type MemoSavePayload } from '../_store/MemoStoreProvider';
import type { Memo } from '../_types/memo';

const PAGE_SIZE = 15;

export function MemoPageView() {
  const { sessionUserId } = useMemoSession();
  return <MemoPageContent key={sessionUserId} />;
}

function MemoPageContent() {
  const [filter, setFilter] = useState<MemoFilter>('all');
  const {
    memos,
    selectedIds,
    isLoading,
    isLoadError,
    errorMessage,
    getMemoForEdit,
    saveMemo,
    toggleSelectMemo,
    selectMemos,
    togglePinMemo,
    deleteMemo,
    deleteSelectedMemos,
    restoreMemo,
    permanentDeleteMemo,
  } = useMemoStore(filter === 'deleted' ? 'deleted' : 'active');
  const [sortOrder, setSortOrder] = useState<MemoSortOrder>('latest');
  const [searchValue, setSearchValue] = useState('');
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingMemo, setEditingMemo] = useState<Memo | null>(null);
  const [isDeleteSelectedWarningVisible, setIsDeleteSelectedWarningVisible] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const scrollAreaRef = useRef<HTMLDivElement | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const editorRequest = useRef(0);
  const createButtonRef = useRef<HTMLButtonElement>(null);
  const editorOrigin = useRef<{ trigger: HTMLElement; index: number } | null>(null);

  const selectedCount = useMemo(
    () => memos.filter((memo) => selectedIds.has(memo.id) && !memo.deleted).length,
    [memos, selectedIds],
  );

  const memoItems = useMemo(
    () => memos.map((memo) => createMemoListItem(memo, getMemoPreview(memo))),
    [memos],
  );
  const sortedMemos = useMemo(() => sortMemoList(memoItems, sortOrder), [memoItems, sortOrder]);
  const filteredMemos = useMemo(
    () => filterMemoList(sortedMemos, filter, searchValue),
    [sortedMemos, filter, searchValue],
  );

  const selectModeActive =
    filteredMemos.length > 0 && filteredMemos.every(({ memo }) => selectedIds.has(memo.id));

  const visibleMemos = filteredMemos.slice(0, visibleCount);
  const hasMoreMemos = visibleCount < filteredMemos.length;

  const resetVisibleMemos = () => {
    setVisibleCount(PAGE_SIZE);

    requestAnimationFrame(() => {
      scrollAreaRef.current?.scrollTo({
        top: 0,
        behavior: 'auto',
      });
    });
  };

  const handleChangeFilter = (nextFilter: MemoFilter) => {
    if (nextFilter !== filter) editorRequest.current++;
    setIsDeleteSelectedWarningVisible(false);
    setFilter(nextFilter);
    resetVisibleMemos();
  };

  const handleChangeSortOrder = (nextSortOrder: MemoSortOrder) => {
    setIsDeleteSelectedWarningVisible(false);
    setSortOrder(nextSortOrder);
    resetVisibleMemos();
  };

  const handleChangeSearchValue = (value: string) => {
    setIsDeleteSelectedWarningVisible(false);
    setSearchValue(value);
    resetVisibleMemos();
  };

  const handleToggleSelectMode = () => {
    setIsDeleteSelectedWarningVisible(false);
    selectMemos(
      filteredMemos.map(({ memo }) => memo.id),
      !selectModeActive,
    );
  };

  const handleToggleSelect = (id: string) => {
    setIsDeleteSelectedWarningVisible(false);
    toggleSelectMemo(id);
  };

  const handleTogglePin = (id: string) => {
    void togglePinMemo(id);
  };

  const handleItemAction = async (id: string, action: typeof deleteMemo) => {
    setIsDeleteSelectedWarningVisible(false);
    const status = await action(id);

    if (status === 'success' || status === 'not-found') {
      // 편집창에서 돌아갈 카드가 첫 페이지 밖에 있어도 목록에 남겨 둔다.
      if (!isEditorOpen) resetVisibleMemos();
      return true;
    }

    return false;
  };

  const handleDeleteSelected = async () => {
    if (!isDeleteSelectedWarningVisible) {
      setIsDeleteSelectedWarningVisible(true);
      return;
    }

    setIsDeleteSelectedWarningVisible(false);
    const status = await deleteSelectedMemos();

    if (status === 'success') {
      resetVisibleMemos();
    }
  };

  const handleDelete = (id: string) => handleItemAction(id, deleteMemo);
  const handleRestore = (id: string) => void handleItemAction(id, restoreMemo);
  const handlePermanentDelete = (id: string) => void handleItemAction(id, permanentDeleteMemo);

  const handleOpenCreateEditor = () => {
    editorRequest.current++;
    editorOrigin.current = null;
    setIsDeleteSelectedWarningVisible(false);
    setEditingMemo(null);
    setIsEditorOpen(true);
  };

  const handleOpenEditEditor = async (memo: Memo, trigger: HTMLElement) => {
    const request = ++editorRequest.current;
    const index = visibleMemos.findIndex((item) => item.memo.id === memo.id);
    const current = await getMemoForEdit(memo.id);
    if (!current || request !== editorRequest.current) return;
    editorOrigin.current = { trigger, index };
    setIsDeleteSelectedWarningVisible(false);
    setEditingMemo(current);
    setIsEditorOpen(true);
  };

  const handleCloseEditor = () => {
    const origin = editorOrigin.current;
    editorOrigin.current = null;
    setIsEditorOpen(false);
    requestAnimationFrame(() => {
      if (!scrollAreaRef.current || document.activeElement !== document.body) return;
      if (origin?.trigger.isConnected) {
        origin.trigger.focus();
        return;
      }

      // 삭제나 검색 조건 변경으로 카드가 사라졌으면 그 자리의 다음 카드 또는 마지막 카드로 이동한다.
      const cards = scrollAreaRef.current.querySelectorAll<HTMLElement>(
        'article[data-memo-edit-id]',
      );
      const adjacent = origin && cards[Math.min(origin.index, cards.length - 1)];
      (adjacent ?? createButtonRef.current)?.focus();
    });
  };

  const handleSubmitMemo = async (nextMemo: MemoSavePayload) => {
    const status = await saveMemo(nextMemo);

    if (status === 'success') {
      if (!nextMemo.id) resetVisibleMemos();
      return true;
    }

    return false;
  };

  useEffect(() => {
    const scrollArea = scrollAreaRef.current;
    const target = loadMoreRef.current;

    if (!scrollArea || !target || !hasMoreMemos) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;

        setVisibleCount((prevVisibleCount) =>
          Math.min(prevVisibleCount + PAGE_SIZE, filteredMemos.length),
        );
      },
      {
        root: scrollArea,
        rootMargin: '360px 0px',
        threshold: 0,
      },
    );

    observer.observe(target);

    return () => {
      observer.disconnect();
    };
  }, [filteredMemos.length, hasMoreMemos]);

  return (
    <main className="keyboard-controls relative flex h-[100cqh] min-h-0 min-w-[320px] flex-col overflow-hidden bg-white">
      {errorMessage || isDeleteSelectedWarningVisible ? (
        <div
          role="alert"
          className="bg-tag-red-100 text-feedback-error shadow-feedback pointer-events-none absolute top-5 left-1/2 z-[60] flex min-h-11 w-max max-w-[calc(100%-48px)] -translate-x-1/2 items-center rounded-lg px-[18px] py-2.5 text-sm font-medium wrap-anywhere break-keep"
        >
          {isDeleteSelectedWarningVisible
            ? '선택한 메모를 삭제하시겠습니까? 삭제 버튼을 한 번 더 눌러주세요.'
            : errorMessage}
        </div>
      ) : null}

      <div inert={isEditorOpen} className="shrink-0 px-6 pt-6 xl:px-[56px] xl:pt-10">
        <MemoToolbar
          createButtonRef={createButtonRef}
          filter={filter}
          sortOrder={sortOrder}
          searchValue={searchValue}
          selectedCount={selectedCount}
          selectModeActive={selectModeActive}
          onChangeFilter={handleChangeFilter}
          onChangeSortOrder={handleChangeSortOrder}
          onChangeSearchValue={handleChangeSearchValue}
          onToggleSelectMode={handleToggleSelectMode}
          onDeleteSelected={handleDeleteSelected}
          onCreate={handleOpenCreateEditor}
        />
      </div>

      <div
        ref={scrollAreaRef}
        inert={isEditorOpen}
        data-page-scroll
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-[80px] [scrollbar-width:none] xl:px-[56px] [&::-webkit-scrollbar]:hidden"
      >
        {isLoading || filteredMemos.length === 0 ? (
          <section className="rounded-panel border-border bg-bg-white mx-auto flex h-[320px] max-w-[1320px] items-center justify-center border">
            <p role="status" className="text-[15px] font-medium text-gray-700">
              {isLoading
                ? '메모를 불러오는 중...'
                : isLoadError
                  ? '메모 목록을 불러오지 못했습니다.'
                  : '조건에 맞는 메모가 없습니다.'}
            </p>
          </section>
        ) : (
          <>
            <section className="mx-auto grid w-full max-w-[1328px] min-w-[240px] grid-cols-[repeat(auto-fill,240px)] justify-center gap-x-8 gap-y-5">
              {visibleMemos.map(({ memo, preview }) => (
                <MemoCard
                  key={memo.id}
                  memo={memo}
                  preview={preview}
                  isSelected={selectedIds.has(memo.id)}
                  onToggleSelect={handleToggleSelect}
                  onTogglePin={handleTogglePin}
                  onDelete={handleDelete}
                  onRestore={handleRestore}
                  onPermanentDelete={handlePermanentDelete}
                  onEdit={handleOpenEditEditor}
                />
              ))}
            </section>

            <div
              ref={loadMoreRef}
              className="mx-auto flex h-[96px] max-w-[1320px] items-center justify-center"
            >
              {hasMoreMemos ? (
                <span className="text-[13px] font-medium text-gray-500">더 불러오는 중...</span>
              ) : null}
            </div>
          </>
        )}
      </div>

      <MemoEditorModal
        open={isEditorOpen}
        memo={editingMemo}
        onClose={handleCloseEditor}
        onSubmit={handleSubmitMemo}
        onDelete={handleDelete}
      />
    </main>
  );
}
