'use client';

import { useRef } from 'react';

import { useCalendarModal } from '../_hooks/useCalendarModal';
import { useCalendarView } from '../_hooks/useCalendarView';
import { useCalendarStore } from '../_store/CalendarStoreProvider';
import { CalendarEventPopover } from './popover/CalendarEventPopover';
import { CalendarToolbar } from './toolbar/CalendarToolbar';
import { CalendarCore } from './views/CalendarCore';

/**
 * CalendarScreen
 * - 캘린더 화면의 최상위 컨테이너
 * - 툴바 상태, 팝오버 상태, 이벤트 CRUD를 조합해서 실제 화면에 연결한다.
 */
export default function CalendarScreen() {
  const screenRef = useRef<HTMLDivElement | null>(null);
  const { events, isLoading, errorMessage, createEvent, updateEvent, deleteEvent } =
    useCalendarStore();

  // 상단 툴바 상태
  const { view, setView, title, setTitle, moveToToday, moveToPrev, moveToNext } = useCalendarView({
    initialView: 'month',
    initialTitle: '2026년 2월',
  });

  // 생성/수정 팝오버 상태
  const {
    createPopover,
    editPopover,
    openCreatePopover,
    openEditPopover,
    closeCreatePopover,
    closeEditPopover,
    updateCreateDraft,
    updateEditDraft,
  } = useCalendarModal(screenRef);

  const hasOpenPopover = Boolean(createPopover || editPopover);

  const handleCommitEvent = async () => {
    const popover = editPopover ?? createPopover;
    if (!popover) return;

    if (editPopover && !editPopover.draft.id) {
      closeEditPopover();
      return;
    }

    const status = editPopover
      ? await updateEvent(popover.draft)
      : await createEvent(popover.draft);

    if (status === 'loading') return;
    if (status === 'not-found') {
      window.alert('원래 일정을 찾을 수 없습니다. 필요한 내용을 복사한 뒤 창을 닫아 주세요.');
      return;
    }
    if (status === 'invalid') {
      window.alert('일정 날짜와 시간을 확인해 주세요.');
      return;
    }
    if (status === 'conflict') {
      window.alert('해당 시간 칸에는 이미 일정이 있습니다.');
      return;
    }
    if (status === 'error') {
      const action = editPopover ? '수정' : '등록';
      window.alert(`일정 ${action}에 실패했습니다. 잠시 후 다시 시도해 주세요.`);
      return;
    }

    if (editPopover) closeEditPopover();
    else closeCreatePopover();
  };

  /**
   * 일정 삭제 후, 해당 일정이 수정 팝오버에서 열려 있으면 같이 닫아 준다.
   */
  const handleDeleteEventById = async (eventId: string) => {
    const status = await deleteEvent(eventId);

    if (status === 'loading') {
      return;
    }

    if (status === 'error') {
      window.alert('일정 삭제에 실패했습니다. 잠시 후 다시 시도해 주세요.');
      return;
    }

    if (editPopover?.draft.id === eventId) {
      closeEditPopover();
    }
  };

  return (
    <div className="flex h-full min-h-0">
      <div ref={screenRef} className="flex h-full min-h-0 w-full flex-col">
        <div className="shrink-0 pt-[62px]">
          <div className="relative">
            <CalendarToolbar
              view={view}
              title={title}
              onChangeView={setView}
              onClickToday={moveToToday}
              onClickPrev={moveToPrev}
              onClickNext={moveToNext}
            />

            {isLoading && (
              <div
                role="status"
                aria-live="polite"
                className="pointer-events-none absolute inset-0 flex items-center justify-center pt-[10px] text-sm text-gray-500"
              >
                일정을 불러오는 중입니다.
              </div>
            )}
          </div>
        </div>

        <section className="relative min-h-0 flex-1 overflow-hidden">
          {!isLoading && errorMessage && (
            <div
              role="alert"
              className="bg-tag-red-100 text-error absolute top-4 left-1/2 z-10 -translate-x-1/2 rounded-md px-4 py-2 text-sm"
            >
              {errorMessage}
            </div>
          )}

          <CalendarCore
            view={view}
            events={events}
            selectedEventId={editPopover?.draft.id}
            selectedCreateDraft={createPopover?.draft}
            interactionLocked={isLoading || hasOpenPopover}
            onTitleChange={setTitle}
            onClickDateCell={({ draft, rect, placement }) => {
              openCreatePopover({ draft, rect, placement });
            }}
            onClickEvent={({ event, rect }) => {
              openEditPopover({
                event,
                rect,
                placement: view === 'day' ? 'cell-center' : 'auto',
              });
            }}
            onDeleteEvent={isLoading ? undefined : handleDeleteEventById}
          />
        </section>

        {createPopover && (
          <CalendarEventPopover
            open={true}
            x={createPopover.x}
            y={createPopover.y}
            draft={createPopover.draft}
            onClose={closeCreatePopover}
            onCommit={handleCommitEvent}
            onChangeDraft={updateCreateDraft}
          />
        )}

        {editPopover && (
          <CalendarEventPopover
            open={true}
            x={editPopover.x}
            y={editPopover.y}
            draft={editPopover.draft}
            onClose={closeEditPopover}
            onCommit={handleCommitEvent}
            onChangeDraft={updateEditDraft}
          />
        )}
      </div>
    </div>
  );
}
