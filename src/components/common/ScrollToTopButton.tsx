'use client';

import { useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';

import { cn } from '@/lib/cn';

import ArrowIcon from '@/assets/icons/common/arrow.svg';

type ScrollToTopButtonProps = {
  className?: string;
  scrollContainerSelector?: string;
};

function subscribe(onStoreChange: () => void) {
  // 내부 스크롤 영역의 이벤트도 감지하기 위해 캡처 단계에서 구독한다.
  document.addEventListener('scroll', onStoreChange, { capture: true, passive: true });
  window.addEventListener('resize', onStoreChange);

  return () => {
    document.removeEventListener('scroll', onStoreChange, true);
    window.removeEventListener('resize', onStoreChange);
  };
}

/**
 * 스크롤 위치가 200px 이상일 때 노출되며,
 * 브라우저 및 지정된 스크롤 영역을 최상단으로 이동시킨다.
 */
export default function ScrollToTopButton({
  className,
  scrollContainerSelector,
}: ScrollToTopButtonProps) {
  // 페이지 이동 시 변경된 스크롤 영역을 다시 확인하기 위해 경로 변경을 구독한다.
  usePathname();

  const getScrollContainers = () =>
    scrollContainerSelector
      ? Array.from(document.querySelectorAll<HTMLElement>(scrollContainerSelector))
      : [];

  const isVisible = useSyncExternalStore(
    subscribe,
    () =>
      window.scrollY >= 200 || getScrollContainers().some((element) => element.scrollTop >= 200),
    () => false,
  );

  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    getScrollContainers().forEach((element) => {
      element.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  if (!isVisible) return null;

  return (
    <button
      type="button"
      aria-label="최상단으로 이동"
      onClick={handleScrollToTop}
      className={cn(
        'hover:border-secondary-700 hover:text-secondary-700 fixed right-[36px] bottom-[36px] z-40 flex h-[70px] w-[70px] items-center justify-center rounded-full border border-gray-300 bg-white text-gray-600 transition-colors',
        className,
      )}
    >
      <ArrowIcon className="block h-[24px] w-[14px] shrink-0 rotate-90" aria-hidden="true" />
    </button>
  );
}
