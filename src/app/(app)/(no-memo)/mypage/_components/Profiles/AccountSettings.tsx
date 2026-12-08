import { useDemoStatus } from '@/queries/auth/useDemoStatus';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/common/Button';

import SettingItem from '../Layout/SettingItem';
import { getAccountItems } from './profile.data';

import type { AccountSettings } from '@/types/profile';
import type { MypageModalItem } from '../Modal/types';

type AccountSettingsProps = {
  profile: AccountSettings;
  onOpenModal: (item: MypageModalItem) => void;
};

export default function AccountSettings({ profile, onOpenModal }: AccountSettingsProps) {
  const router = useRouter();
  const { data: demo, isPending, isError, isFetching, refetch } = useDemoStatus();
  // 이미 확인한 일반 계정은 백그라운드 갱신 실패만으로 제한하지 않는다.
  const restricted = demo?.isDemo ?? true;

  const accountItems = getAccountItems(profile);

  return (
    <div>
      <h2 className="mt-8 text-[20px] font-medium text-gray-700">계정 설정</h2>

      {demo?.isDemo && (
        <p className="mt-3 text-sm text-gray-700">
          공유 체험 계정은 회원 탈퇴 및 비밀번호 변경을 이용할 수 없습니다.
        </p>
      )}
      {isPending && (
        <p role="status" className="mt-3 text-sm text-gray-700">
          계정 유형을 확인하고 있습니다.
        </p>
      )}
      {isError && (
        <div role="alert" className="mt-3 text-sm text-gray-700">
          <p>
            {demo
              ? '계정 정보 갱신에 실패했습니다. 마지막으로 확인한 계정 상태를 유지합니다.'
              : '계정 유형을 확인하지 못했습니다. 확인 전까지 탈퇴와 비밀번호 변경을 잠시 제한합니다.'}
          </p>
          <Button variant="outline" disabled={isFetching} onClick={() => void refetch()}>
            {isFetching ? '확인 중…' : '다시 확인'}
          </Button>
        </div>
      )}
      <div className="mt-5">
        {accountItems.map((item) => (
          <div key={item.label} className="border-b border-gray-300 p-3 last:border-b-0">
            <SettingItem
              {...item}
              disabled={restricted && ['deleteAccount', 'updatePassword'].includes(item.field)}
              truncateValue={item.field === 'contactMethod'}
              buttonClassName={item.danger ? 'enabled:!text-error-subtle' : ''}
              onClick={() => {
                if (restricted && ['deleteAccount', 'updatePassword'].includes(item.field)) return;
                if (item.field === 'updatePassword') {
                  router.push('/reset-password');
                  return;
                }

                if (!item.modalType) return;

                onOpenModal({
                  section: item.section,
                  field: item.field,
                  label: item.label,
                  value: item.editValue ?? item.value,
                  contactUrl: profile.contactUrl,
                  contactEmail: profile.contactEmail,
                  buttonText: item.buttonText,
                  options: item.options,
                  modalType: item.modalType,
                });
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
