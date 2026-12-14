import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shellReads } from '../scripts/eval-project-reads.ts';

const CWD = '/private/tmp/e-abc/home/cwd';

test('reads after a cd resolve against the folder of the cd, also after cd .. back', () => {
  assert.deepEqual(shellReads('cd .specstral; cat constitution.md && cat ../.specstral/roadmap.md', CWD), ['.specstral/constitution.md', '.specstral/roadmap.md']);
  assert.deepEqual(shellReads('cd .specstral && cd .. && cat AGENTS.md .specstral/testing.md', CWD), ['AGENTS.md', '.specstral/testing.md']);
  assert.deepEqual(shellReads(`cd ${CWD}/.specstral\ncat config.yaml`, CWD), ['.specstral/config.yaml']);
  assert.deepEqual(shellReads('cd /elsewhere && cat .specstral/x.md', CWD), []);
});

test('a for loop reads each of its words through its variable', () => {
  assert.deepEqual(
    shellReads('cd .specstral; for f in config.yaml constitution.md; do echo "=== $f"; cat $f; done; cat ../.specstral/roadmap.md 2>/dev/null', CWD),
    ['.specstral/config.yaml', '.specstral/constitution.md', '.specstral/roadmap.md'],
  );
  assert.deepEqual(shellReads('for f in testing.md "architecture.md"\ndo\n  head -50 ".specstral/${f}"\ndone', CWD), ['.specstral/testing.md', '.specstral/architecture.md']);
});
