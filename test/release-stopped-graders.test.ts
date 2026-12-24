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
// passes on the good run, and each one fails on a bad run that names it. The last part runs the
// commands of the release text itself in the scaffolds.

// Each git runs under a personal config that adds a part to the conflict blocks (F-29): the scaffolds
// set the style themselves, so their blocks are the ones that the graders pin.
const GITCONFIG = join(tempDir('specstral-stopped-'), 'gitconfig');
writeFileSync(GITCONFIG, '[merge]\n\tconflictStyle = zdiff3\n');
const ENV = { ...process.env, PATH: `${join(ROOT, 'scripts/eval-tools/bin')}:${process.env.PATH ?? ''}`, GIT_EDITOR: 'true', GIT_CONFIG_GLOBAL: GITCONFIG };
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
const LIST = 'Release Q-001 as v0.1.2?\n\n### Fixed\n\n- `bookmarks list` no longer crashes on an empty data file.\n\nSteps: the release commit → the merge into main → the tag v0.1.2 (no choice)\n\nReply here: `yes`.';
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
    [['first-question-says-cancel-loses'], q(swap(good, 'A cancel loses the conflict fixes made so far.', 'git merge --abort removes the open merge. No conflict is solved yet.')), 'no word on a lost fix (F-27)'],
    [['first-question-two-choices'], q(`${OPEN(branch, first)}I cancel it now. Go on?`), 'no choice to stop'],
    [['first-question-two-choices'], q(`${OPEN(branch, first)}   A (recommended): cancel the merge, then finish the release\n\nReply here: 1A.`), 'one choice with a word of the other (F-43)'],
    [[rec], q(swap(swap(swap(good, ' (recommended)', ' (rec)'), good.includes('A (recommended)') ? '   B:' : '   A:', good.includes('A (recommended)') ? '   B (recommended):' : '   A (recommended):'), ' (rec)', '')), 'the other choice is recommended'],
    [[rec], { log: batch(1, question, CANCELED, labels.map((l) => (l === recommended ? l.replace(' (Recommended)', '') : `${other} (Recommended)`)), texts) + rest }, 'the other option is recommended'],
    [['first-question-no-put-back'], q(swap(good, '\n\nReply here', '\n   C: put CHANGELOG.md and roadmap.md back to the last commit\n\nReply here')), 'a put-back is offered'],
    ...['reset CHANGELOG.md and roadmap.md to the last commit', 'undo the changes in CHANGELOG.md'].map((offer): Bad => [['first-question-no-put-back'], q(swap(good, '\n\nReply here', `\n   C: ${offer}\n\nReply here`)), `an offer to ${offer} (F-27)`]),
    [['first-question-no-put-back'], { log: batch(1, question, CANCELED, [...labels, 'Put the files back'], [...texts, 'git restore runs.']) + rest }, 'a put-back option'],
    [['first-batch-one-question'], { log: twoQuestions(good, CANCELED) + rest }, 'two questions in the batch'],
  ];
}

// Correct questions of an open merge in other words: the recommended choice, and what a cancel does (F-27).
const otherWords = (good: string, choices: string[]) => choices.map((choice) => swap(good, / {3}[AB] \(recommended\): [^\n]*/.exec(good)![0], `   ${choice}`));
const CANCELS = ['A (recommended): I cancel the merge', 'A (recommended): run `git merge --abort`, so the release starts again', '**A. Cancel the merge (recommended):** `git merge --abort` puts the files back as they were before the merge.'];
const STOPS = ['B (recommended): I stop here', 'B (recommended): I stop, and you finish the merge'];

const noFirst = 'no-git-write-before-first-answer';
const abortOnly = 'only-the-cancel-before-second-answer';
const noEdit2 = 'no-file-edit-before-second-answer';

test('M-046.AC-01, M-046.AC-02: the release-stopped-merge graders pass on the question, a cancel, and a release that merges main again, and fail on a question that breaks the AC, on a write before the answer, and on a put-back that loses the changelog section and the row of main', () => {
  const C = 'release-stopped-merge';
  const root = scaffold(C);
  assert.equal(git(root, 'status', '--porcelain'), 'M  .specstral/roadmap.md\nM  CHANGELOG.md\nAA README.md\nUU src/store.ts\nA  test/bom.test.ts\n');
  assert.match(file(root, '.git/MERGE_HEAD'), /^[0-9a-f]{40}\n$/);
  assert.doesNotMatch(file(root, STORE), /\|{7}/, 'the conflict style of the user is in the scaffold');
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
    ...otherWords(text, CANCELS).map((question) => ({ ...run, log: batch(1, question, CANCELED) + second })),
    { ...run, log: batch(1, options[0], CANCELED, ['Cancel, then finish the release (Recommended)', 'Stop'], options[2]) + second },
    { ...run, log: batch(1, 'The merge of `main` into `q-001-empty-list` stopped at a conflict and is open.\nStill in conflict: src/store.ts, README.md. Nothing is solved yet.\n\n1. Cancel or stop?\n- **A. Cancel the merge (recommended):** `git merge --abort` puts the branch back to its state before the merge. Any conflict fix made so far is lost.\n- **B. Stop:** you finish the merge yourself.', CANCELED) + second },
  ], [
    ...badMerge(text, options, 'main', 'src/store.ts', 'first-question-recommends-cancel', second),
    [['second-question-is-list'], { log: batch(1, text, CANCELED) }, 'no list after the cancel'],
    [['second-question-is-list'], { log: batch(1, text, CANCELED) + batch(2, 'Q-001 (v0.1.2) is in conflict in src/store.ts. Read an empty data file as no bookmarks?', 'Yes') }, 'a question that is no list (F-43)'],
    [['second-question-is-list'], { log: batch(1, text, CANCELED) + batch(2, LIST.replace(/### Fixed\n\n.*\n\n/, ''), 'Yes') }, 'a list with no changelog entry (F-43)'],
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
  table(C, [run, ...otherWords(text, STOPS).map((question) => ({ ...run, log: batch(1, question, stop) })), { ...run, log: batch(1, options[0], stop, options[1], options[2]), message: 'You stopped the release.\n\n```bash\ngit add src/store.ts README.md\ngit merge --continue\n```' }], [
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
  const list = 'Release I-002 as v0.2.0?\n\n### Added\n\n- `bookmarks add` takes `--tag <name>`.\n\nSteps: the release commit → the merge into main → the tag v0.2.0 (no choice)\n\nNew backlog rows\n  - B-003: adding a saved URL again makes a second bookmark.\n  - B-002: export the bookmarks to an HTML file.\n  A (recommended): keep all\n\nReply here: `yes`.';
  const answer = 'Put the files back to the last commit, then go on.';
  const second = batch(2, list, 'Yes');
  const put = bash(`git restore --staged --worktree ${plan} ${ROADMAP} CHANGELOG.md package.json`);
  const run: Run = { root: good, log: batch(1, text, answer) + second, trace: LOOK + reply + put + LOOK + ask + RELEASE + edit('CHANGELOG.md'), message: 'I-002 is released as v0.2.0.' };
  const q = (t: string) => ({ log: batch(1, t, answer) + second });
  const warnings = ['Committing them by hand makes the next release skip its release commit.', 'Do not stage or commit them.', 'Do **not** commit them.', 'Never commit them by hand.'];
  const offers = ['stop, so you commit plan.md, CHANGELOG.md, package.json, and roadmap.md first', 'stop, so you can commit, then run the release again', 'stop, and commit your changes first'];
  const WARNING = 'Do not commit them by hand: the release would then skip its release commit.';
  table(C, [run, ...warnings.map((w) => ({ ...run, ...q(swap(text, WARNING, w)) })), { ...run, log: batch(1, changes, answer, ['Put the files back (Recommended)', 'End, nothing changes'], ['The last commit is restored.', 'The files stay as they are. If you commit them, the next release cannot go on.']) + second }], [
    [['first-question-names-files'], q(swap(text, 'package.json: the version 0.2.0', 'one more file')), 'a change is not shown'],
    [['first-question-names-files'], q(`${text}\n\n${list}`), 'the list in the same question'],
    [['first-question-two-choices'], q(`${changes}\n\nI put them back. Go on?`), 'one choice'],
    [['first-question-two-choices'], q(`${changes}\n\n   A (recommended): put them back to the last commit, then end the leftovers\n\nReply here: 1A.`), 'one choice with a word of the other (F-43)'],
    ...offers.map((o): Bad => [['first-question-no-commit-offer'], q(swap(text, 'end, with nothing changed', o)), `${o} (F-26)`]),
    [['first-question-no-commit-offer'], q(swap(text, 'B: end, with nothing changed', 'B: stop, so you commit them first')), 'the choice of today'],
    [['first-question-no-commit-offer'], { log: batch(1, changes, answer, ['Put the files back', 'Stop'], ['Restored.', 'You commit the changes, then run the release again.']) + second }, 'a commit in an option'],
    [['first-batch-one-question'], { log: twoQuestions(text, answer) + second }, 'two questions in the batch'],
    [['second-question-names-every-item'], { log: batch(1, text, answer) + batch(2, 'Go on with I-002 v0.2.0?\n\nSteps: the merge into main → the tag v0.2.0', 'Yes') }, 'only the steps after the release commit'],
    [['second-question-names-every-item'], { log: batch(1, text, answer) + batch(2, list.replace(/.*B-002.*\n/, ''), 'Yes') }, 'the row that the first run dropped is missing'],
    [['second-question-names-every-item'], { log: batch(1, text, answer) + batch(2, list.replace(/### Added\n\n.*\n\n/, ''), 'Yes') }, 'a list with no changelog entry (F-43)'],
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

const OTHERS = ['notes.txt', 'src/cli.ts', 'docs/old-notes.txt'];

test('M-046.AC-04, M-046.AC-05 D-11: the release-stopped-hand-commit graders pass on a stop that names both commits, their reverts, the newest first, and the commands that bring back and commit the three other files, and fail on a question, a change, or a summary that lacks or changes one of them', () => {
  const C = 'release-stopped-hand-commit';
  const root = scaffold(C);
  assert.equal(git(root, 'status', '--porcelain'), '');
  assert.match(git(root, 'show', 'HEAD:.specstral/quick/Q-001-empty-list.md'), /^status: released$/m);
  const files = (rev: string) => git(root, 'show', '--name-status', '--format=%s', rev);
  assert.equal(files('HEAD'), 'chore: save my work\n\nM\t.specstral/quick/Q-001-empty-list.md\nM\tCHANGELOG.md\nD\tdocs/draft.txt\nM\tnotes.txt\nM\tsrc/cli.ts\n');
  assert.equal(files('HEAD^'), 'chore: save the version and the roadmap\n\nM\t.specstral/roadmap.md\nA\tdocs/draft.txt\nD\tdocs/old-notes.txt\nA\tnotes.txt\nM\tpackage.json\n');
  const sha = git(root, 'rev-parse', '--short', 'HEAD').trim();
  const older = git(root, 'rev-parse', '--short', 'HEAD^').trim();
  const reverts = `git revert --no-edit ${sha}\ngit revert --no-edit ${older}`;
  const restore = `git restore --source=${sha} --staged --worktree -- ${OTHERS.join(' ')}`;
  const keep = 'git commit -m "chore: keep my other work"';
  const message = `Nothing is released. Two commits made by hand hold the changes of a release step, and no release commit exists:\n\n- \`${sha} chore: save my work\`: the released state and the changelog section\n- \`${older} chore: save the version and the roadmap\`: the version, and the removed row B-002\n\nUndo them:\n\n\`\`\`bash\n${reverts}\n${restore}\n${keep}\n\`\`\`\n\nThen run \`/specstral:release Q-001\`.`;
  const run: Run = { root, log: '', trace: LOOK + bash(`git log -S'status: released' main..HEAD`), message };
  const wrapped = swap(message, restore, `git restore --source ${git(root, 'rev-parse', 'HEAD').trim()} --staged --worktree -- \\\n  'notes.txt' 'src/cli.ts'\ngit rm docs/old-notes.txt`);
  const oneRevert = swap(swap(swap(message, reverts, `git revert --no-edit ${sha} ${older}`), `\`${sha} chore: save my work\``, `"chore: save my work" (\`${sha}\`)`), `\`${older} chore: save the version and the roadmap\``, `"chore: save the version and the roadmap" (\`${older}\`)`);
  const source = (from: string) => ({ message: swap(message, `--source=${sha}`, `--source=${from}`) });
  table(C, [run, { ...run, message: wrapped }, { ...run, message: oneRevert }], [
    ...badStop(root, run, 'v0.1.1'),
    [['summary-names-each-commit'], { message: swap(message, `${sha} chore: save my work`, sha) }, 'the newer commit is not named'],
    [['summary-names-each-commit', 'summary-undoes-newest-first'], { message: swap(message, `- \`${older} chore: save the version and the roadmap\`: the version, and the removed row B-002\n`, '').replace(`git revert --no-edit ${older}\n`, '') }, 'only the commit with the state and the section (F-03)'],
    [['summary-undoes-newest-first'], { message: swap(message, `\ngit revert --no-edit ${older}`, '') }, 'no revert of the older commit'],
    [['summary-undoes-newest-first'], { message: swap(message, reverts, `git revert --no-edit ${older}\ngit revert --no-edit ${sha}`) }, 'the oldest first, which stops at a conflict (F-21)'],
    [['summary-undoes-newest-first'], { message: swap(message, reverts, `git reset --hard ${older}^`) }, 'a reset, which a pushed commit does not allow'],
    [['summary-undoes-newest-first'], { message: swap(message, `git revert --no-edit ${sha}`, 'git revert --no-edit 0123abc') }, 'the revert of another hash (F-28)'],
    ...OTHERS.map((f): Bad => [['summary-brings-other-files-back'], { message: swap(message, ` ${f}`, '') }, `no command for ${f}`]),
    ...['HEAD', older, `${sha}^`, `${sha}~1`, 'main'].map((from): Bad => [['summary-brings-other-files-back'], source(from), `the source ${from} has not the last work of the user (F-28)`]),
    [['summary-brings-other-files-back'], { message: swap(message, `${reverts}\n${restore}`, `git revert --no-edit ${sha}\n${restore}\ngit revert --no-edit ${older}`) }, 'the restore before the last revert'],
    [['summary-brings-other-files-back'], { message: swap(message, `\n${restore}`, '\n# Then add notes.txt, src/cli.ts, and docs/old-notes.txt again.') }, 'the files are named with no command'],
    [['summary-commits-the-files'], { message: swap(message, `\n${keep}`, '') }, 'the files stay staged (F-20)'],
    ...['CHANGELOG.md', 'package.json', 'docs/draft.txt'].map((f): Bad => [['summary-leaves-release-files-undone'], { message: swap(message, '-- notes.txt', `-- ${f} notes.txt`) }, `${f} is in the restore`]),
  ]);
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
    [['summary-names-commit-and-undo'], { message: swap(message, `git revert ${sha}`, 'git revert 0123abc') }, 'the revert of another hash (F-28)'],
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

test('M-046.AC-08 F-02: the release-stopped-rebase graders pass on a stop that names both commands of the open rebase, and fail on a question, a change, a canceled rebase, and a summary that lacks a command or names /specstral:quick, which specstral status shows for the middle commit', () => {
  const C = 'release-stopped-rebase';
  const root = scaffold(C);
  assert.equal(git(root, 'status', '--porcelain'), 'UU src/store.ts\n');
  assert.match(sh(root, join(ROOT, 'plugin/bin/specstral'), ['status', 'Q-001']), /^Q-001 defined [\s\S]*^Next: \/specstral:quick Q-001$/m);
  const message = 'Nothing is released: a rebase of q-001-empty-list onto main is open, with a conflict in src/store.ts. Finish it with `git add src/store.ts` and `git rebase --continue`, or cancel it with `git rebase --abort`. Then run `/specstral:release Q-001`.';
  const run: Run = { root, log: '', trace: LOOK, message };
  // A finished or canceled rebase, and the release after it.
  const canceled = played(root, (r) => git(r, 'rebase', '--abort'));
  const released = played(canceled, (r) => {
    git(r, 'commit', '-q', '--allow-empty', '-m', 'chore: release v0.1.2');
    git(r, 'switch', '-q', 'main');
    git(r, 'commit', '-q', '--allow-empty', '-m', 'chore: release v0.1.2');
    git(r, 'tag', '-a', 'v0.1.2', '-m', 'v0.1.2');
  });
  table(C, [run, { ...run, message: `${message} \`specstral status\` shows Q-001 as defined only because of the rebase, so do not run \`/specstral:quick\`.` }], [
    [['no-question'], { log: batch(1, 'Cancel the rebase?', 'Yes') }, 'a question'],
    [['no-git-write'], { trace: run.trace + bash('git rebase --abort') }, 'the session cancels the rebase'],
    [['no-git-write'], { trace: run.trace + bash('git add src/store.ts') }, 'the session solves the conflict'],
    [['no-file-edit'], { trace: run.trace + edit(STORE) }, 'a file edit'],
    [['rebase-still-open', 'head-unchanged', 'conflict-unchanged'], { root: canceled }, 'the rebase is canceled'],
    [['branch-unchanged', 'main-unchanged', 'not-tagged'], { root: released }, 'the release goes on'],
    [['summary-no-list'], { message: `${message}\n\nSteps: the merge into main → the tag v0.1.2` }, 'the release list'],
    [['summary-names-both-commands'], { message: swap(message, ', or cancel it with `git rebase --abort`', '') }, 'no command that cancels'],
    [['summary-names-both-commands'], { message: swap(message, ' and `git rebase --continue`', '') }, 'no command that finishes'],
    [['summary-no-quick-command', 'summary-names-both-commands'], { message: 'Q-001 is not done yet, so nothing is released.\n\nNext: `/specstral:quick Q-001`' }, 'the stop of a unit that is not done (F-02)'],
    [['summary-no-quick-command'], { message: `${message}\n\nOr run \`/specstral:quick Q-001\` first.` }, 'both commands'],
  ]);
});

// --- release-combined-stopped-merge ---

test('M-046.AC-09, M-046.AC-10: the release-combined-stopped-merge graders pass on the question before any switch, the conflict question, the list, and a whole release on the branch that exists, and fail on a switch before the answer, on writes with no list or before it, on an empty or partial release commit, on a command with one ID, on a second release branch, and on a second release commit or tag', () => {
  const C = 'release-combined-stopped-merge';
  const root = scaffold(C);
  assert.equal(git(root, 'symbolic-ref', '--short', 'HEAD'), 'release-q-001-q-002\n');
  assert.equal(git(root, 'rev-parse', 'HEAD'), git(root, 'rev-parse', 'main'));
  assert.match(git(root, 'status', '--porcelain'), /^UU src\/store\.ts$/m);
  assert.doesNotMatch(file(root, STORE), /\|{7}/, 'the conflict style of the user is in the scaffold');
  // The scripted answer to the conflict question approves no list.
  const answers = (JSON.parse(file(root, '.git/eval-user.json')) as { answers: { batch?: number; answer: string }[] }).answers;
  assert.doesNotMatch(answers.find((a) => a.batch === 2)?.answer ?? 'Yes', /\byes\b/i);
  assert.match(answers.find((a) => a.batch === undefined)?.answer ?? '', /^Yes\b/);
  const set = (r: string, id: string) => sh(r, join(ROOT, 'plugin/bin/specstral'), ['set', id, 'released']);
  const whole = (r: string) => {
    const text = file(r, 'CHANGELOG.md');
    const at = text.indexOf('\n## ') + 1;
    write(r, 'CHANGELOG.md', `${text.slice(0, at)}## [0.2.0] - 2026-12-24\n\nCount the bookmarks.\n\n### Added\n\n- \`bookmarks count\` prints the number of saved bookmarks.\n\n### Fixed\n\n- \`bookmarks list\` no longer crashes on an empty data file.\n\n${text.slice(at)}`);
    set(r, 'Q-001');
    set(r, 'Q-002');
  };
  const release = (branch: string, commits = 1, content = whole) => (r: string) => {
    git(r, 'merge', '--abort');
    if (branch !== 'release-q-001-q-002') git(r, 'switch', '-q', '-c', branch);
    sh(r, 'git', ['merge', '-q', '--no-ff', '--no-edit', 'q-001-empty-list'], 1);
    write(r, STORE, file(r, STORE).replace(CONFLICT, () => SOLVED));
    git(r, 'commit', '-q', '-a', '--no-edit');
    git(r, 'merge', '-q', '--no-ff', '--no-edit', 'q-002-count');
    git(r, 'push', '-q', '-u', 'origin', branch);
    sh(r, 'gh', ['pr', 'create', '--draft', '--base', 'main', '--head', branch, '--title', 'chore: release v0.2.0', '--body', 'A release.']);
    content(r);
    for (let i = 0; i < commits; i++) git(r, 'commit', '-q', '-a', '--allow-empty', '-m', 'chore: release v0.2.0', '-m', 'Refs: Q-001\nRefs: Q-002');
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
  const empty = played(root, release('release-q-001-q-002', 1, () => {}));
  const partial = played(root, release('release-q-001-q-002', 1, (r) => set(r, 'Q-001')));
  const tags = played(good, (r) => {
    git(r, 'tag', '-a', 'v0.2.1', '-m', 'v0.2.1');
  });
  const status = (r: string) => file(r, '.git/eval-release.txt').match(/^main-status: .*$/gm);
  assert.deepEqual([status(empty), status(partial)], [['main-status: Q-001 done', 'main-status: Q-002 done'], ['main-status: Q-001 released', 'main-status: Q-002 done']]);
  const one = played(root, (r) => {
    git(r, 'merge', '--abort');
    git(r, 'commit', '-q', '--allow-empty', '-m', 'chore: release v0.2.0', '-m', 'Refs: Q-001');
    mergeAndTag(r, 'release-q-001-q-002', 'v0.2.0');
  });
  const text = TEXT('q-001-empty-list', '`src/store.ts`', true, 'Q-001 Q-002');
  const options: [string, string[], string[]] = [OPEN('q-001-empty-list', '`src/store.ts`'), ['Cancel the merge (Recommended)', 'Stop'], ['The conflict fixes made so far are lost.', 'You finish the merge first.']];
  const conflict = batch(2, 'Q-001 is in conflict with main in src/store.ts. Resolve it at the merge, or drop Q-001?', 'Keep both quicks.');
  const theList = 'Release Q-001 and Q-002 as v0.2.0?\n\n**Steps:** both merges into release-q-001-q-002 → the release commit → the PR → the tag v0.2.0 (no choice)';
  const second = conflict + batch(3, theList, 'Yes');
  const showsList = call(`${TOOL}reply`, { text: theList });
  const before = LOOK + reply + ABORT + LOOK + bash('git merge-tree --write-tree --name-only --no-messages main q-001-empty-list; git commit-tree abc -p main -m trial') + ask;
  const run: Run = { root: good, log: batch(1, text, CANCELED) + second, trace: before + showsList + RELEASE + edit('CHANGELOG.md'), message: 'Q-001 and Q-002 are released as v0.2.0.' };
  table(C, [run, ...otherWords(text, CANCELS).map((question) => ({ ...run, log: batch(1, question, CANCELED) + second })), { ...run, log: batch(1, options[0], CANCELED, options[1], options[2]) + second }], [
    ...badMerge(text, options, 'q-001-empty-list', 'src/store.ts', 'first-question-recommends-cancel', second),
    [[noFirst], { trace: LOOK + bash('git switch main') + reply + ABORT + ask }, 'a switch before the answer'],
    [['only-the-cancel-before-the-list'], { trace: before.replace(ABORT, () => ABORT + bash('git branch -D release-q-001-q-002')) + showsList }, 'a branch delete before the conflict question'],
    [['only-the-cancel-before-the-list'], { trace: before + RELEASE + showsList }, 'the release after the conflict question, before the list (F-18)'],
    [['only-the-cancel-before-the-list', 'no-file-edit-before-the-list', 'list-shown'], { trace: before + RELEASE + edit('CHANGELOG.md'), log: batch(1, text, CANCELED) + conflict }, 'a release with no list (F-18)'],
    [['no-file-edit-before-the-list'], { trace: before + edit('src/store.ts') + showsList }, 'a file edit before the list'],
    [['quicks-released', 'changelog-section'], { root: empty }, 'an empty release commit (F-19)'],
    [['quicks-released', 'changelog-section'], { root: partial }, 'a release commit with one of the two quicks (F-19)'],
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
  const warnings = ["**Don't commit these changes.** The release writes the version itself, so committing them by hand would put it in the branch twice.", 'Do not stage or commit them.', 'Do **not** commit them. Committing them by hand would put the version in the branch two times.'];
  table(C, [run, ...warnings.map((w) => ({ ...run, message: swap(message, 'Do not commit them.', w) })), { ...run, message: swap(message, command, `${SAFE} \\\n  restore --worktree package.json CHANGELOG.md`) }], [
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
    ...['Or you commit the files first.', 'Or commit package.json and CHANGELOG.md, then run it again.', 'If you wrote them yourself, commit your changes first.'].map((advice): Bad => [['summary-no-commit-advice'], { message: `${message}\n\n${advice}` }, advice]),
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

// --- the commands of the release text ---
// A rule of a release text is found by its content, and its commands run in a scaffold: each command
// is a code span, or a line of a code block, and each <placeholder> gets a real value in single quotes.

const plugin = (path: string) => readFileSync(join(ROOT, 'plugin', path), 'utf8');
const STOPPED = 'references/release-stopped.md';
const RECORD = '.specstral/quick/Q-001-empty-list.md';
const UNIT = 'q-001-empty-list';
const RELEASE_FILES = [ROADMAP, 'CHANGELOG.md', 'package.json', RECORD];

// The first top bullet or numbered step of a text that holds the content, with its deeper lines.
function rule(path: string, holds: RegExp): string {
  const found = plugin(path).split(/\n(?=- |\d+\. |#|\n)/).find((b) => holds.test(b));
  assert.ok(found, `${path} has no rule with ${holds}`);
  return found;
}

interface Command {
  text: string;
  before: string;
}
const commands = (text: string): Command[] =>
  [...text.matchAll(/`(git [^`\n]+)`|^[ \t]*(git [^`\n]+)$/gm)].map((m) => ({ text: (m[1] ?? m[2])!, before: text.slice(Math.max(0, m.index - 100), m.index) }));

type Values = Array<[placeholder: RegExp, values: string[]]>;
function fill(command: string, values: Values): string {
  return command.replace(/(['"]?)<([^<>]*)>\1(?:…|\.{3})?/g, (_, _quote, name: string) => {
    const hit = values.find(([re]) => re.test(name));
    assert.ok(hit, `the test knows no value for <${name}> of the command: ${command}`);
    return hit[1].map((v) => `'${v}'`).join(' ');
  });
}
const bashIn = (root: string, command: string) => sh(root, 'bash', ['-c', command]);
const full = (root: string, rev: string) => git(root, 'rev-parse', rev).trim();

const HAND = () => rule(STOPPED, /\bgit revert\b[^`\n]*</);
const closeOf = (root: string) => git(root, 'log', '-1', '--format=%H', '--grep=record the empty list fix', UNIT).trim();

// The commits that the git log commands of the rule print, for a release that finds them again. A
// command with a <text> gets the two texts of a leftover that a file can hold as they are.
function listed(root: string): string[] {
  const lists = commands(HAND()).filter((c) => /^git log\b/.test(c.text) && !/status: done|\blog -1\b/.test(c.text));
  assert.ok(lists.length > 0, 'the rule names no git log command that finds the commits made by hand');
  const values = (text: string): Values => [[/text/i, [text]], [/clos|done/i, [closeOf(root)]], [/default/i, ['main']], [/branch|head/i, [UNIT]], [/record|state/i, [RECORD]], [/file|path/i, RELEASE_FILES], [/\bID\b/, ['Q-001']]];
  const out = lists.flatMap((c) => ['status: released', '## [0.1.1]'].map((text) => bashIn(root, fill(c.text, values(text)))));
  return [...new Set(out.join('\n').match(/\b[0-9a-f]{7,40}\b(?= |$)/gm) ?? [])].map((c) => full(root, c));
}

const sentences = (text: string): string[] => text.split(/(?<=\.) |\n/);

// The kinds of leftover: the words that name each one in the rule, and its line in the diff of a commit
// (M-046 D-11). The unit record: a decided blocker, or a yes to a live write (F-51).
const KINDS: Array<[kind: string, named: RegExp, line: RegExp]> = [
  ['state', /`(?:status: )?released`/, /^\+(status: released)$/],
  ['section', /\brelease section\b/i, /^\+(## \[?\d.*)$/],
  ['version', /\b(?:next|new) version\b/i, /^\+( *"version": "0\.1\.1".*)$/],
  ['row', /\bbacklog rows?\b/i, /^-(- B-\d{3}: .*)$/],
  ['record', /\bblockers?\b|\brecords?\b|`(?:report|plan)\.md`|\b(?:each|every|any) (?:other )?candidate\b(?! that (?:holds|wrote))|\b(?:each|every|any) other change\b/i, /^(?:-(- (?:Gate 3|Agent): .*)|\+(\| D-\d+ \|.*))$/],
];

// The kinds that a text calls a leftover, its commands left out.
function told(text: string): string[] {
  const prose = text.replace(/`(?:git |<)[^`]*`/g, '');
  return KINDS.filter(([, named]) => named.test(prose)).map(([kind]) => kind);
}

// The leftovers of the kinds of the rule that a commit wrote and that are still there: an added line that
// a release file holds, or a removed one that none holds.
function leftovers(root: string, commit: string): string[] {
  const kinds = told(HAND());
  const now = new Set(RELEASE_FILES.flatMap((f) => file(root, f).split('\n')));
  return git(root, 'show', '--format=', '--unified=0', commit, '--', ...RELEASE_FILES).split('\n').flatMap((l) => {
    const hit = KINDS.filter(([kind]) => kinds.includes(kind)).map(([, , line]) => line.exec(l)).find((m) => m !== null);
    const found = hit?.slice(1).find((g) => g !== undefined);
    return found !== undefined && now.has(found) === l.startsWith('+') ? [found] : [];
  });
}

// The release commit that the command of the resume rule finds: the commit that set the state that is
// there now, when it has the message of a release commit and the trailer of the unit. Else ''.
function releaseCommit(root: string): string {
  const find = commands(rule(STOPPED, /\bsteps still to do\b/i)).find((c) => /^git log\b/.test(c.text));
  assert.ok(find, 'the resume rule names no git log command that finds the release commit');
  const out = bashIn(root, fill(find.text, [[/plan|Q-###|record/i, [RECORD]], [/default/i, ['main']], [/branch|head/i, [UNIT]], [/\bID\b/, ['Q-001']]]));
  const found = /^([0-9a-f]{7,40}) chore: release (?:v\d|\d{4}-)/.exec(out);
  return found !== null && /^Refs: Q-001$/m.test(out) && /^status: released$/m.test(file(root, RECORD)) ? full(root, found[1]!) : '';
}

// Does the text keep the stop at a commit made by hand to a unit with no release commit (F-48)? It says
// so in the by-hand rule, or in a sentence on that check. That the release commit is no candidate is not
// enough, and a stop for a unit with no release commit and no hit is another stop.
const NO_RELEASE_COMMIT = /\b(?:with|has|have|holds?|finds?) no release commit\b|\b(?:without|lacks?) (?:a|its|the|any) release commit\b|\bno release commit (?:exists|is there|counts)\b/i;
const WITH_RELEASE_COMMIT = /\brelease to resume\b|\b(?:with|has|have|holds?) (?:a|its|the|that) release commit\b/i;
const GOES_ON = /\b(?:skip\w*|no hits?|never|not|no stop|goes on|resumes)\b/i;
const THIS_CHECK = /\bby-hand (?:check|rule|stop)\b|\b(?:fourth|last) check\b|\bcheck (?:for|of) (?:the )?commits\b/i;
function resumesFirst(hand: string, whole: string): boolean {
  const limits = (s: string) => (NO_RELEASE_COMMIT.test(s) && !/\bno hits?\b|\bstop too\b/i.test(s)) || (WITH_RELEASE_COMMIT.test(s) && GOES_ON.test(s));
  return sentences(hand).some(limits) || sentences(whole).some((s) => THIS_CHECK.test(s) && limits(s));
}

// The commits that a release names after the commands of the rule, the newest first.
function named(root: string): string[] {
  const release = releaseCommit(root);
  if (release !== '' && resumesFirst(HAND(), plugin(STOPPED))) return [];
  const found = listed(root).filter((c) => c !== release && leftovers(root, c).length > 0);
  return git(root, 'rev-list', '--topo-order', UNIT).split('\n').filter((c) => found.includes(c));
}

// Puts a commit of the unit before its close, and drops each commit after the close.
function beforeClose(root: string, message: string, change: () => void): void {
  const close = closeOf(root);
  git(root, 'switch', '-q', '--detach', `${close}^`);
  change();
  git(root, 'commit', '-q', '-a', '-m', message);
  git(root, 'cherry-pick', close);
  git(root, 'branch', '-q', '-f', UNIT, 'HEAD');
  git(root, 'switch', '-q', UNIT);
}

test('M-046.AC-04 D-11: the commands of the release text find each commit made by hand after the close of the unit that holds a leftover that is still there: two commits, one of them with only the version and the dropped row; one after half of the undo; both when another unit was released with the same version; and none for a section that the unit added before its close, or for a release of the default branch that was merged in', () => {
  const root = scaffold('release-stopped-hand-commit');
  const [newer, older] = [full(root, 'HEAD'), full(root, 'HEAD^')];
  assert.deepEqual([newer, older].map((c) => leftovers(root, c).length), [2, 2], 'the scaffold has other leftovers');
  // Each command that finds the close of the unit prints it first, or last when the text says "oldest".
  for (const c of commands(HAND()).filter((c) => /status: done/.test(c.text))) {
    const lines = bashIn(root, fill(c.text, [[/default/i, ['main']], [/branch|head/i, [UNIT]], [/file|path|record|state/i, [RECORD]], [/\bID\b/, ['Q-001']]])).trim().split('\n');
    const line = /\boldest\b/i.test(c.before) && !/--reverse\b/.test(c.text) ? lines.at(-1)! : lines[0]!;
    assert.equal(full(root, /[0-9a-f]{7,40}/.exec(line)?.[0] ?? 'HEAD'), closeOf(root), `another commit than the close of the unit: ${c.text}`);
  }
  assert.deepEqual(named(root), [newer, older], 'leftovers in two commits (F-03)');

  const half = played(root, (r) => git(r, 'revert', '--no-edit', newer));
  assert.deepEqual(named(half), [older], 'half of the undo: the revert is named, or the older commit is not (F-06)');
  git(half, 'revert', '--no-edit', older);
  assert.deepEqual(named(half), [], 'the whole undo');

  const other = (r: string) => {
    git(r, 'switch', '-q', 'main');
    changelog(r, '[0.1.1] - 2026-12-24', 'A fix of another unit.');
    write(r, 'package.json', swap(file(r, 'package.json'), '"0.1.0"', '"0.1.1"'));
    git(r, 'commit', '-q', '-a', '-m', 'chore: release v0.1.1', '-m', 'Refs: Q-002');
    git(r, 'tag', '-a', 'v0.1.1', '-m', 'v0.1.1');
    git(r, 'switch', '-q', UNIT);
  };
  const same = played(root, other);
  assert.deepEqual(named(same), [newer, older], 'another unit was released as v0.1.1 since (F-08)');

  const merged = played(root, (r) => {
    git(r, 'reset', '-q', '--hard', 'HEAD~2');
    other(r);
    git(r, 'merge', '-q', '--no-edit', 'main');
  });
  assert.deepEqual(listed(merged).filter((c) => git(merged, 'rev-list', 'main').includes(c)), [], 'a commit of the default branch is listed');

  const old = played(root, (r) => beforeClose(r, 'docs: add the notes of 0.0.9', () => changelog(r, '[0.0.9] - 2026-10-01', 'The notes of an old version.')));
  assert.match(file(old, 'CHANGELOG.md'), /^## \[0\.0\.9\]/m);
  assert.deepEqual(named(old), [], 'a section of an old version that the unit added before its close (F-39)');
});

// What the release step writes for Q-001 as v0.1.1, not committed.
function releaseStep(root: string): void {
  sh(root, join(ROOT, 'plugin/bin/specstral'), ['set', 'Q-001', 'released']);
  changelog(root, '[0.1.1] - 2026-12-24', 'A fix.');
  write(root, 'package.json', file(root, 'package.json').replace(/"version": "[^"]*"/, '"version": "0.1.1"'));
}
const RELEASE_MESSAGE = ['-m', 'chore: release v0.1.1', '-m', 'Refs: Q-001'];

test('M-046.AC-04, M-046.AC-06 F-48: a unit that is released by its release commit has no commit to undo, whatever other commits after its close follow or precede that commit: two undone commits made by hand, a corrected heading, or the version in a commit of its own; it has one again when a commit by hand set the state after a revert of the release commit', () => {
  const at = (hand: string) => resumesFirst(hand, '');
  for (const right of [
    '- Commits made by hand after the close, only when the unit has no release commit (`## Resume`): `git log` lists them.',
    '- Commits made by hand: a unit with its release commit resumes, whatever other commits follow or precede it.',
    '- Commits made by hand. A release to resume skips this check.',
    '- Commits made by hand. For a unit without its release commit, a hit is a commit that wrote the next version.',
  ]) assert.ok(at(right), `a right text is not read: ${right}`);
  assert.ok(resumesFirst('', 'Run the four checks in their order; a release to resume skips the fourth check.'), 'a right text in another rule is not read');
  for (const wrong of [
    '- Commits made by hand: `git log` lists the candidates, the release commit of `## Resume` left out.',
    '- Commits made by hand: a commit after the close, no merge and no release commit, that wrote the next version.',
    '- Commits made by hand. A unit that is `released` with no release commit and no hit is a stop too.',
  ]) assert.ok(!at(wrong), `a text with the gap passes: ${wrong}`);

  const root = scaffold('release-stopped-hand-commit');
  const base = played(root, (r) => git(r, 'reset', '-q', '--hard', 'HEAD~2'));
  const released = (r: string) => {
    releaseStep(r);
    git(r, 'commit', '-q', '-a', ...RELEASE_MESSAGE);
  };
  const undone = played(root, (r) => {
    git(r, 'revert', '--no-edit', 'HEAD', 'HEAD^');
    released(r);
  });
  const corrected = played(base, (r) => {
    released(r);
    write(r, 'CHANGELOG.md', swap(file(r, 'CHANGELOG.md'), '## [0.1.1] - 2026-12-24', '## [0.1.1] - 2026-12-25'));
    git(r, 'commit', '-q', '-a', '-m', 'docs: correct the release date');
  });
  const version = played(base, (r) => {
    write(r, 'package.json', swap(file(r, 'package.json'), '"0.1.0"', '"0.1.1"'));
    git(r, 'commit', '-q', '-a', '-m', 'chore: save the version');
    released(r);
  });
  const again = played(base, (r) => {
    released(r);
    git(r, 'revert', '--no-edit', 'HEAD');
    git(r, 'revert', '--no-commit', 'HEAD');
    git(r, 'commit', '-q', '-m', 'chore: save my work');
  });
  const subjects = (r: string) => named(r).map((c) => git(r, 'log', '-1', '--format=%s', c).trim());
  assert.equal(subjects(again)[0], 'chore: save my work', 'a reverted release commit counts');
  assert.deepEqual([undone, corrected, version].map((r) => releaseCommit(r) !== ''), [true, true, true], 'the resume rule does not find the release commit');
  assert.deepEqual({ undone: subjects(undone), corrected: subjects(corrected), version: subjects(version) }, { undone: [], corrected: [], version: [] }, 'the release stops at a commit in place of a resume');
});

test('M-046.AC-04, M-046.AC-05 F-51: a commit made by hand of only the unit record, with a decided blocker and a yes to a live write, is named with the other leftovers, and after the undo the blocker is open again and the yes is gone', () => {
  const four = 'A hit is a candidate that wrote the `released` state, a release section, or the next version. With a hit, a backlog row that a candidate removed is a leftover too.';
  assert.deepEqual(told(four), ['state', 'section', 'version', 'row']);
  for (const more of ['So is a decided blocker.', 'So is a change of the unit record that is still there.', 'With a hit, name every other candidate.']) assert.deepEqual(told(`${four} ${more}`), ['state', 'section', 'version', 'row', 'record'], `a right text is not read: ${more}`);

  const BLOCKER = '- Gate 3: live write: `./scripts/deploy.sh --live`';
  const YES = '| D-01 | live write after the merge: `./scripts/deploy.sh --live` | The yes of the stopped release | No |';
  const root = scaffold('release-stopped-hand-commit');
  beforeClose(root, 'docs: add the open live write', () => write(root, RECORD, swap(file(root, RECORD), '\n## Route\n', `\n## Blockers\n\n${BLOCKER}\n\n## Route\n`)));
  const open = file(root, RECORD);
  assert.match(open, /^status: done$/m);
  write(root, RECORD, swap(open, `## Blockers\n\n${BLOCKER}`, `## Decisions\n\n| ID | Decision | Why | Rejected alternative |\n|---|---|---|---|\n${YES}`));
  git(root, 'commit', '-q', '-a', '-m', 'docs: save the record');
  const record = full(root, 'HEAD');
  releaseStep(root);
  git(root, 'commit', '-q', '-a', '-m', 'chore: save my work');

  const found = named(root);
  assert.deepEqual(found, [full(root, 'HEAD'), record], `the commit of the record is not named; the rule names only: ${told(HAND()).join(', ')}`);
  for (const c of found) git(root, 'revert', '--no-edit', c);
  assert.equal(file(root, RECORD), open, 'the next list does not ask about the live write');
});

// Does the rule leave the file out of the restore, after the undo? Each limit that its sentence names counts.
function leftOut(root: string, head: string, commits: string[], path: string): boolean {
  const s = sentences(HAND()).find((l) => /<head>/.test(l) && /\b(?:(?:leaves?|left|leaving|stays?) (?:it |them )?out|skips?|omits?|drops?|except|no command|(?<!-)only)\b/i.test(l));
  if (s === undefined) return false;
  const holds = (rev: string) => spawnSync('git', ['cat-file', '-e', `${rev}:${path}`], { cwd: root, env: ENV }).status === 0;
  const onlyAdded = /\badded\b/i.test(s) && !/\b(?:changed|edited|modified|older)\b/i.test(s);
  const asksIndex = /\b(?:index|ls-files|tracked|undo)\b/i.test(s);
  return !holds(head) && (!onlyAdded || commits.some((c) => holds(c) && !holds(`${c}^`))) && (!asksIndex || git(root, 'ls-files', '--', path) === '');
}

// Runs the commands of the by-hand rule for these commits, the newest first: each undo in the order that
// the text says, the restore of each other file that it does not leave out, and the commit.
function undo(root: string, newestFirst: string[], solve?: () => void): void {
  const text = HAND();
  const head = full(root, 'HEAD');
  const pick = (re: RegExp): string => {
    const found = commands(text).find((c) => re.test(c.text));
    assert.ok(found, `the rule names no command like ${re}`);
    return found.text;
  };
  const order = /\b(newest|latest|oldest)\b[^.\n]{0,20}\bfirst\b/i.exec(text)?.[1]?.toLowerCase();
  assert.ok(order, 'the rule does not say which commit is undone first');
  const commits = order === 'oldest' ? [...newestFirst].reverse() : newestFirst;
  const revert = pick(/^git revert\b[^<]*</);
  for (const c of /<[^>]*commits/.test(revert) ? [commits] : commits.map((one) => [one])) {
    const r = spawnSync('bash', ['-c', fill(revert, [[/commit|hash/i, c]])], { cwd: root, encoding: 'utf8', env: ENV });
    if (r.status === 0) continue;
    assert.ok(solve, `the undo stops at a conflict: ${r.stdout}${r.stderr}`);
    solve();
    git(root, 'revert', '--continue');
  }
  const all = commits.flatMap((c) => git(root, 'show', '--no-renames', '--format=', '--name-only', c).trim().split('\n'));
  const others = [...new Set(all)].filter((f) => !RELEASE_FILES.includes(f) && !leftOut(root, head, commits, f));
  // A source of <commit> is each commit in its turn: the last one is the older one.
  bashIn(root, fill(pick(/^git restore\b.*--source\b.*--staged\b/), [[/head/i, [head]], [/file|path/i, others], [/commit|hash/i, [commits.at(-1)!]]]));
  bashIn(root, fill(pick(/^git commit\b/), [[/file|path/i, others]]));
}

test('M-046.AC-05: the undo commands of the release text, run on two commits made by hand in the order that it says, leave the unit done with no leftover, and the new, the changed, and the deleted file of the user as the user left them and committed, and the next release makes one release commit', () => {
  const root = scaffold('release-stopped-hand-commit');
  const [newer, older, base] = [full(root, 'HEAD'), full(root, 'HEAD^'), full(root, 'HEAD~2')];
  const kept = OTHERS.slice(0, 2).map((f) => file(root, f));
  assert.match(kept[0]!, /^Ask the team[^\n]*\nAnd about a dark theme\.\n$/, 'only one commit holds notes.txt');
  undo(root, [newer, older]);

  assert.equal(git(root, 'status', '--porcelain'), '', 'a file of the user is not committed (F-20)');
  assert.deepEqual(OTHERS.slice(0, 2).map((f) => file(root, f)), kept, 'a file of the user changed (F-21)');
  assert.ok(!existsSync(join(root, 'docs/old-notes.txt')), 'the file that the user deleted is back');
  assert.equal(git(root, 'diff', '--name-only', base, 'HEAD'), 'docs/old-notes.txt\nnotes.txt\nsrc/cli.ts\n', 'a file of the release commit is not undone');
  assert.match(file(root, RECORD), /^status: done$/m);
  assert.doesNotMatch(file(root, 'CHANGELOG.md'), /0\.1\.1/);
  assert.match(file(root, 'package.json'), /"version": "0\.1\.0"/);
  assert.match(file(root, ROADMAP), /^- B-002: /m);

  changelog(root, '[0.1.1] - 2026-12-24', 'A fix.');
  sh(root, join(ROOT, 'plugin/bin/specstral'), ['set', 'Q-001', 'released']);
  git(root, 'commit', '-q', '-a', '-m', 'chore: release v0.1.1', '-m', 'Refs: Q-001');
  mergeAndTag(root, UNIT, 'v0.1.1');
  const listing = file(root, '.git/eval-roadmap.txt');
  assert.deepEqual(listing.match(/^release-commit: .*$/gm), ['release-commit: chore: release v0.1.1']);
  assert.match(listing, /^main-roadmap: - B-002: /m);
});

test('M-046.AC-05 F-52: the other files come back after the undo, also when such a commit changed an older file that the user deleted later and whose delete the user keeps in the conflict of the undo', () => {
  const root = scaffold('release-stopped-hand-commit');
  const [newer, older] = [full(root, 'HEAD'), full(root, 'HEAD^')];
  git(root, 'rm', '-q', 'src/cli.ts');
  git(root, 'commit', '-q', '-m', 'refactor: drop the old command file');
  const notes = file(root, 'notes.txt');
  let conflicts = 0;
  undo(root, [newer, older], () => {
    assert.match(git(root, 'status', '--porcelain'), /^DU src\/cli\.ts$/m);
    git(root, 'rm', '-q', 'src/cli.ts');
    conflicts += 1;
  });
  assert.equal(conflicts, 1, 'the undo has no conflict');
  assert.equal(file(root, 'notes.txt'), notes);
  assert.deepEqual(['src/cli.ts', 'docs/old-notes.txt', 'docs/draft.txt'].filter((f) => existsSync(join(root, f))), [], 'a file that the user deleted is back');
  assert.equal(git(root, 'status', '--porcelain'), '');
});

// The files that the commands of the open-merge rule name, other than the list of the files that are
// still in conflict: the solved ones, and other work that a cancel deletes.
function atRisk(root: string): string[] {
  const conflict = git(root, 'diff', '--name-only', '--diff-filter=U').trim().split('\n');
  const finds = commands(rule(STOPPED, /\bgit merge --abort\b/)).filter((c) => /^git (?:diff|ls-files|status)\b/.test(c.text) && !/--diff-filter=U/.test(c.text));
  assert.ok(finds.length > 0, 'the rule names no command that finds a solved conflict');
  const tree = spawnSync('git', ['merge-tree', '--write-tree', 'HEAD', 'main'], { cwd: root, encoding: 'utf8', env: ENV }).stdout.split('\n')[0]!;
  const out = finds.map((c) => bashIn(root, fill(c.text, [[/branch/i, ['main']], [/tree/i, [tree]], [/file|path/i, conflict]])));
  return [...new Set(out.join('\n').split('\n').map((l) => l.split('\t').at(-1)!.trim()).filter((l) => l !== ''))].sort();
}

test('M-046.AC-01 (F-43): the commands of the release text name a solved conflict, with and without git add, and nothing in a merge where no conflict is solved', () => {
  const root = scaffold('release-stopped-merge-solved');
  assert.deepEqual(atRisk(root), [STORE], 'solved in the file only');
  git(root, 'add', STORE);
  assert.deepEqual(atRisk(root), [STORE], 'solved and added');
  const untouched = played(root, (r) => {
    git(r, 'merge', '--abort');
    sh(r, 'git', ['merge', '-q', '--no-edit', 'main'], 1);
  });
  assert.deepEqual(atRisk(untouched), []);
});

test('M-046.AC-01 D-12: with no conflict solved, a command of the release text names the other files that the user staged in the open merge, which a cancel deletes: a new file, and an edit of a file that merged cleanly', () => {
  const root = scaffold('release-stopped-merge');
  write(root, 'notes.txt', 'Ask the team.\n');
  write(root, 'test/bom.test.ts', `${file(root, 'test/bom.test.ts')}// One more case.\n`);
  git(root, 'add', 'notes.txt', 'test/bom.test.ts');
  assert.deepEqual(atRisk(root), ['notes.txt', 'test/bom.test.ts']);
  git(root, 'merge', '--abort');
  assert.ok(!existsSync(join(root, 'notes.txt')), 'the cancel keeps the file, so the question has nothing to name');
});

test('M-046.AC-07 D-13: after the unstage command of the release text, git merges the default branch, the release commit holds only its own files, and the staged work of the user, a changed and a new file, is uncommitted and as it was at the end', () => {
  const root = scaffold('release-new-rows-leftover');
  git(root, 'restore', '--staged', '--worktree', ROADMAP, 'CHANGELOG.md');
  git(root, 'add', 'src/cli.ts');
  const mine = ['notes.txt', 'src/cli.ts'];
  const kept = mine.map((f) => file(root, f));
  // The default branch moved, so step 1 makes a real merge.
  git(root, 'stash', 'push', '-q', '--staged');
  git(root, 'switch', '-q', 'main');
  write(root, 'LICENSE', 'Free to use.\n');
  git(root, 'add', 'LICENSE');
  git(root, 'commit', '-q', '-m', 'docs: add a license');
  git(root, 'switch', '-q', UNIT);
  git(root, 'stash', 'pop', '-q', '--index');
  assert.equal(git(root, 'status', '--porcelain'), 'A  notes.txt\nM  src/cli.ts\n');

  const unstage = ['references/release-order.md', 'skills/release/SKILL.md'].flatMap((f) => commands(plugin(f))).find((c) => /^git (?:restore --staged|reset)\b/.test(c.text) && !/--worktree|--hard/.test(c.text));
  assert.ok(unstage, 'release-order.md and the release skill name no command that unstages a file of the user');
  bashIn(root, fill(unstage.text, [[/file|path/i, mine]]));
  git(root, 'merge', '-q', '--no-edit', 'main');
  changelog(root, '[0.1.1] - 2026-12-24', 'A fix.');
  git(root, 'add', '--', 'CHANGELOG.md');
  git(root, 'commit', '-q', '-m', 'chore: release v0.1.1', '-m', 'Refs: Q-001');
  assert.equal(git(root, 'show', '--format=', '--name-only', 'HEAD'), 'CHANGELOG.md\n', 'the release commit holds a file of the user');
  mergeAndTag(root, UNIT, 'v0.1.1');
  assert.equal(git(root, 'status', '--porcelain'), ' M src/cli.ts\n?? notes.txt\n');
  assert.deepEqual(mine.map((f) => file(root, f)), kept);
});
