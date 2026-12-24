import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Button, Input } from '@binarygarden/flora/form';
import { invite, revoke } from '@/app/admin/clients/actions';
import { AuthCard } from '@/components/auth/auth-card';
import { withAuthService } from '@/components/auth/with-auth-service';
import {
  getGrants,
  getOAuthClientPublic,
  getSession,
} from '@/lib/auth-service';
import { format } from '@/lib/format';
import { getI18n } from '@/lib/i18n';

// Who may sign in to one invite-only app.
export default withAuthService(async function InvitationsPage({
  params,
}: {
  params: Promise<{ clientId: string }>;
}) {
  const session = await getSession();
  if (!session?.isAdmin) notFound();

  const { clientId } = await params;
  const [client, grants] = await Promise.all([
    getOAuthClientPublic(clientId),
    getGrants(clientId),
  ]);
  const { t } = await getI18n();
  const app = client.client_name ?? t.admin.unnamed;

  return (
    <AuthCard title={format(t.admin.invitationsFor, { app })}>
      <div className="col" style={{ gap: 'var(--space-6)' }}>
        <Link href="/admin/clients" className="auth-note">
          {t.admin.backToClients}
        </Link>
        {grants.length ? (
          <ul className="auth-list">
            {grants.map((grant) => (
              <li key={grant.id}>
                <span style={{ wordBreak: 'break-all' }}>
                  {grant.email} · {t.admin.status[grant.status]}
                </span>
                {grant.status !== 'revoked' && (
                  <form action={revoke.bind(null, grant.id)}>
                    <Button type="submit" variant="danger" size="sm">
                      {t.admin.revoke}
                    </Button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="auth-note">{t.admin.noInvitations}</p>
        )}
        <form action={invite.bind(null, clientId)} className="auth-form">
          <Input
            label={t.admin.inviteEmail}
            name="email"
            type="email"
            required
          />
          <Button type="submit" className="full">
            {t.admin.invite}
          </Button>
        </form>
      </div>
    </AuthCard>
  );
});
