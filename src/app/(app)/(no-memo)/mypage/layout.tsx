'use client';

import { useRef } from 'react';
import { usePathname } from 'next/navigation';

import ScrollToTopButton from '@/components/common/ScrollToTopButton';
import MypageHeaderTitle from './_components/Layout/MypageHeaderTitle';
import MyPageSidebar from './_components/Layout/MypageSidebar';

export default function MyPageLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const isMyPageMain = pathname === '/mypage';
  const isAdminPage = pathname.startsWith('/mypage/admin/');

  const contentRef = useRef<HTMLDivElement>(null);

  const resetScroll = () => {
    contentRef.current?.scrollTo({ top: 0 });
  };

  return (
    <div className="bg-background-2 flex min-h-[100cqh] items-center justify-center px-8 py-6">
      <div className="flex h-[70cqh] max-h-[780px] min-h-[560px] w-full max-w-[1200px] overflow-hidden rounded-[10px] border border-gray-300 bg-white">
        <aside className="w-[200px] shrink-0 border-r border-gray-300">
          <MyPageSidebar onMenuClick={resetScroll} />
        </aside>

        <div className="relative flex min-w-0 flex-1 flex-col">
          <div
            data-page-scroll
            ref={contentRef}
            className="flex min-w-0 flex-1 flex-col overflow-y-auto p-10"
          >
            <div className={isMyPageMain ? 'mb-8' : 'mb-5'}>
              <MypageHeaderTitle />
            </div>
            {children}
          </div>

          {isAdminPage && (
            <ScrollToTopButton
              scrollContainerSelector="#app-main [data-page-scroll]"
              className="absolute"
            />
          )}
        </div>
      </div>
    </div>
  );
}
