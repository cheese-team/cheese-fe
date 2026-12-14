/** 소유자를 알 수 없는 기존 공용 키는 읽거나 이관하지 않는다. */
export function getSearchHistoryKey(scope: string, userId?: string) {
  if (!userId?.trim()) return null;

  return `cheese:search-histories:v2:${encodeURIComponent(userId)}:${encodeURIComponent(scope)}`;
}

export function readSearchHistory(key: string | null) {
  if (!key || typeof window === 'undefined') return null;

  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeSearchHistory(key: string | null, histories: readonly string[]) {
  if (!key || typeof window === 'undefined') return false;

  try {
    window.localStorage.setItem(key, JSON.stringify(histories));
    return true;
  } catch {
    // 저장소 접근이 제한되거나 용량이 부족해도 검색은 계속한다.
    return false;
  }
}
