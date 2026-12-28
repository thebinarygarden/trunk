'use server';
import { refresh } from 'next/cache';
import { createOAuthClient, inviteToApp, revokeGrant, updateOAuthClient } from '@/lib/auth-service';

// The settings shared by the register and edit forms.
function settingsFrom(form: FormData) {
    return {
        client_name: String(form.get('name')),
        redirect_uris: String(form.get('redirectUris')).split(/\s+/).filter(Boolean),
        skip_consent: form.get('firstParty') === 'on',
        // An update merges metadata, so an open app is written out, not left empty.
        metadata: { access: form.get('inviteOnly') === 'on' ? 'invite' : 'open' },
        // The apis ticked on the form; the app's access tokens can be issued for them.
        resources: form.getAll('resources').map(String),
    };
}

export type CreateClientState = {
    clientId?: string;
    clientSecret?: string;
    error?: string;
};

// Admin-only: the OAuth provider's clientPrivileges hook rejects anyone not in ADMIN_USER_IDS.
export async function createClient(_prev: CreateClientState, form: FormData): Promise<CreateClientState> {
    try {
        // A public client (desktop/mobile app) cannot keep a secret, so it gets none and
        // must use PKCE; the provider then ignores the port on loopback redirect uris.
        const publicClient = form.get('publicClient') === 'on';
        const { resources, ...settings } = settingsFrom(form);
        const client = await createOAuthClient({
            ...settings,
            grant_types: ['authorization_code', 'refresh_token'],
            ...(resources.length ? { resources } : {}),
            ...(publicClient
                ? {
                      token_endpoint_auth_method: 'none',
                      require_pkce: true,
                      application_type: 'native',
                  }
                : {}),
        });
        refresh();
        return { clientId: client.client_id, clientSecret: client.client_secret };
    } catch (error) {
        return {
            error: error instanceof Error ? error.message : 'Could not create client.',
        };
    }
}

export async function updateClient(clientId: string, form: FormData) {
    const { resources, ...update } = settingsFrom(form);
    await updateOAuthClient(clientId, update, resources);
    refresh();
}

export async function invite(clientId: string, form: FormData) {
    await inviteToApp(clientId, String(form.get('email')));
    refresh();
}

export async function revoke(id: string) {
    await revokeGrant(id);
    refresh();
}
