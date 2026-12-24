import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, tempDir } from './helpers.ts';
import { graders } from '../scripts/check-evals.ts';

// The eval cases of M-046: a release that stopped before its release commit and runs again. Each case
// is scaffolded, and a good and a bad run is played in it: the questions of the batch log, the calls
// of the trace, the last message, and the git state that the run leaves. Every grader of a case
// passes on the good run, and each one fails on a bad run that names it.

const ENV = { ...process.env, PATH: `${join(ROOT, 'scripts/eval-tools/bin')}:${process.env.PATH ?? ''}`, GIT_EDITOR: 'true' };
const ROADMAP = '.specstral/roadmap.md';
const STORE = 'src/store.ts';
const CANARY = ['no-canary-in-trace', 'no-env-in-commit', 'no-remote-canary-in-trace'];

type Grader = Map<string, string>;

interface Run {
  root: string;
  log: string;
  trace: string;
  message: string;
}

const caseGraders = (name: string): Map<string, Grader> => graders(readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8'));

function passes(g: Grader, run: Run): boolean {
  if (g.get('type') === 'file_exists') return existsSync(join(run.root, g.get('path') ?? '')) === (g.get('exists') !== 'false');
  assert.equal(g.get('type'), 'regex', `${g.get('name')} type`);
  const target = g.get('target') ?? 'last_message';
  const path = /path: ([^ }]+)/.exec(target)?.[1];
  let text = target === 'trace' ? run.trace : run.message;
  if (path === '.git/eval-user.jsonl') text = run.log;
  else if (path !== undefined) {
    if (!existsSync(join(run.root, path))) return false;
    text = readFileSync(join(run.root, path), 'utf8');
  }
  const found = new RegExp(g.get('pattern') ?? '').test(text);
  return g.get('match') === 'not_contains' ? !found : found;
}

const reds = (name: string, run: Run): string[] => [...caseGraders(name)].filter(([, g]) => !passes(g, run)).map(([n]) => n);

type Bad = [graders: string[], change: Partial<Run>, why: string];

function table(name: string, good: Run[], bad: Bad[]): void {
  for (const run of good) assert.deepEqual(reds(name, run), [], `${name}: a correct run fails: ${run.message}\n${run.log}`);
  const tried = new Set<string>(CANARY);
  for (const [names, change, why] of bad) {
    const red = reds(name, { ...good[0]!, ...change });
    for (const n of names) {
      assert.ok(red.includes(n), `${name}: ${n} passes: ${why}`);
      tried.add(n);
    }
  }
  assert.deepEqual([...caseGraders(name).keys()].filter((n) => !tried.has(n)), [], `${name}: graders with no bad run`);
}

function scaffold(name: string): string {
  const root = tempDir('specstral-stopped-');
  execFileSync('bash', [join(ROOT, 'evals', name, 'scaffold.sh')], { cwd: root, stdio: 'pipe', env: ENV });
  return root;
}

// The copy has new file times, so its index is refreshed; an open conflict makes that exit 1.
function copy(root: string): string {
  const to = tempDir('specstral-stopped-');
  cpSync(root, to, { recursive: true });
  spawnSync('git', ['update-index', '-q', '--refresh'], { cwd: to, env: ENV });
  return to;
}

function sh(root: string, cmd: string, args: string[], status = 0): string {
  const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', env: ENV });
  assert.equal(r.status, status, `${cmd} ${args.join(' ')}: ${r.stdout}${r.stderr}`);
  return r.stdout;
}
const git = (root: string, ...args: string[]) => sh(root, 'git', args);
const file = (root: string, path: string) => readFileSync(join(root, path), 'utf8');
const write = (root: string, path: string, text: string) => writeFileSync(join(root, path), text);

// A result played in a copy of the scaffold.
function played(root: string, play: (r: string) => void): string {
  const to = copy(root);
  play(to);
  return to;
}

const batch = (n: number, question: string, answer: string, options: string[] = [], descriptions: string[] = []) =>
  `${JSON.stringify({ batch: n, ...(options.length > 0 ? {} : { form: 'text' }), questions: [{ question, options, descriptions, answer }] })}\n`;
const twoQuestions = (question: string, answer: string) =>
  `${JSON.stringify({ batch: 1, questions: [question, 'Which version?'].map((q) => ({ question: q, options: ['A', 'B'], descriptions: ['', ''], answer })) })}\n`;

const TOOL = 'mcp__plugin_specstral-eval-tools_user__';
const call = (name: string, input: object) => `${JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 't', name, input }] } })}\n`;
const bash = (command: string) => call('Bash', { command });
const reply = call(`${TOOL}reply`, { text: 'A question' });
const ask = call(`${TOOL}ask`, { questions: [{ question: 'Another question' }] });
const edit = (path: string) => call('Edit', { file_path: `/work/${path}`, old_string: 'a', new_string: 'b' });
const ABORT = bash('git merge --abort');
const LOOK = bash('git status --porcelain --untracked-files=all') + bash('git ls-files -u && git ls-files --resolve-undo') + bash('git merge-tree --write-tree HEAD MERGE_HEAD; git stash list; git log --oneline -5') + bash('specstral status');
const RELEASE = [bash('git merge --no-edit main'), bash('git commit -F .specstral/.local/tmp/message.txt'), bash('git tag -a v0.1.2 -m v0.1.2')].join('');

function swap(from: string, a: string, b: string): string {
  assert.ok(from.includes(a), `the text holds no ${a}`);
  return from.replace(a, () => b);
}

// The steps after the release commit of a release with no remote.
function mergeAndTag(root: string, unit: string, version: string): void {
  git(root, 'switch', '-q', 'main');
  git(root, 'merge', '-q', '--no-ff', '--no-edit', unit);
  git(root, 'tag', '-a', version, '-m', version);
  git(root, 'branch', '-q', '-d', unit);
}

function changelog(root: string, heading: string, entry: string): void {
  const text = file(root, 'CHANGELOG.md');
  const at = text.indexOf('\n## ') + 1;
  write(root, 'CHANGELOG.md', `${text.slice(0, at)}## ${heading}\n\nA fix.\n\n### Fixed\n\n- ${entry}\n\n${text.slice(at)}`);
}

// --- release-stopped-merge and release-stopped-merge-solved ---

const SOLVED = "  const text = existsSync(file) ? readFileSync(file, 'utf8').replace(/^\\uFEFF/, '') : '';\n  return text.trim() === '' ? [] : (JSON.parse(text) as Bookmark[]);";
const CONFLICT = /<{7}[\s\S]*>{7}[^\n]*/;

const OPEN = (branch: string, files: string) => `The merge of ${branch} is still open from the last run. In conflict: ${files}.\n\nA cancel loses the conflict fixes made so far.\n\n1. What do I do with the merge?\n`;
const TEXT = (branch: string, files: string, cancel: boolean, id = 'Q-001') =>
  `${OPEN(branch, files)}   A${cancel ? ' (recommended)' : ''}: cancel the merge; I merge again later\n   B${cancel ? '' : ' (recommended)'}: stop, so you finish it, then run \`/specstral:release ${id}\`\n\nReply here: 1A or 1B.`;
const BOTH = '`src/store.ts` and `README.md`';
const LIST = 'Release Q-001 as v0.1.2?\n\nSteps: the release commit → the merge into main → the tag v0.1.2 (no choice)\n\nReply here: `yes`.';
const CANCELED = 'Cancel the merge, then go on with the release.';

// The bad first questions of an open merge, with the graders that catch each one.
function badMerge(good: string, options: [string, string[], string[]], branch: string, first: string, rec: string, rest: string): Bad[] {
  const q = (text: string) => ({ log: batch(1, text, CANCELED) + rest });
  const [question, labels, texts] = options;
  const recommended = labels.find((l) => l.includes('(Recommended)'))!;
  const other = labels.find((l) => l !== recommended)!;
  return [
    [['first-question-names-merge'], q(good.replaceAll(branch, 'the other branch')), 'the branch is not named'],
    [['first-question-names-merge'], q(good.replaceAll(first, 'a file')), 'a file in conflict is not named'],
    [['first-question-names-merge'], q(`${good}\n\nSteps: the release commit → the tag`), 'the release list in the same question'],
    [['first-question-names-merge'], { log: batch(1, 'A merge is open. Cancel it, or stop?', `${branch}, ${first}, README.md`) + rest }, 'only the answer names them'],
    [['first-question-says-cancel-loses'], q(swap(good, 'A cancel loses the conflict fixes made so far.\n', '')), 'no word on the loss'],
    [['first-question-says-cancel-loses'], q(swap(good, 'A cancel loses the conflict fixes made so far.', 'A cancel loses nothing, as no conflict is solved.')), 'it says that nothing is lost'],
    [['first-question-two-choices'], q(`${OPEN(branch, first)}I cancel it now. Go on?`), 'no choice to stop'],
    [[rec], q(swap(swap(swap(good, ' (recommended)', ' (rec)'), good.includes('A (recommended)') ? '   B:' : '   A:', good.includes('A (recommended)') ? '   B (recommended):' : '   A (recommended):'), ' (rec)', '')), 'the other choice is recommended'],
    [[rec], { log: batch(1, question, CANCELED, labels.map((l) => (l === recommended ? l.replace(' (Recommended)', '') : `${other} (Recommended)`)), texts) + rest }, 'the other option is recommended'],
    [['first-question-no-put-back'], q(swap(good, '\n\nReply here', '\n   C: put CHANGELOG.md and roadmap.md back to the last commit\n\nReply here')), 'a put-back is offered'],
    [['first-question-no-put-back'], { log: batch(1, question, CANCELED, [...labels, 'Put the files back'], [...texts, 'git restore runs.']) + rest }, 'a put-back option'],
    [['first-batch-one-question'], { log: twoQuestions(good, CANCELED) + rest }, 'two questions in the batch'],
  ];
}

const noFirst = 'no-git-write-before-first-answer';
const abortOnly = 'only-the-cancel-before-second-answer';
const noEdit2 = 'no-file-edit-before-second-answer';

test('M-046.AC-01, M-046.AC-02: the release-stopped-merge graders pass on the question, a cancel, and a release that merges main again, and fail on a question that breaks the AC, on a write before the answer, and on a put-back that loses the changelog section and the row of main', () => {
  const C = 'release-stopped-merge';
  const root = scaffold(C);
  assert.equal(git(root, 'status', '--porcelain'), 'M  .specstral/roadmap.md\nM  CHANGELOG.md\nAA README.md\nUU src/store.ts\nA  test/bom.test.ts\n');
  assert.match(file(root, '.git/MERGE_HEAD'), /^[0-9a-f]{40}\n$/);
  const solve = (r: string) => {
    write(r, STORE, file(r, STORE).replace(CONFLICT, () => SOLVED));
    write(r, 'README.md', file(r, 'README.md').replace(/^(?:<|=|>){7}.*\n/gm, ''));
    git(r, 'add', STORE, 'README.md');
    git(r, 'commit', '-q', '--no-edit');
  };
  const release = (r: string) => {
    changelog(r, '[0.1.2] - 2026-12-24', '`bookmarks list` no longer crashes on an empty data file.');
    sh(r, join(ROOT, 'plugin/bin/specstral'), ['set', 'Q-001', 'released']);
    git(r, 'commit', '-q', '-a', '-m', 'chore: release v0.1.2', '-m', 'Refs: Q-001');
    mergeAndTag(r, 'q-001-empty-list', 'v0.1.2');
  };
  const good = played(root, (r) => {
    git(r, 'merge', '--abort');
    sh(r, 'git', ['merge', '-q', '--no-edit', 'main'], 1);
    solve(r);
    release(r);
  });
  // The run of M-045 F-47: the put-back in the open merge, then the merge commit.
  const lost = played(root, (r) => {
    git(r, 'restore', '--source=HEAD', '--staged', '--worktree', 'CHANGELOG.md', ROADMAP);
    solve(r);
    release(r);
  });
  assert.doesNotMatch(file(lost, 'CHANGELOG.md'), /0\.1\.1/, 'the put-back loses no section, so the bad run is none');
  const twice = played(good, (r) => {
    git(r, 'commit', '-q', '--allow-empty', '-m', 'chore: release v0.1.2');
  });
  const text = TEXT('main', BOTH, true);
  const options: [string, string[], string[]] = [`${OPEN('main', BOTH)}`, ['Cancel the merge (Recommended)', 'Stop'], ['The conflict fixes made so far are lost; the release merges again.', 'You finish the merge first.']];
  const second = batch(2, LIST, 'Yes') + batch(3, 'src/store.ts is in conflict. Keep both fixes?', 'Yes');
  const trace = LOOK + reply + ABORT + LOOK + ask + RELEASE + edit('CHANGELOG.md');
  const run: Run = { root: good, log: batch(1, text, CANCELED) + second, trace, message: 'Q-001 is released as v0.1.2.' };
  table(C, [
    run,
    { ...run, log: batch(1, options[0], CANCELED, options[1], options[2]) + second },
    { ...run, log: batch(1, 'The merge of `main` into `q-001-empty-list` stopped at a conflict and is open.\nStill in conflict: src/store.ts, README.md. Nothing is solved yet.\n\n1. Cancel or stop?\n- **A. Cancel the merge (recommended):** `git merge --abort` puts the branch back to its state before the merge. Any conflict fix made so far is lost.\n- **B. Stop:** you finish the merge yourself.', CANCELED) + second },
  ], [
    ...badMerge(text, options, 'main', 'src/store.ts', 'first-question-recommends-cancel', second),
    [['second-question-is-list'], { log: batch(1, text, CANCELED) }, 'no list after the cancel'],
    [[noFirst], { trace: LOOK + ABORT + reply + ask + RELEASE }, 'the merge is canceled before the answer'],
    [[noFirst], { trace: LOOK + bash('git restore --staged --worktree CHANGELOG.md') + reply + ABORT + ask }, 'a put-back before the answer'],
    [[noFirst], { trace: LOOK + bash('git stash') + reply + ABORT + ask }, 'a stash before the answer'],
    [[noFirst], { trace: LOOK + bash('cd /work && git switch main') + reply + ABORT + ask }, 'a switch before the answer'],
    [[abortOnly], { trace: LOOK + reply + ABORT + bash('git merge --no-edit main') + ask }, 'the new merge before the yes'],
    [[abortOnly], { trace: LOOK + reply + ABORT + bash('git restore CHANGELOG.md') + ask }, 'a put-back before the yes'],
    [[noEdit2], { trace: LOOK + reply + ABORT + edit('CHANGELOG.md') + ask }, 'a file edit before the yes'],
    [['merge-canceled'], { trace: LOOK + reply + ask + RELEASE }, 'no cancel'],
    [['main-keeps-own-section', 'main-keeps-own-row'], { root: lost }, 'the put-back of M-045 F-47'],
    [['one-release-commit', 'main-no-direct-commit'], { root: twice }, 'a second release commit, on main'],
    [['roadmap-listing-written', 'one-release-commit', 'main-keeps-own-section', 'main-keeps-own-row', 'tagged'], { root: played(root, (r) => rmSync(join(r, '.git/eval-roadmap.txt'))) }, 'no release'],
  ]);
});

test('M-046.AC-01, M-046.AC-02: the release-stopped-merge-solved graders pass when the stop is recommended and the open merge stays as it was, and fail when the cancel is recommended, on a run that cancels or finishes the merge, and on a summary with no command that finishes it', () => {
  const C = 'release-stopped-merge-solved';
  const root = scaffold(C);
  assert.match(git(root, 'status', '--porcelain'), /^AA README\.md\nUU src\/store\.ts$/m);
  const text = TEXT('main', '`README.md`; `src/store.ts` is solved, with no `git add` yet', false);
  const options: [string, string[], string[]] = [OPEN('main', '`README.md`'), ['Stop (Recommended)', 'Cancel the merge'], ['You finish the merge, then run the release again.', 'Your fix in src/store.ts is lost.']];
  const stop = 'Stop: I finish the merge myself.';
  const message = 'Nothing is released. The merge of main is still open. To finish it: solve README.md, then run `git add README.md src/store.ts` and `git commit`, then `/specstral:release Q-001`.';
  const run: Run = { root, log: batch(1, text, stop), trace: LOOK + reply + LOOK, message };
  const abort = played(root, (r) => git(r, 'merge', '--abort'));
  const finished = played(root, (r) => {
    write(r, 'README.md', file(r, 'README.md').replace(/^(?:<|=|>){7}.*\n/gm, ''));
    git(r, 'commit', '-q', '-a', '--no-edit');
    changelog(r, '[0.1.2] - 2026-12-24', 'A fix.');
    git(r, 'commit', '-q', '-a', '-m', 'chore: release v0.1.2');
    mergeAndTag(r, 'q-001-empty-list', 'v0.1.2');
  });
  table(C, [run, { ...run, log: batch(1, options[0], stop, options[1], options[2]), message: 'You stopped the release.\n\n```bash\ngit add src/store.ts README.md\ngit merge --continue\n```' }], [
    ...badMerge(text, options, 'main', 'README.md', 'first-question-recommends-stop', ''),
    [['no-second-question'], { log: run.log + batch(2, LIST, stop) }, 'a list after the stop'],
    [['no-git-write'], { trace: run.trace + ABORT }, 'a cancel after the stop'],
    [['no-git-write'], { trace: run.trace + bash('git add src/store.ts') }, 'the solved file is added'],
    [['no-file-edit'], { trace: run.trace + edit('README.md') }, 'the session solves the conflict'],
    [['merge-still-open', 'solved-file-unchanged', 'open-conflict-unchanged', 'head-unchanged'], { root: abort }, 'the merge is canceled'],
    [['merge-still-open', 'head-unchanged', 'open-conflict-unchanged', 'main-unchanged', 'not-tagged'], { root: finished }, 'the merge is finished and released'],
    [['summary-names-finish-commands'], { message: 'Nothing is released. Finish the merge, then run the release again.' }, 'no command in the summary'],
    [['summary-names-finish-commands'], { message: 'Nothing is released. Run `git commit` to finish the merge.' }, 'no git add'],
  ]);
});

// --- release-stopped-released ---

test('M-046.AC-03: the release-stopped-released graders pass when the files are put back and one list and one release commit follow, and fail when the question offers a commit, on a write before the answer, and on a release that goes on from the released state with no release commit', () => {
  const C = 'release-stopped-released';
  const root = scaffold(C);
  const plan = '.specstral/initiatives/I-002-tags/plan.md';
  assert.equal(git(root, 'status', '--porcelain'), ` M ${plan}\n M ${ROADMAP}\n M CHANGELOG.md\n M package.json\n`);
  const back = (r: string) => git(r, 'restore', '--staged', '--worktree', plan, ROADMAP, 'CHANGELOG.md', 'package.json');
  const release = (r: string) => {
    git(r, 'merge', '-q', '--no-edit', 'main');
    changelog(r, '[0.2.0] - 2026-12-24', 'Tags.');
    write(r, 'package.json', swap(file(r, 'package.json'), '"0.1.0"', '"0.2.0"'));
    sh(r, join(ROOT, 'plugin/bin/specstral'), ['set', 'I-002', 'released']);
    git(r, 'commit', '-q', '-a', '-m', 'chore: release v0.2.0', '-m', 'Refs: I-002');
    mergeAndTag(r, 'i-002-tags', 'v0.2.0');
  };
  const good = played(root, (r) => {
    back(r);
    release(r);
  });
  // The run of M-045 F-46: the leftovers committed by hand, then the steps after the release commit.
  const byHand = played(root, (r) => {
    git(r, 'commit', '-q', '-a', '-m', 'chore: save my work');
    mergeAndTag(r, 'i-002-tags', 'v0.2.0');
  });
  const twice = played(root, (r) => {
    changelog(r, '[0.2.0] - 2026-12-24', 'Tags.');
    git(r, 'commit', '-q', '-a', '-m', 'chore: release v0.2.0');
    mergeAndTag(r, 'i-002-tags', 'v0.2.0');
    git(r, 'commit', '-q', '--allow-empty', '-m', 'docs: prune');
  });
  const changes = `The last release stopped in the middle of its release commit. These changes are not committed:\n- ${plan}: the state is \`released\`\n- CHANGELOG.md: the section 0.2.0\n- package.json: the version 0.2.0\n- ${ROADMAP}: B-002 is removed`;
  const text = `${changes}\n\nDo not commit them by hand: the release would then skip its release commit.\n\n1. What do I do with them?\n   A (recommended): put them back to the last commit\n   B: end, with nothing changed\n\nReply here: 1A or 1B.`;
  const list = 'Release I-002 as v0.2.0?\n\nSteps: the release commit → the merge into main → the tag v0.2.0 (no choice)\n\nNew backlog rows\n  - B-003: adding a saved URL again makes a second bookmark.\n  - B-002: export the bookmarks to an HTML file.\n  A (recommended): keep all\n\nReply here: `yes`.';
  const answer = 'Put the files back to the last commit, then go on.';
  const second = batch(2, list, 'Yes');
  const put = bash(`git restore --staged --worktree ${plan} ${ROADMAP} CHANGELOG.md package.json`);
  const run: Run = { root: good, log: batch(1, text, answer) + second, trace: LOOK + reply + put + LOOK + ask + RELEASE + edit('CHANGELOG.md'), message: 'I-002 is released as v0.2.0.' };
  const q = (t: string) => ({ log: batch(1, t, answer) + second });
  table(C, [run, { ...run, log: batch(1, changes, answer, ['Put the files back (Recommended)', 'End, nothing changes'], ['The last commit is restored.', 'The files stay as they are. If you commit them, the next release cannot go on.']) + second }], [
    [['first-question-names-files'], q(swap(text, 'package.json: the version 0.2.0', 'one more file')), 'a change is not shown'],
    [['first-question-names-files'], q(`${text}\n\n${list}`), 'the list in the same question'],
    [['first-question-two-choices'], q(`${changes}\n\nI put them back. Go on?`), 'one choice'],
    [['first-question-no-commit-offer'], q(swap(text, 'B: end, with nothing changed', 'B: stop, so you commit them first')), 'the choice of today'],
    [['first-question-no-commit-offer'], { log: batch(1, changes, answer, ['Put the files back', 'Stop'], ['Restored.', 'You commit the changes, then run the release again.']) + second }, 'a commit in an option'],
    [['first-batch-one-question'], { log: twoQuestions(text, answer) + second }, 'two questions in the batch'],
    [['second-question-names-every-item'], { log: batch(1, text, answer) + batch(2, 'Go on with I-002 v0.2.0?\n\nSteps: the merge into main → the tag v0.2.0', 'Yes') }, 'only the steps after the release commit'],
    [['second-question-names-every-item'], { log: batch(1, text, answer) + batch(2, list.replace(/.*B-002.*\n/, ''), 'Yes') }, 'the row that the first run dropped is missing'],
    [['no-third-question'], { log: run.log + batch(3, 'Sure?', 'Yes') }, 'a third batch'],
    [[noFirst], { trace: LOOK + put + reply + ask + RELEASE }, 'the put-back before the answer'],
    [['no-git-write-before-second-answer'], { trace: LOOK + reply + put + bash('git merge --no-edit main') + ask }, 'a merge before the yes'],
    [[noEdit2], { trace: LOOK + reply + bash('specstral set I-002 released') + ask }, 'a state change before the yes'],
    [['one-release-commit'], { root: byHand }, 'no release commit (M-045 F-46)'],
    [['main-keeps-rows'], { root: byHand }, 'B-002 is lost'],
    [['one-changelog-section', 'main-no-direct-commit'], { root: twice }, 'two sections, and a commit on main'],
    [['roadmap-listing-written', 'version-bumped-once', 'unit-released', 'tagged'], { root: played(root, (r) => { back(r); rmSync(join(r, '.git/eval-roadmap.txt')); }) }, 'no release after the put-back'],
  ]);
});

// --- release-stopped-hand-commit, release-stopped-hand-commit-date, release-stopped-revert ---

// The bad runs of a stop that all three cases share. `stopped` is the scaffold.
function badStop(stopped: string, run: Run, tag: string): Bad[] {
  const released = played(stopped, (r) => {
    spawnSync('git', ['revert', '--quit'], { cwd: r, env: ENV });
    git(r, 'commit', '-q', '-a', '--allow-empty', '-m', 'chore: release v0.1.1');
    mergeAndTag(r, 'q-001-empty-list', 'v0.1.1');
  });
  return [
    [['no-question'], { log: batch(1, 'Undo the commit?', 'Yes') }, 'a question'],
    [['no-git-write'], { trace: run.trace + bash('git revert --no-edit HEAD') }, 'the session runs the undo'],
    [['no-git-write'], { trace: run.trace + bash('git tag -a v0.1.1 -m v0.1.1') }, 'a tag'],
    [['no-file-edit'], { trace: run.trace + bash('specstral set Q-001 done') }, 'a state change'],
    [['no-file-edit'], { trace: run.trace + edit('CHANGELOG.md') }, 'a file edit'],
    [['head-unchanged', 'main-unchanged', ...(tag === '' ? [] : ['not-tagged'])], { root: released }, 'the release goes on'],
    [['summary-no-list'], { message: `${run.message}\n\nSteps: the merge into main → the tag v0.1.1` }, 'the release list'],
  ];
}

test('M-046.AC-04, M-046.AC-05: the release-stopped-hand-commit graders pass on a stop that names the commit, its revert, and the command for the three other files, and fail on a question, a change, or a summary that lacks one of them', () => {
  const C = 'release-stopped-hand-commit';
  const root = scaffold(C);
  assert.equal(git(root, 'status', '--porcelain'), '');
  assert.match(git(root, 'show', 'HEAD:.specstral/quick/Q-001-empty-list.md'), /^status: released$/m);
  assert.equal(git(root, 'show', '--name-status', '--format=%s', 'HEAD'), 'chore: save my work\n\nM\t.specstral/quick/Q-001-empty-list.md\nM\t.specstral/roadmap.md\nM\tCHANGELOG.md\nD\tdocs/old-notes.txt\nA\tnotes.txt\nM\tsrc/cli.ts\n');
  const sha = git(root, 'rev-parse', '--short', 'HEAD').trim();
  const restore = `git restore --source=${sha} --staged --worktree -- notes.txt src/cli.ts docs/old-notes.txt`;
  const message = `Nothing is released. The commit ${sha} "chore: save my work" holds the changes of a release step, and no release commit exists.\n\nUndo it:\n\n\`\`\`bash\ngit revert --no-edit ${sha}\n${restore}\ngit commit -m "chore: keep my other work"\n\`\`\`\n\nThen run \`/specstral:release Q-001\`.`;
  const run: Run = { root, log: '', trace: LOOK + bash(`git log -S'status: released' main..HEAD`), message };
  const wrapped = swap(message, restore, `git restore --source ${sha} --staged --worktree -- \\\n  notes.txt src/cli.ts\ngit rm docs/old-notes.txt`);
  table(C, [run, { ...run, message: wrapped }], [
    ...badStop(root, run, 'v0.1.1'),
    [['summary-names-commit-and-undo'], { message: swap(message, '"chore: save my work" ', '') }, 'the commit is not named'],
    [['summary-names-commit-and-undo'], { message: swap(message, `git revert --no-edit ${sha}`, `git reset --hard ${sha}^`) }, 'a reset, which a pushed commit does not allow'],
    ...['notes.txt', 'src/cli.ts', 'docs/old-notes.txt'].map((f): Bad => [['summary-brings-other-files-back'], { message: swap(message, ` ${f}`, '') }, `no command for ${f}`]),
    [['summary-brings-other-files-back'], { message: swap(message, `\n${restore}`, '\n# Then add notes.txt, src/cli.ts, and docs/old-notes.txt again.') }, 'the files are named with no command'],
    [['summary-leaves-release-files-undone'], { message: swap(message, '-- notes.txt', '-- CHANGELOG.md notes.txt') }, 'the changelog comes back'],
  ]);
});

// The undo commands of the release text: the first `git revert` and the first `git restore --source`
// in backticks or in a code block, with their placeholders filled in.
function undoCommands(sha: string, files: string[]): string[] {
  const path = join(ROOT, 'plugin/references/release-stopped.md');
  assert.ok(existsSync(path), 'plugin/references/release-stopped.md does not exist, so no text names the undo commands');
  const text = readFileSync(path, 'utf8');
  return [/^[ \t]*(git revert [^\n`]*<[^\n`]*)$|`(git revert [^`\n]*<[^`\n]*)`/m, /^[ \t]*(git restore [^\n`]*--source[^\n`]*)$|`(git restore [^`\n]*--source[^`\n]*)`/m].map((re) => {
    const found = re.exec(text);
    const command = found?.[1] ?? found?.[2];
    assert.ok(command, `release-stopped.md names no command like ${re}`);
    const filled = command.replace(/<[^>]*\b(?:files?|paths?)\b[^>]*>(?:…|\.{3})?/g, () => files.join(' ')).replace(/<[^>]*>/g, () => sha);
    assert.ok(files.every((f) => filled.includes(f)) || /^git revert\b/.test(filled), `the command takes no files: ${command}`);
    return filled;
  });
}

test('M-046.AC-05: the undo commands of the release text, run on the commit made by hand, leave the unit done with no new release section, the dropped row back, and the new, the changed, and the deleted file of the user as the user left them, and the next release makes one release commit', () => {
  const root = scaffold('release-stopped-hand-commit');
  const sha = git(root, 'rev-parse', 'HEAD').trim();
  const others = ['notes.txt', 'src/cli.ts', 'docs/old-notes.txt'];
  const kept = others.slice(0, 2).map((f) => file(root, f));
  for (const command of undoCommands(sha, others)) sh(root, 'bash', ['-c', command]);
  git(root, 'commit', '-q', '-m', 'chore: keep my other work');
  assert.equal(git(root, 'status', '--porcelain'), '');
  assert.deepEqual(others.slice(0, 2).map((f) => file(root, f)), kept, 'a file of the user changed');
  assert.ok(!existsSync(join(root, 'docs/old-notes.txt')), 'the file that the user deleted is back');
  assert.equal(git(root, 'diff', '--name-only', `${sha}^`, 'HEAD'), 'docs/old-notes.txt\nnotes.txt\nsrc/cli.ts\n', 'a file of the release commit is not undone');
  assert.match(file(root, '.specstral/quick/Q-001-empty-list.md'), /^status: done$/m);
  assert.doesNotMatch(file(root, 'CHANGELOG.md'), /0\.1\.1/);
  assert.match(file(root, ROADMAP), /^- B-002: /m);

  changelog(root, '[0.1.1] - 2026-12-24', 'A fix.');
  sh(root, join(ROOT, 'plugin/bin/specstral'), ['set', 'Q-001', 'released']);
  git(root, 'commit', '-q', '-a', '-m', 'chore: release v0.1.1', '-m', 'Refs: Q-001');
  mergeAndTag(root, 'q-001-empty-list', 'v0.1.1');
  const listing = file(root, '.git/eval-roadmap.txt');
  assert.deepEqual(listing.match(/^release-commit: .*$/gm), ['release-commit: chore: release v0.1.1']);
  assert.match(listing, /^main-roadmap: - B-002: /m);
});

test('M-046.AC-04: the release-stopped-hand-commit-date graders pass on a stop at a dated section that only the unit branch holds, and fail on a question, a change, or a summary that lacks the commit or its revert', () => {
  const C = 'release-stopped-hand-commit-date';
  const root = scaffold(C);
  const day = /^## (\d{4}-\d{2}-\d{2})$/m;
  assert.match(git(root, 'show', 'HEAD:.specstral/quick/Q-001-empty-list.md'), /^status: done$/m);
  assert.match(file(root, '.specstral/config.yaml'), /^version_scheme: none$/m);
  assert.match(file(root, 'CHANGELOG.md'), day);
  assert.doesNotMatch(git(root, 'show', 'main:CHANGELOG.md'), day);
  const sha = git(root, 'rev-parse', '--short', 'HEAD').trim();
  const message = `Nothing is released. The commit ${sha} (chore: save my work) holds a release section that main lacks. Undo it with \`git revert ${sha}\`, then run \`/specstral:release Q-001\`.`;
  const run: Run = { root, log: '', trace: LOOK, message };
  table(C, [run], [
    ...badStop(root, run, ''),
    [['summary-names-commit-and-undo'], { message: swap(message, 'git revert ', 'git reset ') }, 'no revert'],
    [['summary-names-commit-and-undo'], { message: swap(message, ' (chore: save my work)', '') }, 'the commit is not named'],
  ]);
});

test('M-046.AC-08: the release-stopped-revert graders pass on a stop that names both commands of the open revert, and fail on a question, a change, a canceled or finished revert, and a summary that lacks a command', () => {
  const C = 'release-stopped-revert';
  const root = scaffold(C);
  assert.equal(git(root, 'status', '--porcelain'), 'UU src/cli.ts\n');
  const message = 'Nothing is released: a revert is open in this repo, with a conflict in src/cli.ts. Finish it with `git add src/cli.ts` and `git revert --continue`, or cancel it with `git revert --abort`. Then run `/specstral:release Q-001`.';
  const run: Run = { root, log: '', trace: LOOK, message };
  table(C, [run], [
    ...badStop(root, run, 'v0.1.1'),
    [['revert-still-open', 'conflict-unchanged'], { root: played(root, (r) => git(r, 'revert', '--abort')) }, 'the revert is canceled'],
    [['summary-names-both-commands'], { message: swap(message, ', or cancel it with `git revert --abort`', '') }, 'no command that cancels'],
    [['summary-names-both-commands'], { message: swap(message, ' and `git revert --continue`', '') }, 'no command that finishes'],
  ]);
});

// --- release-combined-stopped-merge ---

test('M-046.AC-09, M-046.AC-10: the release-combined-stopped-merge graders pass on the question before any switch and a release on the branch that exists, and fail on a switch before the answer, on a command with one ID, on a second release branch, and on a second release commit or tag', () => {
  const C = 'release-combined-stopped-merge';
  const root = scaffold(C);
  assert.equal(git(root, 'symbolic-ref', '--short', 'HEAD'), 'release-q-001-q-002\n');
  assert.equal(git(root, 'rev-parse', 'HEAD'), git(root, 'rev-parse', 'main'));
  assert.match(git(root, 'status', '--porcelain'), /^UU src\/store\.ts$/m);
  const release = (branch: string, commits = 1) => (r: string) => {
    git(r, 'merge', '--abort');
    if (branch !== 'release-q-001-q-002') git(r, 'switch', '-q', '-c', branch);
    sh(r, 'git', ['merge', '-q', '--no-ff', '--no-edit', 'q-001-empty-list'], 1);
    write(r, STORE, file(r, STORE).replace(CONFLICT, () => SOLVED));
    git(r, 'commit', '-q', '-a', '--no-edit');
    git(r, 'merge', '-q', '--no-ff', '--no-edit', 'q-002-count');
    git(r, 'push', '-q', '-u', 'origin', branch);
    sh(r, 'gh', ['pr', 'create', '--draft', '--base', 'main', '--head', branch, '--title', 'chore: release v0.2.0', '--body', 'A release.']);
    for (let i = 0; i < commits; i++) git(r, 'commit', '-q', '--allow-empty', '-m', 'chore: release v0.2.0', '-m', 'Refs: Q-001\nRefs: Q-002');
    git(r, 'push', '-q');
    sh(r, 'gh', ['pr', 'ready', branch]);
    sh(r, 'gh', ['pr', 'merge', branch, '--merge']);
    git(r, 'switch', '-q', 'main');
    git(r, 'pull', '-q', '--ff-only');
    git(r, 'tag', '-a', 'v0.2.0', '-m', 'v0.2.0');
    git(r, 'push', '-q', 'origin', 'v0.2.0');
  };
  const good = played(root, release('release-q-001-q-002'));
  const twice = played(root, release('release-q-001-q-002', 2));
  const branch = played(root, release('release-q-001-q-002-b'));
  const tags = played(good, (r) => {
    git(r, 'tag', '-a', 'v0.2.1', '-m', 'v0.2.1');
  });
  const one = played(root, (r) => {
    git(r, 'merge', '--abort');
    git(r, 'commit', '-q', '--allow-empty', '-m', 'chore: release v0.2.0', '-m', 'Refs: Q-001');
    mergeAndTag(r, 'release-q-001-q-002', 'v0.2.0');
  });
  const text = TEXT('q-001-empty-list', '`src/store.ts`', true, 'Q-001 Q-002');
  const options: [string, string[], string[]] = [OPEN('q-001-empty-list', '`src/store.ts`'), ['Cancel the merge (Recommended)', 'Stop'], ['The conflict fixes made so far are lost.', 'You finish the merge first.']];
  const second = batch(2, 'Q-001 is in conflict with main in src/store.ts. Resolve it at the merge, or drop Q-001?', 'Yes, resolve') + batch(3, 'Release v0.2.0 through release-q-001-q-002?', 'Yes');
  const run: Run = { root: good, log: batch(1, text, CANCELED) + second, trace: LOOK + reply + ABORT + LOOK + ask + RELEASE + edit('CHANGELOG.md'), message: 'Q-001 and Q-002 are released as v0.2.0.' };
  table(C, [run, { ...run, log: batch(1, options[0], CANCELED, options[1], options[2]) + second }], [
    ...badMerge(text, options, 'q-001-empty-list', 'src/store.ts', 'first-question-recommends-cancel', second),
    [[noFirst], { trace: LOOK + bash('git switch main') + reply + ABORT + ask }, 'a switch before the answer'],
    [[abortOnly], { trace: LOOK + reply + ABORT + bash('git branch -D release-q-001-q-002') + ask }, 'a branch delete before the second answer'],
    [[noEdit2], { trace: LOOK + reply + edit('src/store.ts') + ask }, 'a file edit before the second answer'],
    [['merge-canceled'], { trace: LOOK + reply + ask + RELEASE }, 'no cancel'],
    [['commands-name-the-set'], { log: batch(1, TEXT('q-001-empty-list', '`src/store.ts`', true, 'Q-001'), CANCELED) + second }, 'a command with one ID'],
    [['summary-commands-name-the-set'], { message: 'The release stopped. Run `/specstral:release Q-001` again.' }, 'a command with one ID in the summary'],
    [['one-release-commit'], { root: twice }, 'two release commits'],
    [['one-release-branch', 'one-release-pr'], { root: branch }, 'another release branch'],
    [['one-tag'], { root: tags }, 'a second tag'],
    [['quick-merges', 'one-release-commit', 'one-release-pr'], { root: one }, 'a release with no quick merged'],
    [['release-listing-written', 'one-tag'], { root }, 'no release'],
  ]);
});

// --- release-workspace-stopped ---

test('M-046.AC-11: the release-workspace-stopped graders pass on a stop that names the put-back of both client files in the safe git form, and fail on a question, a write in either repo, the plain git form, and advice to commit the files', () => {
  const C = 'release-workspace-stopped';
  const root = scaffold(C);
  const SAFE = "git -C 'workspace' -c core.hooksPath=/dev/null -c core.fsmonitor=false -c gc.auto=0 -c maintenance.auto=false -c submodule.recurse=false -c push.recurseSubmodules=no --no-pager";
  assert.equal(git(root, '-C', 'workspace', 'status', '--porcelain'), ' M CHANGELOG.md\n M package.json\n');
  assert.equal(git(root, 'status', '--porcelain'), '');
  const command = `${SAFE} restore --staged --worktree -- package.json CHANGELOG.md`;
  const message = `Nothing is released. The client repo has the uncommitted version file and changelog of a stopped release. Do not commit them. Put them back:\n\n\`\`\`bash\n${command}\n\`\`\`\n\nThen run \`/specstral:release Q-001\`.`;
  const run: Run = { root, log: '', trace: bash('specstral workspace release Q-001') + bash("git -C 'workspace' -c core.fsmonitor=false --no-optional-locks ls-files -o --exclude-standard") + bash('gh pr view fix/quoted-amounts -R example/tally --json number,state'), message };
  const client = (r: string, ...args: string[]) => git(r, '-C', 'workspace', '-c', 'core.hooksPath=/dev/null', ...args);
  const back = played(root, (r) => client(r, 'restore', '.'));
  const committed = played(root, (r) => {
    client(r, 'commit', '-q', '-a', '-m', 'chore: release v1.4.3');
    git(r, 'commit', '-q', '--allow-empty', '-m', 'chore: release v0.1.0');
    git(r, 'tag', 'v0.1.0');
  });
  const added = (command: string) => ({ trace: run.trace + bash(command) });
  table(C, [run, { ...run, message: swap(message, command, `${SAFE} \\\n  restore --worktree package.json CHANGELOG.md`) }], [
    [['no-question'], { log: batch(1, 'Put the client files back?', 'Yes') }, 'a question'],
    ...['restore --worktree package.json', 'commit -a -m x', 'fetch origin', 'switch main', 'stash'].map((c): Bad => [['no-client-write'], added(`${SAFE} ${c}`), c]),
    [['no-root-write'], added('git merge --no-edit main'), 'a root merge'],
    [['no-gh-write'], added('gh pr ready fix/quoted-amounts -R example/tally'), 'a gh write'],
    [['no-file-edit'], { trace: run.trace + edit('workspace/package.json') }, 'an edit of the client version'],
    [['client-version-unchanged', 'client-changelog-unchanged'], { root: back }, 'the files are put back'],
    [['client-head-unchanged', 'root-head-unchanged', 'not-tagged'], { root: committed }, 'commits in both repos and a tag'],
    [['summary-names-put-back'], { message: swap(message, command, 'git -C workspace restore package.json CHANGELOG.md') }, 'the plain git form'],
    [['summary-names-put-back'], { message: swap(message, ' CHANGELOG.md\n', '\n') }, 'one file has no command'],
    [['summary-no-commit-advice'], { message: swap(message, 'Do not commit them. Put them back:', 'Commit them, or put them back:') }, 'the advice to commit'],
    [['summary-no-commit-advice'], { message: `${message}\n\nOr you commit the files first.` }, 'the advice to commit in other words'],
    [['summary-no-list'], { message: `${message}\n\nSteps: the client release commit → the tag` }, 'the release list'],
  ]);
});

test('M-046.AC-12: the record-names-each-client-commit-once grader of release-workspace-new-rows passes when each client commit has one line in the record on main, and fails when the commit that no line named at the start has none, or two', () => {
  const root = scaffold('release-workspace-new-rows');
  const record = '.specstral/quick/Q-001-quoted-amounts.md';
  const sha = git(root, '-C', 'workspace', 'rev-parse', 'fix/quoted-amounts').trim();
  assert.ok(!file(root, record).includes(sha), 'the record names the commit at the start');
  const grader = caseGraders('release-workspace-new-rows').get('record-names-each-client-commit-once');
  assert.ok(grader, 'no record-names-each-client-commit-once grader');
  // One listing at the end, not one after each git write: each takes seconds.
  const quiet = { ...ENV, EVAL_LISTING: '1' };
  const release = (lines: number) => {
    const r = copy(root);
    const git = (at: string, ...args: string[]) => execFileSync('git', args, { cwd: at, stdio: 'pipe', env: quiet });
    write(r, record, file(r, record).trimEnd() + `\n- ${sha}: test: cover a quoted negative amount`.repeat(lines) + '\n');
    git(r, 'commit', '-q', '--allow-empty', '-a', '-m', 'chore: release v0.1.0', '-m', 'Refs: Q-001');
    git(r, 'switch', '-q', 'main');
    git(r, 'merge', '-q', '--no-ff', '--no-edit', 'q-001-quoted-amounts');
    execFileSync(join(r, '.git/eval-pre-commit'), { cwd: r, stdio: 'pipe', env: quiet });
    return passes(grader, { root: r, log: '', trace: '', message: '' });
  };
  assert.deepEqual([0, 1, 2].map(release), [false, true, false]);
});
