import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { BUILD, addResult, buildResult, clientRepo, ignore, refusal, reviewProject, run, sh, tempDir, workspaceKey, write } from './helpers.ts';

// The history of a client repo that is a partial clone without the object of its HEAD commit
// (M-050.AC-03, M-050 F-57, .specstral/architecture/worker-results.md ## Refusals).

// The marker is there after a run of the program that the client config names.
function missingHead(): { root: string; head: string; outside: string; marker: string } {
  const root = reviewProject();
  workspaceKey(root, 'workspace/');
  ignore(root, '/workspace/');
  const client = join(root, 'workspace');
  clientRepo(client);
  const head = sh(client, 'rev-parse', 'HEAD').trim();
  const outside = tempDir();
  const [origin, script, marker] = [join(outside, 'origin'), join(outside, 'run.sh'), join(outside, 'ran')];
  clientRepo(origin);
  write(outside, 'run.sh', `#!/bin/sh\ntouch '${marker}'\nexit 1\n`);
  chmodSync(script, 0o755);
  for (const [key, value] of [['core.repositoryformatversion', '1'], ['extensions.partialClone', 'origin'], ['remote.origin.url', origin], ['remote.origin.promisor', 'true'], ['remote.origin.uploadpack', script]] as const) sh(client, 'config', key, value);
  rmSync(join(client, '.git/objects', head.slice(0, 2), head.slice(2)));
  return { root, head, outside, marker };
}

test('M-050.AC-03: in workspace mode, a missing HEAD commit of a partial clone starts no program of the client config', () => {
  const { root, head, marker } = missingHead();
  const { problems } = refusal(addResult(root, BUILD, buildResult({ commits: `${head} feat: add the app` })));
  assert.deepEqual(problems, [`commits: ${head}`]);
  assert.equal(existsSync(marker), false, 'a program of the client config ran');
});

// A git that does not know GIT_NO_LAZY_FETCH: this git gets it with that variable removed.
for (const args of [['status'], ['check', 'M-001'], ['result', 'add', ...BUILD]]) {
  test(`M-050 F-57: with an old git, ${args.slice(0, 2).join(' ')} starts no program of the client config for a missing HEAD commit`, () => {
    const { root, head, outside, marker } = missingHead();
    write(outside, 'bin/git', `#!/bin/sh\nunset GIT_NO_LAZY_FETCH\nexec '${sh(root, '--exec-path').trim()}/git' "$@"\n`);
    chmodSync(join(outside, 'bin/git'), 0o755);
    const { stdout, stderr } = run(args, root, { PATH: `${join(outside, 'bin')}:${process.env.PATH ?? ''}` }, buildResult({ commits: `${head} feat: add the app` }));
    assert.match(stdout + stderr, /Workspace workspace\/: |^check: |commits: /m);
    assert.equal(existsSync(marker), false, 'a program of the client config ran');
  });
}
