'use client';

import { useId, type Ref } from 'react';

import BaseModal from '@/components/common/Modal';
import { Button } from '@/components/common/Button';

import { cn } from '@/lib/cn';

import CloseIcon from '@/assets/icons/common/close.svg';

type MypageModalLayoutProps = {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  titleClassName?: string;
  children: React.ReactNode;

  buttonText?: string;
  buttonClassName?: string;

  onConfirm?: () => void;
  submitFormId?: string;

  errorMessage?: string;
  disabled?: boolean;
  closeDisabled?: boolean;
  cancelText?: string;
  dialogRef?: Ref<HTMLDivElement>;
  dialogClassName?: string;
};

export default function MypageModalLayout({
  isOpen,
  onClose,
  title,
  titleClassName,
  children,

  buttonText = '저장',
  buttonClassName,

  onConfirm,
  submitFormId,

  errorMessage,
  disabled,
  closeDisabled = false,
  cancelText,
  dialogRef,
  dialogClassName,
}: MypageModalLayoutProps) {
  const titleId = useId();
  const handleClose = () => {
    if (!closeDisabled) onClose();
  };

  return (
    <BaseModal isOpen={isOpen} onClose={handleClose} closeOnEscape={!closeDisabled} hasOverlay>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-busy={closeDisabled}
        tabIndex={-1}
        className={cn(
          'max-h-[calc(100dvh-2.5rem)] w-[393px] max-w-full overflow-y-auto rounded-[10px] border border-gray-400 bg-white px-[26px] py-4',
          dialogClassName,
        )}
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2
            id={titleId}
            className={cn('text-[14px] leading-5 font-bold wrap-anywhere', titleClassName)}
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            disabled={closeDisabled}
            aria-label="Close modal"
            className="flex h-5 w-5 shrink-0 items-center justify-center disabled:opacity-50"
          >
            <CloseIcon className="h-2.5 w-2.5" />
          </button>
        </div>

        {children}

        <div className="mt-3 flex flex-col gap-2">
          {errorMessage && (
            <p role="alert" className="text-error text-[12px] font-medium wrap-anywhere">
              {errorMessage}
            </p>
          )}

          <div className="flex items-center justify-end gap-2">
            {cancelText && (
              <Button
                type="button"
                variant="gray"
                size={28}
                paddingX={12}
                disabled={closeDisabled}
                onClick={handleClose}
              >
                {cancelText}
              </Button>
            )}

            <Button
              type={submitFormId ? 'submit' : 'button'}
              form={submitFormId}
              size={28}
              paddingX={12}
              className={cn('tracking-[-0.04em]', buttonClassName)}
              onClick={submitFormId ? undefined : onConfirm}
              disabled={disabled || closeDisabled}
            >
              {buttonText}
            </Button>
          </div>
        </div>
      </div>
    </BaseModal>
  );
}
