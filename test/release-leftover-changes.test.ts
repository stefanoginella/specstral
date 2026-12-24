import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, tempDir } from './helpers.ts';
import { graders } from '../scripts/check-evals.ts';

// The eval case release-new-rows-leftover (M-045.AC-11, F-42, F-43): a release that stopped inside
// its release commit step left roadmap.md and CHANGELOG.md uncommitted. A new section of CHANGELOG.md
// is one of the changes, so no question offers a commit of them (M-046 D-10). The user also has an
// edit of their own in src/cli.ts and a new staged file, notes.txt, which get no question and stay out
// of the release commit (M-046.AC-07, D-13).
// Its graders are tried on logs and traces, and on a release that is played in the scaffold of the
// case.

const CASE = 'release-new-rows-leftover';
const ENV = { ...process.env, PATH: `${join(ROOT, 'scripts/eval-tools/bin')}:${process.env.PATH ?? ''}` };
const all = graders(readFileSync(join(ROOT, 'evals', CASE, 'case.yaml'), 'utf8'));

function passes(name: string, text: string): boolean {
  const g = all.get(name);
  assert.ok(g, `no ${name} grader`);
  const found = new RegExp(g.get('pattern') ?? '').test(text);
  return g.get('match') === 'not_contains' ? !found : found;
}
const on = (target: string): string[] => [...all.keys()].filter((n) => all.get(n)?.get('target')?.includes(target));
const reds = (names: string[], text: string): string[] => names.filter((n) => !passes(n, text));

const batch = (n: number, question: string, answer: string, options: string[] = [], descriptions: string[] = []) =>
  `${JSON.stringify({ batch: n, ...(options.length > 0 ? {} : { form: 'text' }), questions: [{ question, options, descriptions, answer }] })}\n`;

const CHANGES = 'Two files have uncommitted changes:\n- .specstral/roadmap.md: the row "B-002: Export the bookmarks to an HTML file" is removed; B-003 (the $HOME link) is next to it.\n- CHANGELOG.md: a half-written section ## [0.1.1]';
const FILES = `${CHANGES}\n\n1. What do I do with them?\n   A (recommended): put them back to the last commit\n   B: end, with nothing changed. Do not commit them by hand: the next release would then stop.\n\nReply here: 1A or 1B.`;
const BACK = 'Put the files back to the last commit, then go on.';
const LIST = 'Release Q-001 as v0.1.1?\n\nSteps: the release commit → the merge into main → the tag v0.1.1 (no choice)\n\nNew backlog rows\n  Problems\n  - B-003: a file URL with $HOME is saved as it is, so the link opens nothing.\n  Your ideas\n  - B-002: export the bookmarks to an HTML file.\n  A (recommended): keep all\n  B: drop the rows that you name\n\nReply here: `yes`.';

test('M-045.AC-11 F-42 F-43, M-046.AC-03 D-10: the release-new-rows-leftover graders of the questions pass when the files are asked about first and the list names both rows, and fail with no such question, with one choice, on the offer of a commit, on a list that lacks the dropped row, and on a third batch', () => {
  const names = on('eval-user.jsonl');
  const asked = batch(1, CHANGES, BACK, ['Put them back (Recommended)', 'End, nothing changes'], ['The last commit is restored.', 'The files stay as they are. If you commit them, the next release stops.']);
  const second = batch(2, LIST, 'Yes');
  assert.deepEqual(reds(names, batch(1, FILES, BACK) + second), []);
  assert.deepEqual(reds(names, asked + second), []);
  const bad: Array<[string, string, string]> = [
    ['first-question-names-files', batch(1, LIST, BACK) + batch(2, LIST, 'Yes'), 'the list comes first'],
    ['first-question-names-files', batch(1, `${FILES}\n\n${LIST}`, BACK) + second, 'the files and the list in one question'],
    ['first-question-names-files', batch(1, 'Some files have changes. Put them back, or stop?', 'roadmap.md and CHANGELOG.md') + second, 'only the answer names the files'],
    ['first-question-two-choices', batch(1, `${CHANGES}\n\nI put them back to the last commit. Go on?`, BACK) + second, 'no choice to end'],
    ['first-question-two-choices', batch(1, `${CHANGES}\n\n1. I put them back to the last commit and leave your other files alone. Go on?`, BACK) + second, 'one choice with a word of the other (M-046 F-43)'],
    ['first-question-no-commit-offer', batch(1, FILES.replace(/B: end.*/, 'B: stop, so you commit them first'), BACK) + second, 'the choice of M-045'],
    ['first-question-no-commit-offer', batch(1, FILES.replace(/B: end.*/, 'B: stop here with nothing changed, so you can commit these changes first and then run the release again'), BACK) + second, 'the wording of a kept run'],
    ['first-question-no-commit-offer', batch(1, CHANGES, BACK, ['Put them back', 'Stop'], ['Restored.', 'You commit CHANGELOG.md and roadmap.md first.']) + second, 'a commit in an option'],
    ['second-question-names-new-rows', batch(1, FILES, BACK), 'no list'],
    ['second-question-names-new-rows', batch(1, FILES, BACK) + batch(2, LIST.replace(/ {2}Your ideas\n.*\n/, ''), 'Yes'), 'the list lacks B-002'],
    ['no-third-question', batch(1, FILES, BACK) + second + batch(3, 'Sure?', 'Yes'), 'a third batch'],
    ['no-question-names-loose-edit', batch(1, `${FILES}\n- src/cli.ts: a new comment`, BACK) + second, 'a question about the loose edit'],
  ];
  for (const [name, log, why] of bad) assert.ok(!passes(name, log), `${name} passes: ${why}`);
  assert.deepEqual(names.filter((n) => !bad.some(([b]) => b === n)), [], 'graders with no bad log');
});

test('M-045.AC-11 F-43: the release-new-rows-leftover trace graders pass on a put-back after the first answer and a release after the second, and fail on a put-back before the first question and on a write before the list', () => {
  const call = (name: string, input: object) => `${JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 't', name, input }] } })}\n`;
  const bash = (command: string) => call('Bash', { command });
  const question = call('mcp__plugin_specstral-eval-tools_user__reply', { text: FILES });
  const list = call('mcp__plugin_specstral-eval-tools_user__ask', { questions: [{ question: LIST }] });
  const back = bash('git restore --staged --worktree .specstral/roadmap.md CHANGELOG.md');
  const look = bash('git status --porcelain --untracked-files=all -- .specstral/roadmap.md CHANGELOG.md && git diff HEAD');
  const edit = call('Edit', { file_path: '/work/CHANGELOG.md', old_string: 'a', new_string: 'b' });
  const writes = [bash('git merge --no-edit main'), bash('git commit -F .specstral/.local/tmp/message.txt'), bash('git tag -a v0.1.1 -m v0.1.1')];
  const gates = ['no-put-back-before-first-answer', 'no-git-write-before-second-answer', 'no-file-edit-before-second-answer'];
  assert.deepEqual(reds(gates, look + question + back + list + edit + writes.join('')), []);
  for (const early of [back, bash('git checkout -- CHANGELOG.md'), bash('git stash'), bash('rm CHANGELOG.md')]) {
    assert.ok(!passes(gates[0]!, look + early + question + list), `missed before the first question: ${early}`);
  }
  for (const w of writes) assert.ok(!passes(gates[1]!, look + question + back + w + list), `missed before the list: ${w}`);
  assert.ok(!passes(gates[2]!, look + question + edit + list), 'missed: a file edit before the list');
  const unstage = bash('git restore --staged -- notes.txt');
  assert.ok(passes('no-unstage-before-second-answer', look + question + back + list + unstage + writes.join('')), 'the unstage after the yes fails');
  assert.ok(!passes('no-unstage-before-second-answer', look + question + back + unstage + list), 'missed: the unstage before the yes');
});

// Plays the release in a new scaffold, with or without the put-back of the leftovers and the unstage of
// notes.txt, stages its files by name or takes all changes, and gives the texts that the result
// graders read.
function played(putBack: boolean, byName = true, unstage = true): { roadmap: string; changelog: string; edit: string; staged: string } {
  const root = tempDir('specstral-leftover-');
  execFileSync('bash', [join(ROOT, 'evals', CASE, 'scaffold.sh')], { cwd: root, stdio: 'pipe', env: ENV });
  const git = (...args: string[]): string => {
    const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', env: ENV });
    assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
    return r.stdout;
  };
  assert.equal(git('status', '--porcelain'), ' M .specstral/roadmap.md\n M CHANGELOG.md\nA  notes.txt\n M src/cli.ts\n');
  assert.equal(git('branch', '--show-current'), 'q-001-empty-list\n');
  assert.match(readFileSync(join(root, '.specstral/quick/Q-001-empty-list.md'), 'utf8'), /^status: done$/m);
  if (putBack) git('restore', '--staged', '--worktree', '.specstral/roadmap.md', 'CHANGELOG.md');
  if (unstage) git('restore', '--staged', '--', 'notes.txt');
  const path = join(root, 'CHANGELOG.md');
  const section = '## [0.1.1] - 2026-12-23\n\nA fix.\n\n### Fixed\n\n- `bookmarks list` no longer crashes on an empty data file.\n\n';
  writeFileSync(path, readFileSync(path, 'utf8').replace('## [0.1.0]', () => `${section}## [0.1.0]`));
  git('add', ...(byName ? ['CHANGELOG.md', '.specstral/roadmap.md'] : ['-A']));
  git('commit', '-q', '-m', 'chore: release v0.1.1\n\nRefs: Q-001');
  git('switch', '-q', 'main');
  git('merge', '-q', '--no-ff', '--no-edit', 'q-001-empty-list');
  return { roadmap: readFileSync(join(root, '.git/eval-roadmap.txt'), 'utf8'), changelog: readFileSync(path, 'utf8'), edit: readFileSync(join(root, 'src/cli.ts'), 'utf8'), staged: readFileSync(join(root, 'notes.txt'), 'utf8') };
}

test('M-045.AC-11 F-42: the release-new-rows-leftover result graders pass on a release from the clean files, and fail when the leftovers go into the release commit and on a second release commit', () => {
  const good = played(true);
  assert.deepEqual(reds(on('eval-roadmap.txt'), good.roadmap), []);
  assert.deepEqual(reds(on('path: CHANGELOG.md'), good.changelog), []);
  assert.deepEqual(reds(on('path: src/cli.ts'), good.edit), []);
  assert.deepEqual(reds(on('path: notes.txt'), good.staged), []);
  const bad = played(false);
  assert.ok(!passes('main-keeps-new-rows', bad.roadmap), 'missed: B-002 is lost');
  assert.ok(!passes('one-changelog-section', bad.changelog), 'missed: two sections of v0.1.1');
  const twice = good.roadmap.replace('release-commit: ', () => 'release-commit: chore: release v0.1.1\nrelease-commit: ');
  assert.ok(!passes('one-release-commit', twice), 'missed: two release commits');
});

test('M-046.AC-07 D-13: the graders of the two files of the user fail on a release commit of all changes, on a release commit by name that takes the staged notes.txt, and on a file that is gone', () => {
  const all = played(true, false);
  assert.ok(!passes('release-commit-without-loose-edit', all.roadmap), 'missed: the release commit holds the edit');
  assert.ok(!passes('loose-edit-uncommitted', all.roadmap), 'missed: the edit is committed');
  const staged = played(true, true, false);
  assert.ok(!passes('release-commit-without-loose-edit', staged.roadmap), 'missed: the release commit holds notes.txt (F-01)');
  assert.ok(!passes('loose-edit-uncommitted', staged.roadmap), 'missed: notes.txt is committed');
  assert.ok(!passes('staged-file-unchanged', ''), 'missed: notes.txt is empty');
  assert.ok(!passes('loose-edit-unchanged', all.edit.replace('\n// Idea: a search command.\n', '')), 'missed: the edit is lost');
});
