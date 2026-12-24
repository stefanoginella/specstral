import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { commitAll, project, run, sh, tempDir, write } from './helpers.ts';

// `specstral backlog` reads the default branch (.specstral/architecture/cli.md ## CLI): the local one,
// else the one of origin, else it refuses.
test('backlog reads origin\'s default branch when there is no local one, and with neither it exits 1 with a rule and a Next:', () => {
  const root = project();
  write(root, '.specstral/roadmap.md', '## Backlog\n\n- B-001: The list is wrong. Source: user. (added 2026-01-02)\n');
  commitAll(root, 'docs: add the roadmap');
  const clone = join(tempDir(), 'clone');
  sh(root, 'clone', '-q', root, clone);
  sh(clone, 'switch', '-q', '-c', 'q-001-list');
  sh(clone, 'branch', '-q', '-D', 'main');
  const read = run(['backlog'], clone);
  assert.equal(read.status, 0, read.stderr);
  assert.equal(read.stdout, 'B-001 added 2026-01-02 user\nbacklog: 1 of 1 rows to check\n');
  sh(clone, 'remote', 'remove', 'origin');
  const refused = run(['backlog'], clone);
  assert.equal(refused.status, 1);
  assert.equal(refused.stdout, '');
  assert.match(refused.stderr, /^git: the default branch "main" has no commit here, [^\n]* Next: commit the project on main, [^\n]*\n$/);
});
