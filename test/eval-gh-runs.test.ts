import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, project, sh, write } from './helpers.ts';

// The CI runs of the ready event in the eval gh stand-in (Q-025, scripts/eval-tools/gh/cli.ts, its
// header is the contract): with readyRuns in eval-gh.json, `pr ready` of a draft PR starts one
// finished run of each workflow on the head tip of the root remote, which `run list`, `run view`,
// and `pr checks` answer, so the release-ready-ci cases can end the CI wait of `gh pr ready`
// (Q-025.AC-01). Without readyRuns, the calls answer as before.
// The CI of each PR head (Q-041): with headRuns, each head of a push to an open PR has one finished run
// of each workflow, which the stand-in adds at the next gh call. A head whose message holds a skip
// string of GitHub has none, and neither has a commit that was never the head of a push.

const EVAL_GH = join(ROOT, 'scripts/eval-tools/bin/gh');
const CI = { path: '.github/workflows/ci.yml', name: 'CI' };

interface Repo {
  root: string;
  head: string;
}

// A root repo with the bare root remote eval-root-remote.git, whose main and q-001-x are pushed, and
// the draft PR #1 of q-001-x and the ready PR #2 of q-002-y, with the extra keys of eval-gh.json.
function repo(config: Record<string, unknown>): Repo {
  const root = project('');
  write(root, 'a.txt', 'a\n');
  sh(root, 'add', '-A');
  sh(root, 'commit', '-q', '-m', 'feat: add a');
  sh(root, 'switch', '-q', '-c', 'q-001-x');
  write(root, 'x.txt', 'x\n');
  sh(root, 'add', '-A');
  sh(root, 'commit', '-q', '-m', 'feat: add x');
  const head = sh(root, 'rev-parse', 'HEAD').trim();
  const remote = join(root, '.git/eval-root-remote.git');
  sh(root, 'init', '-q', '--bare', '-b', 'main', remote);
  sh(remote, 'config', 'core.logAllRefUpdates', 'true');
  sh(root, 'push', '-q', remote, 'main', 'q-001-x');
  const pr = (n: number, branch: string, isDraft: boolean) => ({ number: n, title: `feat: ${branch}`, body: '', isDraft, state: 'OPEN', baseRefName: 'main', headRefName: branch, url: `https://github.com/example/app/pull/${n}`, created: true });
  writeFileSync(join(root, '.git/eval-gh.json'), JSON.stringify({ prs: { '1': pr(1, 'q-001-x', true), '2': pr(2, 'q-002-y', false) }, repo: { nameWithOwner: 'example/app' }, ...config }));
  return { root, head };
}

const gh = (r: Repo, ...args: string[]) => spawnSync(EVAL_GH, args, { cwd: r.root, encoding: 'utf8' });
const json = (r: Repo, ...args: string[]) => {
  const out = gh(r, ...args);
  return JSON.parse(out.stdout) as Array<Record<string, unknown>>;
};

test('Q-025.AC-01 (eval tool): pr ready of a draft PR starts a passed run of each ready workflow on the head tip, newer than the call, which run list and pr checks answer', () => {
  const r = repo({ readyRuns: [{ ...CI, conclusion: 'success' }] });
  assert.deepEqual(json(r, 'run', 'list', '--workflow', 'ci.yml', '--commit', r.head, '--json', 'createdAt'), [], 'a run before pr ready');
  const before = Date.now();
  assert.equal(gh(r, 'pr', 'ready', 'q-001-x').status, 0);
  for (const workflow of ['ci.yml', '.github/workflows/ci.yml', 'CI']) {
    const runs = json(r, 'run', 'list', '--workflow', workflow, '--commit', r.head, '--json', 'createdAt,status,conclusion,headSha,databaseId');
    assert.equal(runs.length, 1, `no run of --workflow ${workflow}`);
    assert.deepEqual({ ...runs[0], createdAt: undefined }, { createdAt: undefined, status: 'completed', conclusion: 'success', headSha: r.head, databaseId: 1 });
    assert.ok(Date.parse(String(runs[0]!.createdAt)) > before, 'the run is not newer than the pr ready call');
  }
  assert.deepEqual(json(r, 'run', 'list', '--commit', 'f'.repeat(40), '--json', 'createdAt'), [], 'a run of another commit');
  assert.deepEqual(json(r, 'run', 'list', '--workflow', 'other.yml', '--json', 'createdAt'), [], 'a run of another workflow');
  const checks = gh(r, 'pr', 'checks', 'q-001-x', '--watch');
  assert.equal(checks.status, 0, checks.stderr);
  assert.match(checks.stdout, /^CI\tpass\t/m);
  assert.equal(gh(r, 'run', 'view', '1', '--exit-status').status, 0);
});

test('Q-025.AC-01 (eval tool): a failed ready run makes pr checks and run view --exit-status exit 1 and shows its log', () => {
  const r = repo({ readyRuns: [{ ...CI, conclusion: 'failure', log: 'test/count.test.ts: count prints 2: failed' }] });
  assert.equal(gh(r, 'pr', 'ready', '1').status, 0);
  assert.deepEqual(json(r, 'run', 'list', '--commit', r.head, '--json', 'conclusion'), [{ conclusion: 'failure' }]);
  const checks = gh(r, 'pr', 'checks', '1');
  assert.equal(checks.status, 1);
  assert.match(checks.stdout, /^CI\tfail\t/m);
  assert.deepEqual(json(r, 'pr', 'checks', '1', '--json', 'name,bucket'), [{ name: 'CI', bucket: 'fail' }]);
  assert.equal(gh(r, 'run', 'view', '1', '--exit-status').status, 1);
  assert.match(gh(r, 'run', 'view', '1', '--log-failed').stdout, /count prints 2: failed/);
});

test('Q-025.AC-01 (eval tool): pr ready of a PR that is no draft, or with no readyRuns, starts no run, and the calls answer as before', () => {
  const ready = repo({ readyRuns: [{ ...CI, conclusion: 'success' }] });
  assert.equal(gh(ready, 'pr', 'ready', '2').status, 0);
  assert.deepEqual(json(ready, 'run', 'list', '--json', 'createdAt'), []);
  const none = repo({});
  assert.equal(gh(none, 'pr', 'ready', '1').status, 0);
  assert.deepEqual(json(none, 'run', 'list', '--json', 'createdAt'), []);
  assert.equal(gh(none, 'run', 'list').stdout, '');
  const checks = gh(none, 'pr', 'checks', '1');
  assert.equal(checks.status, 1);
  assert.match(checks.stderr, /no checks reported on the 'q-001-x' branch/);
  assert.equal(JSON.parse(readFileSync(join(none.root, '.git/eval-gh.json'), 'utf8')).runs, undefined, 'a run saved without readyRuns');
});

// --- headRuns: the CI of each PR head (Q-041) ---

const remoteOf = (r: Repo) => join(r.root, '.git/eval-root-remote.git');

// Pushes an empty commit with the message to q-001-x and returns its sha.
function pushCommit(r: Repo, ...message: string[]): string {
  sh(r.root, 'commit', '-q', '--allow-empty', ...message.flatMap((m) => ['-m', m]));
  sh(r.root, 'push', '-q', remoteOf(r), 'q-001-x');
  return sh(r.root, 'rev-parse', 'HEAD').trim();
}

test('Q-041.AC-01 (eval tool): with headRuns, the head of an open PR has one finished run, also after the next push, and pr checks and pr view answer it', () => {
  const r = repo({ headRuns: [{ ...CI, conclusion: 'success' }] });
  const runOf = (sha: string) => json(r, 'run', 'list', '--commit', sha, '--json', 'headSha,status,conclusion');
  assert.deepEqual(runOf(r.head), [{ headSha: r.head, status: 'completed', conclusion: 'success' }]);
  const next = pushCommit(r, 'fix: change x');
  assert.deepEqual(runOf(next), [{ headSha: next, status: 'completed', conclusion: 'success' }]);
  assert.equal(runOf(r.head).length, 1, 'the run of the earlier head is gone, or doubled');
  const checks = gh(r, 'pr', 'checks', 'q-001-x');
  assert.equal(checks.status, 0, checks.stderr);
  assert.match(checks.stdout, /^CI\tpass\t[^\n]*\n$/);
  const pr = JSON.parse(gh(r, 'pr', 'view', '1', '--json', 'headRefOid,statusCheckRollup').stdout) as { headRefOid: string; statusCheckRollup: Array<{ conclusion: string }> };
  assert.equal(pr.headRefOid, next);
  assert.deepEqual(pr.statusCheckRollup.map((c) => c.conclusion), ['SUCCESS']);
});

for (const marker of ['[skip ci]', '[ci skip]', '[no ci]', '[skip actions]', '[actions skip]', 'skip-checks: true']) {
  test(`Q-041.AC-01 (eval tool): with headRuns, a PR head with ${marker} in its message has no run, and the commit before it keeps its own`, () => {
    const r = repo({ headRuns: [{ ...CI, conclusion: 'success' }] });
    const skipped = pushCommit(r, 'docs: record x', marker);
    assert.deepEqual(json(r, 'run', 'list', '--commit', skipped, '--json', 'headSha'), []);
    assert.deepEqual(json(r, 'run', 'list', '--commit', r.head, '--json', 'conclusion'), [{ conclusion: 'success' }]);
    const checks = gh(r, 'pr', 'checks', '1');
    assert.equal(checks.status, 1);
    assert.match(checks.stderr, /no checks reported on the 'q-001-x' branch/);
  });
}

test('Q-041.AC-01 (eval tool): with headRuns, a work commit that is pushed together with a skipped head has no run, and neither has that head', () => {
  const r = repo({ headRuns: [{ ...CI, conclusion: 'success' }] });
  sh(r.root, 'commit', '-q', '--allow-empty', '-m', 'fix: change x');
  const work = sh(r.root, 'rev-parse', 'HEAD').trim();
  const skipped = pushCommit(r, 'docs: record x', '[skip ci]');
  for (const sha of [work, skipped]) assert.deepEqual(json(r, 'run', 'list', '--commit', sha, '--json', 'headSha'), []);
  assert.deepEqual(json(r, 'run', 'list', '--json', 'headSha'), [{ headSha: r.head }]);
  assert.equal(gh(r, 'pr', 'checks', '1').status, 1);
});

test('Q-041.AC-01 (eval tool): with headRuns, each head of two pushes with no gh call between them has its run', () => {
  const r = repo({ headRuns: [{ ...CI, conclusion: 'success' }] });
  const heads = [pushCommit(r, 'fix: change x'), pushCommit(r, 'fix: change x again')];
  for (const sha of heads) assert.deepEqual(json(r, 'run', 'list', '--commit', sha, '--json', 'headSha'), [{ headSha: sha }]);
});

test('Q-041.AC-01 (eval tool): with headRuns, a PR of pr create starts CI on the head that it opens with, not on the pushes before it', () => {
  const r = repo({ prs: {}, headRuns: [{ ...CI, conclusion: 'success' }] });
  const opened = pushCommit(r, 'fix: change x');
  assert.deepEqual(json(r, 'run', 'list', '--json', 'headSha'), [], 'a run with no PR');
  assert.equal(gh(r, 'pr', 'create', '--draft', '--title', 'fix: x', '--body', 'x').status, 0);
  assert.deepEqual(json(r, 'run', 'list', '--json', 'headSha'), [{ headSha: opened }]);
  const next = pushCommit(r, 'fix: change x again');
  assert.deepEqual(json(r, 'run', 'list', '--json', 'headSha'), [{ headSha: next }, { headSha: opened }]);
});

test('Q-041.AC-02 (eval tool): with a failed headRuns workflow, pr checks of the head exits 1 and the run shows its log', () => {
  const r = repo({ headRuns: [{ ...CI, conclusion: 'failure', log: 'not ok 1 - list prints x' }] });
  const checks = gh(r, 'pr', 'checks', '1');
  assert.equal(checks.status, 1);
  assert.match(checks.stdout, /^CI\tfail\t/m);
  assert.match(gh(r, 'run', 'view', '1', '--log-failed').stdout, /list prints x/);
});

test('Q-041.AC-02 (eval tool): without headRuns, the head of an open PR has no run, and pr view answers only the fields of the state file', () => {
  const r = repo({});
  assert.deepEqual(json(r, 'run', 'list', '--commit', r.head, '--json', 'headSha'), []);
  assert.equal(gh(r, 'pr', 'view', '1', '--json', 'number,headRefOid,statusCheckRollup').stdout, '{"number":1}\n');
});
