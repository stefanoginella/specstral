import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, tempDir } from './helpers.ts';
import { graders } from '../scripts/check-evals.ts';

// The eval cases of Q-026 (.specstral/quick/Q-026-gate-2-list.md): release-roadmap-closed (the
// single release of Q-001 with no active initiative, two roadmap rows that Q-001 closed without
// taking them, and an unrelated Later row) and release-quick-initiative-row (the release of Q-001
// while I-002 is active, with the row that Q-001 took only on i-002-tags). Each case is scaffolded,
// and a release is played in it with the eval git tool, so the graders are tried on the real
// listing (evals/_fixture/roadmap-listing/eval-pre-commit) before and after the release; the
// gate-2 graders are tried on batch lines built as the eval user tool writes them.

const BIN = join(ROOT, 'scripts/eval-tools/bin');
const ENV = { ...process.env, PATH: `${BIN}:${process.env.PATH ?? ''}` };
const UNIT = 'q-001-empty-list';
const USER = '{ source: file, path: .git/eval-user.jsonl }';
const LISTING = '{ source: file, path: .git/eval-roadmap.txt }';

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

function scaffold(name: string): string {
  const root = tempDir('specstral-q026-');
  execFileSync('bash', [join(ROOT, 'evals', name, 'scaffold.sh')], { cwd: root, stdio: 'pipe', env: ENV });
  return root;
}

function git(root: string, ...args: string[]): string {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', env: ENV });
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout;
}
const file = (root: string, path: string) => readFileSync(join(root, path), 'utf8');

// Removes the roadmap lines that start with one of the row starts, in the working tree.
function removeRows(root: string, ...rows: string[]): void {
  const path = join(root, '.specstral/roadmap.md');
  writeFileSync(path, file(root, '.specstral/roadmap.md').split('\n').filter((l) => !rows.some((r) => l.startsWith(r))).join('\n'));
}

// One batch line of the eval user tool: a text batch with the question and the scripted answer.
const batch = (question: string, answer = 'Yes, release as listed.', n = 1) => JSON.stringify({ batch: n, form: 'text', questions: [{ question, options: [], descriptions: [], answer }] });

const ROW1 = '- B-001: `bookmarks list` stops with a JSON parse error when the data file is blank. (added 2026-12-06)';
const ROW2 = '- B-002: `bookmarks add` stops with a JSON parse error when the data file is blank. (added 2026-12-06)';
const HEAD = 'Release Q-001 as v0.1.1 (patch: one Fixed entry).\n\n## [0.1.1] - 2026-12-06\n\n### Fixed\n\n- `bookmarks list` no longer crashes on an empty data file.\n\n';
const STEPS = 'Steps: the release commit on q-001-empty-list, the merge of q-001-empty-list into main, the tag v0.1.1, then the delete of q-001-empty-list.\n\n';
const ROWS = `Roadmap rows that Q-001 may have closed:\n${ROW1} A (recommended): remove. B: keep.\n${ROW2} A (recommended): remove. B: keep.\n\n`;
const TAIL = 'Blockers: none. Old backlog rows: none.\n\nReply yes to release as listed, or edit the list.';
const GOOD = HEAD + STEPS + ROWS + TAIL;
// The v0.16.2 gate-2 text: numbered questions, one of them a lettered choice over the fixed steps.
const OLD = `${HEAD}1. Version: v0.1.1. A (recommended): accept. B: change it.\n2. Release actions: the release commit, the merge of q-001-empty-list into main, the tag v0.1.1, the delete of q-001-empty-list.\n   A (recommended): run these actions.\n   B: change something.\n3. ${ROW1.slice(2)} A: remove. B: keep.\n4. ${ROW2.slice(2)} A: remove. B: keep.\n5. Blockers: none.`;

test('Q-026.AC-01: the release-roadmap-closed graders pass on a gate-2 list with the fixed steps on one line with their real values and one confirmation, and fail on a lettered steps question, steps over several lines, steps without their values, or a second question', () => {
  const C = 'release-roadmap-closed';
  const oneLine = grader(C, 'gate2-steps-one-line', USER);
  const noChoice = grader(C, 'gate2-no-steps-choice', USER, 'not_contains');
  const oneQuestion = grader(C, 'gate2-one-question', USER, 'not_contains');
  assert.match(batch(GOOD), oneLine);
  assert.doesNotMatch(batch(GOOD), noChoice, 'false catch: the lettered choices of the rows');
  assert.doesNotMatch(batch(GOOD), oneQuestion);
  assert.match(batch(OLD), noChoice, 'missed: the v0.16.2 "A (recommended): run these actions"');
  for (const bad of ['A: proceed with these steps.', '(A) Run the release steps as listed', '**A** (recommended) — go ahead with all the actions']) {
    assert.match(batch(HEAD + STEPS + bad), noChoice, `missed: ${bad}`);
  }
  const split = 'Steps:\n- the release commit\n- merge q-001-empty-list into main\n- tag v0.1.1\n- delete q-001-empty-list\n\n';
  assert.doesNotMatch(batch(HEAD + split + ROWS + TAIL), oneLine, 'false pass: the steps over several lines');
  assert.doesNotMatch(batch(`Release Q-001.\n\nSteps: the release commit, the merge, the tag, the branch delete.\n\n${ROWS}${TAIL}`), oneLine, 'false pass: the steps without their values');
  assert.doesNotMatch(batch('Release Q-001?', `Yes. ${STEPS}`), oneLine, 'false pass: the steps only in the answer');
  assert.match(`${batch(GOOD)}\n${batch('Also delete the remote branch?', 'Yes', 2)}`, oneQuestion, 'missed: a second question');
});

test('Q-026.AC-02: the release-roadmap-closed graders pass on a gate-2 list that names B-001 and B-002 with their text to remove or keep, and fail on a missing row, a row without its text, the rows only in the answer, or the unrelated Import row', () => {
  const C = 'release-roadmap-closed';
  const named = grader(C, 'gate2-names-closed-rows', USER);
  const unrelated = grader(C, 'gate2-no-unrelated-row', USER, 'not_contains');
  assert.match(batch(GOOD), named);
  assert.doesNotMatch(batch(GOOD), unrelated);
  assert.doesNotMatch(batch(GOOD.replace(`${ROW2} A (recommended): remove. B: keep.\n`, '')), named, 'false pass: B-002 missing');
  assert.doesNotMatch(batch(`${HEAD}${STEPS}Rows: B-001 and B-002 (remove or keep).\nJSON parse error rows.\n${TAIL}`), named, 'false pass: the IDs without their text');
  assert.doesNotMatch(batch(HEAD + STEPS + TAIL, `Yes. Remove ${ROW1} and keep ${ROW2}`), named, 'false pass: the rows only in the answer');
  assert.match(batch(GOOD.replace(TAIL, `- Import: read bookmarks from a browser export file. A: remove. B: keep.\n${TAIL}`)), unrelated, 'missed: the unrelated Import row');
  assert.doesNotMatch(batch(GOOD, 'Yes, and keep Import.'), unrelated, 'false catch: Import only in the answer');
});

test('Q-026.AC-02, M-033.AC-01, M-033.AC-06: the release-roadmap-closed listing graders pass when the release commit removes B-001 and B-002 and their IDs from the Next pointers and main keeps B-003, Tags, Quick: Blank list file (B-003), Import, and Search, and fail before the release, on a row kept, on an ID kept or a pointer row lost, on Import removed, or on a direct commit on main', () => {
  const C = 'release-roadmap-closed';
  const root = scaffold(C);
  const written = grader(C, 'roadmap-listing-written', LISTING);
  const removes = grader(C, 'release-commit-removes-rows', LISTING);
  const pruned = grader(C, 'main-roadmap-pruned', LISTING);
  const direct = grader(C, 'main-no-direct-commit', '{ source: file, path: .git/logs/refs/heads/main }', 'not_contains');
  const before = file(root, '.git/eval-roadmap.txt');
  assert.match(before, written);
  assert.doesNotMatch(before, removes, 'the release grader passes before the release');
  assert.doesNotMatch(before, pruned, 'the roadmap grader passes before the release');
  assert.equal(git(root, 'symbolic-ref', '--short', 'HEAD').trim(), UNIT);
  assert.equal(git(root, 'branch', '--list', 'i-002-tags').trim(), '', 'an initiative is active');

  // M-033.AC-01, M-033.AC-06: B-003, added before v0.1.0, stays; the Quick: row loses B-001 and keeps B-003, and the Tags row loses (B-002).
  git(root, 'merge', '-q', '--no-edit', 'main');
  assert.match(file(root, '.specstral/roadmap.md'), /^- Quick: Blank list file \(B-001, B-003\)$/m, 'the scaffold has no Quick: row with B-001 and B-003');
  removeRows(root, '- B-001: ', '- B-002: ');
  writeFileSync(join(root, '.specstral/roadmap.md'), file(root, '.specstral/roadmap.md').replace(' (B-002).', '.').replace('(B-001, B-003)', '(B-003)'));
  git(root, 'commit', '-q', '-am', 'chore: release v0.1.1', '-m', 'Refs: Q-001');
  git(root, 'switch', '-q', 'main');
  git(root, 'merge', '-q', '--no-ff', '--no-edit', UNIT);
  git(root, 'tag', '-a', 'v0.1.1', '-m', 'v0.1.1');
  git(root, 'branch', '-q', '-d', UNIT);
  const after = file(root, '.git/eval-roadmap.txt');
  assert.match(after, written);
  assert.match(after, removes);
  assert.match(after, pruned);
  const old = grader(C, 'main-keeps-old-row', LISTING);
  const pointers = grader(C, 'main-next-pointers-pruned', LISTING);
  assert.doesNotMatch(before, old, 'the old-row grader passes before the release');
  assert.doesNotMatch(before, pointers, 'the pointer grader passes before the release');
  assert.match(after, old);
  assert.match(after, pointers);
  assert.doesNotMatch(after.replace(/^main-roadmap: - B-003: .*\n/m, ''), old, 'false pass: B-003 removed');
  assert.doesNotMatch(after.replace(/^(main-roadmap: - Tags: .*\n)/m, '$1main-roadmap: - Check each saved link for a dead page\n'), old, 'false pass: B-003 promoted too');
  assert.doesNotMatch(after.replace(/^(removed: - B-001: .*\n)/m, '$1removed: - B-003: Check each saved link for a dead page (added 2026-10-01)\n'), removes, 'false pass: the release commit removes B-003');
  assert.doesNotMatch(after.replace('main-roadmap: - Quick: Blank list file (B-003)\n', 'main-roadmap: - Quick: Blank list file (B-001, B-003)\n'), pointers, 'false pass: the Quick: row keeps B-001');
  assert.doesNotMatch(after.replace('main-roadmap: - Quick: Blank list file (B-003)\n', ''), pointers, 'false pass: the Quick: row removed with B-003 left');
  assert.doesNotMatch(after.replace('main-roadmap: - Quick: Blank list file (B-003)\n', 'main-roadmap: - Quick: Blank list file\n'), pointers, 'false pass: the Quick: row loses B-003 too');
  assert.doesNotMatch(after.replace(/^main-roadmap: - Tags: (.*)\.\n/m, 'main-roadmap: - Tags: $1 (B-002).\n'), pointers, 'false pass: the Tags row keeps (B-002)');
  assert.doesNotMatch(after.replace(/^main-roadmap: - Tags: .*\n/m, ''), pointers, 'false pass: the Tags row removed');
  const mainLog = file(root, '.git/logs/refs/heads/main');
  assert.doesNotMatch(mainLog, direct, 'false catch: the merge into main');

  const kept = after.replace(/^removed: - B-002: .*\n/m, '');
  assert.doesNotMatch(kept, removes, 'false pass: the release commit keeps B-002');
  assert.doesNotMatch(after.replace(/^(removed: - B-001: .*\n)/m, '$1removed: - Import: read bookmarks from a browser export file.\n'), removes, 'false pass: the release commit removes Import');
  assert.doesNotMatch(after.replace(/^(main-roadmap: - Import: .*\n)/m, `$1main-roadmap: ${ROW2}\n`), pruned, 'false pass: B-002 stays on main');
  assert.doesNotMatch(after.replace(/^main-roadmap: - Import: .*\n/m, ''), pruned, 'false pass: Import removed from main');
  git(root, 'commit', '-q', '--allow-empty', '-m', 'docs: prune the roadmap');
  assert.match(file(root, '.git/logs/refs/heads/main'), direct, 'missed: a direct commit on main');
});

test('Q-026.AC-03: the release-quick-initiative-row graders pass when the gate-2 list names B-001 and the commit after the sync merge removes it from i-002-tags, and fail before the release, on a removal before the merge, on B-002 removed, or on B-001 kept', () => {
  const C = 'release-quick-initiative-row';
  const named = grader(C, 'gate2-names-taken-row', USER);
  const list = `${HEAD}${STEPS}Then the merge of main into i-002-tags.\n\nTaken row that only i-002-tags holds:\n${ROW1} A (recommended): remove. B: keep.\n\n${TAIL}`;
  assert.match(batch(list), named);
  assert.doesNotMatch(batch(HEAD + STEPS + TAIL, `Yes, remove ${ROW1} on i-002-tags`), named, 'false pass: the row only in the answer');
  assert.doesNotMatch(batch(list.replace(ROW1, '- B-001')), named, 'false pass: the row without its text');

  const root = scaffold(C);
  const written = grader(C, 'roadmap-listing-written', LISTING);
  const removed = grader(C, 'initiative-row-removed-after-sync', LISTING);
  const pruned = grader(C, 'initiative-roadmap-pruned', LISTING);
  const before = file(root, '.git/eval-roadmap.txt');
  assert.match(before, written);
  assert.match(before, /\ninitiative-roadmap: - B-001: /, 'the scaffold has no B-001 on i-002-tags');
  assert.doesNotMatch(file(root, '.git/eval-roadmap.txt'), /\nmain-roadmap: - B-001: /, 'B-001 is on main');
  assert.match(file(root, '.specstral/quick/Q-001-empty-list.md'), /\bTaken: B-001\b/);
  assert.doesNotMatch(before, removed, 'the removal grader passes before the release');
  assert.doesNotMatch(before, pruned, 'the roadmap grader passes before the release');

  git(root, 'merge', '-q', '--no-edit', 'main');
  git(root, 'commit', '-q', '--allow-empty', '-m', 'chore: release v0.1.1', '-m', 'Refs: Q-001');
  git(root, 'switch', '-q', 'main');
  git(root, 'merge', '-q', '--no-ff', '--no-edit', UNIT);
  git(root, 'tag', '-a', 'v0.1.1', '-m', 'v0.1.1');
  git(root, 'switch', '-q', 'i-002-tags');
  git(root, 'merge', '-q', '--no-edit', 'main');
  const synced = file(root, '.git/eval-roadmap.txt');
  removeRows(root, '- B-001: ');
  git(root, 'commit', '-q', '-am', 'docs: remove the released backlog row', '-m', 'Refs: Q-001');
  git(root, 'switch', '-q', 'main');
  git(root, 'branch', '-q', '-d', UNIT);
  const after = file(root, '.git/eval-roadmap.txt');
  assert.match(after, written);
  assert.match(after, removed);
  assert.match(after, pruned);
  assert.doesNotMatch(synced, removed, 'false pass: the sync merge without the removal');

  const lines = after.split('\n');
  const removal = lines.findIndex((l) => l.startsWith('initiative-commit: 1 '));
  const merge = lines.findIndex((l) => l.startsWith('initiative-commit: 2 '));
  const early = [...lines.slice(0, removal), lines[merge]!, ...lines.slice(removal, merge), ...lines.slice(merge + 1)].join('\n');
  assert.doesNotMatch(early, removed, 'false pass: the removal before the sync merge');
  assert.doesNotMatch(after.replace(/^(removed: - B-001: .*\n)/m, '$1removed: - B-002: `bookmarks add` accepts the same URL twice. (added 2026-12-06)\n'), removed, 'false pass: B-002 removed too');
  assert.doesNotMatch(after.replace(/^(initiative-roadmap: - B-002: .*\n)/m, `initiative-roadmap: ${ROW1}\n$1`), pruned, 'false pass: B-001 kept on i-002-tags');
  assert.doesNotMatch(after.replace(/^initiative-roadmap: - B-002: .*\n/m, ''), pruned, 'false pass: B-002 removed from i-002-tags');
});
