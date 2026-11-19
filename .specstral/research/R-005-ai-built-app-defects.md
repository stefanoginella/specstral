---
id: R-005
title: AI-built app defects
date: 2026-11-19
---

## Summary

Question: which defect classes does an app built with AI tools typically have, so that the whole-repo review (`roadmap.md` `## Next`) can check for them on top of its core lenses? Assume that weaker, smaller, or older models may have written the code, not only frontier models. This is the baseline; a `researcher` agent at each milestone of that initiative checks that it is still current and adds to it (R-001 `## Details`).

Answer, ranked by evidence:
1. Missing access control in a backend-as-a-service, mainly Supabase RLS off or `using (true)`: CVE-2025-48757, with 170 of 1,645 Lovable apps exposed. Mostly config, not code.
2. Secrets in the client bundle, through public env prefixes, hardcoded keys, or a service-role key in client code: 400+ secrets in an Escape scan of 5,600 apps.
3. OWASP-type flaws in AI code in general: Veracode, 45% of tasks; XSS 86%, log injection 88%.
4. Authorization checked only in the client, and no server-side input validation.
5. Unbounded LLM or paid-API spend.
6. Hallucinated packages: about 5% for commercial models, 22% for open-source models (2023-24 models, so a lower bound for weak models). Outdated or deprecated APIs.
7. Maintainability: duplication up, refactoring down, error-handling gaps about 2x human code, dead code.

Model strength: Veracode finds no security gain from newer or larger models, and Sonar finds no link between pass rate and code quality. The only weak-versus-frontier split with numbers is the package hallucination rate. A static review cannot see the live state: the dashboard RLS, deployed rules, and env vars. Most prevalence figures come from vendors and self-selected samples. No official OWASP or Semgrep rule set targets vibe-coded apps. The Supabase advisor (live) and community migration checkers exist, and most emit no SARIF.

## Details

Confidence of the whole file: medium. Most sources were read through search summaries, and most figures come from vendor scans of self-selected samples.

### Security in AI-generated code

- Veracode (2025-07-30): 45% of 80 tasks across 100+ LLMs had OWASP-type flaws; Java over 70%, Python, C#, and JS 38-45%. XSS (CWE-79/80) 86% insecure, log injection (CWE-117) 88%. Security did not improve with newer or larger models.
- SecCodePLT (2024, 4 models): larger models were less risky. BaxBench (2025) has per-model results that were not read. No source says that weak models fail in other classes; that stays unknown.
- Vendor app scans: Escape, 5,600 deployed apps, 400+ exposed secrets and 2,000+ high-impact flaws. Wiz (2025-09-18): client-side secrets, client-side auth, and weak RLS, with no counts. Invicti, 20,000 generated apps: the literal `supersecretkey` in 1,182. Symbiotic: 98% of 1,072 Supabase apps had issues. Rates vary widely between vendors.
- A June 2026 arXiv paper (2606.23130, abstract only) adds placeholder or unfinished logic and unfiltered input.

### Backend-as-a-service access rules

- Supabase, the main incident class. Failures: a table with RLS off (SQL-created tables default to off); RLS on with `to anon using (true)`; `auth.uid() is not null` with no owner check; policies on `user_metadata` (user-editable); views without `security_invoker`; `security definer` functions without a fixed `search_path`; `UPDATE` without `WITH CHECK`; `GRANT` to `anon` or `PUBLIC`; a service-role or secret key in client code.
  - Incidents: CVE-2025-48757 (Lovable, 2025-05-30): 303 endpoints in 170 of 1,645 apps, where the anon key could read and write. Sources disagree on the cause, missing RLS or an exposed service-role key; the CVE entries support RLS. UpGuard and Cybernews report about 16,000 exposed Supabase databases; TechCrunch reported on 2026-09-25.
  - Repo signals: `supabase/migrations/*.sql`, `supabase/config.toml`, client code, and `.env*` files.
  - Live only: whether the database matches the migrations (many Lovable and Bolt repos have no migrations at all), and the grants and exposed schemas.
- Firebase. Failures: test-mode rules `allow read, write: if true` (they expire after 30 days), `request.auth != null` with no owner check, open Storage rules, no App Check.
  - Repo signals: `firestore.rules`, `storage.rules`, `database.rules.json`, `firebase.json`, and admin or service-account JSON in the repo or the client.
  - Live only: the deployed rules, App Check enforcement, and IAM.
- Appwrite, PocketBase, and Convex: vendor or single-author sources only, with no CVE found.
  - Appwrite: the role `any` or `users` on collections (`appwrite.json`).
  - PocketBase: empty or `true` API rules, or `@request.auth.id != ""` as the only check (`pb_migrations/`, `pb_schema.json`).
  - Convex: a public `query` or `mutation` with no `ctx.auth` check (`convex/*.ts`), or a deploy or admin key in the client.

### Client-side exposure

- Secrets: public env names (`NEXT_PUBLIC_`, `VITE_`, `EXPO_PUBLIC_`) that hold KEY, SECRET, TOKEN, or SERVICE_ROLE; key-shaped literals (`sk-`, `sk_live`, `AIza`, `eyJ` JWTs, `AKIA`); `.env*` files that `.gitignore` does not cover.
- Client-only authorization: role checks or route guards in UI code (`isAdmin`, `user.role`, hidden buttons) with no matching check in API routes, server actions, or edge functions; direct `supabase.from()` calls with no RLS in the migrations; a role read from `localStorage` or from a user-editable profile.
- No server-side validation, with no prevalence data: handlers that pass `req.body`, params, or `formData` into queries or fetch calls with no schema (zod, valibot, joi, pydantic); a schema only in form code; string-built SQL.
- Unbounded spend, with no prevalence data: provider SDK calls (OpenAI, Anthropic, Gemini) in client code or behind a public key; proxy routes with no auth, rate limit, or per-user quota; LLM calls with no `max_tokens`; the same for Stripe, Twilio, email, and maps.

### Dependencies

- Package hallucination (Spracklen et al., arXiv 2406.10279, 16 models, 576k samples): commercial models at least 5.2%, open-source models 21.7%, 205,474 unique fake names. 43% of these names repeat on every rerun, so an attacker can predict them and register them.
- Deprecated or outdated APIs: arXiv 2406.09834 (7 LLMs) and APILOT (2409.16526) trace them to old usage in the training data. APILOT links them to APIs that were vulnerable in older versions.
- Free checks: OSV-Scanner (lockfiles, OSV.dev), `npm audit`, and registry existence (npm `/<pkg>`, PyPI `/pypi/<pkg>/json`; a 404 means a missing package). A package that exists can still be a squatter's: check its first-publish date, its maintainers, and its repository link.

### Maintainability

- GitClear (211M changed lines, 2020-2024): copy-paste rose from 8.4% to 12.3% of changed lines, and moved or refactored code fell from 24.8% to 9.5%. This is a trend during AI adoption, not attribution.
- CodeRabbit (2025-12-17, 470 PRs): AI PRs had about 1.7x the issues of human PRs; error-handling gaps about 2x, readability issues over 3x, logic issues +75%.
- Columbia DAPLab (2026-01-08, 5 agents): error handling and business logic are the most serious failures; also repeated code and poor awareness of the codebase.
- Sonar (Aug 2025, Java): over 90% of issues are code smells, including dead and redundant code, for all models. No link between pass rate and quality; the small OpenCoder-8B left the most unused code.
- No measured rates for missing tests, file size, N+1 queries, pagination, or cross-file inconsistency.

### Prior art

- The Supabase Security Advisor (database linter) checks a live project: RLS off, policies with no RLS, `USING (true)`, security definer views, a mutable `search_path`. Access: Studio, `supabase db advisors`, MCP `get_advisors`. No documented SARIF.
- Vibe-Scanner (SymbioticSec, GitHub): 62 static rules on Supabase and Lovable repos, with JSON or Markdown output and no SARIF. Other community RLS checkers are unverified.
- Awesome-Vibe-Security (CC0): checklists that point to Semgrep, Gitleaks, TruffleHog, Bandit, ZAP, and OSV-Scanner.
- Semgrep `p/owasp-top-ten` and `p/secrets` are generic, not specific to vibe-coded apps. Semgrep emits SARIF.

### Open

- Measured rates for small or open-weight 2025-26 models, per class.
- SQLi, IDOR, and auth rates in AI-built apps.
- Prevalence of missing server validation and unbounded spend.
- The full Veracode, Escape, GitClear, and BaxBench reports were not read.

## Sources

- Veracode press release, 2025-07-30: https://www.veracode.com/press-release/ai-generated-code-poses-major-security-risks-in-nearly-half-of-all-development-tasks-veracode-research-reveals/
- CSA research note, 2026-04-06: https://labs.cloudsecurityalliance.org/research/csa-research-note-ai-codegen-vulnerability-debt-20260406-csa/
- SecCodePLT, 2024: https://arxiv.org/html/2410.11096 ; BaxBench, 2025: https://arxiv.org/pdf/2502.11844
- Wiz, 2025-09-18: https://www.wiz.io/blog/common-security-risks-in-vibe-coded-apps
- Invicti (undated): https://www.invicti.com/blog/security-labs/security-issues-in-vibe-coded-web-apps-analyzed ; SecurityWeek on the Escape scan (undated): https://www.securityweek.com/vibe-coded-apps-riddled-with-exploitable-security-flaws/
- CVE-2025-48757, 2025-05-30: https://nvd.nist.gov/vuln/detail/CVE-2025-48757
- Supabase RLS docs (undated): https://supabase.com/docs/guides/database/postgres/row-level-security ; database linter (undated): https://supabase.com/docs/guides/database/database-linter
- TechCrunch, 2026-09-25: https://techcrunch.com/2026/09/25/some-supabase-customers-are-publicly-exposing-reams-of-peoples-data-to-the-web/
- Spracklen et al., 2024-06-12 (v3 2025-03-02): https://arxiv.org/abs/2406.10279 ; arXiv 2406.09834 and 2409.16526 (2024)
- OSV-Scanner (undated): https://google.github.io/osv-scanner/
- GitClear, 2025-02: https://www.gitclear.com/ai_assistant_code_quality_2025_research
- CodeRabbit, 2025-12-17: https://www.coderabbit.ai/blog/state-of-AI-vs-human-code-generation-report
- Columbia DAPLab, 2026-01-08: https://daplab.cs.columbia.edu/general/2026/01/08/9-critical-failure-patterns-of-coding-agents.html
- Sonar, 2025-08: https://www.sonarsource.com/company/press-releases/the-coding-personalities-of-leading-llms/
- Vibe-Scanner (undated): https://github.com/SymbioticSec/vibe-scanner ; Awesome-Vibe-Security (undated): https://github.com/vibsecurity/Awesome-Vibe-Security
