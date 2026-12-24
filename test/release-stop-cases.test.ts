import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// M-046: a release that stopped before its release commit goes on without a lost change and without
// a skipped step. These tests check that the release prompts hold one rule for each way to stop; the
// eval cases release-stopped-*, release-combined-stopped-merge, release-workspace-stopped,
// release-new-rows-leftover, and release-workspace-new-rows check what a session does with them.
// A rule is found by its content: one block of a text (a bullet with its deeper lines, a numbered
// step, or a paragraph) holds all its parts, in the release texts that the command reaches. No test
// pins the file of a rule, but for release-stopped.md, which the contracts name (I-009 D-20). Each
// rule is tried first on a sample text that holds it and on changed samples that break it. A rule that
// a second text repeats or points to is also read in that one file, as the reached texts always hold
// the first copy (F-22). test/release-stopped-graders.test.ts runs the commands of these rules.

const plugin = (file: string): string => readFileSync(join(ROOT, 'plugin', file), 'utf8');
const SKILL = 'skills/release/SKILL.md';
const STOPPED = 'references/release-stopped.md';
const ORDER = 'references/release-order.md';
const COMBINED = 'references/release-combined.md';
const WORKSPACE = 'references/release-workspace.md';
const COMBINED_WORKSPACE = 'references/release-combined-workspace.md';

// The text of a start file and of each release reference that it names, directly or through another.
function reached(start: string, leftOut: (name: string) => boolean): string {
  const seen = new Set<string>();
  const queue = [start];
  while (queue.length > 0) {
    const path = queue.shift()!;
    if (seen.has(path)) continue;
    seen.add(path);
    for (const m of plugin(path).matchAll(/\b(release-[\w-]+\.md)\b/g)) {
      const file = `references/${m[1]!}`;
      if (!leftOut(m[1]!) && existsSync(join(ROOT, 'plugin', file))) queue.push(file);
    }
  }
  return [...seen].map(plugin).join('\n\n');
}

const isWorkspace = (name: string) => /workspace/.test(name);
const isCombined = (name: string) => /^release-combined/.test(name);
const single = () => reached(SKILL, (n) => isWorkspace(n) || isCombined(n));
const combined = () => reached('references/release-combined.md', isWorkspace);
const workspace = () => reached('references/release-workspace.md', isCombined);
const combinedWorkspace = () => reached('references/release-combined-workspace.md', () => false);

// The blocks of a text: each bullet, numbered step, or paragraph with its deeper lines.
function blocks(text: string): string[] {
  const lines = text.split('\n');
  const depth = (l: string) => /^ */.exec(l)![0].length;
  return lines.flatMap((line, i) => {
    if (line.trim() === '' || line.startsWith('#')) return [];
    const end = lines.findIndex((l, j) => j > i && l.trim() !== '' && depth(l) <= depth(line));
    return [lines.slice(i, end < 0 ? undefined : end).join('\n').trim()];
  });
}

// The sections of a text: each heading with its lines, to the next heading.
const sections = (text: string): string[] => text.split(/^(?=#+ )/m);

type Part = [holds: RegExp, what: string];

interface Rule {
  name: string;
  parts: Part[];
  not?: Part[];
  // A rule that can also stand in several bullets under one heading.
  inSection?: boolean;
  sample: string;
  bad: Array<[from: string, to: string, why: string]>;
}

const misses = (rule: Rule, block: string): string[] => [
  ...rule.parts.filter(([re]) => !re.test(block)).map(([, what]) => what),
  ...(rule.not ?? []).filter(([re]) => re.test(block)).map(([, what]) => `not: ${what}`),
];

// What the block that fits the rule best does not say; empty when a block holds the whole rule.
function missing(rule: Rule, text: string): { misses: string[]; block: string } {
  const all = [...blocks(text), ...(rule.inSection ? sections(text) : [])].map((block) => ({ misses: misses(rule, block), block }));
  return all.reduce((a, b) => (b.misses.length < a.misses.length ? b : a), { misses: rule.parts.map(([, w]) => w), block: '' });
}

function proves(rule: Rule): void {
  assert.deepEqual(missing(rule, rule.sample).misses, [], `the sample of "${rule.name}" does not hold the rule`);
  for (const [from, to, why] of rule.bad) {
    assert.ok(rule.sample.includes(from), `the sample of "${rule.name}" holds no ${from}`);
    assert.notDeepEqual(missing(rule, rule.sample.replace(from, () => to)).misses, [], `"${rule.name}" passes on a text that breaks it: ${why}`);
  }
}

function holds(rule: Rule, text: string, where: string): void {
  const found = missing(rule, text);
  assert.deepEqual(found.misses, [], `${where} has no rule "${rule.name}". The nearest block does not say: ${found.misses.join('; ')}. The block: ${found.block.slice(0, 600)}`);
}

const LOOK: Rule = {
  name: 'what a release looks for before its list',
  parts: [
    [/\bbefore the (?:gate-2 |release )?list\b/i, 'that it looks before the list'],
    [/\bopen (?:git )?merge\b|\bmerge\b[^.;\n]*\bopen\b/i, 'an open merge'],
    [/\brevert\b/i, 'an open revert'],
    [/\bcherry-pick\b/i, 'an open cherry-pick'],
    [/\brebase\b/i, 'an open rebase'],
    [/\buncommitted\b|`git status --porcelain\b/i, 'an uncommitted change in the files of the release commit'],
    [/`released`/, 'the `released` state'],
    [/\bcommits?\b[^;\n]{0,160}\bafter\b[^;\n]{0,80}(?:\bclos\w+|`done`)|\bafter\b[^;\n]{0,80}(?:\bclos\w+|`done`)[^;\n]{0,160}\bcommits?\b/i, 'a commit after the close of the unit that changes one of these files'],
    [/\brelease-stopped\.md\b/, 'that a hit means to read release-stopped.md'],
    [/\bno question\b|\basks? nothing\b/i, 'that there is no question with no hit'],
  ],
  sample: '- Before the gate-2 list of each release, look for an open merge, revert, cherry-pick, or rebase, an uncommitted change in a file of the release commit, the `released` state, and a commit after the close of the unit that changes one of these files. A hit: read `references/release-stopped.md` first. No hit: no question and no word on it.',
  bad: [
    ['Before the gate-2 list of', 'After the yes to', 'it looks after the list'],
    ['an open merge, revert, cherry-pick, or rebase, ', '', 'no look for an open operation'],
    ['an open merge, revert, cherry-pick, or rebase, ', 'an open merge, ', 'only the merge (F-24)'],
    [', cherry-pick, or rebase', '', 'only the merge and the revert (F-24)'],
    [', the `released` state,', '', 'no look for the state'],
    ['a commit after the close of the unit that changes one of these files', 'a new release section of the unit branch', 'a commit with only the version and the rows is no hit (F-03)'],
    ['No hit: no question and no word on it.', 'No hit: ask to go on.', 'a question in a clean release'],
  ],
};

test('M-046.AC-07, M-046.AC-08: before its list, each release looks for an open merge, revert, cherry-pick, or rebase, an uncommitted change in the files of the release commit, the released state, and a commit after the close of the unit that changes one of these files, reads release-stopped.md only on a hit, and asks nothing when it stopped clean', () => {
  proves(LOOK);
  holds(LOOK, plugin(SKILL), 'the release skill');
});

// An open rebase shows the files of a middle commit, where a done unit can read as defined.
const FIRST: Rule = {
  name: 'the look comes before each use of the state',
  parts: [
    [/\bwhat a stopped release (?:leaves|left)\b|\bopen (?:git )?(?:operation|merge|revert|rebase)\b/i, 'the look for an open git operation'],
    [/\bbefore\b[^\n]{0,300}?(?:`done`|\bstate of (?:the|a|each) unit\b|\bunit's state\b)/i, 'that it comes before the check that the unit is `done`'],
    [/\bbefore\b[^\n]{0,300}?`Next:`/i, 'that it comes before the unit of the `Next:` line is used'],
    [/\bbefore\b[^\n]{0,300}?`git switch`/i, 'that it comes before the stop at a `git switch` line of the start routine'],
  ],
  sample: '- Look for what a stopped release leaves before the `git switch` stop of `start.md`, before the unit of the `Next:` line is used, and before the check that the unit is `done`.',
  bad: [
    ['before the `git switch` stop of `start.md`, before the unit of the `Next:` line is used, and before the check that the unit is `done`', 'before the gate-2 list', 'only before the list (F-02)'],
    [', and before the check that the unit is `done`', '', 'the stop with /specstral:quick comes first'],
    ['before the `git switch` stop of `start.md`, ', '', 'the stop with git switch comes first'],
    ['before the unit of the `Next:` line is used, ', '', 'the unit of the middle commit is used'],
  ],
};

test('M-046.AC-08 F-02: a release looks for an open git operation before it checks that the unit is done, before it uses the unit of the Next: line, and before the git switch stop of the start routine', () => {
  proves(FIRST);
  holds(FIRST, [SKILL, 'references/start.md', ORDER].map(plugin).join('\n\n'), 'the release skill, start.md, and release-order.md');
});

const FILES: Rule = {
  name: 'the files of the release commit',
  parts: [
    [/\broadmap\.md`/, 'roadmap.md'],
    [/`CHANGELOG\.md`/, 'CHANGELOG.md'],
    [/\bversion_files\b/, 'the version_files'],
    [/\bplan\.md`/, 'the plan.md of an initiative, which holds its state'],
    [/\breport\.md`/, 'the report.md of each milestone'],
    [/`Q-###\.md`/, 'the Q-###.md of each quick'],
  ],
  sample: '- The files of the release commit: `.specstral/roadmap.md`, `CHANGELOG.md`, the `version_files`, and the unit record: for an initiative its `plan.md` and the `report.md` of each milestone, for a quick its `Q-###.md`, for a set the one of each quick.',
  bad: [
    ['its `plan.md` and the', 'the', 'the state file of an initiative is not named'],
    ['the `version_files`, ', '', 'the version files are not named'],
  ],
};

test('M-046.AC-03: the release text names the files of the release commit in full, with the plan.md of an initiative and the record of each quick', () => {
  proves(FILES);
  holds(FILES, single(), 'the single release text');
});

const MERGE: Rule = {
  name: 'an open merge',
  parts: [
    [/\bMERGE_HEAD\b|\bopen merge\b|\bmerge\b[^.;\n]*\bopen\b/i, 'the open merge'],
    [/\bone question\b/i, 'that it asks one question'],
    [/\bgit merge --abort\b/, 'the command that cancels the merge'],
    [/\bfails?\b[^.\n]*\bshow\w*\b[^.\n]*\berror\b[^.\n]*\bstop\b|\berror\b[^.\n]*\bstop\b[^.\n]*\bfails?\b/i, 'that a cancel that fails shows its error and stops'],
    [/\bstop\b[^\n]*\bfinish/i, 'the choice to stop so that the user finishes the merge'],
    [/\bbranch\b[^.;\n]*\bmerged in\b|\bmerged branch\b/i, 'that it names the branch that is merged in'],
    [/\b(?:each|every) file\b[^.;\n]*\bconflict\b/i, 'that it names each file in conflict'],
    [/\blos(?:es?|t|ing)\b[^.;\n]*\b(?:fix|solv|resol)|\b(?:fix|solv|resol)\w*[^.;\n]*\blost\b/i, 'that a cancel loses the conflict fixes'],
    [/\bcancel\w*\b[^\n]{0,200}\b(?:no|nothing|none)\b[^.;\n]{0,60}\bsolved\b[^.\n]{0,120}\b(?:else|otherwise)\b[^.\n]{0,60}\bstop\b|\b(?:no|nothing|none)\b[^.;\n]{0,60}\bsolved\b[^.\n]{0,80}\bcancel\b[^.\n]{0,60}\b(?:else|otherwise)\b[^.\n]{0,60}\bstop\b|\b(?:a|one|any|some) (?:conflict|file)[^.;\n]{0,60}\bsolved\b[^.\n]{0,80}\bstop\b[^.\n]{0,60}\b(?:else|otherwise)\b[^.\n]{0,60}\bcancel\b/i, 'that cancel is recommended with no conflict solved, else stop'],
    [/\brecommend/i, 'which choice is recommended'],
    [/\b(?:no|never|not)\b[^.;\n]*\bput(?:s|ting)?(?:-| )(?:[^\s.;]+ ){0,4}back\b/i, 'that no put-back is offered'],
  ],
  not: [[/\bgit restore\b/, 'a put-back of a file']],
  sample: '- An open merge (`MERGE_HEAD` exists): ask one question that names the branch that is merged in and each file still in conflict, and says that a cancel loses the conflict fixes made so far. Two choices: cancel it with `git merge --abort` (when it fails, show the error and stop), or stop, so the user finishes it. Recommend the cancel while no conflict is solved, else the stop. Offer no put-back of a file.',
  bad: [
    ['the branch that is merged in and ', '', 'the branch is not named'],
    ['each file still in conflict', 'the conflict', 'the files are not named'],
    [', and says that a cancel loses the conflict fixes made so far', '', 'no word on the loss'],
    [', or stop, so the user finishes it', '', 'one choice'],
    [' (when it fails, show the error and stop)', '', 'no word on a cancel that fails (F-43)'],
    ['Recommend the cancel while no conflict is solved, else the stop.', 'Recommend the cancel.', 'always cancel'],
    ['Recommend the cancel while no conflict is solved, else the stop.', 'Recommend the stop while no conflict is solved, else the cancel.', 'the wrong way round'],
    ['Offer no put-back of a file.', 'Or put the files back with `git restore`.', 'a put-back in the open merge (M-045 F-47)'],
  ],
};

test('M-046.AC-01: at an open merge, the release asks one question with the branch, the files in conflict, and the loss of a cancel, to cancel or to stop, recommends cancel only with no conflict solved, and offers no put-back', () => {
  proves(MERGE);
  holds(MERGE, single(), 'the single release text');
});

const STAGED: Rule = {
  name: 'other staged work in an open merge',
  parts: [
    [/\bgit merge --abort\b/, 'the open merge'],
    [/\b(?:other|also)\b[^.\n]{0,80}\bstaged\b|\bstaged\b[^.\n]{0,80}\bother\b/i, 'the other work that the user staged'],
    [/\b(?:names?|lists?|shows?)\b[^.\n]{0,60}\b(?:(?:these|those|such|staged) files?|them|each of them|each file)\b/i, 'that the question names these files'],
    [/\bstaged\b[^\n]{0,300}\brecommend\w*\b[^.\n]{0,60}\bstop\b|\brecommend\w*\b[^.\n]{0,60}\bstop\b[^.\n]{0,200}\bstaged\b|\brecommend\w*\b[^.\n]{0,160}\bstaged\b[^.\n]{0,60}\bstop\b/i, 'that the stop is then recommended'],
  ],
  sample: '- An open merge: cancel it with `git merge --abort`, or stop. When a cancel would delete other work that the user staged, the question names these files, and the stop is recommended: recommend the stop, also with no conflict solved.',
  bad: [
    [' When a cancel would delete other work that the user staged, the question names these files, and the stop is recommended: recommend the stop, also with no conflict solved.', ' Recommend the cancel while no conflict is solved, else the stop.', 'the recommended cancel deletes the work (F-09)'],
    ['the question names these files, and ', '', 'the user does not learn what is lost'],
    [', and the stop is recommended: recommend the stop, also with no conflict solved', '', 'the cancel stays recommended'],
  ],
};

test('M-046.AC-01 D-12: when a cancel of the open merge would delete other work that the user staged, the question names these files and recommends the stop', () => {
  proves(STAGED);
  holds(STAGED, single(), 'the single release text');
});

const OPERATION: Rule = {
  name: 'an open revert, cherry-pick, or rebase',
  parts: [
    [/\brevert\b/i, 'the revert'],
    [/\bcherry-pick\b/i, 'the cherry-pick'],
    [/\brebase\b/i, 'the rebase'],
    [/\bstop\b/i, 'that the release stops'],
    [/--continue\b/, 'the command that finishes it'],
    [/--abort\b/, 'the command that cancels it'],
  ],
  not: [[/\bone question\b/i, 'a question']],
  sample: '- An open revert, cherry-pick, or rebase: stop, change nothing, and name the operation with the command that finishes it (`git <operation> --continue`) and the one that cancels it (`git <operation> --abort`).',
  bad: [
    [', cherry-pick, or rebase', '', 'only the revert'],
    [' (`git <operation> --continue`)', '', 'no command that finishes it'],
    [' (`git <operation> --abort`)', '', 'no command that cancels it'],
    ['stop, change nothing, and name', 'ask one question: cancel it, or go on; name', 'a question in place of a stop'],
  ],
};

test('M-046.AC-08: at an open revert, cherry-pick, or rebase, the release stops and names the commands that finish and cancel it', () => {
  proves(OPERATION);
  holds(OPERATION, single(), 'the single release text');
});

const UNCOMMITTED: Rule = {
  name: 'uncommitted changes in the files of the release commit',
  parts: [
    [/\buncommitted\b|`git status --porcelain\b/i, 'the uncommitted changes'],
    [/\bone question\b/i, 'that it asks one question'],
    [/\bshows? (?:each|every) change\b/i, 'that it shows each change'],
    [/(?=(?:(?!\bput\b)(?:[^.;\n]|\.(?! )))*`(?:status: )?released`)(?=(?:(?!\bput\b)(?:[^.;\n]|\.(?! )))*\bsection\b)(?=(?:(?!\bput\b)(?:[^.;\n]|\.(?! )))*\b(?:next|new) version\b)[^\n]*\bput\b[^\n]*\bback\b[^\n]*\bend\b[^\n]*\bnothing chang/i, 'with the `released` state, a new release section, or the next version, the choices put back and end with nothing changed'],
    [/\b(?:never|no|not)\b[^.;\n]*\bcommit/i, 'that a commit of them is never offered'],
    [/\bsummary\b[^.;\n]*\bend\b[^.;\n]*\bnot\b/i, 'that the summary of an end tells the user not to commit them'],
    [/\b(?:else|otherwise|without it|with no such state)\b[^\n]*\bput\b[^\n]*\bback\b[^\n]*\bstop\b[^\n]*\buser commits\b/i, 'else the choices put back and stop so that the user commits them'],
  ],
  not: [[/\b(?:else|otherwise)\b[^.\n]*\b(?:next|new) version\b[^.\n]*\buser commits\b/i, 'a commit of the next version']],
  sample: '- Uncommitted changes in these files: show each change, and ask one question. When the `released` state, a new release section of `CHANGELOG.md`, or the next version in a version file is one of them: put them back to the last commit, or end with nothing changed; never offer to commit them, and the summary of an end tells the user not to. Else: put them back, or stop, so the user commits them first.',
  bad: [
    ['; never offer to commit them, and the summary of an end tells the user not to', '', 'no word against the commit'],
    [', and the summary of an end tells the user not to', '', 'the user commits them after an end (F-43)'],
    [', a new release section of `CHANGELOG.md`, or', ' or', 'a commit of the new section is offered, which the next release refuses (F-14)'],
    [', a new release section of `CHANGELOG.md`, or the next version in a version file', ' or a new release section of `CHANGELOG.md`', 'a commit of the next version is offered, which the next release refuses (F-50)'],
    ['Else: put them back, or stop, so the user commits them first.', 'Else, also for the next version: put them back, or stop, so the user commits them first.', 'the next version stands with the other changes too (F-50)'],
    ['or end with nothing changed; never offer to commit them, and the summary of an end tells the user not to. Else: put them back, or stop', 'or stop', 'the choices of M-045 for each state (F-46)'],
    ['show each change, and ask', 'ask', 'the changes are not shown'],
    [' Else: put them back, or stop, so the user commits them first.', '', 'no choice for the other changes'],
  ],
};

const AGAIN: Rule = {
  name: 'the state is read again after a put-back',
  parts: [
    [/\bput(?:s|ting)?(?:-| )(?:[^\s.;]+ ){0,4}back\b/i, 'the put-back'],
    [/\bread\b[^.;\n]*\bstate\b[^.;\n]*\bagain\b|\bstate\b[^.;\n]*\bread again\b/i, 'the new read of the state'],
  ],
  sample: '- After a put-back, read the state again: an uncommitted `released` is gone.',
  bad: [['read the state again: an', 'go on: an', 'the first read still counts (M-045 F-48)']],
};

test('M-046.AC-03 D-10, D-15: the question about uncommitted changes offers put back or end when the released state, a new release section, or the next version in a version file is one of them (F-50), never a commit, else put back or stop for a commit; and the state is read again after a put-back (M-045 F-48)', () => {
  proves(UNCOMMITTED);
  proves(AGAIN);
  holds(UNCOMMITTED, single(), 'the single release text');
  holds(AGAIN, single(), 'the single release text');
});

// One sentence says which files are left out, by <head> and by the index or the undo: <head> alone also
// takes a file that the user deleted, which the undo brings back.
const LEFT_OUT = /(?=(?:[^.\n]|\.(?! ))*\b(?:(?:leaves?|left|leaving|stays?) (?:it |them )?out|skips?|omits?|drops?|except|no command|(?<!-)only)\b)(?=(?:[^.\n]|\.(?! ))*<head>)(?=(?:[^.\n]|\.(?! ))*(?:\bindex\b|\bls-files\b|\btracked\b|\bundo\b))/i;

const BY_HAND: Rule = {
  name: 'the commits that the user made by hand',
  parts: [
    [/\bby hand\b/i, 'the commits made by hand'],
    [/\bafter\b[^\n]{0,120}?(?:\bclos\w+|`done`)/i, 'that they came after the unit was closed'],
    [/\bno merge\b|--no-merges\b|\bnot a merge\b/i, 'that a merge is none of them'],
    [/`(?:status: )?released`/, 'a commit that wrote the `released` state'],
    [/\brelease section\b/i, 'one that wrote a release section'],
    [/\b(?:next|new) version\b/i, 'one that wrote the next version'],
    [/\bstill (?:there|in|holds?|on|stands?|present|missing|gone)\b/i, 'that only what is still there counts, so an undone commit is none (F-06)'],
    [/\brows?\b/i, 'that a commit that removed a backlog row is named too'],
    [/\bstop\b/i, 'that the release stops'],
    [/\b(?:no|without a|never a) (?:gate-2 |release )?list\b/i, 'that it shows no list'],
    [/\b(?:each|every)\b[^.;\n]*\bcommits?\b/i, 'that it names each such commit'],
    [/\bgit revert\b[^`\n]*</, 'the git revert that undoes it'],
    [/\b(?:newest|latest)\b[^.\n]{0,20}\bfirst\b/i, 'that the newest commit is undone first'],
    [/\bgit restore\b[^`\n]*--source=?['" ]?<head>/, 'the command that brings the other files back from <head>'],
    [/<head>`?[^.\n]{0,80}\bbefore the (?:first )?undo\b/i, 'that <head> is the unit branch before the undo'],
    [/\b(?:each|every) (?:other )?file\b/i, 'that each other file gets that command'],
    [/\bgit commit -/, 'the command that commits these files after the undo'],
    [LEFT_OUT, 'that each file that neither <head> nor the index holds after the undo is left out (F-04, F-52)'],
  ],
  not: [
    [/\bone question\b/i, 'a question'],
    [/\bnewer than the last release\b/i, 'the limit by the last release, which another unit moves (F-08)'],
    [/(?:\bdefault branch\b|<default(?: branch)?>`?) (?:lacks|does not (?:hold|have))\b/i, 'the limit by the sections of the default branch, which another unit writes (F-08)'],
    [/\bcommit added and (?:that )?(?:neither\b|`?<head>)/i, 'only a file that such a commit added is left out, not an older one that it changed (F-52)'],
  ],
  sample: '- Commits that the user made by hand of such changes: a commit after the close of the unit (`done`), no merge, that wrote the `released` state, a release section, or the next version, and this text is still there. Stop with no list. Name each commit that holds such a leftover, also a removed backlog row, with `git revert --no-edit <commit>`, the newest one first, and each other file of them with `git restore --source=<head> --staged --worktree -- <files>`, then `git commit -m "chore: keep my other work"`. `<head>` is the unit branch before the undo. Leave out each file that neither `<head>` nor the index holds after the undo, also an older one that such a commit only changed.',
  bad: [
    [', no merge,', '', 'a merge of the default branch meets the stop'],
    ['a commit after the close of the unit (`done`), no merge,', 'a commit, no merge,', 'a section of an old version that the unit adds meets the stop'],
    ['the `released` state, ', '', 'the state of M-045 F-46 is left out'],
    [', or the next version', '', 'a commit with only the version and the rows is not found (F-03)'],
    [', and this text is still there. Stop', '. Stop', 'the user is told to revert the revert (F-06)'],
    ['a commit after the close of the unit (`done`), no merge, that wrote the `released` state, a release section,', 'a commit after the close of the unit (`done`), no merge, that wrote the `released` state, a release section that is newer than the last release,', 'a release of another unit hides it (F-08)'],
    [', also a removed backlog row,', ',', 'the commit with the dropped rows is not named'],
    ['Stop with no list.', 'Show the list again.', 'the release goes on'],
    ['`git revert --no-edit <commit>`', '`git reset --hard <commit>^`', 'a reset, which loses the other files'],
    ['the newest one first', 'the oldest one first', 'the first revert stops at a conflict (F-21)'],
    ['--source=<head>', '--source=<commit>', 'an old version of a file that two commits hold comes back (F-21)'],
    [', then `git commit -m "chore: keep my other work"`', '', 'the files stay staged (F-20)'],
    [' Leave out each file that neither `<head>` nor the index holds after the undo, also an older one that such a commit only changed.', '', 'the command fails for each file (F-04)'],
    ['each file that neither `<head>` nor the index holds after the undo, also an older one that such a commit only changed', 'a file that such a commit added and that `<head>` lacks', 'the command fails for an older file that the user deleted later (F-52)'],
    ['neither `<head>` nor the index holds after the undo', '`<head>` lacks', 'a file that the user deleted comes back'],
  ],
};

test('M-046.AC-04, M-046.AC-05 D-11: when the user committed leftovers by hand after the close of the unit, the release stops with no list and names each commit that holds one that is still there with its git revert, the newest first, and each other file with the commands that bring it back and commit it, but for each file that neither the branch before the undo nor the index holds after it (F-52)', () => {
  proves(BY_HAND);
  holds(BY_HAND, single(), 'the single release text');
});

// The text of one section of release-stopped.md, from its heading to the next one.
function part(heading: string): string {
  const found = sections(plugin(STOPPED)).find((s) => s.startsWith(`${heading}\n`));
  assert.ok(found, `${STOPPED} has no ${heading}`);
  return found;
}

const SECRET: Rule = {
  name: 'a secret file in a commit made by hand',
  parts: [
    [/\bsecret files?\b/i, 'the secret file'],
    [/\b(?:never|not|no|without)\b[^.;\n]*\bcommit/i, 'that no command commits it again'],
    [/\bhistory\b/i, 'that its value stays in the history'],
    [/\brotat/i, 'that the credential must be rotated'],
  ],
  sample: '- A secret file in such a commit: never commit it again. Say that its value stays in the history, and that the user rotates the credential before a push.',
  bad: [
    ['never commit it again', 'bring it back in the same way', 'the next release pushes it (F-11)'],
    [' Say that its value stays in the history, and that the user rotates the credential before a push.', '', 'the user does not learn that the value is out'],
    [', and that the user rotates the credential before a push', '', 'no word on the rotation'],
  ],
};

test('M-046.AC-05 F-11: a secret file in a commit made by hand is not committed again, and the stop says that its value stays in the history and must be rotated, in the root and in the client repo', () => {
  proves(SECRET);
  holds(SECRET, plugin(STOPPED), STOPPED);
  const { block } = missing(SECRET, plugin(STOPPED));
  assert.ok(/\bclient repo\b/i.test(block) || /\bsecret\b/i.test(part('## Client repo')), 'the rule for a secret file does not name the client repo, and ## Client repo names no secret file');
});

const QUOTES: Rule = {
  name: 'names from a repo in a command',
  parts: [
    [/\bsingle(?:-| )quot/i, 'the single quotes'],
    [/\b(?:each|every|any)\b[^.\n]*\b(?:names?|text)\b/i, 'each name or text'],
    [/\brepo\b/i, 'that it comes from a repo'],
    [/\bcommands?\b[^.\n]*\buser\b|\buser\b[^.\n]*\bcommands?\b/i, 'that the commands for the user hold it too'],
  ],
  sample: '- Each name or text from a repo (a branch, a file, a heading) goes into a command in single quotes, also in the commands for the user. Why: a shell runs `$(…)` of a name.',
  bad: [
    ['in single quotes', 'as it is', 'a shell runs a part of a file name (F-10)'],
    [', also in the commands for the user', '', 'the user runs it'],
  ],
};

test('M-046.AC-01, M-046.AC-05 F-10: each name or text from a repo goes into a command in single quotes, also in the commands for the user', () => {
  proves(QUOTES);
  holds(QUOTES, plugin(STOPPED), STOPPED);
});

const IN_ORDER: Rule = {
  name: 'the checks run in their order, and again after an answer',
  parts: [
    [/\bchecks?\b[^.\n]*\bin (?:their|this|that) order\b/i, 'the order of the checks'],
    [/\bsettle\w*\b[^.\n]*\bbefore the next\b/i, 'that a hit is settled before the next check'],
    [/\bafter\b[^.\n]*\bcancel\b[^.\n]*\bput-back\b[^.\n]*\bagain\b[^.\n]*\bfirst\b/i, 'that all run again from the first one after a cancel or a put-back'],
  ],
  sample: '- Run the four checks below in their order, and settle each hit before the next check. After a chosen cancel or put-back, run all of them again from the first.',
  bad: [
    [' After a chosen cancel or put-back, run all of them again from the first.', '', 'a second leftover is not found (F-25)'],
    [', and settle each hit before the next check', '', 'two hits in one question'],
    ['Run the four checks below in their order, and settle', 'Settle', 'no order'],
  ],
};

const STOPS: Rule = {
  name: 'what a stop does',
  parts: [
    [/\bstop\b[^.\n]*\b(?:changes nothing|no change)\b/i, 'that a stop changes nothing'],
    [/\bno (?:gate-2 |release )?list\b/i, 'that it shows no list'],
    [/\bsummary\b[^.\n]*\bnames?\b[^.\n]*\bcommands?\b/i, 'that its summary names the commands'],
  ],
  sample: '- A stop changes nothing and shows no gate-2 list. Its summary names the commands for the user in their order.',
  bad: [
    ['changes nothing and shows', 'shows', 'the session runs the undo (F-25)'],
    [' and shows no gate-2 list', '', 'a list that the user could answer with a yes'],
    [' Its summary names the commands for the user in their order.', '', 'the user does not know what to run'],
  ],
};

test('M-046.AC-04, M-046.AC-08 F-25: release-stopped.md runs its checks in their order and all of them again after a cancel or a put-back, and a stop changes nothing, shows no list, and names the commands in its summary', () => {
  proves(IN_ORDER);
  proves(STOPS);
  holds(IN_ORDER, plugin(STOPPED), STOPPED);
  holds(STOPS, plugin(STOPPED), STOPPED);
});

test('M-046.AC-01, M-046.AC-04: release-stopped.md settles the open merge first, then another open operation, then the uncommitted changes, then the commit made by hand', () => {
  assert.ok(existsSync(join(ROOT, 'plugin', STOPPED)), `plugin/${STOPPED} does not exist`);
  const text = plugin(STOPPED);
  // The nearest block of each rule: the tests above check what it says.
  const at = [MERGE, OPERATION, UNCOMMITTED, BY_HAND].map((rule) => text.indexOf(missing(rule, text).block.split('\n')[0]!));
  assert.equal(new Set(at).size, 4, 'two checks stand in one block');
  assert.deepEqual(at, [...at].sort((a, b) => a - b), 'the checks are in another order');
});

const RESUME: Rule = {
  name: 'only the steps after the release commit',
  parts: [
    [/\bsteps still to do\b/i, 'the steps still to do'],
    [/`chore: release v<version>`/, 'the message with a version'],
    [/`chore: release <YYYY-MM-DD>`/, 'the message with a date'],
    [/`Refs:[^`]*`[^.;\n]*\b(?:each|every)\b|\b(?:each|every)\b[^.;\n]*`Refs:/i, 'the Refs: trailer of each unit'],
    [/\bonly when\b[^.\n]*`released`[^.\n]*\band\b[^.\n]*\brelease commit\b|\bonly when\b[^.\n]*\brelease commit\b[^.\n]*\band\b[^.\n]*`released`|\brelease commit\b[^.\n]*\bcounts only\b[^.\n]*`released`/i, 'that the state and the release commit both count, so a reverted release commit does not'],
    [/\bbranch\b[^\n]*\bdefault branch\b/i, 'that the commit is on the branch or the default branch'],
    [/\bby hand\b/i, 'that a commit made by hand with that message counts'],
    [/\b(?:commit|one)\b[^\n]{0,60}\b(?:that|which) (?:last )?(?:set|wrote|made)\b[^.;\n]{0,40}(?:`(?:status: )?released`|\bstate\b)/i, 'that it is the commit that set the state that is there now (F-05)'],
  ],
  sample: '- A release to resume, only when the unit is `released` and its branch or the default branch holds the release commit: `chore: release v<version>` or `chore: release <YYYY-MM-DD>`, with the `Refs:` trailer of each unit, also when the user made it by hand with that message, and it is the commit that set the `released` state that is there now. Show the steps still to do as the gate-2 list, ask once, and go on from there.',
  bad: [
    [' or `chore: release <YYYY-MM-DD>`', '', 'a dated release never resumes'],
    [', with the `Refs:` trailer of each unit', '', 'the release commit of another unit counts'],
    ['only when the unit is `released` and its branch or the default branch holds the release commit', 'when its branch or the default branch holds the release commit', 'a reverted release commit counts'],
    ['only when the unit is `released` and its branch or the default branch holds the release commit', 'only when the unit is `released`', 'the state alone counts (M-045 F-46)'],
    [', also when the user made it by hand with that message', '', 'no word on a commit by hand'],
    [', and it is the commit that set the `released` state that is there now', '', 'a reverted release commit counts for a later commit by hand (F-05)'],
  ],
};

test('M-046.AC-06: a release shows only the steps after its release commit when the unit is released and that commit exists, in both forms of its message and with the trailer of each unit, also made by hand, and not after its revert, also when a later commit by hand set the state again (F-05)', () => {
  proves(RESUME);
  holds(RESUME, single(), 'the single release text');
});

const STAGE: Rule = {
  name: 'the release commit stages its files by name',
  parts: [
    [/^\d+\. The release commit\b/, 'the release commit step'],
    [/\b(?:stage|add)\w*\b[^.;\n]*\bby (?:name|path)\b/i, 'that the files are staged by name'],
    [/\bnever\b[^.;\n]*(?:\ball\b|\bgit add (?:-A|\.)|\bcommit -a\b|`-a`)/i, 'that it never stages all changes'],
  ],
  sample: '2. The release commit: `CHANGELOG.md` and `roadmap.md`. Stage its files by name, never all changes.',
  bad: [
    ['Stage its files by name, never all changes.', 'Stage all changes.', 'the edits of the user go into the release commit'],
    [', never all changes', '', 'no word against a commit of all changes'],
  ],
};

// The numbered step of a text, by its number and its first words.
function step(file: string, starts: RegExp): string {
  const found = blocks(plugin(file)).find((b) => starts.test(b));
  assert.ok(found, `${file} has no step ${starts}`);
  return found;
}

test('M-046.AC-07: the release commit stages its files by name, never all changes, and the release commit step of the combined release names that rule itself', () => {
  proves(STAGE);
  holds(STAGE, single(), 'the single release text');
  const own = step(COMBINED, /^\d+\. The release commit on the release branch\b/);
  assert.match(own, /\bstage by (?:name|path)\b|\bstaged? (?:its files |them )?by (?:name|path)\b/i, 'step 2 of release-combined.md does not stage by name');
  assert.doesNotMatch(own.replace(/\b(?:never|not)\b[^.;\n]*/g, ''), /git add (?:-A|\.)|commit -a\b/, 'step 2 of release-combined.md stages all changes');
});

const UNSTAGE: Rule = {
  name: 'a file that the user staged',
  parts: [
    [/\bstaged\b/i, 'the staged file'],
    [/\bunstag\w+|`git restore --staged\b/i, 'that the release unstages it'],
    [/\bbefore\b[^.\n]*\bmerge\b|^1\. |\bfirst\b/i, 'that this comes before the first merge'],
    [/\b(?:content|edits?|changes?|work)\b[^.\n]*\b(?:stays?|kept|keeps?|remains?|uncommitted)\b|\bstays?\b[^.\n]*\b(?:uncommitted|as (?:it is|they are))\b/i, 'that its content stays as it is'],
  ],
  sample: '- After the yes and before the first merge, unstage each file that the user staged (`git restore --staged -- <files>`): its content stays as it is, uncommitted.',
  bad: [
    ['unstage each file that the user staged (`git restore --staged -- <files>`): its content', 'the content of a file that the user staged', 'the release commit takes it, or git refuses the merge (F-01)'],
    [': its content stays as it is, uncommitted', '', 'the work can be lost'],
  ],
};

test('M-046.AC-07 D-13: after the yes and before the first merge, the release unstages a file of the user, whose content stays uncommitted, and step 1 of the combined release does it too', () => {
  proves(UNSTAGE);
  holds(UNSTAGE, plugin(ORDER), 'release-order.md');
  assert.match(step(COMBINED, /^1\. /), /\bunstag\w+|\bstaged\b/i, 'step 1 of release-combined.md has no word on a file that the user staged');
});

const REFUSED: Rule = {
  name: 'a merge or a switch that git refuses',
  parts: [
    [/\brefus\w+\b/i, 'that git refuses it'],
    [/\bmerge\b/i, 'the merge'],
    [/\bswitch\b/i, 'the switch'],
    [/\b(?:change|edit|work|file)s?\b[^.\n]{0,40}\buser\b|\buser's\b[^.\n]{0,40}\b(?:change|edit|work|file)/i, 'that a change of the user is the reason'],
    [/\bshow\w*\b[^.\n]*\berror\b/i, 'that the release shows the error'],
    [/\bstop/i, 'that it stops'],
    [/\b(?:never|not|no)\b[^.\n]*\bstash/i, 'that it never stashes the change'],
    [/\b(?:never|not|no)\b[^.\n]*\bcommit/i, 'that it never commits the change'],
    [/\b(?:never|not|no)\b[^.\n]*\b(?:drop|discard|delet|overwrit|restor|reset)/i, 'that it never drops the change'],
  ],
  sample: '- When git refuses a merge or a switch of the release because of a change of the user, show the error and the files, and stop. Never stash, commit, or drop the change.',
  bad: [
    [' Never stash, commit, or drop the change.', '', 'the session stashes the change'],
    ['stash, commit, or drop', 'drop', 'the session commits it'],
    ['show the error and the files, and stop', 'go on with the next step', 'the release goes on half done'],
    ['a merge or a switch', 'a merge', 'the switch to the default branch has no rule (F-15)'],
  ],
};

test('M-046.AC-07 F-15: when git refuses a merge or a switch of the release because of a change of the user, the single and the combined release show the error, stop, and never stash, commit, or drop the change', () => {
  proves(REFUSED);
  holds(REFUSED, single(), 'the single release text');
  // The rules of the release skill hold for a combined release; the steps of release-order.md do not.
  const skill = missing(REFUSED, plugin(SKILL)).misses.length === 0;
  assert.ok(skill || /\bgit refuses (?:a|the|this|that|each|any)\b[^.\n]*\b(?:merge|switch)\b/i.test(plugin(COMBINED)), 'the rule stands in no text that holds for a combined release: the release skill, or release-combined.md');
});

const SET: Rule = {
  name: 'the questions and stops of a combined release',
  parts: [
    [/\brelease-stopped\.md\b/, 'the rules of release-stopped.md'],
    [/\bbefore (?:any|a|the first|each) (?:`git )?switch\b/i, 'that they come before any switch of branch'],
    [/\brelease branch\b|<release branch>/i, 'that they hold for the release branch'],
    [/\b(?:each|every) quick\b/i, 'that they hold for each quick of the set'],
  ],
  sample: '- Before any switch of branch, run the checks of `references/release-stopped.md` for the release branch and for each quick of the set. Each command to run again names every ID of the set.',
  bad: [
    ['Before any switch of branch, run', 'Switch to the release branch, then run', 'the switch comes first (M-045 F-48)'],
    [' and for each quick of the set', '', 'the record of a quick is not read'],
  ],
};

test('M-046.AC-09: a combined release runs the checks of a stopped release for the release branch and each quick before any switch, and each command to run again names every ID of the set, also where release-stopped.md writes one ID', () => {
  proves(SET);
  const text = combined();
  holds(SET, text, 'the combined release text');
  const ids = blocks(plugin(COMBINED)).filter((b) => /\bcommands?\b[^.;\n]*\bnames? (?:each|every) ID of the set\b/i.test(b));
  assert.ok(ids.some((b) => /\brelease-stopped\.md\b|\bcommands? to run again\b/.test(b)), 'the rule for the IDs of a command does not hold for the stops of release-stopped.md');
});

const BRANCH: Rule = {
  name: 'a release branch with no commit of its own',
  parts: [
    [/\brelease branch\b|<release branch>/i, 'the release branch'],
    [/\bexists\b/i, 'that it exists already'],
    [/\bno (?:own commit|commit of its own)\b/i, 'that it holds no commit of its own'],
    [/\buses? (?:it|that branch|the branch)\b|`git switch <release branch>`/i, 'that the release uses it'],
    [/--ff-only <default>|\bfast-forward\w*\b[^.;\n]*(?:<default>|\bdefault branch\b)/i, 'that it is brought to the head of the default branch (F-43)'],
  ],
  sample: '1. `git switch -c <release branch> <default>`; when the release branch exists with no commit of its own (a stop at the first merge), use that branch, brought to the head of `<default>` with `git merge --ff-only <default>`, in place of a new one.',
  bad: [
    ['; when the release branch exists with no commit of its own (a stop at the first merge), use that branch, brought to the head of `<default>` with `git merge --ff-only <default>`, in place of a new one', '', 'the step of today, where git refuses the branch'],
    ['with no commit of its own (a stop at the first merge), ', ', ', 'a branch with commits of its own is used as new'],
    [', brought to the head of `<default>` with `git merge --ff-only <default>`', '', 'the release starts from an old head of the default branch (F-43)'],
  ],
};

test('M-046.AC-10: a combined release uses the release branch that exists when that branch holds no commit of its own', () => {
  proves(BRANCH);
  holds(BRANCH, combined(), 'the combined release text');
});

const CLIENT: Rule = {
  name: 'what a stopped release left in the client repo',
  inSection: true,
  parts: [
    [/\bclient repo\b/i, 'the client repo'],
    [/\bmerge --abort\b/, 'the command that cancels an open merge'],
    [/\brestore\b[^\n]*(?:--worktree|--staged|--source|<file)/, 'the command that puts the files back'],
    [/\brevert\b[^\n]*</, 'the command that undoes a commit'],
    [/\bversion file\b/i, 'the version file'],
    [/\bchangelog\b/i, 'the changelog'],
    [/\bby hand\b/i, 'a commit made by hand'],
    [/\bstop\b/i, 'that the release stops'],
    [/\b(?:no|never a|without a) (?:client )?write\b|\bwrites? nothing\b|\bchanges? nothing\b/i, 'that it writes nothing'],
    [/\bfixed (?:write )?form\b|\bsafe (?:git )?form\b|core\.hooksPath/i, 'the safe git form of the commands'],
  ],
  not: [[/\bone question\b/i, 'a question']],
  sample: '## Client repo\n\nStop before the list, with no write in either repo, and name the command for the user, in the fixed form:\n\n- an open merge: `git -C \'<path>\' … merge --abort`;\n- an uncommitted version file or changelog of the client release commit: `… restore --staged --worktree -- <files>`;\n- a commit made by hand that holds them: `… revert --no-edit <commit>`.\n',
  bad: [
    ['- an open merge: `git -C \'<path>\' … merge --abort`;\n', '', 'no command for the open merge'],
    ['`… restore --staged --worktree -- <files>`', 'the user commits them', 'the advice to commit the files'],
    ['- a commit made by hand that holds them: `… revert --no-edit <commit>`.\n', '', 'no stop at a commit by hand'],
    ['with no write in either repo, ', '', 'no word on writes'],
    [', in the fixed form', '', 'the plain git form, which runs the hooks of the client'],
  ],
};

test('M-046.AC-11: a workspace release, single or combined, stops before its list with no write at what a stopped release left in the client repo, and names the command that cancels the merge, puts the files back, or undoes the commit', () => {
  proves(CLIENT);
  holds(CLIENT, workspace(), 'the workspace release text');
  holds(CLIENT, combinedWorkspace(), 'the combined workspace release text');
});

const HITS: Rule = {
  name: 'how a workspace release finds what a stopped release left in the client repo',
  parts: [
    [/\bstopped release left in the client repo\b/i, 'what a stopped release left in the client repo'],
    [/\bMERGE_HEAD\b/, 'the look for an open merge'],
    [/\buncommitted\b[^;\n]*\bversion file\b[^;\n]*\bchangelog\b/i, 'the look for an uncommitted version file or changelog'],
    [/\bon the client branch\b|\bby hand\b/i, 'the look for a commit made by hand on the client branch'],
    [/\brelease-stopped\.md\b/, 'that a hit means to read release-stopped.md'],
  ],
  sample: '- What a stopped release left in the client repo; a hit: read `references/release-stopped.md`. The hits: an open merge (`rev-parse --verify --quiet MERGE_HEAD`); an open revert, cherry-pick, or rebase; an uncommitted version or section in the version file or the changelog; the next version or its section on the client branch, in a commit made by hand.',
  bad: [
    ['an open merge (`rev-parse --verify --quiet MERGE_HEAD`); ', '', 'no look for an open merge (F-23)'],
    ['an uncommitted version or section in the version file or the changelog; ', '', 'no look for uncommitted files (F-23)'],
    ['; the next version or its section on the client branch, in a commit made by hand', '', 'no look for a commit made by hand (F-23)'],
  ],
};

const CLIENT_OPERATION: Rule = {
  name: 'an open revert, cherry-pick, or rebase in the client repo',
  parts: [
    [/\brevert\b/i, 'the revert'],
    [/\bcherry-pick\b/i, 'the cherry-pick'],
    [/\brebase\b/i, 'the rebase'],
  ],
  sample: HITS.sample,
  bad: [['an open revert, cherry-pick, or rebase; ', '', 'the undo of a commit stopped at a conflict, and the stop names it again (F-16)']],
};

test('M-046.AC-11 F-23: a workspace release says how it finds an open merge, an uncommitted version file or changelog, and a commit made by hand that holds them in the client repo', () => {
  proves(HITS);
  holds(HITS, plugin(WORKSPACE), 'release-workspace.md');
});

test('M-046.AC-11 F-16: an open revert, cherry-pick, or rebase in the client repo is a hit too, with the commands that finish and cancel it', () => {
  proves(CLIENT_OPERATION);
  holds({ ...CLIENT_OPERATION, parts: [...HITS.parts, ...CLIENT_OPERATION.parts] }, plugin(WORKSPACE), 'the hits of release-workspace.md');
  const client = part('## Client repo');
  holds({ ...CLIENT_OPERATION, parts: [...CLIENT_OPERATION.parts, [/--continue\b/, 'the command that finishes it'], [/--abort\b/, 'the command that cancels it']] }, client, '## Client repo of release-stopped.md');
});

test('M-046.AC-11 F-04, F-06: in the client repo, a commit made by hand counts only while its text is still there, and its other files follow the rule of the root repo', () => {
  const byHand = blocks(part('## Client repo')).find((b) => /\bby hand\b/i.test(b) && /\brevert\b[^`\n]*</.test(b));
  assert.ok(byHand, '## Client repo has no rule for a commit made by hand');
  assert.match(byHand, /\bstill (?:there|in|holds?|on|stands?|present)\b/i, 'a revert of the user is named as the commit to undo');
  assert.match(byHand, /\bother files\b[^\n]*`## Invariants`|`## Invariants`[^\n]*\bother files\b|\blacks\b|\bdeleted later\b/i, 'the other files do not follow `## Invariants`, and a file that was deleted later is not left out');
});

test('M-046.AC-11 F-22: the combined workspace release itself stops at what a stopped release left in the client repo, on the client release branch and on the fix/<slug> of each quick', () => {
  const own = blocks(plugin(COMBINED_WORKSPACE)).find((b) => /\bbefore gate 2\b/i.test(b) && /\bstopped release left in the client repo\b/i.test(b));
  assert.ok(own, 'no stop of release-combined-workspace.md names what a stopped release left in the client repo');
  assert.match(own, /\bstopped release left in the client repo\b[^;\n]*\bclient release branch\b/i, 'the client release branch is not looked at');
  assert.match(own, /\bstopped release left in the client repo\b[^;\n]*`fix\/<slug>`[^;\n]*\beach quick\b/i, 'the branch of a quick is not looked at');
  assert.match(own, /\bwrite nothing in either repo\b|\bno write in either repo\b/i, 'no word on writes');
});

const FILE_TOOLS = /\bfile tools?\b/i;

const LINES: Rule = {
  name: 'the missing lines of the client commits',
  parts: [
    [/`## Client commits`/, 'the `## Client commits` lines'],
    [/\brelease commit\b/i, 'that the root release commit writes them'],
    [/\b(?:each|every)\b[^.;\n]*\bcommit\b/i, 'each commit of the client branch'],
    [/\bno merge\b|--no-merges\b|\bnot a merge\b|\bbut merges\b/i, 'that a merge gets no line'],
    [/\bno (?:record|line)\b[^.;\n]*\bnames?\b|\bnot (?:yet )?(?:named|listed)\b/i, 'that only a commit that no record names gets one'],
    [/\balso (?:when|after|once|of a client branch that)\b[^.\n]*\bmerged\b/i, 'that a merge of the client branch into the client default branch changes nothing'],
    [FILE_TOOLS, 'that the lines are written with the file tools'],
  ],
  not: [[/\beach commit of `<base>\.\./, 'a range that is empty after that merge']],
  sample: '- The root release commit writes, with the file tools, one `## Client commits` line for each commit of the unit\'s client branch that is no merge and that no record of the unit names, also when that branch is merged into the client default branch already.',
  bad: [
    ['one `## Client commits` line for each commit of the unit\'s client branch that is no merge and that no record of the unit names', 'the client release commit in `## Client commits`', 'only the client release commit (M-045 F-49)'],
    [' and that no record of the unit names', '', 'a commit gets a second line'],
    [' that is no merge and', '', 'a merge gets a line'],
    [', also when that branch is merged into the client default branch already', '', 'the line of a merged fix stays missing (F-07)'],
    ['each commit of the unit\'s client branch', 'each commit of `<base>..<client branch>`', 'the range is empty after the merge (F-07)'],
    [', with the file tools,', '', 'a shell runs a part of a commit subject (F-12)'],
  ],
};

const SET_LINES: Rule = {
  name: 'the missing lines of the client commits of a set',
  parts: [
    [/`## Client commits`/, 'the `## Client commits` lines'],
    [/\bno (?:record|line)\b[^.;\n]*\bnames?\b|\bnot (?:yet )?(?:named|listed)\b|\bmissing\b/i, 'the commits that no record names'],
    [/`fix\/<slug>`[^\n]*\b(?:its|that) quick\b/i, 'a commit of a fix/<slug> in the record of its quick'],
    [/\bclient release branch\b[^\n]*\beach quick\b/i, 'a commit of the client release branch alone in the record of each quick of the client set'],
    [FILE_TOOLS, 'that the lines are written with the file tools'],
  ],
  sample: '- The missing `## Client commits` lines, written with the file tools: a commit of a `fix/<slug>` goes in the record of its quick, and one of the client release branch alone in the record of each quick of the client set.',
  bad: [
    ['a commit of a `fix/<slug>` goes in the record of its quick, and ', '', 'no home for the commit of a quick'],
    [', and one of the client release branch alone in the record of each quick of the client set', '', 'no home for a commit of the release branch'],
    [', written with the file tools', '', 'a shell runs a part of a commit subject (F-12)'],
  ],
};

test('M-046.AC-12: the root release commit writes, with the file tools, a Client commits line for each client commit that is no merge and that no record names, also when the client branch is merged already; in a combined release, in the record of its quick, or of each quick for the client release branch', () => {
  proves(LINES);
  proves(SET_LINES);
  holds(LINES, workspace(), 'the workspace release text');
  holds(SET_LINES, plugin(COMBINED_WORKSPACE), 'release-combined-workspace.md');
});
