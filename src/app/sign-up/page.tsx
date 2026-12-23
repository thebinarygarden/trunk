import { AuthCard } from '@/components/auth/auth-card';
import { SignUpForm } from '@/components/auth/sign-up-form';
import { getSocialProviders } from '@/lib/auth-service';
import { getI18n } from '@/lib/i18n';
import { withAuthService } from '@/components/auth/with-auth-service';

export default withAuthService(async function SignUpPage() {
    const { t } = await getI18n();
    return (
        <AuthCard title={t.auth.signUp.title}>
            <SignUpForm socialProviders={await getSocialProviders()} t={t.auth} />
        </AuthCard>
    );
});
