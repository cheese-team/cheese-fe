import { useMutation, useQueryClient } from '@tanstack/react-query';

import { uploadFile } from '@/api/files.api';
import {
  createMemo,
  deleteMemo,
  permanentDeleteMemo,
  restoreMemo,
  updateMemo,
  updateMemoPin,
  type MemoDraft,
} from '@/api/memo.api';
import { stripHtml } from '@/lib/textPreview';

import { refreshMemoLists } from './memoQueryKeys';

import type { Memo, MemoSavePayload } from '@/app/(app)/memo/_types/memo';

type MemoMutationVariables = {
  memoId: string;
};

export type SaveMemoVariables = {
  memo: MemoSavePayload;
  currentMemo?: Memo;
};

export type ToggleMemoPinVariables = MemoMutationVariables & {
  pinned: boolean;
};

export type DeleteSelectedMemosVariables = {
  memoIds: string[];
};

function useInvalidateMemoData(userId: string | undefined) {
  const queryClient = useQueryClient();

  return () => refreshMemoLists(queryClient, userId);
}

export function useSaveMemoMutation(userId: string | undefined) {
  const client = useQueryClient();

  return useMutation({
    mutationFn: async ({ memo, currentMemo }: SaveMemoVariables) => {
      const uploadedFile = memo.imageFile ? await uploadFile({ file: memo.imageFile }) : null;
      const draft: MemoDraft = {
        title: memo.title.trim() || '제목',
        contentHtml: memo.content,
        contentText: stripHtml(memo.content),
        color: memo.color ?? 'gray',
        pinned: Boolean(memo.pinned),
        imageFileId:
          uploadedFile?.id ??
          (memo.imageFileId !== undefined ? memo.imageFileId : currentMemo?.imageFileId),
      };

      if (!currentMemo) {
        return createMemo({ draft });
      }

      let savedMemo = await updateMemo({
        memoId: currentMemo.id,
        draft: {
          title: draft.title,
          contentHtml: draft.contentHtml,
          contentText: draft.contentText,
          color: draft.color,
          imageFileId: draft.imageFileId,
        },
      });

      if (Boolean(currentMemo.pinned) !== Boolean(draft.pinned)) {
        savedMemo = await updateMemoPin({
          memoId: currentMemo.id,
          pinned: Boolean(draft.pinned),
        });
      }

      return savedMemo;
    },
    onSettled: (savedMemo) => refreshMemoLists(client, userId, savedMemo),
  });
}

export function useToggleMemoPinMutation(userId: string | undefined) {
  const invalidateMemoData = useInvalidateMemoData(userId);

  return useMutation({
    mutationFn: ({ memoId, pinned }: ToggleMemoPinVariables) => updateMemoPin({ memoId, pinned }),
    onSettled: invalidateMemoData,
  });
}

const memoActions = {
  delete: deleteMemo,
  restore: restoreMemo,
  permanentDelete: permanentDeleteMemo,
};

export type MemoItemAction = keyof typeof memoActions;

export function useMemoItemMutation(userId: string | undefined) {
  const client = useQueryClient();

  return useMutation({
    mutationFn: async ({ action, memoId }: MemoMutationVariables & { action: MemoItemAction }) => {
      const result = await memoActions[action]({ memoId });
      return result && 'id' in result ? result : undefined;
    },
    onSettled: (deletedMemo) => refreshMemoLists(client, userId, deletedMemo),
  });
}

export function useDeleteSelectedMemosMutation(userId: string | undefined) {
  const invalidateMemoData = useInvalidateMemoData(userId);

  return useMutation({
    mutationFn: async ({ memoIds }: DeleteSelectedMemosVariables) => {
      const results = await Promise.allSettled(memoIds.map((memoId) => deleteMemo({ memoId })));
      const rejectedResult = results.find((result) => result.status === 'rejected');

      if (rejectedResult?.status === 'rejected') {
        throw rejectedResult.reason;
      }

      return results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));
    },
    onSettled: invalidateMemoData,
  });
}
