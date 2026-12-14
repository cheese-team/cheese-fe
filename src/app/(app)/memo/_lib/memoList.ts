import type { Memo } from '../_types/memo';

export type MemoFilter = 'all' | 'pinned' | 'deleted';
export type MemoSortOrder = 'latest' | 'oldest';

function parseMemoDateValue(dateText: string) {
  const timestamp = Date.parse(dateText);

  if (!Number.isNaN(timestamp)) {
    return timestamp;
  }

  const [year, month, date] = dateText.match(/\d+/g)?.map(Number) ?? [];

  if (!year || !month || !date) {
    return 0;
  }

  const fallback = new Date(year, month - 1, date).getTime();
  return Number.isFinite(fallback) ? fallback : 0;
}

export function createMemoListItem(memo: Memo, preview: Pick<Memo, 'title' | 'content'>) {
  return {
    memo,
    preview,
    timestamp: parseMemoDateValue(memo.createdAt),
    searchTitle: preview.title.toLowerCase(),
    searchContent: preview.content.toLowerCase(),
  };
}

type MemoListItem = ReturnType<typeof createMemoListItem>;

export function sortMemoList(items: readonly MemoListItem[], order: MemoSortOrder) {
  const direction = order === 'latest' ? -1 : 1;
  return [...items].sort((a, b) => (a.timestamp - b.timestamp) * direction);
}

export function filterMemoList(items: readonly MemoListItem[], filter: MemoFilter, search: string) {
  const keyword = search.trim().toLowerCase();
  const showDeleted = filter === 'deleted';

  return items.filter(({ memo, searchTitle, searchContent }) => {
    if (Boolean(memo.deleted) !== showDeleted) return false;
    if (filter === 'pinned' && !memo.pinned) return false;

    return !keyword || searchTitle.includes(keyword) || searchContent.includes(keyword);
  });
}
