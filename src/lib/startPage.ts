export const START_PAGE_OPTIONS = [
  { value: 'home', label: '홈', href: '/dashboard' },
  { value: 'calendar', label: '일정 관리', href: '/calendar' },
  { value: 'memo', label: '메모', href: '/memo' },
  { value: 'problem', label: '문제 풀이', href: '/problem' },
  { value: 'community', label: '커뮤니티', href: '/community' },
] as const;

export type StartPage = (typeof START_PAGE_OPTIONS)[number]['value'];

export function isStartPage(value: unknown): value is StartPage {
  return START_PAGE_OPTIONS.some((option) => option.value === value);
}

export function getStartPageHref(value: unknown) {
  return START_PAGE_OPTIONS.find((option) => option.value === value)?.href ?? '/dashboard';
}

export function getLoginDestination(value: unknown) {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    /[\\\u0000-\u0020]/.test(value)
  )
    return undefined;
  try {
    const url = new URL(value, 'https://local.invalid');
    if (
      !['/dashboard', '/calendar', '/memo', '/problem', '/community', '/mypage'].some(
        (path) => url.pathname === path || url.pathname.startsWith(`${path}/`),
      )
    )
      return undefined;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return undefined;
  }
}
