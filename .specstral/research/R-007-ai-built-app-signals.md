---
id: R-007
title: ai built app signals
date: 2026-11-26
---

## Summary

Question (M-017 define): is R-005 still current, which repo files and env prefixes show each AI-built-app checklist class, and which free tools check packages? This file adds to [R-005](R-005-ai-built-app-defects.md) and replaces two of its repo signals: Appwrite's config is `appwrite.config.json` (R-005: `appwrite.json`, kept as the legacy name), and PocketBase rules live in `pb_migrations/*.js` (R-005: `pb_schema.json`, kept as the legacy name). The other R-005 findings stay true.

Answer:
1. Currency: no new primary source dated 2026-11-01 or later found. Classes missing from R-005 that a static review can see: IDOR (read by ID with no owner check), an OpenAPI file with no security scheme, private keys or non-public env values injected into the client bundle by bundler config, and coding-agent config (`.mcp.json`, `.cursor/`, `.claude/settings*`) with inline secrets or auto-run servers. All rest on thin or vendor sources.
2. Public env prefixes: `NEXT_PUBLIC_`, `VITE_` (also Remix and React Router on Vite), `EXPO_PUBLIC_`, `PUBLIC_` (Astro; SvelteKit before 3), `REACT_APP_`, `GATSBY_`; no prefix in Nuxt (`runtimeConfig.public`), SvelteKit 3 (`src/env.{ts,js}`, `public: true`), Astro `astro:env` (`access: "public"`), and Angular (`src/environments/environment*.ts`, all client-visible).
3. BaaS files: see `## Details`.
4. Packages: OSV-Scanner writes SARIF 2.1.0 and matches lockfiles against OSV.dev, which holds the OpenSSF `MAL-` malicious-package feed, so it finds known malicious packages only; no SARIF tool checks that a package exists or how old it is. `slopcheck` (PyPI, 2026-04-02) checks existence and a 7-day age, JSON only.

Confidence: medium. Most pages were read through a summarizer and are undated.

## Details

### Currency of R-005 (searched 2026-11-26)

- No source dated 2026-11-01 to 2026-11-26 found; contradicting R-005: none.
- IDOR, sequential IDs: route handlers such as `/api/x/[id]` that read by ID with no owner check, integer keys in migrations. A dev.to scan (2026-04-25, single author; its title and body counts disagree, 1,764 vs 1,003 apps).
- No auth scheme: a committed OpenAPI or Swagger file with empty `components.securitySchemes`. Same source, 2 apps.
- Bundle injection: PEM blocks in `public/`, bundler `define` or env injection of non-public variables (webpack, Vite config). Same source, 1 app.
- Coding-agent config: `.mcp.json`, `.cursor/`, `.claude/settings*`, `CLAUDE.md`, `AGENTS.md`; MCP configs with auto-run or inline secrets. CSA notes (2026-06-28, 2026-10; search summaries, AI-assisted); GitGuardian counted 24,008 secrets in MCP config files on public GitHub (via CSA). A risk of the repo, not of the app.
- Live only, not repo-checkable: RedAccess, 380,000 public assets (Security Boulevard, 2026-05); a Lovable platform flaw on projects before 2025-11 (unverified write-up).

### Public env prefixes (official docs, read 2026-11-26)

- Next.js: `NEXT_PUBLIC_*`, inlined at build (docs updated 2026-08-25).
- Vite: `VITE_*`, the default `envPrefix`, changeable in the Vite config. Remix and React Router framework mode: `VITE_*` (Vite docs; the React Router page moved).
- Expo: `EXPO_PUBLIC_*`; since SDK 58 only `.env`, `.env.local`, `.env.development(.local)`, `.env.production(.local)` load.
- Nuxt: no prefix; `runtimeConfig.public` in `nuxt.config.*`, overridden by `NUXT_PUBLIC_<KEY>` for declared keys.
- SvelteKit 3: no prefix; `src/env.{ts,js}` with `defineEnvVars`, `public: true`, imported from `$app/env/public`. Legacy `$env/static/public` and `$env/dynamic/public` with prefix `PUBLIC_`, deprecated in 3.
- Astro: `PUBLIC_*`; the `astro:env` schema in `astro.config.*` with `context: "client"`, `access: "public"` exposes names with no prefix.
- Create React App (deprecated): `REACT_APP_*`. Gatsby: `GATSBY_*`.
- Angular: no prefix; `src/environments/environment*.ts`, swapped by `fileReplacements` in `angular.json`, all client-visible.

### BaaS access-rule and migration files

- Supabase: `supabase/migrations/<timestamp>_<name>.sql`, `supabase/config.toml` or `supabase/config.jsonc`, `supabase/seed.sql`. Edge-function and declarative-schema paths not confirmed.
- Firebase: `firebase.json` names the rule files, default `firestore.rules`, `storage.rules`, `database.rules.json`; multi-database setups use other names (`firestore.<db>.rules`), so read `firebase.json` and match `*.rules`. Also `firestore.indexes.json`.
- Appwrite: `appwrite.config.json` (older `appwrite.json`; changeable by `--config-file`); permissions in `$permissions` of each `tables` entry (formerly `collections`), for example `read("any")`; `includes` can split `tables` into files.
- PocketBase: `pb_migrations/<number>_<name>.js`, rules (`listRule`, `viewRule`, …) in its `new Collection({...})` calls; `pb_schema.json` is an old export name.
- Convex: `convex/*.ts` (moved by `functions` in `convex.json`), the auth check `ctx.auth.getUserIdentity()`; `convex.json` at the root.

### Manifests and lockfiles

- npm: `package.json`, `package-lock.json`, `npm-shrinkwrap.json`. pnpm: `pnpm-lock.yaml`. yarn: `yarn.lock`, `.yarnrc.yml`. bun: `bun.lock`, legacy binary `bun.lockb`.
- pip: `requirements*.txt`; `pylock.toml` (PEP 751). Poetry: `pyproject.toml`, `poetry.lock`. uv: `pyproject.toml`, `uv.lock`. Pipenv: `Pipfile`, `Pipfile.lock`.
- The npm and pip names come from memory of the researcher, not a fetched page.

### Package tools

- OSV-Scanner: `osv-scanner scan --format sarif -L <lockfile> --output-file <file>`, SARIF 2.1.0, one rule per vulnerability and one result per package. Inputs: `package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, `bun.lock`, `requirements.txt`, `poetry.lock`, `uv.lock`, `Pipfile.lock`, `pdm.lock`, `pylock.toml`; not `package.json`. Known malicious packages through OSV.dev's `MAL-` entries (inference: its docs do not name them); no existence or age check (inference from its documented behavior).
- `npm audit`: advisories only, `--json`, no SARIF, no malware, existence, or age check (docs edited 2026-03-18).
- `slopcheck` (MIT, 0.6.1, 2026-04-02): flags packages not on the registry and first published in the last 7 days, low downloads, typosquat-like names, no repository link; reads `package.json`, `requirements.txt`, `pyproject.toml`, `Pipfile(.lock)`; `--json`, no SARIF. A small community project.

## Sources

- dev.to scan of vibe-coded apps, 2026-04-25: https://dev.to/stefan_lederer_8b1bbcef01/we-scanned-1764-vibe-coded-apps-453-had-critical-vulnerabilities-heres-what-we-found-beyond-464e
- CSA research notes, 2026-06-28 and 2026-10 (search summaries): https://labs.cloudsecurityalliance.org/research/ai-coding-agent-attack-surface-mcp-repository-poisoning-v1-0/ ; https://labs.cloudsecurityalliance.org/research/csa-research-note-mcp-launch-path-rce-opencode-copilot-20261/
- Security Boulevard, 2026-05: https://securityboulevard.com/2026/05/thousands-of-vibe-coded-apps-exposing-corporate-personal-data-redaccess/
- Next.js env docs, 2026-08-25: https://nextjs.org/docs/app/guides/environment-variables
- Undated docs: https://vite.dev/guide/env-and-mode ; https://docs.expo.dev/guides/environment-variables/ ; https://docs.astro.build/en/guides/environment-variables/ ; https://create-react-app.dev/docs/adding-custom-environment-variables/ ; https://www.gatsbyjs.com/docs/how-to/local-development/environment-variables/ ; https://nuxt.com/docs/4.x/guide/going-further/runtime-config ; https://svelte.dev/docs/kit/environment-variables ; https://angular.dev/tools/cli/environments
- Undated docs: https://supabase.com/docs/guides/local-development/overview ; https://firebase.google.com/docs/cli/ ; https://appwrite.io/docs/tooling/command-line/tables ; https://pocketbase.io/docs/js-migrations/ ; https://docs.convex.dev/production/project-configuration ; https://docs.convex.dev/auth/functions-auth
- Undated docs: https://bun.sh/docs/install/lockfile ; https://docs.astral.sh/uv/concepts/projects/layout/ ; https://python-poetry.org/docs/basic-usage/ ; https://pipenv.pypa.io/en/latest/pipfile.html ; https://pnpm.io/git
- OSV-Scanner, undated: https://google.github.io/osv-scanner/output/ ; https://google.github.io/osv-scanner/supported-languages-and-lockfiles/ ; OpenSSF malicious packages: https://github.com/ossf/malicious-packages
- npm audit, 2026-03-18: https://docs.npmjs.com/cli/v11/commands/npm-audit
- slopcheck 0.6.1, 2026-04-02: https://pypi.org/project/slopcheck/
