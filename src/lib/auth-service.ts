import http from 'node:http';
import https from 'node:https';
import { Readable } from 'node:stream';
import { cache } from 'react';
import { headers } from 'next/headers';

// Trunk's server-side client for the auth service.

const authUrl = () => process.env.AUTH_SERVICE_URL ?? 'http://localhost:3001';

let token: { value: string; expires: number } | undefined;

/** Trunk's Google identity token, which Cloud Run requires. None off Cloud Run. */
async function identityToken() {
  if (!process.env.K_SERVICE) return;
  if (token && token.expires > Date.now()) return token.value;
  const response = await fetch(
    `http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity?audience=${encodeURIComponent(authUrl())}`,
    { headers: { 'Metadata-Flavor': 'Google' }, cache: 'no-store' }
  );
  if (!response.ok) throw new Error(`identity token: ${response.status}`);
  // Tokens last an hour.
  token = { value: await response.text(), expires: Date.now() + 55 * 60_000 };
  return token.value;
}

const dropped = [
  'host',
  'connection',
  'content-length',
  'accept-encoding',
  'x-serverless-authorization',
  'x-auth-client-ip',
];

/** The visitor's headers, with the forwarding headers replaced by trunk's own. */
export function forwardedHeaders(incoming: Headers) {
  const out = new Headers();
  incoming.forEach((value, name) => {
    if (!dropped.includes(name) && !name.startsWith('x-forwarded-')) {
      out.append(name, value);
    }
  });
  const host = incoming.get('host');
  if (host) out.set('x-forwarded-host', host);
  out.set('x-forwarded-proto', incoming.get('x-forwarded-proto') ?? 'http');
  // The last entry is the one Cloud Run added.
  const ip = incoming.get('x-forwarded-for')?.split(',').pop()?.trim();
  if (ip) out.set('x-auth-client-ip', ip);
  return out;
}

/** Thrown when the auth service cannot be reached. */
export class AuthServiceDown extends Error {
  constructor() {
    super(`auth service is not running at ${authUrl()}`);
  }
}

/**
 * One request to the auth service. Redirects are not followed.
 * Uses node's http client because fetch overwrites `sec-fetch-mode`, which
 * the auth service reads.
 */
export async function authFetch(
  path: string,
  init: { method?: string; headers: Headers; body?: ArrayBuffer | string }
): Promise<Response> {
  const idToken = await identityToken();
  // `authorization` is left for OAuth clients' own credentials.
  if (idToken)
    init.headers.set('x-serverless-authorization', `Bearer ${idToken}`);
  const url = new URL(path, authUrl());
  const client = url.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    const request = client.request(
      url,
      {
        method: init.method ?? 'GET',
        headers: Object.fromEntries(init.headers),
      },
      (answer) => {
        const answered = new Headers();
        for (const [name, value] of Object.entries(answer.headers)) {
          // connection headers are not passed on
          if (
            ['connection', 'keep-alive', 'transfer-encoding'].includes(name)
          ) {
            continue;
          }
          // one header per value, for Set-Cookie
          for (const one of [value ?? []].flat()) answered.append(name, one);
        }
        const status = answer.statusCode ?? 502;
        const empty = status === 204 || status === 304;
        if (empty) answer.resume();
        resolve(
          new Response(
            empty ? null : (Readable.toWeb(answer) as ReadableStream),
            { status, headers: answered }
          )
        );
      }
    );
    request.on('error', () => reject(new AuthServiceDown()));
    request.end(
      init.body === undefined
        ? undefined
        : Buffer.from(init.body as ArrayBuffer)
    );
  });
}

/** A call to one of the auth service's internal routes, as the current visitor. */
async function internal<T>(path: string, body?: unknown): Promise<T> {
  const forwarded = forwardedHeaders(await headers());
  if (body !== undefined) forwarded.set('content-type', 'application/json');
  const response = await authFetch(`/internal${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: forwarded,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data?.error ?? `auth: ${response.status}`);
  return data as T;
}

export type SocialProvider = 'apple' | 'google' | 'github';

export interface Session {
  user: { id: string; name: string; email: string };
  /** may register OAuth clients */
  isAdmin: boolean;
}

export interface OAuthClient {
  client_id: string;
  client_name?: string;
  client_secret?: string;
  redirect_uris: string[];
  /** 'invite' when only invited emails may sign in */
  access?: string;
  /** first-party: no consent screen */
  skip_consent?: boolean;
  /** 'none' for a public client */
  token_endpoint_auth_method?: string;
  /** identifiers of the APIs it can call */
  resources: string[];
}

/** The visitor's session, or null when signed out. One call per render. */
export const getSession = cache(() => internal<Session | null>('/session'));

/** The social sign-in buttons to show. */
export const getSocialProviders = () =>
  internal<SocialProvider[]>('/providers');

export const getOAuthClients = () => internal<OAuthClient[]>('/oauth-clients');

export interface ApiResource {
  identifier: string;
  name: string;
}

/** The APIs a client can be allowed to call. */
export const getApiResources = () => internal<ApiResource[]>('/resources');

export const createOAuthClient = (client: Record<string, unknown>) =>
  internal<OAuthClient>('/oauth-clients', client);

/** Changes a client's settings and the APIs it can call. */
export const updateOAuthClient = (
  clientId: string,
  update: Record<string, unknown>,
  resources: string[]
) =>
  internal<{ ok: true }>('/oauth-clients/update', {
    client_id: clientId,
    update,
    resources,
  });

/** What the consent page may show about an app. */
export const getOAuthClientPublic = (clientId: string) =>
  internal<{ client_name?: string }>(
    `/oauth-clients/public?${new URLSearchParams({ client_id: clientId })}`
  );

export interface Grant {
  id: string;
  email: string;
  status: 'invited' | 'active' | 'revoked';
}

/** Who is invited to an invite-only app. Admins only. */
export const getGrants = (clientId: string) =>
  internal<Grant[]>(`/grants?${new URLSearchParams({ client_id: clientId })}`);

export const inviteToApp = (clientId: string, email: string) =>
  internal<{ ok: true }>('/grants', { clientId, email });

export const revokeGrant = (id: string) =>
  internal<{ ok: true }>('/grants/revoke', { id });
