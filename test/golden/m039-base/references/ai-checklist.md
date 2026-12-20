# AI-built-app checklist

The checklist classes of a baseline review: what the `security` lens of a class unit (`spawn: lens <scope path>#<class>`) checks in its files, on top of its lens set. `<plugin root>/references/baseline-review.md` puts the section of the unit's class in its brief.

## Goal

A finding on each defect class that apps built with AI tools have most often and that the area lenses miss, because its signs sit in config files and client code of several areas: open BaaS access rules, secrets in the client bundle, unbounded paid calls, invented or new packages, and coding-agent config with inline secrets. The reader is the class unit's `reviewer`; the user reads its findings in the report. Failure modes to avoid: a finding that claims a live state (the deployed rules, the dashboard, an env var on the host) that the repo cannot show; a secret value, or a part of it, in a finding; a `.env*` file read.

## Invariants

- The files of the unit are the class's files from every area: read across them, for example a migration and the client code that queries its table. Why: the defect is the pair, and no area unit holds both.
- Report only what the files show. What only a live check can see goes in the finding's rationale as a check for the user (`live check: <what>`), never as the defect. Why: many repos lack the migrations or rules that the live service runs.
- A credential in a file: the bug class `secret-in-file`, its quote a part of the line with no part of the value, its text the variable name. A `secret:` file of the brief (a `.env*` file) by the names command only: a finding on it has the file as its location, no line, and `secret file` in place of its quote. Why: the secret rule of every agent.
- Each scan hit and lookup hint of the brief is a lead, never a finding or a limit on what to read. Why: a regex hit has no context.

## baas

Check:
- Supabase: a table that a migration creates with no `enable row level security`; a policy `using (true)` or `to anon`, or `auth.uid() is not null` with no owner match; a policy on `user_metadata` (the user can edit it); an `update` policy with no `with check`; a view without `security_invoker`; a `security definer` function without a fixed `search_path`; a `grant` to `anon` or `public`; a service-role or secret key in client code.
- Firebase: `allow read, write: if true`, or `request.auth != null` with no owner check, in `firestore.rules`, `storage.rules`, `database.rules.json`, or the rule files that `firebase.json` names; an admin or service-account JSON in the repo.
- Appwrite: the role `any` or `users` in the permissions of a table or collection. PocketBase: an empty or `true` rule, or `@request.auth.id != ""` as the only check, in `pb_migrations/`. Convex: a public `query` or `mutation` with no `ctx.auth` check; a deploy or admin key in client code.
- Client code that calls the BaaS for a table or collection whose rules the repo does not show.

Live only: whether the database matches the migrations, the deployed rules, the grants and exposed schemas, App Check.

## client-secrets

Check:
- A public env name (`NEXT_PUBLIC_`, `VITE_`, `EXPO_PUBLIC_`, `PUBLIC_`, `REACT_APP_`, `GATSBY_`, `NUXT_PUBLIC_`) that holds a key, secret, token, or service-role value, in code, config, or by name in a `.env*` file.
- The prefix-free public config: `runtimeConfig.public` in `nuxt.config.*`, a `public: true` variable in SvelteKit's `src/env.*`, an `astro:env` field with `context: "client"` and `access: "public"`, Angular's `src/environments/environment*.ts`.
- Bundler config that puts a non-public value into the client bundle: `define`, `env`, or `envPrefix` in `vite.config.*`, `next.config.*`, or `webpack.config.*` (an `envPrefix` of `''` exposes every variable).
- A service-role or secret key read in client code (a `'use client'` file, a component, a browser bundle).
- A `.env*` file that git tracks or does not ignore: by its name and its variable names only.

Live only: the env vars of the host, and what the deployed bundle holds.

## spend

Check:
- An LLM or paid-API call (OpenAI, Anthropic, Gemini, the AI SDK, Stripe, Twilio, email) in client code, or with its key in client code.
- A route or server action that makes such a call with no auth check, no rate limit, and no per-user quota.
- An LLM call with no `max_tokens` (or the SDK's output limit), or with user input that sets the model, the limit, or the count of calls.

Live only: the spend limits and alerts of the provider account.

## packages

Check:
- An import of a package that no manifest of the scope names.
- A dependency with a lookup hint: `registry-missing` (the registry has no such name: invented, or a private name with no lockfile source) or `registry-new` (first published under 30 days ago: a possible squat of an invented name).
- A name one or two letters off a well-known package, or a lockfile source that differs from the manifest's registry.
- An outdated or deprecated API of a dependency, in the version that the manifest or lockfile pins.

Live only: known vulnerabilities and malicious versions (an OSV-Scanner or audit report), the maintainers and history of a package.

## agent-config

Check:
- An inline secret in `.mcp.json`, `.cursor/`, `.vscode/mcp.json`, or `.claude/settings*.json` (an `env` value, a header, a URL with a token).
- An MCP server that runs on its own: `npx -y` or `uvx` of an unpinned package, a server that the config enables for every project.
- Hooks or allow rules that run commands with no confirmation (`permissions.allow` of a broad `Bash(*)`, a hook that runs a downloaded script).

Live only: what the servers do when they run.

## Done when

- Each finding of the class unit names a file of the unit and the check above that it breaks, and holds no part of a secret value.
