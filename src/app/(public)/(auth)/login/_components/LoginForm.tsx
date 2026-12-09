'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';

import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import PasswordInput from '../../../_components/PasswordInput';

import { useLogin } from '@/queries/auth/useLogin';

import { startOAuthLogin } from '../../_lib/oauth';

import { AUTH_MESSAGE } from '../../_constants/authMessage';

import BaseModal from '@/components/common/Modal/BaseModal';
import SeparatorIcon from '@/assets/icons/common/separator-vertival.svg';

export default function LoginForm({ personal, company }: { personal: boolean; company: boolean }) {
  const [selected, setSelected] = useState<'personal' | 'company'>();
  const demoTriggerRef = useRef<HTMLButtonElement | null>(null);
  const demoModalRef = useRef<HTMLDivElement | null>(null);
  const lock = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [demoError, setDemoError] = useState('');
  const confirmDemo = async () => {
    if (!selected || lock.current) return;
    lock.current = true;
    setIsSubmitting(true);
    setDemoError('');
    try {
      await login({ profileType: selected });
      router.push(
        `/auth/complete${searchParams.get('next') ? `?next=${encodeURIComponent(searchParams.get('next') ?? '')}` : ''}`,
      );
    } catch {
      setDemoError('체험 로그인에 실패했습니다. 잠시 후 다시 시도해 주세요.');
      lock.current = false;
      setIsSubmitting(false);
    }
  };
  const [loginError, setLoginError] = useState<string>();

  const { mutateAsync: login } = useLogin();

  const router = useRouter();

  const searchParams = useSearchParams();

  const oauthError = searchParams.get('oauthError');
  const provider = searchParams.get('provider');

  useEffect(() => {
    if (selected || lock.current) return;

    // 모달 DOM이 제거된 뒤, 모달을 열었던 버튼으로 포커스를 돌린다.
    const trigger = demoTriggerRef.current;
    demoTriggerRef.current = null;
    if (trigger?.isConnected) trigger.focus();
  }, [selected]);

  useEffect(() => {
    const modal = demoModalRef.current;
    if (!selected || !modal) return;

    if (isSubmitting) {
      modal.focus();
    } else if (demoError) {
      modal.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    }
  }, [selected, isSubmitting, demoError]);

  useEffect(() => {
    if (oauthError !== 'USE_EMAIL_LOGIN' || provider !== 'email') return;

    window.history.replaceState(null, '', '/login');

    alert('이미 이메일로 가입된 계정입니다.\n기존 이메일과 비밀번호로 로그인해 주세요.');
  }, [oauthError, provider]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (lock.current) return;
    lock.current = true;
    setIsSubmitting(true);
    setLoginError(undefined);

    const formData = new FormData(event.currentTarget);

    const loginData = {
      email: String(formData.get('email') ?? '').trim(),
      password: String(formData.get('password') ?? ''),
    };

    try {
      await login(loginData);
      router.push(
        `/auth/complete${searchParams.get('next') ? `?next=${encodeURIComponent(searchParams.get('next') ?? '')}` : ''}`,
      );
    } catch {
      setLoginError(AUTH_MESSAGE.LOGIN.INVALID);
      lock.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <form
        className="flex flex-col gap-5 pb-10"
        onSubmit={handleSubmit}
        onChange={() => setLoginError(undefined)}
      >
        <div className="flex flex-col gap-5">
          <Input
            label="아이디"
            name="email"
            type="email"
            placeholder="아이디"
            className="h-10 px-2 font-medium tracking-normal"
            showMessageSpace
          />
          <PasswordInput
            label="비밀번호"
            name="password"
            placeholder="비밀번호"
            errorMessage={loginError}
            className="h-10 px-2 font-medium tracking-normal"
            showMessageSpace
          />
        </div>

        <Button variant="light" type="submit" className="text-[16px]" disabled={isSubmitting}>
          로그인
        </Button>

        <div className="flex items-center justify-evenly font-medium tracking-normal text-gray-700">
          <Link
            className="flex-1 text-center"
            href="/signup"
            aria-disabled={isSubmitting}
            onClick={(event) => {
              if (lock.current) event.preventDefault();
            }}
          >
            회원가입
          </Link>
          <SeparatorIcon className="h-[13px] text-gray-500" />
          <Link
            className="flex-1 text-center"
            href="/reset-password"
            aria-disabled={isSubmitting}
            onClick={(event) => {
              if (lock.current) event.preventDefault();
            }}
          >
            비밀번호 재설정
          </Link>
        </div>
      </form>

      <section>
        <div className="flex items-center gap-4 pb-8">
          <div className="h-px flex-1 bg-gray-400" aria-hidden="true" />
          <span className="font-medium tracking-normal text-gray-500">간편로그인</span>
          <div className="h-px flex-1 bg-gray-400" aria-hidden="true" />
        </div>

        <div className="flex justify-center gap-[45px]">
          <Button
            variant="circle"
            aria-label="구글 로그인"
            disabled={isSubmitting}
            onClick={() => startOAuthLogin('google')}
          >
            <Image src="/brands/google.svg" width={19} height={20} alt="" />
          </Button>
          <Button
            variant="circle"
            className="bg-primary-700"
            aria-label="카카오 로그인"
            disabled={isSubmitting}
            onClick={() => startOAuthLogin('kakao')}
          >
            <Image src="/brands/kakao.svg" width={22} height={20} alt="" />
          </Button>
        </div>
      </section>

      {(personal || company) && (
        <section className="mt-8 flex flex-col gap-3 border-t border-gray-300 pt-6">
          <h2 className="text-center font-bold">회원가입 없이 치즈를 체험해보세요!</h2>
          {personal && (
            <Button
              variant="outline"
              disabled={isSubmitting}
              onClick={(event) => {
                demoTriggerRef.current = event.currentTarget;
                setDemoError('');
                setSelected('personal');
              }}
            >
              개인 회원으로 체험하기
            </Button>
          )}
          {company && (
            <Button
              variant="outline"
              disabled={isSubmitting}
              onClick={(event) => {
                demoTriggerRef.current = event.currentTarget;
                setDemoError('');
                setSelected('company');
              }}
            >
              기업 회원으로 체험하기
            </Button>
          )}
        </section>
      )}

      <BaseModal
        isOpen={!!selected}
        hasOverlay
        onClose={() => {
          if (!lock.current) setSelected(undefined);
        }}
      >
        <div
          ref={demoModalRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-title"
          onKeyDown={(event) => {
            if (event.key !== 'Tab') return;
            const buttons =
              event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
            if (buttons.length === 0) {
              event.preventDefault();
              event.currentTarget.focus();
              return;
            }
            const first = buttons[0];
            const last = buttons[buttons.length - 1];
            if (document.activeElement === event.currentTarget) {
              event.preventDefault();
              (event.shiftKey ? last : first)?.focus();
            } else if (event.shiftKey && document.activeElement === first) {
              event.preventDefault();
              last?.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault();
              first?.focus();
            }
          }}
          className="max-h-[80dvh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6"
        >
          <h2 id="demo-title" className="mb-4 text-xl font-bold">
            체험 계정 이용 안내
          </h2>

          <ul className="list-disc space-y-3 pl-5 text-sm text-gray-700">
            <li>체험 계정은 여러 사용자가 함께 이용하는 공유 계정입니다.</li>
            <li>작성하거나 수정한 데이터가 다른 사용자에게도 반영될 수 있습니다.</li>
            <li>실제 개인정보 및 이력서 등의 민감한 정보는 입력하거나 업로드하지 말아 주세요.</li>
            <li>테스트 데이터는 예고 없이 수정, 삭제 또는 초기화될 수 있습니다.</li>
            <li>실제 채용 지원 등 다른 회원에게 영향을 줄 수 있는 행동은 자제해 주세요.</li>
          </ul>
          {demoError && (
            <p role="alert" className="text-error mt-4">
              {demoError}
            </p>
          )}

          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <Button
              autoFocus
              variant="outline"
              size={40}
              paddingX={12}
              disabled={isSubmitting}
              onClick={() => {
                if (!lock.current) setSelected(undefined);
              }}
            >
              취소
            </Button>
            <Button size={40} paddingX={12} disabled={isSubmitting} onClick={confirmDemo}>
              {isSubmitting ? '로그인 중…' : '확인 후 체험하기'}
            </Button>
          </div>
        </div>
      </BaseModal>
    </div>
  );
}
