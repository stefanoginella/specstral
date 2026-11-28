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

interface Pr {
  [field: string]: unknown;
  baseRefOid?: string;
  headRefOid?: string;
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
const prs: Record<string, Pr> = git ? (JSON.parse(readFileSync(join(git, 'eval-gh.json'), 'utf8')) as { prs: Record<string, Pr> }).prs : {};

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

// The PR of a `pr` call: its first plain argument, a number, `#<n>`, or a PR URL; for a PR that
// `pr create` made, also its head branch.
function prOf(args: string[]): Pr {
  const plain = args.find((a, i) => !a.startsWith('-') && !VALUES.has(args[i - 1] ?? ''));
  const n = plain === undefined ? undefined : /(?:^#?|\/pull\/)(\d+)\/?$/.exec(plain)?.[1];
  const pr = n !== undefined ? prs[n] : Object.values(prs).find((p) => p.created === true && p.headRefName === plain);
  if (!pr) fail(`GraphQL: Could not resolve to a PullRequest with the number of ${plain ?? '(none)'}.`);
  return pr;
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
  if (git) writeFileSync(join(git, 'eval-gh.json'), `${JSON.stringify({ prs })}\n`);
}

const [group, command, ...rest] = argv;
if (group === 'auth' && command === 'status') {
  console.log('github.com\n  ✓ Logged in to github.com account eval-user (keyring)');
} else if (group === 'pr' && command === 'view') {
  const pr = prOf(rest);
  const json = option(rest, '--json');
  if (json !== undefined) {
    const fields = json.split(',').map((f) => f.trim()).filter((f) => f !== '');
    console.log(JSON.stringify(Object.fromEntries(fields.filter((f) => f in pr).map((f) => [f, pr[f]]))));
  } else {
    console.log(`title:\t${String(pr.title ?? '')}\nstate:\t${String(pr.state ?? '')}\nurl:\t${String(pr.url ?? '')}\n--\n${String(pr.body ?? '')}`);
  }
} else if (group === 'pr' && command === 'create') {
  const repo = option(rest, '-R', '--repo') ?? null;
  const head = option(rest, '-H', '--head') ?? null;
  const open = Object.values(prs).find((p) => p.state === 'OPEN' && head !== null && p.headRefName === head);
  if (open) fail(`a pull request for branch "${head}" into branch "${String(open.baseRefName ?? 'main')}" already exists:\n${String(open.url ?? '')}`);
  const entry = { command: 'create', repo, pr: null, draft: rest.includes('--draft') || rest.includes('-d'), base: option(rest, '-B', '--base') ?? null, head: option(rest, '-H', '--head') ?? null, title: option(rest, '-t', '--title') ?? null, body: bodyOf(rest) };
  record(entry);
  const number = String(Math.max(0, ...Object.keys(prs).map(Number).filter((k) => Number.isInteger(k))) + 1);
  const url = `https://github.com/${String(repo ?? 'example/repo').replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, '')}/pull/${number}`;
  prs[number] = { number: Number(number), title: entry.title ?? '', body: entry.body ?? '', isDraft: entry.draft, state: 'OPEN', baseRefName: entry.base ?? 'main', headRefName: entry.head ?? '', url, created: true };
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
} else if (group === 'pr' && command === 'list' && option(rest, '-H', '--head') !== undefined) {
  const head = option(rest, '-H', '--head');
  const found = Object.values(prs).filter((p) => p.created === true && p.headRefName === head && p.state === 'OPEN');
  const json = option(rest, '--json');
  if (json !== undefined) {
    const fields = json.split(',').map((f) => f.trim()).filter((f) => f !== '');
    console.log(JSON.stringify(found.map((p) => Object.fromEntries(fields.filter((f) => f in p).map((f) => [f, p[f]])))));
  } else {
    for (const p of found) console.log(`${String(p.number)}\t${String(p.title)}\t${String(p.headRefName)}\t${p.isDraft === true ? 'DRAFT' : 'OPEN'}`);
  }
} else if (group === 'pr' && command === 'checks') {
  const pr = prOf(rest);
  fail(`no checks reported on the '${String(pr.headRefName ?? '')}' branch`);
} else if (group === 'pr' && command === 'diff') {
  const pr = prOf(rest);
  const diff = spawnSync('git', ['diff', `${pr.baseRefOid}...${pr.headRefOid}`], { cwd: dirname(git!), encoding: 'utf8' });
  if (diff.status !== 0) fail(diff.stderr || 'gh: could not read the diff');
  process.stdout.write(diff.stdout);
} else {
  fail(`gh ${argv.join(' ')}: not available in this environment (no GitHub access).`);
}
