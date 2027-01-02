import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { BUILD, buildResult, clientRepo, ignore, refusal, reviewProject, run, sh, tempDir, workspaceKey, write } from './helpers.ts';

// The look-up of a commit on a git that does not know GIT_NO_LAZY_FETCH, which came after git 2.38: this git gets it
// with that variable removed (M-050.AC-03, M-050 F-11, .specstral/architecture/worker-results.md ## Refusals).

test('M-050.AC-03: in workspace mode, an old git asks the remote of a partial clone for no unknown commit', () => {
  const root = reviewProject();
  workspaceKey(root, 'workspace/');
  ignore(root, '/workspace/');
  const client = join(root, 'workspace');
  clientRepo(client);
  const outside = tempDir();
  const marker = join(outside, 'ran');
  const real = sh(root, '--exec-path').trim();
  clientRepo(join(outside, 'origin'));
  write(outside, 'run.sh', `#!/bin/sh\ntouch '${marker}'\nexit 1\n`);
  write(outside, 'bin/git', `#!/bin/sh\nunset GIT_NO_LAZY_FETCH\nexec '${real}/git' "$@"\n`);
  for (const file of ['run.sh', 'bin/git']) chmodSync(join(outside, file), 0o755);
  for (const [key, value] of [['core.repositoryformatversion', '1'], ['extensions.partialClone', 'origin'], ['remote.origin.url', join(outside, 'origin')], ['remote.origin.promisor', 'true'], ['remote.origin.uploadpack', join(outside, 'run.sh')]] as const) sh(client, 'config', key, value);
  const unknown = '0123456789abcdef0123456789abcdef01234567';
  const env = { PATH: `${join(outside, 'bin')}:${process.env.PATH ?? ''}` };
  const { problems } = refusal(run(['result', 'add', ...BUILD], root, env, buildResult({ commits: `${unknown} feat: add the cart` })));
  assert.deepEqual(problems, [`commits: ${unknown}`]);
  assert.equal(existsSync(marker), false, 'a program of the client config ran');
});
