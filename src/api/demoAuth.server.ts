import 'server-only';
import type { ProfileType } from '@/types/profile';

function credentials(type: ProfileType) {
  return type === 'personal'
    ? { email: process.env.DEMO_PERSONAL_EMAIL, password: process.env.DEMO_PERSONAL_PASSWORD }
    : { email: process.env.DEMO_COMPANY_EMAIL, password: process.env.DEMO_COMPANY_PASSWORD };
}
export function isDemoEnabled(type: ProfileType) {
  const { email, password } = credentials(type);
  return (
    process.env.DEMO_LOGIN_ENABLED !== 'false' &&
    Boolean(process.env.API_BASE_URL && email && password)
  );
}
export function isDemoEmail(email: string) {
  return [process.env.DEMO_PERSONAL_EMAIL, process.env.DEMO_COMPANY_EMAIL].some(
    (value) => value && value.trim().toLowerCase() === email.trim().toLowerCase(),
  );
}
export async function loginDemoFromServer(type: ProfileType) {
  return fetch(`${process.env.API_BASE_URL?.replace(/\/$/, '')}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials(type)),
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
  });
}
