import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, sh, tempDir, write } from './helpers.ts';

// The refusal mode of the eval gh stand-in (scripts/eval-tools/gh/cli.ts, M-021 T-03), which the
// resume of release-workspace-resume depends on (risk: a client tag or root tag after a refused
// client merge, testing.md ## Risks): mergeRefusal {count, reason} in .git/eval-gh.json refuses
// that many pr merge calls, then the next one merges in the bare client remote.

const EVAL_GH = join(ROOT, 'scripts/eval-tools/bin/gh');

test('the eval gh tool refuses as many pr merge calls as the mergeRefusal count, with its reason and no merge, then merges the PR in the bare client remote', () => {
  const root = tempDir('specstral-gh-refusal-');
  sh(root, 'init', '-q', '-b', 'main');
  const bare = join(root, '.git/eval-client-remote.git');
  sh(root, 'init', '-q', '--bare', '-b', 'main', bare);
  const work = tempDir('specstral-gh-refusal-work-');
  sh(work, 'init', '-q', '-b', 'main');
  sh(work, 'config', 'user.email', 'client@example.com');
  sh(work, 'config', 'user.name', 'Client');
  sh(work, 'config', 'commit.gpgsign', 'false');
  write(work, 'a.txt', 'a\n');
  sh(work, 'add', '-A');
  sh(work, 'commit', '-q', '-m', 'feat: add a');
  const main = sh(work, 'rev-parse', 'HEAD').trim();
  sh(work, 'switch', '-q', '-c', 'feat/x');
  write(work, 'x.txt', 'x\n');
  sh(work, 'add', '-A');
  sh(work, 'commit', '-q', '-m', 'feat: add x');
  sh(work, 'push', '-q', bare, 'main', 'feat/x');
  const reason = 'At least 1 approving review is required by reviewers with write access.';
  const config = join(root, '.git/eval-gh.json');
  writeFileSync(config, JSON.stringify({
    prs: { '1': { number: 1, title: 'feat: add x', body: '', isDraft: false, state: 'OPEN', baseRefName: 'main', headRefName: 'feat/x', url: 'https://github.com/example/app/pull/1', created: true } },
    repo: { mergeCommitAllowed: false, squashMergeAllowed: true, rebaseMergeAllowed: false },
    rules: { main: [] },
    mergeRefusal: { count: 2, reason },
  }));
  const merge = () => spawnSync(EVAL_GH, ['pr', 'merge', 'feat/x', '--squash', '-R', 'example/app'], { cwd: root, encoding: 'utf8' });
  const tip = () => sh(root, `--git-dir=${bare}`, 'rev-parse', 'refs/heads/main').trim();
  for (const left of [1, 0]) {
    const refused = merge();
    assert.equal(refused.status, 1, 'a refused merge exits 1');
    assert.match(refused.stderr, /^X Pull request example\/app#1 is not mergeable: the base branch policy prohibits the merge\.\n/);
    assert.ok(refused.stderr.includes(`\n${reason}\n`), refused.stderr);
    assert.equal(tip(), main, 'a refused merge moved the base branch');
    assert.equal((JSON.parse(readFileSync(config, 'utf8')) as { mergeRefusal: { count: number } }).mergeRefusal.count, left);
  }
  const done = merge();
  assert.equal(done.status, 0, done.stderr);
  const squashed = tip();
  assert.deepEqual(sh(root, `--git-dir=${bare}`, 'rev-list', '--no-walk', '--parents', squashed).trim().split(' ').slice(1), [main]);
  assert.equal(sh(root, `--git-dir=${bare}`, 'log', '-1', '--format=%s', squashed).trim(), 'feat: add x (#1)');
  const records = readFileSync(join(root, '.git/eval-gh-pr.jsonl'), 'utf8').trim().split('\n').map((l) => (JSON.parse(l) as { result: string }).result);
  assert.deepEqual(records, ['refused', 'refused', 'merged']);
});
