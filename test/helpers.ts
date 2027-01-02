import assert from 'node:assert/strict';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, mkdirSync, readdirSync, writeFileSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, utimesSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { graders } from '../scripts/check-evals.ts';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// The caller's git environment stays out of the tests (B-095): each GIT_* variable that the test
// process inherits (GIT_CONFIG_COUNT, GIT_CONFIG_KEY_<n>, GIT_CONFIG_VALUE_<n>,
// GIT_CONFIG_PARAMETERS, GIT_DIR, ...) would change what git gives, for example a push URL that a
// url.<x>.pushInsteadOf rewrites. Each test file that spawns git imports this module, and each git
// it spawns (sh, the CLI of run, a direct spawn) takes this process.env. A test that needs a
// GIT_* variable passes it in its own env; the CLI's noFilters() still adds its entries after
// the given ones.
for (const name of Object.keys(process.env)) if (name.startsWith('GIT_')) delete process.env[name];

const CLI = join(ROOT, 'src/cli.ts');

export interface RunResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

export function run(args: string[], cwd = ROOT, env: Record<string, string> = {}, input = ''): RunResult {
  const result = spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: 'utf8', env: { ...process.env, ...env }, input });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

export function runAsync(args: string[], cwd: string, input = ''): Promise<RunResult> {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [CLI, ...args], { cwd });
    // A command that ends before it reads its input closes the pipe.
    child.stdin.on('error', () => {});
    child.stdin.end(input);
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d: Buffer) => (stdout += d.toString()));
    child.stderr.on('data', (d: Buffer) => (stderr += d.toString()));
    child.on('close', (status) => resolve({ status, stdout, stderr }));
  });
}

export function sh(cwd: string, ...args: string[]): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

// The temp folders of this test file. They are removed when its process exits, also after a
// failed test, so a run leaves nothing in the OS temp dir.
const created: string[] = [];
process.on('exit', () => {
  for (const dir of created) {
    try {
      rmSync(dir, { recursive: true, force: true });
    } catch {
      // A test sealed a folder at mode 000: make each folder writable again, then retry.
      unseal(dir);
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

function unseal(dir: string): void {
  chmodSync(dir, 0o700);
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) unseal(join(dir, entry.name));
  }
}

export function tempDir(prefix = 'specstral-test-'): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), prefix)));
  created.push(dir);
  return dir;
}

export function write(root: string, path: string, content: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

export function read(root: string, path: string): string {
  return readFileSync(join(root, path), 'utf8');
}

// A git repo on main with .specstral/config.yaml and one commit.
export function project(config = 'default_branch: main\ndefault_rigor: lean\n', options: { git?: boolean } = {}): string {
  const root = tempDir();
  if (config !== '') write(root, '.specstral/config.yaml', config);
  if (options.git === false) return root;
  sh(root, 'init', '-q', '-b', 'main');
  sh(root, 'config', 'user.email', 'test@example.com');
  sh(root, 'config', 'user.name', 'Test');
  sh(root, 'config', 'commit.gpgsign', 'false');
  sh(root, 'add', '-A');
  sh(root, 'commit', '-q', '--allow-empty', '-m', 'chore: init');
  return root;
}

// A check output with no error, and no warning other than the empty sections and template
// comments of an unfilled template or a draft.
export function onlyLeftovers(stdout: string): void {
  const lines = stdout.trim().split('\n');
  assert.match(lines.at(-1) ?? '', /^check: 0 errors, \d+ warnings$/, stdout);
  for (const line of lines.slice(0, -1)) assert.match(line, /^warn \S+ (empty-section|template-comment): /, stdout);
}

export function commitAll(root: string, message = 'chore: update'): void {
  sh(root, 'add', '-A');
  sh(root, 'commit', '-q', '--allow-empty', '-m', message);
}

// Workspace mode (M-014): a client repo in dir, a git repo of its own on main, with one commit
// unless commit is false.
export function clientRepo(dir: string, commit = true): void {
  mkdirSync(dir, { recursive: true });
  sh(dir, 'init', '-q', '-b', 'main');
  sh(dir, 'config', 'user.email', 'client@example.com');
  sh(dir, 'config', 'user.name', 'Client');
  sh(dir, 'config', 'commit.gpgsign', 'false');
  if (!commit) return;
  write(dir, 'src/app.ts', 'export const total = (a: number, b: number) => a + b;\n');
  sh(dir, 'add', '-A');
  sh(dir, 'commit', '-q', '-m', 'feat: add the app');
}

// Adds the workspace: key to the config.yaml of a project.
export function workspaceKey(root: string, path: string): void {
  write(root, '.specstral/config.yaml', `${read(root, '.specstral/config.yaml')}workspace: ${path}\n`);
}

// Adds a line to the root .gitignore and commits it.
export function ignore(root: string, entry: string): void {
  let text = '';
  try {
    text = read(root, '.gitignore');
  } catch {
    // No .gitignore yet.
  }
  write(root, '.gitignore', `${text}${entry}\n`);
  commitAll(root, 'chore: ignore a folder');
}

// The broken workspaces of M-014.AC-02, each named by its problem. build() turns a project into one
// and returns the workspace path of its config.yaml.
export interface BrokenWorkspace {
  name: string;
  problem: RegExp;
  build(root: string): string;
}

export const BROKEN_WORKSPACES: BrokenWorkspace[] = [
  {
    name: 'the folder is missing',
    problem: /missing/i,
    build(root) {
      workspaceKey(root, 'workspace/');
      ignore(root, 'workspace/');
      return 'workspace/';
    },
  },
  {
    name: 'the folder is not a git repo of its own',
    problem: /not a git repo/i,
    build(root) {
      workspaceKey(root, 'workspace/');
      ignore(root, 'workspace/');
      write(root, 'workspace/src/app.ts', 'export const x = 1;\n');
      return 'workspace/';
    },
  },
  {
    name: 'the root does not ignore the folder',
    problem: /not ignored/i,
    build(root) {
      workspaceKey(root, 'workspace/');
      commitAll(root, 'chore: name the workspace');
      clientRepo(join(root, 'workspace'));
      return 'workspace/';
    },
  },
  {
    name: 'the root tracks a file in the folder',
    problem: /track/i,
    build(root) {
      write(root, 'workspace/readme.md', '# Client\n');
      commitAll(root, 'docs: add the client readme');
      workspaceKey(root, 'workspace/');
      ignore(root, 'workspace/');
      clientRepo(join(root, 'workspace'));
      return 'workspace/';
    },
  },
];

// Workspace paths that config.yaml may not name (M-014 scope): absolute, outside the project, the
// root, and in .specstral/. Each other check would pass: the folder holds an ignored repo of its own
// where it can. Each problem names the invalid path and its kind, so a removed check of one kind
// (which then reports a later problem, as "folder missing") fails.
export const INVALID_WORKSPACES: BrokenWorkspace[] = [
  {
    name: 'an absolute path',
    problem: /invalid[^\n]*absolute/i,
    build(root) {
      const outside = tempDir();
      clientRepo(outside);
      workspaceKey(root, outside);
      return outside;
    },
  },
  {
    name: 'a path that leaves the project',
    problem: /invalid[^\n]*(leaves|outside)/i,
    build(root) {
      workspaceKey(root, '../x');
      return '../x';
    },
  },
  {
    name: 'the project root',
    problem: /invalid[^\n]*root/i,
    build(root) {
      workspaceKey(root, '.');
      return '.';
    },
  },
  {
    name: 'a folder in .specstral/',
    problem: /invalid[^\n]*\.specstral/i,
    build(root) {
      workspaceKey(root, '.specstral/x');
      ignore(root, '.specstral/x/');
      clientRepo(join(root, '.specstral/x'));
      return '.specstral/x';
    },
  },
];

// The workspace flow (M-019): the client repo state that a CLI call must leave as it was: its HEAD
// and refs, its index bytes, and its config bytes. A read that writes there changes one of them.
export interface ClientState {
  head: string;
  refs: string;
  index: string;
  config: string;
}

export function clientState(client: string): ClientState {
  const file = (path: string) => (existsSync(join(client, path)) ? readFileSync(join(client, path)).toString('base64') : '');
  return {
    head: file('.git/HEAD'),
    refs: sh(client, '-c', 'core.fsmonitor=false', '--no-optional-locks', 'for-each-ref', '--format=%(refname) %(objectname)'),
    index: file('.git/index'),
    config: file('.git/config'),
  };
}

// Makes the first tracked file of the client repo stat-dirty (a new mtime, the same content), so
// that a client read that refreshes the index (a git status without --no-optional-locks) rewrites
// the index bytes that runClient compares (M-019 F-98).
function statDirty(client: string): void {
  const [file] = sh(client, '-c', 'core.fsmonitor=false', '--no-optional-locks', 'ls-files', '-z').split('\0');
  if (!file || !existsSync(join(client, file))) return;
  const at = new Date(Date.now() - 3_600_000);
  utimesSync(join(client, file), at, at);
}

// Runs the CLI in the root and asserts that the client repo is unchanged after the call.
export function runClient(args: string[], root: string, client: string, env: Record<string, string> = {}, input = ''): RunResult {
  statDirty(client);
  const before = clientState(client);
  const result = run(args, root, env, input);
  assert.deepEqual(clientState(client), before, `the client repo changed: specstral ${args.join(' ')}`);
  return result;
}

export const WS_SPEC = '.specstral/initiatives/I-001-shop/milestones/M-001-cart/spec.md';
export const WS_REPORT = '.specstral/initiatives/I-001-shop/milestones/M-001-cart/report.md';
// The client branch of a milestone of I-001 shop: feat/<the slug of its initiative> (M-019 D-03).
export const WS_BRANCH = 'feat/shop';

export interface WorkspaceUnit {
  root: string;
  client: string;
}

// A root project in workspace mode (the client repo in workspace/, ignored by the root, on main with
// one commit), its test paths under the workspace path, and M-001 cart (feature, lean, 2 ACs) of
// I-001 shop approved; with building, also `set M-001 building`, before any client branch exists.
export function workspaceUnit(options: { building?: boolean } = {}): WorkspaceUnit {
  const root = project();
  write(root, '.specstral/testing.md', '# Testing\n\n## Test paths\n\n- `workspace/test/**/*.test.js`\n');
  write(root, '.specstral/initiatives/I-001-shop/plan.md', '---\nid: I-001\ntitle: shop\nstatus: active\n---\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n| M-001 | cart | | | → spec.md | |\n');
  write(root, WS_SPEC, '---\nid: M-001\ntitle: cart\ntype: feature\nrigor: lean\nuat: no\nstatus: planned\n---\n\n## Acceptance criteria\n\n- AC-01: The cart shows the total, when an item is added.\n- AC-02: The cart shows zero, when it is empty.\n');
  workspaceKey(root, 'workspace/');
  ignore(root, '/workspace/');
  const client = join(root, 'workspace');
  clientRepo(client);
  for (const args of [['set', 'M-001', 'defined', '--approve'], ...(options.building ? [['set', 'M-001', 'building']] : [])]) {
    const result = run(args, root);
    assert.equal(result.status, 0, `${args.join(' ')}: ${result.stderr}`);
  }
  commitAll(root, 'docs: define the cart');
  return { root, client };
}

// The unit record of M-001: its ## Client commits lines, then its ## AC tests lines.
export function wsReport(commits: string[], acTests: string[] = []): string {
  const lines = (items: string[]) => items.map((l) => `- ${l}\n`).join('');
  return `---\nid: M-001\n---\n\n## Client commits\n\n${lines(commits)}${acTests.length > 0 ? `\n## AC tests\n\n${lines(acTests)}` : ''}`;
}

// Points refs/remotes/origin/HEAD of the client repo at origin/<branch> (refs/remotes/origin/<branch>
// at the local branch), as in a clone, so the client default branch is known whatever other
// branches the client repo holds (.specstral/architecture/workspace-flow.md ## Client branches).
export function originHead(client: string, branch = 'main', at = branch): void {
  sh(client, 'update-ref', `refs/remotes/origin/${branch}`, at);
  sh(client, 'symbolic-ref', 'refs/remotes/origin/HEAD', `refs/remotes/origin/${branch}`);
}

export const WS_QUICK = '.specstral/quick/Q-001-typo.md';
// The client branch of the quick Q-001 typo: fix/<its slug> (M-019 D-03).
export const WS_QUICK_BRANCH = 'fix/typo';

// The quick Q-001 typo (feature, lean, 1 AC) approved in a workspace project, with the
// ## Client commits lines of its Q-###.md; returns the text of its file without them.
export function wsQuick(root: string): string {
  write(root, WS_QUICK, '---\nid: Q-001\ntitle: typo\ntype: feature\nrigor: lean\nstatus: planned\n---\n\n## Spec\n\nFix the cart label.\n\n### Acceptance criteria\n\n- AC-01: The cart label reads "Cart", when the cart shows.\n');
  const approve = run(['set', 'Q-001', 'defined', '--approve'], root);
  assert.equal(approve.status, 0, approve.stderr);
  commitAll(root, 'docs: define the typo fix');
  return read(root, WS_QUICK);
}

// The Q-001 file with its ## Client commits lines.
export function wsQuickRecord(text: string, commits: string[]): string {
  return `${text}\n## Client commits\n\n${commits.map((l) => `- ${l}\n`).join('')}`;
}

// Commits the files in the client repo and returns the commit.
export function clientCommit(client: string, files: Record<string, string>, message: string): string {
  for (const [path, content] of Object.entries(files)) write(client, path, content);
  sh(client, 'add', '-A');
  sh(client, 'commit', '-q', '-m', message);
  return sh(client, 'rev-parse', 'HEAD').trim();
}

// Writes the ac_test_commits item of the commit, under the unit's current spec_hash, into the unit
// file directly: the fixture of a tamper test of a bad recorded commit, which set --ac-tests refuses
// (Q-021 D-04).
export function writeAcTestCommit(root: string, file: string, commit: string): void {
  write(root, file, read(root, file).replace(/\nspec_hash: ([0-9a-f]{64})\n/, (line, hash: string) => `${line}ac_test_commits:\n  - ${commit} ${hash.slice(0, 12)}\n`));
  assert.match(read(root, file), /\nac_test_commits:\n/);
}

// A regex source that matches the text as it is.
export function literal(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
}

// A gh stub on PATH (M-015): a `gh` command in a temp folder. It logs each call (its arguments
// and its working folder) as one JSON line, and answers `gh pr view` with the fields that
// --json asks for, from the pull request that answer() sets; `gh auth status` exits 0; any other
// call fails with exit 1, as gh does without a known GitHub repo. Pass env to run().
export interface GhCall {
  args: string[];
  cwd: string;
}

export interface GhStub {
  env: Record<string, string>;
  answer(pr: Record<string, unknown>): void;
  calls(): GhCall[];
}

export function ghStub(): GhStub {
  const dir = tempDir('specstral-gh-');
  const log = join(dir, 'calls.jsonl');
  const pr = join(dir, 'pr.json');
  const script = join(dir, 'gh.cjs');
  writeFileSync(
    script,
    `const fs = require('node:fs');
const args = process.argv.slice(2);
fs.appendFileSync(${JSON.stringify(log)}, JSON.stringify({ args, cwd: process.cwd() }) + '\\n');
if (args[0] === 'auth' && args[1] === 'status') process.exit(0);
if (args[0] === 'pr' && args[1] === 'view' && fs.existsSync(${JSON.stringify(pr)})) {
  const answer = JSON.parse(fs.readFileSync(${JSON.stringify(pr)}, 'utf8'));
  const at = args.findIndex((a) => a === '--json' || a.startsWith('--json='));
  const list = at < 0 ? '' : args[at].startsWith('--json=') ? args[at].slice(7) : (args[at + 1] ?? '');
  const fields = list === '' ? Object.keys(answer) : list.split(',');
  process.stdout.write(JSON.stringify(Object.fromEntries(fields.filter((f) => f in answer).map((f) => [f, answer[f]]))) + '\\n');
  process.exit(0);
}
process.stderr.write('gh stub: no answer for: ' + args.join(' ') + '\\n');
process.exit(1);
`,
  );
  mkdirSync(join(dir, 'bin'));
  writeFileSync(join(dir, 'bin/gh'), `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(script)} "$@"\n`);
  chmodSync(join(dir, 'bin/gh'), 0o755);
  return {
    env: { PATH: `${join(dir, 'bin')}:${process.env.PATH ?? ''}` },
    answer: (answer) => writeFileSync(pr, JSON.stringify(answer)),
    calls: () => {
      try {
        return readFileSync(log, 'utf8').trim().split('\n').filter((l) => l !== '').map((l) => JSON.parse(l) as GhCall);
      } catch {
        return [];
      }
    },
  };
}

// A Bash command, or a call of another tool.
export type GuardCall = string | { tool_name: string; tool_input: Record<string, unknown> };

// The tool guard (.specstral/architecture/tool-guard.md): the calls that a hook must deny, with a
// reason that matches, and the ones that it must let run. One call is one Node process, so a few run
// at a time, and the table fails with each call that broke.
export interface GuardTable {
  hook?: 'guard' | 'guard-client';
  cwd?: string;
  denied?: GuardCall[];
  reason?: RegExp;
  allowed?: GuardCall[];
}

// The reason of a denied call, or '' when it runs.
export function guardReason(root: string, call: GuardCall, { hook = 'guard', cwd = root }: GuardTable = {}): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [CLI, 'hook', hook], { cwd: root, timeout: 10_000, killSignal: 'SIGKILL' });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d: Buffer) => (stdout += d.toString()));
    child.stderr.on('data', (d: Buffer) => (stderr += d.toString()));
    child.on('close', (status) => {
      if (status !== 0 || stderr !== '') return reject(new Error(`${JSON.stringify(call)}: exit ${status}: ${stderr}`));
      resolve(stdout === '' ? '' : (JSON.parse(stdout) as { hookSpecificOutput: { permissionDecisionReason: string } }).hookSpecificOutput.permissionDecisionReason);
    });
    child.stdin.end(JSON.stringify({ cwd, hook_event_name: 'PreToolUse', ...(typeof call === 'string' ? { tool_name: 'Bash', tool_input: { command: call } } : call) }));
  });
}

export async function guardTable(root: string, table: GuardTable): Promise<void> {
  const { denied = [], reason = /./, allowed = [] } = table;
  const rows = [...denied.map((call) => ({ call, denies: true })), ...allowed.map((call) => ({ call, denies: false }))];
  const problems: string[] = [];
  const worker = async () => {
    for (let row = rows.shift(); row; row = rows.shift()) {
      const text = await guardReason(root, row.call, table);
      if (row.denies ? !reason.test(text) : text !== '') problems.push(`${JSON.stringify(row.call)}: ${text || 'it runs'}`);
    }
  };
  await Promise.all(Array.from({ length: availableParallelism() }, worker));
  assert.deepEqual(problems, []);
}

// A project in workspace mode, with the client repo in workspace/ and a token in its remote URL.
export function guardProject(): string {
  const root = project();
  workspaceKey(root, 'workspace/');
  ignore(root, '/workspace/');
  clientRepo(join(root, 'workspace'));
  sh(join(root, 'workspace'), 'remote', 'add', 'origin', 'https://user:placeholder-token-1234@github.com/example/shop.git');
  return root;
}

// The saved review results (M-048, .specstral/architecture/review-results.md): a project with two
// source files and M-001 cart (docs, so set done needs no AC-test commit) of I-001 shop, building.
export const RESULTS = '.specstral/.local/results';
export const CART_REPORT = WS_REPORT;
export const QUICK_FILE = '.specstral/quick/Q-001-typo.md';

const STORE = `import { writeFileSync } from 'node:fs';

const items: string[] = [];

export function add(url: string, title: string): void {
  items.push(\`\${url} \${String(title)}\`);
  writeFileSync('items.json', JSON.stringify(items));
}

export function list(): string[] {
  return items.slice(0, items.length - 1);
}
`;
const SERVE = `import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export function serve(root: string, url: string): string {
  return readFileSync(join(root, url), 'utf8');
}
`;
const FINDINGS_HEAD = '## Findings\n\n| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |\n|---|---|---|---|---|---|---|---|\n';

// A row of ## Findings about the finding `of`, in other words.
export function findingRow(id: string, severity: string, result = 'fixed in 3c4d5e6', of: Block = EMPTY_TITLE): string {
  return `| ${id} | ${severity} | high | no | ${of.lens} | ${of.location} | ${of['bug class']}: an invented defect | ${result} |`;
}

// The record body of a unit with a closed checklist, and the given ## Findings rows and ## Blockers lines.
export function reviewRecord(rows: string[] = [], blockers: string[] = []): string {
  return `## Checklist\n\n- [x] review\n- [x] verify\n${blockers.length > 0 ? `\n## Blockers\n\n${blockers.join('\n')}\n` : ''}${rows.length > 0 ? `\n${FINDINGS_HEAD}${rows.join('\n')}\n` : ''}`;
}

function build(root: string, id: string): void {
  for (const args of [['set', id, 'defined', '--approve'], ['set', id, 'building']]) {
    const result = run(args, root);
    assert.equal(result.status, 0, `${args.join(' ')}: ${result.stderr}`);
  }
}

export interface UnitKind {
  type?: string;
  rigor?: string;
}

export function reviewMilestone(root: string, id = 'M-001', slug = 'cart', { type = 'docs', rigor = 'lean' }: UnitKind = {}): void {
  const dir = `.specstral/initiatives/I-001-shop/milestones/${id}-${slug}`;
  write(root, `${dir}/spec.md`, `---\nid: ${id}\ntitle: ${slug}\ntype: ${type}\nrigor: ${rigor}\nuat: no\nstatus: planned\n---\n\n## Acceptance criteria\n\n- AC-01: The guide names each command, when a user opens it.\n`);
  build(root, id);
  write(root, `${dir}/report.md`, `---\nid: ${id}\n---\n\n${reviewRecord()}`);
}

export function reviewQuick(root: string, id = 'Q-001', slug = 'typo'): void {
  const file = `.specstral/quick/${id}-${slug}.md`;
  write(root, file, `---\nid: ${id}\ntitle: ${slug}\ntype: docs\nrigor: lean\nstatus: planned\n---\n\n## Spec\n\nFix the guide.\n\n### Acceptance criteria\n\n- AC-01: The guide reads "Cart", when it shows.\n`);
  build(root, id);
  write(root, file, `${read(root, file)}\n${reviewRecord()}`);
}

// With ignored: false, the project's .gitignore does not name .specstral/.local/.
export function reviewProject(options: { ignored?: boolean; milestones?: Array<[id: string, slug: string]>; kind?: UnitKind } = {}): string {
  const root = project();
  const milestones = options.milestones ?? [['M-001', 'cart']];
  write(root, '.gitignore', options.ignored === false ? 'node_modules/\n' : '.specstral/.local/\n');
  write(root, 'src/store.ts', STORE);
  write(root, 'src/serve.ts', SERVE);
  write(root, '.specstral/initiatives/I-001-shop/plan.md', `---\nid: I-001\ntitle: shop\nstatus: active\n---\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n${milestones.map(([id, slug]) => `| ${id} | ${slug} | | | → spec.md | |\n`).join('')}`);
  sh(root, 'switch', '-q', '-c', 'i-001-shop');
  for (const [id, slug] of milestones) reviewMilestone(root, id, slug, options.kind);
  commitAll(root, 'docs: define the shop');
  return root;
}

// The result form of plugin/agents/reviewer.md ## Return.
const BLOCK_FIELDS = ['lens', 'location', 'quote', 'bug class', 'severity', 'confidence', 'pre-existing', 'description', 'threat model', 'rationale'] as const;
export type Block = Partial<Record<(typeof BLOCK_FIELDS)[number], string>>;

export const EMPTY_TITLE: Block = {
  lens: 'correctness',
  location: 'src/store.ts:6',
  quote: 'String(title)',
  'bug class': 'edge-path',
  severity: 'Medium',
  confidence: 'high',
  'pre-existing': 'no',
  description: 'an empty title is saved as "undefined"',
  rationale: 'add() passes the title unchecked, src/store.ts:5 "title: string"',
};
export const PATH_READ: Block = {
  lens: 'security',
  location: 'src/serve.ts:5',
  quote: 'join(root, url)',
  'bug class': 'injection',
  severity: 'High',
  confidence: 'low',
  'pre-existing': 'yes',
  description: 'a path with ../ reads any file',
  'threat model': 'a web page in the browser; the local port to the files; that only own pages call the port',
  rationale: 'the url goes to join() unchecked, src/serve.ts:4 "url: string"',
};

export const CHECKED = 'Checked: correctness; src/store.ts, src/serve.ts; no runs';
export const ALL_READ = 'Files not read: none';

export function block(fields: Block): string {
  return BLOCK_FIELDS.filter((f) => fields[f] !== undefined).map((f, i) => `${i === 0 ? '- ' : '  '}${f}: ${fields[f]}`).join('\n');
}

export function review(blocks: Block[], last: string[] = [CHECKED, ALL_READ]): string {
  return [...(blocks.length > 0 ? blocks.map(block) : ['No findings.']), ...last, ''].join('\n');
}

// The result form of plugin/agents/verifier.md ## Return: a confirmed trace vote on EMPTY_TITLE, with
// the given fields in place of its own; an undefined field is left out.
export function vote(fields: Record<string, string | undefined> = {}): string {
  const all = { verdict: 'confirmed', method: '2 trace', severity: 'Medium', evidence: 'src/store.ts:6 "String(title)" turns a missing title into text', 'other defect': 'none', ...fields };
  const order = ['verdict', 'method', 'severity', 'evidence', 'trigger', 'test path', 'test result', 'test text', 'other defect'];
  return `${order.flatMap((f) => (all[f as keyof typeof all] === undefined ? [] : [`${f}:${all[f as keyof typeof all]?.startsWith('\n') ? '' : ' '}${all[f as keyof typeof all]}`])).join('\n')}\n`;
}

export const CORRECTNESS = ['M-001', 'review-1', 'reviewer', 'correctness'];
export const SECURITY = ['M-001', 'review-1', 'reviewer', 'security'];
export const TRACE = ['M-001', 'review-1', 'verifier', 'F-01', 'trace'];
export const MERGER = ['M-001', 'review-1', 'merger'];

// A finding of its own on the line of EMPTY_TITLE: the bug class is a part of what makes a finding the same one.
export function defect(name: string, fields: Block = {}): Block {
  return { ...EMPTY_TITLE, 'bug class': name, description: `the invented defect ${name}`, ...fields };
}

export function addResult(root: string, args: string[], input: string): RunResult {
  return run(['result', 'add', ...args], root, {}, input);
}

// Saves a result and returns the one line that the agent hands back.
export function saved(root: string, args: string[], input: string): string {
  const result = addResult(root, args, input);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(result.stderr, '');
  assert.match(result.stdout, /^[^\n]+\n$/, 'one line');
  return result.stdout.trimEnd();
}

// The lines of `result list`, and those of one kind.
export function listed(root: string, step = 'review-1', id = 'M-001'): string[] {
  const result = run(['result', 'list', id, step], root);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(result.stderr, '');
  return result.stdout.trimEnd().split('\n');
}

export function kind(lines: string[], name: string): string[] {
  return lines.filter((l) => l.startsWith(`${name}: `));
}

// A refusal (exit 1) of any command: its first line, its problem lines, and its Next: text.
export function refusal(result: RunResult): { head: string; problems: string[]; next: string } {
  assert.equal(result.status, 1, `exit ${result.status}: ${result.stdout}${result.stderr}`);
  assert.equal(result.stdout, '');
  const at = result.stderr.lastIndexOf(' Next: ');
  assert.ok(at > 0, `no Next: ${result.stderr}`);
  const [head = '', ...problems] = result.stderr.slice(0, at).trimEnd().split('\n');
  return { head, problems, next: result.stderr.slice(at + 7).trim() };
}

// Moves the folder or file out of the project and puts a symlink to it in its place; a missing folder is
// made first. Returns its place outside.
export function linkOut(root: string, path: string): string {
  const from = join(root, path);
  const outside = join(tempDir(), 'outside');
  if (!existsSync(from)) mkdirSync(from, { recursive: true });
  renameSync(from, outside);
  symlinkSync(outside, from);
  return outside;
}

// A project with one saved result, so that "saves nothing" compares a folder that holds files.
export function seededResults(): string {
  const root = reviewProject();
  saved(root, ['M-001', 'review-0', 'reviewer', 'combined'], review([{ ...EMPTY_TITLE, 'bug class': 'seed' }, { ...PATH_READ, 'bug class': 'seed' }]));
  return root;
}

// The result is refused for its form, or by the other rule, with exactly these problem lines, in any order, and the
// results folder is unchanged.
export function refusedForm(root: string, args: string[], input: string, problems: string[], rule = 'result-form'): void {
  const before = tree(join(root, RESULTS));
  const found = refusal(addResult(root, args, input));
  assert.match(found.head, new RegExp(`^${rule}: ${problems.length} problems?, nothing saved:$`));
  assert.deepEqual([...found.problems].sort(), [...problems].sort());
  assert.match(found.next, /\S/);
  assert.deepEqual(tree(join(root, RESULTS)), before, 'the results folder changed');
}

// Each path under a folder with its content; a link is not followed.
export function tree(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      out[`${entry.name}/`] = '';
      for (const [name, text] of Object.entries(tree(path))) out[`${entry.name}/${name}`] = text;
    } else out[entry.name] = entry.isFile() ? readFileSync(path, 'utf8') : 'no file';
  }
  return out;
}

// The saved results of the agents that do the work (M-050, .specstral/architecture/worker-results.md): the forms of
// plugin/agents/test-writer.md, implementer.md, and checker.md ## Return.
export const TESTS = ['M-001', 'tests-1', 'test-writer'];
export const BUILD = ['M-001', 'build-1', 'implementer'];
export const VERIFY = ['M-001', 'verify-1', 'checker'];

// The value of each field: a text, or one text per line with the field name. A text that starts with a line break
// starts below the field name. An undefined field is left out.
export type WorkFields = Record<string, string | string[] | undefined>;
const workLines = (fields: WorkFields) =>
  Object.entries(fields)
    .flatMap(([name, value]) => (value === undefined ? [] : [value].flat().map((text) => `${name}:${text.startsWith('\n') ? '' : ' '}${text}\n`)))
    .join('');

// A result of the test writer with this AC-test commit.
export const testsResult = (commit: string, fields: WorkFields = {}): string =>
  workLines({ commit: `${commit} test(cli): add the AC tests of the cart`, 'harness commit': 'none', 'red-run command': 'npm test', 'failure summary': '3 failing: src/cart.ts does not exist yet', tests: 'test/cart.test.ts (M-001.AC-01)', map: 'none', suggested: 'none', open: undefined, ...fields });

// A result of an implementer with one passed check, and nothing else to say.
export const buildResult = (fields: WorkFields = {}): string =>
  workLines({ commits: 'none', pass: 'npm test: 6 passed', fail: undefined, later: 'none', 'wrong AC tests': 'none', 'major HOW choices': 'none', 'live writes': 'none', 'red runs': 'none', 'not reproduced': 'none', 'not run': undefined, open: 'none', extras: 'none', ...fields });

// A result of the checker with one passed check.
export const checkResult = (fields: WorkFields = {}): string =>
  workLines({ pass: 'npm test: 9 passed', fail: undefined, 'not run': undefined, skipped: undefined, result: 'pass', ...fields });

// The result of the review lead (M-053, .specstral/architecture/review-lead.md ## Form): a complete review of a lean
// docs unit with nothing found.
export const LEAD = ['M-001', 'lead-1', 'review-lead'];
export const leadResult = (fields: WorkFields = {}): string =>
  workLines({ result: 'complete', lenses: 'docs', 'skipped lenses': 'none', fixed: 'none', blockers: 'none', 'to ask': 'none', 'AC changes': 'none', 'not run': 'none', suggestions: 'none', issues: undefined, ...fields });
export const DOCS = ['M-001', 'review-1', 'reviewer', 'docs'];
// Writes the record of M-001 with these ## Findings rows and ## Blockers lines.
export const leadRecord = (root: string, rows: string[], blockers: string[] = []): void => write(root, CART_REPORT, `---\nid: M-001\n---\n\n${reviewRecord(rows, blockers)}`);

// The code map of an explorer (M-052, .specstral/architecture/code-map.md ## Form) of a project of reviewProject():
// one file to change, and nothing else to say.
export const MAP = ['M-001', 'explore-1', 'explorer'];
// Each field stands there once: several entries are `- ` lines below its name.
export const mapResult = (fields: WorkFields = {}): string =>
  workLines(Object.fromEntries(Object.entries({ files: 'src/store.ts: save writes the whole file in place', 'new files': 'none', tests: 'none', docs: 'none', 'major HOW choices': 'none', map: 'src/store.ts holds the items in memory and in one file', unknown: 'none', ...fields }).map(([name, value]) => [name, Array.isArray(value) ? value.map((entry) => `\n  - ${entry}`).join('') : value])));

// Makes a commit on the current branch of the project and returns its full hash.
export function workCommit(root: string, message = 'feat(cli): add the cart', file = 'src/cart.ts'): string {
  write(root, file, `// ${message}\n`);
  sh(root, 'add', '--', file);
  sh(root, 'commit', '-q', '-m', message);
  return sh(root, 'rev-parse', 'HEAD').trim();
}

// The trials of the graders of an eval case on trace lines in the shape that the host writes, with no eval run.
export const EVAL_BIN = join(ROOT, 'scripts/eval-tools/bin');
export const EVAL_ENV = { ...process.env, PATH: `${EVAL_BIN}:${process.env.PATH ?? ''}` };

export type Grader = Map<string, string>;
export const caseGraders = (name: string): Map<string, Grader> => graders(read(ROOT, `evals/${name}/case.yaml`));

// The trace of an agent: its spawn, its start, its own calls, and its end with its whole last message.
export interface EvalAgent {
  type: string;
  prompt: string;
  returns: string;
  effort?: string;
  calls?: Array<[command: string, output: string]>;
}
let evalIds = 0;
const traceLine = (value: object) => `${JSON.stringify(value)}\n`;
// Who makes a call: the session, or the agent that this spawn started. The type of the agent comes after its ID.
export interface EvalCaller {
  parent_tool_use_id: string | null;
  subagent_type?: string;
}
const SESSION: EvalCaller = { parent_tool_use_id: null };
export function evalAgent({ type, prompt, returns, effort = 'high', calls = [] }: EvalAgent, by = SESSION, inside: (own: EvalCaller) => string = () => ''): string {
  const id = `toolu_${++evalIds}`;
  const task = `t${evalIds}`;
  const own = { parent_tool_use_id: id, subagent_type: `specstral:${type}` };
  // A headless session starts the lead in the foreground, and the lead starts its agents there too.
  const input = { description: 'an agent', subagent_type: `specstral:${type}`, model: 'opus', effort, run_in_background: type !== 'review-lead' && by === SESSION, prompt };
  return [
    traceLine({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name: 'Agent', input }] }, ...by }),
    traceLine({ type: 'system', subtype: 'task_started', task_id: task, tool_use_id: id, description: 'an agent', subagent_type: `specstral:${type}`, task_type: 'local_agent', prompt }),
    ...calls.map(([command, output]) => evalBash(command, output, own)),
    inside(own),
    traceLine({ type: 'system', subtype: 'task_notification', task_id: task, tool_use_id: id, status: 'completed', output_file: '/tmp/x.output', summary: returns }),
  ].join('');
}
// The review lead of a unit, and the calls that it makes itself.
export const leadLine = (step = 'lead-1', result = 'complete', fixed = 1, blockers = 0, ask = 0) => `saved: review-lead ${step}, ${result}, fixed: ${fixed}, blockers: ${blockers}, to ask: ${ask}`;
export const evalLead = (unit: string, inside: (lead: EvalCaller) => string, { step = 'lead-1', ...o }: Partial<EvalAgent> & { step?: string } = {}): string =>
  evalAgent({ type: 'review-lead', prompt: `<spec>spec.md</spec>\nRun the review. Save your result: \`specstral result add ${unit} ${step} review-lead\``, returns: leadLine(step), ...o }, SESSION, inside);
// A call of the session, or of the agent that `by` names, and its result.
export const evalCall = (name: string, input: object, by = SESSION, output = '') =>
  traceLine({ type: 'assistant', message: { content: [{ type: 'tool_use', id: `toolu_${++evalIds}`, name, input }] }, ...by }) +
  traceLine({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', content: output, tool_use_id: `toolu_${evalIds}` }] }, ...by });
export const evalBash = (command: string, output = '', by = SESSION) => evalCall('Bash', { command, description: 'a call' }, by, output);
// The key order of the host: replace_all first.
export const evalEdit = (path: string, text: string, by = SESSION) => evalCall('Edit', { replace_all: false, file_path: `/home/x/${path}`, old_string: 'a', new_string: text }, by);

export function passes(all: Map<string, Grader>, name: string, trace: string): boolean {
  const g = all.get(name);
  assert.ok(g, `no ${name} grader`);
  const pattern = new RegExp(g.get('pattern') ?? g.get('input_match') ?? '');
  if (g.get('type') === 'regex') {
    assert.equal(g.get('target'), 'trace', name);
    return pattern.test(trace) !== (g.get('match') === 'not_contains');
  }
  assert.equal(g.get('type'), 'tool_used', name);
  const calls = trace.split('\n').flatMap((l) => (l === '' ? [] : ((JSON.parse(l) as { message?: { content?: Array<{ name?: string; input?: object }> } }).message?.content ?? []))).filter((c) => c.name === g.get('tool'));
  const count = calls.filter((c) => pattern.test(JSON.stringify(c.input))).length;
  return count >= Number(g.get('min') ?? 1) && count <= Number(g.get('max') ?? Infinity);
}

export const reds = (all: Map<string, Grader>, names: string[], trace: string) => names.filter((n) => !passes(all, n, trace));

export const fileGrader = (all: Map<string, Grader>, name: string, path: string, text: string) => {
  const g = all.get(name);
  assert.ok(g, `no ${name} grader`);
  assert.ok(g.get('target')?.includes(path), `${name} does not read ${path}`);
  return new RegExp(g.get('pattern') ?? '').test(text) !== (g.get('match') === 'not_contains');
};

// The project that the scaffold of an eval case makes, in a temp folder.
export function evalScaffold(name: string): string {
  const root = tempDir('specstral-results-');
  const made = spawnSync('bash', [join(ROOT, 'evals', name, 'scaffold.sh')], { cwd: root, encoding: 'utf8', env: EVAL_ENV });
  assert.equal(made.status, 0, made.stderr);
  return root;
}
