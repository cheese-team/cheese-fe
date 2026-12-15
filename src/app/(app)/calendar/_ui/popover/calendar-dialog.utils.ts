import type { KeyboardEvent as ReactKeyboardEvent } from 'react';

/** 한글 조합 확정과 메모의 일반 줄바꿈은 편집기에 맡긴다. */
export function getCalendarDialogShortcut(event: KeyboardEvent, isTextInput: boolean) {
  if (event.isComposing || event.keyCode === 229 || event.repeat) return null;
  if (event.key === 'Escape') return 'close';
  if (event.key !== 'Enter' || event.altKey || event.shiftKey) return null;
  return isTextInput || event.ctrlKey || event.metaKey ? 'save' : null;
}

export function keepTabInsideDialog(event: ReactKeyboardEvent<HTMLDivElement>, busy = false) {
  if (event.key !== 'Tab') return;
  if (busy) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  const controls = event.currentTarget.querySelectorAll<HTMLElement>(
    ':is(button, input:not([type="hidden"]), textarea):enabled:not([tabindex="-1"])',
  );
  if (!controls.length) return;
  const first = controls[0];
  const last = controls[controls.length - 1];
  if (
    document.activeElement === event.currentTarget ||
    document.activeElement === (event.shiftKey ? first : last)
  ) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}

/** 포털 제거 이후에도 포커스가 비어 있을 때만 복원한다. */
export function restoreCalendarFocus(target: Element | null, closingPanel: Element | null) {
  if (!(target instanceof HTMLElement) || target === document.body) return;
  requestAnimationFrame(() => {
    if (
      !closingPanel?.isConnected &&
      target.isConnected &&
      document.activeElement === document.body
    ) {
      target.focus({ preventScroll: true });
    }
  });
}
