import type { ReactNode } from 'react';
import { Checkbox, Input } from '@binarygarden/flora/form';
import { IconInfo } from '@binarygarden/flora/icons';
import { Tooltip } from '@binarygarden/flora/ui';
import type { ApiResource, OAuthClient } from '@/lib/auth-service';
import type { Dict } from '@/lib/i18n';

// A setting with an info icon beside it; the explanation shows on hover or focus.
export function WithInfo({
  info,
  label,
  children,
}: {
  info: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="info-row">
      {children}
      <Tooltip content={info}>
        <button type="button" className="info-button" aria-label={label}>
          <IconInfo size={16} />
        </button>
      </Tooltip>
    </div>
  );
}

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
      <WithInfo info={t.admin.info.appName} label={t.admin.about}>
        <Input
          label={t.admin.appName}
          name="name"
          placeholder="flora"
          defaultValue={client?.client_name}
          required
        />
      </WithInfo>
      <WithInfo info={t.admin.info.redirectUris} label={t.admin.about}>
        <Input
          label={t.admin.redirectUris}
          name="redirectUris"
          placeholder="https://flora.app/api/auth/callback/binarygarden"
          hint={t.admin.spaceSeparated}
          defaultValue={client?.redirect_uris.join(' ')}
          required
        />
      </WithInfo>
      <WithInfo info={t.admin.info.firstParty} label={t.admin.about}>
        <Checkbox
          name="firstParty"
          defaultChecked={client ? !!client.skip_consent : true}
          label={t.admin.firstParty}
          description={t.admin.firstPartyNote}
        />
      </WithInfo>
      <WithInfo info={t.admin.info.inviteOnly} label={t.admin.about}>
        <Checkbox
          name="inviteOnly"
          defaultChecked={client?.access === 'invite'}
          label={t.admin.inviteOnly}
          description={t.admin.inviteOnlyNote}
        />
      </WithInfo>
      {resources.length > 0 && (
        <WithInfo info={t.admin.info.apis} label={t.admin.about}>
          <fieldset className="auth-group">
            <legend className="fl-label">{t.admin.apis}</legend>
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
        </WithInfo>
      )}
    </>
  );
}
