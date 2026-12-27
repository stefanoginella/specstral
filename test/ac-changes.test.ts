import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// Q-047 (.specstral/quick/Q-047-fewer-stops-for-ac-changes.md): build, quick, and uat make a safe change
// of an AC or its test with no question (AC-01), ask about a weaker or unclear one alone and last
// (AC-02), and still stop in the other cases (AC-03); uat asks no second question about a change that
// the user asked for (AC-04); the last summary and the release list name each accepted change (AC-05);
// and the review reports one that makes an AC weaker (AC-06). The rule has one home,
// plugin/references/ac-changes.md (D-07); each part of it is found by its content.
// The eval cases that check the behavior: build-ac-test-fix (AC-01, AC-05), build-weaker-ac (AC-02),
// build-departure, build-how, and build-live-write (AC-03), uat-small-change and uat-done-change
// (AC-04), release-accepted-changes (AC-05), and review-weakened-ac (AC-06).

const PLUGIN = join(ROOT, 'plugin');
const HOME = 'references/ac-changes.md';
const COMMANDS = ['build', 'quick', 'uat'];

const plugin = (file: string): string => {
  assert.ok(existsSync(join(PLUGIN, file)), `plugin/${file} does not exist`);
  return readFileSync(join(PLUGIN, file), 'utf8');
};

// The files that a skill can read: its own, and each reference that one of them names.
function filesOf(skill: string, follow = (_name: string): boolean => true): string[] {
  const queue = [`skills/${skill}/SKILL.md`];
  const seen = new Set<string>();
  for (let file = queue.shift(); file !== undefined; file = queue.shift()) {
    if (seen.has(file)) continue;
    seen.add(file);
    for (const m of plugin(file).matchAll(/\b([\w-]+\.md)\b/g)) {
      if (follow(m[1]!) && existsSync(join(PLUGIN, 'references', m[1]!))) queue.push(`references/${m[1]!}`);
    }
  }
  return [...seen];
}

// The blocks of a text: a paragraph or a bullet, with the lines indented under it. A line under a bullet is
// also a block of its own, so a rule is found with or without its parent.
function blocks(text: string): string[] {
  const found: string[] = [];
  for (const line of text.split('\n')) {
    if (/^\s+\S/.test(line) && found.length > 0) found[found.length - 1] += `\n${line}`;
    else if (line.trim() !== '') found.push(line);
  }
  return [...found, ...found.flatMap((b) => (b.includes('\n') ? b.split('\n') : []))];
}

function section(file: string, name: string): string {
  const part = plugin(file).split(/^(?=## )/m).find((s) => s.startsWith(`## ${name}\n`));
  assert.ok(part, `plugin/${file} has no ## ${name}`);
  return part.slice(part.indexOf('\n') + 1);
}

const rule = (): string[] => blocks(section(HOME, 'Invariants'));

// One of the blocks holds every part of a rule.
function holds(list: string[], what: string, ...parts: RegExp[]): void {
  assert.ok(list.some((b) => parts.every((p) => p.test(b))), `no block says ${what}: ${parts.join(' ')}`);
}

const NO_QUESTION = /\b(?:no|without (?:a|any|its)|not (?:a|one)) (?:second )?question\b|\bnever asks?\b|\basks? nothing\b|\bwithout asking\b/i;

// --- AC-01 ---

test('Q-047.AC-01: build, quick, and uat read the rule of AC changes, and build-rules.md names it as a part with its condition', () => {
  const line = section('references/build-rules.md', 'Parts').split('\n').find((l) => l.startsWith('- ') && l.includes('ac-changes.md'));
  assert.ok(line, '## Parts of build-rules.md does not name ac-changes.md');
  assert.match(line, /\bchang/);
  assert.match(line, /\bACs?\b/);
  assert.match(line, /\btests?\b/);
  for (const skill of COMMANDS) assert.ok(filesOf(skill).includes(HOME), `${skill} cannot reach plugin/${HOME}`);
});

test('Q-047.AC-01: a change that corrects a wrong AC test, makes an AC stricter or clearer, or adds a missing case inside the approved goal and scope needs no question', () => {
  holds(rule(), 'which changes need no question', NO_QUESTION, /\bwrong\b[^.;\n]*\btest\b|\btest\b[^.;\n]*\bwrong\b/i, /\bstricter\b/i, /\bclearer\b/i, /\bmissing case\b/i, /\bgoal\b[^.;\n]*\bscope\b/i);
  holds(rule(), 'that the session takes its recommended option', /\boptions?\b[^.;\n]*\brecommend|\brecommend[^.;\n]*\boptions?\b/i);
});

test('Q-047.AC-01: a missing case can be a new AC, and a quick stays at 6 ACs or fewer (D-03)', () => {
  holds(rule(), 'that a missing case can be a new AC, with the limit of a quick', /\bnew AC\b/, /\bquick\b/, /\b(?:6|six) ACs?\b/);
});

test('Q-047.AC-01: a test fix is safe only when the approved AC text already asks for what the corrected test checks, else it is a change of the AC (D-05)', () => {
  holds(rule(), 'when a test fix is safe', /\btest\b/, /\bonly (?:when|if)\b/, /\bapproved\b[^.;\n]*\bAC\b[^.;\n]*\balready\b|\balready\b[^.;\n]*\bapproved\b[^.;\n]*\bAC\b/, /\b(?:else|otherwise|any other)\b/i);
});

test('Q-047.AC-01: the amendment line says that no question was asked, why, and the options not taken, and then come the new approval and the new AC-test commit with its record', () => {
  const text = section(HOME, 'Invariants');
  assert.match(text, /- D-##: <[^>\n]+> \(no question asked: <[^>\n]+>; not taken: <[^>\n]+>\)/);
  const steps = /\bamendment\b[\s\S]*\bdefined --approve\b[\s\S]*\bspecstral set <ID> building\b[\s\S]*\bAC-test commit\b[\s\S]*--ac-tests\b/i;
  assert.ok([text, section('references/build-rules.md', 'Invariants')].flatMap(blocks).some((b) => steps.test(b)), 'no block has the amendment, the approval, building, the AC-test commit, and its record in this order');
});

test('Q-047.AC-01: a quick is approved only after the user\'s yes, or by the rule of AC changes, and its amendment goes in ### Amendments', () => {
  const quick = blocks(plugin('skills/quick/SKILL.md'));
  holds(quick, 'when a quick is approved', /`specstral set Q-### defined --approve`/, /\bonly\b[^.]*\byes\b/, /ac-changes\.md|\baccepted change\b|\bno question asked\b/);
  holds(quick, 'where the amendment of a quick goes', /`### Amendments`/, /- D-##: </);
});

test('Q-047.AC-01: no plugin text still says that each AC-test fix is a gate-3 question, or that a denied edit of an AC test is asked', () => {
  const files = ['skills', 'references', 'agents'].flatMap((d) => readdirSync(join(PLUGIN, d), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.md')).map((f) => `${d}/${f}`));
  const old = /\b(?:wrong AC test|AC-test fix)\b[^.;\n]{0,30}(?:\bis (?:a )?|: )gate[- ]3\b|\bdenies an edit of an AC test, write the `Gate 3:` blocker\b/i;
  assert.deepEqual(files.filter((f) => old.test(plugin(f))), []);
});

// --- AC-02 ---

test('Q-047.AC-02: a weaker or unclear change waits: all other work, with the review and the checks, comes first, and the item of the AC stays open and names the wait', () => {
  holds(rule(), 'that a weaker or unclear change waits for all other work', /\bweaker\b/, /\bunclear\b/, /\b(?:all|every|each|the) other (?:work|items?)\b|\brest of the work\b/i, /\breview\b/, /\bchecks?\b|\bverify\b/);
  holds(rule(), 'that the item stays open and names the wait', /\bitem\b[^.;\n]*\bopen\b|\bopen\b[^.;\n]*\bitem\b/i, /\bitem\b[^.;\n]*\bwait/i);
});

test('Q-047.AC-02: the question is about the change alone, with the AC line and the run evidence, and its blocker is written only right before it (D-08)', () => {
  holds(rule(), 'what the question holds', /\balone\b|\bonly (?:about )?this (?:one )?change\b/i, /\bAC(?:'s)? line\b|\bline of the AC\b/, /\brun evidence\b|\bevidence of (?:the|a) run\b/);
  holds(rule(), 'when the blocker is written', /- Gate 3:/, /\bonly then\b|\b(?:only|right|just|directly) (?:right |just )?before\b|\blast\b/i);
});

test('Q-047.AC-02: a mixed change is split: its strict part is made, its weak part waits, and an unclear change counts as weaker (D-02)', () => {
  holds(rule(), 'that a mixed change is split', /\bsplit\b|\bmixed\b/i, /\bstrict(?:er)? part\b/i, /\bweak(?:er)? part\b[^.;\n]*\bwaits?\b/i);
});

test('Q-047.AC-02: no push while a change waits and its AC test is red (D-06), and without a yes the AC stays as approved', () => {
  holds(rule(), 'that nothing is pushed while the test is red', /\b(?:no|never|not)\b[^.;\n]*\bpush/i, /\bred\b/, /\bwait/);
  holds(rule(), 'that the AC stays without a yes', /\b(?:without a|no) yes\b|\bafter a no\b/i, /\bAC\b[^.;\n]*\b(?:stays?|keeps?)\b/);
});

// --- AC-03 ---

test('Q-047.AC-03: a change so big that it needs a new define, or that breaks a routing rule in a quick, still stops at once', () => {
  holds(rule(), 'that a big change stops', /\bdefine\b/, /\brouting\b/, /\bquick\b/, /\bstops?\b/i);
});

test('Q-047.AC-03: build, quick, and uat still ask about a departure from a spec decision, a major HOW choice that no file answers, and a live write', () => {
  for (const skill of COMMANDS) {
    const text = filesOf(skill, (n) => !/release/.test(n)).flatMap((f) => blocks(plugin(f)));
    holds(text, `that ${skill} asks about a departure and a HOW choice`, /\bdeparture from a spec `D-##`/, /\bmajor HOW choice\b/i, /\bgate[- ]3 questions?\b|\bask/i);
    holds(text, `that ${skill} makes no live write without a yes`, /\bLive write\b/, /\bwithout the user's yes\b/);
  }
  const text = section(HOME, 'Invariants');
  for (const stop of [/\bdeparture\b/, /\bHOW choice\b/, /\blive write\b/i]) assert.match(text, stop, 'the rule of AC changes does not name each case that still stops');
});

// --- AC-04 ---

test('Q-047.AC-04: uat makes a small change that the user asked for with no second question, still only about 1 AC and no new screen, and the amendment says who asked (D-09)', () => {
  const uat = blocks(section('skills/uat/SKILL.md', 'Invariants'));
  holds(uat, 'that a small change needs no second question', /\bSmall change\b/, /\babout 1 AC, no new screen\b/, NO_QUESTION);
  assert.deepEqual(uat.filter((b) => /\bSmall change\b[^.\n]*(?<!\bno )\bgate 3\b/.test(b)), [], 'the small change is still a gate-3 question');
  const amendment = [...uat, ...rule()];
  holds(amendment, 'that the amendment names the user\'s request', /\bamendment\b/i, /\buser (?:has )?asked\b|\basked for (?:it )?by the user\b/i);
});

test('Q-047.AC-04: on a done milestone, a small change that the user asks for reopens it with no gate-3 question', () => {
  const done = blocks(section('references/uat-done.md', 'Invariants'));
  assert.deepEqual(done.filter((b) => /\bsmall change\b/i.test(b) && /\bask the gate-3 question\b|\bapproved small change\b/i.test(b)), []);
  holds(done, 'that such a change reopens the milestone', /\bsmall change\b/i, /\breopen/i, NO_QUESTION);
});

// --- AC-05 ---

const RELEASE = /^release-/;
const single = (): string[] => filesOf('release', (n) => RELEASE.test(n) && !/workspace|combined/.test(n));
const ACCEPTED = /\baccepted changes?\b|\bno question (?:was )?asked\b|\bwithout a question\b/i;

test('Q-047.AC-05: the last summary of build, quick, and uat names each accepted change with the options not taken', () => {
  for (const skill of COMMANDS) {
    const text = filesOf(skill, (n) => !/release/.test(n)).flatMap((f) => blocks(plugin(f)));
    holds(text, `that the summary of ${skill} names the accepted changes`, /\bsummary\b/, ACCEPTED, /\bnot taken\b/);
  }
});

test('Q-047.AC-05: the gate-2 list of a release names each accepted change of the unit, found by its amendment, with the options not taken and no choice (D-04)', () => {
  holds(single().flatMap((f) => blocks(plugin(f))), 'that the list names the accepted changes', ACCEPTED, /\bamendments?\b/i, /\bnot taken\b/, /\bno choice\b/);
});

test('Q-047.AC-05: the combined release names the accepted changes of each quick with its quick', () => {
  holds(blocks(plugin('references/release-combined.md')), 'that the combined list names them', ACCEPTED, /\beach quick\b/);
});

// --- AC-06 ---

test('Q-047.AC-06: the spec/intent lens compares each accepted change with the earlier AC and its earlier test, and reports a weaker AC as weakened-ac, High', () => {
  const lens = plugin('agents/reviewer.md').split(/^(?=### )/m).find((s) => s.startsWith('### spec/intent\n'));
  assert.ok(lens, 'the reviewer has no spec/intent lens');
  const list = blocks(lens);
  holds(list, 'the class', /^- Classes:/, /`weakened-ac`/);
  holds([lens], 'what the lens compares', ACCEPTED, /\b(?:earlier|previous|old|before)\b/, /\btests?\b/, /\bweaker\b/);
  holds(list, 'the severity', /\bweakened-ac\b|\bweaker\b/, /\bHigh\b/);
});

test('Q-047.AC-06: the fix of a weakened-ac finding brings the approved AC and its test back, and the weaker change waits for the user (D-10)', () => {
  const text = [HOME, 'references/review.md'].flatMap((f) => blocks(plugin(f)));
  holds(text, 'how a weakened-ac finding is fixed', /\bweakened-ac\b/, /\bback\b|\brestor/i, /\bapproved AC\b/, /\btest\b/, /\bwaits?\b/);
});
