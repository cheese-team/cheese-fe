'use client';

import { useRef } from 'react';
import { Button } from '@/components/common/Button';
import ChevronIcon from '@/assets/icons/common/chevron.svg';
import { START_PAGE_OPTIONS, isStartPage } from '@/lib/startPage';
import { useUserSettings, useUpdateStartPage } from '@/queries/mypage/useUserSettings';

import SettingItem from '../_components/Layout/SettingItem';
import { SETTINGS_ITEMS } from './_constants/settingsItems';

const startPageItem = SETTINGS_ITEMS.find((item) => item.key === 'startPage');

export default function SettingsPage() {
  const { data, isPending, isError, isFetching, refetch } = useUserSettings();
  const update = useUpdateStartPage();
  const lock = useRef(false);
  const handleChange = async (value: string) => {
    if (!isStartPage(value) || lock.current || !data || value === data.startPage) return;
    lock.current = true;
    try {
      await update.mutateAsync(value);
    } catch {
      /* mutation 오류 안내를 표시하고 기존 값을 유지한다. */
    } finally {
      lock.current = false;
    }
  };
  return (
    <div>
      {startPageItem && (
        <div className="p-3">
          <SettingItem
            label={startPageItem.label}
            value={startPageItem.value}
            icon={startPageItem.icon}
            buttonText={
              START_PAGE_OPTIONS.find((option) => option.value === data?.startPage)?.label ??
              (isPending ? '로딩 중' : '—')
            }
            buttonIcon={<ChevronIcon className="mx-[5px] h-[10px] rotate-90" />}
            buttonIconPosition="right"
            disabled={isPending || isFetching || update.isPending || !data}
            dropdown={{
              value: isStartPage(data?.startPage) ? data.startPage : '',
              options: START_PAGE_OPTIONS,
              onChange: (value) => void handleChange(value),
            }}
          />
        </div>
      )}
      {isError && (
        <div role="alert" className="mt-4 text-sm text-gray-700">
          설정을 불러오지 못했습니다.{' '}
          <Button
            variant="outline"
            disabled={isFetching || update.isPending}
            onClick={() => void refetch()}
          >
            다시 시도
          </Button>
        </div>
      )}
      {update.isError && (
        <p role="alert" className="text-error mt-4 text-sm">
          저장하지 못했습니다. 기존 설정을 유지합니다. 다시 선택해 주세요.
        </p>
      )}
    </div>
  );
}
