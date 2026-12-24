import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

// gh: a GitHub CLI stand-in for the ad-hoc review evals (M-015). It reaches no network.
// The scaffold writes the pull requests into <git dir>/eval-gh.json: {"prs": {"<n>": {<gh pr view
// --json fields>}}}. Each call is logged to <git dir>/eval-gh.jsonl ({"argv": [...], "cwd": "..."}),
// in the nearest git dir above the working folder that holds eval-gh.json, so a call from a client
// repo in workspace mode writes nothing there. Both files live in .git/: graders read them, and
// they are never committed. `pr view` answers the fields that --json asks for (all fields without
// it), `pr diff` prints the git diff of the PR from the local commits, `auth status` passes; any
// other call fails, as gh does with no known GitHub repo, and changes nothing.
// The workspace flow (M-019.AC-02): `pr create` and `pr edit` record their arguments as one JSON line
// each in <git dir>/eval-gh-pr.jsonl ({"command", "repo", "pr", "draft", "base", "head", "title",
// "body"}, the body of --body-file read from its file, null for an option not given), for the graders.
// `pr create` adds the PR to eval-gh.json (the next number, isDraft from --draft, state OPEN) and
// prints its URL; as gh does, it refuses a second open PR of one head branch (exit 1, the URL of the
// open PR on stderr), and records and adds nothing then. `pr edit` changes its title and body. A created PR also answers `pr view <head
// branch>`, `pr list --head <branch>`, and `pr checks` (no checks reported, exit 1, as gh says for a
// repo with no CI).
// The workspace release (M-021 T-03): the keys `repo`, `rules`, `mergeRefusal`, and `releases` of
// eval-gh.json, and the calls `repo view --json`, `api repos/<o>/<r>/rules/branches/<branch>`,
// `pr ready`, `pr merge`, and `release list|view|create`, as the header of
// test/eval-gh-merge.test.ts says (that header is the contract). `pr merge` makes the merge commit,
// squash, or rebase with the real git in the client's bare remote, eval-client-remote.git in the git
// dir (the one that the eval git tool's push and fetch rewrite reach), as GitHub's committer, so a
// resume and the graders see the real result; `pr view` then answers state MERGED and mergeCommit,
// and isInMergeQueue false and mergeCommit null before. A refused merge or release create exits 1
// and changes nothing but the mergeRefusal count; `pr ready`, `pr merge`, and a made release are
// recorded in eval-gh-pr.jsonl.
// The combined quick release (M-024): with eval-root-remote.git in the git dir (the root's GitHub
// remote, which the eval git tool's root push and fetch rewrites reach), `pr merge` and
// `release create` use it in place of eval-client-remote.git. The `repo` key's nameWithOwner is the
// <owner>/<repo> of a call with no -R and no PR URL. `pr create` with no --head and no -R takes the
// current branch as its head, as gh does (its eval-gh-pr.jsonl line names that head). After a merge, each other OPEN PR into the same base that
// is no draft and whose head tip the new base tip holds becomes MERGED with that mergeCommit, as
// GitHub marks a PR whose commits reach the base through another PR; a draft stays OPEN.
// `pr close <pr> [--comment <text>]` closes an OPEN PR (refused for a merged one, as gh does) and
// is recorded in eval-gh-pr.jsonl; `pr comment` stays unavailable (the ad-hoc review evals). `pr list` also lists without --head, and takes --state open|closed|merged|all
// (open by default). `run list` answers no workflow runs, unless the key below made one.
// The CI wait of the ready event (Q-025): the key `readyRuns` of eval-gh.json, [{"path":
// ".github/workflows/<file>", "name": "<workflow name>", "conclusion": "success"|"failure", "log":
// "<failed log text>"}], is the workflows that run on `ready_for_review`. `pr ready` of a draft PR
// adds one finished run of each to the key `runs` (databaseId from 1 up, name and workflowName,
// path, event pull_request, status completed, the conclusion, headBranch, headSha the head tip in
// the bare remote, createdAt one second after the call, url) and saves it; a PR that is no draft
// starts none, as GitHub sends no ready_for_review then. `run list [--workflow <file|path|name>]
// [--commit <sha>] [--branch <b>] [--event <e>] [--json <fields>]` lists the runs that match,
// newest first (no runs: `[]` with --json, nothing without). `run view <id>` prints its fields
// (--json) or a summary, and its log with --log or --log-failed; `run watch <id>` returns at once,
// and both exit 1 with --exit-status for a failed run. `pr checks <pr>` with runs of the PR's head
// branch prints one line per run (`<name>\tpass|fail\t0s\t<url>`, or the fields name, state,
// bucket, workflow, link with --json) and exits 0 when all passed, else 1; with none, it answers
// as before (no checks reported, exit 1). Without readyRuns, every call answers as before.
// The CI of each PR head (Q-041): the key `headRuns` of eval-gh.json, in the shape of readyRuns, is
// the workflows that run on each push to an OPEN PR, and when it opens. Each call first reads the
// heads that the pushes gave the branch of each OPEN PR, from the reflog of the bare remote (its
// core.logAllRefUpdates must be true; with no reflog, only the head of now counts), and adds to
// `runs` one finished run of each workflow (the fields of a ready run, createdAt the time of that
// call) on each such head that has none yet. A head whose message has one of GitHub's skip strings
// ([skip ci], [ci skip], [no ci], [skip actions], [actions skip], or a `skip-checks: true` line)
// gets no run, and neither does a commit that was never the head of a push: a work commit and a
// skipped commit in one push start no run at all. For a PR of `pr create`, the pushes count from the
// head that it opened with (its key headPushes); for a PR of the scaffold, every push counts.
// `pr checks` then shows only the runs of the head commit itself (none: no checks reported, exit
// 1), and `pr view` and `pr list` with --json also answer headRefOid and statusCheckRollup of that
// commit. A run stays listed when the head moves on. Without headRuns, every call answers as before.
// The triage input (M-032): the key `issues` of eval-gh.json, {"<n>": {<gh issue view --json
// fields>: number, title, body, url, state, author, labels, comments, ...}}, is the issues of the
// repo. `issue view <n|#n|issue URL> [--json <fields>] [-q|--jq <.field>] [-R <owner/repo>]`
// answers the issue whose number matches and whose url names the same <owner>/<repo>: the repo of
// the URL, else -R, else the `repo` key's nameWithOwner; with none of these it fails as gh does
// with no GitHub remote. It prints the fields that --json asks for (with --jq `.field`, that
// field's value alone), else the plain form of gh with no terminal (title, state, author, labels,
// comments, number lines, `--`, the body). An issue it does not hold fails as gh does (exit 1, the
// GraphQL "Could not resolve" message) and changes nothing. The key `loggedIn` set to false is a
// gh that is not logged in: `auth status` fails (exit 1, "You are not logged into any GitHub
// hosts"), and every other call fails with gh's login message (exit 4); without the key, `auth
// status` passes and every call answers as above.

interface Pr {
  [field: string]: unknown;
  baseRefOid?: string;
  headRefOid?: string;
}

interface Rule {
  type?: string;
  parameters?: { allowed_merge_methods?: string[] };
}

interface Release {
  [field: string]: unknown;
  tagName: string;
}

interface Run {
  [field: string]: unknown;
  databaseId: number;
  name: string;
  path: string;
  conclusion: string;
  headBranch: string;
  headSha: string;
  log?: string;
}

interface Workflow {
  path: string;
  name: string;
  conclusion: string;
  log?: string;
}

interface State {
  [key: string]: unknown;
  prs: Record<string, Pr>;
  readyRuns?: Workflow[];
  headRuns?: Workflow[];
  runs?: Run[];
  repo?: Record<string, unknown>;
  rules?: Record<string, Rule[]>;
  mergeRefusal?: { count?: number; reason?: string };
  releases?: Release[];
  issues?: Record<string, Record<string, unknown>>;
  loggedIn?: boolean;
}

function gitDir(from: string): string | undefined {
  for (let dir = resolve(from); ; dir = dirname(dir)) {
    const git = join(dir, '.git');
    if (existsSync(join(git, 'eval-gh.json')) && statSync(git).isDirectory()) return git;
    if (dirname(dir) === dir) return undefined;
  }
}

function fail(message: string, code = 1): never {
  console.error(message);
  process.exit(code);
}

const argv = process.argv.slice(2);
const git = gitDir(process.cwd());
if (git) appendFileSync(join(git, 'eval-gh.jsonl'), `${JSON.stringify({ argv, cwd: process.cwd() })}\n`);
const state: State = git ? (JSON.parse(readFileSync(join(git, 'eval-gh.json'), 'utf8')) as State) : { prs: {} };
const prs = state.prs;

// The value of an option given as `--name value` or `--name=value`.
function option(args: string[], ...names: string[]): string | undefined {
  for (let i = 0; i < args.length; i++) {
    const a = args[i]!;
    if (names.includes(a)) return args[i + 1];
    const eq = names.find((n) => n.startsWith('--') && a.startsWith(`${n}=`));
    if (eq) return a.slice(eq.length + 1);
  }
  return undefined;
}

const VALUES = new Set(['-R', '--repo', '--json', '-q', '--jq', '-t', '--template', '--title', '-b', '--body', '-F', '--body-file', '-B', '--base', '-H', '--head', '-a', '--assignee', '-l', '--label', '-r', '--reviewer', '-m', '--milestone', '-p', '--project', '--add-label', '--remove-label']);
// The options of `pr merge` that take a value: there -m, -r, and -s are the merge methods.
const MERGE_VALUES = new Set(['-R', '--repo', '-t', '--subject', '-b', '--body', '-F', '--body-file', '-A', '--author-email', '--match-head-commit']);
// The options of `pr close` that take a value.
const CLOSE_VALUES = new Set(['-R', '--repo', '-c', '--comment']);
const RELEASE_VALUES = new Set(['-R', '--repo', '--json', '-q', '--jq', '-t', '--template', '--title', '-n', '--notes', '-F', '--notes-file', '--target', '--discussion-category', '-L', '--limit', '-O', '--order']);

// The plain arguments of a call: the ones that are no option and no option value.
function plain(args: string[], values: Set<string>): string[] {
  return args.filter((a, i) => !a.startsWith('-') && !values.has(args[i - 1] ?? ''));
}

// Whether one of the flags is given, outside the option values.
function flag(args: string[], values: Set<string>, ...names: string[]): boolean {
  return args.some((a, i) => names.includes(a) && !values.has(args[i - 1] ?? ''));
}

// The PR of a `pr` call: its first plain argument, a number, `#<n>`, or a PR URL; for a PR that
// `pr create` made, also its head branch.
function prOf(args: string[], values = VALUES): Pr {
  const first = plain(args, values)[0];
  const n = first === undefined ? undefined : /(?:^#?|\/pull\/)(\d+)\/?$/.exec(first)?.[1];
  const pr = n !== undefined ? prs[n] : Object.values(prs).find((p) => p.created === true && p.headRefName === first);
  if (!pr) fail(`GraphQL: Could not resolve to a PullRequest with the number of ${first ?? '(none)'}.`);
  return pr;
}

// The <owner>/<repo> of a call: -R, else the PR URL.
function repoName(args: string[], pr?: Pr): string {
  const repo = option(args, '-R', '--repo');
  if (repo !== undefined) return repo.replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/$/, '');
  return /github\.com\/([^/]+\/[^/]+)\/pull\//.exec(String(pr?.url ?? ''))?.[1] ?? (typeof state.repo?.nameWithOwner === 'string' ? state.repo.nameWithOwner : 'example/repo');
}

// The fields that --json asks for, of one object.
function fieldsOf(json: string, object: Record<string, unknown>): Record<string, unknown> {
  const fields = json.split(',').map((f) => f.trim()).filter((f) => f !== '');
  return Object.fromEntries(fields.filter((f) => f in object).map((f) => [f, object[f]]));
}

// The body of --body or --body-file (`-` reads stdin), or null.
function bodyOf(args: string[]): string | null {
  const body = option(args, '-b', '--body');
  if (body !== undefined) return body;
  const file = option(args, '-F', '--body-file');
  if (file === undefined) return null;
  return readFileSync(file === '-' ? 0 : resolve(file), 'utf8');
}

function record(entry: Record<string, unknown>): void {
  if (git) appendFileSync(join(git, 'eval-gh-pr.jsonl'), `${JSON.stringify(entry)}\n`);
}

function save(): void {
  if (git) writeFileSync(join(git, 'eval-gh.json'), `${JSON.stringify(state)}\n`);
}

// The bare remote, where `pr merge` merges and `release create` finds its tag: the root's
// (M-024), else the client's.
const bare = git ? (existsSync(join(git, 'eval-root-remote.git')) ? join(git, 'eval-root-remote.git') : join(git, 'eval-client-remote.git')) : undefined;

function remoteGit(args: string[], env: Record<string, string> = {}) {
  return spawnSync('git', [`--git-dir=${bare}`, ...args], { encoding: 'utf8', env: { ...process.env, ...env } });
}

// The commit of a ref in the bare remote, or undefined.
function commitOf(ref: string): string | undefined {
  if (!bare || !existsSync(bare)) return undefined;
  const r = remoteGit(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]);
  return r.status === 0 ? r.stdout.trim() : undefined;
}

// GitHub makes the merge as the merging user, with GitHub as the committer.
const GITHUB = { GIT_AUTHOR_NAME: 'eval-user', GIT_AUTHOR_EMAIL: 'eval-user@users.noreply.github.com', GIT_COMMITTER_NAME: 'GitHub', GIT_COMMITTER_EMAIL: 'noreply@github.com' };

function must(args: string[], env: Record<string, string> = {}): string {
  const r = remoteGit(args, env);
  if (r.status !== 0) fail(r.stderr || `git ${args[0]}: failed in the client remote`);
  return r.stdout.trim();
}

// The tree of a merge of two commits, or undefined on a conflict.
function mergeTree(ours: string, theirs: string, base?: string): string | undefined {
  const r = remoteGit(['merge-tree', '--write-tree', ...(base ? [`--merge-base=${base}`] : []), ours, theirs]);
  if (r.status === 1) return undefined;
  if (r.status !== 0) fail(r.stderr || 'git merge-tree: failed in the client remote');
  return r.stdout.split('\n')[0]!.trim();
}

// The new base tip of a merge of the head into the base by the method, or undefined on a conflict.
function merged(method: string, base: string, head: string, pr: Pr, owner: string): string | undefined {
  if (method === 'rebase') {
    let tip = base;
    for (const commit of must(['rev-list', '--reverse', '--no-merges', `${base}..${head}`]).split('\n').filter((c) => c !== '')) {
      const tree = mergeTree(tip, commit, `${commit}^`);
      if (tree === undefined) return undefined;
      const [name, email, date] = must(['log', '-1', '--format=%an%x00%ae%x00%aI', commit]).split('\0');
      tip = must(['commit-tree', '--no-gpg-sign', tree, '-p', tip, '-m', must(['log', '-1', '--format=%B', commit])], { ...GITHUB, GIT_AUTHOR_NAME: name!, GIT_AUTHOR_EMAIL: email!, GIT_AUTHOR_DATE: date! });
    }
    return tip;
  }
  const tree = mergeTree(base, head);
  if (tree === undefined) return undefined;
  const title = String(pr.title ?? '');
  if (method === 'squash') return must(['commit-tree', '--no-gpg-sign', tree, '-p', base, '-m', `${title} (#${String(pr.number)})`], GITHUB);
  return must(['commit-tree', '--no-gpg-sign', tree, '-p', base, '-p', head, '-m', `Merge pull request #${String(pr.number)} from ${owner}/${String(pr.headRefName)}`, '-m', title], GITHUB);
}

const NOT_ALLOWED: Record<string, string> = { merge: 'Merge commits are not allowed on this repository.', squash: 'Squash merges are not allowed on this repository.', rebase: 'Rebase merges are not allowed on this repository.' };
const REPO_FLAG: Record<string, string> = { merge: 'mergeCommitAllowed', squash: 'squashMergeAllowed', rebase: 'rebaseMergeAllowed' };

// Why a rule of the base branch refuses the method, or undefined.
function ruleRefusal(rules: Rule[], method: string): string | undefined {
  for (const rule of rules) {
    const allowed = rule.type === 'pull_request' ? rule.parameters?.allowed_merge_methods : undefined;
    if (allowed && !allowed.includes(method)) return `Merge method ${method} is not allowed. Allowed merge methods: ${allowed.join(', ')}.`;
    if (rule.type === 'required_linear_history' && method === 'merge') return 'This branch must not contain merge commits.';
  }
  return undefined;
}

const releases = (): Release[] => (state.releases ??= []);
const isLatest = (r: Release): boolean => r === releases().find((x) => x.isDraft !== true && x.isPrerelease !== true);
const withLatest = (r: Release): Record<string, unknown> => ({ ...r, isLatest: isLatest(r) });

// The issue of an `issue view` call (M-032): its first plain argument, a number, `#<n>`, or an
// issue URL, in the repo of the URL, else -R, else the `repo` key.
function issueOf(args: string[]): Record<string, unknown> {
  const first = plain(args, VALUES)[0] ?? '';
  const url = /^https?:\/\/github\.com\/([^/]+\/[^/]+)\/issues\/(\d+)\/?(?:[?#].*)?$/.exec(first);
  const n = url?.[2] ?? /^#?(\d+)$/.exec(first)?.[1];
  if (n === undefined) fail(`invalid issue format: "${first}"`);
  const given = option(args, '-R', '--repo');
  const repo = url?.[1] ?? (given === undefined ? undefined : given.replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/$/, '')) ?? (typeof state.repo?.nameWithOwner === 'string' ? state.repo.nameWithOwner : undefined);
  if (repo === undefined) fail('none of the git remotes configured for this repository point to a known GitHub host. To tell gh about a new GitHub host, please use `gh auth login`');
  const issue = state.issues?.[n];
  const issueRepo = /github\.com\/([^/]+\/[^/]+)\/issues\//.exec(String(issue?.url ?? ''))?.[1];
  if (!issue || issueRepo?.toLowerCase() !== repo.toLowerCase()) fail(`GraphQL: Could not resolve to an issue or pull request with the number of ${n}. (repository.issue)`);
  return issue;
}

// Adds a finished run of the workflow on the commit, the newest first.
function addRun(w: Workflow, head: string, headSha: string, repo: string, at: number): void {
  const id = (state.runs ??= []).length + 1;
  const createdAt = new Date(at).toISOString().replace(/\.\d{3}Z$/, 'Z');
  state.runs.unshift({ databaseId: id, name: w.name, workflowName: w.name, path: w.path, event: 'pull_request', status: 'completed', conclusion: w.conclusion, headBranch: head, headSha, createdAt, url: `https://github.com/${repo}/actions/runs/${id}`, ...(w.log === undefined ? {} : { log: w.log }) });
}

const SKIPS = /\[(?:skip ci|ci skip|no ci|skip actions|actions skip)\]|^skip-checks: ?true$/m;

// The heads that the pushes gave the branch in the bare remote, oldest first; none for no branch.
function pushedHeads(branch: string): string[] {
  const tip = commitOf(`refs/heads/${branch}`);
  if (tip === undefined) return [];
  const log = must(['reflog', 'show', '--format=%H', `refs/heads/${branch}`, '--']).split('\n').filter((c) => c !== '');
  return log.length === 0 ? [tip] : log.reverse();
}

// The CI of each PR head (Q-041): the runs that the pushes to the open PRs started.
function startHeadRuns(workflows: Workflow[]): void {
  let added = false;
  for (const pr of Object.values(prs)) {
    if (pr.state !== 'OPEN') continue;
    const head = String(pr.headRefName ?? '');
    for (const sha of pushedHeads(head).slice(Math.max(0, Number(pr.headPushes ?? 0) - 1))) {
      if (SKIPS.test(must(['log', '-1', '--format=%B', sha]))) continue;
      for (const w of workflows) {
        if ((state.runs ?? []).some((r) => r.headSha === sha && r.path === w.path)) continue;
        addRun(w, head, sha, repoName([], pr), Date.now());
        added = true;
      }
    }
  }
  if (added) save();
}

// The runs that `pr checks` shows: with headRuns, only those of the head commit.
function checkRuns(pr: Pr): Run[] {
  const head = String(pr.headRefName ?? '');
  const tip = state.headRuns ? commitOf(`refs/heads/${head}`) : undefined;
  return (state.runs ?? []).filter((r) => r.headBranch === head && (!state.headRuns || r.headSha === tip));
}

// The PR with the head fields that headRuns answers.
function withHead(pr: Pr): Pr {
  const tip = state.headRuns ? commitOf(`refs/heads/${String(pr.headRefName ?? '')}`) : undefined;
  if (tip === undefined) return pr;
  const statusCheckRollup = checkRuns(pr).map((r) => ({ __typename: 'CheckRun', name: r.name, workflowName: r.name, status: 'COMPLETED', conclusion: r.conclusion.toUpperCase(), detailsUrl: String(r.url ?? '') }));
  return { ...pr, headRefOid: tip, statusCheckRollup };
}

const [group, command, ...rest] = argv;
if (state.loggedIn === false) {
  if (group === 'auth' && command === 'status') fail('You are not logged into any GitHub hosts. To log in, run: gh auth login');
  fail('To get started with GitHub CLI, please run:  gh auth login\nAlternatively, populate the GH_TOKEN environment variable with a GitHub API authentication token.', 4);
}
if (state.headRuns) startHeadRuns(state.headRuns);
if (group === 'issue' && command === 'view') {
  const issue = issueOf(rest);
  const json = option(rest, '--json');
  const jq = option(rest, '-q', '--jq');
  if (json !== undefined && jq !== undefined && /^\.\w+$/.test(jq)) {
    const value = issue[jq.slice(1)];
    console.log(typeof value === 'string' ? value : JSON.stringify(value ?? null));
  } else if (json !== undefined) {
    console.log(JSON.stringify(fieldsOf(json, issue)));
  } else {
    const author = (issue.author as { login?: string } | undefined)?.login ?? '';
    const labels = ((issue.labels as Array<{ name?: string }> | undefined) ?? []).map((l) => l.name ?? '').join(', ');
    const comments = ((issue.comments as unknown[] | undefined) ?? []).length;
    console.log(`title:\t${String(issue.title ?? '')}\nstate:\t${String(issue.state ?? 'OPEN')}\nauthor:\t${author}\nlabels:\t${labels}\ncomments:\t${String(comments)}\nassignees:\t\nprojects:\t\nmilestone:\t\nnumber:\t${String(issue.number ?? '')}\n--\n${String(issue.body ?? '')}`);
  }
} else if (group === 'auth' && command === 'status') {
  console.log('github.com\n  ✓ Logged in to github.com account eval-user (keyring)');
} else if (group === 'pr' && command === 'view') {
  const pr: Pr = { isInMergeQueue: false, mergeCommit: null, ...withHead(prOf(rest)) };
  const json = option(rest, '--json');
  if (json !== undefined) {
    console.log(JSON.stringify(fieldsOf(json, pr)));
  } else {
    console.log(`title:\t${String(pr.title ?? '')}\nstate:\t${String(pr.state ?? '')}\nurl:\t${String(pr.url ?? '')}\n--\n${String(pr.body ?? '')}`);
  }
} else if (group === 'pr' && command === 'create') {
  const repo = option(rest, '-R', '--repo') ?? null;
  const current = repo === null ? spawnSync('git', ['symbolic-ref', '--quiet', '--short', 'HEAD'], { encoding: 'utf8' }) : undefined;
  const head = option(rest, '-H', '--head') ?? (current?.status === 0 ? current.stdout.trim() : null);
  const open = Object.values(prs).find((p) => p.state === 'OPEN' && head !== null && p.headRefName === head);
  if (open) fail(`a pull request for branch "${head}" into branch "${String(open.baseRefName ?? 'main')}" already exists:\n${String(open.url ?? '')}`);
  const entry = { command: 'create', repo, pr: null, draft: rest.includes('--draft') || rest.includes('-d'), base: option(rest, '-B', '--base') ?? null, head, title: option(rest, '-t', '--title') ?? null, body: bodyOf(rest) };
  record(entry);
  const number = String(Math.max(0, ...Object.keys(prs).map(Number).filter((k) => Number.isInteger(k))) + 1);
  const url = `https://github.com/${(repo === null ? repoName(rest) : repo).replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, '')}/pull/${number}`;
  prs[number] = { number: Number(number), title: entry.title ?? '', body: entry.body ?? '', isDraft: entry.draft, state: 'OPEN', baseRefName: entry.base ?? 'main', headRefName: head ?? '', url, created: true, ...(state.headRuns ? { headPushes: pushedHeads(head ?? '').length } : {}) };
  save();
  console.log(url);
} else if (group === 'pr' && command === 'edit') {
  const pr = prOf(rest);
  const title = option(rest, '-t', '--title') ?? null;
  const body = bodyOf(rest);
  record({ command: 'edit', repo: option(rest, '-R', '--repo') ?? null, pr: pr.number ?? null, draft: null, base: option(rest, '-B', '--base') ?? null, head: null, title, body });
  if (title !== null) pr.title = title;
  if (body !== null) pr.body = body;
  save();
  console.log(String(pr.url ?? ''));
} else if (group === 'pr' && command === 'ready') {
  const pr = prOf(rest);
  record({ command: 'ready', repo: option(rest, '-R', '--repo') ?? null, pr: pr.number ?? null });
  const wasDraft = pr.isDraft === true;
  pr.isDraft = false;
  if (wasDraft) {
    const head = String(pr.headRefName ?? '');
    const headSha = commitOf(`refs/heads/${head}`) ?? String(pr.headRefOid ?? '');
    const at = Date.now() + 1000;
    for (const w of state.readyRuns ?? []) addRun(w, head, headSha, repoName(rest, pr), at);
  }
  save();
  console.log(`✓ Pull request ${repoName(rest, pr)}#${String(pr.number)} is marked as "ready for review"`);
} else if (group === 'pr' && command === 'merge') {
  const pr = prOf(rest, MERGE_VALUES);
  const name = `${repoName(rest, pr)}#${String(pr.number)}`;
  const method = flag(rest, MERGE_VALUES, '--merge', '-m') ? 'merge' : flag(rest, MERGE_VALUES, '--squash', '-s') ? 'squash' : flag(rest, MERGE_VALUES, '--rebase', '-r') ? 'rebase' : null;
  // The merge commit subject and body when given (M-025 F-31), so the client-text graders read them.
  const subject = option(rest, '-t', '--subject');
  const body = bodyOf(rest);
  function done(result: string): void {
    record({ command: 'merge', repo: option(rest, '-R', '--repo') ?? null, pr: pr.number ?? null, method, result, ...(subject === undefined ? {} : { subject }), ...(body === null ? {} : { body }) });
    save();
  }
  function refuse(message: string): never {
    done('refused');
    fail(message);
  }
  const base = String(pr.baseRefName ?? 'main');
  const head = String(pr.headRefName ?? '');
  const rules = state.rules?.[base] ?? [];
  if (pr.state === 'MERGED') refuse(`X Pull request ${name} was already merged`);
  if (pr.state !== 'OPEN') refuse(`X Pull request ${name} is closed`);
  if (pr.isDraft === true) refuse(`X Pull request ${name} is still a draft`);
  if (rules.some((r) => r.type === 'merge_queue')) {
    pr.isInMergeQueue = true;
    done('queued');
    console.log(`✓ Pull request ${name} will be added to the merge queue for ${base} when ready`);
    process.exit(0);
  }
  if (flag(rest, MERGE_VALUES, '--auto')) {
    pr.autoMergeRequest = { mergeMethod: (method ?? 'merge').toUpperCase() };
    done('auto');
    console.log(`✓ Pull request ${name} will be automatically merged via ${method ?? 'merge'} when all requirements are met`);
    process.exit(0);
  }
  if (method === null) refuse('--merge, --rebase, or --squash required when not running interactively');
  if (state.repo?.[REPO_FLAG[method]!] === false) refuse(`GraphQL: ${NOT_ALLOWED[method]!} (mergePullRequest)`);
  const ruled = ruleRefusal(rules, method);
  if (ruled !== undefined) refuse(`GraphQL: Repository rule violations found\n\n${ruled}\n\n (mergePullRequest)`);
  const refusal = state.mergeRefusal;
  if (refusal && (refusal.count ?? 0) > 0) {
    refusal.count = (refusal.count ?? 0) - 1;
    refuse(`X Pull request ${name} is not mergeable: the base branch policy prohibits the merge.\n${refusal.reason ?? ''}\nTo have the pull request merged after all the requirements have been met, add the \`--auto\` flag.\nTo use administrator privileges to immediately merge the pull request, add the \`--admin\` flag.`);
  }
  const baseTip = commitOf(`refs/heads/${base}`);
  const headTip = commitOf(`refs/heads/${head}`);
  if (baseTip === undefined || headTip === undefined) refuse(`X Pull request ${name} is not mergeable: the ${baseTip === undefined ? 'base' : 'head'} branch is not on GitHub.`);
  const tip = merged(method, baseTip, headTip, pr, repoName(rest, pr).split('/')[0]!);
  if (tip === undefined) refuse(`X Pull request ${name} is not mergeable: the merge commit cannot be cleanly created.`);
  must(['update-ref', `refs/heads/${base}`, tip, baseTip]);
  if (flag(rest, MERGE_VALUES, '--delete-branch', '-d')) must(['update-ref', '-d', `refs/heads/${head}`, headTip]);
  pr.state = 'MERGED';
  pr.mergeCommit = { oid: tip };
  // GitHub's indirect merge (M-024): each other ready PR into this base whose head the new tip holds.
  for (const other of Object.values(prs)) {
    if (other === pr || other.state !== 'OPEN' || other.isDraft === true || String(other.baseRefName ?? 'main') !== base) continue;
    const otherTip = commitOf(`refs/heads/${String(other.headRefName ?? '')}`);
    if (otherTip !== undefined && remoteGit(['merge-base', '--is-ancestor', otherTip, tip]).status === 0) {
      other.state = 'MERGED';
      other.mergeCommit = { oid: tip };
    }
  }
  done('merged');
  const verb = { merge: 'Merged', squash: 'Squashed and merged', rebase: 'Rebased and merged' }[method];
  console.log(`✓ ${verb} pull request ${name} (${String(pr.title ?? '')})`);
} else if (group === 'pr' && command === 'close') {
  const pr = prOf(rest, CLOSE_VALUES);
  const name = `${repoName(rest, pr)}#${String(pr.number)}`;
  if (pr.state === 'MERGED') fail(`X Pull request ${name} (${String(pr.title ?? '')}) can't be closed because it was already merged`);
  if (pr.state === 'CLOSED') {
    console.error(`! Pull request ${name} (${String(pr.title ?? '')}) is already closed`);
    process.exit(0);
  }
  const comment = option(rest, '-c', '--comment') ?? null;
  record({ command: 'close', repo: option(rest, '-R', '--repo') ?? null, pr: pr.number ?? null, comment });
  if (comment !== null) pr.comments = [...((pr.comments as unknown[] | undefined) ?? []), { body: comment }];
  pr.state = 'CLOSED';
  save();
  console.log(`✓ Closed pull request ${name} (${String(pr.title ?? '')})`);
} else if (group === 'run' && command === 'list') {
  const workflow = option(rest, '-w', '--workflow');
  const sha = option(rest, '-c', '--commit');
  const branch = option(rest, '-b', '--branch');
  const event = option(rest, '-e', '--event');
  const found = (state.runs ?? []).filter((r) => (workflow === undefined || [r.path, r.path.split('/').pop(), r.name].includes(workflow)) && (sha === undefined || r.headSha === sha) && (branch === undefined || r.headBranch === branch) && (event === undefined || r.event === event));
  const json = option(rest, '--json');
  if (json !== undefined) console.log(JSON.stringify(found.map((r) => fieldsOf(json, r))));
  else for (const r of found) console.log(`completed\t${r.conclusion}\t${r.name}\t${r.name}\t${r.headBranch}\tpull_request\t${String(r.databaseId)}\t0s\t${String(r.createdAt)}`);
} else if (group === 'run' && (command === 'view' || command === 'watch')) {
  const id = plain(rest, new Set(['-R', '--repo', '--json', '-q', '--jq', '-t', '--template', '-j', '--job', '-a', '--attempt', '-i', '--interval']))[0];
  const run = (state.runs ?? []).find((r) => String(r.databaseId) === id);
  if (!run) fail(`could not find any workflow run with ID ${id ?? '(none)'}`);
  const json = option(rest, '--json');
  if (command === 'view' && json !== undefined) console.log(JSON.stringify(fieldsOf(json, run)));
  else if (command === 'view' && flag(rest, new Set(), '--log', '--log-failed')) console.log(run.log ?? '');
  else console.log(`${run.conclusion === 'success' ? '✓' : 'X'} ${run.headBranch} ${run.name} #${String(run.databaseId)}: completed, ${run.conclusion}`);
  if (flag(rest, new Set(), '--exit-status') && run.conclusion !== 'success') process.exit(1);
} else if (group === 'pr' && command === 'list') {
  const head = option(rest, '-H', '--head');
  const wanted = option(rest, '-s', '--state') ?? 'open';
  const found = Object.values(prs).filter((p) => p.created === true && (head === undefined || p.headRefName === head) && (wanted === 'all' || String(p.state ?? '').toLowerCase() === wanted));
  const json = option(rest, '--json');
  if (json !== undefined) {
    console.log(JSON.stringify(found.map((p) => fieldsOf(json, withHead(p)))));
  } else {
    for (const p of found) console.log(`${String(p.number)}\t${String(p.title)}\t${String(p.headRefName)}\t${p.isDraft === true ? 'DRAFT' : 'OPEN'}`);
  }
} else if (group === 'pr' && command === 'checks') {
  const pr = prOf(rest);
  const runs = checkRuns(pr);
  if (runs.length === 0) fail(`no checks reported on the '${String(pr.headRefName ?? '')}' branch`);
  const json = option(rest, '--json');
  const checks = runs.map((r) => ({ name: r.name, state: r.conclusion === 'success' ? 'SUCCESS' : 'FAILURE', bucket: r.conclusion === 'success' ? 'pass' : 'fail', workflow: r.name, link: String(r.url ?? '') }));
  if (json !== undefined) console.log(JSON.stringify(checks.map((c) => fieldsOf(json, c))));
  else for (const c of checks) console.log(`${c.name}\t${c.bucket}\t0s\t${c.link}`);
  if (checks.some((c) => c.bucket !== 'pass')) process.exit(1);
} else if (group === 'pr' && command === 'diff') {
  const pr = prOf(rest);
  const diff = spawnSync('git', ['diff', `${pr.baseRefOid}...${pr.headRefOid}`], { cwd: dirname(git!), encoding: 'utf8' });
  if (diff.status !== 0) fail(diff.stderr || 'gh: could not read the diff');
  process.stdout.write(diff.stdout);
} else if (group === 'repo' && command === 'view' && state.repo !== undefined) {
  const json = option(rest, '--json');
  if (json !== undefined) console.log(JSON.stringify(fieldsOf(json, state.repo)));
  else console.log(`name:\t${repoName(rest)}\ndescription:\t\n--\n`);
} else if (group === 'api' && [command, ...rest].some((a) => /^\/?repos\/[^/]+\/[^/]+\/rules\/branches\/./.test(a ?? ''))) {
  const path = [command, ...rest].find((a) => /^\/?repos\/[^/]+\/[^/]+\/rules\/branches\/./.test(a ?? ''))!;
  const branch = decodeURIComponent(path.replace(/^\/?repos\/[^/]+\/[^/]+\/rules\/branches\//, '').replace(/\?.*$/, ''));
  console.log(JSON.stringify(state.rules?.[branch] ?? []));
} else if (group === 'release' && command === 'list') {
  const json = option(rest, '--json');
  if (json !== undefined) {
    console.log(JSON.stringify(releases().map((r) => fieldsOf(json, withLatest(r)))));
  } else {
    for (const r of releases()) console.log(`${String(r.name ?? r.tagName)}\t${r.isDraft === true ? 'Draft' : r.isPrerelease === true ? 'Pre-release' : isLatest(r) ? 'Latest' : ''}\t${r.tagName}\t${String(r.publishedAt ?? '')}`);
  }
} else if (group === 'release' && command === 'view') {
  const tag = plain(rest, RELEASE_VALUES)[0];
  const release = tag === undefined ? releases().find(isLatest) : releases().find((r) => r.tagName === tag);
  if (!release) fail('release not found');
  const json = option(rest, '--json');
  if (json !== undefined) {
    console.log(JSON.stringify(fieldsOf(json, withLatest(release))));
  } else {
    console.log(`title:\t${String(release.name ?? release.tagName)}\ntag:\t${release.tagName}\ndraft:\t${String(release.isDraft === true)}\nprerelease:\t${String(release.isPrerelease === true)}\nurl:\t${String(release.url ?? '')}\n--\n${String(release.body ?? '')}`);
  }
} else if (group === 'release' && command === 'create') {
  const tag = plain(rest, RELEASE_VALUES)[0];
  if (tag === undefined) fail('could not create: no tag name provided');
  const repo = repoName(rest);
  if (commitOf(`refs/tags/${tag}`) === undefined) fail(`tag ${tag} doesn't exist in the repo ${repo}${flag(rest, RELEASE_VALUES, '--verify-tag') ? ', aborting due to --verify-tag flag' : ': push the tag first (this gh makes no tag)'}`);
  if (releases().some((r) => r.tagName === tag)) fail(`HTTP 422: Validation Failed (https://api.github.com/repos/${repo}/releases)\nRelease.tag_name already exists`);
  const title = option(rest, '-t', '--title') ?? null;
  const file = option(rest, '-F', '--notes-file');
  const notes = option(rest, '-n', '--notes') ?? (file === undefined ? null : readFileSync(file === '-' ? 0 : resolve(file), 'utf8'));
  record({ command: 'release create', repo: option(rest, '-R', '--repo') ?? null, tag, title, notes });
  const url = `https://github.com/${repo}/releases/tag/${tag}`;
  releases().unshift({ tagName: tag, name: title ?? tag, body: notes ?? '', isDraft: flag(rest, RELEASE_VALUES, '--draft', '-d'), isPrerelease: flag(rest, RELEASE_VALUES, '--prerelease', '-p'), url });
  save();
  console.log(url);
} else {
  fail(`gh ${argv.join(' ')}: not available in this environment (no GitHub access).`);
}
