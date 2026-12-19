import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { dehydrate, HydrationBoundary, QueryClient } from '@tanstack/react-query';

import AppSidebar from '@/components/layout/sidebar/AppSidebar';
import DemoNotice from './_components/DemoNotice';
import AppScrollToTopButton from './_components/AppScrollToTopButton';

import { getCachedMeFromServer } from '@/api/auth.api';
import { ApiError } from '@/api/client';
import { isDemoEmail } from '@/api/demoAuth.server';
import { authQueryKeys } from '@/queries/auth/authQueryKeys';

import { CalendarStoreProvider } from './calendar/_store/CalendarStoreProvider';
import { MemoFloatingWidget } from './memo/_components/MemoFloatingWidget';
import { MemoStoreProvider } from './memo/_store/MemoStoreProvider';

export default async function AppLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const cookie = cookieStore.toString();

  let user;

  try {
    user = await getCachedMeFromServer(cookie);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirect('/login');
    }

    throw error;
  }

  const queryClient = new QueryClient();

  queryClient.setQueryData(authQueryKeys.me(), user);
  queryClient.setQueryData(authQueryKeys.demoStatus(), { isDemo: isDemoEmail(user.account.email) });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <MemoStoreProvider>
        <CalendarStoreProvider>
          <div className="group/app flex min-h-dvh">
            <div data-app-controls className="contents">
              <AppSidebar />
            </div>

            <div className="flex h-dvh min-w-0 flex-1 flex-col">
              <DemoNotice />
              <main
                id="app-main"
                className="[container-type:size] relative min-h-0 flex-1 overflow-y-auto"
              >
                {children}
              </main>
            </div>

            <div
              data-app-controls
              className="group/floating contents max-md:group-has-[[data-memo-editor]]/app:hidden"
            >
              <AppScrollToTopButton />
              <MemoFloatingWidget />
            </div>
          </div>
        </CalendarStoreProvider>
      </MemoStoreProvider>
    </HydrationBoundary>
  );
}
