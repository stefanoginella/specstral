import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// Reproduction tests of the M-045 review: what the release prompts say about the command that
// resumes a stopped combined release (F-01), the questions that may follow the reply to the gate-2
// list (F-03), and the rows that count as new (F-10). Each rule is found by its content.

const plugin = (file: string): string => readFileSync(join(ROOT, 'plugin', file), 'utf8');
const SKILL = 'skills/release/SKILL.md';
const ORDER = 'references/release-order.md';
const COMBINED = 'references/release-combined.md';
const STOPPED = 'references/release-stopped.md';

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
// left in the files of the release commit (F-42, F-43). The look for them (git status) and the
// question can stand in two lines, and the question in release-stopped.md (M-046, I-009 D-20). A
// commit of the user is a choice only when none of these is one of the changes: the `released` state
// (F-46), a new release section (M-046 D-10), and the next version (M-046 D-15).
test('M-045.AC-11 F-44, M-046.AC-03: before its list, each release asks about an uncommitted change in the files of the release commit, to put it back, or to stop for a commit only when the released state, a new release section, and the next version are none of the changes, puts nothing back outside that question, and counts no earlier answer', () => {
  const files = [SKILL, ORDER, STOPPED].filter((f) => existsSync(join(ROOT, 'plugin', f)));
  // One line per bullet, with its deeper lines.
  const lines = files.flatMap((f) => plugin(f).replace(/\n {2,}(?=\S)/g, ' ').split('\n'));
  const look = lines.find((l) => /`git status --porcelain\b/.test(l));
  assert.ok(look, 'no rule of the single release text looks for an uncommitted change');
  assert.match(look, /\bbefore the (?:gate-2 |release )?list\b/i, `the look does not come before the list: ${look}`);
  for (const file of [/\broadmap\.md`/, /`CHANGELOG\.md`/, /\bversion[_ ]files\b/, /\brecords?\b/]) assert.ok(lines.some((l) => file.test(l) && /\bfiles of the release commit\b/i.test(l)), `no line names ${file} as a file of the release commit`);
  const rule = lines.find((l) => /\buncommitted\b|\bgit status --porcelain\b/i.test(l) && /\bput\b[^.]*\bback\b/.test(l) && /\bquestion\b/.test(l));
  assert.ok(rule, 'no rule of the single release text asks about an uncommitted change and puts it back');
  for (const l of [look, rule]) assert.doesNotMatch(l, /\bafter the (?:gate-2 |release )?(?:list|yes)\b/i, `a part of the rule waits for the list or its yes: ${l}`);
  assert.match(rule, /\bask\b[^:]*\bquestion\b/, `the rule asks no question: ${rule}`);
  assert.match(rule, /\buser commits\b/, `the choice to stop for a commit of the user is gone: ${rule}`);
  const parts = rule.split(/(?<=\.) (?=[A-Z])/);
  const asks = parts.filter((s) => /\bask\b[^:]*\bquestion\b/.test(s));
  assert.equal(asks.length, 1, `not one sentence asks the question: ${rule}`);
  assert.doesNotMatch(asks[0]!, /\b(?:no|not|never|without)\b[^.;]*\bquestion\b/i, `the question is turned off: ${asks[0]}`);
  // Each put-back is one of two choices, or is what the next sentence comes after.
  const outside = parts.filter((s) => /\bput\b[^.]*\bback\b/i.test(s) && !/\bor\b[^.]*\b(?:end|stop)\b/.test(s) && !/\b(?:after|a|the) put-back\b/i.test(s));
  assert.deepEqual(outside, [], 'a file is put back outside the question');
  const commit = parts.filter((s) => /\buser commits\b/.test(s));
  for (const s of commit) assert.match(s, /\b(?:else|otherwise|without it|not one of them|no such state)\b/i, `a commit of the user is offered also for the released state, a new section, or the next version: ${s}`);
  assert.match(lines.join('\n'), /\b(?:earlier|first|previous) answers? (?:does|do) not count\b|\bno (?:earlier|first|previous) answer counts\b/i, 'an earlier answer is not ruled out');
});
