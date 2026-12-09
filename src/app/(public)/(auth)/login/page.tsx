import { isDemoEnabled } from '@/api/demoAuth.server';
import LoginForm from './_components/LoginForm';
export const dynamic = 'force-dynamic';
export default function LoginPage() {
  return <LoginForm personal={isDemoEnabled('personal')} company={isDemoEnabled('company')} />;
}
