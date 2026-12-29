import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// Q-050: work that the agents could not finish stays open. Each rule is checked in the sentence that holds it, or in
// the few sentences around it, so a rule that leaves, loses its condition, or says the opposite fails. The rules can
// stand in step 6 or the fix loop of build-rules.md, or in ac-changes.md. The eval case build-unfinished-item checks
// the behavior of a rerun.

const BUILD = 'references/build-rules.md';
const CHANGES = 'references/ac-changes.md';
const lines = (file: string): string[] => readFileSync(join(ROOT, 'plugin', file), 'utf8').split('\n');
const indent = (line: string): number => line.length - line.trimStart().length;

function own(file: string, start: string): string {
  const found = lines(file).filter((l) => l.trimStart().startsWith(start));
  assert.equal(found.length, 1, `plugin/${file} has ${found.length} lines that start with "${start}"`);
  return found[0]!;
}

// The top-level bullets of ## Invariants of ac-changes.md, each with its nested lines.
function changeBullets(): string[] {
  const all = lines(CHANGES);
  const from = all.indexOf('## Invariants');
  assert.notEqual(from, -1, `plugin/${CHANGES} has no ## Invariants`);
  const to = all.findIndex((l, i) => i > from && l.startsWith('## '));
  const bullets: string[] = [];
  for (const line of all.slice(from + 1, to).filter((l) => l.trim() !== '')) {
    if (indent(line) === 0 && line.startsWith('- ')) bullets.push(line);
    else bullets[bullets.length - 1] += `\n${line}`;
  }
  return bullets;
}

const STEP_1 = '1. `specstral set <ID> building`';
const STEP_6 = '6. Implement and refactor';
const FIX_LOOP = '- The fix loop:';

// The texts that can hold a rule of this unit, one per bullet.
const rules = (): string[] => [own(BUILD, STEP_1), own(BUILD, STEP_6), own(BUILD, FIX_LOOP), ...changeBullets()];
const sentences = (text: string): string[] => text.split(/(?<=\.) |\n/);

interface Rule {
  sentence: string;
  // The sentence with the 2 before and the 2 after it, in the same bullet.
  around: string;
  bullet: string;
}

// The sentences that match every part.
function find(what: string, ...parts: RegExp[]): Rule[] {
  const found = rules().flatMap((bullet) => {
    const all = sentences(bullet);
    return all.flatMap((sentence, i) => (parts.every((p) => p.test(sentence)) ? [{ sentence, around: all.slice(Math.max(0, i - 2), i + 3).join(' '), bullet }] : []));
  });
  assert.ok(found.length > 0, `no sentence of the build rules says ${what}`);
  return found;
}

// One of the rules found must hold every part in the given text.
function oneSays(found: Rule[], where: keyof Rule, what: string, ...parts: RegExp[]): void {
  assert.ok(found.some((r) => parts.every((p) => p.test(r[where]))), `${what}: ${found.map((r) => r[where]).join('\n---\n')}`);
}

const UNFINISHED = /`open:`|\bunfinished\b|\bundelivered\b|\bnot (?:delivered|finished|done)\b|\bstill open\b|\bstays open\b/;
const TRIES = /\bat most (?:2|two) (?:more|further|extra)\b/;
const REOPEN = /\b(?:opens?|opened) (?:the )?(?:`?review`? (?:item )?)?again\b|\breopen(?:s|ed)?\b/;

// --- AC-01: an undelivered item stays open, gets at most 2 more tries, and stops nothing else ---

test('Q-050.AC-01: an item that the implementer names under open: stays open, and the other items of the run close', () => {
  const found = find('what an item under `open:` of the return does', /`open:`/);
  oneSays(found, 'around', 'an item under open: does not stay open', /\b(?:stays?|remains?|kept|keeps?|leaves?|left)\b[^.;]*\bopen\b(?!:)|\b(?:never|not|no)\b[^.;]*\bcloses?\b|\bcloses?\b[^.;]*\b(?:except|but not|not)\b/);
  oneSays(found, 'around', 'the other items do not close', /\bcloses?\b[^.;]*\b(?:others?|rest|delivered|except|but)\b|\b(?:others?|rest|delivered)\b[^.;]*\bcloses?\b/);
  for (const r of found) assert.doesNotMatch(r.sentence, /\b(?:never|not) (?:stays?|kept|left|keeps?|leaves?)\b[^.;]*\bopen\b|`open:` (?:also )?closes?\b/);
});

test('Q-050.AC-01: an unfinished item gets at most 2 more tries, right after its run, and then the next group or task starts, also when the item is still open', () => {
  const found = find('at most 2 more tries', TRIES);
  oneSays(found, 'around', 'the tries do not come right after the run', /\b(?:right|directly|straight|immediately) after\b|\bat once\b|\bright away\b|\bbefore the next (?:group|task|item|agent)\b/);
  oneSays(found, 'around', 'the next group or task does not start with the item still open', /\bnext (?:group|task|item)\b[^.;]*\b(?:also|even)\b[^.;]*\b(?:open|unfinished|red)\b|\b(?:also|even)\b[^.;]*\b(?:open|unfinished|red)\b[^.;]*\bnext (?:group|task|item)\b/);
  for (const r of found) assert.doesNotMatch(r.around, /\bnext (?:group|task|item)\b[^.;]*\b(?:only (?:when|after)[^.;]*\bcloses?|waits|never starts)\b/);
});

test('Q-050.AC-01: a stop case gets no such try: a wrong AC test, a major HOW choice, and a live write keep their own rule', () => {
  const found = find('at most 2 more tries', TRIES);
  oneSays(found, 'around', 'the tries do not leave out the stop cases', /\bstop cases?\b|\bwrong AC tests?\b[^.]*\bHOW choices?\b[^.]*\blive writes?\b/, /\b(?:own|its|their) rules?\b|\bexcept\b|\bunless\b|\bother\b|\bnot (?:for|a|in)\b|\bno (?:more )?(?:try|tries)\b/);
});

test('Q-050.AC-01: the fix loop of verify gives no more tries to an unfinished item', () => {
  assert.match(own(BUILD, FIX_LOOP), /\bfailed verify check \(not [^)]*\b(?:unfinished|undelivered|open|`?waits:?`?)(?![\w-])[^)]*\)/);
});

test('Q-050.AC-01, Q-050.AC-02: an implementer that returns an unfinished item is a reason to read ac-changes.md', () => {
  assert.match(own(BUILD, '- `<plugin root>/references/ac-changes.md`:'), /`open:`|\bunfinished\b|\bundelivered\b|\bnot (?:delivered|finished|done)\b|\bstill open\b/);
});

// --- AC-02: the item waits with its failing check, and one late question asks about it ---

test('Q-050.AC-02: the item that is still open after the tries gets a waits: mark that names its failing check', () => {
  const found = find('that the waits: mark names the failing check', /\bwaits:/, /\bfailing (?:AC )?(?:check|test)\b|\b(?:check|test) that fails\b/);
  oneSays(found, 'around', 'the mark is not the one of an unfinished item', UNFINISHED);
});

const ANSWERS = [/\bhint\b/, /\bchange(?:s|d)? (?:of )?(?:(?:the|its|an|that) (?:AC|criterion)|AC-)/, /\b(?:leaves?|left|stays?|keeps?)\b[^.;]*\bopen\b/];

test('Q-050.AC-02: the question gives the failing check and what was tried, and offers a new try with a hint, a change of the AC, and leaving the item open', () => {
  const found = find('that the user can give a hint', /\bhint\b/);
  oneSays(found, 'around', 'the question has no failing check, or not what was tried', /\bfailing (?:AC )?(?:check|test)\b|\b(?:check|test) that fails\b/, /\bwhat (?:was|the (?:agents?|runs?|tries))\b[^.;]*\btried\b|\btried\b|\bthe tries\b/);
  oneSays(found, 'around', 'the question does not offer its three answers', /\btry again\b|\bnew try\b|\banother try\b/, ...ANSWERS);
});

test('Q-050.AC-02: the question about an unfinished item comes after the review and the checks, and nothing is pushed while it is red', () => {
  const found = find('that the user can give a hint', /\bhint\b/);
  // The question stands in the bullet of the waiting changes, or its own bullet says that the item waits like one.
  const late = /^- Waiting change\b|\b(?:like|as) a waiting (?:AC )?change\b|\bafter\b[^.;]*\breview\b[^.;]*\bchecks?\b/;
  oneSays(found, 'bullet', 'the question does not wait for the review and the checks', late, UNFINISHED);
  oneSays(found, 'bullet', 'an unfinished item can be pushed while it is red', /\b(?:[Nn]o|[Nn]ever a?) ?push\b[^.;]*\bred\b|\b[Nn]othing is pushed\b[^.;]*\bred\b|\b[Nn]ever push\b[^.;]*\bred\b|\b(?:like|as) a waiting (?:AC )?change\b/);
  const waiting = changeBullets().find((b) => b.startsWith('- Waiting change:'));
  assert.ok(waiting, 'no bullet holds the rules of a waiting change');
  assert.match(waiting, /\bwaits for all other work\b[^.]*\breview\b[^.]*\bchecks\b/);
  assert.match(waiting, /\bNo push while it is red\b/);
});

test('Q-050.AC-02: a rerun asks about the unfinished item again before any new try', () => {
  const found = find('that a rerun starts no new try before the answer', /\b(?:reruns?|later session)\b/, /\b(?:try|tries)\b/);
  oneSays(found, 'sentence', 'a rerun can try before the answer', /\b(?:no|never)\b[^.;]*\b(?:try|tries)\b|\bbefore (?:any|a|each|every|the)\b[^.;]*\b(?:try|tries)\b|\b(?:try|tries)\b[^.;]*\bonly after\b/, /\basks?\b|\banswer\b|\bquestion\b/);
});

// --- AC-03: an answer that leaves code to write opens the review item again ---

test('Q-050.AC-03: the answer opens the review item again in the edit that removes the waits: mark, and it closes after the review of the late code', () => {
  const found = find('that the `review` item opens again', /\breview\b/, REOPEN);
  oneSays(found, 'around', 'the item opens in another edit than the one that removes the mark', /\b(?:same|one|that|this) edit\b/, /\bmark\b|`waits:`/);
  oneSays(found, 'around', 'the item does not wait for the review of the late code', /\bcloses?\b[^.;]*\bafter\b[^.;]*\b(?:re-)?review\b|\bopen until\b[^.;]*\b(?:re-)?review(?:ed)?\b/);
  for (const r of found) assert.doesNotMatch(r.sentence, /\b(?:never|not) (?:opens?|opened) again\b|\bnever reopens?\b/i);
});

test('Q-050.AC-03: the review item opens again when code is left to write, after a yes, after a no, and for an unfinished item', () => {
  const found = find('that the `review` item opens again', /\breview\b/, REOPEN);
  // One sentence for every answer that leaves code to write, or a sentence in each of the three places.
  const all = found.some((r) => /\b(?:an|any|each|every) answer\b[^.;]*\bcode\b|\bcode\b[^.;]*\b(?:an|any|each|every) answer\b/i.test(r.sentence) && !/\bonly after a (?:yes|no)\b/i.test(r.sentence));
  const each = [/\bAfter a yes\b/, /\bAfter a no\b/, /\bhint\b|\bunfinished\b/].every((place) => rules().some((b) => b.split('\n').some((l) => place.test(l) && /\breview\b/.test(l) && REOPEN.test(l))));
  assert.ok(all || each, `an answer that leaves code to write can leave the review item closed: ${found.map((r) => r.sentence).join('\n---\n')}`);
});
