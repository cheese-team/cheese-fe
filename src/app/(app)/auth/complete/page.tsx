import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getStartPageFromServer } from '@/api/settings.server';
import { getLoginDestination } from '@/lib/startPage';

export default async function LoginCompletePage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  redirect(
    getLoginDestination(next) ?? (await getStartPageFromServer((await cookies()).toString())),
  );
}
