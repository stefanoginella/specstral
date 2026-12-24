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
// rule is tried first on a sample text that holds it and on changed samples that break it.

const plugin = (file: string): string => readFileSync(join(ROOT, 'plugin', file), 'utf8');
const SKILL = 'skills/release/SKILL.md';
const STOPPED = 'references/release-stopped.md';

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
    [/\bopen (?:git |merge|operation|revert)|\b(?:merge|operation)\b[^.;\n]*\bopen\b/i, 'an open git operation'],
    [/\buncommitted\b|`git status --porcelain\b/i, 'an uncommitted change in the files of the release commit'],
    [/`released`/, 'the `released` state'],
    [/\bnew (?:release |changelog )?section\b|\bsection\b[^.;\n]*\b(?:new|lacks)\b/i, 'a new release section on the unit branch'],
    [/\brelease-stopped\.md\b/, 'that a hit means to read release-stopped.md'],
    [/\bno question\b|\basks? nothing\b/i, 'that there is no question with no hit'],
  ],
  sample: '- Before the gate-2 list of each release, look for an open git operation, an uncommitted change in a file of the release commit, the `released` state, and a new release section of the unit branch. A hit: read `references/release-stopped.md` first. No hit: no question and no word on it.',
  bad: [
    ['Before the gate-2 list of', 'After the yes to', 'it looks after the list'],
    ['an open git operation, ', '', 'no look for an open merge'],
    [', the `released` state,', '', 'no look for the state'],
    ['a new release section of the unit branch', 'the changelog', 'no look for a new section'],
    ['No hit: no question and no word on it.', 'No hit: ask to go on.', 'a question in a clean release'],
  ],
};

test('M-046.AC-07: before its list, each release looks for an open git operation, an uncommitted change in the files of the release commit, the released state, and a new release section, reads release-stopped.md only on a hit, and asks nothing when it stopped clean', () => {
  proves(LOOK);
  holds(LOOK, plugin(SKILL), 'the release skill');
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
    [/\bstop\b[^\n]*\bfinish/i, 'the choice to stop so that the user finishes the merge'],
    [/\bbranch\b[^.;\n]*\bmerged in\b|\bmerged branch\b/i, 'that it names the branch that is merged in'],
    [/\b(?:each|every) file\b[^.;\n]*\bconflict\b/i, 'that it names each file in conflict'],
    [/\blos(?:es?|t|ing)\b[^.;\n]*\b(?:fix|solv|resol)|\b(?:fix|solv|resol)\w*[^.;\n]*\blost\b/i, 'that a cancel loses the conflict fixes'],
    [/\bcancel\w*\b[^\n]{0,200}\b(?:no|nothing|none)\b[^.;\n]{0,60}\bsolved\b[^.\n]{0,60}\b(?:else|otherwise)\b[^.\n]{0,60}\bstop\b|\b(?:no|nothing|none)\b[^.;\n]{0,60}\bsolved\b[^.\n]{0,80}\bcancel\b[^.\n]{0,60}\b(?:else|otherwise)\b[^.\n]{0,60}\bstop\b|\b(?:a|one|any|some) (?:conflict|file)[^.;\n]{0,60}\bsolved\b[^.\n]{0,80}\bstop\b[^.\n]{0,60}\b(?:else|otherwise)\b[^.\n]{0,60}\bcancel\b/i, 'that cancel is recommended with no conflict solved, else stop'],
    [/\brecommend/i, 'which choice is recommended'],
    [/\b(?:no|never|not)\b[^.;\n]*\bput(?:s|ting)?(?:-| )(?:[^\s.;]+ ){0,4}back\b/i, 'that no put-back is offered'],
  ],
  not: [[/\bgit restore\b/, 'a put-back of a file']],
  sample: '- An open merge (`MERGE_HEAD` exists): ask one question that names the branch that is merged in and each file still in conflict, and says that a cancel loses the conflict fixes made so far. Two choices: cancel it with `git merge --abort`, or stop, so the user finishes it. Recommend the cancel while no conflict is solved, else the stop. Offer no put-back of a file.',
  bad: [
    ['the branch that is merged in and ', '', 'the branch is not named'],
    ['each file still in conflict', 'the conflict', 'the files are not named'],
    [', and says that a cancel loses the conflict fixes made so far', '', 'no word on the loss'],
    [', or stop, so the user finishes it', '', 'one choice'],
    ['Recommend the cancel while no conflict is solved, else the stop.', 'Recommend the cancel.', 'always cancel'],
    ['Recommend the cancel while no conflict is solved, else the stop.', 'Recommend the stop while no conflict is solved, else the cancel.', 'the wrong way round'],
    ['Offer no put-back of a file.', 'Or put the files back with `git restore`.', 'a put-back in the open merge (M-045 F-47)'],
  ],
};

test('M-046.AC-01: at an open merge, the release asks one question with the branch, the files in conflict, and the loss of a cancel, to cancel or to stop, recommends cancel only with no conflict solved, and offers no put-back', () => {
  proves(MERGE);
  holds(MERGE, single(), 'the single release text');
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
    [/`released`[^\n]*\bput\b[^\n]*\bback\b[^\n]*\bend\b[^\n]*\bnothing chang/i, 'with the `released` state, the choices put back and end with nothing changed'],
    [/\b(?:never|no|not)\b[^.;\n]*\bcommit/i, 'that a commit of the `released` state is never offered'],
    [/\b(?:else|otherwise|without it|with no such state)\b[^\n]*\bput\b[^\n]*\bback\b[^\n]*\bstop\b[^\n]*\buser commits\b/i, 'else the choices put back and stop so that the user commits them'],
  ],
  sample: '- Uncommitted changes in these files: show each change, and ask one question. When the `released` state is one of them: put them back to the last commit, or end with nothing changed; never offer to commit them. Else: put them back, or stop, so the user commits them first.',
  bad: [
    ['; never offer to commit them', '', 'no word against the commit'],
    ['or end with nothing changed; never offer to commit them. Else: put them back, or stop', 'or stop', 'the choices of M-045 for each state (F-46)'],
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

test('M-046.AC-03: the question about uncommitted changes offers put back or end when the released state is one of them, never a commit, else put back or stop for a commit; and the state is read again after a put-back (M-045 F-48)', () => {
  proves(UNCOMMITTED);
  proves(AGAIN);
  holds(UNCOMMITTED, single(), 'the single release text');
  holds(AGAIN, single(), 'the single release text');
});

const BY_HAND: Rule = {
  name: 'a commit that the user made by hand',
  parts: [
    [/\bby hand\b/i, 'the commit made by hand'],
    [/`released`[^\n]*\b(?:no release commit|release commit is missing)\b|\bno release commit\b[^\n]*`released`/i, 'a `released` unit with no release commit'],
    [/`done`[^\n]*\bsection\b|\bsection\b[^\n]*`done`/i, 'a `done` unit with a release section'],
    [/\bnewer than the last release\b/i, 'that the section is newer than the last release'],
    [/\b(?:default branch|<default(?: branch)?>`?) (?:lacks|does not (?:hold|have))\b/i, 'that the default branch lacks the section'],
    [/\bstop\b/i, 'that the release stops'],
    [/\b(?:no|without a|never a) (?:gate-2 |release )?list\b/i, 'that it shows no list'],
    [/\b(?:each|every)\b[^.;\n]*\bcommit\b/i, 'that it names each such commit'],
    [/\bgit revert\b[^`\n]*</, 'the git revert that undoes it'],
    [/\bgit restore\b[^`\n]*--source\b/, 'the command that brings another file back'],
    [/\b(?:each|every) (?:other )?file\b/i, 'that each other file gets that command'],
  ],
  not: [[/\bone question\b/i, 'a question']],
  sample: '- A commit that the user made by hand: the unit is `released` with no release commit, or it is `done` and the `CHANGELOG.md` of its branch holds a release section that is newer than the last release and that the default branch lacks. Stop with no list, and change nothing. Name each such commit with `git revert --no-edit <commit>`, and each file in it that a release commit does not write with the command that brings it back after the undo: `git restore --source=<commit> --staged --worktree -- <files>`, then a commit of them.',
  bad: [
    ['the unit is `released` with no release commit, or it is', 'the unit is', 'the state of M-045 F-46 is left out'],
    [' that is newer than the last release and', '', 'an old section that a unit adds meets the stop'],
    [' and that the default branch lacks', '', 'a section of the default branch meets the stop'],
    ['Stop with no list, and change nothing.', 'Show the list again.', 'the release goes on'],
    ['`git revert --no-edit <commit>`', '`git reset --hard <commit>^`', 'a reset, which loses the other files'],
    ['`git restore --source=<commit> --staged --worktree -- <files>`, then a commit of them', 'by hand', 'no command for the other files'],
  ],
};

test('M-046.AC-04, M-046.AC-05: when the user committed the leftovers by hand, the release stops with no list and names each commit with its git revert, and each other file with the command that brings it back', () => {
  proves(BY_HAND);
  holds(BY_HAND, single(), 'the single release text');
});

test('M-046.AC-01, M-046.AC-04: release-stopped.md settles the open merge first, then another open operation, then the uncommitted changes, then the commit made by hand', () => {
  assert.ok(existsSync(join(ROOT, 'plugin', STOPPED)), `plugin/${STOPPED} does not exist`);
  const text = plugin(STOPPED);
  const at = [MERGE, OPERATION, UNCOMMITTED, BY_HAND].map((rule) => {
    holds(rule, text, STOPPED);
    return text.indexOf(missing(rule, text).block.split('\n')[0]!);
  });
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
  ],
  sample: '- A release to resume, only when the unit is `released` and its branch or the default branch holds the release commit: `chore: release v<version>` or `chore: release <YYYY-MM-DD>`, with the `Refs:` trailer of each unit, also when the user made it by hand with that message. Show the steps still to do as the gate-2 list, ask once, and go on from there.',
  bad: [
    [' or `chore: release <YYYY-MM-DD>`', '', 'a dated release never resumes'],
    [', with the `Refs:` trailer of each unit', '', 'the release commit of another unit counts'],
    ['only when the unit is `released` and its branch or the default branch holds the release commit', 'when its branch or the default branch holds the release commit', 'a reverted release commit counts'],
    ['only when the unit is `released` and its branch or the default branch holds the release commit', 'only when the unit is `released`', 'the state alone counts (M-045 F-46)'],
    [', also when the user made it by hand with that message', '', 'no word on a commit by hand'],
  ],
};

test('M-046.AC-06: a release shows only the steps after its release commit when the unit is released and that commit exists, in both forms of its message and with the trailer of each unit, also made by hand, and not after its revert', () => {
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

test('M-046.AC-07: the release commit stages its files by name, never all changes, in the single and the combined release', () => {
  proves(STAGE);
  holds(STAGE, single(), 'the single release text');
  holds(STAGE, combined(), 'the combined release text');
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
  const ids = blocks(plugin('references/release-combined.md')).filter((b) => /\bcommands?\b[^.;\n]*\bnames? (?:each|every) ID of the set\b/i.test(b));
  assert.ok(ids.some((b) => /\brelease-stopped\.md\b|\bcommands? to run again\b/.test(b)), 'the rule for the IDs of a command does not hold for the stops of release-stopped.md');
});

const BRANCH: Rule = {
  name: 'a release branch with no commit of its own',
  parts: [
    [/\brelease branch\b|<release branch>/i, 'the release branch'],
    [/\bexists\b/i, 'that it exists already'],
    [/\bno (?:own commit|commit of its own)\b/i, 'that it holds no commit of its own'],
    [/\buses? (?:it|that branch|the branch)\b|`git switch <release branch>`/i, 'that the release uses it'],
    [/<default>|\bdefault branch\b/i, 'that it is brought to the head of the default branch'],
  ],
  sample: '1. `git switch -c <release branch> <default>`; when the release branch exists with no commit of its own (a stop at the first merge), use that branch, brought to the head of `<default>` with `git merge --ff-only <default>`, in place of a new one.',
  bad: [
    ['; when the release branch exists with no commit of its own (a stop at the first merge), use that branch, brought to the head of `<default>` with `git merge --ff-only <default>`, in place of a new one', '', 'the step of today, where git refuses the branch'],
    ['with no commit of its own (a stop at the first merge), ', ', ', 'a branch with commits of its own is used as new'],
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

const LINES: Rule = {
  name: 'the missing lines of the client commits',
  parts: [
    [/`## Client commits`/, 'the `## Client commits` lines'],
    [/\brelease commit\b/i, 'that the root release commit writes them'],
    [/\b(?:each|every)\b[^.;\n]*\bcommit\b/i, 'each commit of the client branch'],
    [/\bno merge\b|--no-merges\b|\bnot a merge\b|\bbut merges\b/i, 'that a merge gets no line'],
    [/\bno (?:record|line)\b[^.;\n]*\bnames?\b|\bnot (?:yet )?(?:named|listed)\b/i, 'that only a commit that no record names gets one'],
  ],
  sample: '- The root release commit writes one `## Client commits` line for each commit of the unit\'s client branch, past the client default branch, that is no merge and that no record of the unit names.',
  bad: [
    ['one `## Client commits` line for each commit of the unit\'s client branch, past the client default branch, that is no merge and that no record of the unit names', 'the client release commit in `## Client commits`', 'only the client release commit (M-045 F-49)'],
    [' and that no record of the unit names', '', 'a commit gets a second line'],
    [' that is no merge and', '', 'a merge gets a line'],
  ],
};

const SET_LINES: Rule = {
  name: 'the missing lines of the client commits of a set',
  parts: [
    [/`## Client commits`/, 'the `## Client commits` lines'],
    [/\bno (?:record|line)\b[^.;\n]*\bnames?\b|\bnot (?:yet )?(?:named|listed)\b|\bmissing\b/i, 'the commits that no record names'],
    [/`fix\/<slug>`[^\n]*\b(?:its|that) quick\b/i, 'a commit of a fix/<slug> in the record of its quick'],
    [/\bclient release branch\b[^\n]*\beach quick\b/i, 'a commit of the client release branch alone in the record of each quick of the client set'],
  ],
  sample: '- The missing `## Client commits` lines: a commit of a `fix/<slug>` goes in the record of its quick, and one of the client release branch alone in the record of each quick of the client set.',
  bad: [
    ['a commit of a `fix/<slug>` goes in the record of its quick, and ', '', 'no home for the commit of a quick'],
    [', and one of the client release branch alone in the record of each quick of the client set', '', 'no home for a commit of the release branch'],
  ],
};

test('M-046.AC-12: the root release commit writes a Client commits line for each client commit that is no merge and that no record names; in a combined release, in the record of its quick, or of each quick for the client release branch', () => {
  proves(LINES);
  proves(SET_LINES);
  holds(LINES, workspace(), 'the workspace release text');
  holds(SET_LINES, plugin('references/release-combined-workspace.md'), 'release-combined-workspace.md');
});
