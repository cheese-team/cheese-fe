'use client';

import { useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';
import { CollapsibleColorPicker } from '@/components/common/CollapsibleColorPicker';
import { CalendarDateField } from './CalendarDateField';
import { CalendarTimeField } from './CalendarTimeField';
import {
  getCalendarDialogShortcut,
  keepTabInsideDialog,
  restoreCalendarFocus,
} from './calendar-dialog.utils';

import { cn } from '@/lib/cn';
import { getTagColor } from '@/lib/tagPalette';
import {
  addDaysToCalendarDate,
  changeTimedEventRange,
  getDefaultTimedRange,
  getInitialDayOffset,
  hasTimePart,
  parseCalendarDate,
  toDateInputValue,
} from '../../_lib/date';
import { saveCalendarEventOnce } from '../../_lib/saveCalendarEventOnce';
import { CALENDAR_EVENT_POPOVER } from '../../_model/constants';
import type { TimedEventChange } from '../../_lib/date';

import CheckboxIcon from '@/assets/icons/calendar/checkbox.svg';
import DateIcon from '@/assets/icons/calendar/calendar.svg';
import RangeSeparatorIcon from '@/assets/icons/calendar/range-separator.svg';
import ThinCloseIcon from '@/assets/icons/calendar/thinclose.svg';
import WatchIcon from '@/assets/icons/calendar/watch.svg';
import Watch2Icon from '@/assets/icons/calendar/watch2.svg';
import LinkIcon from '@/assets/icons/common/link.svg';
import LocationIcon from '@/assets/icons/settings/location.svg';

import type {
  CalendarEventCategory,
  CalendarEventDraft,
  EventColorId,
  ReminderMinutes,
} from '../../_model/types';

import type { Option } from '@/types/option';

type CalendarEventPopoverProps = {
  open: boolean;
  x: number;
  y: number;
  draft: CalendarEventDraft;
  hideTimeFields?: boolean;
  onChangeDraft: (nextDraft: CalendarEventDraft) => void;
  onClose: () => void;
  onCommit: () => Promise<void>;
};

const REMINDER_OPTIONS: Option[] = [
  { label: '5분 전', value: '5' },
  { label: '10분 전', value: '10' },
  { label: '30분 전', value: '30' },
  { label: '1시간 전', value: '60' },
];

const SAVING_MESSAGE = '일정 저장 중...';

function isReminderMinutes(value: number): value is ReminderMinutes {
  return [5, 10, 30, 60].includes(value);
}

const CATEGORY_OPTIONS: Option[] = [
  { label: '면접일정', value: 'interview' },
  { label: '서류접수', value: 'assignment' },
  { label: '개인일정', value: 'meeting' },
  { label: '기타', value: 'etc' },
];

const DATE_TIME_TEXT_CLASS_NAME = 'text-[14px] leading-[17px] font-normal tracking-normal';
const COMPACT_INPUT_TEXT_CLASS_NAME = 'text-[14px] leading-[17px] font-normal tracking-[-0.02em]';
const COMPACT_SELECT_ARROW_CLASS_NAME = 'mr-0 size-3 shrink-0 p-px text-gray-400';
const COMPACT_SELECT_TRIGGER_CLASS_NAME = cn(
  DATE_TIME_TEXT_CLASS_NAME,
  'h-[29px] rounded-[5px] border-0 bg-white px-2 ring-1 ring-gray-300 ring-inset',
  'text-gray-700',
  'data-[placeholder]:text-gray-500',
  'data-[state=open]:rounded-[5px]',
  'data-[state=open]:border-0',
  'data-[state=open]:px-2',
);

const QUICK_EVENT_COLOR_IDS = [
  'tag-gray',
  'tag-red',
  'tag-yellow',
  'tag-green',
  'tag-blue',
  'tag-purple',
] as const satisfies readonly EventColorId[];

const QUICK_EVENT_COLORS = QUICK_EVENT_COLOR_IDS.map((id) => ({
  ...getTagColor(id),
  id,
}));

const QUICK_EVENT_COLOR_OPTIONS = QUICK_EVENT_COLORS.map((color) => ({
  value: color.id,
  label: color.label,
  swatchClassName: color.chipClassName,
}));

function ScheduleFieldIcon({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center text-gray-400">
      {children}
    </span>
  );
}

function CompactFieldIcon({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex h-3 w-3 shrink-0 items-center justify-center text-gray-400">
      {children}
    </span>
  );
}

function getAllDayDisplayEndValue(start?: string, end?: string) {
  if (!start) return '';
  if (!end) return start;

  const inclusiveEnd = addDaysToCalendarDate(end, -1);

  return inclusiveEnd || start;
}

export function CalendarEventPopover({
  open,
  x,
  y,
  draft,
  hideTimeFields = false,
  onChangeDraft,
  onClose,
  onCommit,
}: CalendarEventPopoverProps) {
  const savingRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const saveTargetRef = useRef<Element | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<Element | null>(null);
  const id = useId();
  const [isSaving, setIsSaving] = useState(false);

  const isAllDay = draft.allDay ?? !hasTimePart(draft.start);
  const [initialDayOffset, setInitialDayOffset] = useState(() =>
    isAllDay ? 0 : getInitialDayOffset(draft),
  );
  const showDateOnlyTimedField = hideTimeFields && !isAllDay;
  const allDayDisplayEndValue = getAllDayDisplayEndValue(draft.start, draft.end);

  useLayoutEffect(() => {
    if (!open) return;
    const title = titleRef.current;
    // Strict Mode에서 재실행할 때 이미 포커스된 제목으로 원래 트리거를 덮어쓰지 않는다.
    if (document.activeElement !== title) triggerRef.current = document.activeElement;
    const trigger = triggerRef.current;
    title?.focus({ preventScroll: true });
    return () => restoreCalendarFocus(trigger, title);
  }, [open]);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isSaving) {
      dialog.focus({ preventScroll: true });
      return;
    }
    // 실패나 충돌로 창이 남아 있을 때만 저장 직전의 입력 위치로 돌아간다.
    const target = saveTargetRef.current;
    saveTargetRef.current = null;
    if (
      document.activeElement === dialog &&
      target instanceof HTMLElement &&
      dialog.contains(target)
    ) {
      target.focus({ preventScroll: true });
    }
  }, [isSaving]);

  const handleSave = async () => {
    if (savingRef.current) return;
    saveTargetRef.current = document.activeElement;
    try {
      await saveCalendarEventOnce(savingRef, onCommit, setIsSaving);
    } catch {
      window.alert('일정 저장에 실패했습니다. 잠시 후 다시 시도해 주세요.');
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    // 날짜·시간과 Select 포털에서 발생한 키 입력은 해당 패널에서만 처리한다.
    if (
      event.defaultPrevented ||
      !(event.target instanceof HTMLElement) ||
      !event.currentTarget.contains(event.target)
    )
      return;

    const busy = isSaving || savingRef.current;
    if (event.key === 'Tab') return keepTabInsideDialog(event, busy);
    if (busy) return;
    const isTextInput = event.target instanceof HTMLInputElement && event.target.type === 'text';
    const shortcut = getCalendarDialogShortcut(event.nativeEvent, isTextInput);
    if (!shortcut) return;
    event.preventDefault();
    event.stopPropagation();
    if (shortcut === 'close') onClose();
    else void handleSave();
  };

  const handleSelectColor = (colorId: EventColorId) => {
    onChangeDraft({
      ...draft,
      colorId,
    });
  };

  const updateAllDayStart = (nextStart: string) => {
    const currentDisplayEnd = getAllDayDisplayEndValue(draft.start, draft.end) || nextStart;
    const currentEndDate = parseCalendarDate(currentDisplayEnd);
    const nextStartDate = parseCalendarDate(nextStart);

    const nextDisplayEnd =
      currentEndDate && nextStartDate && currentEndDate >= nextStartDate
        ? currentDisplayEnd
        : nextStart;

    onChangeDraft({
      ...draft,
      allDay: true,
      start: nextStart,
      end: addDaysToCalendarDate(nextDisplayEnd, 1),
    });
  };

  const updateAllDayEnd = (nextEnd: string) => {
    onChangeDraft({
      ...draft,
      allDay: true,
      end: addDaysToCalendarDate(nextEnd || draft.start, 1),
    });
  };

  const updateTimedRange = (change: TimedEventChange) => {
    const next = changeTimedEventRange(draft, change, initialDayOffset);
    if (next) onChangeDraft({ ...draft, ...next, allDay: false });
  };

  const handleToggleAllDay = () => {
    const nextAllDay = !isAllDay;
    const dateValue = toDateInputValue(draft.start);

    if (!dateValue) return;

    if (nextAllDay) {
      onChangeDraft({
        ...draft,
        allDay: true,
        start: dateValue,
        end: addDaysToCalendarDate(dateValue, 1),
      });
      return;
    }

    const range = getDefaultTimedRange(dateValue);
    if (!range) return;
    setInitialDayOffset(0);
    onChangeDraft({ ...draft, ...range, allDay: false });
  };

  if (!open || typeof document === 'undefined') return null;

  // 셀 기준 좌표는 유지하고, 창 크기가 바뀌면 화면 경계 안으로만 이동한다.
  const { width, height, viewportPadding: padding } = CALENDAR_EVENT_POPOVER;
  const left = `clamp(${padding}px, ${x}px, 100% - ${width + padding}px)`;
  const top = `clamp(${padding}px, ${y}px, 100dvh - ${height + padding}px)`;

  const dialog = (
    <div
      ref={dialogRef}
      role="dialog"
      tabIndex={-1}
      aria-modal="true"
      aria-label="일정"
      aria-describedby={`${id}-help`}
      aria-busy={isSaving}
      onKeyDown={handleKeyDown}
      className="shadow-popover rounded-panel fixed z-50 flex scroll-pt-[33px] flex-col items-start gap-[20px] overflow-y-auto overscroll-contain border border-gray-400 bg-white px-[15px] pb-[19px] [scrollbar-width:thin]"
      style={{
        left,
        top,
        width,
        maxWidth: `calc(100% - ${padding * 2}px)`,
        maxHeight: `calc(100dvh - ${top} - ${padding}px)`,
      }}
    >
      <div inert={isSaving} className="contents [&>*]:shrink-0">
        <div className="sticky top-0 z-10 flex h-[33px] w-full items-center justify-between bg-white pt-[19px]">
          <span className="text-[12px] leading-[14px] font-medium tracking-normal text-gray-950">
            {isSaving ? SAVING_MESSAGE : '일정'}
          </span>
          <span id={`${id}-help`} className="sr-only">
            Ctrl 또는 Command와 Enter를 함께 누르면 저장하고 Escape를 누르면 취소합니다.
          </span>
          <div className="sr-only focus-within:not-sr-only focus-within:mr-2 focus-within:ml-auto">
            <Button
              size={28}
              variant="outlinePrimary"
              paddingX={8}
              disabled={isSaving}
              aria-keyshortcuts="Control+Enter Meta+Enter"
              onClick={handleSave}
            >
              일정 저장
            </Button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!savingRef.current) onClose();
            }}
            disabled={isSaving}
            className="flex h-3 w-3 items-center justify-center"
            aria-label="닫기"
          >
            <ThinCloseIcon width={10} height={10} aria-hidden="true" />
          </button>
        </div>

        <Input
          ref={titleRef}
          label="일정 제목"
          value={draft.title ?? ''}
          onChange={(event) =>
            onChangeDraft({
              ...draft,
              title: event.target.value,
            })
          }
          placeholder="제목"
          className="h-[29px] border-b-0 px-[10px] tracking-normal"
          inputClassName="text-[14px] font-medium"
        />

        <div className="flex w-full flex-col gap-2">
          {isAllDay ? (
            <div className="flex h-[26px] w-full items-center gap-2">
              <ScheduleFieldIcon>
                <DateIcon width={15} height={16} aria-hidden />
              </ScheduleFieldIcon>

              <div className="flex min-w-0 flex-1 items-center gap-1">
                <div className="min-w-0 flex-1">
                  <CalendarDateField
                    label="시작 날짜"
                    value={draft.start}
                    onChange={updateAllDayStart}
                  />
                </div>

                <RangeSeparatorIcon width={10.5} height={1} className="shrink-0" aria-hidden />

                <div className="min-w-0 flex-1">
                  <CalendarDateField
                    label="종료 날짜"
                    value={allDayDisplayEndValue}
                    onChange={updateAllDayEnd}
                  />
                </div>
              </div>
            </div>
          ) : showDateOnlyTimedField ? (
            <div className="flex h-[26px] w-full items-center gap-2">
              <ScheduleFieldIcon>
                <DateIcon width={15} height={16} aria-hidden />
              </ScheduleFieldIcon>

              <div className="w-[106.75px] shrink-0">
                <CalendarDateField
                  label="일정 날짜"
                  value={draft.start}
                  onChange={(date) => updateTimedRange({ date })}
                />
              </div>
            </div>
          ) : (
            <>
              <div className="flex h-[26px] w-full items-center gap-2">
                <ScheduleFieldIcon>
                  <WatchIcon width={16} height={16} aria-hidden />
                </ScheduleFieldIcon>

                <div className="flex min-w-0 flex-1 items-center gap-1">
                  <div className="min-w-0 flex-1">
                    <CalendarTimeField
                      label="시작 시간"
                      value={draft.start}
                      onChange={(startTime) => updateTimedRange({ startTime })}
                    />
                  </div>

                  <RangeSeparatorIcon width={10.5} height={1} className="shrink-0" aria-hidden />

                  <div className="min-w-0 flex-1">
                    <CalendarTimeField
                      label="종료 시간"
                      value={draft.end}
                      onChange={(endTime) => updateTimedRange({ endTime })}
                    />
                  </div>
                </div>
              </div>

              <div className="flex h-[26px] w-full items-center gap-2">
                <ScheduleFieldIcon>
                  <DateIcon width={15} height={16} aria-hidden />
                </ScheduleFieldIcon>

                <div className="w-[106.75px] shrink-0">
                  <CalendarDateField
                    label="일정 날짜"
                    value={draft.start}
                    onChange={(date) => updateTimedRange({ date })}
                  />
                </div>
              </div>
            </>
          )}

          <label className="has-[:focus-visible]:outline-secondary-600 flex h-[26px] w-fit cursor-pointer items-center gap-2 text-[12px] leading-[14px] font-normal tracking-normal text-gray-700 has-[:focus-visible]:outline-2">
            <input
              type="checkbox"
              checked={isAllDay}
              onChange={handleToggleAllDay}
              className="sr-only"
            />
            <ScheduleFieldIcon>
              <CheckboxIcon
                width={16}
                height={16}
                data-calendar-all-day-checkbox-icon="true"
                aria-hidden="true"
                className={cn('calendar-all-day-checkbox-icon', {
                  'calendar-all-day-checkbox-icon--checked': isAllDay,
                })}
              />
            </ScheduleFieldIcon>
            <span>종일</span>
          </label>
        </div>

        <textarea
          aria-label="일정 메모"
          value={draft.memo ?? ''}
          onChange={(event) =>
            onChangeDraft({
              ...draft,
              memo: event.target.value,
            })
          }
          placeholder="메모"
          className="ring-tag-gray-200 focus-visible:ring-secondary-600 h-[100px] w-full shrink-0 resize-none overflow-y-auto rounded-[5px] px-3 py-[10px] text-[12px] leading-[16px] font-medium tracking-[-0.02em] text-gray-950 ring-1 outline-none ring-inset placeholder:text-gray-500 focus-visible:ring-2"
        />

        <div className="flex flex-col items-start gap-2 [&_button:focus-visible]:ring-2 [&_button:focus-visible]:ring-gray-950 [&_button:focus-visible]:ring-inset">
          <div className="h-[14px] text-[12px] leading-[14px] font-medium tracking-normal text-gray-600">
            일정 색상
          </div>

          <CollapsibleColorPicker
            value={draft.colorId}
            options={QUICK_EVENT_COLOR_OPTIONS}
            onChange={handleSelectColor}
            swatchSlotSize={24}
            swatchGap={4}
          />
        </div>

        <div className="flex w-full flex-col gap-1">
          <div className="focus-within:ring-secondary-600 flex h-[29px] w-full items-center gap-2 rounded-[5px] px-2 ring-1 ring-gray-300 ring-inset focus-within:ring-2">
            <CompactFieldIcon>
              <LocationIcon width={8.4} height={12} aria-hidden />
            </CompactFieldIcon>

            <input
              aria-label="장소"
              value={draft.location ?? ''}
              onChange={(event) =>
                onChangeDraft({
                  ...draft,
                  location: event.target.value,
                })
              }
              placeholder="장소"
              className={cn(
                'h-[17px] min-w-0 flex-1 border-0 bg-transparent px-0 text-gray-700 outline-none placeholder:font-normal placeholder:text-gray-500',
                COMPACT_INPUT_TEXT_CLASS_NAME,
              )}
            />
          </div>

          <div className="focus-within:ring-secondary-600 flex h-[29px] w-full items-center gap-2 rounded-[5px] px-2 ring-1 ring-gray-300 ring-inset focus-within:ring-2">
            <CompactFieldIcon>
              <LinkIcon width={12} height={6} aria-hidden />
            </CompactFieldIcon>

            <input
              aria-label="채용정보 URL"
              value={draft.url ?? ''}
              onChange={(event) =>
                onChangeDraft({
                  ...draft,
                  url: event.target.value,
                })
              }
              placeholder="채용정보 URL"
              className={cn(
                'h-[17px] min-w-0 flex-1 border-0 bg-transparent px-0 text-gray-700 outline-none placeholder:font-normal placeholder:text-gray-500',
                COMPACT_INPUT_TEXT_CLASS_NAME,
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            {/* TODO: 리마인더 해제 시 reminderMinutes 전달값(null/0 등) 확인 필요 */}
            <label className="sr-only" htmlFor={`${id}-reminder`}>
              리마인더
            </label>
            <Select
              id={`${id}-reminder`}
              value={draft.reminderMinutes?.toString() ?? ''}
              options={REMINDER_OPTIONS}
              placeholder="리마인더"
              leadingIcon={
                <CompactFieldIcon>
                  <Watch2Icon className="h-3 w-3" aria-hidden />
                </CompactFieldIcon>
              }
              onChange={(value) => {
                const reminderMinutes = Number(value);

                if (!isReminderMinutes(reminderMinutes)) return;

                onChangeDraft({
                  ...draft,
                  reminderMinutes,
                });
              }}
              triggerClassName={COMPACT_SELECT_TRIGGER_CLASS_NAME}
              contentClassName="shadow-dropdown"
              arrowIconClassName={COMPACT_SELECT_ARROW_CLASS_NAME}
            />

            <label className="sr-only" htmlFor={`${id}-category`}>
              일정구분
            </label>
            <Select
              id={`${id}-category`}
              value={draft.category ?? ''}
              options={CATEGORY_OPTIONS}
              placeholder="일정구분"
              onChange={(value) =>
                onChangeDraft({
                  ...draft,
                  category: value as CalendarEventCategory,
                })
              }
              triggerClassName={COMPACT_SELECT_TRIGGER_CLASS_NAME}
              contentClassName="shadow-dropdown"
              arrowIconClassName={COMPACT_SELECT_ARROW_CLASS_NAME}
            />
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(
    <>
      <span className="sr-only" role="status">
        {isSaving && SAVING_MESSAGE}
      </span>
      <div
        aria-hidden="true"
        className="fixed inset-0 z-40 bg-transparent max-md:z-50"
        onMouseDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
        }}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void handleSave();
        }}
      />
      {dialog}
    </>,
    document.body,
  );
}
