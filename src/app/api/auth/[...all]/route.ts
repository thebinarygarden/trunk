import { authFetch, forwardedHeaders } from '@/lib/auth-service';

// Everything under /api/auth is answered by the auth service. The browser only
// ever sees this site, so cookies, redirects and the token issuer keep its
// address.
async function forward(request: Request) {
  const { pathname, search } = new URL(request.url);
  return authFetch(pathname + search, {
    method: request.method,
    headers: forwardedHeaders(request.headers),
    // unmodified: JSON for most calls, a form for Apple's callback
    body: request.method === 'GET' ? undefined : await request.arrayBuffer(),
  });
}

export { forward as GET, forward as POST };
