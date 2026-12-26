import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// Q-047 F-22: each rule of the AC changes, checked in the one bullet that holds it, so a rule that moves, loses its
// condition, or says the opposite fails (test/ac-changes.test.ts finds the rules anywhere in a file). The cases of
// the review findings F-01, F-02, F-04, F-06 to F-09, F-12, F-14, F-16, F-18, F-27, F-43, F-45 to F-47, and F-57 to F-59 are here too.

const HOME = 'references/ac-changes.md';
const lines = (file: string): string[] => readFileSync(join(ROOT, 'plugin', file), 'utf8').split('\n');
const indent = (line: string): number => line.length - line.trimStart().length;

// The one line of a file that starts with this text (after its indent), with the lines nested under it.
function item(file: string, start: string): string[] {
  const all = lines(file);
  const at = all.flatMap((l, i) => (l.trimStart().startsWith(start) ? [i] : []));
  assert.equal(at.length, 1, `plugin/${file} has ${at.length} lines that start with "${start}"`);
  const from = at[0]!;
  const nested = all.slice(from + 1);
  const end = nested.findIndex((l) => l.trim() === '' || indent(l) <= indent(all[from]!));
  return [all[from]!, ...(end === -1 ? nested : nested.slice(0, end))];
}
const own = (file: string, start: string): string => item(file, start)[0]!;

// The sentence of a text that holds a part.
function sentence(text: string, part: RegExp): string {
  const found = text.split(/(?<=[.:]) (?=[A-Z])/).find((s) => part.test(s));
  assert.ok(found, `no sentence holds ${String(part)}: ${text}`);
  return found;
}

function says(text: string, ...parts: RegExp[]): void {
  for (const part of parts) assert.match(text, part);
}

const ACCEPTED = '- Accepted change:';
const STOP = '- Stop at once and ask';
const WAITING = '- Waiting change:';
const STEPS = '- The steps of each change';
const nested = (parent: string, part: RegExp): string => {
  const found = item(HOME, parent).slice(1).filter((l) => part.test(l));
  assert.equal(found.length, 1, `${found.length} lines under "${parent}" hold ${String(part)}`);
  return found[0]!;
};

// --- What needs no question, what stops, and what waits (F-22, F-09) ---

test('Q-047 F-22: only a wrong test, a stricter or clearer AC, and a missing case need no question; a weaker, unclear, or outside change waits', () => {
  const safe = sentence(own(HOME, ACCEPTED), /\bneeds no question when\b/);
  says(safe, /\bwrong AC test\b/, /\bstricter or clearer\b/, /\bmissing case inside the approved goal and scope\b/);
  assert.doesNotMatch(safe, /\bweaker\b|\bunclear\b|\boutside\b/);
  const waits = sentence(own(HOME, WAITING), /\bwaits\b/);
  says(waits, /\bmakes an AC weaker\b/, /\bunclear effect\b/, /\boutside the approved goal or scope\b/, /\ball other work\b/);
  assert.doesNotMatch(waits, /\bdeparture\b|\bHOW choice\b|\blive write\b/);
});

test('Q-047 F-22, F-09: a big change, a departure, a major HOW choice, and a live write stop at once; a departure that the user\'s request names is no stop, and a HOW choice that it leaves open is', () => {
  says(own(HOME, STOP), /\bnew `define`/, /\bhard rule of `routing\.md`/, /\bdeparture from a spec `D-##`/, /\bmajor HOW choice\b/, /\blive write\b/);
  const stop = item(HOME, STOP).join('\n');
  says(stop, /\bHOW choice\b[^.;]*\brequest leaves open\b/);
  const named = item(HOME, STOP).find((l) => /\bno stop\b/i.test(l));
  assert.ok(named, 'no line says which departure is no stop');
  says(named, /\bdeparture\b/, /\brequest\b/, /`## Decisions`/, /\breplaces\b/);
});

// --- The waiting change (F-22, F-06, F-07, F-08, F-45, F-47, F-02) ---

test('Q-047 F-22, F-07: the item of a waiting AC stays open or opens again, and in uat a log line holds the wait', () => {
  const line = nested(WAITING, /`- \[ \] AC-02: <text> \(waits: <the change>\)`/);
  says(line, /\bstays open\b/, /\bopens again\b/, /`- change: <issue> → open \(waits: <the change>\)`/);
});

test('Q-047 F-22, F-08, F-47: the red test, or the failing check of a guard or docs AC, is the only failure that verify allows; it is no finding, also not from a reviewer, and nothing is pushed', () => {
  const line = nested(WAITING, /\bonly failure that verify allows\b/);
  says(line, /\bred test of the waiting AC\b/, /`guard` or `docs`[^.]*\bcheck\b/, /\bno fix loop\b/, /\bno finding\b/, /\breviewer\b/, /\bno verifier\b/, /`verify` stays open\b/, /\bNo push while it is red\b/);
  says(own('references/build-rules.md', '- The fix loop:'), /\bfailed verify check \(not (?:one|that) of a waiting AC change\b/);
});

test('Q-047 F-45: the blocker of a waiting change is written right before the question, or when the work ends early at another stop', () => {
  const line = nested(WAITING, /`- Gate 3: <question>` blocker/);
  says(line, /\bOnly then\b/, /\bthis change alone\b/, /\bends early\b[^.]*\bblocker\b/);
});

test('Q-047 F-06: after a no the wait leaves, code still to write gets a re-review and the checks, and uat logs declined and can be accepted; with no answer the blocker and the mark stay', () => {
  const no = nested(WAITING, /^\s*- After a no\b/);
  says(no, /`waits:` mark leaves\b/, /\bAC stays as approved\b/, /\bre-review\b/, /\bchecks\b/, /`declined`/, /\baccept/, /`release`/);
  const none = item(HOME, WAITING).slice(1).find((l) => /\bno answer\b/i.test(l));
  assert.ok(none, 'no line says what holds with no answer');
  says(none, /\bblocker and the mark stay\b/);
});

test('Q-047 F-58: after a yes the blocker and the waits: mark leave, and in uat the log line is open until its fix; the item of the AC closes when the change is answered and the AC passes', () => {
  says(nested(WAITING, /^\s*- After a yes\b/), /\bblocker and the `waits:` mark leave\b/, /\bin `uat`[^.;)]*\blog\b[^.;)]*`open`[^.;)]*\buntil its fix\b/);
  says(nested(WAITING, /`- \[ \] AC-02: <text> \(waits: <the change>\)`/), /\bcloses\b[^.]*\banswer\b[^.]*\bAC passes\b/);
});

test('Q-047 F-02: uat names a waiting change of an earlier session in its first list, asks it alone after the other work, and works on no open line with waits: before its yes', () => {
  const uat = own('skills/uat/SKILL.md', '- `- Gate 3: <question>` that an earlier session left');
  says(uat, /\bwaiting\b/, /`ac-changes\.md`/, /\bafter the other work\b/, /\bnever (?:asked )?(?:here|with the acceptance)\b/);
  assert.match(own('references/uat-done.md', '3. The `open` lines of `## UAT log`'), /`waits:`[^.]*\byes\b/);
  assert.match(own('references/build-rules.md', '1. `specstral set <ID> building`'), /\bnot asked here\b/);
  assert.match(sentence(own('references/build-rules.md', '1. `specstral set <ID> building`'), /\bnot asked here\b/), /\bwaiting AC change\b/);
});

test('Q-047 F-48: every uat takes a question about a behavior, and pasted text of someone else, as no request yet', () => {
  const small = item('skills/uat/SKILL.md', '- Small change (').join('\n');
  says(small, /\bonly asks\b|\bquestion about a behavior\b/, /\bpasted\b[^.]*\basked first\b/);
});

// --- The steps (F-22, F-01, F-04, F-14, F-16, F-43) ---

test('Q-047 F-22: the approval of a change runs only for an accepted or a requested change, or right after the user\'s yes', () => {
  says(nested(STEPS, /`specstral set <ID> defined --approve`/), /`specstral set <ID> defined --approve`, only for an accepted or a requested change, or right after the user's yes, then `specstral set <ID> building`/);
});

test('Q-047 F-16, F-43: each amendment ends with one of three marks, the request only in uat and the yes only after a yes, and one that takes an accepted change back names it', () => {
  const line = nested(STEPS, /\(no question asked: <reason>; not taken: <options, or none>\)/);
  says(line, /`\(the user asked for it\)`[^.]*\b(?:only )?in `uat`/, /`\(the user said yes\)`[^.]*\bonly after a yes\b/, /\b[Nn]o amendment\b[^.]*\bwithout a mark\b/, /`undoes D-##`/);
});

test('Q-047 F-14: a changed AC changes its existing test, and a clearer wording updates the name or the comment of that test with no second test', () => {
  const line = nested(STEPS, /--ac-tests`/);
  says(line, /\bexisting test\b/, /\bwording\b[^.]*\bname or (?:the )?comment\b/, /`green: <reason>`/);
});

test('Q-047 F-57: the commit that updates only the name or the comment of a test, with green, also covers a test that already holds the change', () => {
  const only = sentence(nested(STEPS, /--ac-tests`/), /\bname or (?:the )?comment\b/);
  says(only, /\bwording\b/, /\btest already holds the change\b/, /`missing-amendment`/, /\bonly the name or (?:the )?comment\b/, /`green: <reason>`/);
});

test('Q-047 F-22, F-01: a test-writer proposes and applies an AC-test fix, and an agent\'s committed edit is restored in a commit that a new approval records', () => {
  const builder = own(HOME, '- A wrong AC test:');
  says(builder, /`test-writer`[^.]*\bproposes\b/, /\bsession judges\b/, /\bapplies it\b[^.]*\bafter the new approval\b/);
  const edit = item(HOME, '- A wrong AC test:').slice(1).join('\n');
  says(edit, /\buncommitted\b[^.]*\bundo\b|\bundo\b[^.]*\buncommitted\b/, /\bnew commit\b/, /\bonly test files\b/, /\bback as approved\b/, /\bapproval\b/, /--ac-tests/);
  assert.match(own('references/build-rules.md', "- A spawned agent's edits pass no hook"), /\bedit of an AC test\b[^.]*`ac-changes\.md`/);
});

test('Q-047 F-04, F-55: a rerun goes on from an amendment with a mark, and each other changed spec is a stop of build, quick, and uat', () => {
  const rerun = lines(HOME).find((l) => /git diff HEAD -- </.test(l));
  assert.ok(rerun, 'no rule reads git diff HEAD of the spec');
  says(rerun, /\bonly\b[^.]*\bamendments?\b[^.]*\bmarks?\b/, /\bstep 2\b/, /\b[Aa]ny other difference\b[^.]*\bstop\b/);
  for (const skill of ['build', 'quick', 'uat']) {
    const stop = item(`skills/${skill}/SKILL.md`, '- `specstral set` refuses because the spec changed after approval').join('\n');
    assert.match(stop, /`ac-changes\.md`/, skill);
  }
});

test('Q-047 F-59: a rerun goes on from several uncommitted amendments, each with any of the three marks, and their AC lines; one with no mark is a stop', () => {
  const rerun = own(HOME, '- A rerun whose `specstral set` refuses');
  says(sentence(rerun, /\bstep 2\b/), /\bonly by amendments, each with one of the three marks\b/, /\btheir AC lines\b/);
  says(sentence(rerun, /\bis the stop of the command\b/), /\bamendment with no mark\b/, /\bany other difference\b/);
  assert.match(rerun, /\bWhy:[^.]*\bapproval\b[^.]*\bno commit\b/);
});

// --- The review (F-22, F-12, F-13, F-05, F-16, F-18, F-27) ---

test('Q-047 F-22, F-12: a late accepted change gets a re-review, and the fix of a weakened-ac finding comes also after fix round 2 and counts as no round', () => {
  const review = own(HOME, '- Review:');
  says(review, /\beach accepted change since the last review\b[^.]*`<diff>` of a re-review, also when no fix needs one\b/, /`weakened-ac`[^.]*\bafter fix round 2\b[^.]*\bno round\b/);
  assert.match(own('references/review.md', '- Findings still open after fix round 2'), /`weakened-ac`/);
  assert.match(item('skills/uat/SKILL.md', '- A fix finding is still open after 2 fix rounds').join('\n'), /\bNot\b[^.]*`weakened-ac`[^.]*`ac-changes\.md`/);
});

test('Q-047 F-05, F-13: triage decides whether a finding is fixed before the accepted change, and the review goal names only a weaker AC or a changed scope without the user', () => {
  const triage = own('references/review.md', '- A fix that would change the scope, an AC, or an AC test');
  says(triage, /\bfirst\b[^.]*\bdecide\b|\bdecide\b[^.]*\bfirst\b/, /\baccepted change\b[^.]*\bthen the fix\b/);
  const goal = lines('references/review.md').find((l) => l.includes('Failure modes to avoid'))!;
  says(goal, /\bAC weaker\b[^;]*\bwithout the user\b/);
  assert.doesNotMatch(goal, /changes the scope or the ACs without the user/);
});

test('Q-047 F-22, F-16, F-18: the spec/intent lens compares the AC and its test for each amendment with no user mark, and a change with no amendment that is not weaker is a Medium missing-amendment', () => {
  const lens = own('agents/reviewer.md', '- Accepted change:');
  says(lens, /\bcompare the AC and its test before and after\b/, /`\(the user said yes\)`/, /`\(the user asked for it\)`[^.]*\bquick\b/, /`<diff>`/, /\bno amendment\b[^.]*`weakened-ac` when it is weaker, else `missing-amendment`/);
  assert.match(own('agents/reviewer.md', '- Classes: `ac-not-met`'), /`weakened-ac` \(High\), `missing-amendment` \(Medium\)/);
  assert.match(own(HOME, '- Review:'), /`missing-amendment`[^.]*\bamendment\b[^.]*\bnever a restore\b/);
});

test('Q-047 F-27: a verifier judges a weakened-ac finding by the AC and its test before the change', () => {
  const line = lines('agents/verifier.md').find((l) => l.includes('`weakened-ac`'));
  assert.ok(line, 'plugin/agents/verifier.md does not name weakened-ac');
  says(line, /\bbefore the change\b/, /\bnever by the current spec\b/);
});

// --- The summary and the release (F-22, F-03, F-43, F-46) ---

test('Q-047 F-22, F-43: the last summary names also an accepted change of an earlier session, but none that a later amendment undoes, found by one grep form', () => {
  const summary = own(HOME, '- The last summary names');
  says(summary, /\balso one of an earlier session\b/, /\bundoes\b/);
  const FORM = "grep '^- D-.*(no question asked:'";
  assert.ok(summary.includes(FORM), 'the summary has another grep form');
  const release = lines('references/release-order.md').join('\n').split(/^(?=## )/m).find((s) => s.startsWith('## Accepted changes\n'))!;
  assert.ok(release.includes(FORM), 'the release list has another grep form');
  assert.match(release, /\bundoes\b/);
});

test('Q-047 F-22, F-46: the gate-2 list has the accepted changes as an item of its own, and the bare "none" is only for the roadmap items', () => {
  assert.match(own('skills/release/SKILL.md', '- the accepted changes'), /^  - the accepted changes, by `release-order\.md` `## Accepted changes`;$/);
  assert.match(sentence(own('skills/release/SKILL.md', 'A row that fits several items'), /\bbare "none"/), /\bbare "none" \(accepted changes: no line\)/);
});

test('Q-047 F-22, F-03: each resume of a release shows the accepted changes in its gate-2 list: single, workspace, combined, and combined workspace', () => {
  for (const file of ['release-stopped', 'release-workspace', 'release-combined', 'release-combined-workspace']) {
    const resume = lines(`references/${file}.md`).join('\n').split(/^(?=## )/m).find((s) => s.startsWith('## Resume\n'));
    assert.ok(resume, `plugin/references/${file}.md has no ## Resume`);
    assert.match(resume, /\b[Ss]how (?:only )?the accepted changes\b/, file);
  }
});
