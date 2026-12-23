import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// Reproduction tests of the M-045 review: what the release prompts say about the command that
// resumes a stopped combined release (F-01), the questions that may follow the reply to the gate-2
// list (F-03), and the rows that count as new (F-10). Each rule is found by its content.

const plugin = (file: string): string => readFileSync(join(ROOT, 'plugin', file), 'utf8');
const SKILL = 'skills/release/SKILL.md';
const ORDER = 'references/release-order.md';
const COMBINED = 'references/release-combined.md';

const sentences = (text: string): string[] => text.split('\n').flatMap((l) => l.split(/(?<=[.;]) /));

test('M-045 F-01: each resume command of a combined release names each ID of the set, also where a shared text writes one ID', () => {
  const rules = sentences(plugin(COMBINED)).filter((s) => /\bresume commands?\b/.test(s) && /\b(?:each|every) ID of the set\b/.test(s));
  assert.equal(rules.length, 1, `release-combined.md has ${rules.length} rules for the IDs of a resume command, not one`);
  assert.match(rules[0]!, /\b(?:each|every|any) resume command\b/i, 'the rule does not hold for each resume command');
  assert.match(rules[0]!, /`\/specstral:release <ID>`/, 'the rule does not name the one-ID form of the shared texts');
});

// The failure mode "a second question" of a `## Goal` section, to its semicolon or period.
function secondQuestion(file: string): string {
  const goal = /^## Goal\n([\s\S]*?)(?=^## )/m.exec(plugin(file))?.[1];
  assert.ok(goal, `${file} has no Goal section`);
  const clause = sentences(goal).find((s) => /\ba second question\b/.test(s));
  assert.ok(clause, `the Goal of ${file} names no second question`);
  return clause;
}

for (const file of [SKILL, COMBINED]) {
  test(`M-045 F-03: the Goal of ${file} calls no required question a failure: a code conflict, red CI on the merged head, and a reply that is unclear or holds no yes`, () => {
    const clause = secondQuestion(file);
    assert.match(clause, /\bexcept\b[^;]*\bcode conflict\b/, 'a code conflict is no exception');
    assert.match(clause, /\bexcept\b[^;]*\bred CI\b/, 'red CI on the merged head is no exception');
    const reply = /\bafter a clear yes\b/.test(clause) || (/\bunclear\b/.test(clause) && /\bno yes\b/.test(clause));
    assert.ok(reply, `an unclear reply, or one with no yes, is no exception: ${clause}`);
  });
}

test('M-045 F-10: a row is new when its ID starts no removed row line, so an ID in the text of another removed row does not hide it', () => {
  const rule = sentences(plugin(ORDER)).find((s) => /\bNew is\b/.test(s) && /\badded\b/.test(s));
  assert.ok(rule, 'release-order.md does not say which added row is new');
  assert.match(rule, /\bID (?:starts|begins|opens) no removed `- B-###:` line\b/, `the rule does not compare the ID with the start of the removed row lines: ${rule}`);
});

// The rule of the single release text about uncommitted changes that a stopped release, or the user,
// left in the files of the release commit (F-42, F-43): the line that reads the git status and puts
// a file back.
test('M-045.AC-11 F-44: before its list, each release asks about an uncommitted change in the files of the release commit, to put it back or to stop, and no earlier answer counts', () => {
  const rule = [SKILL, ORDER].flatMap((f) => plugin(f).split('\n')).find((l) => /`git status --porcelain\b/.test(l) && /\bput\b[^.]*\bback\b/.test(l));
  assert.ok(rule, 'no rule of the single release text looks for an uncommitted change and puts it back');
  assert.match(rule, /\bbefore the (?:gate-2 |release )?list\b/i, `the question does not come before the list: ${rule}`);
  assert.doesNotMatch(rule, /\bafter the (?:gate-2 |release )?(?:list|yes)\b/i, `a part of the rule waits for the list or its yes: ${rule}`);
  for (const file of [/\broadmap\.md`/, /`CHANGELOG\.md`/, /\bversion[_ ]files\b/, /\brecords?\b/]) assert.match(rule, file, `the rule leaves out a file of the release commit: ${rule}`);
  const parts = rule.split(/(?<=\.) (?=[A-Z])/);
  const asks = parts.filter((s) => /\bask\b[^:]*\bquestion\b/.test(s));
  assert.equal(asks.length, 1, `not one sentence asks the question: ${rule}`);
  assert.match(asks[0]!, /\bask\b[^:]*\bquestion\b.*\bput\b.*\bback\b.*\bor stop\b.*\buser commits\b/, `the question does not have the two choices, put back or stop for a commit of the user: ${asks[0]}`);
  assert.doesNotMatch(asks[0]!, /\b(?:no|not|never|without)\b/i, `the question is turned off: ${asks[0]}`);
  assert.deepEqual(parts.filter((s) => s !== asks[0] && /\bput\b[^.]*\bback\b/.test(s)), [], 'a file is put back outside the question');
  assert.match(rule, /\b(?:earlier|first|previous) answers? (?:does|do) not count\b|\bno (?:earlier|first|previous) answer counts\b/i, `an earlier answer is not ruled out: ${rule}`);
});
