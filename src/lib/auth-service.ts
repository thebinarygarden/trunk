import http from 'node:http';
import https from 'node:https';
import { Readable } from 'node:stream';
import { cache } from 'react';
import { headers } from 'next/headers';

// Trunk holds no database, secret or signing key: the auth service does. This
// is how trunk's server side reaches it. Browsers never do; they talk to
// /api/auth on this site, which forwards (see app/api/auth/[...all]/route.ts).

const authUrl = () => process.env.AUTH_SERVICE_URL ?? 'http://localhost:3001';

let token: { value: string; expires: number } | undefined;

/**
 * Proof to Cloud Run that the caller is trunk: a Google identity token for
 * trunk's own account, from the metadata server. None off Cloud Run, where
 * the auth service runs open on localhost.
 */
async function identityToken() {
  if (!process.env.K_SERVICE) return;
  if (token && token.expires > Date.now()) return token.value;
  const response = await fetch(
    `http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity?audience=${encodeURIComponent(authUrl())}`,
    { headers: { 'Metadata-Flavor': 'Google' }, cache: 'no-store' }
  );
  if (!response.ok) throw new Error(`identity token: ${response.status}`);
  // Tokens last an hour; ask again a little before that.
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

/**
 * A request's headers as the auth service should see them: the visitor's own
 * (cookie, origin, authorization, language), minus anything that could pass
 * for trunk's word, plus where the visitor really is.
 */
export function forwardedHeaders(incoming: Headers) {
  const out = new Headers();
  incoming.forEach((value, name) => {
    if (!dropped.includes(name) && !name.startsWith('x-forwarded-')) {
      out.append(name, value);
    }
  });
  const host = incoming.get('host');
  if (host) out.set('x-forwarded-host', host);
  // Cloud Run sets the proto; locally there is none and the site is plain http.
  out.set('x-forwarded-proto', incoming.get('x-forwarded-proto') ?? 'http');
  // Cloud Run appends the address it saw to whatever the client sent, so the
  // last entry is the real one.
  const ip = incoming.get('x-forwarded-for')?.split(',').pop()?.trim();
  if (ip) out.set('x-auth-client-ip', ip);
  return out;
}

/**
 * One request to the auth service. Redirects come back as they are.
 *
 * Sent with node's http client, not fetch: fetch stamps every request with
 * `sec-fetch-mode: cors`, and the auth service reads the browser's own value
 * to tell a page navigation (answer with a redirect) from a script's call
 * (answer with JSON).
 */
export async function authFetch(
  path: string,
  init: { method?: string; headers: Headers; body?: ArrayBuffer | string }
): Promise<Response> {
  const idToken = await identityToken();
  // Not `authorization`: OAuth clients use that header for their own credentials.
  if (idToken) init.headers.set('x-serverless-authorization', `Bearer ${idToken}`);
  const url = new URL(path, authUrl());
  const client = url.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    const request = client.request(
      url,
      { method: init.method ?? 'GET', headers: Object.fromEntries(init.headers) },
      (answer) => {
        const answered = new Headers();
        for (const [name, value] of Object.entries(answer.headers)) {
          // these describe the connection to the auth service, not the answer
          if (['connection', 'keep-alive', 'transfer-encoding'].includes(name)) {
            continue;
          }
          // one header per value, so several Set-Cookie stay several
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
    request.on('error', reject);
    request.end(init.body === undefined ? undefined : Buffer.from(init.body as ArrayBuffer));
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
}

/** The visitor's session, or null when signed out. One call per render. */
export const getSession = cache(() => internal<Session | null>('/session'));

/** The social sign-in buttons to show. */
export const getSocialProviders = () =>
  internal<SocialProvider[]>('/providers');

export const getOAuthClients = () => internal<OAuthClient[]>('/oauth-clients');

export const createOAuthClient = (client: Record<string, unknown>) =>
  internal<OAuthClient>('/oauth-clients', client);

/** What the consent page may show about an app. */
export const getOAuthClientPublic = (clientId: string) =>
  internal<{ client_name?: string }>(
    `/oauth-clients/public?${new URLSearchParams({ client_id: clientId })}`
  );
