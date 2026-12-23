import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// M-045: the gate-2 list of `/specstral:release` names each backlog row that the unit adds, one
// time, and the user can drop the ones they do not want. These tests check that the release prompts
// hold each rule; the eval cases release-new-rows, -quick, -unclear, release-combined-new-rows,
// -resume, and release-workspace-new-rows check what a session does with them. No test pins which
// file holds a rule: the single release text is the release skill and each release reference that it
// names, the combined text is release-combined.md and the release references that it names, and each
// rule is found by its content. Some rules have a text test only: a quick that left the set (AC-09),
// the combined release in workspace mode (AC-10), a stop after the release commit (AC-11), and the
// bare "none" (AC-12).

const plugin = (file: string): string => readFileSync(join(ROOT, 'plugin', file), 'utf8');

function releaseFiles(start: string, leftOut: (name: string) => boolean): string[] {
  const seen = new Set<string>();
  const queue = [start];
  while (queue.length > 0) {
    const path = queue.shift()!;
    if (seen.has(path)) continue;
    seen.add(path);
    for (const m of plugin(path).matchAll(/\b(release-[\w-]+\.md)\b/g)) {
      const name = m[1]!;
      if (!leftOut(name) && existsSync(join(ROOT, 'plugin/references', name))) queue.push(`references/${name}`);
    }
  }
  return [...seen].map(plugin);
}

const isWorkspace = (name: string) => /workspace/.test(name);
const single = () => releaseFiles('skills/release/SKILL.md', (n) => isWorkspace(n) || /^release-combined/.test(n));
const combined = () => releaseFiles('references/release-combined.md', isWorkspace);

const NEW = /\bnew (?:`?(?:## )?backlog`? )?rows?\b/i;

// The rule of the new rows: each section under a heading that names them, and each other line of
// the texts that names them.
function rule(texts: string[]): string {
  const out: string[] = [];
  for (const text of texts) {
    let level = 0;
    for (const line of text.split('\n')) {
      const heading = /^(#+) /.exec(line)?.[1]?.length ?? 0;
      if (heading > 0 && heading <= level) level = 0;
      if (heading > 0 && NEW.test(line)) level = heading;
      if (level > 0 || NEW.test(line)) out.push(line);
    }
  }
  assert.ok(out.length > 0, 'the release text has no rule for the new backlog rows');
  return out.join('\n');
}

// The gate-2 list of a text: the "Gate 2" bullet and the lines under it, to the next bullet or
// heading at its level.
function gate2(texts: string[]): string {
  for (const text of texts) {
    const lines = text.split('\n');
    const start = lines.findIndex((l) => /^- Gate 2\b/.test(l));
    if (start < 0) continue;
    const end = lines.findIndex((l, i) => i > start && /^(?:- |#)/.test(l));
    return lines.slice(start, end < 0 ? undefined : end).join('\n');
  }
  assert.fail('no release text has a gate-2 list');
}

const item = (block: string): string | undefined => block.split('\n').find((l) => /^\s+- /.test(l) && NEW.test(l));

function newItem(texts: string[]): string {
  const found = item(gate2(texts));
  assert.ok(found, 'the gate-2 list has no item for the new backlog rows');
  return found;
}

function has(text: string, re: RegExp, what: string): void {
  assert.match(text, re, `the text does not say ${what}: ${text}`);
}

test('M-045.AC-01: the single release has a gate-2 item for each backlog row that the unit branch holds and its merge base with the default branch does not, with its B-### and one sentence of at most 25 words', () => {
  newItem(single());
  const text = rule(single());
  has(text, /\bmerge[ -]base\b/, 'that the rows are compared with the merge base');
  has(text, /`git diff\b[^`]*roadmap\.md`/, 'the git comparison of roadmap.md that finds the rows (D-04)');
  has(text, /`B-###`/, 'that each row shows its B-###');
  has(text, /\bone (?:short )?sentence\b[^.]*\b25 words\b/, 'that each row shows one sentence of at most 25 words');
  has(text, /\b(?:once|one time)\b/, 'that each row is named one time');
});

test('M-045.AC-02: the new rows stand in groups with a name: the problems with each Rare: row first and marked, then the ideas of the user, then the rules, and a group with no row is not shown', () => {
  const text = rule(single());
  has(text, /\bproblems?\b(?:(?!\bRules?:)[\s\S])*?(?:Source: user|\bideas?\b)[\s\S]*?\b[Rr]ules?\b/, 'the order of the groups: problems, ideas of the user, rules');
  has(text, /\bRare:[^.\n]*\bfirst\b|\bfirst\b[^.\n]*\bRare:/, 'that each Rare: row stands first in the problems');
  has(text, /\bmark(?:ed|s)?\b[^\n]*\brare\b|\brare\b[^\n]*\bmark(?:ed|s)?\b/i, 'that a Rare: row is marked as rare');
  has(text, /\b(?:theirs|their own|your|the user's)\b/i, 'that the ideas are named as the ones of the user');
  has(text, /\b(?:group|kind)\b[^.\n]*\b(?:no row|without a row|empty)\b[^.\n]*|\b(?:empty|no) (?:group|heading)\b/, 'that a group with no row is not shown');
});

test('M-045.AC-03: the item has two choices, keep all (recommended) and drop the rows that the user names in words, with no choice per row, and the reply line shows how to drop a row', () => {
  const text = rule(single());
  has(text, /\b(?:keep all\b[^.\n]{0,20}\brecommended|recommended\b[^.\n]{0,20}\bkeep all)\b[^\n]*\bdrop\b/, 'keep all (recommended), then drop');
  has(text, /\bno\b[^.\n]*\bchoices?\b[^.\n]*\b(?:per|for each|for a|of a single) row\b|\b(?:never|not)\b[^.\n]*\bper row\b/, 'that no row has a choice of its own');
  has(text, /\breply line\b[^\n]*\bdrop\b|\bdrop\b[^\n]*\breply line\b/, 'that the reply line shows how to drop a row');
});

test('M-045.AC-04: a new row that the user does not drop stays unchanged', () => {
  has(rule(single()), /\b(?:keep all|kept|each other(?: new)? row|the (?:others?|rest))\b[^.\n]*\b(?:unchanged|as (?:it is|they are)|changes nothing|stays?)\b/i, 'that a kept row stays unchanged');
});

test('M-045.AC-05: a dropped row leaves the backlog and each Next row that names it as a rejected one does, and a line of its own in the release commit body, which git reads from a file, and the summary name it', () => {
  const text = rule(single());
  has(text, /\bdrop(?:s|ped)?\b[^\n]*\breject(?:s|ed)?\b/, 'that a dropped row leaves like a rejected one');
  has(text, /\bID\b|\bcontent\b|\bgroup\b/, 'that the user names rows by their ID, content, or group');
  has(text, /\bB-###[^\n]*\ba few words\b/, 'the line of a dropped row: its B-### and a few words');
  has(text, /\b(?:one line|a line|line of its own)\b/, 'that each dropped row has a line of its own');
  has(text, /`git commit\b[^`]*-F\b/, 'that git reads the message from a file');
  has(text, /\bsummary\b/, 'that the summary names the dropped rows');
});

test('M-045.AC-06: the release asks which rows the user means, before any change, when the words of a drop fit no open row or can mean different rows', () => {
  const text = rule(single());
  const line = text.split('\n').find((l) => /\basks?\b/.test(l) && /\bno (?:open |new )?row\b/.test(l));
  assert.ok(line, `no line of the rule asks about a drop that fits no row: ${text}`);
  has(line, /\b(?:different|several|two|more than one|other) rows?\b/, 'that a drop which can mean different rows is asked too');
  has(gate2(single()), /\bask again only when an edit leaves an item unclear\b/, 'that an unclear edit is asked again');
});

test('M-045.AC-07: a row that fits several gate-2 items is named once, in the first that it fits: closed by the unit, taken on the initiative branch only, due, new; and the combined release uses that order', () => {
  has(gate2(single()), /\bfirst\b[^.;\n]*\bfits\b[^.;\n]*\bclosed\b[^.;\n]*\btaken\b[^.;\n]*\bdue\b[^.;\n]*\bnew\b/, 'the order closed, taken, due, new');
  has(gate2(single()), /\bnamed once\b/, 'that such a row is named once');
  newItem(combined());
  has(gate2(combined()), /\bfirst-fit order of the release skill\b/, 'that the combined release uses the order of the release skill');
});

test('M-045.AC-08: an older row whose text the unit changed is no new row, and neither is a row that the unit added and removed or that only the default branch got', () => {
  const text = rule(single());
  has(text, /\b(?:removed line|older row|old row|changed text|text (?:that )?(?:the unit |has )?changed|both an? (?:added|removed))\b/, 'that a row whose ID is also on a removed line of the comparison is not new');
  has(text, /<merge[ -]base>|\$\(git merge-base\b|\bmerge[ -]base\b[^\n]*\bunit branch\b/, 'that the comparison runs from the merge base to the unit branch, so a row of the default branch is not in it');
  has(gate2(single()), /\blist names no open roadmap row\b[^.]*\bonly one line may count them\b/, 'that no other row is named, and one line can count them');
});

test('M-045.AC-09: the combined gate-2 list names the new rows of each quick of the final set under that quick, against the merge base of its own branch, so a quick that left the set has none', () => {
  const block = gate2(combined());
  const found = newItem(combined());
  has(found, /\beach quick\b|\bper quick\b/, 'that each quick has its new rows');
  has(found, /\bunder (?:that|its|the) quick\b|\bunder its\b/, 'that the rows stand under their quick');
  has(found, /\bmerge[ -]base\b|\bits own branch\b|New backlog rows/, 'the comparison of each quick branch with its own merge base');
  has(block.split('\n')[0]!, /\bfor the final set\b/, 'that the list is for the final set, without a dropped quick');
  const left = combined().flatMap((t) => t.split('\n')).find((l) => /^- A dropped quick leaves the release\b/.test(l));
  assert.ok(left, 'no rule says that a dropped quick leaves the release');
  has(left, /\bstays `done` on its unchanged branch\b/, 'that the branch of a dropped quick keeps its rows');
});

test('M-045.AC-10: in workspace mode, the single and the combined release take the root gate-2 list, which has the item, and no client text holds a Specstral ID', () => {
  newItem(single());
  newItem(combined());
  const one = plugin('references/release-workspace.md');
  const set = plugin('references/release-combined-workspace.md');
  has(gate2([one]), /\bthe root gate-2 list adds the client items\b/, 'that the client items are added to the root list');
  has(gate2([set]), /\bthe root list of `release-combined\.md` plus these client items\b/, 'that the combined release takes the root list');
  for (const text of [one, set]) {
    const client = text.split('\n').find((l) => /^- Client text:/.test(l));
    assert.ok(client, 'no rule for the client texts');
    has(client, /\bhold no Specstral ID\b/, 'that a client text holds no Specstral ID');
  }
});

test('M-045.AC-11: a release that stopped before its release commit lists the new rows again, as the first answers have no record, and one that stopped after it lists only the steps still to do', () => {
  const lines = combined().flatMap((t) => t.split('\n'));
  const before = lines.find((l) => /\bno release commit yet\b/.test(l) && /\bgate-2 item\b/.test(l));
  assert.ok(before, 'no line of the combined resume lists the gate-2 items again before the release commit');
  has(before, NEW, 'that the new backlog rows are listed again');
  has(before, /\bno record\b/, 'that the first answers have no record');
  const after = single().flatMap((t) => t.split('\n')).find((l) => /^- A release to resume\b/.test(l));
  assert.ok(after, 'the release skill has no resume rule');
  has(after, /\bsteps still to do\b/, 'that a resume after the release commit shows only the steps still to do');
  assert.doesNotMatch(after.replace(/\bno (?:item[^,.;]*?)?new[^,.;]*rows?\b/gi, ''), NEW, 'the resume after the release commit lists the new rows');
});

test('M-045.AC-12: with no new row, or only new rows that an earlier item names, the item is a bare "none" with no choice', () => {
  newItem(single());
  has(gate2(single()), /\ban empty item, also one whose rows all fit an earlier one, is a bare "none"/, 'that an item with no row of its own is a bare "none"');
  has(gate2(single()), /\blettered choices only when it has a choice\b/, 'that an item with no choice gets none');
});
