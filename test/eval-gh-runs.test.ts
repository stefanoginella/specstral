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
