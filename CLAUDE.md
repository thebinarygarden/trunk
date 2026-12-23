@AGENTS.md

# CLAUDE.md

**trunk** is the codebase behind `binarygarden.com`: the landing page, the product pages
(`src/products/`, one directory per product), and the sign-in, account and consent pages
that every Binary Garden app signs in through. The auth server itself is the private `auth`
service; trunk forwards `/api/auth` to it.
Next.js App Router, pnpm.

The UI is built entirely from `@binarygarden/flora`; read `../flora/docs/DESIGN.md` before
changing anything visual. The page is monochrome; the only color is a project's own `hue`.
If something is reusable, build it in flora first.

## Commands

```bash
pnpm dev               # reads .env (see .env.example); needs ../auth running for sign-in
pnpm lint
pnpm build             # also type-checks
pnpm sync:flora        # develop against ../flora (copies its build in); unsync:flora restores npm
```

`sync:flora` copies rather than symlinks on purpose: a symlink drags flora's own React in
and breaks every hook. It never reaches production; Docker installs from the registry.

## Auth rules

Trunk shows the sign-in, account, consent and admin pages, but holds no database, secret or
signing key. The private `auth` service does (see `../auth`).

- `src/app/api/auth/[...all]/route.ts` forwards everything under `/api/auth` to the auth
  service. Server components call it through the helpers in `src/lib/auth-service.ts`.
- Forwarding uses node's http client, not `fetch`: fetch stamps `sec-fetch-mode: cors` on
  every request, and the auth service reads the browser's own value to decide between a
  redirect and JSON.
- Trunk drops any `x-forwarded-*`, `x-auth-client-ip` or `x-serverless-authorization` a
  browser sends, then sets its own. Keep that list in `forwardedHeaders` complete.
- A login started by another app carries a signed OAuth query on the URL. Links between
  auth pages (e.g. `/sign-in` ↔ `/sign-up`) must keep the query string, or the login can't
  resume back to that app.
- The header's account icon only reads whether the session cookie exists, so public pages
  never wait on the auth service.
- Keep the privacy policy in step with what auth stores and which services it talks to.

## Styling

flora tokens and components only, no Tailwind and no hardcoded colors. Page scaffolding
lives as plain classes in `src/app/site.css`; one-offs can be an inline `style` reading
tokens.

## Infrastructure

- Push to `main` → `.github/workflows/deploy.yaml` builds the image and deploys the `trunk`
  Cloud Run service. PRs run lint + build.
- GitHub signs in to GCP **keylessly** (Workload Identity Federation, `main` of the
  thebinarygarden org only) as `bg-cicd`, which only deploys. The service **runs as
  `trunk-runtime`**, whose one power is to call the `auth` service. Never make `bg-cicd`
  the runtime.
- Trunk has no secrets and no database. Its one setting is `AUTH_SERVICE_URL`, the auth
  service's Cloud Run address, from a GitHub repository secret.
