import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Card } from '@binarygarden/flora/ui';
import { AuthCard } from '@/components/auth/auth-card';
import { CreateClientForm } from '@/app/admin/clients/create-client-form';
import {
  getApiResources,
  getOAuthClients,
  getSession,
} from '@/lib/auth-service';
import { format } from '@/lib/format';
import { getI18n } from '@/lib/i18n';
import { withAuthService } from '@/components/auth/with-auth-service';

// Apps that sign users in through Binary Garden (e.g. flora.app) are registered here.
export default withAuthService(async function ClientsPage() {
  const session = await getSession();
  if (!session?.isAdmin) notFound();

  const [clients, resources] = await Promise.all([
    getOAuthClients(),
    getApiResources(),
  ]);
  const { t } = await getI18n();
  const apiNames = (identifiers: string[]) =>
    identifiers
      .map((id) => resources.find((r) => r.identifier === id)?.name ?? id)
      .join(', ');

  return (
    <AuthCard title={t.admin.title}>
      <div className="col" style={{ gap: 'var(--space-6)' }}>
        <div className="col" style={{ gap: 'var(--space-2)' }}>
          {clients?.map((client) => (
            <Card key={client.client_id} variant="sunken" padding="sm">
              <div
                style={{ font: 'var(--type-small)', wordBreak: 'break-all' }}
              >
                <div style={{ fontWeight: 'var(--weight-medium)' }}>
                  {client.client_name ?? t.admin.unnamed}
                </div>
                <div style={{ color: 'var(--text-muted)' }}>
                  {client.client_id}
                </div>
                <div style={{ color: 'var(--text-faint)' }}>
                  {client.redirect_uris.join(', ')}
                </div>
                {client.resources.length > 0 && (
                  <div style={{ color: 'var(--text-faint)' }}>
                    {format(t.admin.canCall, {
                      apis: apiNames(client.resources),
                    })}
                  </div>
                )}
                <Link href={`/admin/clients/${client.client_id}`}>
                  {client.access === 'invite'
                    ? t.admin.editAndInvitations
                    : t.admin.edit}
                </Link>
              </div>
            </Card>
          ))}
        </div>
        <CreateClientForm t={t} resources={resources} />
        <div className="col" style={{ gap: 'var(--space-2)' }}>
          <h2 className="auth-title" style={{ margin: 0 }}>
            {t.admin.apis}
          </h2>
          <p className="auth-note">{t.admin.apisNote}</p>
          <ul className="auth-list">
            {resources.map((resource) => (
              <li key={resource.identifier}>
                <span style={{ wordBreak: 'break-all' }}>
                  {resource.name} · {resource.identifier}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </AuthCard>
  );
});
