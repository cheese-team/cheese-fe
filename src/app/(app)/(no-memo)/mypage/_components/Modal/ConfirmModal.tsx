'use client';

import type { Ref } from 'react';

import MypageModalLayout from './MypageModalLayout';

type ConfirmModalProps = {
  isOpen: boolean;
  title: string;
  description: string;
  titleClassName?: string;
  buttonText?: string;
  buttonClassName?: string;
  onClose: () => void;
  onConfirm: () => void;
  disabled?: boolean;
  closeDisabled?: boolean;
  cancelText?: string;
  dialogRef?: Ref<HTMLDivElement>;
  dialogClassName?: string;
  errorMessage?: string;
};

export default function ConfirmModal({
  isOpen,
  title,
  description,
  titleClassName,
  buttonText,
  buttonClassName,
  onClose,
  onConfirm,
  disabled,
  closeDisabled,
  cancelText,
  dialogRef,
  dialogClassName,
  errorMessage,
}: ConfirmModalProps) {
  return (
    <MypageModalLayout
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      titleClassName={titleClassName}
      buttonText={buttonText}
      buttonClassName={buttonClassName}
      onConfirm={onConfirm}
      disabled={disabled}
      closeDisabled={closeDisabled}
      cancelText={cancelText}
      dialogRef={dialogRef}
      dialogClassName={dialogClassName}
      errorMessage={errorMessage}
    >
      <p className="text-[12px] font-medium wrap-anywhere whitespace-pre-line">{description}</p>
    </MypageModalLayout>
  );
}
