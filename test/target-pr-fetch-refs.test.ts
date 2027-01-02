import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { run, project, write, sh, commitAll, ghStub, tempDir } from './helpers.ts';

// The PR fetch command of `specstral target` (M-015 F-07, D-23, .specstral/architecture/adhoc-review.md
// ## Targets): objects only. Run as printed, it moves no remote-tracking branch and writes no
// FETCH_HEAD. The GitHub remote is a local repo here, through an insteadOf rule of a temp HOME.

test('the printed PR fetch command fetches the commits and moves no refs/remotes ref and writes no FETCH_HEAD', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/list.ts', 'export const list = 1;\n');
  commitAll(root, 'feat: add list');
  const old = sh(root, 'rev-parse', 'HEAD').trim();
  // The GitHub side: the PR head on refs/pull/7/head, and main one commit past the root's view.
  const upstream = join(tempDir('specstral-upstream-'), 'r');
  sh(root, 'clone', '-q', root, upstream);
  // A clone does not copy the repo-local settings of project(): a host may have no global identity, or a
  // global config that signs each commit with a key that the test cannot read.
  sh(upstream, 'config', 'user.email', 'test@example.com');
  sh(upstream, 'config', 'user.name', 'Test');
  sh(upstream, 'config', 'commit.gpgsign', 'false');
  sh(upstream, 'switch', '-q', '-c', 'feature-x');
  write(upstream, 'src/tags.ts', 'export const tags = 1;\n');
  commitAll(upstream, 'feat: add tags');
  const head = sh(upstream, 'rev-parse', 'HEAD').trim();
  sh(upstream, 'update-ref', 'refs/pull/7/head', head);
  sh(upstream, 'switch', '-q', 'main');
  write(upstream, 'docs/notes.md', '# Notes\n');
  commitAll(upstream, 'docs: add notes');
  const base = sh(upstream, 'rev-parse', 'HEAD').trim();
  sh(root, 'remote', 'add', 'origin', 'https://github.com/o/r.git');
  sh(root, 'update-ref', 'refs/remotes/origin/main', old);

  const gh = ghStub();
  gh.answer({ number: 7, baseRefOid: base, headRefOid: head, baseRefName: 'main', headRefName: 'feature-x', state: 'OPEN', title: 't', body: '', url: 'https://github.com/o/r/pull/7' });
  const result = run(['target', '#7'], root, gh.env);
  const out = result.stdout + result.stderr;
  assert.equal(result.status, 1, out);
  const cmd = /Next: run (git fetch .+?) \(objects only, no ref\)/.exec(out)?.[1];
  assert.ok(cmd, out);

  const refs = () => sh(root, 'for-each-ref', 'refs/remotes');
  const before = refs();
  const home = tempDir('specstral-home-');
  writeFileSync(join(home, '.gitconfig'), `[url "${upstream}"]\n\tinsteadOf = https://github.com/o/r.git\n`);
  const env = { ...process.env, HOME: home, XDG_CONFIG_HOME: join(home, '.config'), GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: join(home, '.gitconfig') };
  const fetch = spawnSync('sh', ['-c', cmd], { cwd: root, encoding: 'utf8', env });
  assert.equal(fetch.status, 0, `${cmd}\n${fetch.stderr}`);
  for (const oid of [base, head]) assert.equal(spawnSync('git', ['cat-file', '-e', `${oid}^{commit}`], { cwd: root }).status, 0, `${oid} fetched`);
  assert.equal(refs(), before, `refs/remotes moved after: ${cmd}`);
  assert.equal(existsSync(join(root, '.git/FETCH_HEAD')), false, 'FETCH_HEAD written');
});
