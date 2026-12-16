# AI-built-app checklist

The checklist of every [baseline review](baseline-review.md) (M-017, I-004 D-05): one class unit per checklist class that the scope shows signs of, on top of the area units, and the registry lookup of the `packages` class. The classes and what each one checks: `plugin/references/ai-checklist.md` `## baas`, `## client-secrets`, `## spend`, `## packages`, and `## agent-config` (R-005, R-007).

## Classes

Five classes, in this order (M-017 D-02, D-05): `baas`, `client-secrets`, `spend`, `packages`, `agent-config`. A file is a signal file of a class when a path pattern below matches its path in its repo (the folder of a pattern at any depth), or when it has a scan hit of the class. A class has a unit when the scope holds one of its signal files.

| Class | Path patterns | Hit class |
|---|---|---|
| `baas` | `supabase/migrations/**.sql`, `supabase/config.toml`, `supabase/config.jsonc`, `supabase/seed.sql`, `firebase.json`, `*.rules`, `database.rules.json`, `appwrite.json`, `appwrite.config.json`, `pb_migrations/**.js`, `pb_schema.json`, `convex.json`, `convex/**.ts` and `.js` (not `convex/_generated/`) | `baas-client` |
| `client-secrets` | each `.env*` file (a secret file by name only, an example file read), `next.config.*`, `vite.config.*`, `nuxt.config.*`, `svelte.config.*`, `astro.config.*`, `webpack.config.*`, `angular.json`, `environments/environment*.ts`, `src/env.ts`, `src/env.js` | `public-env-secret` |
| `spend` | none | `paid-api-call` |
| `packages` | `package.json`, `package-lock.json`, `npm-shrinkwrap.json`, `pnpm-lock.yaml`, `yarn.lock`, `bun.lock`, `requirements*.txt`, `pyproject.toml`, `poetry.lock`, `uv.lock`, `Pipfile`, `Pipfile.lock`, `pylock.toml` | none |
| `agent-config` | `.mcp.json`, `.cursor/**`, `.vscode/mcp.json`, `.claude/settings.json`, `.claude/settings.local.json` | none |

## Scan hit classes

`scan` has three more classes of the `any` stack (M-017 AC-03), printed as class and line numbers only:

- `public-env-secret`: a name with a public prefix (`NEXT_PUBLIC_`, `VITE_`, `EXPO_PUBLIC_`, `PUBLIC_`, `REACT_APP_`, `GATSBY_`) that holds `KEY`, `SECRET`, `TOKEN`, or `SERVICE_ROLE`.
- `paid-api-call`: an LLM or paid-API SDK client or call: OpenAI, Anthropic, Gemini, the AI SDK, Stripe, Twilio, and email (Resend, SendGrid, Mailgun, Postmark).
- `baas-client`: a BaaS client call: a Supabase client (`createClient` with a Supabase URL or key, `createBrowserClient`, `createServerClient`, `supabase.from`), Firebase (`initializeApp`, `getFirestore`), Appwrite, PocketBase, or Convex.

## Class units

- One unit per class with a signal file (M-017 D-01): ID `<scope path>#<class>` (`.#baas`, `src#baas`, `workspace#baas`), its files the class's signal files of every area, its `secret:` files the `.env*` secret files (`client-secrets`). Cut as an area's own files: at most 200,000 chars, in path order into `<scope path>@<n>#<class>` parts; a file over the limit alone is `not run: file over the unit size`. Its area is the scope's own area; its hits are the hits of its files.
- A class with no signal file: a unit `<scope path>#<class>` with the status `not run: no signal file`, printed by `units` and listed in `## Coverage`.
- Risk order (D-03): the class units first, in class order, before every area unit. They count in the lens budget like an area unit, and their findings go through `record` as area findings do. A file that a class lens did not read becomes a unit `<file path>#<class>`.
- The lens: 1 `reviewer` with the `security` lens set and the class's section of `references/ai-checklist.md`, role `strict_deep`.
- The report's `## Details` block of each finding names its unit (`- Unit: <id>`).

## Registry lookup

`specstral baseline lookup [<path>]` (M-017 D-04, D-07, D-08), only after the user's yes in the baseline question; no other step sends a request.

- Names: the direct dependencies of the scope's manifests, none from a file whose default index is another host (an `--index-url` or `--extra-index-url` of `requirements*.txt`, a default `[[tool.uv.index]]`, a primary Poetry source (also one with no priority), a first Pipfile `[[source]]`; M-017 F-12): `package.json` (`dependencies`, `devDependencies`, `optionalDependencies`, `peerDependencies`; an `npm:` alias by its target name), `requirements*.txt`, `pyproject.toml` (`[project]` dependencies and optional dependencies, `[dependency-groups]`, the Poetry dependency tables), and `Pipfile`. No name of a spec that is not from the registry (a path, a URL, git, a workspace link; a `requirements*.txt` with an `--index-url` of another host). No name whose lockfile source, in a lockfile of the manifest's folder or a folder above it, is not the public registry. One name once per host.
- `units` prints `lookup: <n> names (registry.npmjs.org <a>, pypi.org <b>)`, the hosts with names only, when there is a name and a `packages` unit is `pending` or `deferred` (F-04); the question shows it.
- Requests, read only, 8 at a time per host, each with a time limit of 10 s: npm: `GET https://registry.npmjs.org/<name>` as abbreviated metadata, then the full document for `time.created` only when the abbreviated `modified` is under 30 days old and it lists at most 50 versions (D-12, D-16: more versions rule a new name out); PyPI: `GET https://pypi.org/pypi/<name>/json`, the first publish the earliest upload time of its files. A 404 is a missing name; a first publish under 30 days before the run is a new name.
- Output: `lookup: <host> <n> names` per host, `unreachable: <host> <reason>` per host that answered with another status, an error, or no answer in time (D-13: that host gives no hint, and no more requests go to it), then `hit: <path> registry-missing <line>,…` and `hit: <path> registry-new <line>,…` on the manifest lines. Exit 0 also with an unreachable host. No state change: the session adds the hits to the `packages` unit's hints.
- Test settings (D-11): `SPECSTRAL_NPM_REGISTRY` and `SPECSTRAL_PYPI_REGISTRY` replace the base URLs, and `SPECSTRAL_REGISTRY_TIMEOUT_MS` the time limit; the output names the public hosts.
