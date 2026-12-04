'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

import { ApiError } from '@/api/client';
import type { ApiProblemSetSummary } from '@/api/problem.api';
import CommunityListState from '@/app/(app)/community/_components/CommunityListState';
import {
  PROBLEM_MAIN_CATEGORY_TABS,
  PROBLEM_SORT_OPTIONS,
} from '@/app/(app)/problem/_constants/problemFilters';
import { formatProblemDate, mapProblemSetSummary } from '@/app/(app)/problem/_utils/mapProblemApi';
import { Button } from '@/components/common/Button';
import CategoryTabs from '@/components/common/CategoryTabs';
import { Chip } from '@/components/common/Chip';
import { useSearchHistories } from '@/hooks/useSearchHistories';
import { useAdminProblemSets } from '@/queries/admin/useAdminProblemSets';
import { useCurrentUser } from '@/queries/auth/useCurrentUser';

import MypageListFilterBar from '../../_components/MypageListFilterBar';
import CreateProblemSetModal from './_components/CreateProblemSetModal';
import AddProblemQuestionsModal from './_components/AddProblemQuestionsModal';
import DeleteProblemSetConfirm from './_components/DeleteProblemSetConfirm';

const SORT_OPTIONS = PROBLEM_SORT_OPTIONS.filter((option) => option.value !== 'progressDate');
const EMPTY_SEARCH_HISTORIES: readonly string[] = [];

function getCategoryLabel(category: string) {
  return (
    PROBLEM_MAIN_CATEGORY_TABS.find((tab) => tab.value === category.trim().toLowerCase())?.label ??
    category
  );
}

export default function AdminProblemPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedProblemSet, setSelectedProblemSet] = useState<ApiProblemSetSummary | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApiProblemSetSummary | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const listRef = useRef<HTMLElement>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [sort, setSort] = useState<(typeof SORT_OPTIONS)[number]['value']>('latest');
  const [keyword, setKeyword] = useState('');
  const { histories, addHistory } = useSearchHistories('admin-problems', EMPTY_SEARCH_HISTORIES);

  const currentUser = useCurrentUser();
  const isAdmin = currentUser.isSuccess && currentUser.data.account.isAdmin === true;
  const list = useAdminProblemSets({
    userId: currentUser.data?.account.userId,
    enabled: isAdmin,
  });
  const error = currentUser.error ?? list.error;

  const problemSets = list.data ?? [];
  const categories = [...new Set(problemSets.map((problemSet) => problemSet.category))];
  const effectiveCategory = category !== null && categories.includes(category) ? category : null;
  const categoryTabs = [
    { label: '전체', value: '' },
    ...categories.map((value) => ({ label: getCategoryLabel(value), value })),
  ];
  const normalizedKeyword = keyword.trim().toLowerCase();
  const filteredProblemSets = problemSets
    .filter(
      (problemSet) =>
        (effectiveCategory === null || problemSet.category === effectiveCategory) &&
        [problemSet.title, getCategoryLabel(problemSet.category), problemSet.subCategory].some(
          (value) => value.toLowerCase().includes(normalizedKeyword),
        ),
    )
    .sort((a, b) =>
      sort === 'name'
        ? a.title.localeCompare(b.title, 'ko')
        : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

  const handleSearchSubmit = (value: string) => {
    const query = value.trim();
    addHistory(query);
    setKeyword(query);
  };

  if (error instanceof ApiError && error.status === 401) {
    return (
      <div role="alert">
        <CommunityListState type="error" message="다시 로그인해 주세요." />
        <Button asChild variant="outlineGray" size={36} paddingX={16}>
          <Link href="/login">로그인하기</Link>
        </Button>
      </div>
    );
  }

  if ((currentUser.isSuccess && !isAdmin) || (error instanceof ApiError && error.status === 403)) {
    return (
      <div role="alert">
        <CommunityListState type="error" message="관리자 계정만 문제집을 관리할 수 있습니다." />
      </div>
    );
  }

  if (currentUser.isError) {
    return (
      <div role="alert">
        <CommunityListState
          type="error"
          message="로그인 정보를 확인하지 못했습니다."
          onRetry={() => {
            if (!currentUser.isFetching) void currentUser.refetch();
          }}
        />
      </div>
    );
  }

  if (currentUser.isPending || list.isPending) {
    return (
      <div role="status">
        <CommunityListState type="loading" message="문제집 목록을 불러오는 중입니다." />
      </div>
    );
  }

  return (
    <section
      ref={listRef}
      tabIndex={-1}
      aria-label="관리자 문제집 목록"
      className="flex min-w-0 flex-col gap-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <CategoryTabs
          items={categoryTabs}
          activeValue={effectiveCategory ?? ''}
          onChange={(value) => setCategory(value || null)}
          size="sm"
          className="flex-wrap"
        />
        <Button
          type="button"
          size={36}
          paddingX={16}
          onClick={() => {
            setStatusMessage('');
            setIsCreateOpen(true);
          }}
        >
          문제집 등록
        </Button>
      </div>
      {statusMessage && (
        <p role="status" className="text-text-success text-sm">
          {statusMessage}
        </p>
      )}
      {isCreateOpen && isAdmin && currentUser.data && (
        <CreateProblemSetModal
          key={currentUser.data.account.userId}
          userId={currentUser.data.account.userId}
          onClose={() => setIsCreateOpen(false)}
          onCreated={() => {
            setIsCreateOpen(false);
            setCategory(null);
            setKeyword('');
            setSort('latest');
            setStatusMessage('문제집이 등록되었습니다.');
          }}
        />
      )}
      {selectedProblemSet && isAdmin && currentUser.data && (
        <AddProblemQuestionsModal
          key={`${currentUser.data.account.userId}-${selectedProblemSet.id}`}
          userId={currentUser.data.account.userId}
          problemSet={selectedProblemSet}
          onClose={() => setSelectedProblemSet(null)}
          onAdded={(count) => {
            setSelectedProblemSet(null);
            setStatusMessage(`${count}개 문항을 추가했습니다.`);
          }}
        />
      )}
      {deleteTarget && isAdmin && currentUser.data && (
        <DeleteProblemSetConfirm
          key={`${currentUser.data.account.userId}-${deleteTarget.id}`}
          userId={currentUser.data.account.userId}
          problemSet={deleteTarget}
          fallbackFocusRef={listRef}
          onClose={() => setDeleteTarget(null)}
          onDeleted={(alreadyDeleted) => {
            setDeleteTarget(null);
            setCategory((previous) =>
              problemSets.some((item) => item.id !== deleteTarget.id && item.category === previous)
                ? previous
                : null,
            );
            setStatusMessage(
              alreadyDeleted
                ? '이미 삭제된 문제집을 목록에서 정리했습니다.'
                : '문제집이 삭제되었습니다.',
            );
          }}
        />
      )}
      <MypageListFilterBar
        sortOptions={SORT_OPTIONS}
        selectedSort={sort}
        onSortChange={setSort}
        searchValue={keyword}
        searchPlaceholder="문제집 제목 또는 분류 검색"
        searchHistories={histories}
        onSearchSubmit={handleSearchSubmit}
        onSearchClear={() => setKeyword('')}
        searchClassName="w-full sm:w-[400px]"
        className="flex-wrap gap-3"
      />

      {list.isError && (
        <div role="alert">
          <CommunityListState
            type="error"
            message="문제집 목록을 불러오지 못했습니다."
            onRetry={() => {
              if (!list.isFetching) void list.refetch();
            }}
          />
        </div>
      )}

      {list.data && (
        <>
          <p role="status" className="text-text-muted text-sm">
            총 {filteredProblemSets.length}개
          </p>

          {filteredProblemSets.length === 0 ? (
            <CommunityListState
              type="empty"
              message={
                problemSets.length === 0
                  ? '등록된 문제집이 없습니다.'
                  : '검색 조건에 맞는 문제집이 없습니다.'
              }
            />
          ) : (
            <div className="border-border overflow-x-auto rounded-[10px] border">
              <table className="w-full min-w-[800px] table-fixed text-left text-sm">
                <caption className="sr-only">문제집 제목, 분류, 문항 수, 등록일과 관리</caption>
                <thead className="bg-gray-100 text-gray-700">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">
                      문제집
                    </th>
                    <th scope="col" className="w-[160px] px-4 py-3 text-center font-medium">
                      분류
                    </th>
                    <th scope="col" className="w-[80px] px-4 py-3 text-center font-medium">
                      문항 수
                    </th>
                    <th scope="col" className="w-[116px] px-4 py-3 text-center font-medium">
                      등록일
                    </th>
                    <th scope="col" className="w-[160px] px-4 py-3 text-center font-medium">
                      관리
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProblemSets.map((problemSet) => (
                    <tr key={problemSet.id} className="border-border border-t">
                      <th scope="row" className="px-4 py-4 font-medium">
                        <div className="flex items-center gap-3">
                          <Image
                            src={
                              problemSet.thumbnailUrl ||
                              `/images/problem/${mapProblemSetSummary(problemSet).thumbnailType}.png`
                            }
                            alt=""
                            width={64}
                            height={40}
                            className="h-10 w-16 shrink-0 rounded-[5px] object-cover"
                          />
                          <span className="min-w-0 wrap-anywhere">{problemSet.title}</span>
                        </div>
                      </th>
                      <td className="px-4 py-4 text-center">
                        <Chip className="bg-gray-100">{getCategoryLabel(problemSet.category)}</Chip>
                      </td>
                      <td className="px-4 py-4 text-center tabular-nums">
                        {problemSet.totalQuestionCount}
                      </td>
                      <td className="px-4 py-4 text-center text-gray-600">
                        <time dateTime={problemSet.createdAt}>
                          {formatProblemDate(problemSet.createdAt)}
                        </time>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <Button
                            type="button"
                            variant="outlineGray"
                            size={28}
                            paddingX={12}
                            aria-label={`${problemSet.title} 문항 추가`}
                            onClick={() => {
                              setStatusMessage('');
                              setSelectedProblemSet(problemSet);
                            }}
                          >
                            문항 추가
                          </Button>
                          <Button
                            type="button"
                            variant="outlineGray"
                            size={28}
                            paddingX={12}
                            className="text-error"
                            aria-label={`${problemSet.title} 삭제`}
                            onClick={() => {
                              setStatusMessage('');
                              setDeleteTarget(problemSet);
                            }}
                          >
                            삭제
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}
