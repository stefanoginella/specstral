import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import * as budget from '../scripts/check-budget.ts';
import { ROOT, read } from './helpers.ts';

// What the free checks see of the rules of the code map (M-052, .specstral/architecture/code-map.md ## Flow, ## What the
// session reads). The eval cases of test/code-map-graders.test.ts prove the behavior.

const PLUGIN = join(ROOT, 'plugin');

test('M-052.AC-08, M-052.AC-09: no run of build, quick, or uat loads test-quality.md each time, and none of uat loads the rules of a fix', () => {
  const row = (name: string) => budget.budgetRows(PLUGIN).find((r) => r.name === name)!.files;
  for (const name of ['build', 'quick', 'uat']) assert.equal(row(name).includes('references/test-quality.md'), false, `the load of ${name} counts test-quality.md`);
  assert.deepEqual(row('uat').filter((file) => /\/(?:build-rules|agents|review-uat|review-lead|worker-results)\.md$/.test(file)), []);
  // A row leaves out no file that the skill or a core file names for every run.
  assert.deepEqual([...budget.budgetIssues(PLUGIN), ...budget.missingPartIssues(PLUGIN)], []);
});

test('M-052.AC-01: build-rules.md names code-map.md in its parts', () => {
  const parts = /^## Parts\n([\s\S]*?)(?=^## )/m.exec(read(ROOT, 'plugin/references/build-rules.md'))![1]!;
  assert.match(parts, /^- `<plugin root>\/references\/code-map\.md`: \S/m);
});

// No eval case starts a checker in a unit with a code map.
test('M-052.AC-06: a rule of code-map.md gives the code map to the test writer and the implementers, and keeps it from the review lead, the reviewers, the merger, the verifiers, and the checker', () => {
  const rules = read(ROOT, 'plugin/references/code-map.md').split(/\n(?=- |## )/);
  assert.ok(rules.some((rule) => ['<code_map>', 'test-writer', 'implementer'].every((word) => rule.includes(word))), 'no rule names the tag and the agents that get it');
  const kept = rules.filter((rule) => ['review-lead', 'reviewer', 'merger', 'verifier', 'checker'].every((word) => rule.includes(word)));
  assert.ok(kept.some((rule) => /\b(?:no|not|never|none)\b/i.test(rule)), 'no rule keeps the code map from each of these five agents');
});
