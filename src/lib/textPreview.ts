import { graphemeSegments } from 'unicode-segmenter/grapheme';

const DEFAULT_MEMO_TITLE = '제목';
const PREVIEW_TITLE_LENGTH = 20;
const titleSegmenter =
  typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('ko', { granularity: 'grapheme' })
    : null;

export function stripHtml(html: string) {
  if (!html) return '';

  return html
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/p>/gi, ' ')
    .replace(/<\/div>/gi, ' ')
    .replace(/<\/li>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function getTitleFromContent(text: string, fallback: string) {
  if (!text) return fallback;
  if (text.length <= PREVIEW_TITLE_LENGTH) return text;

  let title = '';
  let length = 0;
  for (const { segment } of titleSegmenter?.segment(text) ?? graphemeSegments(text)) {
    if (length === PREVIEW_TITLE_LENGTH) return `${title.trimEnd()}…`;
    title += segment;
    length++;
  }
  return title;
}

export function getMemoPreview(memo: { title: string; content: string }) {
  const title = memo.title.trim();
  const content = stripHtml(memo.content);

  // 제목을 비우면 '제목'으로 저장되므로 미리보기에서만 본문으로 대체한다.
  return {
    title:
      title && title !== DEFAULT_MEMO_TITLE
        ? title
        : getTitleFromContent(content, DEFAULT_MEMO_TITLE),
    content,
  };
}

export function getCalendarEventTitle(title?: string | null, memo?: string | null) {
  const trimmedTitle = title?.trim();
  if (trimmedTitle) return trimmedTitle;

  // 일정 메모는 일반 텍스트이므로 꺾쇠와 특수 문자를 그대로 표시한다.
  const content = memo?.replace(/\s+/g, ' ').trim() ?? '';
  return getTitleFromContent(content, '제목 없는 일정');
}
