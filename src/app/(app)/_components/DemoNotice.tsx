'use client';
import { useDemoStatus } from '@/queries/auth/useDemoStatus';
export default function DemoNotice() {
  const { data } = useDemoStatus();
  if (!data?.isDemo) return null;
  return (
    <aside className="border-secondary-200 bg-secondary-100 shrink-0 border-b p-3 text-center text-sm text-gray-800">
      공유 체험 계정으로 이용 중입니다. 변경 사항은 다른 사용자에게도 반영됩니다. 실제 개인정보 및
      민감한 정보는 입력하거나 업로드하지 말아 주세요.
    </aside>
  );
}
