import type { Memo } from '../_types/memo';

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

function getTitleFromContent(text: string) {
  if (!text) return DEFAULT_MEMO_TITLE;
  if (text.length <= PREVIEW_TITLE_LENGTH) return text;

  let title = '';
  let length = 0;
  for (const part of titleSegmenter?.segment(text) ?? text) {
    if (length === PREVIEW_TITLE_LENGTH) return `${title.trimEnd()}…`;
    title += typeof part === 'string' ? part : part.segment;
    length++;
  }
  return title;
}

export function getMemoPreview(memo: Pick<Memo, 'title' | 'content'>) {
  const title = memo.title.trim();
  const content = stripHtml(memo.content);

  // 제목을 비우면 '제목'으로 저장되므로 미리보기에서만 본문으로 대체한다.
  return {
    title: title && title !== DEFAULT_MEMO_TITLE ? title : getTitleFromContent(content),
    content,
  };
}

export function formatMemoDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');

  return `${year}. ${month}. ${day}`;
}
