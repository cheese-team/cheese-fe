import type { RefObject } from 'react';

/** 팝오버가 다시 렌더링되기 전의 연속 클릭도 같은 저장 요청으로 처리한다. */
export async function saveCalendarEventOnce(
  savingRef: RefObject<boolean>,
  onCommit: () => Promise<void>,
  onSavingChange: (isSaving: boolean) => void,
) {
  if (savingRef.current) return;

  savingRef.current = true;
  try {
    onSavingChange(true);
    await onCommit();
  } finally {
    savingRef.current = false;
    onSavingChange(false);
  }
}
