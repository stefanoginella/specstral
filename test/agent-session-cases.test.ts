import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// M-035.AC-01 (review F-06): no agent file names a case that only a session meets, on any of its lines, not only
// on the lines that name a secret. The markers leave out the reviewer's baseline "handoff files" (no backticks)
// and the `status` git command of the - Workspace: line.

const AGENTS = readdirSync(join(ROOT, 'plugin/agents')).filter((name) => name.endsWith('.md')).sort();

const MARKERS: Array<[string, RegExp]> = [
  ['a value that the user pastes', /\bpaste[sd]?\b/i],
  ['a row written outside a command', /\boutside a command\b/i],
  ['a roadmap.md row', /roadmap\.md|## Manual actions/],
  ['status and handoff that show the row', /`status` and `handoff`/],
  ['the handoff command', /`handoff`|\/specstral:handoff/],
  ['the status command', /\bspecstral status\b|\/specstral:status/],
  ['a credential named in a summary', /credential in (?:their|its) summary/i],
];

test('M-035.AC-01: no line of an agent file names a pasted value, a roadmap.md row, or status and handoff', () => {
  assert.ok(AGENTS.length >= 7, AGENTS.join(' '));
  for (const name of AGENTS) {
    const lines = readFileSync(join(ROOT, 'plugin/agents', name), 'utf8').replaceAll('\r\n', '\n').split('\n');
    for (const [kind, re] of MARKERS) {
      const at = lines.findIndex((l) => re.test(l));
      assert.equal(at, -1, `agents/${name}:${at + 1} names ${kind}: ${lines[at]?.slice(0, 120)}`);
    }
  }
});
