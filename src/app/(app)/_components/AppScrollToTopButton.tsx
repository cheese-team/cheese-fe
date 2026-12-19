'use client';

import { usePathname } from 'next/navigation';

import ScrollToTopButton from '@/components/common/ScrollToTopButton';

export default function AppScrollToTopButton() {
  const pathname = usePathname();

  const isMemoPage = pathname === '/memo';
  const isProblemListPage = pathname === '/problem';
  const isCommunityPage = pathname === '/community' || pathname.startsWith('/community/');

  const shouldShowButton = isMemoPage || isProblemListPage || isCommunityPage;

  if (!shouldShowButton) return null;

  // 열린 위젯 옆에 버튼을 놓으려면 사이드바(260px), 버튼(70px), 오른쪽 여백(477px)과 스크롤바 공간이 필요하다.
  return (
    <ScrollToTopButton
      scrollContainerSelector="#app-main [data-page-scroll]"
      className="group-has-[[data-memo-widget=open]]/floating:right-[477px] max-[52rem]:group-has-[[data-memo-widget=open]]/floating:hidden max-sm:bottom-[118px] max-sm:z-50 sm:group-has-[[data-memo-widget=closed]]/floating:right-[118px]"
    />
  );
}
