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
import { useMemoStore, type MemoSavePayload } from '../_store/MemoStoreProvider';
import type { Memo } from '../_types/memo';

const PAGE_SIZE = 15;

export function MemoPageView() {
  const { sessionUserId } = useMemoStore();
  return <MemoPageContent key={sessionUserId} />;
}

function MemoPageContent() {
  const {
    memos,
    selectedIds,
    isLoading,
    errorMessage,
    saveMemo,
    toggleSelectMemo,
    selectMemos,
    togglePinMemo,
    deleteMemo,
    deleteSelectedMemos,
    restoreMemo,
    permanentDeleteMemo,
  } = useMemoStore();

  const [filter, setFilter] = useState<MemoFilter>('all');
  const [sortOrder, setSortOrder] = useState<MemoSortOrder>('latest');
  const [searchValue, setSearchValue] = useState('');
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingMemo, setEditingMemo] = useState<Memo | null>(null);
  const [isDeleteSelectedWarningVisible, setIsDeleteSelectedWarningVisible] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const scrollAreaRef = useRef<HTMLDivElement | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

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

  const handleDelete = async (id: string) => {
    setIsDeleteSelectedWarningVisible(false);
    const status = await deleteMemo(id);

    if (status === 'success' || status === 'not-found') {
      resetVisibleMemos();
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

  const handleRestore = (id: string) => {
    void restoreMemo(id).then((status) => {
      if (status === 'success' || status === 'not-found') {
        resetVisibleMemos();
      }
    });
  };

  const handlePermanentDelete = (id: string) => {
    void permanentDeleteMemo(id).then((status) => {
      if (status === 'success' || status === 'not-found') {
        resetVisibleMemos();
      }
    });
  };

  const handleOpenCreateEditor = () => {
    setIsDeleteSelectedWarningVisible(false);
    setEditingMemo(null);
    setIsEditorOpen(true);
  };

  const handleOpenEditEditor = (memo: Memo) => {
    setIsDeleteSelectedWarningVisible(false);
    setEditingMemo(memo);
    setIsEditorOpen(true);
  };

  const handleSubmitMemo = async (nextMemo: MemoSavePayload) => {
    const status = await saveMemo(nextMemo);

    if (status === 'success') {
      resetVisibleMemos();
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
    <main className="relative flex h-[100cqh] min-h-0 min-w-[320px] flex-col overflow-hidden bg-white">
      {errorMessage ? (
        <div
          role="alert"
          aria-live="assertive"
          className="bg-tag-red-100 text-error absolute top-[20px] left-1/2 z-[60] flex min-h-[44px] -translate-x-1/2 items-center rounded-[8px] px-[18px] py-[10px] text-[14px] leading-[20px] font-medium whitespace-nowrap shadow-[0_6px_20px_rgba(15,23,42,0.14)]"
        >
          {errorMessage}
        </div>
      ) : isDeleteSelectedWarningVisible ? (
        <div
          role="alert"
          aria-live="assertive"
          className="bg-tag-red-100 text-error pointer-events-none absolute top-[20px] left-1/2 z-[60] flex min-h-[44px] -translate-x-1/2 items-center rounded-[8px] px-[18px] py-[10px] text-[14px] leading-[20px] font-medium whitespace-nowrap shadow-[0_6px_20px_rgba(15,23,42,0.14)]"
        >
          선택한 메모를 삭제하시겠습니까? 삭제 버튼을 한 번 더 눌러주세요.
        </div>
      ) : null}

      <div className="shrink-0 px-6 pt-6 xl:px-[56px] xl:pt-10">
        <MemoToolbar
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
        data-page-scroll
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-[80px] [scrollbar-width:none] xl:px-[56px] [&::-webkit-scrollbar]:hidden"
      >
        {isLoading ? (
          <section className="mx-auto flex h-[320px] max-w-[1320px] items-center justify-center rounded-[10px] border border-gray-300 bg-white">
            <p className="text-[15px] font-medium text-gray-500">메모를 불러오는 중...</p>
          </section>
        ) : filteredMemos.length === 0 ? (
          <section className="mx-auto flex h-[320px] max-w-[1320px] items-center justify-center rounded-[10px] border border-gray-300 bg-white">
            <p className="text-[15px] font-medium text-gray-500">조건에 맞는 메모가 없습니다.</p>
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
        onClose={() => setIsEditorOpen(false)}
        onSubmit={handleSubmitMemo}
        onDelete={handleDelete}
      />
    </main>
  );
}
