const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const LOCAL_DATETIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;
const TIME_INPUT_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function pad(value: number) {
  return String(value).padStart(2, '0');
}

export function hasTimePart(value?: string | null) {
  return Boolean(value && value.includes('T'));
}

export function parseCalendarDate(value?: string | number | Date | null) {
  if (!value) return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : new Date(value.getTime());
  }

  if (typeof value === 'number') {
    const parsedNumberDate = new Date(value);
    return Number.isNaN(parsedNumberDate.getTime()) ? null : parsedNumberDate;
  }

  const localMatch = DATE_ONLY_PATTERN.exec(value) ?? LOCAL_DATETIME_PATTERN.exec(value);
  if (localMatch) {
    const [year, month, day, hour = 0, minute = 0, second = 0] = localMatch
      .slice(1)
      .map((part) => Number(part ?? 0));
    const date = new Date(year, month - 1, day, hour, minute, second);
    // Date가 2월 30일, 24시 등을 다음 날짜로 자동 보정하는 것을 막는다.
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day ||
      date.getHours() !== hour ||
      date.getMinutes() !== minute ||
      date.getSeconds() !== second
    ) {
      return null;
    }
    return date;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatCalendarDate(value?: string | number | Date | null) {
  const date = parseCalendarDate(value);
  if (!date) return '';

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatCalendarDateTime(
  value?: string | number | Date | null,
  options?: { seconds?: boolean },
) {
  const date = parseCalendarDate(value);
  if (!date) return '';

  const base = `${formatCalendarDate(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;

  if (options?.seconds === false) {
    return base;
  }

  return `${base}:${pad(date.getSeconds())}`;
}

export function normalizeCalendarValue(
  value?: string | number | Date | null,
  options?: { allDay?: boolean; seconds?: boolean },
) {
  if (options?.allDay) {
    return formatCalendarDate(value);
  }

  return formatCalendarDateTime(value, options);
}

export function addDaysToCalendarDate(value: string | number | Date, amount: number) {
  const date = parseCalendarDate(value);
  if (!date) return '';

  date.setDate(date.getDate() + amount);
  return formatCalendarDate(date);
}

export function addHoursToCalendarDateTime(value: string | number | Date, amount: number) {
  const date = parseCalendarDate(value);
  if (!date) return '';

  date.setHours(date.getHours() + amount);
  return formatCalendarDateTime(date);
}

export function toDateInputValue(value?: string | null) {
  return formatCalendarDate(value);
}

export function toTimeInputValue(value?: string | Date | null) {
  const date = parseCalendarDate(value);
  if (!date) return '';

  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function combineDateAndTime(dateValue?: string | null, timeValue?: string | null) {
  if (
    !dateValue ||
    !DATE_ONLY_PATTERN.test(dateValue) ||
    !timeValue ||
    !TIME_INPUT_PATTERN.test(timeValue)
  ) {
    return '';
  }
  return formatCalendarDateTime(`${dateValue}T${timeValue}:00`);
}

export function getDefaultTimedRange(date: string) {
  const start = combineDateAndTime(date, '22:00');
  const end = combineDateAndTime(date, '23:30');
  return start && end ? { start, end } : null;
}

/** 종료 날짜 입력란이 없는 시간형 일정에서는 같은 날의 더 이른 시각을 다음 날로 해석한다. */
export function getTimedEventRange(startValue?: string, endValue?: string) {
  const start = parseCalendarDate(startValue);
  if (!start) return null;
  const end = endValue ? parseCalendarDate(endValue) : new Date(start);
  if (!end) return null;

  if (end < start) {
    if (!isSameCalendarDate(start, end)) return null;
    end.setDate(end.getDate() + 1);
  } else if (end.getTime() === start.getTime()) {
    end.setHours(end.getHours() + 1);
  }
  return { start, end };
}

export type TimedEventChange = { date: string } | { startTime: string } | { endTime: string };

type TimedEventDates = { start: string; end: string };

/** 편집 중 자정 이월로 바뀐 날짜와 구분하기 위해 초안의 원래 날짜 간격을 한 번만 읽는다. */
export function getInitialDayOffset(event: TimedEventDates) {
  const start = formatCalendarDate(event.start);
  const end = formatCalendarDate(event.end);
  if (!start || !end) return 0;
  // YYYY-MM-DD끼리 비교해 일광 절약 시간의 영향을 받지 않는다.
  return Math.max(0, (Date.parse(end) - Date.parse(start)) / MS_PER_DAY);
}

export function changeTimedEventRange(
  event: TimedEventDates,
  change: TimedEventChange,
  initialDayOffset: number,
) {
  const range = getTimedEventRange(event.start, event.end);
  if (!range) return null;
  const startDate = formatCalendarDate(range.start);
  const startTime = toTimeInputValue(range.start);
  const endTime = toTimeInputValue(range.end);
  const date = 'date' in change ? change.date : startDate;
  const nextStart = combineDateAndTime(date, 'startTime' in change ? change.startTime : startTime);
  const nextEnd = combineDateAndTime(
    addDaysToCalendarDate(date, initialDayOffset),
    'endTime' in change ? change.endTime : endTime,
  );
  if (!nextStart || !nextEnd) return null;
  const next = getTimedEventRange(nextStart, nextEnd);
  if (!next) return null;
  return { start: formatCalendarDateTime(next.start), end: formatCalendarDateTime(next.end) };
}

export function startOfCalendarHour(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours());
}

/** 렌더링과 충돌 검사 모두 종료 시각 직전까지의 슬롯만 점유한다. */
export function* getCalendarHourSlots(start: Date, end: Date) {
  let slotStart = startOfCalendarHour(start);
  while (slotStart < end) {
    const slotEnd = new Date(slotStart);
    slotEnd.setHours(slotEnd.getHours() + 1);
    yield { start: slotStart, end: slotEnd };
    slotStart = slotEnd;
  }
}

export function formatDisplayDate(value?: string | null) {
  const date = parseCalendarDate(value);
  if (!date) return '';

  const weekday = new Intl.DateTimeFormat('ko-KR', { weekday: 'short' }).format(date);
  return `${date.getMonth() + 1}월 ${date.getDate()}일 (${weekday})`;
}

export function formatCalendarTitle(value?: string | number | Date | null) {
  const date = parseCalendarDate(value);
  if (!date) return '';

  return `${date.getFullYear()}년 ${date.getMonth() + 1}월`;
}

export function formatKoreanWeekday(value?: string | number | Date | null) {
  const date = parseCalendarDate(value);
  if (!date) return '';

  return new Intl.DateTimeFormat('ko-KR', { weekday: 'short' }).format(date);
}

export function formatEnglishHourLabel(value?: string | number | Date | null) {
  const date = parseCalendarDate(value);
  if (!date) return '';

  const hours = date.getHours();
  const meridiem = hours < 12 ? 'AM' : 'PM';
  const hour12 = hours % 12 || 12;

  return `${hour12} ${meridiem}`;
}

export function isSameCalendarDate(
  a?: string | number | Date | null,
  b?: string | number | Date | null,
) {
  const left = parseCalendarDate(a);
  const right = parseCalendarDate(b);

  if (!left || !right) return false;

  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}
