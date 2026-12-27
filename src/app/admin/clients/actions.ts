'use server';
import { refresh } from 'next/cache';
import { createOAuthClient, inviteToApp, revokeGrant } from '@/lib/auth-service';

export type CreateClientState = { clientId?: string; clientSecret?: string; error?: string };

// Admin-only: the OAuth provider's clientPrivileges hook rejects anyone not in ADMIN_USER_IDS.
export async function createClient(_prev: CreateClientState, form: FormData): Promise<CreateClientState> {
    try {
        // A public client (desktop/mobile app) cannot keep a secret, so it gets none and
        // must use PKCE; the provider then ignores the port on loopback redirect uris.
        const publicClient = form.get('publicClient') === 'on';
        // An app that calls an api names it here, so its access tokens are issued for that api.
        const resource = String(form.get('resource') ?? '').trim();
        const client = await createOAuthClient({
            client_name: String(form.get('name')),
            redirect_uris: String(form.get('redirectUris')).split(/\s+/).filter(Boolean),
            grant_types: ['authorization_code', 'refresh_token'],
            ...(resource ? { resources: [resource] } : {}),
            skip_consent: form.get('firstParty') === 'on',
            ...(form.get('inviteOnly') === 'on' ? { metadata: { access: 'invite' } } : {}),
            ...(publicClient
                ? { token_endpoint_auth_method: 'none', require_pkce: true, application_type: 'native' }
                : {}),
        });
        refresh();
        return { clientId: client.client_id, clientSecret: client.client_secret };
    } catch (error) {
        return { error: error instanceof Error ? error.message : 'Could not create client.' };
    }
}

export async function invite(clientId: string, form: FormData) {
    await inviteToApp(clientId, String(form.get('email')));
    refresh();
}

export async function revoke(id: string) {
    await revokeGrant(id);
    refresh();
}
