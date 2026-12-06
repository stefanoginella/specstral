import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// Q-026 (.specstral/quick/Q-026-gate-2-list.md): the gate-2 list of `/specstral:release` keeps the
// fixed release steps on one line with their real values under one confirmation, with lettered
// choices only for items with a choice (AC-01, D-02); it names each open `## Next`, `## Later`, or
// `## Backlog` row that the unit's record or diff may have closed, picked by meaning (D-03), to
// remove or keep, and the release commit removes each removed row (AC-02); and for a quick with an
// active initiative, a taken row that only the initiative branch holds is in the list, and on remove
// a commit on that branch right after the step-7 sync merge removes it, pushed with it (AC-03, D-04).
// No test pins which file holds a rule: the single release text is the release skill and each
// release reference that it names (as in test/release-hygiene.test.ts), the combined release text is
// release-combined.md and the references that it names; the workspace files are left out. Each rule
// is found by its content.

const REFS = join(ROOT, 'plugin', 'references');

function plugin(file: string): string {
  return readFileSync(join(ROOT, 'plugin', file), 'utf8');
}

function releaseFiles(start: string[], leftOut: (name: string) => boolean): Array<[string, string]> {
  const seen = new Map<string, string>();
  const queue = [...start];
  while (queue.length > 0) {
    const file = queue.shift()!;
    if (seen.has(file)) continue;
    const text = plugin(file);
    seen.set(file, text);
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

// The gate-2 list of a release text: the first block that starts with a "Gate 2" bullet or heading,
// to the next bullet or heading at its level or above. Its lines are joined, and the file is named.
function gate2(files: Array<[string, string]>): { file: string; block: string } {
  for (const [file, text] of files) {
    const lines = text.split('\n');
    const start = lines.findIndex((l) => /^(?:- |#+ )Gate 2\b/.test(l));
    if (start < 0) continue;
    const heading = /^(#+) /.exec(lines[start]!);
    const ends = heading ? (l: string) => new RegExp(`^#{1,${heading[1]!.length}} `).test(l) : (l: string) => /^(?:- |#)/.test(l);
    let end = lines.findIndex((l, i) => i > start && ends(l));
    if (end < 0) end = lines.length;
    return { file, block: lines.slice(start, end).join('\n') };
  }
  assert.fail('no release text has a gate-2 list (a "Gate 2" bullet or heading)');
}

// The items of a block: each bullet line with its deeper lines, as one string.
function items(block: string): string[] {
  const out: string[] = [];
  for (const line of block.split('\n')) {
    if (/^\s*[-*] |^\s*\d+\. /.test(line)) out.push(line.trim());
    else if (out.length > 0 && line.trim() !== '') out[out.length - 1] += ` ${line.trim()}`;
  }
  return out;
}

// The numbered step of the single release order whose line matches the pattern.
function step(pattern: RegExp, what: string): string {
  for (const [, text] of singleFiles()) {
    const line = text.split('\n').find((l) => /^\s*\d+\. /.test(l) && pattern.test(l));
    if (line) return line;
  }
  assert.fail(`no numbered step of the single release text holds ${what}`);
}

// The roadmap rows item of a gate-2 list: the item that names the open `## Next`, `## Later`, and
// `## Backlog` rows that the unit may have closed.
const ROWS = (s: string) => /`## Next`/.test(s) && /`## Later`/.test(s) && /`## Backlog`/.test(s) && /\bclose[ds]?\b/.test(s);

// --- AC-01: the fixed steps on one line, one confirmation, lettered choices only for items with a choice ---

test('Q-026.AC-01: the gate-2 list shows the fixed release steps on one line with their real values', () => {
  const { file, block } = gate2(singleFiles());
  const line = items(block).find((i) => /\bone line\b/.test(i));
  assert.ok(line, `the gate-2 list of ${file} does not put the fixed steps on one line`);
  for (const [what, re] of [
    ['the release commit', /\brelease commit\b/],
    ['the merge', /\bmerge\b/],
    ['the tag', /\btag\b/],
    ['the GitHub release', /\bGitHub release\b/],
    ['the branch delete', /\bdelet\w*\b/],
  ] as const) assert.match(line, re, `the one-line item of ${file} does not name ${what}: ${line}`);
  assert.match(line, /\breal values?\b|\bactual values?\b|\bwith (?:their|its) (?:names|values)\b/, `the one-line item of ${file} does not give the steps with their real values: ${line}`);
});

test('Q-026.AC-01: the gate-2 list asks one confirmation, and gives lettered choices only to the items that have a choice', () => {
  const { file, block } = gate2(singleFiles());
  assert.match(block, /\bone confirmation\b|\bconfirms? (?:it )?once\b/, `the gate-2 list of ${file} asks no single confirmation`);
  const rule = block.split(/(?<=\.)\s/).find((s) => /\blettered\b/.test(s));
  assert.ok(rule, `the gate-2 list of ${file} has no rule for lettered choices`);
  assert.match(rule, /\bonly\b/, `the lettered-choice rule of ${file} does not limit them to the items with a choice: ${rule}`);
  assert.match(rule, /\bchoice\b/, `the lettered-choice rule of ${file} does not name the items with a choice: ${rule}`);
  const steps = items(block).find((i) => /\bone line\b/.test(i));
  assert.ok(steps, `the gate-2 list of ${file} does not put the fixed steps on one line`);
  assert.doesNotMatch(steps, /\b(?:A|B)\b\s*(?:\(recommended\))?\s*:/, `the steps line of ${file} has lettered choices: ${steps}`);
});

// --- AC-02: the roadmap rows that the unit may have closed, and their removal in the release commit ---

test('Q-026.AC-02: the gate-2 list names each open Next, Later, or Backlog row that the unit\'s record or diff may have closed, picked by meaning, with its text, to remove or keep', () => {
  const { file, block } = gate2(singleFiles());
  const item = items(block).find(ROWS);
  assert.ok(item, `the gate-2 list of ${file} has no item for the open \`## Next\`, \`## Later\`, and \`## Backlog\` rows that the unit may have closed`);
  assert.match(item, /\brecord\b/, `the rows item of ${file} does not read the unit's record: ${item}`);
  assert.match(item, /\bdiff\b|\bfiles? (?:that )?(?:its|the) (?:diff|branch|unit) changed\b|\bchanged files?\b/, `the rows item of ${file} does not read the files of the unit's diff: ${item}`);
  assert.match(item, /\bmeaning\b/, `the rows item of ${file} does not pick the rows by meaning (D-03): ${item}`);
  assert.match(item, /\btext\b/, `the rows item of ${file} does not show each row with its text: ${item}`);
  assert.match(item, /\bremove\b/, `the rows item of ${file} offers no remove: ${item}`);
  assert.match(item, /\bkeep\b/, `the rows item of ${file} offers no keep: ${item}`);
});

test('Q-026.AC-02: the release commit removes each roadmap row that the user removes at gate 2', () => {
  const commit = step(/`chore: release v<version>`/, 'the release commit (`chore: release v<version>`)');
  assert.match(commit, /\broadmap\.md\b/, `the release commit step does not change roadmap.md: ${commit}`);
  assert.match(commit, /\b(?:Next|Later)\b[^.;]*\b(?:rows?)\b|\brows?\b[^.;]*\b(?:may have )?closed\b|\bclosed\b[^.;]*\brows?\b/, `the release commit step does not handle the rows that the unit may have closed: ${commit}`);
  assert.match(commit, /\b(?:the user|user's)\b[^.;]*\bremove[sd]?\b|\bremove[sd]?\b[^.;]*\b(?:the user|user's|at gate 2|gate-2)\b/, `the release commit step does not remove the rows that the user removes: ${commit}`);
});

test('Q-026.AC-02: the combined release names the rows that its quicks may have closed at gate 2 and again on a resume with no release commit yet', () => {
  const { file, block } = gate2(combinedFiles());
  const subItems = items(block).slice(1);
  assert.ok(subItems.length === 0 || subItems.some((i) => /\broadmap\b[^.;]*\brows?\b|\brows?\b[^.;]*\bclosed\b/.test(i)), `the combined gate-2 list of ${file} lists its own items and no roadmap rows that the quicks may have closed`);
  const resume = combinedFiles()
    .flatMap(([, t]) => t.split('\n'))
    .find((l) => /\bresume\b|\bno release commit yet\b/i.test(l) && /\bgate-2 item\b/.test(l) && /\brelease commit\b/.test(l));
  assert.ok(resume, 'the combined release has no resume line that lists the gate-2 items of the release commit again');
  assert.match(resume, /\broadmap\b[^.;]*\brows?\b|\brows?\b[^.;]*\bclosed\b/, `the combined resume does not list the roadmap rows again: ${resume}`);
});

// --- AC-03: a taken row that only the active initiative branch holds ---

test('Q-026.AC-03: for a quick with an active initiative, the gate-2 list names a row that the quick\'s record names as taken and that only the initiative branch holds', () => {
  const { file, block } = gate2(singleFiles());
  const item = items(block).find((i) => /\btaken\b/.test(i) && /\binitiative branch\b/.test(i));
  assert.ok(item, `the gate-2 list of ${file} has no item for a taken row on the initiative branch`);
  assert.match(item, /\bonly\b/, `the item of ${file} is not about a row that only the initiative branch holds: ${item}`);
  assert.match(item, /\brecord\b/, `the item of ${file} does not take the row from the quick's record: ${item}`);
  assert.match(item, /\bremove\b/, `the item of ${file} offers no remove: ${item}`);
});

test('Q-026.AC-03: on remove, a commit on the initiative branch right after the sync merge removes the row, pushed with it, before the switch back', () => {
  const sync = step(/`git switch <initiative branch>`/, 'the initiative sync (`git switch <initiative branch>`)');
  const merge = sync.indexOf('`git merge --no-edit <default branch>`');
  assert.ok(merge >= 0, `the sync step has no merge of the default branch: ${sync}`);
  const rest = sync.slice(merge);
  const back = rest.lastIndexOf('`git switch <default branch>`');
  assert.ok(back > 0, `the sync step does not switch back to the default branch after the merge: ${sync}`);
  const between = rest.slice(0, back);
  const removal = between.search(/\bremov\w*\b[^.;]*\brows?\b|\brows?\b[^.;]*\bremov/);
  assert.ok(removal > 0, `the sync step removes no row between the merge and the switch back: ${sync}`);
  assert.match(between.slice(removal), /\bcommit\b/, `the row removal of the sync step is no commit: ${sync}`);
  assert.match(between.slice(removal), /\bpush/, `the sync step does not push the removal commit: ${sync}`);
});
