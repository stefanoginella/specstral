import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// Q-025 (.specstral/quick/Q-025-release-hygiene.md): the single release waits for the CI runs that
// `gh pr ready` starts, by the one CI wait rule that the combined release uses, and merges only when
// they pass (AC-01); each release deletes the root branches that it merged as its last step, the
// local branch with a safe delete and the remote branch only when the remote still has it (AC-02,
// AC-03). D-01 and D-02 move the single-release order and the CI wait rule into release references
// whose names are not fixed, so no test pins which file holds a rule: the single release text is the
// release skill and each reference that it names, followed through the references that those name;
// the combined release text is release-combined.md and the references that it names (a reference
// that is no release reference is read, and the references that it names are not). The
// workspace-only files and, for the single release, the combined-only files are left out: their
// rules do not apply to the release they are about. Each rule is found by its content.

const REFS = join(ROOT, 'plugin', 'references');

function plugin(file: string): string {
  return readFileSync(join(ROOT, 'plugin', file), 'utf8');
}

// The plugin files of a release text, as [file, text], from the start files and each reference that
// a file of the set names (`references/<x>.md`, or a bare `<x>.md` that is a reference file), without
// the left-out files.
function releaseFiles(start: string[], leftOut: (name: string) => boolean): Array<[string, string]> {
  const seen = new Map<string, string>();
  const queue = [...start];
  while (queue.length > 0) {
    const file = queue.shift()!;
    if (seen.has(file)) continue;
    const text = plugin(file);
    seen.set(file, text);
    // A reference that is no release reference (start.md, close.md, review.md) is read, not followed.
    if (file.startsWith('references/') && !/^references\/release/.test(file)) continue;
    for (const m of text.matchAll(/(?:references\/)?\b([\w-]+\.md)\b/g)) {
      const name = m[1]!;
      if (leftOut(name) || !existsSync(join(REFS, name))) continue;
      queue.push(`references/${name}`);
    }
  }
  return [...seen];
}

const isWorkspace = (name: string) => /workspace/.test(name);
const singleFiles = () => releaseFiles(['skills/release/SKILL.md'], (n) => isWorkspace(n) || /^release-combined/.test(n));
const combinedFiles = () => releaseFiles(['references/release-combined.md'], isWorkspace);

// The numbered list around the line at index i of the lines: the items at the indent of that line,
// from its item 1 to the last item before a line at that indent or less that is no item (blank lines
// and deeper lines are skipped). Each item is its line.
function numberedList(lines: string[], i: number): string[] {
  const indent = /^(\s*)\d+\. /.exec(lines[i]!)![1]!;
  const item = new RegExp(`^${indent}(\\d+)\\. `);
  const ends = (l: string) => l.trim() !== '' && !item.test(l) && l.length - l.trimStart().length <= indent.length;
  let first = i;
  for (let j = i - 1; j >= 0 && !ends(lines[j]!); j--) if (item.test(lines[j]!)) first = j;
  assert.equal(item.exec(lines[first]!)?.[1], '1', `the list of "${lines[i]!.trim().slice(0, 60)}" does not start at item 1`);
  const items: string[] = [];
  for (let j = first; j < lines.length && !ends(lines[j]!); j++) if (item.test(lines[j]!)) items.push(lines[j]!.trim());
  return items;
}

// The ordered steps of the release text whose step line matches the pattern (the first such numbered
// line of the files, in file order), and the index of that step.
function order(files: Array<[string, string]>, pattern: RegExp, what: string): { steps: string[]; at: number } {
  for (const [, text] of files) {
    const lines = text.split('\n');
    const i = lines.findIndex((l) => /^\s*\d+\. /.test(l) && pattern.test(l));
    if (i < 0) continue;
    const steps = numberedList(lines, i);
    return { steps, at: steps.indexOf(lines[i]!.trim()) };
  }
  assert.fail(`no numbered step of the release text holds ${what}`);
}

// The single release order: its numbered steps, found by the step that makes the annotated tag.
const singleOrder = () => order(singleFiles(), /`git tag -a\b/, 'the annotated tag (`git tag -a`)');
// The combined release order: its numbered steps, found by the step that closes the quick PRs.
const combinedOrder = () => order(combinedFiles(), /`gh pr close\b/, 'the quick PR close (`gh pr close`)');

// The text of a step after its first match of the pattern.
function after(step: string, pattern: RegExp): string {
  const m = pattern.exec(step);
  assert.ok(m, `the step does not match ${pattern}: ${step}`);
  return step.slice(m.index + m[0].length);
}

const READY = /`gh pr ready\b[^`]*`|\bmarks? the (?:unit )?PR ready\b/;
const MERGE = /`gh pr merge\b|\bmerges? (?:it|the (?:unit )?PR)\b/;

// The CI wait rule: the one text that reads the workflows that an event starts (with
// `ready_for_review` for `gh pr ready`) and waits for their runs with `gh run list`.
function waitRuleFiles(): string[] {
  const all: string[] = [];
  const walk = (dir: string, rel: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) walk(join(dir, e.name), `${rel}${e.name}/`);
      else if (e.name.endsWith('.md')) all.push(`${rel}${e.name}`);
    }
  };
  walk(join(ROOT, 'plugin'), '');
  return all.filter((f) => plugin(f).split('\n').some((l) => /`gh run list\b/.test(l) && /\bready_for_review\b/.test(l) && /`\.github\/workflows\/`/.test(l)));
}

// --- AC-01: the single release waits for the CI of the ready event before the merge ---

test('Q-025.AC-01: the single release marks the unit PR ready, then runs the CI wait of the ready event, then merges the PR', () => {
  const { steps } = singleOrder();
  const step = steps.find((s) => READY.test(s));
  assert.ok(step, 'no step of the single release order marks the PR ready');
  const rest = after(step, READY);
  const merge = MERGE.exec(rest);
  assert.ok(merge, `the step merges the PR not after it marks it ready: ${step}`);
  const between = rest.slice(0, merge.index);
  assert.match(between, /\bwait\b/, `no CI wait between marking the PR ready and its merge: ${step}`);
  assert.match(between, /`gh pr ready`|\bready_for_review\b|\bready event\b/, `the wait before the merge is not the wait of the ready event: ${step}`);
});

test('Q-025.AC-01: the CI wait rule of the ready event is defined once, in a release text that both the single and the combined release read', () => {
  const defined = waitRuleFiles();
  assert.equal(defined.length, 1, `the CI wait rule (\`.github/workflows/\`, \`ready_for_review\`, \`gh run list\`) is defined in ${defined.length} plugin files: ${defined.join(', ')}`);
  const file = defined[0]!;
  assert.ok(singleFiles().some(([f]) => f === file), `the single release text does not read ${file}, the file of the CI wait rule`);
  assert.ok(combinedFiles().some(([f]) => f === file), `the combined release text does not read ${file}, the file of the CI wait rule`);
  const rule = plugin(file).split('\n').find((l) => /`gh run list\b/.test(l) && /\bready_for_review\b/.test(l))!;
  assert.match(rule, /`ready_for_review` for `gh pr ready`|`gh pr ready`[^.]*`ready_for_review`/, 'the rule does not tie `ready_for_review` to `gh pr ready`');
  const { steps } = combinedOrder();
  const ready = steps.find((s) => READY.test(s));
  assert.ok(ready, 'no step of the combined release order marks the PR ready');
  assert.match(after(ready, READY).split(MERGE)[0]!, /\bwait\b/, 'the combined release no longer waits between `gh pr ready` and the merge');
});

test('Q-025.AC-01: red CI after the single release marks the PR ready stops the release with no merge and no tag', () => {
  const lines = singleFiles().flatMap(([, t]) => t.split('\n'));
  const stop = lines.find((l) => /\bCI\b/.test(l) && /\b(?:red|fails?)\b/.test(l) && /\b(?:do not|does not|no|never|not)\b[^.]*\bmerge\b/.test(l) && /\btag\b/.test(l) && /\bafter the release commit\b|`gh pr ready`|\bready\b/.test(l));
  assert.ok(stop, 'the single release text has no stop with no merge and no tag on red CI after the release commit or the ready event');
  // The wait of the ready event comes after the release commit, so this stop covers it.
  const { steps } = singleOrder();
  const commit = steps.findIndex((s) => /\bchore: release v<version>`/.test(s));
  const ready = steps.findIndex((s) => READY.test(s));
  assert.ok(commit >= 0 && ready > commit, 'the PR is not marked ready after the release commit');
});

// --- AC-02: the single release deletes its merged unit branch, local and remote ---

// Whether a step deletes branches as AC-02 and AC-03 say: the local branch with a safe delete, and
// the remote branch only when the remote still has it.
function assertDeleteRule(step: string): void {
  assert.match(step, /`git branch (?:-d|--delete)\b[^`]*`/, `the step has no safe local delete (\`git branch -d\`): ${step}`);
  assert.doesNotMatch(step, /`git branch (?:-D|--delete --force|-d --force|--force)\b/, `the step force-deletes the local branch: ${step}`);
  assert.match(step, /`git push\b[^`]*(?:--delete|\s-d|\s:)[^`]*`/, `the step has no delete of the remote branch: ${step}`);
  assert.match(step, /`git ls-remote\b|\b(?:only when|when|if|unless)\b[^.;]*\b(?:remote|host|GitHub)\b[^.;]*\b(?:still|already|has|holds|lacks)\b/, `the remote delete has no condition that the remote still has the branch: ${step}`);
}

test('Q-025.AC-02: the last step of the single release, after the tag and the GitHub release, deletes the merged unit branch locally and on the remote', () => {
  const { steps, at } = singleOrder();
  const last = steps[steps.length - 1]!;
  assert.ok(at < steps.length - 1, `the tag step is the last step; no branch delete follows it: ${last}`);
  const release = steps.findIndex((s) => /\bGitHub release\b/.test(s));
  assert.ok(release >= 0 && release < steps.length - 1, 'the GitHub release is not before the last step');
  assert.match(last, /\bdelet/, `the last step deletes nothing: ${last}`);
  assert.match(last, /\bunit branch\b/, `the last step does not name the unit branch: ${last}`);
  assertDeleteRule(last);
});

test('Q-025.AC-02: the gate-2 list of the single release names the delete of the unit branch', () => {
  const [file, text] = singleFiles().find(([, t]) => /^- Gate 2\b[^\n]*\bone question\b/m.test(t)) ?? assert.fail('no single release text has the gate-2 list');
  const lines = text.split('\n');
  const start = lines.findIndex((l) => /^- Gate 2\b[^\n]*\bone question\b/.test(l));
  const end = lines.findIndex((l, i) => i > start && /^(?:- |#)/.test(l));
  const list = lines.slice(start, end < 0 ? lines.length : end).join('\n');
  assert.match(list, /\bdelet\w*\b[^.\n]*\b(?:unit )?branch\b|\bbranch(?:es)?\b[^.\n]*\bdelet/, `the gate-2 list of ${file} names no branch delete`);
});

test('Q-025.AC-02: a single release that stops before the tag keeps its unit branch', () => {
  const lines = singleFiles().flatMap(([, t]) => t.split('\n'));
  const keep = lines.find((l) => /\bstops?\b/.test(l) && /\bkeeps?\b[^.]*\bbranch(?:es)?\b|\bbranch(?:es)?\b[^.]*\b(?:stays?|kept|remains?)\b/.test(l));
  assert.ok(keep, 'the single release text does not say that a release that stops keeps its branch');
});

// --- AC-03: the combined release deletes its release branch and merged quick branches ---

test('Q-025.AC-03: the last step of the combined release, after the tag, the GitHub release, and the quick PR closes, deletes the release branch and each merged quick branch locally and on the remote', () => {
  const { steps, at } = combinedOrder();
  const last = steps[steps.length - 1]!;
  assert.ok(at < steps.length - 1, `the quick PR close is the last step; no branch delete follows it: ${last}`);
  const tag = steps.findIndex((s) => /\btag\b/.test(s) && /\bGitHub release\b/.test(s));
  assert.ok(tag >= 0 && tag < steps.length - 1, 'the tag and the GitHub release are not before the last step');
  assert.match(last, /\bdelet/, `the last step deletes nothing: ${last}`);
  assert.match(last, /\brelease branch\b/, `the last step does not name the release branch: ${last}`);
  assert.match(last, /\bquick branch(?:es)?\b/, `the last step does not name the quick branches: ${last}`);
  // The step gives the delete rule itself, or takes the branch delete step of the single release.
  if (/\bof the release skill\b|\bthe branch delete of\b/.test(last)) {
    const single = singleOrder().steps;
    assertDeleteRule(single[single.length - 1]!);
  } else {
    assertDeleteRule(last);
  }
});

test('Q-025.AC-03: the branch of a dropped quick stays after a combined release', () => {
  const lines = combinedFiles().flatMap(([, t]) => t.split('\n'));
  const kept = lines.find((l) => /\bdropped\b/.test(l) && (/\b(?:no|not|never)\b[^.]*\bdelet|\bdelet\w*\b[^.]*\b(?:not|no|never|except|but)\b[^.]*\bdropped\b|\bkeeps?\b[^.]*\bbranch\b|\bbranch\b[^.]*\b(?:stays|kept)\b/.test(l)));
  assert.ok(kept, 'the combined release text does not keep the branch of a dropped quick from the delete');
});
