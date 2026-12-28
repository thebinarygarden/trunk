import { Checkbox, Input } from '@binarygarden/flora/form';
import type { ApiResource, OAuthClient } from '@/lib/auth-service';
import { format } from '@/lib/format';
import type { Dict } from '@/lib/i18n';

// The settings a client can have at registration and afterwards.
export function ClientFields({
  t,
  resources,
  client,
}: {
  t: Dict;
  resources: ApiResource[];
  client?: OAuthClient;
}) {
  return (
    <>
      <Input
        label={t.admin.appName}
        name="name"
        placeholder="flora"
        defaultValue={client?.client_name}
        required
      />
      <Input
        label={t.admin.redirectUris}
        name="redirectUris"
        placeholder="https://flora.app/api/auth/callback/binarygarden"
        hint={t.admin.spaceSeparated}
        defaultValue={client?.redirect_uris.join(' ')}
        required
      />
      <Checkbox
        name="firstParty"
        defaultChecked={client ? !!client.skip_consent : true}
        label={t.admin.firstParty}
        description={t.admin.firstPartyNote}
      />
      <Checkbox
        name="inviteOnly"
        defaultChecked={client?.access === 'invite'}
        label={t.admin.inviteOnly}
        description={t.admin.inviteOnlyNote}
      />
      {resources.map((resource) => (
        <Checkbox
          key={resource.identifier}
          name="resources"
          value={resource.identifier}
          defaultChecked={client?.resources.includes(resource.identifier)}
          label={format(t.admin.callsApi, { api: resource.name })}
          description={t.admin.callsApiNote}
        />
      ))}
    </>
  );
}
