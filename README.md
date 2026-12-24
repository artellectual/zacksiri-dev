# zacksiri.dev

Zack Siri's personal site: selected work, every public repository, and writing.

## Content

| What                                    | Where                            |
| --------------------------------------- | -------------------------------- |
| Problems and projects, upstream fixes   | `src/data/work.ts`               |
| What Upmaru is building                 | `src/data/now.ts`                |
| Weekly journal, latest on the home page | `src/content/journal/`           |
| Posts on other sites                    | `src/data/elsewhere.ts`          |
| Jobs                                    | `src/data/career.ts`             |
| Repositories (timeline and `/work/`)    | `src/data/repos.json`, generated |
| Posts                                   | `src/content/blog/`              |
| Colours for both themes                 | top of `src/styles/base.css`     |

`npm run sync:repos` refreshes `repos.json` from GitHub. It needs the
[GitHub CLI](https://cli.github.com), signed in, and writes only public,
non-fork repositories with commits by the author.

A journal entry is one Markdown file per week, named after its first day. `merged`
lists the pull requests merged on each day from `start` to `end`, one number per day.
Days are in UTC, so the counts match GitHub's search, which each project links to.

## Tools

- Astro Static Site Generator

## Node.js

Use Node.js **24.22.1**. `.tool-versions` pins the local mise/asdf version,
`.node-version` pins the Cloudflare Workers Builds version, and `package.json`
declares the supported Node.js range. Keep these files in sync when upgrading.

```sh
mise install
npm ci
npm run build
```

## Dependency maintenance

The site uses Astro 7 with React 19 and Tailwind CSS 4. Blog collections are
defined in `src/content.config.ts` with the Content Layer glob loader. Existing
frontmatter `slug` values become entry IDs, preserving published post URLs.

`astro.config.ts` explicitly keeps the unified Markdown processor and the existing
remark plugins. Tailwind runs through `@tailwindcss/vite`, with its theme in
`tailwind.config.cjs`. A component that uses `@apply` needs an `@reference` to
`src/styles/base.css` at the top of its `<style>`.

Astro's `compressHTML: true` and Prettier's `astroCompressHTML: "html"` must match.
Otherwise formatting a file adds spaces around links.

Three packages are held below their latest version. Recheck them when updating:

- `typescript` stays on 6.0. `@astrojs/check` and `@typescript-eslint/parser` don't
  support version 7 yet.
- `oxc-transform-react` stays below 0.157, the limit set by `@astrojs/react`.
- `@swc/core`, used by `jampack`, is pinned to 1.16.2 through `overrides`. Later
  versions unpack themselves into a cache folder and reject the folder permissions
  on Cloudflare's build machines, which fails the build.

After updating dependencies, validate with:

```sh
mise exec -- npm ci
mise exec -- npm run lint
mise exec -- npm run build
mise exec -- npm test
mise exec -- npm run deploy:dry-run
mise exec -- npm audit
```

`npm test` checks the Worker and the existing build output: published URLs, RSS/sitemap
links, social images, removed video embeds, redirects, and compiled styles. Build first.

An `npm audit` failure should be reviewed separately from build success. Some
remaining advisories require framework/toolchain migrations; do not use
`npm audit fix --force` to apply unreviewed breaking upgrades or downgrades.

## Deployment

This repository is configured for Cloudflare Workers Builds.

### Cloudflare Workers

`wrangler.jsonc` configures the `zacksiri-dev` Worker to serve `dist/` as static
assets, without an Astro server adapter. Only `/api/activity` runs code. Unknown
paths return the site's `404.html` with a 404 status, and `public/_redirects`
preserves the old jump-consistent-hashing post URL with an HTTP 301. Astro also
generates an HTML redirect as a fallback.

Wrangler is pinned in `package.json` and installed by `npm ci`. To validate the
built site without deploying:

```sh
mise exec -- npm run build
mise exec -- npm run deploy:dry-run
mise exec -- npm run preview:cloudflare
```

The last command starts a local Cloudflare preview at `http://localhost:8787`.
Rebuild after changing the site; the Wrangler preview serves the existing `dist/`.
`npm run preview` remains available for Astro's own preview server.

For a manual deployment, authenticate locally with `mise exec -- npx wrangler login`,
verify the intended account with `mise exec -- npx wrangler whoami`, then run
`mise exec -- npm run deploy` **after building**. This publishes to the configured
Worker and is not a dry run. Workers Builds handles authentication for Git builds.

Worker logs and sampled traces are enabled.

### Live GitHub line

`worker/index.ts` answers `/api/activity` with the latest merged public pull request,
shown under the journal on the home page. It asks GitHub at most about every five
minutes in each Cloudflare location, and keeps the last good answer if GitHub fails.
Without an answer the page shows a plain link, which is also what `npm run dev` shows.
Use `npm run preview:cloudflare` to see the live line locally.

It works without a token, but GitHub then allows few requests and counts them by IP
address, which Workers share. To raise the limit, create a
[fine-grained token](https://github.com/settings/personal-access-tokens/new) with
"Public repositories" access and no other permissions, then store it as a secret:

```sh
mise exec -- npx wrangler secret put GITHUB_TOKEN
```

Branch previews don't get production secrets. The cache doesn't work on their
`workers.dev` addresses either, so a preview asks GitHub on every visit.

Leave the `cache` setting in `wrangler.jsonc` off. With it on, Cloudflare bills every
static file as a Worker request.

### Cloudflare Workers Builds

Cloudflare [detects `.node-version`](https://developers.cloudflare.com/workers/ci-cd/builds/build-image/#overriding-default-versions)
in the project root and uses Node.js **24.22.1** for builds. No runtime
`NODE_VERSION` binding or Astro server adapter is needed for this static site.

When connecting this repository to Workers Builds, use:

| Setting                 | Value                         |
| ----------------------- | ----------------------------- |
| Worker name             | `zacksiri-dev`                |
| Production branch       | `master`                      |
| Root directory          | Repository root               |
| Build command           | `npm run build`               |
| Deploy command          | `npm run deploy`              |
| Static assets directory | `dist/` (in `wrangler.jsonc`) |

Under **Settings > Build > Build Variables and Secrets**, remove any stale
`NODE_VERSION` override or set it to `24.22.1` so it matches `.node-version`.
Check the next build log to confirm the selected Node.js version.

Use Git Flow to release changes from `develop` into `master`, which Workers Builds
uses for production. Preview builds use `npx wrangler preview` and can be enabled
for development branches.

When first connecting the repository to the Worker, verify the deployed
`workers.dev` URL before attaching `zacksiri.dev` under **Settings > Domains &
Routes**. No custom domain or DNS changes are made by the current configuration.
