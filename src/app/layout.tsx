import QueryProvider from '@/providers/QueryProvider';
import { cookies } from 'next/headers';
import { getAuthSessionRevision } from '@/lib/authSession';
import './globals.css';

import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'Cheese',
  description: 'Cheese - 취준을 위한 치즈 플랫폼',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // (app) 레이아웃의 me/demoStatus 조회와 동일한 요청 쿠키 스냅샷이다.
  const cookieStore = await cookies();
  const initialSessionRevision = getAuthSessionRevision(cookieStore.toString());
  return (
    <html lang="ko">
      <body>
        <QueryProvider initialSessionRevision={initialSessionRevision}>
          <main className="min-h-dvh">{children}</main>
        </QueryProvider>
      </body>
    </html>
  );
}
