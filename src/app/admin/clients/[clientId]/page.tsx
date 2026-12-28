import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Button, Input } from '@binarygarden/flora/form';
import { invite, revoke, updateClient } from '@/app/admin/clients/actions';
import { ClientFields } from '@/app/admin/clients/client-fields';
import { AuthCard } from '@/components/auth/auth-card';
import { withAuthService } from '@/components/auth/with-auth-service';
import {
  getApiResources,
  getGrants,
  getOAuthClients,
  getSession,
} from '@/lib/auth-service';
import { getI18n } from '@/lib/i18n';

// One client's settings, and who is invited when it is invite-only.
export default withAuthService(async function ClientPage({
  params,
}: {
  params: Promise<{ clientId: string }>;
}) {
  const session = await getSession();
  if (!session?.isAdmin) notFound();

  const { clientId } = await params;
  const [clients, resources] = await Promise.all([
    getOAuthClients(),
    getApiResources(),
  ]);
  const client = clients.find((c) => c.client_id === clientId);
  if (!client) notFound();
  const inviteOnly = client.access === 'invite';
  const grants = inviteOnly ? await getGrants(clientId) : [];
  const { t } = await getI18n();

  return (
    <AuthCard title={client.client_name ?? t.admin.unnamed}>
      <div className="col" style={{ gap: 'var(--space-6)' }}>
        <Link href="/admin/clients" className="auth-note">
          {t.admin.backToClients}
        </Link>
        <form action={updateClient.bind(null, clientId)} className="auth-form">
          <ClientFields t={t} resources={resources} client={client} />
          <p className="auth-note">
            {client.token_endpoint_auth_method === 'none'
              ? t.admin.isPublic
              : t.admin.isConfidential}
          </p>
          <Button type="submit" className="full">
            {t.admin.save}
          </Button>
        </form>
        {inviteOnly && <Invitations />}
      </div>
    </AuthCard>
  );

  function Invitations() {
    return (
      <>
        <h2 className="auth-title" style={{ margin: 0 }}>
          {t.admin.invitations}
        </h2>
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
      </>
    );
  }
});
