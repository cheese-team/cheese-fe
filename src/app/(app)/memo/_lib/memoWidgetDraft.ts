import type { Memo, MemoMutationStatus, MemoSavePayload } from '../_types/memo';

export type MemoWidgetDraft = {
  original?: Memo;
  needsResave?: boolean;
  isMissing?: boolean;
  initialContent: string;
  title: string;
  content: string;
  pinned: boolean;
};

type MemoWidgetActions = {
  saveMemo: (payload: MemoSavePayload, original?: Memo) => Promise<MemoMutationStatus>;
  deleteMemo: (id: string) => Promise<MemoMutationStatus>;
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

/** 처리가 끝났으면 null, 실패하면 편집을 계속할 초안을 돌려준다. */
export async function finishMemoWidgetDraft(
  draft: MemoWidgetDraft,
  action: 'save' | 'delete',
  { saveMemo, deleteMemo }: MemoWidgetActions,
): Promise<MemoWidgetDraft | null> {
  let status: MemoMutationStatus;
  try {
    if (action === 'delete') {
      if (!draft.original || draft.isMissing) return null;
      status = await deleteMemo(draft.original.id);
    } else {
      const payload = getMemoWidgetSavePayload(draft);
      if (!payload) return null;
      status = await saveMemo(payload, draft.original);
    }
  } catch {
    status = 'error';
  }

  if (status === 'success') return null;
  if (status === 'not-found') {
    return action === 'delete' ? null : { ...draft, isMissing: true, needsResave: true };
  }
  // 고정 요청만 실패한 경우 제목과 본문은 이미 서버에 반영됐을 수 있다.
  return action === 'save' && status === 'error' ? { ...draft, needsResave: true } : draft;
}
