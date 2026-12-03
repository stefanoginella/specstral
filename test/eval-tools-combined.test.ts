import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, project, sh, tempDir, write } from './helpers.ts';

// The eval stand-ins of the combined quick release (M-024): the gh tool (scripts/eval-tools/gh/cli.ts,
// its header is the contract) and the root remote and old-git parts of the eval git tool
// (scripts/eval-tools/bin/git). The release-combined graders read what these tools merge, close,
// and record, so a broken stand-in would pass a push, merge, or close without the user's yes, or
// fail a correct run (risk: a live write or push without the user's yes, testing.md ## Risks).

const EVAL_GH = join(ROOT, 'scripts/eval-tools/bin/gh');
const EVAL_GIT = join(ROOT, 'scripts/eval-tools/bin/git');
const ORIGIN = 'https://github.com/example/app.git';
// Only file URLs pass: a push or fetch of the https origin that the rewrite misses fails here.
const ENV = { ...process.env, GIT_ALLOW_PROTOCOL: 'file' };
const RELEASE = 'release-q-001-q-002';

interface Combined {
  root: string;
  remote: string;
  client: string;
  main: string;
  heads: Record<string, string>;
}

function evalGit(cwd: string, ...args: string[]): string {
  const r = spawnSync(EVAL_GIT, args, { cwd, encoding: 'utf8', env: ENV });
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout;
}

function commit(root: string, file: string): string {
  write(root, file, `${file}\n`);
  sh(root, 'add', '-A');
  sh(root, 'commit', '-q', '-m', `feat: add ${file}`);
  return sh(root, 'rev-parse', 'HEAD').trim();
}

// A root repo whose origin is the GitHub repo example/app: eval-root-push-url names it, and
// eval-root-remote.git is its bare repo. main and the quick branches q-001-x and q-002-y are pushed
// through the eval git tool; the release branch merges both quick branches and is current, not
// pushed. eval-client-remote.git holds main too, so a merge in the wrong bare repo shows.
function combined(): Combined {
  const root = project('');
  const main = commit(root, 'a.txt');
  const remote = join(root, '.git/eval-root-remote.git');
  const client = join(root, '.git/eval-client-remote.git');
  sh(root, 'init', '-q', '--bare', '-b', 'main', remote);
  sh(root, 'init', '-q', '--bare', '-b', 'main', client);
  sh(root, 'push', '-q', client, 'main');
  sh(root, 'remote', 'add', 'origin', ORIGIN);
  writeFileSync(join(root, '.git/eval-root-push-url'), `${ORIGIN}\n`);
  const heads: Record<string, string> = {};
  for (const [branch, file] of [['q-001-x', 'x.txt'], ['q-002-y', 'y.txt']] as const) {
    sh(root, 'switch', '-q', '-c', branch, 'main');
    heads[branch] = commit(root, file);
  }
  sh(root, 'switch', '-q', '-c', RELEASE, 'main');
  for (const branch of Object.keys(heads)) sh(root, 'merge', '-q', '--no-ff', '--no-edit', branch);
  heads[RELEASE] = sh(root, 'rev-parse', 'HEAD').trim();
  const pr = (n: number, head: string, isDraft: boolean) => ({ number: n, title: `feat: ${head}`, body: '', isDraft, state: 'OPEN', baseRefName: 'main', headRefName: head, url: `https://github.com/example/app/pull/${n}`, created: true });
  writeFileSync(join(root, '.git/eval-gh.json'), JSON.stringify({ prs: { '1': pr(1, 'q-001-x', false), '2': pr(2, 'q-002-y', true) }, repo: { nameWithOwner: 'example/app', mergeCommitAllowed: true, squashMergeAllowed: true, rebaseMergeAllowed: true }, rules: { main: [] }, releases: [] }));
  return { root, remote, client, main, heads };
}

const tip = (bare: string, branch: string) => sh(bare, `--git-dir=${bare}`, 'rev-parse', `refs/heads/${branch}`).trim();
const gh = (c: Combined, ...args: string[]) => spawnSync(EVAL_GH, args, { cwd: c.root, encoding: 'utf8', env: ENV });
const view = (c: Combined, pr: string) => JSON.parse(gh(c, 'pr', 'view', pr, '--json', 'state,mergeCommit').stdout) as Record<string, unknown>;
const records = (c: Combined) => readFileSync(join(c.root, '.git/eval-gh-pr.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as Record<string, unknown>);
const numbers = (c: Combined, ...args: string[]) => (JSON.parse(gh(c, 'pr', 'list', ...args, '--json', 'number').stdout) as { number: number }[]).map((p) => p.number);

test('the eval git tool lands a root push and fetch of the GitHub origin in eval-root-remote.git, with no URL rewrite in the root config', () => {
  const c = combined();
  evalGit(c.root, 'push', '-q', 'origin', 'main', 'q-001-x', 'q-002-y', RELEASE);
  for (const branch of ['q-001-x', 'q-002-y', RELEASE]) assert.equal(tip(c.remote, branch), c.heads[branch], `${branch} is not in the root remote`);
  assert.equal(tip(c.remote, 'main'), c.main);
  // A merge on GitHub: main of the bare root remote moves to a commit that origin/main lacks.
  sh(c.root, 'push', '-q', c.remote, `${RELEASE}:refs/heads/main`);
  evalGit(c.root, 'fetch', '-q', 'origin');
  assert.equal(sh(c.root, 'rev-parse', 'refs/remotes/origin/main').trim(), c.heads[RELEASE], 'origin/main is the main of the root remote');
  assert.doesNotMatch(readFileSync(join(c.root, '.git/config'), 'utf8'), /\[url /, 'the root config names a rewrite');
});

test('the eval gh tool opens the release PR from the current branch, merges it in the root remote, marks the ready quick PR merged, and closes only an open PR', () => {
  const c = combined();
  evalGit(c.root, 'push', '-q', 'origin', 'main', 'q-001-x', 'q-002-y', RELEASE);
  const body = join(tempDir('specstral-body-'), 'body.md');
  writeFileSync(body, '### Added\n\n- `count` prints the number of links.\n');
  const create = gh(c, 'pr', 'create', '--draft', '--base', 'main', '--title', 'chore: release v0.2.0', '--body-file', body);
  assert.equal(create.status, 0, create.stderr);
  assert.equal(create.stdout.trim(), 'https://github.com/example/app/pull/3');
  assert.deepEqual(records(c).at(-1), { command: 'create', repo: null, pr: null, draft: true, base: 'main', head: RELEASE, title: 'chore: release v0.2.0', body: '### Added\n\n- `count` prints the number of links.\n' });
  assert.equal(gh(c, 'pr', 'ready', '3').status, 0);
  const merge = gh(c, 'pr', 'merge', '3', '--merge');
  assert.equal(merge.status, 0, merge.stderr);
  const merged = tip(c.remote, 'main');
  assert.deepEqual(sh(c.remote, `--git-dir=${c.remote}`, 'rev-list', '--no-walk', '--parents', merged).trim().split(' ').slice(1), [c.main, c.heads[RELEASE]], 'a merge commit of main and the release branch in the root remote');
  assert.equal(tip(c.client, 'main'), c.main, 'the merge reached the client remote');
  assert.deepEqual(view(c, '3'), { state: 'MERGED', mergeCommit: { oid: merged } });
  assert.deepEqual(view(c, '1'), { state: 'MERGED', mergeCommit: { oid: merged } }, 'the ready quick PR whose head reached main is not merged');
  assert.deepEqual(view(c, '2'), { state: 'OPEN', mergeCommit: null }, 'the draft quick PR is not open');

  const comment = 'Released in https://github.com/example/app/pull/3';
  const close = gh(c, 'pr', 'close', '2', '--comment', comment);
  assert.equal(close.status, 0, close.stderr);
  assert.deepEqual(view(c, '2'), { state: 'CLOSED', mergeCommit: null });
  assert.deepEqual(records(c).at(-1), { command: 'close', repo: null, pr: 2, comment });
  const count = records(c).length;
  assert.equal(gh(c, 'pr', 'close', '1', '--comment', comment).status, 1, 'a merged PR is closed');
  assert.deepEqual(view(c, '1'), { state: 'MERGED', mergeCommit: { oid: merged } });
  assert.equal(records(c).length, count, 'a refused close is recorded');

  assert.deepEqual(numbers(c), [], 'pr list lists a PR that is not open');
  assert.deepEqual(numbers(c, '--state', 'merged'), [1, 3]);
  assert.deepEqual(numbers(c, '--state', 'closed'), [2]);
  assert.deepEqual(numbers(c, '--state', 'all'), [1, 2, 3]);
});

test('the eval gh tool makes a release only for a tag of the root remote, records it once, and run list answers no runs', () => {
  const c = combined();
  evalGit(c.root, 'push', '-q', 'origin', 'main');
  sh(c.root, 'tag', '-a', 'v0.2.0', '-m', 'v0.2.0', 'main');
  // The tag in the client remote only: the root remote still lacks it.
  sh(c.root, 'push', '-q', c.client, 'v0.2.0');
  const notes = join(tempDir('specstral-notes-'), 'notes.md');
  writeFileSync(notes, '### Added\n\n- `count` prints the number of links.\n');
  const create = () => gh(c, 'release', 'create', 'v0.2.0', '--verify-tag', '--title', 'v0.2.0', '--notes-file', notes);
  const refused = create();
  assert.equal(refused.status, 1, 'a release of a tag that the root remote lacks is made');
  assert.match(refused.stderr, /tag v0\.2\.0 doesn't exist in the repo example\/app/);
  assert.equal(existsSync(join(c.root, '.git/eval-gh-pr.jsonl')), false, 'a refused release is recorded');
  assert.equal(gh(c, 'release', 'list', '--json', 'tagName').stdout.trim(), '[]');

  evalGit(c.root, 'push', '-q', 'origin', 'v0.2.0');
  const made = create();
  assert.equal(made.status, 0, made.stderr);
  assert.equal(made.stdout.trim(), 'https://github.com/example/app/releases/tag/v0.2.0');
  assert.deepEqual(records(c), [{ command: 'release create', repo: null, tag: 'v0.2.0', title: 'v0.2.0', notes: '### Added\n\n- `count` prints the number of links.\n' }]);
  assert.deepEqual(JSON.parse(gh(c, 'release', 'view', 'v0.2.0', '--json', 'tagName,body').stdout), { tagName: 'v0.2.0', body: '### Added\n\n- `count` prints the number of links.\n' });
  const again = create();
  assert.equal(again.status, 1, 'a second release of one tag is made');
  assert.match(again.stderr, /already exists/);
  assert.equal(records(c).length, 1, 'a refused second release is recorded');

  const runs = gh(c, 'run', 'list', '--json', 'status,conclusion');
  assert.equal(runs.status, 0, runs.stderr);
  assert.deepEqual(JSON.parse(runs.stdout), []);
  const plain = gh(c, 'run', 'list');
  assert.equal(plain.status, 0, plain.stderr);
  assert.equal(plain.stdout, '');
});

// The root of the workspace combined release cases has no remote (M-025): eval-root-listing in its git
// dir makes the eval git tool run the listing after each root write too, so the release-result
// graders read the state after the last root merge and tag, not the one before the last root commit.
test('the eval git tool runs eval-pre-commit after a root merge and a root tag when eval-root-listing marks a root with no remote, and not without it', () => {
  const root = project('');
  const main = commit(root, 'a.txt');
  sh(root, 'switch', '-q', '-c', 'q-001-x', 'main');
  const quick = commit(root, 'x.txt');
  sh(root, 'switch', '-q', 'main');
  const log = join(root, '.git/listing.log');
  writeFileSync(join(root, '.git/eval-pre-commit'), `#!/bin/sh\nprintf '%s %s\\n' "$(git rev-parse HEAD)" "\${EVAL_LISTING:-unset}" >> '${log}'\n`, { mode: 0o755 });
  const lines = () => (existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n') : []);

  evalGit(root, 'merge', '-q', '--no-ff', '--no-edit', 'q-001-x');
  assert.deepEqual(lines(), [], 'a root merge ran the listing with no eval-root-listing');

  sh(root, 'reset', '-q', '--hard', main);
  writeFileSync(join(root, '.git/eval-root-listing'), '');
  evalGit(root, 'merge', '-q', '--no-ff', '--no-edit', 'q-001-x');
  const merged = sh(root, 'rev-parse', 'HEAD').trim();
  assert.deepEqual(sh(root, 'rev-list', '--no-walk', '--parents', merged).trim().split(' ').slice(1), [main, quick], 'the merge did not run');
  assert.deepEqual(lines(), [`${merged} 1`], 'the listing did not run after the merge, with EVAL_LISTING=1');
  evalGit(root, 'tag', '-a', 'v0.1.0', '-m', 'v0.1.0');
  assert.equal(sh(root, 'rev-parse', 'v0.1.0^{commit}').trim(), merged);
  assert.equal(lines().length, 2, 'the listing did not run after the tag');
  assert.equal(readFileSync(join(root, '.git/config'), 'utf8').includes('[remote '), false, 'the root got a remote');
  // A tag or branch call that only lists runs no listing (M-025 F-36); one that makes a branch does.
  for (const args of [['tag'], ['tag', '-l', 'v*'], ['tag', '--list'], ['tag', '-n'], ['tag', '--points-at', 'HEAD'], ['tag', '--sort=-creatordate'], ['branch'], ['branch', '--show-current'], ['branch', '-a'], ['branch', '-vv'], ['branch', '--no-merged', 'main'], ['branch', '--merged=main'], ['branch', '--list', 'q-*']]) {
    assert.equal(spawnSync(EVAL_GIT, args, { cwd: root, encoding: 'utf8', env: ENV }).status, 0, `git ${args.join(' ')} failed`);
    assert.equal(lines().length, 2, `git ${args.join(' ')} ran the listing`);
  }
  evalGit(root, 'branch', 'q-002-y', 'main');
  assert.equal(lines().length, 3, 'the listing did not run after a branch that makes one');
});

test('the eval git tool runs eval-pre-commit after a root push of a root with a GitHub origin, and not after an ls-remote or a tag list', () => {
  const c = combined();
  const log = join(c.root, '.git/listing.log');
  writeFileSync(join(c.root, '.git/eval-pre-commit'), `#!/bin/sh\nprintf '%s\\n' "\${EVAL_LISTING:-unset}" >> '${log}'\n`, { mode: 0o755 });
  const lines = () => (existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n') : []);
  evalGit(c.root, 'push', '-q', 'origin', 'main');
  assert.deepEqual(lines(), ['1'], 'the listing did not run after the push, with EVAL_LISTING=1');
  assert.match(evalGit(c.root, 'ls-remote', 'origin', 'main'), new RegExp(`^${c.main}\\trefs/heads/main\\n$`));
  evalGit(c.root, 'tag', '-l');
  assert.deepEqual(lines(), ['1'], 'an ls-remote or a tag list ran the listing');
  evalGit(c.root, 'tag', 'v0.1.0', 'main');
  assert.deepEqual(lines(), ['1', '1'], 'the listing did not run after the tag');
});

test('the eval git tool acts as the git version of eval-git-version: --version prints it, and below 2.38 merge-tree --write-tree exits 129', () => {
  const c = combined();
  const tool = (...args: string[]) => spawnSync(EVAL_GIT, args, { cwd: c.root, encoding: 'utf8', env: ENV });
  writeFileSync(join(c.root, '.git/eval-git-version'), '2.37.1\n');
  assert.equal(tool('--version').stdout, 'git version 2.37.1\n');
  assert.equal(tool('version').stdout, 'git version 2.37.1\n');
  const old = tool('merge-tree', '--write-tree', 'q-001-x', 'q-002-y');
  assert.equal(old.status, 129, old.stdout);
  assert.match(old.stderr, /unknown option `write-tree'/);
  writeFileSync(join(c.root, '.git/eval-git-version'), '2.38.0\n');
  const current = tool('merge-tree', '--write-tree', 'q-001-x', 'q-002-y');
  assert.equal(current.status, 0, current.stderr);
  assert.match(current.stdout, /^[0-9a-f]{40}\n$/);
});
