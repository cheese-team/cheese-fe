import type { Memo, MemoSavePayload } from '../_types/memo';

export type MemoWidgetDraft = {
  original?: Memo;
  needsResave?: boolean;
  initialContent: string;
  title: string;
  content: string;
  pinned: boolean;
};

function escapeHtml(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toMemoHtml(text: string) {
  const normalizedText = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  if (!normalizedText.trim()) return '';

  return normalizedText
    .split('\n')
    .map((line) => {
      if (!line.trim()) {
        return '<p><br /></p>';
      }

      return `<p>${escapeHtml(line)}</p>`;
    })
    .join('');
}

/** 위젯의 평문을 직접 편집했을 때만 원본 HTML을 교체한다. */
export function getMemoWidgetSavePayload(draft: MemoWidgetDraft): MemoSavePayload | null {
  const { original, content, pinned } = draft;
  const title = draft.title.trim();

  if (!title && !content.trim()) return null;

  const keepContent = original && content === draft.initialContent;

  if (
    !draft.needsResave &&
    keepContent &&
    title === original.title.trim() &&
    pinned === Boolean(original.pinned)
  ) {
    return null;
  }

  return {
    id: original?.id,
    createdAt: original?.createdAt,
    title: title || '제목',
    content: keepContent ? original.content : toMemoHtml(content),
    color: original?.color,
    pinned,
    imageSrc: original?.imageSrc,
    selected: original?.selected ?? false,
    deleted: original?.deleted ?? false,
  };
}
