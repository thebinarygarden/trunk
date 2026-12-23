import { authFetch, forwardedHeaders } from '@/lib/auth-service';

// Forwards everything under /api/auth to the auth service.
async function forward(request: Request) {
  const { pathname, search } = new URL(request.url);
  return authFetch(pathname + search, {
    method: request.method,
    headers: forwardedHeaders(request.headers),
    body: request.method === 'GET' ? undefined : await request.arrayBuffer(),
  });
}

export { forward as GET, forward as POST };
