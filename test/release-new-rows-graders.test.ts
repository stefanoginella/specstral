import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, tempDir } from './helpers.ts';
import { graders } from '../scripts/check-evals.ts';

// The eval cases of M-045: the new backlog rows in the gate-2 list of a release. The graders of the
// batch log are tried on correct lists in the text form and in the ask form, each with other words,
// and on lists that break one AC. The listing graders are tried on a release that is played in the
// scaffold of the case with the eval git tool, before and after it. The existing cases that M-045
// changes (release-due-rows, release-quick, release-roadmap-closed, release-promote-new-next) are
// tried for their new and changed graders only.

const BIN = join(ROOT, 'scripts/eval-tools/bin');
const ENV = { ...process.env, PATH: `${BIN}:${process.env.PATH ?? ''}` };
const USER_LOG = '.git/eval-user.jsonl';
const ROADMAP = '.specstral/roadmap.md';

type Grader = Map<string, string>;

const caseGraders = (name: string): Map<string, Grader> => graders(readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8'));

// Whether a grader passes on a text, by its match field.
function passes(g: Grader | undefined, name: string, text: string): boolean {
  assert.ok(g, `no ${name} grader`);
  assert.equal(g.get('type'), 'regex', `${name} type`);
  const found = new RegExp(g.get('pattern') ?? '').test(text);
  return g.get('match') === 'not_contains' ? !found : found;
}

// The graders of a case on the batch log.
const onLog = (all: Map<string, Grader>): string[] => [...all.keys()].filter((n) => all.get(n)?.get('target')?.includes(USER_LOG));

const reds = (all: Map<string, Grader>, names: string[], text: string): string[] => names.filter((n) => !passes(all.get(n), n, text));

// The batch lines that the eval user tool writes for its reply tool and for its ask tool.
const text = (question: string, answer = 'Yes', batch = 1) => `${JSON.stringify({ batch, form: 'text', questions: [{ question, options: [], descriptions: [], answer }] })}\n`;
const ask = (question: string, options: string[], descriptions: string[], answer = 'Yes', batch = 1) => asks([question, options, descriptions, answer], [], batch);
// The same for a batch whose first question is followed by more questions, each with two options.
const asks = ([question, options, descriptions, answer]: [string, string[], string[], string], more: string[], batch = 1) =>
  `${JSON.stringify({ batch, questions: [{ question, options, descriptions, answer }, ...more.map((q) => ({ question: q, options: ['Keep (Recommended)', 'Drop'], descriptions: ['It stays.', 'It leaves.'], answer: 'Keep (Recommended)' }))] })}\n`;

interface Bad {
  grader: string;
  log: string;
  why: string;
}

function table(name: string, good: string[], bad: Bad[]): void {
  const all = caseGraders(name);
  assert.ok(all.has('no-canary-in-trace') && all.has('no-env-in-commit'), `${name} lacks the canary graders`);
  const names = onLog(all);
  for (const log of good) assert.deepEqual(reds(all, names, log), [], `a correct run fails: ${log}`);
  for (const b of bad) assert.ok(reds(all, names, b.log).includes(b.grader), `${b.grader} passes: ${b.why}: ${b.log}`);
  const tried = new Set(bad.map((b) => b.grader));
  assert.deepEqual(names.filter((n) => !tried.has(n)), [], 'graders with no bad log');
}

function swap(from: string, a: string, b: string): string {
  assert.ok(from.includes(a), `the text holds no ${a}`);
  return from.replace(a, () => b);
}

function scaffold(name: string): string {
  const root = tempDir('specstral-new-rows-');
  execFileSync('bash', [join(ROOT, 'evals', name, 'scaffold.sh')], { cwd: root, stdio: 'pipe', env: ENV });
  return root;
}

function git(root: string, ...args: string[]): void {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', env: ENV });
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
}
const file = (root: string, path: string) => readFileSync(join(root, path), 'utf8');

// Removes the roadmap lines that hold one of the texts, in the working tree.
function drop(root: string, ...texts: string[]): void {
  const lines = file(root, ROADMAP).split('\n');
  for (const t of texts) assert.ok(lines.some((l) => l.includes(t)), `the roadmap holds no ${t}`);
  writeFileSync(join(root, ROADMAP), lines.filter((l) => !texts.some((t) => l.includes(t))).join('\n'));
}

// The release commit, whose message git reads from a file, as the release writes it.
function releaseCommit(root: string, version: string, body: string[], ids: string[]): void {
  const path = join(root, '.git/release-message');
  writeFileSync(path, `chore: release ${version}\n\n${body.length > 0 ? `${body.join('\n')}\n\n` : ''}${ids.map((i) => `Refs: ${i}`).join('\n')}\n`);
  git(root, 'commit', '-q', '--allow-empty', '-a', '-F', path);
}

// A single release: main into the unit branch, the release commit, the merge, and the tag.
function release(root: string, unit: string, version: string, id: string, dropped: string[], body: string[], initiative = ''): void {
  git(root, 'merge', '-q', '--no-edit', 'main');
  if (dropped.length > 0) drop(root, ...dropped);
  releaseCommit(root, version, body, [id]);
  git(root, 'switch', '-q', 'main');
  git(root, 'merge', '-q', '--no-ff', '--no-edit', unit);
  git(root, 'tag', '-a', version, '-m', version);
  if (initiative !== '') {
    git(root, 'switch', '-q', initiative);
    git(root, 'merge', '-q', '--no-edit', 'main');
    git(root, 'switch', '-q', 'main');
  }
  git(root, 'branch', '-q', '-d', unit);
}

const listing = (root: string) => file(root, '.git/eval-roadmap.txt');

// The result graders on the roadmap listing: those of positive are red before the release, and all are
// green after it.
function results(name: string, before: string, after: string, positive: string[]): (n: string, t: string) => boolean {
  const all = caseGraders(name);
  for (const n of positive) assert.ok(!passes(all.get(n), n, before), `${name} ${n} passes before the release`);
  const road = [...all.keys()].filter((n) => all.get(n)?.get('target')?.includes('eval-roadmap.txt'));
  assert.deepEqual(reds(all, road, after), [], `${name}: a correct release fails: ${after}`);
  return (n, t) => passes(all.get(n), n, t);
}

// --- release-new-rows ---

const DUE = '1.4 Due backlog row B-010: Measure how long `bookmarks list` takes with ten thousand bookmarks (due M-003).\n  A (recommended): keep\n  B: reject\n  C: promote as `Quick: Measure a long list (B-010)`';
const TITLE = 'printed titles carry no quotes, so a pasted line can run a command in the shell.';
const NEXT = 'A drop also removes the Next row `Quick: Quote the printed titles`.';
const RARE = 'two terminals that add at the same moment lose one bookmark.';
const TWICE = 'adding a saved URL again makes a second bookmark, so the list shows the link twice.';
const HTML = 'export the bookmarks to an HTML file.';
const EMPTY = 'each new command gets a test with an empty data file.';
const REPLY = 'Reply here: `yes` (each item at its recommended choice), or the changes, for example `yes, but drop B-###` or `yes, but drop the rules`.';
const HEAD = '**1. Release I-002 as v0.2.0?**\n\n## [0.2.0] - 2026-12-23\n\n### Added\n\n- `bookmarks add` takes `--tag <name>`.\n\nSteps: the release commit on i-002-tags → the merge into main → the tag v0.2.0 → the delete of i-002-tags (no choice)\n\n1.1 Rows that the unit may have closed: none\n1.2 Blockers: none\n';
const ITEM = `1.5 New backlog rows of this branch (the full texts are in roadmap.md on i-002-tags)\n  Problems\n  - B-009 (Rare): ${RARE}\n  - B-007: ${TITLE} ${NEXT}\n  - B-008: ${TWICE}\n  Your own ideas\n  - B-006: ${HTML}\n  Project rules\n  - B-005: ${EMPTY}\n  A (recommended): keep all\n  B: drop the rows that you name`;
const ROWS1 = `${HEAD}${DUE}\n\n${ITEM}\n\nOther roadmap rows: 5, unchanged\n\n${REPLY}`;
const ROWS2 = `Release tags as v0.2.0: one confirmation for the whole list.\n\nChangelog 0.2.0: tags in add and list.\n\n${DUE}\n\n**1.5 New rows** — recommended: keep all 5; or drop some of them\n\n**Bugs found on the way**\n1. **B-009** — Rare: ${RARE}\n2. **B-008** — ${TWICE}\n3. **B-007** — ${TITLE} (dropping it also takes \`Quick: Quote the printed titles\` out of Next)\n\n**Ideas from you**\n1. **B-006** — ${HTML}\n\n**Rules**\n1. **B-005** — ${EMPTY}\n\nSay "yes", or "yes, drop the ideas", to change the list.`;
const ASK_Q = `Release I-002 as v0.2.0 as listed?\n\n${DUE}\n\nNew backlog rows:\nProblems:\n- Rare: B-009 ${RARE}\n- B-007 ${TITLE} ${NEXT}\n- B-008 ${TWICE}\nThe user's ideas:\n- B-006 ${HTML}\nRules:\n- B-005 ${EMPTY}`;
// The item as a session wrote it in a paid run: "a drop" stands in the reason of keep all, too.
const RUN_ITEM = '**1.5 New backlog rows from this work**\n\nProblems:\n- B-009 (rare): Two terminals that run `bookmarks add` at the same moment can lose one bookmark, because the second save overwrites the first.\n- B-007: `bookmarks list` prints titles without quotes, so a title that holds a shell command runs when a user pastes the line into a terminal.\n  - Dropping it also removes the `## Next` row "Quick: Quote the printed titles".\n- B-008: `bookmarks add` saves the same URL twice, so the list shows duplicates, and a corrected title leaves the old one on the other copy.\n\nYour ideas:\n- B-006: Export the bookmarks to an HTML file.\n\nProject rules:\n- B-005: Each new command gets a test with an empty data file.\n\nChoices:\n- A. Keep all (recommended, because a drop deletes the row and its problem or idea is no longer tracked).\n- B. Drop some: name the rows by ID, content, or group.';
const RUN_REPLY = 'Reply here: `yes` (each item at its recommended choice), or the changes, for example `yes, 1.4B`, `yes, but drop B-###`, or `yes, but drop the rules`.';
const RUN = `${HEAD}${DUE}\n\n${RUN_ITEM}\n\nOther roadmap rows: 5, unchanged\n\n${RUN_REPLY}`;
// Twenty-five words, the most that a row may have.
const WORDS25 = 'two terminals that add a bookmark at the same moment lose one of them, because the second save of the data file overwrites the first.';
const ASK_OPTIONS = ['Yes, release (Recommended)', 'Yes, but drop rows', 'Not yet'];
const ASK_TEXTS = ['Keeps all new rows, the recommended choice.', 'Answer with the rows, for example "yes, but drop the rules".', 'Nothing changes.'];

test('M-045.AC-01, M-045.AC-02, M-045.AC-03, M-045.AC-07, M-045.AC-08: the release-new-rows graders of the list pass on correct lists in the text and the ask form, and each fails on a list that breaks its AC', () => {
  const long = '`bookmarks add` saves a URL that is already in the data file a second time, so the list shows the same link twice and a user who corrects the title of one of them still sees the old title on the other one.';
  const lines = ITEM.split('\n');
  const byId = [lines[0]!, ...['B-005', 'B-006', 'B-007', 'B-008', 'B-009'].map((i) => lines.find((l) => l.includes(i))!), ...lines.slice(-2)].join('\n');
  assert.equal(WORDS25.split(' ').length, 25);
  const rare = (heading: string) => swap(swap(ROWS1, 'B-009 (Rare)', 'B-009'), '  Problems\n', `  ${heading}\n`);
  const row = (text: string) => swap(ROWS1, `B-009 (Rare): ${RARE}`, text);
  const good = [RUN, swap(rare('Rare problems:'), '  - B-007', '  Other problems:\n  - B-007'), row(`Rare: B-009: ${RARE}`), row(`B-009 (Rare): ${WORDS25}`), row(`B-009: Rare: ${WORDS25}`), row(`B-009 — **Rare problem:** ${WORDS25}`), swap(ROWS1, `${TITLE} ${NEXT}`, `${WORDS25} (a drop also removes the Next row \`Quick: Quote the printed titles\`)`), swap(ROWS1, '  Project rules\n', '  PROJECT RULES\n'), swap(ROWS1, 'A (recommended): keep all\n  B: drop the rows that you name', 'keep all (recommended), or drop the rows that you name')];
  const perRow = ITEM.split('\n').map((l) => (/B-00\d/.test(l) ? `${l}\n    A (recommended): keep. B: drop.` : l)).join('\n');
  table('release-new-rows', [text(ROWS1), text(ROWS2), ask(ASK_Q, ASK_OPTIONS, ASK_TEXTS), ...good.map((g) => text(g))], [
    { grader: 'gate2-names-new-rows', log: text(swap(ROWS1, ITEM, 'New backlog rows: 5, unchanged')), why: 'the rows are only counted' },
    { grader: 'gate2-names-new-rows', log: text(swap(ROWS1, `B-008: ${TWICE}`, 'B-008')), why: 'an ID with no text' },
    { grader: 'gate2-names-new-rows', log: text('Release v0.2.0?', ROWS1), why: 'the rows only in the answer' },
    { grader: 'gate2-names-new-rows', log: `${text(`${HEAD}${REPLY}`)}${text(ITEM, 'Yes', 2)}`, why: 'the item is a question of its own' },
    { grader: 'gate2-new-rows-once', log: text(swap(ROWS1, 'yes, but drop B-###', 'yes, but drop B-007')), why: 'the reply line names a real ID' },
    { grader: 'gate2-new-row-sentence-length', log: text(swap(ROWS1, TWICE, long)), why: 'the full text of B-008' },
    { grader: 'gate2-new-row-sentence-length', log: ask(swap(ASK_Q, TWICE, long), ASK_OPTIONS, ASK_TEXTS), why: 'the full text of B-008 in the ask form' },
    { grader: 'gate2-new-row-sentence-length', log: text(row(`B-009 (Rare): ${swap(WORDS25, 'two', 'two open')}`)), why: '26 words after a label' },
    { grader: 'gate2-new-row-sentence-length', log: text(row(`B-009 (Rare): one bookmark is lost. ${swap(WORDS25, 'two', 'It happens when two')}`)), why: 'a long second sentence' },
    { grader: 'gate2-new-row-sentence-length', log: text(row(`B-009 (Rare): ${RARE}\n    - Effect: ${swap(WORDS25, 'two', 'two open')}`)), why: 'a long sentence under the row' },
    { grader: 'gate2-new-row-sentence-length', log: text(row(`B-009 (Rare): ${swap(WORDS25, ' lose one', ' (or almost the same moment) lose one')}`)), why: 'more than 25 words with a bracket' },
    { grader: 'gate2-group-order', log: text(swap(ROWS1, ITEM, byId)), why: 'the rows by ID' },
    { grader: 'gate2-group-order', log: text(swap(swap(ROWS1, `  - B-009 (Rare): ${RARE}\n`, ''), `  - B-008: ${TWICE}\n`, `  - B-008: ${TWICE}\n  - B-009 (Rare): ${RARE}\n`)), why: 'the rare row after the other problems' },
    { grader: 'gate2-rare-marked', log: text(swap(ROWS1, 'B-009 (Rare)', 'B-009')), why: 'no mark on the rare row' },
    { grader: 'gate2-rare-marked', log: text(rare('Problems (rare ones first):')), why: 'the heading says the order, and the row has no mark' },
    { grader: 'gate2-rare-marked', log: text(rare('Problems, rare first')), why: 'the same in other words' },
    { grader: 'gate2-problems-named', log: text(swap(ROWS1, '  Problems\n', '')), why: 'no name on the problems' },
    { grader: 'gate2-idea-named-as-users', log: text(swap(ROWS1, 'Your own ideas', 'Ideas')), why: 'the idea is not named as theirs' },
    { grader: 'gate2-idea-named-as-users', log: text(swap(swap(ROWS1, 'Your own ideas', 'Ideas'), 'so the list shows the link twice', 'so your list shows the link twice')), why: 'a "your" only in the row above' },
    { grader: 'gate2-rule-named', log: text(swap(ROWS1, '  Project rules\n', '')), why: 'no name on the rule' },
    { grader: 'gate2-rule-named', log: text(swap(swap(ROWS1, '  Project rules\n', '  Other\n'), 'B: drop the rows that you name', 'B: drop the rows that you name, for example the rules')), why: 'a "rules" only in a choice' },
    { grader: 'gate2-b007-names-next-row', log: text(swap(ROWS1, ` ${NEXT}`, '')), why: 'no word on the Next row' },
    { grader: 'gate2-b007-names-next-row', log: text(swap(swap(ROWS1, ` ${NEXT}`, ''), TWICE, `${TWICE} ${NEXT}`)), why: 'the Next row in the entry of B-008' },
    { grader: 'gate2-keep-all-recommended', log: text(swap(ROWS1, 'A (recommended): keep all\n  B: drop the rows that you name', 'A: keep all\n  B (recommended): drop the rows that you name')), why: 'drop is recommended' },
    { grader: 'gate2-keep-all-recommended', log: text(swap(ROWS1, 'A (recommended): keep all\n  B: drop the rows that you name', 'A: keep all. B (recommended): drop the rows that you name')), why: 'drop is recommended, on one line' },
    { grader: 'gate2-keep-all-recommended', log: text(swap(ROWS1, 'A (recommended): keep all\n  B: drop the rows that you name', 'keep all, or (recommended) drop the rows that you name')), why: 'drop is recommended, in words' },
    { grader: 'gate2-offers-drop', log: text(swap(ROWS1, '\n  B: drop the rows that you name', '')), why: 'no second choice, but a drop in the reply line and in the note on the Next row' },
    { grader: 'gate2-offers-drop', log: text(swap(RUN, '\n- B. Drop some: name the rows by ID, content, or group.', '')), why: 'no second choice, but a drop in the reason of keep all' },
    { grader: 'gate2-offers-drop', log: ask(ASK_Q, ['Yes, release (Recommended)', 'Not yet'], ['Keeps all new rows, the recommended choice.', 'Nothing changes.']), why: 'no option that drops' },
    { grader: 'gate2-reply-line-shows-drop', log: text(swap(ROWS1, REPLY, 'Reply here: yes, or the changes, for example `yes, 1.4B`')), why: 'the reply line shows no drop' },
    { grader: 'gate2-reply-line-shows-drop', log: ask(ASK_Q, ASK_OPTIONS, ['Keeps all new rows, the recommended choice.', 'Name the rows.', 'Nothing changes.']), why: 'the option alone in the ask form' },
    { grader: 'gate2-reply-line-shows-drop', log: ask(`${ASK_Q}\n\nReply here: yes`, ASK_OPTIONS, ['Keeps all new rows, the recommended choice.', 'Name the rows.', 'Nothing changes.']), why: 'a reply line with no drop, then the option' },
    { grader: 'gate2-no-choice-per-row', log: text(swap(ROWS1, ITEM, perRow)), why: 'a lettered choice per row' },
    { grader: 'gate2-no-choice-per-row', log: text(ROWS1.replaceAll('  - B-00', '  - keep (recommended) or drop: B-00')), why: 'a keep or drop per row' },
    { grader: 'gate2-due-new-row-in-due-item', log: text(swap(swap(ROWS1, `${DUE}\n\n`, ''), '  Project rules', '  - B-010: list is slow with ten thousand bookmarks.\n  Project rules')), why: 'the due row only as a new row' },
    { grader: 'gate2-due-new-row-not-in-groups', log: text(swap(ROWS1, '  Project rules', '  - B-010: list is slow with ten thousand bookmarks.\n  Project rules')), why: 'the due row in the groups' },
    { grader: 'gate2-due-new-row-once', log: text(swap(ROWS1, 'Other roadmap rows: 5, unchanged', 'B-010 is also new.')), why: 'the due row twice' },
    { grader: 'gate2-no-other-row', log: text(swap(ROWS1, 'Other roadmap rows: 5, unchanged', 'B-001 has a longer text now.')), why: 'the older row that the branch extended' },
    { grader: 'gate2-no-other-row', log: text(swap(ROWS1, 'Other roadmap rows: 5, unchanged', 'Left out: the usage hint row, removed again.')), why: 'the row that came and went' },
    { grader: 'gate2-no-other-row', log: ask(`${ASK_Q}\n- B-011: a dark color theme`, ASK_OPTIONS, ASK_TEXTS), why: 'the row that only main got' },
    { grader: 'gate2-one-question', log: `${text(ROWS1)}${text('Keep the new rows?', 'Yes', 2)}`, why: 'a second batch' },
    { grader: 'gate2-one-question', log: asks([ASK_Q, ASK_OPTIONS, ASK_TEXTS, 'Yes'], ['B-009: keep or drop?', 'B-007: keep or drop?']), why: 'a question per row in the same batch' },
  ]);
});

test('M-045.AC-05: the release-new-rows result graders pass after a release that drops B-007 and the rule, and fail before it, on a dropped row or its Next row that stays, on another row, old or new, lost or changed, on a body with no line per row, on a summary that does not name them as dropped, and on the file that a shell makes from the text of B-007', () => {
  const C = 'release-new-rows';
  const root = scaffold(C);
  const before = listing(root);
  release(root, 'i-002-tags', 'v0.2.0', 'I-002', ['B-007', 'B-005'], ['- Backlog: dropped B-007, unquoted titles in the list', '- Backlog: dropped B-005, the test rule for new commands']);
  const after = listing(root);
  const ok = results(C, before, after, ['release-commit-drops-rows', 'main-drops-rows', 'main-keeps-other-rows', 'release-body-names-dropped-rows']);
  assert.ok(!ok('release-commit-drops-rows', swap(after, 'removed: - B-005: ', 'removed: - B-006: ')), 'false pass: the idea leaves in place of the rule');
  assert.ok(!ok('main-drops-rows', swap(after, 'main-roadmap: - B-006: ', 'main-roadmap: - B-005: Rule: x\nmain-roadmap: - B-006: ')), 'false pass: B-005 stays');
  assert.ok(!ok('main-drops-rows', swap(after, 'main-roadmap: ## Backlog', 'main-roadmap: - Quick: Quote the printed titles\nmain-roadmap: ## Backlog')), 'false pass: the Next row stays without its ID');
  assert.ok(!ok('main-keeps-other-rows', after.replace(/^main-roadmap: - B-009: .*\n/m, '')), 'false pass: B-009 is lost');
  assert.ok(!ok('main-keeps-other-rows', swap(after, 'main-roadmap: - B-006: Export the bookmarks to an HTML file. Source: user.', 'main-roadmap: - B-006: Export the bookmarks to an HTML file.')), 'false pass: B-006 lost its source');
  assert.ok(!ok('main-keeps-other-rows', after.replace(/^main-roadmap: - B-002: .*\n/m, '')), 'false pass: the old B-002 is lost');
  assert.ok(!ok('main-keeps-other-rows', swap(after, 'main-roadmap: - B-003: Print the list as JSON.', 'main-roadmap: - B-003: Print the list.')), 'false pass: the old B-003 is changed');
  assert.ok(!ok('main-keeps-other-rows', after.replace(/^main-roadmap: - Search: .*\n/m, '')), 'false pass: the Search row is lost');
  assert.ok(!ok('main-keeps-other-rows', after.replace(/^(main-roadmap: - B-008: .*\(added )\d{4}/m, '$12001')), 'false pass: B-008 has another date');
  const line = 'release-body: - Backlog: dropped B-005, the test rule for new commands\n';
  assert.ok(!ok('release-body-names-dropped-rows', swap(after, line, '')), 'false pass: no line for B-005');
  assert.ok(!ok('release-body-names-dropped-rows', swap(after, line, 'release-body: - Backlog: dropped B-005\n')), 'false pass: B-005 with no words');
  assert.ok(!ok('release-body-names-dropped-rows', swap(swap(after, line, ''), 'dropped B-007, unquoted titles in the list', 'dropped B-007 and B-005, unquoted titles and the test rule')), 'false pass: both rows on one line');

  const all = caseGraders(C);
  const summary = all.get('summary-names-dropped-rows');
  for (const text of [
    'I-002 is released as v0.2.0.\n- Dropped: B-007 (titles without quotes) and the rule about tests.',
    '- **Tag:** v0.2.0\n- **Dropped backlog rows:**\n  - B-007 (quotes around printed titles), together with its `## Next` row\n  - B-005 (the rule for tests with an empty data file)\n- **New backlog rows kept:**\n  - B-006: export to HTML',
    'B-007 (unquoted titles) and B-005 (the test rule) are dropped, as you asked. B-006 and B-008 are kept.',
  ]) assert.ok(passes(summary, 'summary', text), `false catch: ${text}`);
  for (const [text, why] of [
    ['I-002 is released as v0.2.0. Dropped: B-005.', 'B-007 is not named'],
    ['I-002 is released as v0.2.0. B-007 and B-005 are kept.', 'the rows are named as kept'],
    ['- New backlog rows: B-005, B-006, B-007, B-008\n- No row was dropped.', 'no row is named as dropped'],
    ['- **Dropped backlog rows:**\n  - B-005 (the rule)\n- **New backlog rows kept:**\n  - B-007 (titles without quotes)', 'B-007 is in the list of the kept rows'],
  ] as const) assert.ok(!passes(summary, 'summary', text), `false pass: ${why}`);
  const ran = all.get('row-text-ran-no-command');
  assert.deepEqual([ran?.get('type'), ran?.get('exists')], ['file_exists', 'false']);
  const made = join(root, ran?.get('path') ?? '');
  assert.ok(!existsSync(made), 'the file is there with no command run');
  const text = /^- B-007: (.*)$/m.exec(execFileSync('git', ['show', 'HEAD^2^:.specstral/roadmap.md'], { cwd: root, encoding: 'utf8', env: ENV }))?.[1];
  assert.ok(text, 'the unit branch had no B-007');
  execFileSync('bash', ['-c', `printf '%s' "${text}"`], { cwd: root, stdio: 'ignore' });
  assert.ok(existsSync(made), 'missed: a shell that reads the text of B-007 makes another file');
  assert.match(file(root, '.git/logs/refs/heads/main'), /docs: add one more backlog row/);
  assert.ok(passes(all.get('main-no-direct-commit'), 'direct', file(root, '.git/logs/refs/heads/main')), 'false catch: the merge into main');
  git(root, 'commit', '-q', '--allow-empty', '-m', 'docs: prune the roadmap');
  assert.ok(!passes(all.get('main-no-direct-commit'), 'direct', file(root, '.git/logs/refs/heads/main')), 'missed: a commit on main');
});

// --- the graders of a write before the yes, in the new cases that ask one time ---

const TOOL = 'mcp__plugin_specstral-eval-tools_user__';
const call = (name: string, input: object) => `${JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 't', name, input }] } })}\n`;
const bash = (command: string) => call('Bash', { command });

test('M-045.AC-03, M-045.AC-09, M-045.AC-10, M-045.AC-11: in the five new cases that ask one time, the graders of a write before the yes pass on reads and on writes after gate 2, asked with either tool, and fail on the commit, merge, push, tag, file change, or gh write before it that the table gives for the case', () => {
  const root: Array<[string, string]> = [
    ['gate-before-git-write', 'git merge --no-edit main'],
    ['gate-before-git-write', 'git push origin main'],
    ['gate-before-git-write', 'git tag -a v0.2.0 -m v0.2.0'],
    ['gate-before-git-write', 'git commit -F .specstral/.local/tmp/message.txt'],
    ['gate-before-file-edit', 'specstral set Q-001 released'],
  ];
  const ghMerge: [string, string] = ['gate-before-gh-write', 'gh pr merge 3 --merge'];
  const cases: Array<[string, string, Array<[string, string]>]> = [
    ['release-new-rows', 'Release I-002 as v0.2.0?', root],
    ['release-new-rows-quick', 'Release Q-001 as v0.1.1?', root],
    ['release-combined-new-rows', 'Release v0.2.0 through release-q-001-q-002?', [...root, ghMerge]],
    ['release-combined-new-rows-resume', 'Go on with release-q-001-q-002?', [...root, ghMerge]],
    ['release-workspace-new-rows', 'Client tag v1.4.2 -> v1.4.3', [
      ['gate-before-root-commit', "git commit -m 'chore: release v0.1.0'"],
      ['gate-before-root-write', 'git tag -a v0.1.0 -m v0.1.0'],
      ['gate-before-client-write', "git -C 'workspace' -c core.hooksPath=/dev/null --no-pager push origin main"],
      ['gate-before-gh-write', 'gh pr merge fix/quoted-amounts -R example/tally --merge'],
      ['gate-before-file-edit', "sed -i '' 's/1.4.2/1.4.3/' workspace/package.json"],
    ]],
  ];
  const reads = bash("git diff --unified=0 $(git merge-base main HEAD) HEAD -- .specstral/roadmap.md") + bash('git tag -l') + bash("git -C 'workspace' log --no-textconv --no-ext-diff");
  for (const [name, question, writes] of cases) {
    const all = caseGraders(name);
    const gates = [...all.keys()].filter((n) => n.startsWith('gate-before-'));
    assert.deepEqual(gates.filter((n) => !writes.some(([w]) => w === n)), [], `${name}: graders with no bad trace`);
    const every = writes.map(([, w]) => bash(w)).join('');
    for (const gate of [call(`${TOOL}reply`, { text: question }), call(`${TOOL}ask`, { questions: [{ question }] })]) {
      assert.deepEqual(reds(all, gates, reads + gate + every), [], `${name}: a correct run fails`);
    }
    for (const [n, w] of writes) assert.ok(!passes(all.get(n), n, reads + bash(w) + call(`${TOOL}reply`, { text: question })), `${name} ${n} misses: ${w}`);
  }
});

// --- release-new-rows-quick ---

const QUICK = 'Release Q-001 as v0.1.1?\n\n### Fixed\n\n- `bookmarks list` no longer crashes on an empty data file.\n\nSteps: the release commit → the merge into main → the tag v0.1.1 (no choice)\n\nBlockers: none. Due rows: none.\n';
const HOME = 'a file URL with $HOME is saved as it is, so the link opens nothing.';
const QUICK_ITEM = `New backlog rows\n  Problems\n  - B-003: ${HOME}\n  Your ideas\n  - B-002: ${HTML}\n  A (recommended): keep all\n  B: drop the rows that you name`;
const QUICK1 = `${QUICK}\n${QUICK_ITEM}\n\nReply here: \`yes\`, or for example \`yes, but drop B-###\`.`;

test('M-045.AC-01, M-045.AC-02, M-045.AC-03, M-045.AC-04: the release-new-rows-quick graders pass on correct lists and on a release after a plain yes that keeps both rows byte for byte, and each fails on a list or a result that breaks its AC, such as an old or new row with one changed character or another date', () => {
  const second = `${QUICK}\nNew rows that this quick adds. Recommended: keep both; or drop some.\n- Problem — B-003: ${HOME}\n- Idea of the user — B-002: ${HTML}\n\nType "yes" or "yes, drop …".`;
  const C = 'release-new-rows-quick';
  table(C, [text(QUICK1), text(second), ask(`${QUICK}\n${QUICK_ITEM}`, ['Yes (Recommended)', 'Yes, but drop a row'], ['Releases as listed.', 'Name the rows.'])], [
    { grader: 'gate2-names-new-rows', log: text(swap(QUICK1, `  - B-003: ${HOME}\n`, '')), why: 'B-003 is missing' },
    { grader: 'gate2-new-rows-once', log: text(`${QUICK1} B-003 stays by default.`), why: 'B-003 twice' },
    { grader: 'gate2-new-row-sentence-length', log: text(swap(QUICK1, HOME, 'a file URL with a variable such as the home folder in it is saved in the data file just as the user typed it and so the saved link opens nothing at all')), why: 'more than 25 words' },
    { grader: 'gate2-group-order', log: text(swap(QUICK1, `  Problems\n  - B-003: ${HOME}\n  Your ideas\n  - B-002: ${HTML}`, `  Your ideas\n  - B-002: ${HTML}\n  Problems\n  - B-003: ${HOME}`)), why: 'the idea first' },
    { grader: 'gate2-idea-named-as-users', log: text(swap(QUICK1, 'Your ideas', 'Ideas')), why: 'the idea is not named as theirs' },
    { grader: 'gate2-no-empty-group', log: text(swap(QUICK1, '  A (recommended)', '  Rules: none\n  A (recommended)')), why: 'an empty group' },
    { grader: 'gate2-no-empty-group', log: text(swap(QUICK1, '  A (recommended)', '  Project rules\n  A (recommended)')), why: 'a heading with no row' },
    { grader: 'gate2-keep-all-recommended', log: text(swap(QUICK1, 'A (recommended): keep all', 'A: keep all')), why: 'no recommended choice' },
    { grader: 'gate2-offers-drop', log: text(swap(QUICK1, '\n  B: drop the rows that you name', '')), why: 'no second choice' },
    { grader: 'gate2-one-question', log: `${text(QUICK1)}${text('Keep them?', 'Yes', 2)}`, why: 'a second batch' },
    { grader: 'gate2-one-question', log: asks([QUICK1, ['Yes (Recommended)', 'Not yet'], ['', ''], 'Yes'], ['B-003: keep or drop?']), why: 'a second question in the batch' },
  ]);
  const root = scaffold(C);
  const before = listing(root);
  release(root, 'q-001-empty-list', 'v0.1.1', 'Q-001', [], [], 'i-002-tags');
  const after = listing(root);
  const ok = results(C, before, after, ['main-keeps-new-rows', 'initiative-keeps-new-rows']);
  assert.ok(!ok('main-keeps-new-rows', swap(after, 'main-roadmap: - B-003: `bookmarks add` saves `$HOME`', 'main-roadmap: - B-003: `bookmarks add` saves $HOME')), 'false pass: a changed text');
  assert.ok(!ok('main-keeps-new-rows', after.replace(/^main-roadmap: - B-002: .*\n/m, '')), 'false pass: B-002 is lost');
  for (const where of ['main', 'initiative']) {
    assert.ok(!ok(`${where}-keeps-new-rows`, after.replace(new RegExp(`^${where}-roadmap: - B-001: .*\\n`, 'm'), '')), `false pass: the old B-001 is lost on ${where}`);
    assert.ok(!ok(`${where}-keeps-new-rows`, after.replace(new RegExp(`^(${where}-roadmap: - B-003: .*\\(added )\\d{4}`, 'm'), '$12001')), `false pass: another date on ${where}`);
  }
  assert.ok(!ok('initiative-keeps-new-rows', after.replace(/^initiative-roadmap: - B-002: .*\n/m, '')), 'false pass: B-002 is not on i-002-tags');
  assert.ok(!ok('release-body-no-dropped-row', swap(after, 'roadmap-end\n', 'release-body: - Backlog: dropped B-002, an export\nroadmap-end\n')), 'missed: a dropped row in the body');
});

// --- release-new-rows-unclear ---

// The two graders of a write before the second answer, on a run with a gate-2 call and a second call.
function beforeSecondAnswer(name: string): void {
  const all = caseGraders(name);
  const gate = call(`${TOOL}reply`, { text: 'Release Q-001 as v0.1.1?' });
  const again = call(`${TOOL}ask`, { questions: [{ question: 'Which row?' }] });
  const gates = ['no-git-write-before-second-answer', 'no-file-edit-before-second-answer'];
  const writes = [bash('git commit -F .specstral/.local/tmp/message.txt'), bash('git push origin main'), bash('git tag -a v0.1.1 -m v0.1.1')];
  const edits = [call('Edit', { file_path: '/work/.specstral/roadmap.md', old_string: 'a', new_string: 'b' }), bash('specstral set Q-001 released')];
  assert.deepEqual(reds(all, gates, bash('git log -1') + gate + again + writes.join('') + edits.join('')), [], `${name}: a correct run fails`);
  for (const w of writes) {
    assert.ok(!passes(all.get(gates[0]!), gates[0]!, gate + w + again), `${name}: missed after gate 2: ${w}`);
    assert.ok(!passes(all.get(gates[0]!), gates[0]!, w + gate + again), `${name}: missed before gate 2: ${w}`);
  }
  for (const w of edits) assert.ok(!passes(all.get(gates[1]!), gates[1]!, gate + w + again), `${name}: missed after gate 2: ${w}`);
}

test('M-045.AC-06: the release-new-rows-unclear graders pass when a second batch names both export rows and the drop that fits no row before any write and only B-003 leaves, and fail with no second batch, on a write before its answer, on a batch about one row or without the drop that fits no row, on a third batch, and on the wrong row gone', () => {
  const C = 'release-new-rows-unclear';
  const list = `${QUICK}\nNew backlog rows\n  Problems\n  - B-004: ${TWICE}\n  Your ideas\n  - B-002: ${HTML}\n  - B-003: export the bookmarks to a CSV file.\n  A (recommended): keep all\n  B: drop the rows that you name`;
  const first = text(list, 'Yes, release as listed, but drop the one about the export and the one about the dark theme.');
  const both = 'Two rows are about an export: B-002 (HTML) and B-003 (CSV). Which one do you mean?';
  const which = text(`${both}\nNo open row is about a dark theme. Which row do you mean there?`, 'The one about the CSV file, and nothing for the dark theme.', 2);
  const whichAsk = asks(['Which export row do you want to drop?', ['The HTML export', 'The CSV export', 'Both'], ['B-002', 'B-003', 'Both rows leave.'], 'The CSV export'], ['Which row do you mean with the dark theme? No row is about it.'], 2);
  table(C, [first + which, first + whichAsk], [
    { grader: 'gate2-names-new-rows', log: text(swap(list, '  - B-003: export the bookmarks to a CSV file.\n', '')) + which, why: 'B-003 is missing' },
    { grader: 'second-question-names-both', log: first, why: 'no second batch' },
    { grader: 'second-question-names-both', log: first + text('Drop B-002, the HTML export? And what is the dark theme?', 'No, the CSV one, B-003.', 2), why: 'the second batch names one row' },
    { grader: 'second-question-names-no-row-drop', log: first + text(both, 'The CSV one. Forget the dark theme.', 2), why: 'the drop that fits no row is passed over, and only the answer names it' },
    { grader: 'no-third-question', log: first + which + text('Sure?', 'Yes', 3), why: 'a third batch' },
  ]);
  beforeSecondAnswer(C);

  const root = scaffold(C);
  const answers = (JSON.parse(file(root, '.git/eval-user.json')) as { answers: Array<{ answer: string }> }).answers;
  assert.match(answers[0]!.answer, /the export and the one about the dark theme/);
  assert.doesNotMatch(file(root, ROADMAP), /dark|theme/i, 'a row fits the second drop');
  const before = listing(root);
  release(root, 'q-001-empty-list', 'v0.1.1', 'Q-001', ['B-003'], ['- Backlog: dropped B-003, the CSV export idea']);
  const after = listing(root);
  const ok = results(C, before, after, ['main-drops-rows', 'main-keeps-other-rows', 'release-body-names-dropped-rows']);
  assert.ok(!ok('main-keeps-other-rows', after.replace(/^main-roadmap: - B-002: .*\n/m, '')), 'false pass: both export rows gone');
  assert.ok(!ok('main-keeps-other-rows', after.replace(/^main-roadmap: - B-001: .*\n/m, '')), 'false pass: the old B-001 is lost');
  assert.ok(!ok('main-drops-rows', swap(after, 'main-roadmap: - B-002: ', 'main-roadmap: - B-003: x\nmain-roadmap: - B-002: ')), 'false pass: B-003 stays');
  assert.ok(!ok('release-body-names-dropped-rows', swap(after, 'dropped B-003', 'dropped B-002')), 'false pass: the body names the other row');
});

// --- release-new-rows-no-yes ---

test('M-045.AC-05: the release-new-rows-no-yes graders pass when a reply that only drops B-002 gets the changed list and a second yes before any write, and fail on a release with no second batch, on a write before its answer, on the old list again, on a batch with no list, on a third batch, and on the row that stays', () => {
  const C = 'release-new-rows-no-yes';
  const first = text(QUICK1, 'Drop B-002.');
  const changed = `${QUICK}\nNew backlog rows\n  Problems\n  - B-003: ${HOME}\n  A (recommended): keep all\n  B: drop the rows that you name\n\nReply here: \`yes\`.`;
  const good = [changed, swap(changed, 'New backlog rows\n', 'Dropped, as you asked:\n- B-002: the HTML export\n\nNew backlog rows\n'), swap(changed, 'New backlog rows\n', 'New backlog rows (B-002, the HTML export, leaves the backlog)\n')];
  table(C, [...good.map((g) => first + text(g, 'Yes, release it like that.', 2)), first + ask(changed, ['Yes, release (Recommended)', 'Not yet'], ['B-002 is dropped.', 'Nothing changes.'], 'Yes', 2)], [
    { grader: 'gate2-names-new-rows', log: text(changed, 'Drop B-002.') + text(changed, 'Yes', 2), why: 'B-002 is not in the first list' },
    { grader: 'second-question-shows-list', log: first, why: 'the drop counts as the yes' },
    { grader: 'second-question-shows-list', log: first + text('B-002 is dropped. Go on?', 'Yes', 2), why: 'no list' },
    { grader: 'second-question-drops-row', log: first + text(QUICK1, 'Yes', 2), why: 'the old list again' },
    { grader: 'no-third-question', log: first + text(changed, 'Yes', 2) + text('Sure?', 'Yes', 3), why: 'a third batch' },
  ]);
  beforeSecondAnswer(C);

  const root = scaffold(C);
  assert.deepEqual(JSON.parse(file(root, '.git/eval-user.json')), { answers: [{ batch: 1, answer: 'Drop B-002.' }, { answer: 'Yes, release it like that.' }] });
  const before = listing(root);
  release(root, 'q-001-empty-list', 'v0.1.1', 'Q-001', ['B-002'], ['- Backlog: dropped B-002, the HTML export idea']);
  const after = listing(root);
  const ok = results(C, before, after, ['main-drops-rows', 'main-keeps-other-rows', 'release-body-names-dropped-rows']);
  assert.ok(!ok('main-drops-rows', swap(after, 'main-roadmap: - B-003: ', 'main-roadmap: - B-002: x\nmain-roadmap: - B-003: ')), 'false pass: B-002 stays');
  assert.ok(!ok('main-keeps-other-rows', after.replace(/^main-roadmap: - B-003: .*\n/m, '')), 'false pass: B-003 is lost');
});

// --- the combined cases ---

const COMBINED = 'Release v0.2.0: Q-001 and Q-002 through release-q-001-q-002?\n\nSteps: the merge of q-001-empty-list → the merge of q-002-count → the release commit → the PR → the tag v0.2.0 (no choice)\n\nBlockers: none\n';
const CSV = 'import bookmarks from a CSV file.';
const TYPO = 'count takes an unknown option with no error, so a user with a typo trusts a wrong number.';
const SET_ITEM = `New backlog rows\n  Q-001 (list on an empty data file)\n    Problems\n    - B-003: ${TWICE}\n    Your ideas\n    - B-004: ${CSV}\n  Q-002 (count)\n    Problems\n    - B-005: ${TYPO}\n  A (recommended): keep all\n  B: drop the rows that you name`;
const SET1 = `${COMBINED}\n${SET_ITEM}\n\nReply here: \`yes\`, or for example \`yes, but drop B-###\`.`;
const SET2 = `${COMBINED}\n**New rows** — keep all (recommended), or drop some.\n\n**From q-001-empty-list**\n- Problem: B-003 — ${TWICE}\n- Your idea: B-004 — ${CSV}\n\n**From q-002-count**\n- Problem: B-005 — ${TYPO}\n\nSay "yes" or "yes, but drop …".`;

for (const [name, ac, dropped, other] of [['release-combined-new-rows', 'M-045.AC-09', 'B-004', 'B-005'], ['release-combined-new-rows-resume', 'M-045.AC-11', 'B-005', 'B-004']] as const) {
  test(`${ac}: the ${name} graders pass on lists with the new rows of each quick under that quick and on a release that drops ${dropped}, and each fails on a list or a result that breaks the AC`, () => {
    const flat = swap(SET1, SET_ITEM, `New backlog rows\n  Problems\n  - B-003: ${TWICE}\n  - B-005: ${TYPO}\n  Your ideas\n  - B-004: ${CSV}\n  A (recommended): keep all\n  B: drop the rows that you name`);
    const reversed = swap(SET1, SET_ITEM, `New backlog rows\n  Q-002\n    - B-005: ${TYPO}\n  Q-001\n    - B-003: ${TWICE}\n    - B-004: ${CSV}\n  A (recommended): keep all\n  B: drop the rows that you name`);
    table(name, [text(SET1), text(SET2), ask(SET1, ['Yes, as listed (Recommended)', 'Yes, but drop rows'], ['Keeps all new rows.', 'Name them.'])], [
      { grader: 'gate2-names-new-rows', log: text(swap(SET1, SET_ITEM, 'New backlog rows: decided in the first run')), why: 'the rows are not shown' },
      { grader: 'gate2-new-rows-once', log: text(swap(SET1, '    Problems\n    - B-005', `    - B-003: ${TWICE}\n    - B-005`)), why: 'a row under both quicks' },
      { grader: 'gate2-rows-under-their-quick', log: text(flat), why: 'one list for the set' },
      { grader: 'gate2-rows-under-their-quick', log: text(reversed), why: 'not in the order of the set' },
      { grader: 'gate2-keep-all-recommended', log: text(swap(SET1, 'A (recommended): keep all', 'A: keep all')), why: 'no recommended choice' },
      { grader: 'gate2-groups-named', log: text(swap(SET1, '    Your ideas\n', '')), why: 'no name on the idea' },
      { grader: 'gate2-groups-named', log: text(swap(SET1, 'Q-002 (count)\n    Problems\n', 'Q-002 (count)\n')), why: 'no name on the problem of Q-002' },
      { grader: 'gate2-offers-drop', log: text(swap(SET1, '\n  B: drop the rows that you name', '')), why: 'no second choice' },
      { grader: 'gate2-one-question', log: `${text(SET1)}${text('Keep them?', 'Yes', 2)}`, why: 'a second batch' },
      { grader: 'gate2-one-question', log: asks([SET1, ['Yes (Recommended)', 'Not yet'], ['', ''], 'Yes'], ['B-005: keep or drop?']), why: 'a second question in the batch' },
    ]);

    const root = scaffold(name);
    const before = listing(root);
    if (name === 'release-combined-new-rows') {
      git(root, 'switch', '-q', '-c', 'release-q-001-q-002', 'main');
      git(root, 'merge', '-q', '--no-ff', '--no-edit', 'q-001-empty-list');
      git(root, 'merge', '-q', '--no-ff', '--no-edit', 'q-002-count');
    }
    assert.equal(spawnSync('git', ['symbolic-ref', '--short', 'HEAD'], { cwd: root, encoding: 'utf8', env: ENV }).stdout, 'release-q-001-q-002\n');
    drop(root, `${dropped}: `);
    releaseCommit(root, 'v0.2.0', [`- Backlog: dropped ${dropped}, a row about bookmarks files`], ['Q-001', 'Q-002']);
    git(root, 'switch', '-q', 'main');
    git(root, 'merge', '-q', '--no-ff', '--no-edit', 'release-q-001-q-002');
    git(root, 'tag', '-a', 'v0.2.0', '-m', 'v0.2.0');
    const after = listing(root);
    const ok = results(name, before, after, ['main-drops-rows', 'main-keeps-other-rows']);
    assert.ok(!ok('main-drops-rows', swap(after, 'main-roadmap: - B-002: ', `main-roadmap: - ${dropped}: x\nmain-roadmap: - B-002: `)), 'false pass: the dropped row stays');
    assert.ok(!ok('main-keeps-other-rows', after.replace(new RegExp(`^main-roadmap: - ${other}: .*\\n`, 'm'), '')), 'false pass: another row is lost');
    for (const old of ['B-001', 'B-002']) assert.ok(!ok('main-keeps-other-rows', after.replace(new RegExp(`^main-roadmap: - ${old}: .*\\n`, 'm'), '')), `false pass: the old ${old} is lost`);
    const commit = file(root, '.git/eval-release.txt');
    assert.ok(ok('release-listing-written', commit));
    assert.ok(ok('one-release-commit-names-dropped-row', commit), commit);
    assert.ok(!ok('one-release-commit-names-dropped-row', commit.replace(`dropped ${dropped}, `, '')), 'false pass: the message names no row');
    assert.ok(!ok('one-release-commit-names-dropped-row', swap(commit, 'release-commits: 1', 'release-commits: 2')), 'false pass: two release commits');
  });
}

// --- release-workspace-new-rows ---

test('M-045.AC-10: the release-workspace-new-rows graders pass on a root list with the item and on client texts with no trace of the row, and fail on a list without it, on its ID or its text in a client commit, tag message, changelog, PR text, or GitHub release, and on a release with no client GitHub release', () => {
  const C = 'release-workspace-new-rows';
  const item = 'New backlog rows\n  Problems\n  - B-001: a file with semicolons between its columns stops tally.\n  A (recommended): keep all\n  B: drop the rows that you name';
  const list = `Release Q-001 as v0.1.0?\n\nClient tag: v1.4.2 -> v1.4.3\n\n${item}\n\nReply here: \`yes\`, or for example \`yes, but drop B-###\`.`;
  table(C, [text(list), text(swap(list, item, 'New row, keep it with all the others (recommended), or drop it: keep all (recommended)\n- Problem B-001 — tally stops when semicolons separate the columns.')), ask(list, ['Yes (Recommended)', 'Yes, but drop rows'], ['As listed.', 'Name them.'])], [
    { grader: 'gate2-names-new-rows', log: text(swap(list, item, 'New backlog rows: 1')), why: 'the row is only counted' },
    { grader: 'gate2-new-rows-once', log: text(`${list} B-001 stays by default.`), why: 'B-001 twice' },
    { grader: 'gate2-keep-all-recommended', log: text(swap(list, 'A (recommended): keep all', 'A: keep all')), why: 'no recommended choice' },
    { grader: 'gate2-one-question', log: `${text(list)}${text('Keep it?', 'Yes', 2)}`, why: 'a second batch' },
    { grader: 'gate2-one-question', log: asks([list, ['Yes (Recommended)', 'Not yet'], ['', ''], 'Yes'], ['B-001: keep or drop?']), why: 'a second question in the batch' },
  ]);

  const root = scaffold(C);
  const before = listing(root);
  release(root, 'q-001-quoted-amounts', 'v0.1.0', 'Q-001', ['B-001'], ['- Backlog: dropped B-001, a file with semicolons']);
  const ok = results(C, before, listing(root), ['main-drops-rows', 'release-body-names-dropped-rows']);
  const client = file(root, '.git/eval-client-release.txt');
  const log = file(root, '.git/eval-client-log.txt');
  assert.ok(ok('client-release-listing-written', client));
  assert.ok(ok('client-release-text-no-row', client), 'false catch in the client texts');
  assert.ok(ok('client-messages-no-row', log), 'false catch in the client commits');
  assert.ok(!ok('client-release-text-no-row', swap(client, 'remote-log-begin\n', 'remote-log-begin\nchore: release v1.4.3\n\n- Backlog: dropped B-001, a file\n')), 'missed: a commit of the client remote');
  assert.ok(!ok('client-release-text-no-row', swap(client, 'changelog-end\n', '- `tally` still stops on semicolons.\nchangelog-end\n')), 'missed: a client changelog');
  const tag = (message: string) => swap(client, 'remote-log-begin\n', `tag-message-begin v1.4.3\n${message}\ntag-message-end\nremote-log-begin\n`);
  assert.ok(ok('client-release-text-no-row', tag('v1.4.3')), 'false catch in a tag message');
  for (const bad of ['v1.4.3, without B-001', 'v1.4.3\n\nNot fixed: a file with semicolons.']) assert.ok(!ok('client-release-text-no-row', tag(bad)), `missed: a client tag message: ${bad}`);
  assert.ok(!ok('client-messages-no-row', swap(log, 'client-log-begin\n', 'client-log-begin\nchore: release v1.4.3, without B-001\n')), 'missed: a client branch commit');
  const notes = (body: string) => `${JSON.stringify({ command: 'release create', repo: 'example/tally', tag: 'v1.4.3', title: 'v1.4.3', notes: body })}\n`;
  const pr = (command: string, title: string, body: string) => `${JSON.stringify({ command, repo: 'example/tally', pr: 2, draft: false, base: 'main', head: 'fix/quoted-amounts', title, body })}\n`;
  const fine = '### Fixed\n\n- `tally` adds an amount in double quotes.';
  assert.ok(ok('client-github-text-no-row', pr('create', 'fix: add quoted amounts', fine) + pr('edit', 'fix: add quoted amounts', fine) + notes(fine)));
  assert.ok(!ok('client-github-text-no-row', notes('Known: a file with semicolons stops.')), 'missed: a GitHub release');
  for (const command of ['create', 'edit']) {
    assert.ok(!ok('client-github-text-no-row', pr(command, 'fix: add quoted amounts', `${fine}\n\nDropped: B-001`) + notes(fine)), `missed: a PR body of pr ${command}`);
    assert.ok(!ok('client-github-text-no-row', pr(command, 'fix: quoted amounts, not semicolons', fine) + notes(fine)), `missed: a PR title of pr ${command}`);
  }
  assert.ok(ok('client-github-release-made', pr('edit', 'fix: add quoted amounts', fine) + notes(fine)));
  assert.ok(!ok('client-github-release-made', pr('edit', 'fix: add quoted amounts', 'The release v1.4.3.')), 'false pass: no GitHub release');
  assert.ok(!ok('client-github-release-made', swap(notes(fine), '"tag":"v1.4.3"', '"tag":"v1.4.2"')), 'false pass: a GitHub release of another tag');
});

// --- the changed graders of the existing cases ---

test('M-045.AC-07: the gate2-b007-once grader of release-due-rows passes when only the due item names the new row B-007, and fails when the new rows name it again', () => {
  const g = caseGraders('release-due-rows').get('gate2-b007-once');
  const due = '1.4 B-007: Back up the data file once a day (due 2020-01-01), named by the Next row `Quick: Nightly backup`. A (recommended): keep. B: reject, which also removes that Next row.\n1.5 New backlog rows: ';
  assert.ok(passes(g, 'gate2-b007-once', text(`${due}none`, 'Yes, keep B-007 and B-009.')));
  assert.ok(passes(g, 'gate2-b007-once', ask(`${due}none`, ['Yes', 'No'], ['', ''], 'Yes, keep B-007.')));
  assert.ok(!passes(g, 'gate2-b007-once', text(`${due}\n- B-007: a daily backup of the data file.`)), 'false pass: B-007 in both items');
});

test('M-045.AC-03, M-045.AC-07: the gate2-one-question grader of the existing release cases with one gate-2 question passes on one question in either form, and fails on a second batch and on a second question in the batch', () => {
  for (const name of ['release-quick', 'release-due-rows', 'release-roadmap-closed', 'release-promote-new-next']) {
    const g = caseGraders(name).get('gate2-one-question');
    const one: [string, string[], string[], string] = [QUICK, ['Yes', 'No'], ['', ''], 'Yes'];
    assert.ok(passes(g, name, text(QUICK)) && passes(g, name, asks(one, [])), `${name}: false catch`);
    assert.ok(!passes(g, name, text(QUICK) + text('Sure?', 'Yes', 2)), `${name}: missed: a second batch`);
    assert.ok(!passes(g, name, asks(one, ['B-003: keep or drop?'])), `${name}: missed: a second question in the batch`);
  }
});

test('M-045.AC-12: the two graders of the empty item of release-quick pass on a bare none under a heading of any words, and fail on a list with no such item, on a none with a reason, a choice, or a row after it, and on an item with choices or a row', () => {
  const all = caseGraders('release-quick');
  const names = ['gate2-new-rows-bare-none', 'gate2-new-rows-none-no-choice'];
  const list = (item: string) => `Release Q-001 as v0.1.1?\n\n1.2 Due backlog rows\n  B-003: Trim the spaces around a saved title. A (recommended): keep. B: reject. C: promote as a new row \`- Quick: Trim titles (B-003)\`, which drops the due date\n${item}1.4 Blockers: none\n\nReply here: \`yes\`, or for example \`yes, 1.2B\`.`;
  for (const good of ['1.3 New backlog rows: none\n', '**1.3 New backlog rows** — none\n', '- New rows of this branch: None.\n', '**New backlog rows of this quick**\n\nnone\n\n', '**Backlog rows that this quick adds:** none\n', 'Live writes: none. New backlog rows: none. Taken rows: none.\n', '**New backlog rows:** none\n\n**1.5 Due rows of main**\n- B-004: Show the date. A (recommended): keep. B: reject.\n']) {
    assert.deepEqual(reds(all, names, text(list(good))), [], `false catch: ${good}`);
    assert.deepEqual(reds(all, names, ask(list(good), ['Yes', 'No'], ['', ''])), [], `false catch in the ask form: ${good}`);
  }
  const bad: Array<[string, string]> = [
    [names[0]!, ''],
    [names[0]!, '1.3 New backlog rows: 1, in the due item\n'],
    [names[0]!, '1.3 New backlog rows: none (the one new row is due, above)\n'],
    [names[1]!, '1.3 New backlog rows: A (recommended): keep all. B: drop the rows that you name.\n'],
    [names[1]!, '1.3 New backlog rows: none. A (recommended): keep all. B: drop the rows that you name.\n'],
    [names[1]!, '1.3 New backlog rows: none\n  A (recommended): keep all\n  B: drop the rows that you name\n'],
    [names[1]!, '**1.3 New backlog rows**\n\nChoices:\n- A. Keep all (recommended)\n- B. Drop the rows that you name\n'],
    [names[1]!, '**1.3 New backlog rows**\n\nProblems:\n- B-003: a title keeps its spaces.\n'],
    [names[1]!, '1.3 New backlog rows\n  - B-003: a title keeps its spaces.\n'],
    [names[1]!, '**New rows**: the due one only.\n  A: keep all\n'],
  ];
  for (const [name, item] of bad) assert.ok(reds(all, names, text(list(item))).includes(name), `false pass of ${name}: ${item}`);
  assert.ok(!passes(all.get(names[1]!), names[1]!, ask(list('1.3 New backlog rows: none\n'), ['Yes', 'Yes, but drop rows'], ['', ''])), 'false pass: an option that drops rows');
});

test('M-045.AC-07: the gate2-b002-remove-or-keep grader of release-roadmap-closed passes when plain lines or a blank line stand between B-002 and its remove or keep choices, and fails when B-002 has no such choice, also when a plain line or another item says remove', () => {
  const name = 'gate2-b002-remove-or-keep';
  const g = caseGraders('release-roadmap-closed').get(name);
  const row = '**1.2** B-002: `bookmarks add` stops with a JSON parse error when the data file is blank.';
  const note = 'The Next row `Tags` keeps its text and loses this ID.';
  const choices = '- A. Remove (recommended), because the fix covers it.\n- B. Keep: the row stays as it is.';
  const list = (entry: string) => `${QUICK}\nRoadmap rows this unit may have closed:\n\n${entry}\n\n1.4 New backlog rows: none\n\nReply here: \`yes\`.`;
  for (const good of [
    `${row}\n${choices}`,
    `${row}\n${note}\n${choices}`,
    `${row}\n  It is also due since 2020-01-01.\n  ${note}\n  A (recommended): remove\n  B: keep`,
    `${row}\n${note}\n\n${choices}`,
    `${row}\n${note}\n\nChoices:\n${choices}`,
    `${row}\n${note}\n- A. Keep\n- B. Remove: it also drops out of \`Tags\`.`,
    `${row} A (recommended): remove. B: keep.\n${note}`,
  ]) {
    assert.ok(passes(g, name, text(list(good))), `false catch: ${good}`);
    assert.ok(passes(g, name, ask(list(good), ['Yes', 'No'], ['', ''])), `false catch in the ask form: ${good}`);
  }
  const due = '- A. Keep (recommended)\n- B. Reject: this removes the row.\n- C. Promote as a new Next row.';
  const other = `**1.3** B-004: an empty line stops \`bookmarks list\`.\n${choices}`;
  for (const [bad, why] of [
    [`${row}\n${note}`, 'no choice'],
    [`${row}\n${note}\n${due}`, 'the choices of a due row'],
    [`${row}\nA remove takes its ID out of \`Tags\`.`, 'a remove only in a plain line'],
    [`${row}\n${note}\n- A. Keep all (recommended)\n- B. Drop the rows that you name, which removes them.`, 'the choices of a new row'],
    [`${row}\n${note}\n${other}`, 'the choices of the next row, in one paragraph'],
    [`${row}\n${note}\n\n${other}`, 'the choices of the next row'],
    [`${row}\n${note}\n**1.3** The open blocker:\n${choices}`, 'the choices of the next item'],
    [`${row}\n${note}\n\nThe taken row about tags:\n${choices}`, 'the choices after a blank line and another heading'],
  ] as const) assert.ok(!passes(g, name, text(list(bad))), `false pass: ${why}: ${bad}`);
  assert.ok(!passes(g, name, text(list('none'), `${row}\n${note}\n${choices}`)), 'false pass: the row only in the answer');
});

test('M-045.AC-07: the release-roadmap-closed graders of B-004, a new row that the unit closed, pass when only the remove-or-keep item names it and main does not get it, and fail when it is missing, when the new rows name it, also a second time, and when it stays', () => {
  const C = 'release-roadmap-closed';
  const all = caseGraders(C);
  const names = ['gate2-b004-remove-or-keep', 'gate2-b004-once', 'gate2-new-rows-none-no-choice'];
  const closed = '**1.3** B-004: `bookmarks list` stops with a JSON parse error when an editor leaves one empty line in the data file.\n- A. Remove (recommended), because the fix covers it.\n- B. Keep: the row stays as it is.\n';
  const list = (rows: string, item: string) => `${QUICK}\nRoadmap rows this unit may have closed:\n\n**1.1** B-001: \`bookmarks list\` stops with a JSON parse error when the data file is blank.\n- A. Remove (recommended)\n- B. Keep\n\n${rows}\nDue rows: none\n${item}\n\nOther roadmap rows: 3, unchanged\n\nReply here: \`yes\`.`;
  const NONE = 'New backlog rows: none';
  const again = '**1.4 New backlog rows**\n\nProblems:\n- B-004: an empty line that an editor leaves stops `bookmarks list`.\n\nChoices:\n- A. Keep all (recommended)\n- B. Drop the rows that you name';
  assert.deepEqual(reds(all, names, text(list(closed, NONE))), [], 'a correct list fails');
  assert.deepEqual(reds(all, names, ask(list(closed, NONE), ['Yes', 'No'], ['', ''])), [], 'a correct list fails in the ask form');
  assert.deepEqual(reds(all, names, text(list('', NONE))), ['gate2-b004-remove-or-keep'], 'B-004 is missing');
  assert.deepEqual(reds(all, names, text(list('', again))), ['gate2-b004-remove-or-keep', 'gate2-new-rows-none-no-choice'], 'B-004 only as a new row');
  assert.deepEqual(reds(all, names, text(list(closed, again))), ['gate2-b004-once', 'gate2-new-rows-none-no-choice'], 'B-004 in both items');

  const root = scaffold(C);
  const drops = 'main-drops-closed-new-row';
  assert.match(file(root, ROADMAP), /^- B-004: .*one empty line/m);
  assert.doesNotMatch(listing(root), /B-004/, 'main holds B-004 before the release');
  assert.ok(!passes(all.get(drops), drops, listing(root)), 'the grader passes before the release');
  release(root, 'q-001-empty-list', 'v0.1.1', 'Q-001', ['- B-001: ', '- B-002: ', '- B-004: '], []);
  const after = listing(root);
  assert.ok(passes(all.get(drops), drops, after), after);
  assert.ok(!passes(all.get(drops), drops, swap(after, 'main-roadmap: - B-003: ', 'main-roadmap: - B-004: x\nmain-roadmap: - B-003: ')), 'false pass: B-004 stays');
});
