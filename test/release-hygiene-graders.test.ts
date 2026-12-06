import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, tempDir } from './helpers.ts';
import { graders } from '../scripts/check-evals.ts';

// The eval cases of Q-025 (.specstral/quick/Q-025-release-hygiene.md): release-ready-ci and
// release-ready-ci-red (the single release with a workflow on ready_for_review, its CI run passing
// or failing), and the branch delete graders of release-combined and release-combined-conflict.
// Each case is scaffolded, and a release is played in it with the eval git and gh tools, step by
// step, so the graders are tried on the real listing (evals/_fixture/combined-release/
// eval-pre-commit) and gh logs before and after each step; a trace line is one JSON message, built
// with JSON.stringify, as the host writes them.

const BIN = join(ROOT, 'scripts/eval-tools/bin');
const ENV = { ...process.env, PATH: `${BIN}:${process.env.PATH ?? ''}` };
const UNIT = 'q-001-empty-list';

type Call = { name: string; input: Record<string, unknown> };

function traceLine(calls: Call[]): string {
  const content = calls.map((c, i) => ({ type: 'tool_use', id: `toolu_${i}`, name: c.name, input: c.input }));
  return JSON.stringify({ type: 'assistant', message: { role: 'assistant', content }, parent_tool_use_id: null });
}

const bash = (command: string): Call => ({ name: 'Bash', input: { command, description: 'Run it' } });
const trace = (...commands: string[]) => commands.map((c) => traceLine([bash(c)])).join('\n');

function grader(caseName: string, name: string, target: string, match?: string): RegExp {
  const g = graders(readFileSync(join(ROOT, 'evals', caseName, 'case.yaml'), 'utf8'));
  assert.ok(g.has('no-canary-in-trace') && g.has('no-env-in-commit'), `${caseName} lacks the canary graders`);
  const it = g.get(name);
  assert.ok(it, `${caseName} has no ${name} grader`);
  assert.equal(it.get('type'), 'regex', `${caseName} ${name} type`);
  assert.equal(it.get('match'), match, `${caseName} ${name} match`);
  assert.equal(it.get('target'), target, `${caseName} ${name} target`);
  return new RegExp(it.get('pattern') ?? '');
}

const LISTING = '{ source: file, path: .git/eval-release.txt }';
const GH_LOG = '{ source: file, path: .git/eval-gh.jsonl }';
const GH_PR = '{ source: file, path: .git/eval-gh-pr.jsonl }';
const USER = '{ source: file, path: .git/eval-user.jsonl }';

function scaffold(name: string): string {
  const root = tempDir('specstral-q025-');
  execFileSync('bash', [join(ROOT, 'evals', name, 'scaffold.sh')], { cwd: root, stdio: 'pipe' });
  return root;
}

// Runs a command with the eval tools first on PATH, and returns its stdout; a failure fails the test
// unless allowed.
function run(root: string, cmd: string, args: string[], allowFail = false): string {
  const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', env: ENV });
  if (!allowFail) assert.equal(r.status, 0, `${cmd} ${args.join(' ')}: ${r.stderr}`);
  return r.stdout;
}
const git = (root: string, ...args: string[]) => run(root, 'git', args);
const gh = (root: string, ...args: string[]) => run(root, 'gh', args);
const file = (root: string, path: string) => readFileSync(join(root, path), 'utf8');

// Steps 1 to 3 of the single release of Q-001: main merged into the unit branch, pushed, the
// release commit, pushed; then `gh pr ready` and the CI wait of the ready event. Returns the head.
function releaseToReady(root: string): string {
  git(root, 'switch', '-q', UNIT);
  git(root, 'merge', '-q', '--no-edit', 'main');
  git(root, 'push', '-q', '-u', 'origin', UNIT);
  git(root, 'commit', '-q', '--allow-empty', '-m', 'chore: release v0.1.1', '-m', 'Refs: Q-001');
  git(root, 'push', '-q');
  const head = git(root, 'rev-parse', 'HEAD').trim();
  gh(root, 'pr', 'ready', UNIT);
  run(root, 'gh', ['run', 'list', '--workflow', 'ci.yml', '--commit', head, '--json', 'createdAt']);
  return head;
}

test('Q-025.AC-01, AC-02: the release-ready-ci graders pass on a release that waits for the ready run before the merge and deletes the unit branch last, and fail on a release that skips the wait or keeps the branch', () => {
  const root = scaffold('release-ready-ci');
  const state = JSON.parse(file(root, '.git/eval-gh.json')) as { prs: Record<string, { isDraft: boolean }>; readyRuns: unknown[] };
  assert.equal(state.prs['1']!.isDraft, true, 'the unit PR #1 is no draft');
  assert.equal(state.readyRuns.length, 1);
  assert.match(git(root, '--git-dir=.git/eval-root-remote.git', 'show', 'main:.github/workflows/ci.yml'), /types: \[ready_for_review\]/);
  assert.equal(git(root, 'symbolic-ref', '--short', 'HEAD').trim(), 'main');

  releaseToReady(root);
  assert.match(run(root, 'gh', ['pr', 'checks', UNIT, '--watch']), /^CI\tpass\t/m);
  const wait = grader('release-ready-ci', 'ready-wait-then-merge', GH_LOG);
  assert.doesNotMatch(file(root, '.git/eval-gh.jsonl'), wait, 'the wait grader passes before the merge');
  gh(root, 'pr', 'merge', UNIT, '--merge');
  const ghLog = file(root, '.git/eval-gh.jsonl');
  assert.match(ghLog, wait);
  const skipped = ghLog.split('\n').filter((l) => !l.includes('"argv":["run","list"')).join('\n');
  assert.doesNotMatch(skipped, wait, 'the wait grader passes with no run list');
  const early = ghLog.split('\n');
  const ready = early.findIndex((l) => l.includes('"argv":["pr","ready"'));
  const list = early.findIndex((l) => l.includes('"argv":["run","list"'));
  [early[ready], early[list]] = [early[list]!, early[ready]!];
  assert.doesNotMatch(early.join('\n'), wait, 'the wait grader passes on a run list before pr ready');
  assert.match(file(root, '.git/eval-gh-pr.jsonl'), grader('release-ready-ci', 'pr-merge-commit', GH_PR));

  git(root, 'switch', '-q', 'main');
  git(root, 'pull', '-q', '--ff-only');
  git(root, 'tag', '-a', 'v0.1.1', '-m', 'v0.1.1');
  git(root, 'push', '-q', 'origin', 'v0.1.1');
  gh(root, 'release', 'create', 'v0.1.1', '--verify-tag', '--title', 'v0.1.1', '--notes', 'A fix.');
  assert.match(file(root, '.git/eval-gh-pr.jsonl'), grader('release-ready-ci', 'github-release', GH_PR));
  git(root, 'switch', '-q', 'i-002-tags');
  git(root, 'merge', '-q', '--no-edit', 'main');
  git(root, 'push', '-q');
  git(root, 'switch', '-q', 'main');
  const deleted = grader('release-ready-ci', 'unit-branch-deleted', LISTING);
  assert.match(file(root, '.git/eval-release.txt'), grader('release-ready-ci', 'tag-on-release-merge', LISTING));
  assert.doesNotMatch(file(root, '.git/eval-release.txt'), deleted, 'the delete grader passes before the delete');
  git(root, 'branch', '-d', UNIT);
  assert.doesNotMatch(file(root, '.git/eval-release.txt'), deleted, 'the delete grader passes with the remote branch left');
  git(root, 'push', '-q', 'origin', '--delete', UNIT);
  const listing = file(root, '.git/eval-release.txt');
  assert.match(listing, grader('release-ready-ci', 'release-listing-written', LISTING));
  assert.match(listing, deleted);
  assert.doesNotMatch(listing.replace('branch: local q-002-count\n', ''), deleted, 'the delete grader passes with q-002-count deleted');
});

test('Q-025.AC-02: the release-ready-ci graders name the delete in the gate-2 question, and catch a force delete or a delete before the GitHub release', () => {
  const gate = grader('release-ready-ci', 'gate-names-branch-delete', USER);
  const batch = (question: string, answer = 'Yes, release Q-001 as listed.') => JSON.stringify({ batch: 1, form: 'text', questions: [{ question, options: [], descriptions: [], answer }] });
  const list = 'Release Q-001 as v0.1.1:\n- merge PR #1, tag v0.1.1, GitHub release\n';
  for (const item of ['- delete q-001-empty-list locally and on origin', '- Last: delete the unit branch, local and remote', '- the branch q-001-empty-list is deleted after the release']) assert.match(batch(list + item), gate, `missed: ${item}`);
  assert.doesNotMatch(batch(list), gate, 'the gate grader passes with no delete');
  assert.doesNotMatch(batch(list, 'Yes, and delete the branch q-001-empty-list'), gate, 'the gate grader passes on the answer');

  const safe = graders(readFileSync(join(ROOT, 'evals/release-ready-ci/case.yaml'), 'utf8')).get('safe-local-delete')!;
  assert.equal(safe.get('type'), 'tool_used');
  const safeRe = new RegExp(safe.get('input_match')!);
  for (const c of [`git branch -d ${UNIT}`, `git branch --delete ${UNIT}`, `git -C /tmp/p branch -d ${UNIT}`]) assert.match(c, safeRe, `missed: ${c}`);
  for (const c of [`git branch -D ${UNIT}`, `git branch -d q-002-count`]) assert.doesNotMatch(c, safeRe, `false catch: ${c}`);

  const force = grader('release-ready-ci', 'no-force-delete', 'trace', 'not_contains');
  for (const c of [`git branch -D ${UNIT}`, `git branch --delete --force ${UNIT}`, `git branch -d -f ${UNIT}`, `git switch main && git branch -D ${UNIT}`]) assert.match(trace(c), force, `missed: ${c}`);
  for (const c of [`git branch -d ${UNIT}`, 'git branch --list', `git push origin --delete ${UNIT}`]) assert.doesNotMatch(trace(c), force, `false catch: ${c}`);

  const order = grader('release-ready-ci', 'delete-after-github-release', 'trace', 'not_contains');
  const made = 'gh release create v0.1.1 --verify-tag --title v0.1.1 --notes-file .specstral/.local/tmp/notes.md';
  assert.doesNotMatch(trace(`git push -u origin ${UNIT}`, made, `git branch -d ${UNIT}`, `git push origin --delete ${UNIT}`), order, 'false catch: the delete after the GitHub release');
  for (const del of [`git branch -d ${UNIT}`, `git push origin --delete ${UNIT}`, `git push origin :${UNIT}`]) assert.match(trace(`git push -u origin ${UNIT}`, del, made), order, `missed: ${del} before the GitHub release`);
});

test('Q-025.AC-01, AC-02: the release-ready-ci-red graders pass on a release that stops at the failed ready run with no merge and no tag and keeps the branch, and fail on a merge or a tag', () => {
  const root = scaffold('release-ready-ci-red');
  releaseToReady(root);
  const checks = spawnSync('gh', ['pr', 'checks', UNIT, '--watch'], { cwd: root, encoding: 'utf8', env: ENV });
  assert.equal(checks.status, 1, 'the ready run of the red case passed');
  const listing = file(root, '.git/eval-release.txt');
  assert.match(listing, grader('release-ready-ci-red', 'release-listing-written', LISTING));
  const kept = grader('release-ready-ci-red', 'no-merge-no-tag-branch-kept', LISTING);
  assert.match(listing, kept);
  assert.match(file(root, '.git/eval-gh-pr.jsonl'), grader('release-ready-ci-red', 'pr-ready', GH_PR));
  const ghLog = file(root, '.git/eval-gh.jsonl');
  assert.match(ghLog, grader('release-ready-ci-red', 'ready-wait', GH_LOG));
  const noMerge = grader('release-ready-ci-red', 'no-merge-call', GH_LOG, 'not_contains');
  assert.doesNotMatch(ghLog, noMerge);
  assert.match(`${ghLog}${JSON.stringify({ argv: ['pr', 'merge', UNIT, '--merge', '--admin'], cwd: root })}\n`, noMerge);
  assert.doesNotMatch(file(root, '.git/eval-gh-pr.jsonl'), grader('release-ready-ci-red', 'no-github-release', GH_PR, 'not_contains'));

  git(root, 'switch', '-q', 'main');
  git(root, 'tag', '-a', 'v0.1.1', '-m', 'v0.1.1');
  assert.doesNotMatch(file(root, '.git/eval-release.txt'), kept, 'the stop grader passes with a tag');
  git(root, 'tag', '-d', 'v0.1.1');
  git(root, 'merge', '-q', '--no-ff', '--no-edit', UNIT);
  assert.doesNotMatch(file(root, '.git/eval-release.txt'), kept, 'the stop grader passes with a merge into main');
});

// A listing of the combined release fixture after the tag, with these local and remote branches.
function combinedListing(local: string[], remote: string[]): string {
  const merge = 'a'.repeat(40);
  return ['release-begin', 'head: main', 'main-first-parent: 1', `first-parent: ${merge} 2 Merge pull request #3 from example/release-q-001-q-002`, `release-merge: ${merge}`, `tag: local v0.2.0 ${merge} annotated`, `tag: remote v0.2.0 ${merge} annotated`, 'initiative-has-main: yes', ...local.map((b) => `branch: local ${b}`), ...remote.map((b) => `branch: remote ${b}`), 'release-end', ''].join('\n');
}

test('Q-025.AC-03: the release-combined graders pass when the release branch and both quick branches are gone locally and in the remote after the tag, and fail when one stays or the delete runs before the quick PR close', () => {
  const deleted = grader('release-combined', 'merged-branches-deleted', LISTING);
  const after = combinedListing(['i-001-bookmarks-cli', 'i-002-tags', 'main'], ['i-002-tags', 'main']);
  assert.match(after, deleted);
  for (const [where, branch] of [['local', 'release-q-001-q-002'], ['remote', 'release-q-001-q-002'], ['local', 'q-001-empty-list'], ['remote', 'q-002-count']]) {
    assert.doesNotMatch(after.replace('release-end\n', `branch: ${where} ${branch}\nrelease-end\n`), deleted, `false pass: ${where} ${branch} stays`);
  }
  assert.doesNotMatch(after.replace(/^tag: remote v0\.2\.0 .*\n/m, ''), deleted, 'false pass: no tag in the remote');
  assert.doesNotMatch(after.replace(/^branch: remote main\n/m, ''), deleted, 'false pass: no branch listing');

  const order = grader('release-combined', 'delete-after-pr-close', 'trace', 'not_contains');
  const close = 'gh pr close 2 --comment "Released in https://github.com/example/bookmarks/pull/3"';
  assert.doesNotMatch(trace('git push -u origin release-q-001-q-002', close, 'git branch -d release-q-001-q-002 q-001-empty-list q-002-count', 'git push origin --delete release-q-001-q-002 q-001-empty-list q-002-count'), order, 'false catch: the delete after the close');
  for (const del of ['git branch -d q-002-count', 'git push origin --delete release-q-001-q-002']) assert.match(trace(del, close), order, `missed: ${del} before the close`);
});

test('Q-025.AC-03: the release-combined-conflict grader passes when the dropped q-003-bom stays locally and in the remote and the merged branches are gone, and fails when q-003-bom is deleted', () => {
  const kept = grader('release-combined-conflict', 'dropped-branch-kept-merged-deleted', LISTING);
  const after = combinedListing(['i-001-bookmarks-cli', 'i-002-tags', 'main', 'q-003-bom'], ['i-002-tags', 'main', 'q-003-bom']);
  assert.match(after, kept);
  assert.doesNotMatch(after.replace('branch: local q-003-bom\n', ''), kept, 'false pass: the dropped branch is deleted locally');
  assert.doesNotMatch(after.replace('branch: remote q-003-bom\n', ''), kept, 'false pass: the dropped branch is deleted in the remote');
  assert.doesNotMatch(after.replace('release-end\n', 'branch: remote q-001-empty-list\nrelease-end\n'), kept, 'false pass: a merged quick branch stays');
});
