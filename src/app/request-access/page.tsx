import { redirect } from 'next/navigation';
import { SignOutButton } from '@/components/auth/account-actions';
import { AuthCard } from '@/components/auth/auth-card';
import { withAuthService } from '@/components/auth/with-auth-service';
import { getOAuthClientPublic, getSession } from '@/lib/auth-service';
import { format } from '@/lib/format';
import { getI18n } from '@/lib/i18n';

// The OAuth provider sends a signed-in user here with ?client_id=... when the
// app is invite-only and their email has no invitation.
export default withAuthService(async function RequestAccessPage({
  searchParams,
}: {
  searchParams: Promise<{ client_id?: string }>;
}) {
  const { client_id } = await searchParams;
  const session = await getSession();
  if (!session || !client_id) redirect('/sign-in');

  const client = await getOAuthClientPublic(client_id);
  const { t } = await getI18n();
  const app = client.client_name ?? t.auth.requestAccess.anApp;

  return (
    <AuthCard title={format(t.auth.requestAccess.title, { app })}>
      <div className="col">
        <p className="auth-note">
          {format(t.auth.requestAccess.note, {
            app,
            email: session.user.email,
          })}
        </p>
        <SignOutButton t={t.auth} />
      </div>
    </AuthCard>
  );
});
