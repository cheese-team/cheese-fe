'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from 'react';

import {
  dropdownContentStyle,
  dropdownOptionInteractiveStyle,
  dropdownOptionStyle,
} from '@/components/common/styles/dropdown';

import { cn } from '@/lib/cn';

import { useSearchHistories } from '@/hooks/useSearchHistories';

import CreateIcon from '@/assets/icons/memo/create.svg';
import MemoCheckIcon from '@/assets/icons/memo/check.svg';
import MemoDeleteIcon from '@/assets/icons/memo/delete.svg';
import FilterChevronIcon from '@/assets/icons/memo/filter-chevron.svg';
import MemoFilterIcon from '@/assets/icons/memo/filter.svg';
import MemoPinFilledIcon from '@/assets/icons/memo/pin-filled.svg';
import MemoPinIcon from '@/assets/icons/memo/pin.svg';
import MemoSearchIcon from '@/assets/icons/memo/search.svg';

import type { MemoFilter, MemoSortOrder } from '../_lib/memoList';

type MemoToolbarProps = {
  createButtonRef: Ref<HTMLButtonElement>;
  filter: MemoFilter;
  sortOrder: MemoSortOrder;
  searchValue: string;
  selectedCount: number;
  selectModeActive: boolean;
  onChangeFilter: (filter: MemoFilter) => void;
  onChangeSortOrder: (sortOrder: MemoSortOrder) => void;
  onChangeSearchValue: (value: string) => void;
  onToggleSelectMode: () => void;
  onDeleteSelected: () => void;
  onCreate: () => void;
};

const SORT_OPTIONS: Array<{ label: string; value: MemoSortOrder }> = [
  { label: '최신순', value: 'latest' },
  { label: '오래된순', value: 'oldest' },
];

const MEMO_SEARCH_HISTORIES = ['면접', '포트폴리오', '일정', 'CSS', 'Next.js'] as const;

function DropdownChevron({ open }: { open: boolean }) {
  return (
    <span className="flex size-6 shrink-0 items-center justify-center">
      <FilterChevronIcon
        aria-hidden="true"
        className={cn(
          'block h-6 w-2.5 shrink-0 origin-center transition-transform',
          open && 'rotate-180',
        )}
      />
    </span>
  );
}

function ToolbarIconButton({
  active,
  disabled,
  children,
  label,
  onClick,
}: {
  active?: boolean;
  disabled?: boolean;
  children: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'rounded-panel flex h-11 w-12 items-center justify-center border bg-white transition-colors',
        active
          ? 'border-secondary-600 text-secondary-600 border-2'
          : 'hover:border-secondary-600 hover:text-secondary-600 border-gray-400 text-gray-500',
        disabled && 'cursor-not-allowed opacity-40 hover:border-gray-400 hover:text-gray-500',
      )}
    >
      <span className="flex size-6 items-center justify-center [&>svg]:block [&>svg]:shrink-0">
        {children}
      </span>
    </button>
  );
}

function useToolbarDropdown<T extends HTMLElement>() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<T>(null);

  useEffect(() => {
    if (!open) return;

    const closeOutside = (event: Event) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    return () => {
      document.removeEventListener('mousedown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  };

  const handleEscape = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!open || event.key !== 'Escape' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    close();
  };

  return { open, setOpen, rootRef, triggerRef, close, handleEscape };
}

function SortDropdown({
  value,
  onChange,
}: {
  value: MemoSortOrder;
  onChange: (value: MemoSortOrder) => void;
}) {
  const { open, setOpen, rootRef, triggerRef, close, handleEscape } =
    useToolbarDropdown<HTMLButtonElement>();
  const selectedLabel = SORT_OPTIONS.find((option) => option.value === value)?.label ?? '최신순';

  return (
    <div ref={rootRef} onKeyDown={handleEscape} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={`메모 정렬: ${selectedLabel}`}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'rounded-panel flex h-11 w-[68px] items-center justify-center gap-4 border bg-white px-3 transition-colors',
          open
            ? 'border-secondary-600 text-secondary-600 border-2 px-[11px]'
            : 'hover:border-secondary-600 hover:text-secondary-600 border-gray-400 text-gray-500',
        )}
      >
        <MemoFilterIcon className="h-6 w-4 shrink-0 [&_path]:fill-current" aria-hidden="true" />
        <FilterChevronIcon
          className={cn(
            'h-6 w-2.5 shrink-0 transition-transform [&_path]:fill-current',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          className={cn(
            dropdownContentStyle,
            'shadow-floating absolute top-[52px] left-0 z-30 flex w-[200px] flex-col gap-2 overflow-hidden',
          )}
        >
          {SORT_OPTIONS.map((option) => {
            const selected = option.value === value;

            return (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  onChange(option.value);
                  close();
                }}
                className={cn(
                  dropdownOptionStyle,
                  dropdownOptionInteractiveStyle,
                  selected && 'bg-gray-200',
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function MemoSearchBox({
  value,
  histories,
  onChange,
  onSubmit,
}: {
  value: string;
  histories: readonly string[];
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
}) {
  const { open, setOpen, rootRef, triggerRef, close, handleEscape } =
    useToolbarDropdown<HTMLInputElement>();

  const handleSubmit = (keyword: string) => {
    onSubmit(keyword);
    close();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key !== 'Enter') return;

    event.preventDefault();
    handleSubmit(value);
  };

  return (
    <div
      ref={rootRef}
      onKeyDown={handleEscape}
      className="relative order-last w-full max-w-[500px] min-w-[240px] @min-[640px]:order-none @min-[640px]:flex-1"
    >
      <div
        className={cn(
          'rounded-panel focus-within:border-secondary-800 focus-within:ring-secondary-800 flex h-11 w-full items-center gap-2 border p-3 text-gray-500 transition-colors focus-within:ring-1 focus-within:ring-inset',
          open ? 'border-secondary-700' : 'border-gray-400',
        )}
      >
        <MemoSearchIcon className="size-5 shrink-0" aria-hidden="true" />

        <input
          ref={triggerRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="메모 검색"
          placeholder="메모 검색"
          className="h-5 min-w-0 flex-1 bg-transparent text-[14px] leading-5 font-medium tracking-[-0.02em] text-gray-800 outline-none placeholder:text-gray-500"
        />

        <button
          type="button"
          aria-label={open ? '메모 검색 기록 닫기' : '메모 검색 기록 열기'}
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className="hover:text-secondary-700 flex size-6 shrink-0 items-center justify-center text-gray-500 transition-colors"
        >
          <DropdownChevron open={open} />
        </button>
      </div>

      {open ? (
        <div
          className={cn(
            dropdownContentStyle,
            'shadow-floating absolute top-[52px] left-0 z-40 w-full overflow-hidden px-0',
          )}
        >
          <div className="px-[14px] pb-[6px] text-[12px] font-medium text-gray-500">
            최근 검색어
          </div>

          {histories.length > 0 ? (
            <div className="max-h-[180px] overflow-y-auto">
              {histories.map((history) => (
                <button
                  key={history}
                  type="button"
                  onClick={() => handleSubmit(history)}
                  className="flex min-h-[34px] w-full items-center px-[14px] text-left text-[13px] font-medium wrap-anywhere text-gray-700 transition-colors hover:bg-gray-100 hover:text-gray-950 focus-visible:-outline-offset-2"
                >
                  {history}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex h-[42px] items-center px-[14px] text-[13px] font-medium text-gray-500">
              최근 검색어가 없습니다.
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

export function MemoToolbar({
  createButtonRef,
  filter,
  sortOrder,
  searchValue,
  selectedCount,
  selectModeActive,
  onChangeFilter,
  onChangeSortOrder,
  onChangeSearchValue,
  onToggleSelectMode,
  onDeleteSelected,
  onCreate,
}: MemoToolbarProps) {
  const isPinnedActive = filter === 'pinned';
  const isDeletedActive = filter === 'deleted';

  const { histories: memoSearchHistories, addHistory: addMemoSearchHistory } = useSearchHistories(
    'memo',
    MEMO_SEARCH_HISTORIES,
  );

  const handleSearchSubmit = (value: string) => {
    const normalizedValue = value.trim();

    if (normalizedValue) {
      addMemoSearchHistory(normalizedValue);
    }

    onChangeSearchValue(normalizedValue);
  };

  return (
    <div className="@container mx-auto mb-10 flex w-full max-w-[864px] flex-wrap items-center justify-center gap-5">
      <div className="flex shrink-0 items-center gap-3">
        <SortDropdown value={sortOrder} onChange={onChangeSortOrder} />

        <div className="flex items-center gap-3">
          <ToolbarIconButton
            label="고정 메모 보기"
            active={isPinnedActive}
            onClick={() => onChangeFilter(isPinnedActive ? 'all' : 'pinned')}
          >
            {isPinnedActive ? (
              <MemoPinFilledIcon className="h-[14.93px] w-[14.966px]" aria-hidden="true" />
            ) : (
              <MemoPinIcon className="h-[14.93px] w-[14.966px]" aria-hidden="true" />
            )}
          </ToolbarIconButton>

          <ToolbarIconButton
            label={selectModeActive ? '전체 선택 해제' : '전체 선택'}
            active={selectModeActive}
            onClick={onToggleSelectMode}
          >
            <MemoCheckIcon
              className={cn(
                'size-4',
                selectModeActive &&
                  '[&_rect:first-of-type]:fill-secondary-600 [&_rect:nth-of-type(2)]:stroke-secondary-600 [&_path]:fill-white',
              )}
              aria-hidden="true"
            />
          </ToolbarIconButton>

          <ToolbarIconButton
            label={selectedCount > 0 ? '선택한 메모 삭제' : '삭제된 메모 보기'}
            active={isDeletedActive}
            onClick={() => {
              if (selectedCount > 0) {
                onDeleteSelected();
                return;
              }

              onChangeFilter(isDeletedActive ? 'all' : 'deleted');
            }}
          >
            <MemoDeleteIcon className="h-4 w-[13.6px]" aria-hidden="true" />
          </ToolbarIconButton>
        </div>
      </div>

      <MemoSearchBox
        value={searchValue}
        histories={memoSearchHistories}
        onChange={onChangeSearchValue}
        onSubmit={handleSearchSubmit}
      />

      <button
        ref={createButtonRef}
        type="button"
        onClick={onCreate}
        className="bg-secondary-600 rounded-panel flex h-11 w-[76px] shrink-0 items-center justify-center gap-1 px-3 text-[14px] leading-6 font-medium tracking-[-0.02em] text-white"
      >
        <span className="flex size-6 shrink-0 items-center justify-center">
          <CreateIcon className="size-6" aria-hidden="true" />
        </span>
        생성
      </button>
    </div>
  );
}
