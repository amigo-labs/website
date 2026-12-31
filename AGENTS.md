# AGENTS.md

Guidance for every coding agent working in this repository (Claude Code reads it through `CLAUDE.md`, which only imports this file).

The source of [amigo-labs.dev](https://amigo-labs.dev): a static Astro site in English (`/`) and German (`/de/`). It is also the source of the shared app theme, the app icons and the README headers of the amigo projects.

**Nothing about a project is written here.** Names, texts, features and benchmarks come from `docs/site/project.yml` in the project's own repository, versions and downloads from its GitHub releases. To change what the site says about a project, change that project.

## Layout

| Path | What |
| ---- | ---- |
| `projects.json` | The repositories on the site, in display order |
| `scripts/fetch-data.ts` | Reads all project data into `.data/projects.json` and `public/p/` |
| `src/lib/schema.ts` | The format of `project.yml`; documented in `docs/project-data.md`, keep both in step |
| `src/lib/data.ts`, `src/lib/i18n.ts` | Data access for the pages; the site's own strings in both languages |
| `src/pages/`, `src/components/` | Pages, release feed, sitemap, badge JSON |
| `theme/` | Shared app theme: `theme.json` (source), `lib.ts` (generator), `components.css` |
| `scripts/theme.ts`, `monogram.ts`, `readme-header.ts` | Write theme, icons and README header into a project checkout |

## Commands

pnpm, Node from `.node-version`. The scripts are TypeScript that Node runs directly, so only erasable syntax works in them (no enums, no parameter properties) and imports need the `.ts` ending.

```bash
pnpm install
pnpm data            # fetch project data from GitHub; needed once before dev and check
pnpm data:local      # the same from ../<repo> checkouts, releases through the gh CLI
pnpm dev
pnpm check           # astro check
pnpm test            # theme contrast, data fetching, release anchors
pnpm build           # fetch, then build to dist/; build:local uses the checkouts
```

`GITHUB_TOKEN` in the environment avoids GitHub's anonymous rate limit.

## Deployment and updates

- Cloudflare Workers Builds builds and deploys every push to `main` and makes a preview for other branches (`wrangler.toml`). There are no Cloudflare credentials in GitHub.
- `.github/workflows/site.yml` checks pushes and pull requests. Every 15 minutes its `refresh` job fetches the project data and commits `data.lock.json` to `main` when something changed; that push triggers the deployment.
- **On `main`, one invalid project stops the whole site.** `fetch-data.ts` exits with an error, so neither the refresh nor the Cloudflare build goes through until that project is fixed.
- A failed Cloudflare build is not repeated: the lock already names the new data, so the refresh sees no change. Retry it in the Cloudflare dashboard, or the site keeps its old data until the next push.

## Changes here that affect the projects

`.github/workflows/validate-project.yml` runs in the CI of the project repositories, called at `@main`. A merge here takes effect there at once:

- A stricter `schema.ts` breaks every project whose `project.yml` does not fit yet. Add fields as optional or with a default; change the projects first when a field has to go.
- A change in `theme/` or to an icon generator makes the generated files in the apps stale and their CI red. Regenerate them in every app (`docs/project-data.md`, "App theme" and "App icons") as part of the same piece of work.

## Conventions

- Every string of the site itself goes through `src/lib/i18n.ts` in both languages. Project texts fall back to English when German is missing.
- Internal links go through `href(locale, …)` and end with a slash.
- The website has its own look (`src/styles/global.css`) and does not use the app theme in `theme/`.
- No client framework, only small vanilla scripts in the components, and nothing loaded from other hosts: the CSP in `public/_headers` allows scripts from the site itself only.
- Read `theme/README.md` before touching colours; `pnpm test` checks the contrast of every project accent.

## Gotchas

- `.data/`, `public/p/` and `dist/` are generated and ignored. `data.lock.json` is written by the `refresh` job; do not edit it by hand.
- `--local` falls back to GitHub for a file that is missing in the checkout, so a file you forgot to add can still look present.
- Release notes and project Markdown are rendered without sanitizing raw HTML. Only list repositories whose content you control in `projects.json`.
- The first heading of a release body is dropped, because release-please repeats the version there.
- Only the newest 100 releases of a repository are read. For a monorepo with per-package tags that is quickly reached.
