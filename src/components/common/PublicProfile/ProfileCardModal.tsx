import type { ReactNode, Ref } from 'react';

import BaseModal from '@/components/common/Modal';
import ProfileImage from '@/components/common/ProfileImage';
import { Button } from '@/components/common/Button';

import ProfileCardItem from './ProfileCardItem';

import { cn } from '@/lib/cn';
import { maskEmail } from '@/lib/maskEmail';

import CloseIcon from '@/assets/icons/common/close.svg';
import ContactIcon from '@/assets/icons/common/contact.svg';

import type { ProfileType } from '@/types/profile';

const PROFILE_TYPE_LABEL: Record<ProfileType, string> = {
  personal: '개인 회원',
  company: '기업 회원',
};

type ProfileItem = {
  label: string;
  value: ReactNode;
  valueClassName?: string;
};

type ProfileCardModalProps = {
  isOpen: boolean;
  onClose: () => void;
  dialogRef?: Ref<HTMLDivElement>;

  profileType: ProfileType;
  name: string;
  email: string;
  profileImageUrl?: string;

  gradientClassName: string;
  profileItems: ProfileItem[];

  onContact: () => void;
  contactDisabled?: boolean;
};

export default function ProfileCardModal({
  isOpen,
  onClose,
  dialogRef,
  profileType,
  name,
  email,
  profileImageUrl,
  gradientClassName,
  profileItems,
  onContact,
  contactDisabled = false,
}: ProfileCardModalProps) {
  return (
    <BaseModal isOpen={isOpen} onClose={onClose} scope="content" hasOverlay>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={`${name} 님의 프로필`}
        tabIndex={-1}
        // width = 100vw - sidebar (260px) - modal horizontal margins (298px)
        className="bg-bg-2 flex max-h-[calc(100dvh-2.5rem)] w-[calc(100vw-558px)] max-w-[1362px] min-w-[720px] flex-col overflow-hidden rounded-[10px] p-2"
      >
        <header className="flex shrink-0 items-center justify-between px-8 pt-11 pb-6">
          <div className="h-[61px]">
            <h2 className="text-[24px] font-bold">{name} 님의 프로필</h2>
            <p className="text-[20px] font-medium text-gray-600">
              {PROFILE_TYPE_LABEL[profileType]}
            </p>
          </div>

          <button type="button" onClick={onClose} aria-label="프로필 닫기">
            <CloseIcon className="m-[15px] h-[30px] text-gray-700" />
          </button>
        </header>

        <div className="min-h-0 overflow-auto overscroll-contain [scrollbar-color:var(--color-gray-400)_transparent]">
          <div className="px-8 pb-11">
            <div className="overflow-hidden rounded-[10px]">
              <div className={cn('h-25 w-full bg-linear-to-r', gradientClassName)} />

              <section className="bg-bg-white flex flex-col gap-8 px-8 pt-8 pb-10">
                <section
                  className="flex items-center justify-between px-[6.8px]"
                  aria-label="프로필 정보"
                >
                  <div className="flex items-center gap-5">
                    <ProfileImage src={profileImageUrl} size={100} />

                    <div className="flex flex-col gap-3 font-medium">
                      <span className="text-[20px]">{name}</span>
                      <span className="text-gray-600">{maskEmail(email)}</span>
                    </div>
                  </div>

                  <Button
                    onClick={onContact}
                    disabled={contactDisabled}
                    width={182}
                    size={54}
                    className="gap-3"
                  >
                    <ContactIcon className="h-[13px]" />
                    메시지 보내기
                  </Button>
                </section>

                <div className="grid grid-cols-2 items-stretch gap-x-8 gap-y-5 max-xl:grid-cols-1">
                  {profileItems.map((item) => (
                    <ProfileCardItem
                      key={item.label}
                      label={item.label}
                      value={item.value}
                      valueClassName={item.valueClassName}
                    />
                  ))}
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </BaseModal>
  );
}
