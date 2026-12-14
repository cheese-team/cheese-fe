'use client';

import type { CSSProperties, MouseEvent } from 'react';

import { DeleteIcon } from '@/assets/icons/calendar';
import { getEventColorTokens } from '../../_model/constants';
import type { EventColorId } from '../../_model/types';

type Props = {
  variant: 'month' | 'timegrid';
  title: string;
  colorId?: EventColorId;
  onDelete?: () => void;
};

export function CalendarEventChip({ variant, title, colorId, onDelete }: Props) {
  const color = getEventColorTokens(colorId);

  const stopCalendarInteraction = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div
      className={`calendar-event-chip calendar-event-chip--${variant}`}
      style={
        {
          '--calendar-event-bg-default': color.defaultBg,
          '--calendar-event-bg-hover': color.hoverBg,
          '--calendar-event-bg-selected': color.selectedBg,
          '--calendar-event-text-default': color.defaultText,
          '--calendar-event-text-selected': color.selectedText,
          '--calendar-event-border-default': color.defaultBorder,
          '--calendar-event-border-hover': color.hoverBorder,
          '--calendar-event-border-selected': color.selectedBorder,
        } as CSSProperties
      }
    >
      <span className="calendar-event-chip__title">{title}</span>

      <button
        type="button"
        data-calendar-event-delete
        disabled={!onDelete}
        onMouseDown={stopCalendarInteraction}
        onKeyDown={(event) => {
          // FullCalendar가 Enter와 Space의 기본 버튼 클릭을 취소하지 않도록 한다.
          if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
        }}
        onClick={(event) => {
          stopCalendarInteraction(event);
          onDelete?.();
        }}
        className="calendar-event-chip__delete"
        aria-label="일정 삭제"
      >
        <DeleteIcon
          width={14}
          height={14}
          className="calendar-event-chip__delete-icon"
          strokeWidth={1.6}
        />
      </button>
    </div>
  );
}
