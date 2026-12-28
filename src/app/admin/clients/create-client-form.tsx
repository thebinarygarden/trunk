'use client';
import { useActionState } from 'react';
import { Button, Checkbox } from '@binarygarden/flora/form';
import { Badge, CopyableText } from '@binarygarden/flora/ui';
import {
  createClient,
  type CreateClientState,
} from '@/app/admin/clients/actions';
import { ClientFields, WithInfo } from '@/app/admin/clients/client-fields';
import type { ApiResource } from '@/lib/auth-service';
import type { Dict } from '@/lib/i18n';

export function CreateClientForm({
  t,
  resources,
}: {
  t: Dict;
  resources: ApiResource[];
}) {
  const [state, action, pending] = useActionState<CreateClientState, FormData>(
    createClient,
    {}
  );

  return (
    <form action={action} className="auth-form">
      <h2 className="auth-title" style={{ margin: 0 }}>
        {t.admin.register}
      </h2>
      <ClientFields t={t} resources={resources}>
        <WithInfo info={t.admin.info.publicClient} label={t.admin.about}>
          <Checkbox
            name="publicClient"
            label={t.admin.publicClient}
            description={t.admin.publicClientNote}
          />
        </WithInfo>
      </ClientFields>
      {state.error && <p className="auth-error">{state.error}</p>}
      {state.clientId && (
        <div className="col" style={{ gap: 'var(--space-3)' }}>
          {state.clientSecret && (
            <Badge tone="warn" dot>
              {t.admin.copySecret}
            </Badge>
          )}
          <CopyableText
            label={t.admin.clientId}
            value={state.clientId}
            labels={t.flora.copy}
          />
          {state.clientSecret && (
            <CopyableText
              label={t.admin.clientSecret}
              value={state.clientSecret}
              labels={t.flora.copy}
            />
          )}
        </div>
      )}
      <Button type="submit" loading={pending} className="full">
        {t.admin.create}
      </Button>
    </form>
  );
}
