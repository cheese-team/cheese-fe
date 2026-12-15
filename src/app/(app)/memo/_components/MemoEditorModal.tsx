'use client';

import Image from 'next/image';
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from 'react';

import ConfirmModal from '@/app/(app)/(no-memo)/mypage/_components/Modal/ConfirmModal';

import ArrowIcon from '@/assets/icons/common/arrow.svg';
import CreateIcon from '@/assets/icons/common/create.svg';
import MemoDeleteIcon from '@/assets/icons/memo/delete.svg';
import MemoPictureIcon from '@/assets/icons/memo/picture.svg';
import MemoPinIcon from '@/assets/icons/memo/pin.svg';
import MemoPinFilledIcon from '@/assets/icons/memo/pin-filled.svg';
import { CollapsibleColorPicker } from '@/components/common/CollapsibleColorPicker';

import { MemoRichEditor } from './MemoRichEditor';
import { getMemoTagColor, MEMO_COLOR_OPTIONS } from '../_constants/memoColors';
import type { MemoSavePayload } from '../_store/MemoStoreProvider';
import type { Memo, MemoColor } from '../_types/memo';

type MemoEditorModalProps = {
  open: boolean;
  memo?: Memo | null;
  onClose: () => void;
  onSubmit: (memo: MemoSavePayload) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
};

type MemoEditorModalContentProps = {
  memo?: Memo | null;
  onClose: () => void;
  onSubmit: MemoEditorModalProps['onSubmit'];
  onDelete: MemoEditorModalProps['onDelete'];
};

const NO_PICTURE_IMAGE_SRC = '/images/nopicture.png';
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);
const PENDING_LABELS = { save: '저장 중...', delete: '삭제 중...' };
type MemoAction = keyof typeof PENDING_LABELS;

const MEMO_COLOR_PICKER_OPTIONS = MEMO_COLOR_OPTIONS.map((option) => ({
  value: option.color,
  label: option.label,
  swatchClassName: getMemoTagColor(option.color)?.chipClassName,
}));

function PhotoPlaceholder() {
  return (
    <div className="relative aspect-[450/260] w-[450px] max-w-full overflow-hidden bg-gray-100">
      <Image
        src={NO_PICTURE_IMAGE_SRC}
        alt="No photo"
        fill
        priority={false}
        sizes="450px"
        className="object-cover"
      />
    </div>
  );
}

function MemoImagePreview({ src }: { src: string }) {
  return (
    <div
      aria-hidden="true"
      className="aspect-[450/260] w-[450px] max-w-full bg-gray-100 bg-cover bg-center"
      style={{
        backgroundImage: `url(${src})`,
      }}
    />
  );
}

function removeContentImages(html: string) {
  return html.replace(/<img\b[^>]*>/gi, '').trim();
}

function MemoEditorModalContent({
  memo,
  onClose,
  onSubmit,
  onDelete,
}: MemoEditorModalContentProps) {
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const editorRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const closeConfirmRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<Element | null>(null);
  const requestPendingRef = useRef(false);

  const [initialValues] = useState(() => ({
    title: memo?.title ?? '',
    content: removeContentImages(memo?.content ?? ''),
    color: memo?.color,
    pinned: Boolean(memo?.pinned),
    imageSrc: memo?.imageSrc ?? '',
  }));
  const [title, setTitle] = useState(initialValues.title);
  const [content, setContent] = useState(initialValues.content);
  const [hasContentChanges, setHasContentChanges] = useState(false);
  const [color, setColor] = useState<MemoColor | undefined>(initialValues.color);
  const [pinned, setPinned] = useState(initialValues.pinned);
  const [imageSrc, setImageSrc] = useState(initialValues.imageSrc);
  const [imageFile, setImageFile] = useState<File | undefined>();
  const [requestErrorMessage, setRequestErrorMessage] = useState<string | null>(null);
  const [imageErrorMessage, setImageErrorMessage] = useState<string | null>(null);
  const [isDeleteWarningVisible, setIsDeleteWarningVisible] = useState(false);
  const [isCloseConfirmOpen, setIsCloseConfirmOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<MemoAction | null>(null);
  const isSubmitting = pendingAction !== null;

  const hasTitleChanges = memo
    ? (title.trim() || '제목') !== (initialValues.title.trim() || '제목')
    : title.trim() !== initialValues.title.trim();
  const hasChanges =
    hasTitleChanges ||
    hasContentChanges ||
    color !== initialValues.color ||
    pinned !== initialValues.pinned ||
    imageSrc !== initialValues.imageSrc ||
    Boolean(imageFile);
  const isSaveDisabled =
    isSubmitting ||
    isCloseConfirmOpen ||
    Boolean(imageErrorMessage) ||
    Boolean(memo && !hasChanges);

  const alertMessage = isDeleteWarningVisible
    ? '메모를 삭제하시겠습니까? 삭제 버튼을 한 번 더 눌러주세요.'
    : (requestErrorMessage ?? imageErrorMessage);

  const handleRequestClose = () => {
    if (requestPendingRef.current || isCloseConfirmOpen) return;

    if (!hasChanges) {
      onClose();
      return;
    }

    returnFocusRef.current = document.activeElement;
    setIsDeleteWarningVisible(false);
    setIsCloseConfirmOpen(true);
  };

  const handleEscape = useEffectEvent(handleRequestClose);

  useEffect(() => {
    const trigger = document.activeElement;
    const editor = editorRef.current;
    return () => {
      requestAnimationFrame(() => {
        if (
          !editor?.isConnected &&
          trigger instanceof HTMLElement &&
          trigger.isConnected &&
          document.activeElement === document.body
        ) {
          trigger.focus({ preventScroll: true });
        }
      });
    };
  }, []);

  useEffect(() => {
    const dialog = isCloseConfirmOpen ? closeConfirmRef.current : editorRef.current;
    if (!dialog) return;

    const frame = requestAnimationFrame(() => {
      const trigger = returnFocusRef.current;
      if (isCloseConfirmOpen || isSubmitting) {
        dialog.focus({ preventScroll: true });
      } else if (
        trigger instanceof HTMLElement &&
        dialog.contains(trigger) &&
        !trigger.matches(':disabled')
      ) {
        trigger.focus({ preventScroll: true });
      } else {
        titleRef.current?.focus({ preventScroll: true });
      }
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
      // 확인창의 Escape는 공통 모달에서 처리한다.
      if (event.key === 'Escape' && !isCloseConfirmOpen && !event.repeat) {
        event.preventDefault();
        handleEscape();
        return;
      }
      if (event.key !== 'Tab') return;

      const controls = dialog.querySelectorAll<HTMLElement>(
        'button:enabled, input:enabled:not([type="file"]), [contenteditable="true"]',
      );
      const activeElement = document.activeElement;
      if (isSubmitting || !controls.length) {
        event.preventDefault();
        dialog.focus({ preventScroll: true });
      } else if (
        activeElement === dialog ||
        !dialog.contains(activeElement) ||
        activeElement === controls[event.shiftKey ? 0 : controls.length - 1]
      ) {
        event.preventDefault();
        controls[event.shiftKey ? controls.length - 1 : 0].focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isCloseConfirmOpen, isSubmitting]);

  const handleBackdropMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;

    handleRequestClose();
  };

  const openImagePicker = () => {
    imageInputRef.current?.click();
  };

  const handleUploadImage = (file?: File) => {
    if (!file || requestPendingRef.current) return;

    if (!ACCEPTED_IMAGE_TYPES.has(file.type)) {
      setImageErrorMessage('jpeg, png, gif, webp 이미지만 업로드할 수 있습니다.');
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setImageErrorMessage('이미지는 최대 5MB까지 업로드할 수 있습니다.');
      return;
    }

    setImageErrorMessage(null);
    setImageFile(file);

    const reader = new FileReader();

    reader.onload = () => {
      setImageSrc(String(reader.result));
    };

    reader.readAsDataURL(file);
  };

  const runRequest = async (action: MemoAction, request: () => Promise<boolean>) => {
    if (requestPendingRef.current || isCloseConfirmOpen) return;

    returnFocusRef.current = document.activeElement;
    requestPendingRef.current = true;
    setIsDeleteWarningVisible(false);
    setPendingAction(action);
    setRequestErrorMessage(null);

    try {
      if (await request()) {
        onClose();
        return;
      }
    } catch {
      // 요청 예외와 저장소에서 반환한 실패 상태 모두 현재 초안을 유지한다.
    } finally {
      requestPendingRef.current = false;
      setPendingAction(null);
    }

    setRequestErrorMessage(
      action === 'save'
        ? '메모를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.'
        : '메모를 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.',
    );
  };

  const handleSubmit = () => {
    if (isSaveDisabled) return;

    void runRequest('save', () =>
      onSubmit({
        id: memo?.id,
        createdAt: memo?.createdAt,
        title: title.trim() || '제목',
        content: removeContentImages(content),
        color,
        pinned,
        imageSrc: imageSrc || undefined,
        imageFile,
        imageFileId: memo?.imageFileId,
        selected: memo?.selected,
        deleted: memo?.deleted,
      }),
    );
  };

  const handleDeleteClick = () => {
    if (!memo?.id || requestPendingRef.current) return;

    if (isDeleteWarningVisible) {
      void runRequest('delete', () => onDelete(memo.id));
      return;
    }

    setIsDeleteWarningVisible(true);
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-start justify-center bg-transparent px-6 pt-[clamp(24px,calc((100dvh-780px)/2),150px)] pb-6 max-sm:fixed max-sm:p-3"
      onMouseDown={handleBackdropMouseDown}
    >
      <section
        ref={editorRef}
        data-memo-editor
        role="dialog"
        aria-modal="true"
        aria-label={memo ? '메모 수정' : '메모 작성'}
        tabIndex={-1}
        inert={isCloseConfirmOpen}
        aria-busy={isSubmitting}
        className="shadow-memo-editor rounded-panel flex h-[780px] max-h-full min-h-0 w-full max-w-[1000px] min-w-0 flex-col overflow-hidden border border-gray-300 bg-white"
      >
        <header className="flex h-[68px] shrink-0 items-center justify-between border-b border-gray-300 bg-gray-100 px-[24px]">
          <div className="flex items-center gap-[8px]">
            <button
              type="button"
              onClick={handleRequestClose}
              disabled={isSubmitting}
              aria-label="닫기"
              className="flex h-[30px] w-[30px] items-center justify-center text-gray-700"
            >
              <ArrowIcon className="h-[16px] w-[9px]" aria-hidden="true" />
            </button>

            <h2 className="text-[20px] leading-[30px] font-medium text-gray-950">메모</h2>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSaveDisabled}
            className="bg-secondary-700 rounded-panel flex h-[44px] w-[104px] items-center justify-center gap-[8px] text-[14px] font-medium text-white disabled:cursor-default disabled:opacity-60"
          >
            <CreateIcon className="h-[16px] w-[16px]" aria-hidden="true" />
            {pendingAction ? PENDING_LABELS[pendingAction] : memo ? '수정하기' : '생성하기'}
          </button>
        </header>

        <fieldset
          disabled={isSubmitting}
          aria-label="메모 설정"
          className="flex min-h-[56px] min-w-0 shrink-0 flex-wrap items-center justify-between gap-3 border-b border-gray-300 px-6 py-2 lg:px-8"
        >
          <div className="flex items-center gap-[6px]">
            <span className="text-[12px] leading-[18px] font-medium text-gray-600">
              메모 색상 설정
            </span>

            <CollapsibleColorPicker
              value={color}
              options={MEMO_COLOR_PICKER_OPTIONS}
              onChange={setColor}
            />
          </div>

          <div className="flex items-center gap-[16px] text-gray-600">
            <button
              type="button"
              aria-label="고정"
              aria-pressed={pinned}
              onClick={() => setPinned((prev) => !prev)}
              className="flex h-[24px] w-[24px] items-center justify-center"
            >
              {pinned ? (
                <MemoPinFilledIcon
                  className="block h-[18px] w-[18px] shrink-0 text-gray-950"
                  aria-hidden="true"
                />
              ) : (
                <MemoPinIcon
                  className="block h-[18px] w-[18px] shrink-0 text-gray-600"
                  aria-hidden="true"
                />
              )}
            </button>

            <button
              type="button"
              aria-label="대표 이미지 추가"
              onClick={openImagePicker}
              className="flex h-[24px] w-[24px] items-center justify-center text-gray-600"
            >
              <MemoPictureIcon
                className="block h-[18px] w-[18px] shrink-0 -translate-y-px"
                aria-hidden="true"
              />
            </button>

            {memo?.id ? (
              <button
                type="button"
                aria-label="메모 삭제"
                onClick={handleDeleteClick}
                className="flex h-[24px] w-[24px] items-center justify-center text-gray-600"
              >
                <MemoDeleteIcon className="block h-[18px] w-[16px] shrink-0" aria-hidden="true" />
              </button>
            ) : null}

            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                handleUploadImage(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
          </div>
        </fieldset>

        <MemoRichEditor
          disabled={isSubmitting}
          value={content}
          onChange={setContent}
          onDirtyChange={setHasContentChanges}
        >
          <input
            ref={titleRef}
            aria-label="메모 제목"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="제목"
            className="mb-[38px] h-[34px] w-full bg-transparent text-[24px] leading-[34px] font-bold text-gray-950 outline-none placeholder:text-gray-500"
          />

          {imageSrc ? <MemoImagePreview src={imageSrc} /> : <PhotoPlaceholder />}
        </MemoRichEditor>
      </section>

      <ConfirmModal
        isOpen={isCloseConfirmOpen}
        title="메모를 닫으시겠어요?"
        description={'저장하지 않은 변경 사항이 있습니다.\n닫으면 변경 내용이 사라집니다.'}
        cancelText="계속 작성하기"
        buttonText="저장하지 않고 닫기"
        dialogRef={closeConfirmRef}
        closeDisabled={isSubmitting}
        onClose={() => setIsCloseConfirmOpen(false)}
        onConfirm={onClose}
      />

      {alertMessage && !isCloseConfirmOpen ? (
        <div
          role="alert"
          aria-live="assertive"
          className="bg-tag-red-100 text-feedback-error shadow-feedback pointer-events-none absolute top-[20px] left-1/2 z-[60] flex min-h-[44px] w-max max-w-[calc(100%-48px)] -translate-x-1/2 items-center rounded-[8px] px-[18px] py-[10px] text-[14px] leading-[20px] font-medium break-keep"
        >
          {alertMessage}
        </div>
      ) : null}
    </div>
  );
}

export function MemoEditorModal({ open, memo, onClose, onSubmit, onDelete }: MemoEditorModalProps) {
  if (!open) return null;

  return (
    <MemoEditorModalContent
      key={memo?.id ?? 'create'}
      memo={memo}
      onClose={onClose}
      onSubmit={onSubmit}
      onDelete={onDelete}
    />
  );
}
