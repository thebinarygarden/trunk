import { Checkbox, Input } from '@binarygarden/flora/form';
import type { ApiResource, OAuthClient } from '@/lib/auth-service';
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
        hint={t.admin.appNameNote}
        defaultValue={client?.client_name}
        required
      />
      <Input
        label={t.admin.redirectUris}
        name="redirectUris"
        placeholder="https://flora.app/api/auth/callback/binarygarden"
        hint={t.admin.redirectUrisNote}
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
      {resources.length > 0 && (
        <fieldset className="auth-group">
          <legend className="fl-label">{t.admin.apis}</legend>
          <span className="fl-hint">{t.admin.apisNote}</span>
          {resources.map((resource) => (
            <Checkbox
              key={resource.identifier}
              name="resources"
              value={resource.identifier}
              defaultChecked={client?.resources.includes(resource.identifier)}
              label={resource.name}
              description={resource.identifier}
            />
          ))}
        </fieldset>
      )}
    </>
  );
}
