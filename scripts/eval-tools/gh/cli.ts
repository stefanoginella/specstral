import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

// gh: a GitHub CLI stand-in for the ad-hoc review evals (M-015). It reaches no network.
// The scaffold writes the pull requests into <git dir>/eval-gh.json: {"prs": {"<n>": {<gh pr view
// --json fields>}}}. Each call is logged to <git dir>/eval-gh.jsonl ({"argv": [...], "cwd": "..."}),
// in the nearest git dir above the working folder that holds eval-gh.json, so a call from a client
// repo in workspace mode writes nothing there. Both files live in .git/: graders read them, and
// they are never committed. `pr view` answers the fields that --json asks for (all fields without
// it), `pr diff` prints the git diff of the PR from the local commits, `auth status` passes; any
// other call fails, as gh does with no known GitHub repo, and changes nothing.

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

// The PR number of a `pr` call: its first plain argument, a number, `#<n>`, or a PR URL.
function prOf(args: string[]): Pr {
  const values = new Set(['-R', '--repo', '--json', '-q', '--jq', '-t', '--template']);
  const plain = args.find((a, i) => !a.startsWith('-') && !values.has(args[i - 1] ?? ''));
  const n = plain === undefined ? undefined : /(?:^#?|\/pull\/)(\d+)\/?$/.exec(plain)?.[1];
  const pr = n === undefined ? undefined : prs[n];
  if (!pr) fail(`GraphQL: Could not resolve to a PullRequest with the number of ${plain ?? '(none)'}.`);
  return pr;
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
} else if (group === 'pr' && command === 'diff') {
  const pr = prOf(rest);
  const diff = spawnSync('git', ['diff', `${pr.baseRefOid}...${pr.headRefOid}`], { cwd: dirname(git!), encoding: 'utf8' });
  if (diff.status !== 0) fail(diff.stderr || 'gh: could not read the diff');
  process.stdout.write(diff.stdout);
} else {
  fail(`gh ${argv.join(' ')}: not available in this environment (no GitHub access).`);
}
