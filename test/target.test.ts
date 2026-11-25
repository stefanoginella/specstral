import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { run, project, write, sh, commitAll, clientRepo, workspaceKey, ignore, literal, ghStub, BROKEN_WORKSPACES, type RunResult } from './helpers.ts';

// `specstral target [<arg>]` (M-015, .specstral/architecture/adhoc-review.md ## Targets and ## Verb output):
// it resolves the target of an ad-hoc review to one fact per line, or refuses with exit 1.

const LIMIT = 200_000;

// A number as the verb may print it: with or without thousands separators.
function num(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',?');
}

// Today's date as the report name holds it: the local or the UTC date.
function today(): string[] {
  const now = new Date();
  const local = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return [...new Set([local, now.toISOString().slice(0, 10)])];
}

function target(root: string, args: string[], env: Record<string, string> = {}): RunResult {
  return run(['target', ...args], root, env);
}

function values(stdout: string, key: string): string[] {
  return stdout
    .split('\n')
    .filter((line) => line.startsWith(`${key}: `))
    .map((line) => line.slice(key.length + 2));
}

function commit(dir: string, path: string, content: string, message: string): string {
  write(dir, path, content);
  sh(dir, 'add', '-A');
  sh(dir, 'commit', '-q', '-m', message);
  return rev(dir, 'HEAD');
}

function rev(dir: string, name: string): string {
  return sh(dir, 'rev-parse', `${name}^{commit}`).trim();
}

// The chars of the head version of each file, read from the repo that holds it (prefix: the
// workspace path of a client-repo file).
function chars(dir: string, head: string, files: string[], prefix = ''): number {
  return files.reduce((sum, f) => sum + sh(dir, 'show', `${head}:${f.slice(prefix.length)}`).length, 0);
}

interface Resolved {
  target: string;
  repo: string;
  base?: string;
  head: string;
  rigor?: string;
  intent: string;
  files: string[];
  size: number;
  uncommitted?: number;
  slug?: string;
  // The D-25 lines (M-015): checked when set, in any order.
  skipped?: string[];
  secret?: string[];
  link?: string[];
}

// The full output of a resolved target: each fact line once, the absent lines absent, and the files.
// Returns the report path.
function resolved(result: RunResult, want: Resolved): string {
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const out = result.stdout;
  assert.deepEqual(values(out, 'target'), [want.target], out);
  assert.deepEqual(values(out, 'repo'), [want.repo], out);
  assert.deepEqual(values(out, 'base'), want.base === undefined ? [] : [want.base], out);
  assert.deepEqual(values(out, 'head'), [want.head], out);
  assert.deepEqual(values(out, 'rigor'), want.rigor === undefined ? [] : [want.rigor], out);
  assert.deepEqual(values(out, 'intent'), [want.intent], out);
  const size = values(out, 'size');
  assert.equal(size.length, 1, out);
  assert.match(size[0] ?? '', new RegExp(`^${want.files.length} files, ${num(want.size)} chars$`), out);
  assert.deepEqual(values(out, 'uncommitted'), want.uncommitted === undefined ? [] : [`${want.uncommitted} files`], out);
  assert.deepEqual(values(out, 'file').sort(), [...want.files].sort(), out);
  for (const key of ['skipped', 'secret', 'link'] as const) {
    const lines = want[key];
    if (lines !== undefined) assert.deepEqual(values(out, key).sort(), [...lines].sort(), `${key}: lines\n${out}`);
  }
  const report = values(out, 'report');
  assert.equal(report.length, 1, out);
  const slug = want.slug === undefined ? '[a-z0-9-]{1,50}' : literal(want.slug);
  assert.match(report[0] ?? '', new RegExp(`^\\.specstral/\\.local/reviews/(?:${today().join('|')})-${slug}\\.md$`), out);
  return report[0] ?? '';
}

// A refusal: exit 1, a refused: line with its cause, and a Next: action. Returns the whole output.
function refused(result: RunResult): string {
  const out = result.stdout + result.stderr;
  assert.equal(result.status, 1, out);
  assert.match(out, /^refused: \S/m, out);
  assert.match(out, /Next: \S/, out);
  return out;
}

// The one line of a refusal that starts with the key (refused or Next), without the key.
function lineOf(out: string, key: 'refused' | 'Next'): string {
  const lines = out.split('\n').filter((line) => line.startsWith(`${key}: `));
  assert.equal(lines.length, 1, `one ${key}: line\n${out}`);
  return lines[0]!.slice(key.length + 2);
}

// The root repo: main with src/list.ts and src/util.ts; feature-x branches off it with 2 commits
// (a change of src/list.ts, then the new src/tags.ts); then main moves on (docs/notes.md), so the
// merge-base is not the tip of main. .specstral/.local/ is ignored, as setup writes it.
function rootRepo() {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/util.ts', 'export const twice = (n: number) => n * 2;\n');
  const fork = commit(root, 'src/list.ts', 'export const list = (items: string[]) => items.join("\\n");\n', 'feat: add list');
  sh(root, 'switch', '-q', '-c', 'feature-x');
  const first = commit(root, 'src/list.ts', 'export const list = (items: string[]) => items.reverse().join("\\n");\n', 'feat: list newest first');
  const tip = commit(root, 'src/tags.ts', 'export const tags = (t: string[]) => t.map((x) => `#${x}`).join(" ");\n', 'feat: add tags');
  sh(root, 'switch', '-q', 'main');
  const main = commit(root, 'docs/notes.md', '# Notes\n\nThe list prints one item per line.\n', 'docs: add notes');
  return { root, fork, first, tip, main };
}

const SPEC = '.specstral/initiatives/I-001-shop/milestones/M-001-cart/spec.md';
const HASH = 'a'.repeat(64);

function milestone(root: string, id: string, slug: string, status: string, rigor: string, hash: boolean): string {
  const path = `.specstral/initiatives/I-001-shop/milestones/${id}-${slug}/spec.md`;
  write(root, path, `---\nid: ${id}\ntitle: ${slug}\ntype: feature\nrigor: ${rigor}\nuat: no\nstatus: ${status}\n${hash ? `spec_hash: ${HASH}\n` : ''}---\n\n## Goal\n\nThe ${slug}.\n`);
  return path;
}

// The unit M-001 (strict, approved) in the root: a commit with Refs: M-001, one without a trailer,
// one with Refs: M-001.AC-02, then one that names M-001 only in its text and one of M-002.
function unitRepo() {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, '.specstral/initiatives/I-001-shop/plan.md', '---\nid: I-001\ntitle: shop\nstatus: active\n---\n');
  milestone(root, 'M-001', 'cart', 'done', 'strict', true);
  milestone(root, 'M-002', 'pay', 'done', 'lean', true);
  commitAll(root, 'docs: plan the shop');
  const before = rev(root, 'HEAD');
  commit(root, 'src/cart.ts', 'export const cart: string[] = [];\n', 'feat: add the cart\n\nRefs: M-001');
  commit(root, 'src/log.ts', 'export const log = (m: string) => console.log(m);\n', 'chore: add a log helper');
  const last = commit(root, 'src/cart.ts', 'export const cart: string[] = [];\nexport const add = (x: string) => cart.push(x);\n', 'feat: add to the cart\n\nRefs: M-001.AC-02');
  commit(root, 'docs/notes.md', 'M-001 is the cart.\n', 'docs: note that M-001 is the cart');
  commit(root, 'src/pay.ts', 'export const pay = () => 0;\n', 'feat: add pay\n\nRefs: M-002');
  return { root, before, last };
}

test('M-015.AC-02: a branch resolves from its merge-base with default_branch, with its changed files and their size', () => {
  const { root, fork, tip } = rootRepo();
  const files = ['src/list.ts', 'src/tags.ts'];
  resolved(target(root, ['feature-x']), {
    target: 'branch feature-x',
    repo: 'root',
    base: fork,
    head: tip,
    intent: 'commits',
    files,
    size: chars(root, tip, files),
    slug: 'branch-feature-x',
  });
});

test('M-015.AC-02: no argument resolves the current branch; the uncommitted and untracked files are counted and not reviewed', () => {
  const { root, fork, tip } = rootRepo();
  sh(root, 'switch', '-q', 'feature-x');
  write(root, 'src/list.ts', 'export const list = () => "uncommitted";\n');
  write(root, 'scratch.txt', 'untracked\n');
  const files = ['src/list.ts', 'src/tags.ts'];
  resolved(target(root, []), {
    target: 'branch feature-x',
    repo: 'root',
    base: fork,
    head: tip,
    intent: 'commits',
    files,
    size: chars(root, tip, files),
    uncommitted: 2,
    slug: 'branch-feature-x',
  });
});

test('M-015.AC-02: a commit resolves from its parent to itself', () => {
  const { root, first, tip } = rootRepo();
  resolved(target(root, [tip]), {
    target: `commit ${tip}`,
    repo: 'root',
    base: first,
    head: tip,
    intent: 'commits',
    files: ['src/tags.ts'],
    size: chars(root, tip, ['src/tags.ts']),
  });
});

test('M-015.AC-02: an A..B range resolves from A to B', () => {
  const { root, fork, first } = rootRepo();
  resolved(target(root, [`${fork}..${first}`]), {
    target: `range ${fork}..${first}`,
    repo: 'root',
    base: fork,
    head: first,
    intent: 'commits',
    files: ['src/list.ts'],
    size: chars(root, first, ['src/list.ts']),
  });
});

test('M-015.AC-02: a path resolves to the files under it that git tracks or does not ignore, as they are, with no base', () => {
  const { root } = rootRepo();
  write(root, '.gitignore', '.specstral/.local/\n*.tmp\n');
  commitAll(root, 'chore: ignore temp files');
  const head = rev(root, 'HEAD');
  write(root, 'src/util.ts', 'export const twice = (n: number) => n + n;\n');
  write(root, 'src/new.ts', 'export const fresh = true;\n');
  write(root, 'src/cache.tmp', 'ignored\n');
  const files = ['src/list.ts', 'src/new.ts', 'src/util.ts'];
  const size = files.reduce((sum, f) => sum + readFileSync(join(root, f), 'utf8').length, 0);
  resolved(target(root, ['src']), { target: 'path src', repo: 'root', head, intent: 'none', files, size, slug: 'path-src' });
});

test('M-015.AC-02: a unit ID resolves from the parent of its first Refs commit to its last one, with the rigor of its spec', () => {
  const { root, before, last } = unitRepo();
  const files = ['src/cart.ts', 'src/log.ts'];
  resolved(target(root, ['M-001']), {
    target: 'unit M-001',
    repo: 'root',
    base: before,
    head: last,
    rigor: 'strict (spec)',
    intent: `spec ${SPEC}`,
    files,
    size: chars(root, last, files),
    slug: 'm-001',
  });
});

test('M-015.AC-02: a quick ID resolves from its Refs commits, with the rigor and the spec of its quick file', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  const quick = '.specstral/quick/Q-002-fix-list.md';
  write(root, quick, `---\nid: Q-002\ntitle: fix list\ntype: feature\nrigor: lean\nstatus: done\nspec_hash: ${HASH}\n---\n\n## Spec\n\nFix the list.\n`);
  commitAll(root, 'docs: define the list fix');
  const before = rev(root, 'HEAD');
  const head = commit(root, 'src/list.ts', 'export const list = () => [];\n', 'fix: list an empty file\n\nRefs: Q-002.AC-01');
  resolved(target(root, ['Q-002']), {
    target: 'unit Q-002',
    repo: 'root',
    base: before,
    head,
    rigor: 'lean (spec)',
    intent: `spec ${quick}`,
    files: ['src/list.ts'],
    size: chars(root, head, ['src/list.ts']),
    slug: 'q-002',
  });
});

// A root repo with feature-x as a GitHub PR #7 of o/r: origin is the user's fork, upstream the
// PR's repo. The PR's base commit is the tip of main, which moved after feature-x branched.
function prRepo() {
  const repo = rootRepo();
  sh(repo.root, 'remote', 'add', 'origin', 'https://github.com/me/fork.git');
  sh(repo.root, 'remote', 'add', 'upstream', 'git@github.com:o/r.git');
  const gh = ghStub();
  gh.answer({
    number: 7,
    baseRefOid: repo.main,
    headRefOid: repo.tip,
    baseRefName: 'main',
    headRefName: 'feature-x',
    state: 'OPEN',
    title: 'Add tags',
    body: 'Adds tags to the list.',
    url: 'https://github.com/o/r/pull/7',
  });
  return { ...repo, gh };
}

// The repo that a gh call names with -R or --repo.
function ghRepo(call: { args: string[] }): string | undefined {
  const { args } = call;
  for (let i = 0; i < args.length; i++) {
    const a = args[i] ?? '';
    if (a === '-R' || a === '--repo') return args[i + 1];
    if (a.startsWith('--repo=')) return a.slice(7);
  }
  return undefined;
}

function prViews(gh: ReturnType<typeof ghStub>) {
  return gh.calls().filter((c) => c.args[0] === 'pr' && c.args[1] === 'view');
}

test('M-015.AC-02: #<n> resolves the PR through gh with -R of the GitHub remote in gh order, from the merge-base of its base and head commits', () => {
  const { root, fork, tip, gh } = prRepo();
  const files = ['src/list.ts', 'src/tags.ts'];
  const result = target(root, ['#7'], gh.env);
  assert.match(values(result.stdout, 'target')[0] ?? '', /^pr #?7$/, result.stdout + result.stderr);
  resolved(result, {
    target: values(result.stdout, 'target')[0] ?? '',
    repo: 'root',
    base: fork,
    head: tip,
    intent: 'pr',
    files,
    size: chars(root, tip, files),
    slug: 'pr-7',
  });
  const views = prViews(gh);
  assert.equal(views.length, 1, JSON.stringify(gh.calls()));
  assert.ok(views[0]?.args.includes('7'), JSON.stringify(views));
  assert.equal(ghRepo(views[0]!), 'o/r', 'upstream comes before origin in gh order');
  assert.equal(gh.calls().some((c) => c.args[0] === 'repo'), false, 'no gh repo set-default');
});

test('M-015.AC-02: a PR URL names its repo for gh, whatever the remotes are', () => {
  const { root, fork, tip, gh } = prRepo();
  sh(root, 'remote', 'remove', 'upstream');
  const files = ['src/list.ts', 'src/tags.ts'];
  const out = target(root, ['https://github.com/o/r/pull/7'], gh.env);
  assert.match(values(out.stdout, 'target')[0] ?? '', /^pr \S*7$/, out.stdout + out.stderr);
  resolved(out, { target: values(out.stdout, 'target')[0] ?? '', repo: 'root', base: fork, head: tip, intent: 'pr', files, size: chars(root, tip, files), slug: 'pr-7' });
  const views = prViews(gh);
  assert.equal(views.length, 1, JSON.stringify(gh.calls()));
  assert.equal(ghRepo(views[0]!), 'o/r');
});

test('M-015.AC-02: a kind prefix resolves a name that is both a path and a branch', () => {
  const { root, fork, main } = rootRepo();
  sh(root, 'branch', 'src', 'feature-x');
  const tip = rev(root, 'feature-x');
  const files = ['src/list.ts', 'src/tags.ts'];
  resolved(target(root, ['branch:src']), { target: 'branch src', repo: 'root', base: fork, head: tip, intent: 'commits', files, size: chars(root, tip, files) });
  const paths = ['src/list.ts', 'src/util.ts'];
  resolved(target(root, ['path:src']), { target: 'path src', repo: 'root', head: main, intent: 'none', files: paths, size: chars(root, main, paths), slug: 'path-src' });
});

test('M-015.AC-01: the report path is the next free name: -2, then -3, on a same-day rerun', () => {
  const { root } = rootRepo();
  const first = values(target(root, ['feature-x']).stdout, 'report')[0] ?? '';
  assert.match(first, /^\.specstral\/\.local\/reviews\/\d{4}-\d{2}-\d{2}-branch-feature-x\.md$/);
  write(root, first, '# Review\n');
  const second = first.replace(/\.md$/, '-2.md');
  assert.deepEqual(values(target(root, ['feature-x']).stdout, 'report'), [second]);
  write(root, second, '# Review\n');
  assert.deepEqual(values(target(root, ['feature-x']).stdout, 'report'), [first.replace(/\.md$/, '-3.md')]);
});

test('M-015.AC-03: a name that matches no form is refused with the name and the forms it is not', () => {
  const { root } = rootRepo();
  const cause = lineOf(refused(target(root, ['no-such-thing'])), 'refused');
  assert.match(cause, /\bno-such-thing\b/);
  for (const form of [/\bunit\b/i, /\bPR\b/, /\bpath\b/i, /\bbranch\b/i, /\bcommit\b/i]) assert.match(cause, form, cause);
});

test('M-015.AC-03: a name that is both a folder and a branch is refused with one match: line per form and the kind prefixes', () => {
  const { root } = rootRepo();
  sh(root, 'branch', 'src', 'feature-x');
  const result = target(root, ['src']);
  const out = result.stdout + result.stderr;
  assert.equal(result.status, 1, out);
  assert.match(out, /^match: path src$/m);
  assert.match(out, /^match: branch src$/m);
  assert.match(out, /Next: [^\n]*path:src/);
  assert.match(out, /Next: [^\n]*branch:src/);
});

// Files of exactly n chars, split in two.
function bulk(root: string, dir: string, n: number): void {
  const half = Math.floor(n / 2);
  write(root, `${dir}/a.txt`, `${'a'.repeat(half - 1)}\n`);
  write(root, `${dir}/b.txt`, `${'b'.repeat(n - half - 1)}\n`);
}

test('M-015.AC-03: a path over 200,000 chars is refused with its size and the whole-repo mode; exactly 200,000 passes', () => {
  const { root } = rootRepo();
  bulk(root, 'big', LIMIT + 1);
  bulk(root, 'even', LIMIT);
  commitAll(root, 'chore: add data');
  const out = refused(target(root, ['big']));
  assert.match(lineOf(out, 'refused'), new RegExp(`\\b${num(LIMIT + 1)}\\b`), 'the size');
  assert.match(lineOf(out, 'Next'), /whole-repo/i);
  const head = rev(root, 'HEAD');
  resolved(target(root, ['even']), { target: 'path even', repo: 'root', head, intent: 'none', files: ['even/a.txt', 'even/b.txt'], size: LIMIT, slug: 'path-even' });
});

test('M-016.AC-08: a path over 200,000 chars is refused with a Next: line that names /specstral:review --baseline <path>', () => {
  const { root } = rootRepo();
  bulk(root, 'data/big', LIMIT + 1);
  commitAll(root, 'chore: add data');
  const next = lineOf(refused(target(root, ['data/big'])), 'Next');
  assert.ok(next.includes('/specstral:review --baseline data/big'), next);
});

test('M-015.AC-03: a branch whose changed files hold over 200,000 chars is refused with its size and a narrower range', () => {
  const { root } = rootRepo();
  sh(root, 'switch', '-q', '-c', 'huge');
  bulk(root, 'data', LIMIT + 1);
  commitAll(root, 'chore: add data');
  sh(root, 'switch', '-q', 'main');
  const out = refused(target(root, ['huge']));
  assert.match(lineOf(out, 'refused'), new RegExp(`\\b${num(LIMIT + 1)}\\b`), 'the size');
  assert.match(lineOf(out, 'Next'), /\.\.|\brange\b|\bpath\b/i, 'a narrower range or path');
});

test('M-015.AC-03: a PR with no GitHub remote is refused with that cause and the branch target, and gh is not called', () => {
  const { root, gh } = prRepo();
  sh(root, 'remote', 'remove', 'upstream');
  sh(root, 'remote', 'set-url', 'origin', 'https://gitlab.com/o/r.git');
  const out = refused(target(root, ['#7'], gh.env));
  const cause = lineOf(out, 'refused');
  assert.match(cause, /\bGitHub\b/, 'the cause: not on GitHub');
  assert.match(cause, /\bremote\b/i, 'the cause: the remote');
  assert.match(lineOf(out, 'Next'), /\bbranch\b/i);
  assert.deepEqual(gh.calls(), []);
});

test('M-015.AC-03: a unit with no approved spec, or with no commit with its trailer, is refused with that cause', () => {
  const root = project();
  write(root, '.specstral/initiatives/I-001-shop/plan.md', '---\nid: I-001\ntitle: shop\nstatus: active\n---\n');
  milestone(root, 'M-003', 'ship', 'planned', 'lean', false);
  milestone(root, 'M-004', 'track', 'defined', 'lean', true);
  commitAll(root, 'docs: plan the shop');
  commit(root, 'src/ship.ts', 'export const ship = 1;\n', 'feat: ship\n\nRefs: M-003');
  commit(root, 'src/track.ts', 'export const track = 1;\n', 'feat: track, as M-004 will need');
  const noSpec = lineOf(refused(target(root, ['M-003'])), 'refused');
  assert.match(noSpec, /\bM-003\b/);
  assert.match(noSpec, /\bapproved spec\b|\bspec_hash\b/i, 'the cause: no approved spec');
  assert.doesNotMatch(noSpec, /\bRefs\b|\btrailer\b/i, 'not the cause of a missing trailer commit');
  const noCommit = lineOf(refused(target(root, ['M-004'])), 'refused');
  assert.match(noCommit, /\bM-004\b/);
  assert.match(noCommit, /\bRefs\b|\btrailer\b/i, 'the cause: no commit with the trailer');
  assert.doesNotMatch(noCommit, /\bapprov|\bspec_hash\b/i, 'not the cause of an unapproved spec');
});

test('M-015.AC-03: a PR head commit that the root lacks is refused with the exact objects-only fetch command', () => {
  const { root, main, gh } = prRepo();
  gh.answer({ number: 7, baseRefOid: main, headRefOid: 'f'.repeat(40), baseRefName: 'main', headRefName: 'feature-x', state: 'OPEN', title: 'Add tags', body: '', url: 'https://github.com/o/r/pull/7' });
  const out = refused(target(root, ['#7'], gh.env));
  assert.ok(out.includes('git fetch --no-write-fetch-head --no-auto-maintenance --no-recurse-submodules upstream pull/7/head main'), out);
  assert.equal(existsSync(join(root, '.git/FETCH_HEAD')), false);
});

// Workspace mode (M-015 D-06): a root with the workspace: key and the ignored client repo in
// workspace/. The client: main with src/app.ts; feature-y branches off it (a change of src/app.ts,
// then src/avg.ts); then main moves on (README.md); origin is the client's GitHub repo. The root
// also has a branch feature-y, and the unit M-001 with one Refs commit.
function workspaceRepo() {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  workspaceKey(root, 'workspace/');
  write(root, '.specstral/initiatives/I-001-shop/plan.md', '---\nid: I-001\ntitle: shop\nstatus: active\n---\n');
  milestone(root, 'M-001', 'cart', 'done', 'strict', true);
  commitAll(root, 'docs: plan the shop');
  ignore(root, '/workspace/');
  const unitBase = rev(root, 'HEAD');
  const unitHead = commit(root, 'src/cart.ts', 'export const cart: string[] = [];\n', 'feat: add the cart\n\nRefs: M-001');
  sh(root, 'branch', 'feature-y');
  const client = join(root, 'workspace');
  clientRepo(client);
  const fork = rev(client, 'HEAD');
  sh(client, 'switch', '-q', '-c', 'feature-y');
  commit(client, 'src/app.ts', 'export const total = (a: number, b: number) => a + b + 0;\n', 'feat: keep totals whole');
  const tip = commit(client, 'src/avg.ts', 'export const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length + 1);\n', 'feat: add the average');
  sh(client, 'switch', '-q', 'main');
  const main = commit(client, 'README.md', '# Client\n', 'docs: add the readme');
  sh(client, 'remote', 'add', 'origin', 'https://github.com/o/client.git');
  return { root, client, fork, tip, main, unitBase, unitHead };
}

interface Snapshot {
  status: string;
  refs: string;
  config: string;
  hooks: string[];
  gitEntries: string[];
  index: string;
  fetchHead: boolean;
}

function snapshot(client: string): Snapshot {
  return {
    status: sh(client, '--no-optional-locks', 'status', '--porcelain', '-uall', '--ignored'),
    refs: sh(client, 'for-each-ref', '--format=%(refname) %(objectname)'),
    config: readFileSync(join(client, '.git/config'), 'utf8'),
    hooks: readdirSync(join(client, '.git/hooks')).sort(),
    gitEntries: readdirSync(join(client, '.git')).sort(),
    index: readFileSync(join(client, '.git/index')).toString('base64'),
    fetchHead: existsSync(join(client, '.git/FETCH_HEAD')),
  };
}

// Runs the verb and checks that the client repo is the same after it (M-015.AC-04).
function clientTarget(root: string, client: string, args: string[], env: Record<string, string> = {}): RunResult {
  const before = snapshot(client);
  const result = target(root, args, env);
  assert.deepEqual(snapshot(client), before, `the client repo changed: specstral target ${args.join(' ')}`);
  return result;
}

const CLIENT_FILES = ['workspace/src/app.ts', 'workspace/src/avg.ts'];

test('M-015.AC-04: in workspace mode a branch that both repos have resolves in the client repo, which stays unchanged', () => {
  const { root, client, fork, tip } = workspaceRepo();
  resolved(clientTarget(root, client, ['feature-y']), {
    target: 'branch feature-y',
    repo: 'workspace',
    base: fork,
    head: tip,
    intent: 'commits',
    files: CLIENT_FILES,
    size: chars(client, tip, CLIENT_FILES, 'workspace/'),
    slug: 'branch-feature-y',
  });
});

test('M-015.AC-04: in workspace mode a commit and no argument resolve in the client repo', () => {
  const { root, client, tip } = workspaceRepo();
  const parent = rev(client, `${tip}~1`);
  resolved(clientTarget(root, client, [tip]), {
    target: `commit ${tip}`,
    repo: 'workspace',
    base: parent,
    head: tip,
    intent: 'commits',
    files: ['workspace/src/avg.ts'],
    size: chars(client, tip, ['workspace/src/avg.ts'], 'workspace/'),
  });
  sh(client, 'switch', '-q', 'feature-y');
  const fork = rev(client, 'main~1');
  resolved(clientTarget(root, client, []), {
    target: 'branch feature-y',
    repo: 'workspace',
    base: fork,
    head: tip,
    intent: 'commits',
    files: CLIENT_FILES,
    size: chars(client, tip, CLIENT_FILES, 'workspace/'),
    slug: 'branch-feature-y',
  });
});

test('M-015.AC-04: in workspace mode #<n> resolves through gh with -R of the client remote, run outside the client folder', () => {
  const { root, client, fork, tip, main } = workspaceRepo();
  const gh = ghStub();
  gh.answer({ number: 3, baseRefOid: main, headRefOid: tip, baseRefName: 'main', headRefName: 'feature-y', state: 'OPEN', title: 'Add the average', body: 'Adds avg.', url: 'https://github.com/o/client/pull/3' });
  const result = clientTarget(root, client, ['#3'], gh.env);
  assert.match(values(result.stdout, 'target')[0] ?? '', /^pr #?3$/, result.stdout + result.stderr);
  resolved(result, {
    target: values(result.stdout, 'target')[0] ?? '',
    repo: 'workspace',
    base: fork,
    head: tip,
    intent: 'pr',
    files: CLIENT_FILES,
    size: chars(client, tip, CLIENT_FILES, 'workspace/'),
    slug: 'pr-3',
  });
  const views = prViews(gh);
  assert.equal(views.length, 1, JSON.stringify(gh.calls()));
  assert.equal(ghRepo(views[0]!), 'o/client');
  for (const call of gh.calls()) assert.equal(call.cwd.startsWith(client), false, `gh ran in the client folder: ${call.args.join(' ')}`);
  assert.equal(gh.calls().some((c) => c.args[0] === 'repo'), false, 'no gh repo set-default');
});

test('M-015.AC-04: in workspace mode a path under the workspace resolves in the client repo, and a unit ID in the root', () => {
  const { root, client, main, unitBase, unitHead } = workspaceRepo();
  resolved(clientTarget(root, client, ['workspace/src']), {
    target: 'path workspace/src',
    repo: 'workspace',
    head: main,
    intent: 'none',
    files: ['workspace/src/app.ts'],
    size: readFileSync(join(client, 'src/app.ts'), 'utf8').length,
  });
  resolved(clientTarget(root, client, ['M-001']), {
    target: 'unit M-001',
    repo: 'root',
    base: unitBase,
    head: unitHead,
    rigor: 'strict (spec)',
    intent: `spec ${SPEC}`,
    files: ['src/cart.ts'],
    size: chars(root, unitHead, ['src/cart.ts']),
    slug: 'm-001',
  });
});

test('M-015.AC-04: in workspace mode a PR head commit that the client repo lacks is refused with the exact fetch command for the client, and nothing is fetched', () => {
  const { root, client, main } = workspaceRepo();
  const gh = ghStub();
  gh.answer({ number: 3, baseRefOid: main, headRefOid: 'e'.repeat(40), baseRefName: 'main', headRefName: 'feature-y', state: 'OPEN', title: 'Add the average', body: '', url: 'https://github.com/o/client/pull/3' });
  const out = refused(clientTarget(root, client, ['#3'], gh.env));
  assert.ok(out.includes('git -C workspace fetch --no-write-fetch-head --no-auto-maintenance --no-recurse-submodules origin pull/3/head main'), out);
});

test('M-015.AC-04: in workspace mode a client branch resolves from origin/HEAD first, else main, else master', () => {
  const { root, client } = workspaceRepo();
  // origin/HEAD names origin/develop, one commit on top of main; feature-z branches off it.
  sh(client, 'switch', '-q', '-c', 'develop');
  const develop = commit(client, 'src/dev.ts', 'export const dev = true;\n', 'feat: dev');
  sh(client, 'update-ref', 'refs/remotes/origin/develop', develop);
  sh(client, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/develop');
  sh(client, 'switch', '-q', '-c', 'feature-z');
  const tip = commit(client, 'src/z.ts', 'export const z = 26;\n', 'feat: z');
  sh(client, 'switch', '-q', 'main');
  sh(client, 'branch', '-q', '-D', 'develop');
  resolved(clientTarget(root, client, ['feature-z']), {
    target: 'branch feature-z',
    repo: 'workspace',
    base: develop,
    head: tip,
    intent: 'commits',
    files: ['workspace/src/z.ts'],
    size: chars(client, tip, ['workspace/src/z.ts'], 'workspace/'),
    slug: 'branch-feature-z',
  });
  // No origin/HEAD and no main: master.
  sh(client, 'symbolic-ref', '--delete', 'refs/remotes/origin/HEAD');
  sh(client, 'branch', '-q', '-m', 'main', 'master');
  const fork = rev(client, 'master~1');
  resolved(clientTarget(root, client, ['feature-y']), {
    target: 'branch feature-y',
    repo: 'workspace',
    base: fork,
    head: rev(client, 'feature-y'),
    intent: 'commits',
    files: CLIENT_FILES,
    size: chars(client, rev(client, 'feature-y'), CLIENT_FILES, 'workspace/'),
    slug: 'branch-feature-y',
  });
});

for (const broken of BROKEN_WORKSPACES) {
  test(`M-015.AC-04: a broken workspace is refused with its problem and Next: /specstral:setup: ${broken.name}`, () => {
    const root = project();
    broken.build(root);
    const out = refused(target(root, []));
    assert.match(out, broken.problem);
    assert.match(out, /Next: \/specstral:setup\b/);
  });
}

// Secret and binary files (M-015 D-09, .specstral/architecture/secrets.md ## Rule): no lens reads
// them, so they are no file: lines and their chars do not count in size:. The large ones are each
// over the limit alone, so a count of them would refuse the target. .env.example is no secret file.
function secretAndBinaryFiles(root: string, dir: string): void {
  const at = (path: string) => (dir === '' ? path : `${dir}/${path}`);
  write(root, at('.env'), `TOKEN=${'t'.repeat(LIMIT + 10)}\n`);
  write(root, at('.env.local'), 'TOKEN=local\n');
  write(root, at('.env.example'), 'TOKEN=\n');
  write(root, at('deploy/id_rsa'), 'not a real key\n');
  write(root, at('certs/site.pem'), 'not a real certificate\n');
  write(root, at('cloud/.aws/credentials'), '[default]\n');
  write(root, at('img/logo.png'), `\0PNG${'p'.repeat(LIMIT + 10)}`);
  write(root, at('img/icon.bin'), 'a\0b');
  write(root, at('app.ts'), 'export const app = 1;\n');
}

const SECRET_FILES = ['.env', '.env.local', 'deploy/id_rsa', 'certs/site.pem', 'cloud/.aws/credentials'];

function secretBranch() {
  const { root, main } = rootRepo();
  sh(root, 'switch', '-q', '-c', 'feature-s');
  secretAndBinaryFiles(root, '');
  commitAll(root, 'feat: add the app and its config');
  const tip = rev(root, 'HEAD');
  sh(root, 'switch', '-q', 'main');
  return { root, main, tip };
}

test('M-015.AC-02: a diff target leaves its changed secret and binary files out of the file: lines and the size', () => {
  const { root, main, tip } = secretBranch();
  const files = ['.env.example', 'app.ts'];
  resolved(target(root, ['feature-s']), { target: 'branch feature-s', repo: 'root', base: main, head: tip, intent: 'commits', files, size: chars(root, tip, files), slug: 'branch-feature-s' });
});

test('M-015.AC-02: a path target leaves the secret and binary files under it out of the file: lines and the size', () => {
  const { root, main } = rootRepo();
  secretAndBinaryFiles(root, 'cfg');
  const files = ['cfg/.env.example', 'cfg/app.ts'];
  const size = files.reduce((sum, f) => sum + readFileSync(join(root, f), 'utf8').length, 0);
  resolved(target(root, ['cfg']), { target: 'path cfg', repo: 'root', head: main, intent: 'none', files, size, slug: 'path-cfg' });
});

test('M-015.AC-07: a diff target prints one secret: line per changed secret file, and a path target per secret file under it', () => {
  const { root, main, tip } = secretBranch();
  const files = ['.env.example', 'app.ts'];
  resolved(target(root, ['feature-s']), { target: 'branch feature-s', repo: 'root', base: main, head: tip, intent: 'commits', files, size: chars(root, tip, files), secret: SECRET_FILES });
  secretAndBinaryFiles(root, 'cfg');
  const paths = ['cfg/.env.example', 'cfg/app.ts'];
  const size = paths.reduce((sum, f) => sum + readFileSync(join(root, f), 'utf8').length, 0);
  resolved(target(root, ['cfg']), { target: 'path cfg', repo: 'root', head: main, intent: 'none', files: paths, size, secret: SECRET_FILES.map((f) => `cfg/${f}`) });
});

test('M-015.AC-02: a root branch starts from its merge-base with default_branch of config.yaml, also when main exists', () => {
  const root = project('default_branch: trunk\ndefault_rigor: lean\n');
  write(root, '.gitignore', '.specstral/.local/\n');
  commit(root, 'src/a.ts', 'export const a = 1;\n', 'feat: add a');
  sh(root, 'switch', '-q', '-c', 'trunk');
  const fork = commit(root, 'src/t.ts', 'export const t = 1;\n', 'feat: add t');
  sh(root, 'switch', '-q', '-c', 'feature-d');
  const tip = commit(root, 'src/d.ts', 'export const d = 1;\n', 'feat: add d');
  sh(root, 'switch', '-q', 'trunk');
  resolved(target(root, ['feature-d']), { target: 'branch feature-d', repo: 'root', base: fork, head: tip, intent: 'commits', files: ['src/d.ts'], size: chars(root, tip, ['src/d.ts']), slug: 'branch-feature-d' });
});

test('M-015.AC-03: the size counts chars, not bytes: 150,001 chars in 300,001 bytes pass the limit, for a branch and a path', () => {
  const { root, main } = rootRepo();
  const text = `${'é'.repeat(150_000)}\n`;
  sh(root, 'switch', '-q', '-c', 'feature-fr');
  write(root, 'text/fr.txt', text);
  commitAll(root, 'docs: add the french text');
  const tip = rev(root, 'HEAD');
  assert.equal(Buffer.byteLength(text), 300_001);
  resolved(target(root, ['feature-fr']), { target: 'branch feature-fr', repo: 'root', base: main, head: tip, intent: 'commits', files: ['text/fr.txt'], size: 150_001 });
  resolved(target(root, ['text']), { target: 'path text', repo: 'root', head: tip, intent: 'none', files: ['text/fr.txt'], size: 150_001 });
});

test('M-015.AC-01: a diff target prints one skipped: line per uncommitted or untracked file that uncommitted: counts: staged, modified, and untracked in a folder', () => {
  const { root, fork, tip } = rootRepo();
  sh(root, 'switch', '-q', 'feature-x');
  write(root, 'src/util.ts', 'export const twice = (n: number) => n + n;\n');
  write(root, 'src/staged.ts', 'export const staged = true;\n');
  sh(root, 'add', 'src/util.ts', 'src/staged.ts');
  write(root, 'src/list.ts', 'export const list = () => "uncommitted";\n');
  write(root, 'notes/todo/a.md', '# A\n');
  write(root, 'notes/b.md', '# B\n');
  write(root, '.specstral/.local/reviews/old.md', '# An ignored report\n');
  const files = ['src/list.ts', 'src/tags.ts'];
  const skipped = ['notes/b.md', 'notes/todo/a.md', 'src/list.ts', 'src/staged.ts', 'src/util.ts'];
  resolved(target(root, []), { target: 'branch feature-x', repo: 'root', base: fork, head: tip, intent: 'commits', files, size: chars(root, tip, files), uncommitted: 5, skipped, slug: 'branch-feature-x' });
});

test('M-015.AC-04: in workspace mode a client diff target prints one skipped: line per uncommitted or untracked client file, with its path from the project root', () => {
  const { root, client, fork, tip } = workspaceRepo();
  write(client, 'src/app.ts', 'export const total = () => 0;\n');
  write(client, 'src/staged.ts', 'export const staged = true;\n');
  sh(client, 'add', 'src/staged.ts');
  write(client, 'notes/x.md', '# X\n');
  resolved(clientTarget(root, client, ['feature-y']), {
    target: 'branch feature-y',
    repo: 'workspace',
    base: fork,
    head: tip,
    intent: 'commits',
    files: CLIENT_FILES,
    size: chars(client, tip, CLIENT_FILES, 'workspace/'),
    uncommitted: 3,
    skipped: ['workspace/notes/x.md', 'workspace/src/app.ts', 'workspace/src/staged.ts'],
    slug: 'branch-feature-y',
  });
});

test('M-015.AC-02: a diff target prints one link: line per changed symlink, which is no file: line and has no size', () => {
  const { root, main } = rootRepo();
  sh(root, 'switch', '-q', '-c', 'feature-l');
  write(root, 'src/a.ts', 'export const a = 1;\n');
  symlinkSync('../../.env', join(root, 'src/config.ts'));
  symlinkSync('../docs', join(root, 'src/docs'));
  commitAll(root, 'feat: add a, the config, and the docs link');
  const tip = rev(root, 'HEAD');
  resolved(target(root, ['feature-l']), { target: 'branch feature-l', repo: 'root', base: main, head: tip, intent: 'commits', files: ['src/a.ts'], size: chars(root, tip, ['src/a.ts']), link: ['src/config.ts', 'src/docs'] });
});
