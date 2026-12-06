'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';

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
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const closeConfirmRef = useRef<HTMLDivElement>(null);
  const closeTriggerRef = useRef<HTMLElement | null>(null);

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
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasTitleChanges = memo
    ? (title.trim() || '제목') !== (initialValues.title.trim() || '제목')
    : title.trim() !== initialValues.title.trim();
  const hasChanges =
    hasTitleChanges ||
    hasContentChanges ||
    (color ?? 'gray') !== (initialValues.color ?? 'gray') ||
    pinned !== initialValues.pinned ||
    imageSrc !== initialValues.imageSrc ||
    Boolean(imageFile);
  const isSaveDisabled =
    isSubmitting ||
    isCloseConfirmOpen ||
    Boolean(imageErrorMessage) ||
    Boolean(memo && !hasChanges);

  useEffect(() => {
    if (!isCloseConfirmOpen) return;

    const dialog = closeConfirmRef.current;
    const trigger = closeTriggerRef.current;
    const fallback = closeButtonRef.current;
    const frame = requestAnimationFrame(() => dialog?.focus({ preventScroll: true }));

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !dialog) return;

      const controls = dialog.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
      const first = controls[0];
      const last = controls[controls.length - 1];
      const activeElement = document.activeElement;
      if (!first || !last) {
        event.preventDefault();
        dialog.focus();
      } else if (
        event.shiftKey &&
        (activeElement === first || activeElement === dialog || !dialog.contains(activeElement))
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (activeElement === last || !dialog.contains(activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', handleKeyDown);
      requestAnimationFrame(() => {
        if (document.activeElement !== document.body) return;
        const target = trigger?.isConnected ? trigger : fallback;
        if (target?.isConnected) target.focus({ preventScroll: true });
      });
    };
  }, [isCloseConfirmOpen]);

  const handleRequestClose = () => {
    if (isSubmitting || isCloseConfirmOpen) return;

    if (!hasChanges) {
      onClose();
      return;
    }

    const activeElement = document.activeElement;
    closeTriggerRef.current =
      activeElement instanceof HTMLElement && activeElement !== document.body
        ? activeElement
        : null;
    setIsCloseConfirmOpen(true);
  };

  const handleBackdropMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;

    handleRequestClose();
  };

  const openImagePicker = () => {
    imageInputRef.current?.click();
  };

  const handleUploadImage = (file?: File) => {
    if (!file) return;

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

  const handleSubmit = async () => {
    if (isSaveDisabled) return;

    setIsSubmitting(true);
    setRequestErrorMessage(null);

    try {
      const saved = await onSubmit({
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
      });

      if (saved) {
        onClose();
        return;
      }

      setRequestErrorMessage('메모를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    } catch {
      setRequestErrorMessage('메모를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!memo?.id || isSubmitting) return;

    setIsSubmitting(true);
    setRequestErrorMessage(null);

    try {
      const deleted = await onDelete(memo.id);

      if (deleted) {
        onClose();
        return;
      }

      setRequestErrorMessage('메모를 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    } catch {
      setRequestErrorMessage('메모를 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteClick = () => {
    if (!memo?.id) return;

    if (isDeleteWarningVisible) {
      void handleConfirmDelete();
      return;
    }

    setIsDeleteWarningVisible(true);
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-start justify-center bg-transparent px-6 pt-[clamp(24px,calc((100dvh-780px)/2),150px)] pb-6"
      onMouseDown={handleBackdropMouseDown}
    >
      <section
        inert={isCloseConfirmOpen}
        className="flex h-[780px] max-h-full min-h-0 w-full max-w-[990px] min-w-0 flex-col overflow-hidden rounded-[8px] border border-gray-300 bg-white shadow-[0_12px_30px_rgba(0,0,0,0.18)]"
      >
        <header className="flex h-[68px] shrink-0 items-center justify-between border-b border-gray-300 bg-gray-100 px-[24px]">
          <div className="flex items-center gap-[8px]">
            <button
              ref={closeButtonRef}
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
            onClick={() => void handleSubmit()}
            disabled={isSaveDisabled}
            className="bg-secondary-700 flex h-[44px] w-[104px] items-center justify-center gap-[8px] rounded-[10px] text-[14px] font-medium text-white disabled:cursor-default disabled:opacity-60"
          >
            <CreateIcon className="h-[16px] w-[16px]" aria-hidden="true" />
            {isSubmitting ? '저장 중...' : memo ? '수정하기' : '생성하기'}
          </button>
        </header>

        <div className="flex min-h-[56px] shrink-0 flex-wrap items-center justify-between gap-3 border-b border-gray-300 px-6 py-2 lg:px-8">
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
              disabled={isSubmitting}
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
                disabled={isSubmitting}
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
        </div>

        <MemoRichEditor value={content} onChange={setContent} onDirtyChange={setHasContentChanges}>
          <input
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

      {requestErrorMessage || imageErrorMessage || isDeleteWarningVisible ? (
        <div
          role="alert"
          aria-live="assertive"
          className="bg-tag-red-100 text-error pointer-events-none absolute top-[20px] left-1/2 z-[60] flex min-h-[44px] w-max max-w-[calc(100%-48px)] -translate-x-1/2 items-center rounded-[8px] px-[18px] py-[10px] text-[14px] leading-[20px] font-medium break-keep shadow-[0_6px_20px_rgba(15,23,42,0.14)]"
        >
          {requestErrorMessage ??
            imageErrorMessage ??
            '메모를 삭제하시겠습니까? 삭제 버튼을 한 번 더 눌러주세요.'}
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
