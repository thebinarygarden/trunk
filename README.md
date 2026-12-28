# trunk

The codebase that runs on `binarygarden.com`: the Binary Garden site, and the sign-in, account and admin pages that every Binary Garden app signs in through. The auth server itself is the private `auth` service. Built with Next.js, React and [Flora](https://www.npmjs.com/package/@binarygarden/flora) (`@binarygarden/flora`) for theming and UI components.

## Getting Started

Requires Node.js 24 and pnpm. Sign-in is handled by the private `auth` service; to use sign-in locally, run it beside trunk (see `../auth/README.md`). The rest of the site works without it.

### PNPM
```bash
cp .env.example .env   # first time only
pnpm i
pnpm dev     # start the dev server
pnpm build   # production build
pnpm lint    # eslint
```

To try unreleased changes from a sibling `../flora` checkout, `pnpm sync:flora` builds it and copies it into `node_modules` (re-run after each flora edit); `pnpm unsync:flora` restores the published version.

### Docker
```
docker build -t bg_image .
docker run -p 3000:3000 --env-file .env bg_image
```
Inside the container, `localhost` is the container itself: point `AUTH_SERVICE_URL` at `http://host.docker.internal:3001`.

Regardless of how you run the service, open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Content

Products shown on the home page are listed in `src/products/index.ts`. Each one has its own directory there (metadata, copy, page) and a route at `src/app/projects/<slug>/`; the shared page frame is `src/components/product/`. A product with its own site (news, flora) has only its metadata, with a `url` that its card links to.

## Deployment

Pushing to `main` builds the Docker image, pushes it to Artifact Registry, and deploys it to the `trunk` Cloud Run service (`.github/workflows/deploy.yaml`).

## License

trunk is licensed under the GNU Affero General Public License, version 3 or any later
version (`AGPL-3.0-or-later`). You can use, change and sell it. If you distribute a
modified version, or run one that people use over a network, you must make its source
code available to them under the same license. The full text is in [LICENSE](LICENSE).

```
Copyright (C) 2026 Binary Garden

This program is free software: you can redistribute it and/or modify it under the terms
of the GNU Affero General Public License as published by the Free Software Foundation,
either version 3 of the License, or (at your option) any later version.

This program is distributed in the hope that it will be useful, but WITHOUT ANY
WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A
PARTICULAR PURPOSE. See the GNU Affero General Public License for more details.
```
