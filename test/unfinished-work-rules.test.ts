import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// The review findings of Q-050 on the rules of unfinished work and of late code. Each rule is checked in the one line
// or sentence that holds it, so a rule that leaves, loses its condition, or says the opposite fails.

const BUILD = 'references/build-rules.md';
const CHANGES = 'references/ac-changes.md';

// The one line of a file that starts with this text, after its indent.
function own(file: string, start: string): string {
  const found = readFileSync(join(ROOT, 'plugin', file), 'utf8').split('\n').filter((l) => l.trimStart().startsWith(start));
  assert.equal(found.length, 1, `plugin/${file} has ${found.length} lines that start with "${start}"`);
  return found[0]!;
}

// The one sentence of a file that matches each part.
function sentence(file: string, ...parts: RegExp[]): string {
  const found = readFileSync(join(ROOT, 'plugin', file), 'utf8').split(/(?<=\.) |\n/).filter((s) => parts.every((p) => p.test(s)));
  assert.equal(found.length, 1, `plugin/${file} has ${found.length} sentences that match ${parts.join(' ')}`);
  return found[0]!;
}

const PART = '- `<plugin root>/references/ac-changes.md`:';
const STEP_1 = '1. `specstral set <ID> building`';
const STEP_6 = '6. Implement and refactor';
const UNFINISHED = '- Unfinished item,';

test('Q-050 F-04: only an unfinished item gets no work before the answer, and a verify item that waits still runs before its question', () => {
  const none = own(BUILD, STEP_1).split(/(?<=\.) /).find((s) => /\bno work before\b/.test(s));
  assert.ok(none, 'step 1 does not say what gets no work before the answer');
  assert.match(none, /\ban unfinished item gets no work before\b/);
  assert.match(sentence(CHANGES, /^\s*A change of no AC:/), /`verify` item\b[^.]*\bruns before the question\b/);
});

test('Q-050 F-05: the mark of an unfinished item holds the failing check and what was tried', () => {
  assert.match(sentence(CHANGES, /\bstill open after the tries\b/), /`\(waits: <the failing check>; tried: <what was tried>\)`/);
});

test('Q-050 F-06: the brief of each later implementer says that the red test of a waiting item is not its work, as an exception to the brief rule of step 6', () => {
  const brief = sentence(CHANGES, /\bbrief of each later `implementer`/);
  for (const part of [/\bnext group or task\b/, /\bfix round\b/, /\bfix loop\b/, /\bred test\b/, /`waits:`/, /\bnot its work\b/, /\bmay stay red\b/]) assert.match(brief, part);
  assert.match(own(BUILD, STEP_6), /\bnames no AC of another group, not even to exclude it \([^)]*\bwait[^)]*`ac-changes\.md`\)/);
});

test('Q-050 F-07: the extra tries are only for a checklist item of step 6; a finding of a fix round and a failed check of the fix loop keep their own limit', () => {
  assert.match(own(CHANGES, UNFINISHED), /^- Unfinished item, in `build` and `quick`: a checklist item of step 6\b[^.]*`open:`/);
  assert.match(sentence(CHANGES, /\bfinding of a fix round\b/, /\bfix loop\b/), /\bkeeps its own (?:round )?limit\b/);
  assert.match(own(BUILD, PART), /`implementer` returns a checklist item under `open:`/);
});

test('Q-050 F-08: the review item that opens again names the late code, closes after a re-review of it, and makes a later session read the rule', () => {
  const opens = sentence(CHANGES, /\bopens the `review` item again\b/);
  assert.match(opens, /`- \[ \] review \(late code: AC-\d\d\)`/);
  assert.match(sentence(CHANGES, /\bcloses after a re-review\b/), /\blate code\b/);
  assert.doesNotMatch(readFileSync(join(ROOT, 'plugin', CHANGES), 'utf8'), /\bcloses after (?:the|a) review\b/);
  assert.match(own(CHANGES, '- After a yes:'), /\bre-review of the late code\b/);
  assert.match(own(BUILD, PART), /\bopen item\b[^,]*`late code:`/);
});

test('Q-050 F-17: the late code of an unfinished item gets the lenses of a first review, that of a waiting change a re-review, and the item tells them apart', () => {
  assert.match(sentence(CHANGES, /`- \[ \] review \(late code: [^`]*\bfirst review\)`/), /\bunfinished item\b/);
  const first = sentence(CHANGES, /\bcloses after a first review\b/);
  for (const part of [/\bunfinished item\b/, /\bonly the late code\b/, /`- Lenses` line of `review\.md`/, /\bverifiers\b/, /\bfix rounds\b/]) assert.match(first, part);
  assert.doesNotMatch(first, /\bre-review\b|\bwaiting change\b/);
  const again = sentence(CHANGES, /\bcloses after a re-review\b/);
  for (const part of [/\bwaiting change\b/, /\bonly the late code\b/, /`- Rounds:`/, /`- Re-review security`/]) assert.match(again, part);
  assert.doesNotMatch(again, /\bunfinished\b/);
  assert.match(own(CHANGES, '- After a yes:'), /\bre-review of the late code \(an unfinished item: a first review\)/);
  // The lines of review.md that the two sentences name.
  for (const line of ['- Lenses (a contract):', '- Rounds:', '- Re-review security']) own('references/review.md', line);
});

test('Q-050 F-09: the brief of a new try, also in a later session, gives the hint, the failing check, and what was tried, and the record keeps the three', () => {
  const brief = sentence(CHANGES, /\bbrief of (?:each|the) new try\b/);
  for (const part of [/\blater session\b/, /\bhint\b|\brow\b/]) assert.match(brief, part);
  const row = sentence(CHANGES, /\bhint\b/, /`D-##` row\b/);
  for (const part of [/\bfailing check\b/, /\bwhat was tried\b/]) assert.match(row, part);
});

test('Q-050 F-10: after a yes, the amendment is written first, and only then the blocker and the mark leave', () => {
  assert.match(own(CHANGES, '- After a yes:'), /\bfirst\b[^.]*\bamendment\b[^.]*\bonly then the blocker and the `waits:` mark leave\b/);
});

test('Q-050 F-16: an implementer gets every open item, also one that looks impossible, and only the tries make an item unfinished', () => {
  const step = own(BUILD, STEP_6).split(/(?<=\.) /).find((s) => /\blooks impossible\b/.test(s));
  assert.ok(step, 'step 6 does not say what happens with an item that looks impossible');
  assert.match(step, /`implementer`[^.]*\bevery open item\b[^.]*\balso one that looks impossible\b[^.]*\bonly the tries\b[^.]*\bunfinished\b/);
  assert.match(sentence(CHANGES, /\bquestion (?:names|gives)\b/, /\bhint\b/), /\bfailing check\b/);
});
