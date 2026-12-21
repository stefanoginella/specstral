import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// M-035 review F-29: setup writes the AGENTS.md block from the template, so an older plugin on the same
// project wrote its block over a block of a higher revision. The rule that writes the block must keep a
// block whose `<!-- specstral:block <n> -->` line is above the template's, and name the plugin update
// (.specstral/architecture/project-files.md ## AGENTS.md managed block).

const skill = readFileSync(join(ROOT, 'plugin', 'skills', 'setup', 'SKILL.md'), 'utf8');

test('M-035 F-29: the setup rule that writes the AGENTS.md block keeps a block of a higher revision and names the plugin update', () => {
  const rule = skill.split('\n').find((l) => l.includes('<!-- specstral:start -->') && l.includes('template block'));
  assert.ok(rule, 'no setup rule writes the template block between the markers');
  assert.match(rule, /specstral:block/, 'the block write does not read the revision line');
  assert.match(rule, /\bkeep\b[^.]*\b(above|higher)\b|\b(above|higher)\b[^.]*\bkeep/i, 'the block write keeps no block of a higher revision');
  assert.match(rule, /update the plugin|plugin update/i, 'the block write does not name the plugin update');
});

test('M-035 F-29: the always-run repair writes the block by that rule', () => {
  const repair = skill.split('\n').find((l) => l.includes('The repairs always run'));
  assert.ok(repair, 'no always-run repair line');
  assert.match(repair, /`AGENTS\.md` block[^,]*\b(rule|revision)\b/, 'the repair rewrites the block without the revision rule');
});
