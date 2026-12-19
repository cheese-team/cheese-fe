/** 날짜나 시간별로 나뉘어 표시되는 일정도 원본 ID당 하나의 삭제 요청만 허용한다. */
export async function deleteCalendarEventOnce(
  pendingIds: Set<string>,
  eventId: string,
  remove: () => Promise<unknown>,
): Promise<'success' | 'loading'> {
  if (pendingIds.has(eventId)) return 'loading';

  pendingIds.add(eventId);
  try {
    await remove();
    return 'success';
  } finally {
    pendingIds.delete(eventId);
  }
}
