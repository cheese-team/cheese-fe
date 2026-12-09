'use client';

import { useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { CategoryTabs } from '@/components/common/CategoryTabs';
import ListFilterBar from '@/components/common/ListFilterBar';
import { useCommunityPostNavigation } from './CommunityPostNavigationProvider';

import { useUpdateSearchParams } from '@/hooks/useUpdateSearchParams';
import {
  COMMUNITY_CATEGORY_TABS,
  COMMUNITY_SORT_OPTIONS,
  INFO_SORT_OPTIONS,
} from '../../_constants/community';

import { cn } from '@/lib/cn';

export default function CommunityLayoutContent({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { navigate } = useCommunityPostNavigation();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const updateSearchParams = useUpdateSearchParams();

  const pathDepth = pathname.split('/').filter(Boolean).length;
  const isCommunityListPage = pathDepth === 2;
  const isInfoPage = pathname.startsWith('/community/info');
  const isCreatePage = pathname.endsWith('/create');
  const isCommunityDetailPage = pathDepth === 3 && !isCreatePage;

  const sortOptions = isInfoPage ? INFO_SORT_OPTIONS : COMMUNITY_SORT_OPTIONS;
  const defaultSort = isInfoPage ? 'all' : 'latest';
  const communitySort = searchParams.get('sort') ?? defaultSort;
  const [communityKeyword, setCommunityKeyword] = useState(searchParams.get('keyword') ?? '');

  const activeCategory =
    COMMUNITY_CATEGORY_TABS.find((tab) => pathname.startsWith(tab.value))?.value ??
    '/community/jobs';

  const createPostHref = `${activeCategory}/create`;

  const handleChangeTab = (value: (typeof COMMUNITY_CATEGORY_TABS)[number]['value']) => {
    const nextPath = isCreatePage ? `${value}/create` : `${value}`;

    navigate(nextPath);
  };

  return (
    <div className="@container/community min-w-0">
      <div
        data-page-scroll
        className={cn(
          'flex h-[100cqh] flex-col overflow-y-auto px-4 pt-10 @3xl/community:px-6 @5xl/community:px-10',
          isCommunityListPage || isCommunityDetailPage
            ? '[scrollbar-gutter:stable]'
            : '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        )}
      >
        <div className="mx-auto mb-8 flex w-full max-w-[1100px] min-w-0 flex-1 flex-col gap-8">
          <div className="flex shrink-0 flex-col gap-5">
            {isCommunityListPage && (
              <ListFilterBar
                sortOptions={sortOptions}
                selectedSort={communitySort}
                searchValue={communityKeyword}
                searchPlaceholder="검색"
                searchHistories={['프론트엔드', '스터디 모집', '포트폴리오', '채용공고']}
                onSortChange={(value) => {
                  updateSearchParams('sort', value);
                }}
                onSearchChange={setCommunityKeyword}
                onSearchSubmit={(value) => {
                  updateSearchParams('keyword', value);
                }}
                onSearchHistorySelect={(value) => {
                  setCommunityKeyword(value);
                  updateSearchParams('keyword', value);
                }}
                actionButton={{
                  label: '생성',
                  onClick: () => {
                    router.push(createPostHref);
                  },
                }}
              />
            )}

            <CategoryTabs
              items={COMMUNITY_CATEGORY_TABS}
              activeValue={activeCategory}
              onChange={handleChangeTab}
            />
          </div>

          <div className="flex min-w-0 flex-1 flex-col pb-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
