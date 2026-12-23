import { AuthCard } from '@/components/auth/auth-card';
import { SignInForm } from '@/components/auth/sign-in-form';
import { getSocialProviders } from '@/lib/auth-service';
import { getI18n } from '@/lib/i18n';

export default async function SignInPage() {
  const { t } = await getI18n();
  return (
    <AuthCard title={t.auth.signIn.title}>
      <SignInForm socialProviders={await getSocialProviders()} t={t.auth} />
    </AuthCard>
  );
}
