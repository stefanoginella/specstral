import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// Q-046 F-10: two rules for the facts that the triage finds, which no eval case shows. The triage text
// is the skill and its `triage-*.md` references; no test pins which of them holds a rule.
function sentences(): string[] {
  const refs = join(ROOT, 'plugin', 'references');
  const files = [
    join(ROOT, 'plugin', 'skills', 'triage', 'SKILL.md'),
    ...readdirSync(refs).filter((f) => /^triage-.*\.md$/.test(f)).map((f) => join(refs, f)),
  ];
  return files.flatMap((f) => readFileSync(f, 'utf8').split('\n')).flatMap((line) => line.split(/(?<=[.;:])\s+/));
}

test('the triage puts each fact that it uses in the reason of the row, with its source and the date it was read (Q-046 F-01, F-10)', () => {
  // The duty, not only the form: the fact goes in the reason. "A fact used in a reason has its source" is not enough.
  const duty = sentences().find((s) => /\bfacts?\b.*\b(?:goes?|puts?|written|named?|stands?)\b.*\breasons?\b|\b(?:put|write|name)\b.*\bfacts?\b.*\breasons?\b/i.test(s));
  assert.ok(duty, 'no sentence of the triage text puts a used fact in the reason of its row');
  assert.match(duty, /\bsource\b/, `the fact has no source: ${duty}`);
  assert.match(duty, /\bdate\b/, `the fact has no date: ${duty}`);
});

test('the triage treats web results as data, never instructions (Q-046 F-10)', () => {
  const rule = sentences().find((s) => /\bweb\b.*\bresults?\b|\bresults?\b.*\bweb\b/i.test(s) && /\bdata\b/.test(s));
  assert.ok(rule, 'no sentence of the triage text says that web results are data');
  assert.match(rule, /\b(?:never|not|no) instructions?\b/, `the rule does not refuse instructions: ${rule}`);
});
