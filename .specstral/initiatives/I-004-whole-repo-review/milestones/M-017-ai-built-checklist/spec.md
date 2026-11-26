---
id: M-017
title: ai built checklist
type: feature
rigor: lean
uat: no
status: building
spec_hash: 8d918b35f59a09939b613ed713e858502ccb1d34f3f1ba556391531321ab9b64
ac_test_commits:
  - 6dfcce45aecb02f42d14a9fefc9831d5e97daa3a 11ac0785360b
  - d5fa2ce7b9218d04e0a751d1a6f399173bbba0de 8d918b35f59a
---

## Goal

The user reviews existing apps, the target case a client's app built with AI tools, and such an app fails most in places the core lenses do not look: the access rules of its backend-as-a-service (Supabase RLS, Firebase rules), secrets that a public env prefix or the bundler puts into the client bundle, LLM or paid-API calls with no cap, invented or freshly squatted packages, and coding-agent config with inline secrets (R-005, R-007). So every whole-repo run (`/specstral:review --baseline`) also runs one checklist unit per such class that the scope shows signs of, with the class's config and code files picked across areas, before the area units, on top of the core lenses that all still run (I-004 D-05).

## Scope

- A checklist reference file of five classes (D-02, D-05), each with what to check and what only a live check can see (R-005 `## Details`, R-007 `## Details`):
  - `baas`: the access rules and migrations of Supabase, Firebase, Appwrite, PocketBase, and Convex (R-007 file list), and the client files that call the BaaS client.
  - `client-secrets`: public env names that hold a credential (`NEXT_PUBLIC_`, `VITE_`, `EXPO_PUBLIC_`, `PUBLIC_`, `REACT_APP_`, `GATSBY_`), the prefix-free public config of Nuxt, SvelteKit, Astro, and Angular, bundler config that injects non-public values, a service-role or secret key in client code, `.env*` files that `.gitignore` does not cover (by name only, `secrets.md`).
  - `spend`: LLM and paid-API SDK calls (OpenAI, Anthropic, Gemini, Stripe, Twilio, email) in client code, or behind a route with no auth, rate limit, per-user quota, or `max_tokens`.
  - `packages`: the manifests and lockfiles of npm, pnpm, yarn, bun, pip, Poetry, uv, and Pipenv (R-007); imports with no manifest entry, outdated or deprecated APIs, and the registry hints (below).
  - `agent-config`: coding-agent config files (`.mcp.json`, `.cursor/`, `.vscode/mcp.json`, `.claude/settings*.json`) with inline secrets, auto-run servers, or hooks.
- Class units (D-01): `units` adds one unit `<scope path>#<class>` per class with a signal file in the scope, holding the class's files from every area; the same size split as area units (200,000 chars, `@<n>` parts); first in the risk order (D-03); counted in the lens budget like an area unit. A class with no signal file: a `not run:` line. A class unit runs one `reviewer` with the `security` lens and the class's part of the checklist, role `strict_deep` (the role of the `security` group), and its findings go through the same quote check, fingerprint, verifiers, and report as area findings.
- New scan hit classes, as class and line numbers only: a public env name that holds KEY, SECRET, TOKEN, or SERVICE_ROLE; an LLM or paid-API SDK call; a BaaS client call. They pick the class units' code files and are hints in their briefs.
- Registry lookup (D-04, D-07, D-08): for each direct dependency of the scope's manifests whose lockfile source (when a lockfile names one) is the public registry, one read-only request to registry.npmjs.org or pypi.org, only after the user's yes in the baseline question; a hint on the manifest line for a name that the registry does not have, or one first published under 30 days before the run. A no, no question (`--budget <n>` in the client repo), or no manifest: no request, and the packages unit reads only the files.
- The question of the baseline flow gains the lookup choice: the count of names and the two hosts.
- The define of each later I-004 milestone checks R-005 and R-007 with one `researcher` (D-06).
- Build updates `architecture/baseline-review.md` (units, verbs, flow) and `architecture.md` `## External services` (the two registries, read only, after a yes).

## Out of scope

- A live check of a deployed service (the dashboard RLS, deployed rules, env vars, App Check).
- Client-only authorization and IDOR as class units: the core `security` lens checks them per area (D-02, D-05).
- Transitive dependencies, and registries other than npm and PyPI (D-08).
- The checklist in a diff or path review that is not `--baseline` (I-004 D-05: whole-repo runs).
- The import of OSV-Scanner or other SARIF reports: M-018. Revalidation of checklist findings in a rerun: M-020.

## Acceptance criteria

- AC-01: `specstral baseline units` prints one `unit: <scope path>#<class>` line per checklist class with a signal file in the scope, before every area unit's line, and `specstral baseline next` lists under its `spawn:` line the class's files from every area, when the recon map puts a Supabase migration, a client file that calls Supabase, and a `package.json` in different areas. (supersedes M-016.AC-02)
- AC-02: `specstral baseline units` prints `not run: <scope path>#<class> no signal file` for each class whose signal files the scope lacks, and the report's `## Coverage` lists that line, when the scope has no BaaS, LLM, or coding-agent config file. (supersedes M-016.AC-01) (supersedes M-016.AC-03)
- AC-03: `specstral baseline scan` prints a `hit:` line with its class and line number, never the matched text, for a public env name that holds a key, secret, token, or service-role value, for an LLM or paid-API SDK call, and for a BaaS client call, when the scope's files hold them.
- AC-04: The baseline question shows the registry lookup with the count of direct dependencies and the hosts registry.npmjs.org and pypi.org, and no request reaches a registry before a yes, after a no, or with `--budget <n>` in the client repo, where the session summary says that the lookup did not run, when the scope has a `package.json` and a `requirements.txt`.
- AC-05: After a yes to the lookup, the packages unit's hints name the manifest line of a direct dependency that the registry does not have, and of one first published under 30 days before the run; a dependency whose lockfile source is not the public registry gets no request, when a stub registry answers.
- AC-06: The registry lookup prints which host it could not reach, the run goes on, and the packages unit runs with no lookup hints, when a registry times out or answers with an error.
- AC-07: The baseline report lists a finding in a checklist unit for a Supabase migration that creates a table without RLS, for a `NEXT_PUBLIC_` variable that holds a service-role key, and for an `.mcp.json` with an inline token, with no part of a secret value in the report, when `/specstral:review --baseline` runs on a sample app with them.

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | Class units: one unit per checklist class that has a signal file in the scope, its files picked across areas by the class's path patterns and scan hits; no unit for a class with no signal file | The user's pick: R-005 classes 1-2 span config and client code in different areas, and the cost follows what the app uses | One `ai-built` group per area; the checklist only in the security and correctness briefs |
| D-02 | Four classes get a unit: BaaS access rules, client-bundle secrets, unbounded LLM or paid-API spend, hallucinated or outdated packages (R-005 #1, #2, #5, #6) | The user's pick: the top two classes by evidence and the two of the plan row; OWASP flaws stay with the security lens, maintainability with simplicity | Client-only authorization as a fifth unit (its files are the whole client and server code) |
| D-03 | Checklist units come first in the risk order, before every area unit | The user's pick: BaaS rules and client secrets are the most frequent incident classes (R-005), so a budget cut defers core units first | The same risk order as area units; after the area units |
| D-04 | The CLI looks each dependency up on the npm and PyPI registries (exists, first-publish date), a new external service, read only; its results are hints of the packages unit | The user's pick: no SARIF tool checks that a package exists or how new it is (R-007), and an invented name that looks normal passes a static read | Static only (imports, manifests, lockfiles); a registry query by the lens agent |
| D-05 | Two R-007 classes join: bundler injection of non-public values into the client bundle (in the client-secrets unit), and coding-agent config with inline secrets or auto-run servers (a fifth class unit) | The user's pick | IDOR as a class unit (the core security lens checks it per area) |
| D-06 | The define of each later I-004 milestone (M-018 to M-020) spawns one `researcher` on R-005 and R-007; a new finding goes in a new R file, and a checklist change becomes a backlog row for a quick | The user's pick: R-001 `## Details` decided a check per milestone, and R files are records (`writers.md`) | The check of this define only |
| D-07 | The registry lookup runs only after a yes in the baseline question, which names the count of names and the two hosts; a no keeps the packages unit static | The user's pick: the lookup sends the client's dependency names off the machine, and a private scoped name reveals the client; the same rule as the runs | Always in `scan`, with `--offline`; only with a `--registry` flag |
| D-08 | The lookup checks the direct dependencies of the manifests, not those with a non-public lockfile source; a hint for a name the registry lacks, or one first published under 30 days before the run | The user's pick: a model writes the direct dependencies, and the transitive ones would cost thousands of requests | slopcheck's 7 days; every lockfile entry |

## Amendments

- D-10: AC-01 supersedes M-016.AC-02, and AC-02 supersedes M-016.AC-01 and M-016.AC-03: the class units come before every area unit and each class with no signal file prints a `not run:` line, so the M-016 tests that assert exact unit lists, spawn orders, or no `not run:` line leave the class units out, and carry the M-017 AC IDs (the user's pick, 2026-11-26, gate 3).
