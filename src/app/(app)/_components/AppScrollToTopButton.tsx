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

  return (
    <ScrollToTopButton
      scrollContainerSelector="#app-main [data-page-scroll]"
      className="group-has-[[data-memo-widget=closed]]/floating:right-[118px] group-has-[[data-memo-widget=open]]/floating:right-[477px]"
    />
  );
}
