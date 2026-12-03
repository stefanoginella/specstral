import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { caseInfo, loadCases, reach } from '../scripts/eval-reach.ts';
import { ROOT, tempDir } from './helpers.ts';

// Findings F-25 and F-26 of M-025 (.specstral/architecture/eval-reach.md): a file of a fixture dir that
// a named fixture's build.sh reads as ../<dir> also reaches the case, and the gh stub's PR log
// eval-gh-pr.jsonl names the stub.

test('repro: a fixture dir that a named fixture build.sh reads as ../<dir> is a fixture dir of the case', () => {
  const evals = tempDir();
  mkdirSync(join(evals, 'x'));
  writeFileSync(join(evals, 'x', 'case.yaml'), 'execution:\n  prompt: "/specstral:release Q-001 Q-002"\n');
  writeFileSync(join(evals, 'x', 'scaffold.sh'), 'bash "$(dirname "$0")/../_fixture/a/build.sh" two\n');
  for (const dir of ['a', 'b', 'c']) mkdirSync(join(evals, '_fixture', dir), { recursive: true });
  writeFileSync(join(evals, '_fixture', 'a', 'build.sh'), 'here="$(dirname "$0")"\nfixture="$here/../b"\ninstall -m 755 "$here/../c/eval-pre-commit" x\nspecstral="$here/../../../plugin/bin/specstral"\n');
  const [x] = loadCases(evals);
  assert.deepEqual(x?.fixtureDirs, ['a', 'b', 'c']);
});

test('repro: a change of _fixture/workspace-release reaches the workspace combined release cases', () => {
  const cases = loadCases(join(ROOT, 'evals'));
  const out = reach({ changes: [{ path: 'evals/_fixture/workspace-release/build.sh', lines: [{ sign: '+', line: 1, text: '# x' }] }], cases, map: { cases: {} }, hubs: {}, sampleText: '' });
  const combined = cases.filter((c) => c.name.startsWith('release-combined-workspace')).map((c) => c.name);
  assert.ok(combined.length >= 7);
  assert.deepEqual(combined.filter((n) => !out.has(n)), []);
});

test('repro: the gh stub PR log eval-gh-pr.jsonl names the gh stub', () => {
  assert.equal(caseInfo('y', '    target: { source: file, path: .git/eval-gh-pr.jsonl }\n', '').gh, true);
});
