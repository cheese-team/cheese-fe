'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { ApiError } from '@/api/client';
import { useCurrentUser } from '@/queries/auth/useCurrentUser';
import { memoQueryKeys, type MemoSource } from '@/queries/memo/memoQueryKeys';
import {
  useDeleteSelectedMemosMutation,
  useMemoItemMutation,
  useSaveMemoMutation,
  useToggleMemoPinMutation,
  type MemoItemAction,
} from '@/queries/memo/useMemoMutations';
import { useMemos } from '@/queries/memo/useMemos';

import type { Memo, MemoMutationStatus, MemoSavePayload } from '../_types/memo';

export type { MemoSavePayload } from '../_types/memo';

const ACTION_ERRORS: Record<MemoItemAction, string> = {
  delete: '메모를 삭제하지 못했습니다.',
  restore: '메모를 복구하지 못했습니다.',
  permanentDelete: '메모를 영구 삭제하지 못했습니다.',
};

type MemoSelectionState = {
  ownerUserId: string | null;
  selectedIds: Set<string>;
};

type WidgetEdit = { id: string; finish: () => Promise<boolean> };

type MemoSession = {
  widgetEditRef: RefObject<WidgetEdit | null>;
  sessionUserId: string | undefined;
  canLoadMemoData: boolean;
  isCurrentUserPending: boolean;
  authErrorMessage: string | null;
  selectedIds: ReadonlySet<string>;
  toggleSelectMemo: (id: string) => void;
  selectMemos: (ids: string[], selected: boolean) => void;
};

const MemoStoreContext = createContext<MemoSession | null>(null);
const EMPTY_MEMOS: Memo[] = [];
const EMPTY_SELECTED_IDS = new Set<string>();

function getMemoErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
}

function getMemoActionError(error: unknown, fallback: string) {
  if (!error) {
    return null;
  }

  return getMemoErrorMessage(error, fallback);
}

function updateSelection(
  state: MemoSelectionState,
  userId: string,
  updateSelectedIds: (selectedIds: Set<string>) => void,
): MemoSelectionState {
  const selectedIds = new Set(state.ownerUserId === userId ? state.selectedIds : []);
  updateSelectedIds(selectedIds);

  return { ownerUserId: userId, selectedIds };
}

export function MemoStoreProvider({ children }: { children: ReactNode }) {
  const {
    data: currentUser,
    error: currentUserError,
    isPending: isCurrentUserPending,
    isRefetchError: isCurrentUserRefetchError,
  } = useCurrentUser();
  const sessionUserId = currentUser?.account.userId;
  const widgetEditRef = useRef<WidgetEdit | null>(null);
  const hasCurrentUserError = Boolean(currentUserError) || isCurrentUserRefetchError;
  const canLoadMemoData = Boolean(sessionUserId) && !hasCurrentUserError;
  const [selectionState, setSelectionState] = useState<MemoSelectionState>({
    ownerUserId: null,
    selectedIds: new Set(),
  });

  const selectedIds =
    selectionState.ownerUserId === sessionUserId ? selectionState.selectedIds : EMPTY_SELECTED_IDS;
  const toggleSelectMemo = useCallback(
    (id: string) => {
      if (!sessionUserId) return;

      setSelectionState((state) =>
        updateSelection(state, sessionUserId, (nextSelectedIds) => {
          if (nextSelectedIds.has(id)) {
            nextSelectedIds.delete(id);
          } else {
            nextSelectedIds.add(id);
          }
        }),
      );
    },
    [sessionUserId],
  );

  const selectMemos = useCallback(
    (ids: string[], selected: boolean) => {
      if (!sessionUserId) return;

      setSelectionState((state) =>
        updateSelection(state, sessionUserId, (nextSelectedIds) => {
          ids.forEach((id) => {
            if (selected) {
              nextSelectedIds.add(id);
            } else {
              nextSelectedIds.delete(id);
            }
          });
        }),
      );
    },
    [sessionUserId],
  );

  const authErrorMessage =
    !isCurrentUserPending && !canLoadMemoData
      ? getMemoErrorMessage(currentUserError, '로그인 정보를 확인할 수 없습니다.')
      : null;
  const value = useMemo(
    () => ({
      widgetEditRef,
      sessionUserId,
      canLoadMemoData,
      isCurrentUserPending,
      authErrorMessage,
      selectedIds,
      toggleSelectMemo,
      selectMemos,
    }),
    [
      sessionUserId,
      canLoadMemoData,
      isCurrentUserPending,
      authErrorMessage,
      selectedIds,
      toggleSelectMemo,
      selectMemos,
    ],
  );

  return <MemoStoreContext.Provider value={value}>{children}</MemoStoreContext.Provider>;
}

export function useMemoSession() {
  const context = useContext(MemoStoreContext);
  if (!context) throw new Error('useMemoSession must be used within MemoStoreProvider');
  return context;
}

/** 조회와 요청 오류는 해당 목록에만 귀속하고, 선택 상태는 위젯과 페이지가 공유한다. */
export function useMemoStore(source: MemoSource = 'active', enabled = true) {
  const client = useQueryClient();
  const {
    widgetEditRef,
    sessionUserId,
    canLoadMemoData,
    isCurrentUserPending,
    authErrorMessage,
    selectedIds,
    toggleSelectMemo,
    selectMemos,
  } = useMemoSession();
  const query = useMemos({ userId: sessionUserId, source, enabled: canLoadMemoData && enabled });
  const memos = canLoadMemoData ? (query.data ?? EMPTY_MEMOS) : EMPTY_MEMOS;
  const isMemoLoading = isCurrentUserPending || (enabled && canLoadMemoData && query.isPending);

  // 위젯에서 같은 카드를 눌러 이동하는 동안 저장 전 목록이 모달의 초기값으로 굳지 않게 한다.
  const getMemoForEdit = async (id: string) => {
    const edit = widgetEditRef.current;
    if (edit?.id === id && !(await edit.finish())) return;
    const state = client.getQueryState<Memo[]>(memoQueryKeys.list(sessionUserId, source));
    if (state?.status === 'success') return state.data?.find((memo) => memo.id === id);
  };
  const {
    mutateAsync: saveMemoAsync,
    reset: resetSaveMemo,
    error: saveMemoError,
  } = useSaveMemoMutation(sessionUserId);
  const {
    mutateAsync: toggleMemoPinAsync,
    reset: resetToggleMemoPin,
    error: toggleMemoPinError,
  } = useToggleMemoPinMutation(sessionUserId);
  const {
    mutateAsync: changeMemoAsync,
    reset: resetMemoItem,
    error: memoItemError,
    variables: memoAction,
  } = useMemoItemMutation(sessionUserId);
  const {
    mutateAsync: deleteSelectedMemosAsync,
    reset: resetDeleteSelectedMemos,
    error: deleteSelectedMemosError,
  } = useDeleteSelectedMemosMutation(sessionUserId);

  const resetMutationErrors = useCallback(() => {
    resetSaveMemo();
    resetToggleMemoPin();
    resetMemoItem();
    resetDeleteSelectedMemos();
  }, [resetSaveMemo, resetToggleMemoPin, resetMemoItem, resetDeleteSelectedMemos]);

  const saveMemo = useCallback(
    async (nextMemo: MemoSavePayload, original?: Memo): Promise<MemoMutationStatus> => {
      if (isMemoLoading) {
        return 'loading';
      }

      if (!canLoadMemoData) {
        return 'error';
      }

      const currentMemo = nextMemo.id
        ? (memos.find((memo) => memo.id === nextMemo.id) ??
          (original?.id === nextMemo.id ? original : undefined))
        : undefined;

      if (nextMemo.id && !currentMemo) {
        return 'not-found';
      }

      resetMutationErrors();

      try {
        await saveMemoAsync({
          memo: nextMemo,
          currentMemo,
        });
        return 'success';
      } catch (error) {
        if (error instanceof ApiError && error.status === 404 && nextMemo.id) {
          resetSaveMemo();
          return 'not-found';
        }

        return 'error';
      }
    },
    [canLoadMemoData, isMemoLoading, memos, resetMutationErrors, resetSaveMemo, saveMemoAsync],
  );

  const togglePinMemo = useCallback(
    async (id: string): Promise<MemoMutationStatus> => {
      if (isMemoLoading) {
        return 'loading';
      }

      if (!canLoadMemoData) {
        return 'error';
      }

      const currentMemo = memos.find((memo) => memo.id === id);

      if (!currentMemo) {
        return 'not-found';
      }

      resetMutationErrors();

      try {
        await toggleMemoPinAsync({
          memoId: id,
          pinned: !currentMemo.pinned,
        });
        return 'success';
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          resetToggleMemoPin();
          return 'not-found';
        }

        return 'error';
      }
    },
    [
      canLoadMemoData,
      isMemoLoading,
      memos,
      resetMutationErrors,
      resetToggleMemoPin,
      toggleMemoPinAsync,
    ],
  );

  const changeMemo = async (action: MemoItemAction, id: string): Promise<MemoMutationStatus> => {
    if (isMemoLoading) return 'loading';
    if (!canLoadMemoData) return 'error';

    resetMutationErrors();
    try {
      await changeMemoAsync({ action, memoId: id });
      selectMemos([id], false);
      return 'success';
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 404)) return 'error';
      resetMemoItem();
      selectMemos([id], false);
      return 'not-found';
    }
  };

  const deleteSelectedMemos = useCallback(async (): Promise<MemoMutationStatus> => {
    if (isMemoLoading) {
      return 'loading';
    }

    if (!canLoadMemoData) {
      return 'error';
    }

    const selectedMemoIds = memos
      .filter((memo) => selectedIds.has(memo.id) && !memo.deleted)
      .map((memo) => memo.id);

    if (selectedMemoIds.length === 0) {
      return 'success';
    }

    resetMutationErrors();

    try {
      await deleteSelectedMemosAsync({
        memoIds: selectedMemoIds,
      });
      selectMemos(selectedMemoIds, false);
      return 'success';
    } catch {
      return 'error';
    }
  }, [
    selectMemos,
    deleteSelectedMemosAsync,
    canLoadMemoData,
    isMemoLoading,
    memos,
    resetMutationErrors,
    selectedIds,
  ]);

  const errorMessage =
    authErrorMessage ??
    getMemoActionError(query.error, '메모를 불러오지 못했습니다.') ??
    getMemoActionError(saveMemoError, '메모를 저장하지 못했습니다.') ??
    getMemoActionError(toggleMemoPinError, '메모 고정 상태를 변경하지 못했습니다.') ??
    getMemoActionError(deleteSelectedMemosError, '일부 메모를 삭제하지 못했습니다.') ??
    (memoAction ? getMemoActionError(memoItemError, ACTION_ERRORS[memoAction.action]) : null);

  return {
    memos,
    selectedIds,
    isLoading: isMemoLoading,
    isLoadError: Boolean(authErrorMessage) || query.isLoadingError,
    errorMessage,
    getMemoForEdit,
    widgetEditRef,
    saveMemo,
    toggleSelectMemo,
    selectMemos,
    togglePinMemo,
    deleteMemo: (id: string) => changeMemo('delete', id),
    deleteSelectedMemos,
    restoreMemo: (id: string) => changeMemo('restore', id),
    permanentDeleteMemo: (id: string) => changeMemo('permanentDelete', id),
  };
}
