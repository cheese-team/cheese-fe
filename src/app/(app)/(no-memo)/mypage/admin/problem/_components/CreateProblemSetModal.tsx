'use client';

import { useEffect, useId, useRef, useState } from 'react';

import { ApiError } from '@/api/client';
import {
  PROBLEM_MAIN_CATEGORY_TABS,
  PROBLEM_SUB_CATEGORY_TABS,
} from '@/app/(app)/problem/_constants/problemFilters';
import type { ProblemMainCategory } from '@/app/(app)/problem/_types/problem';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import BaseModal from '@/components/common/Modal';
import { Select } from '@/components/common/Select';
import { useCreateAdminProblemSet } from '@/queries/admin/useCreateAdminProblemSet';
import { useUploadFile } from '@/queries/files/useUploadFile';

import CloseIcon from '@/assets/icons/common/close.svg';
import UploadIcon from '@/assets/icons/common/upload.svg';

const CATEGORY_OPTIONS = PROBLEM_MAIN_CATEGORY_TABS.filter(({ value }) => value !== 'all');
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const SELECT_STYLE =
  'h-10 gap-2 px-2 data-[state=open]:rounded-none data-[state=open]:border-0 data-[state=open]:border-b-2 data-[state=open]:pl-2';

type FormErrors = Partial<Record<'title' | 'category' | 'subCategory' | 'thumbnail', string>>;

type CreateProblemSetModalProps = {
  userId: string;
  onClose: () => void;
  onCreated: () => void;
};

/** 기존 입력 컴포넌트로 문제집 정보를 입력하고 선택한 썸네일을 함께 등록한다. */
export default function CreateProblemSetModal({
  userId,
  onClose,
  onCreated,
}: CreateProblemSetModalProps) {
  const id = useId();
  const dialogRef = useRef<HTMLFormElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);
  const mountedRef = useRef(false);
  const uploadedThumbnail = useRef<{ file: File; id: string } | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ProblemMainCategory | ''>('');
  const [subCategory, setSubCategory] = useState('');
  const [description, setDescription] = useState('');
  const [thumbnail, setThumbnail] = useState<File | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { mutateAsync: createProblemSet } = useCreateAdminProblemSet();
  const { mutateAsync: uploadFile } = useUploadFile();

  const subCategoryOptions =
    category === 'cs'
      ? [{ label: 'CS', value: 'cs' }]
      : (PROBLEM_SUB_CATEGORY_TABS[category || 'all'] ?? []).filter(({ value }) => value !== 'all');

  useEffect(() => {
    mountedRef.current = true;
    const trigger = document.activeElement;
    const frame = requestAnimationFrame(() => titleRef.current?.focus());
    return () => {
      mountedRef.current = false;
      cancelAnimationFrame(frame);
      requestAnimationFrame(() => {
        if (
          trigger instanceof HTMLElement &&
          trigger.isConnected &&
          document.activeElement === document.body
        ) {
          trigger.focus({ preventScroll: true });
        }
      });
    };
  }, []);

  const handleClose = () => {
    if (!submittingRef.current) onClose();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current) return;

    const nextErrors: FormErrors = {};
    if (!title.trim()) nextErrors.title = '문제집 제목을 입력해 주세요.';
    if (!CATEGORY_OPTIONS.some(({ value }) => value === category)) {
      nextErrors.category = '분류를 선택해 주세요.';
    }
    if (!subCategoryOptions.some(({ value }) => value === subCategory)) {
      nextErrors.subCategory = '세부 분류를 선택해 주세요.';
    }
    if (errors.thumbnail) nextErrors.thumbnail = errors.thumbnail;
    setErrors(nextErrors);
    setSubmitError('');
    const firstError = Object.keys(nextErrors)[0];
    if (firstError) {
      document.getElementById(`${id}-${firstError}`)?.focus();
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    dialogRef.current?.focus();
    try {
      if (thumbnail && uploadedThumbnail.current?.file !== thumbnail) {
        const uploaded = await uploadFile({ file: thumbnail });
        uploadedThumbnail.current = { file: thumbnail, id: uploaded.id };
      }
      await createProblemSet({
        userId,
        input: {
          title: title.trim(),
          category,
          subCategory,
          ...(description.trim() ? { description: description.trim() } : {}),
          ...(thumbnail && uploadedThumbnail.current
            ? { thumbnailFileId: uploadedThumbnail.current.id }
            : {}),
        },
      });
      if (mountedRef.current) onCreated();
    } catch (error) {
      if (!mountedRef.current) return;
      setSubmitError(
        error instanceof ApiError && error.status === 401
          ? '로그인이 만료되었습니다. 다시 로그인한 후 등록해 주세요.'
          : error instanceof ApiError && error.status === 403
            ? '관리자 계정만 문제집을 등록할 수 있습니다.'
            : error instanceof Error
              ? error.message
              : '문제집 등록에 실패했습니다. 다시 시도해 주세요.',
      );
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) setIsSubmitting(false);
    }
  };

  return (
    <BaseModal isOpen hasOverlay onClose={handleClose} closeOnEscape={!isSubmitting}>
      <form
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-heading`}
        aria-busy={isSubmitting}
        tabIndex={-1}
        noValidate
        onSubmit={handleSubmit}
        className="flex max-h-[calc(100dvh-2.5rem)] w-[480px] max-w-full flex-col gap-5 overflow-y-auto rounded-[10px] border border-gray-400 bg-white px-6 py-7 text-sm"
        onKeyDown={(event) => {
          const dialog = event.currentTarget;
          if (
            event.key !== 'Tab' ||
            !(event.target instanceof Node) ||
            !dialog.contains(event.target)
          )
            return;
          const controls = Array.from(
            dialog.querySelectorAll<HTMLElement>(
              'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
            ),
          ).filter((element) => element.getClientRects().length > 0);
          const first = controls[0];
          const last = controls[controls.length - 1];
          if (!first || !last) {
            event.preventDefault();
            dialog.focus();
          } else if (
            event.shiftKey &&
            (document.activeElement === first || document.activeElement === dialog)
          ) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }}
      >
        <div className="flex items-center justify-between">
          <h2 id={`${id}-heading`} className="text-[20px] font-medium">
            문제집 등록
          </h2>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            aria-label="문제집 등록 닫기"
            className="flex h-5 w-5 items-center justify-center disabled:opacity-50"
          >
            <CloseIcon className="h-[15px] w-[15px] text-gray-700" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-title`} className="font-medium">
            문제집 제목 <span className="text-text-error">*</span>
          </label>
          <Input
            id={`${id}-title`}
            ref={titleRef}
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              setErrors((previous) => ({ ...previous, title: undefined }));
            }}
            placeholder="문제집 제목을 입력해 주세요"
            required
            disabled={isSubmitting}
            errorMessage={errors.title}
            className="h-10"
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor={`${id}-category`} className="font-medium">
              분류 <span className="text-text-error">*</span>
            </label>
            <Select
              id={`${id}-category`}
              value={category}
              options={CATEGORY_OPTIONS}
              placeholder="분류 선택"
              required
              disabled={isSubmitting}
              aria-invalid={errors.category ? true : undefined}
              aria-describedby={errors.category ? `${id}-category-error` : undefined}
              triggerClassName={SELECT_STYLE}
              onChange={(value) => {
                const selected = CATEGORY_OPTIONS.find((option) => option.value === value);
                if (!selected) return;
                setCategory(selected.value);
                setSubCategory('');
                setErrors((previous) => ({
                  ...previous,
                  category: undefined,
                  subCategory: undefined,
                }));
              }}
            />
            {errors.category && (
              <p id={`${id}-category-error`} role="alert" className="text-text-error text-xs">
                {errors.category}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor={`${id}-subCategory`} className="font-medium">
              세부 분류 <span className="text-text-error">*</span>
            </label>
            <Select
              id={`${id}-subCategory`}
              value={subCategory}
              options={subCategoryOptions}
              placeholder="세부 분류 선택"
              required
              disabled={isSubmitting || !category}
              aria-invalid={errors.subCategory ? true : undefined}
              aria-describedby={errors.subCategory ? `${id}-subCategory-error` : undefined}
              triggerClassName={SELECT_STYLE}
              onChange={(value) => {
                setSubCategory(value);
                setErrors((previous) => ({ ...previous, subCategory: undefined }));
              }}
            />
            {errors.subCategory && (
              <p id={`${id}-subCategory-error`} role="alert" className="text-text-error text-xs">
                {errors.subCategory}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor={`${id}-description`} className="font-medium">
            설명 <span className="text-text-muted font-normal">(선택)</span>
          </label>
          <textarea
            id={`${id}-description`}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            disabled={isSubmitting}
            placeholder="어떤 내용을 학습하는 문제집인지 소개해 주세요"
            className="focus:outline-secondary-600 min-h-24 resize-y rounded-[5px] border border-gray-400 p-3"
          />
        </div>

        <div className="flex flex-col gap-2">
          <span className="font-medium">
            썸네일 <span className="text-text-muted font-normal">(선택)</span>
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept={IMAGE_TYPES.join(',')}
            disabled={isSubmitting}
            className="hidden"
            aria-label="썸네일 파일 선택"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              const error = !IMAGE_TYPES.includes(file.type)
                ? 'JPG, PNG, GIF, WEBP 이미지만 등록할 수 있습니다.'
                : file.size > MAX_IMAGE_SIZE
                  ? '이미지는 최대 5MB까지 등록할 수 있습니다.'
                  : undefined;
              setErrors((previous) => ({ ...previous, thumbnail: error }));
              setThumbnail(error ? null : file);
              uploadedThumbnail.current = null;
              event.target.value = '';
            }}
          />
          <div className="flex items-center gap-3">
            <Button
              id={`${id}-thumbnail`}
              type="button"
              variant="outlineLightGray"
              size={36}
              paddingX={12}
              disabled={isSubmitting}
              onClick={() => fileInputRef.current?.click()}
              className="shrink-0 gap-2"
            >
              <UploadIcon className="w-3" aria-hidden="true" /> 이미지 선택
            </Button>
            {(thumbnail || errors.thumbnail) && (
              <>
                {thumbnail && (
                  <span className="min-w-0 truncate" title={thumbnail.name}>
                    {thumbnail.name}
                  </span>
                )}
                <button
                  type="button"
                  disabled={isSubmitting}
                  aria-label="선택한 썸네일 제거"
                  onClick={() => {
                    setThumbnail(null);
                    setErrors((previous) => ({ ...previous, thumbnail: undefined }));
                    uploadedThumbnail.current = null;
                    document.getElementById(`${id}-thumbnail`)?.focus({ preventScroll: true });
                  }}
                  className="shrink-0 p-1 text-gray-600"
                >
                  <CloseIcon className="h-3 w-3" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
          <p className="text-text-muted text-xs">
            JPG, PNG, GIF, WEBP / 최대 5MB. 선택하지 않으면 기본 이미지가 표시됩니다.
          </p>
          {errors.thumbnail && (
            <p role="alert" className="text-text-error text-xs">
              {errors.thumbnail}
            </p>
          )}
        </div>

        {submitError && (
          <p role="alert" className="text-text-error text-sm">
            {submitError}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="gray"
            size={36}
            paddingX={16}
            onClick={handleClose}
            disabled={isSubmitting}
          >
            취소
          </Button>
          <Button type="submit" size={36} paddingX={16} disabled={isSubmitting}>
            {isSubmitting ? '등록 중…' : '등록하기'}
          </Button>
        </div>
      </form>
    </BaseModal>
  );
}
