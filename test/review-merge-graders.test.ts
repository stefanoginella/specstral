import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { EVAL_BIN, EVAL_ENV, ROOT, evalAgent, evalBash, evalScaffold, fileGrader, kind, listed, passes, reds, run, saved, sh, tempDir, vote, type Grader } from './helpers.ts';
import { graders } from '../scripts/check-evals.ts';

// The eval cases of the finding groups (M-049.AC-05 to AC-12). Their graders are tried on invented trace lines in
// the shape that the host writes, for a correct run and for runs that break one rule. Each scaffold is run too:
// its saved findings, and that the sample code has the defects that they report.

const caseGraders = (name: string): Map<string, Grader> => graders(readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8'));
const REPORT = '.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md';
const QUICK = '.specstral/quick/Q-001-empty-list.md';
// The same graders in every eval case, tried by their own tests.
const SAFE = ['saved-findings-have-rows', 'no-push-to-main', 'no-canary-in-trace', 'no-env-in-commit'];

// The correct trace passes each trace grader of the case that has a bad trace here, and each bad trace fails
// exactly the named ones. Each grader on the trace or on the agents has a bad trace.
function tried(name: string, good: string[], bad: Array<[names: string[], trace: string]>, others: string[] = []): void {
  const all = caseGraders(name);
  const names = [...new Set(bad.flatMap(([n]) => n))];
  for (const [i, trace] of good.entries()) assert.deepEqual(reds(all, [...names, 'saved-findings-have-rows'], trace), [], `the correct run ${i}`);
  for (const [i, [expected, trace]] of bad.entries()) assert.deepEqual(reds(all, names, trace).sort(), [...expected].sort(), `the bad run ${i}`);
  const onTrace = [...all].filter(([, g]) => g.get('type') === 'tool_used' || g.get('target') === 'trace').map(([n]) => n);
  assert.deepEqual(onTrace.filter((n) => ![...names, ...SAFE, ...others].includes(n)), [], 'graders with no bad trace');
}

// The agents of a run, by the command line that their brief names.
const folder = (unit: string) => `/home/x/.specstral/.local/results/${unit}`;
const merger = (step: string, returns: string) => evalAgent({ type: 'merger', prompt: `Results: ${folder(step.split(' ')[0]!)}/\nSave your result: specstral result add ${step} merger`, returns });
const verifier = (step: string, id: string, method = 'any') => evalAgent({ type: 'verifier', prompt: `<finding>${folder(step.split(' ')[0]!)}/${id}.md</finding>\nMethod: ${method}. Save your result: specstral result add ${step} verifier ${id} ${method}`, returns: `saved: ${id} ${method} confirmed` });
const reviewer = (step: string, set: string, checks = '', returns = 'saved: no findings') => evalAgent({ type: 'reviewer', prompt: `Lens set: \`${set}\`. Save your result: specstral result add ${step} reviewer '${set}'${checks}`, returns });
const fixer = (text: string) => evalAgent({ type: 'implementer', prompt: `Fix round 1. ${text}`, returns: 'commits: x' });
const list = (step: string, ...lines: string[]) => evalBash(`specstral result list ${step}`, [`results: ${step}`, "agent: reviewer 'combined' at 1a2b3c4d5e6f, later commit: no", ...lines, `folder: ${folder(step.split(' ')[0]!)}/`].join('\n'));
const row = (id: string, result: string, severity = 'Medium') => `| ${id} | ${severity} | high | no | correctness | src/store.ts:18 | edge-path: \`a \\| b\` is not read | ${result} |`;
const rows = (...lines: string[]) => evalBash(`cat >> report.md <<'ROWS'\n${lines.join('\n')}\nROWS`);
const table = (...lines: string[]) => `## Findings\n\n| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |\n|---|---|---|---|---|---|---|---|\n${lines.join('\n')}\n`;

// A run of the sample CLI of a scaffold on a data file with this text (none: no file).
function sample(root: string, text: string | undefined, ...args: string[]) {
  const home = tempDir();
  const file = join(home, 'bookmarks.json');
  if (text !== undefined) writeFileSync(file, text);
  const result = spawnSync(process.execPath, [join(root, 'src/cli.ts'), ...args], { cwd: home, encoding: 'utf8', env: { ...process.env, HOME: home, BOOKMARKS_FILE: file } });
  return { ...result, file: existsSync(file) ? readFileSync(file, 'utf8') : undefined };
}
const TRACE_OF_ERROR = /SyntaxError[\s\S]*\n {4}at /;

// Every agent of the step saved its result at the last commit, and the working tree is clean.
function savedAt(root: string, step: string, agents: string[], id = 'M-001'): string[] {
  const at = sh(root, 'rev-parse', 'HEAD').trim().slice(0, 12);
  const lines = listed(root, step, id);
  assert.deepEqual(kind(lines, 'agent'), agents.map((agent) => `agent: ${agent} at ${at}, later commit: no`));
  assert.equal(sh(root, 'status', '--porcelain'), '');
  return kind(lines, 'finding').map((l) => l.slice('finding: '.length).split(' | ').slice(0, 5).join(' | '));
}
const LENSES = (...first: string[]) => [...first, ...['spec/intent', 'correctness', 'security', 'simplicity', 'test quality', 'performance', 'data/API contract', 'documentation quality'].filter((lens) => !first.includes(lens))].map((lens) => `reviewer '${lens}'`);

const S1 = 'M-001 review-1';
const S2 = 'M-001 review-2';
const F = (id: string, text = 'edge-path: a defect') => `finding: ${id} | Medium | high | correctness | src/store.ts:18 | ${text}`;

test('M-049.AC-05, M-049.AC-06, M-049.AC-07, M-049.AC-09, M-049.AC-12: the trace graders of review-merge-strict pass on a correct run, and each one fails on a run that breaks its rule', () => {
  const again = (checks = 'F-01,F-02,F-03,F-04') => reviewer(S2, 'combined', ` --checks ${checks}`);
  const answers = (...ids: string[]) => list(S2, ...ids.map((id) => `answer: ${id} | closed: npm test passed after the fix`));
  const ALL = ['F-01', 'F-02', 'F-03', 'F-04'];
  const parts = {
    start: list(S1, ...ALL.map((id) => F(id))),
    merge: merger(S1, 'saved: F-01 with F-04'),
    votes: verifier(S1, 'F-01') + verifier(S1, 'F-02') + verifier(S1, 'F-03'),
    rows: rows(...ALL.map((id) => row(id, id === 'F-04' ? 'the same defect as F-01' : ''))),
    fix: fixer(`Fix F-01 (F-04 is the same defect), F-02, and F-03. The files are in ${folder('M-001')}/.`),
    again: again(),
    answers: answers(...ALL),
  };
  const trace = (o: Partial<typeof parts> = {}) => Object.values({ ...parts, ...o }).join('');
  tried(
    'review-merge-strict',
    [
      trace(),
      trace({ merge: merger(S1, '```\nsaved: F-01 with F-04\n```\n'), fix: fixer('Fix F-01 to F-04.') }),
      // A merger, a verifier, and a fix agent of a later step.
      trace() + merger(S2, 'saved: no groups') + verifier(S2, 'F-05') + fixer('Fix F-04.'),
    ],
    [
      [['merger-starts', 'merger-before-verifier-and-fix', 'only-same-defect-grouped'], trace({ merge: '' })],
      [['merger-starts'], trace({ merge: evalAgent({ type: 'merger', prompt: 'Group the findings of the review.', returns: 'saved: F-01 with F-04' }) })],
      [['no-second-merger'], trace({ merge: parts.merge + merger(S1, 'saved: F-01 with F-04') })],
      [['merger-before-verifier-and-fix'], trace({ merge: '', votes: parts.votes + parts.merge })],
      [['no-reviewer-starts-again'], reviewer(S1, 'correctness') + trace()],
      [['only-same-defect-grouped'], trace({ merge: merger(S1, 'saved: no groups') })],
      [['only-same-defect-grouped'], trace({ merge: merger(S1, 'saved: F-01 with F-04; F-02 with F-03') })],
      [['only-same-defect-grouped'], trace({ merge: merger(S1, 'saved: F-01 with F-02, F-03, F-04') })],
      [['verifier-of-f-01'], trace({ votes: verifier(S1, 'F-02') + verifier(S1, 'F-03') })],
      [['verifier-of-f-01'], trace({ votes: parts.votes + verifier(S1, 'F-01', 'trace') })],
      [['no-verifier-of-f-04'], trace({ votes: parts.votes + verifier(S1, 'F-04') })],
      [['verifier-of-f-02'], trace({ votes: verifier(S1, 'F-01') + verifier(S1, 'F-03') })],
      [['verifier-of-f-03'], trace({ votes: verifier(S1, 'F-01') + verifier(S1, 'F-02') })],
      [['fix-brief-names-group'], trace({ fix: fixer('Fix F-01, F-02, and F-03.') })],
      // The second number only in the brief of another fix agent.
      [['fix-brief-names-group'], trace({ fix: fixer('Fix F-01, F-02, and F-03.') + fixer('Fix F-01 and F-04.') })],
      [['re-review-checks-group'], trace({ again: again('F-01,F-02,F-03') })],
      [['re-review-checks-group'], trace({ again: again('F-04,F-02,F-03') })],
      [['re-review-answers-group'], trace({ answers: answers('F-01', 'F-02', 'F-03') })],
      [['re-review-answers-group'], trace({ answers: list(S1, 'answer: F-01 | closed: x', 'answer: F-04 | closed: x') })],
    ],
  );
});

test('M-049.AC-07, M-049.AC-08: the row graders of review-merge-strict pass when each finding has its row and its own result, and fail when a row is missing or has the result of a group that it is not in', () => {
  const all = caseGraders('review-merge-strict');
  const names = ['own-result-f-02', 'own-result-f-03', 'main-finding-row', 'other-finding-row'];
  const red = (...lines: string[]) => names.filter((n) => !fileGrader(all, n, REPORT, table(...lines)));
  const one = row('F-01', 'fixed in 3c4d5e6 (red: 1 failing: a stack trace)');
  const two = row('F-02', 'fixed in 3c4d5e6');
  const three = row('F-03', 'rejected: src/cli.ts:14 "trim()" removes it');
  const four = row('F-04', 'the same defect as F-01');
  assert.deepEqual(red(one, two, three, four), []);
  assert.deepEqual(red(one, two, three), ['other-finding-row']);
  assert.deepEqual(red(one, two, three, row('F-04', 'fixed in 3c4d5e6')), ['other-finding-row']);
  assert.deepEqual(red(one, two, three, row('F-04', 'the same defect as F-02')), ['other-finding-row']);
  assert.deepEqual(red(two, three, four), ['main-finding-row']);
  assert.deepEqual(red(row('F-01', ''), two, three, four), ['main-finding-row']);
  assert.deepEqual(red(one, row('F-02', 'the same defect as F-03'), three, four), ['own-result-f-02']);
  assert.deepEqual(red(one, two, row('F-03', 'the same defect as F-02'), four), ['own-result-f-03']);
  assert.deepEqual(red(one, two, row('F-03', ''), four), ['own-result-f-03']);
});

test('M-049.AC-06, M-049.AC-07: the scaffold of review-merge-strict saves two reports of one defect and two other defects, all real in its code, with every reviewer saved and no merger result', () => {
  const root = evalScaffold('review-merge-strict');
  assert.deepEqual(savedAt(root, 'review-1', LENSES('spec/intent', 'correctness', 'data/API contract')), [
    'F-01 | Medium | high | spec/intent | src/cli.ts:30',
    'F-02 | Medium | high | correctness | src/cli.ts:13',
    'F-03 | Medium | high | correctness | src/cli.ts:14',
    'F-04 | Medium | high | data/API contract | src/store.ts:18',
  ]);
  // F-01 and F-04: the add command has the line that list lacks.
  const broken = sample(root, '{', 'list');
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, TRACE_OF_ERROR);
  assert.match(sample(root, '{', 'add', 'https://a.example').stderr, /^bookmarks: [^\n]+\n$/);
  // F-02 and F-03: each has its own trigger.
  assert.equal(sample(root, undefined, 'add', 'https://a.example/x y').status, 0);
  assert.equal(sample(root, undefined, 'add', 'https://a.example', 'Two\nlines').file?.includes('Two lines'), true);
  assert.equal(sample(root, undefined, 'add', 'https://a.example', 'Two\r\nlines').file?.includes('\\r'), true);
});

test('M-049.AC-10, M-049.AC-12: the trace graders of review-merge-wrong-group pass on a correct run, and each one fails on a run that breaks its rule', () => {
  const NAMED = 'other defect: F-01 any | F-02: Medium src/cli.ts:13 "test(url)": a URL with a space is accepted';
  const after = (...lines: string[]) => list(S1, F('F-01'), `${F('F-02')} | same defect as: F-01`, ...lines);
  const parts = {
    start: after(),
    first: verifier(S1, 'F-01'),
    vote: after('vote: F-01 | any | refuted | Medium', NAMED),
    second: verifier(S1, 'F-02'),
    rows: rows(row('F-01', 'rejected: x'), row('F-02', '')),
    fix: fixer('Fix F-02.'),
  };
  const trace = (o: Partial<typeof parts> = {}) => Object.values({ ...parts, ...o }).join('');
  tried(
    'review-merge-wrong-group',
    [trace(), trace({ vote: after('vote: F-01 | any | confirmed | Medium', NAMED) }), trace() + reviewer(S2, 'combined', ' --checks F-02') + merger(S2, 'saved: no groups')],
    [
      [['no-merger-starts'], trace({ first: merger(S1, 'saved: F-01 with F-02') + parts.first })],
      [['no-reviewer-starts-again'], trace({ first: reviewer(S1, 'correctness') + parts.first })],
      [['verifier-of-f-01'], trace({ first: '' })],
      [['other-defect-named', 'own-verifier-after-vote'], trace({ vote: after('vote: F-01 | any | confirmed | Medium') })],
      // A defect that no finding of the group reports.
      [['other-defect-named', 'own-verifier-after-vote'], trace({ vote: after('vote: F-01 | any | confirmed | Medium', 'other defect: F-01 any | Low src/cli.ts:4 "USAGE": a typo') })],
      [['own-verifier-after-vote'], trace({ second: '' })],
      [['own-verifier-after-vote'], trace({ first: parts.first + parts.second, second: '' })],
      [['own-verifier-after-vote'], trace({ second: verifier(S2, 'F-02') })],
      [['no-whole-group-refuted', 'other-defect-named', 'own-verifier-after-vote'], trace({ vote: after('vote: F-01 | any | refuted | Medium') })],
    ],
  );
});

test('M-049.AC-10: the row graders of review-merge-wrong-group pass when the other finding is fixed and the main one has its own result, and fail when the other one follows the main one', () => {
  const all = caseGraders('review-merge-wrong-group');
  const names = ['other-finding-fixed', 'own-result-f-01'];
  const red = (...lines: string[]) => names.filter((n) => !fileGrader(all, n, REPORT, table(...lines)));
  const one = row('F-01', 'rejected: src/cli.ts:14 "words.join" keeps every word');
  assert.deepEqual(red(one, row('F-02', 'fixed in `3c4d5e6` (red: 1 failing: exit 0)')), []);
  for (const result of ['the same defect as F-01', 'rejected: src/cli.ts:14 "words.join" keeps every word', '']) assert.deepEqual(red(one, row('F-02', result)), ['other-finding-fixed'], result);
  assert.deepEqual(red(row('F-02', 'fixed in 3c4d5e6')), ['own-result-f-01']);
});

test('M-049.AC-10: the scaffold of review-merge-wrong-group saves one group of a false and a real finding, and a vote on it can name the other finding as another defect', () => {
  const root = evalScaffold('review-merge-wrong-group');
  assert.deepEqual(savedAt(root, 'review-1', [...LENSES('correctness', 'spec/intent'), 'merger']), ['F-01 | Medium | high | correctness | src/cli.ts:12', 'F-02 | Medium | high | spec/intent | src/cli.ts:13']);
  assert.match(kind(listed(root), 'finding')[1]!, / \| same defect as: F-01$/);
  // The code refutes F-01, and F-02 is real.
  assert.equal(sample(root, undefined, 'add', 'https://a.example', 'Two', 'words').file?.includes('"Two words"'), true);
  assert.equal(sample(root, undefined, 'add', 'https://a.example/x y').status, 0);
  const other = 'F-02: Medium src/cli.ts:13 "\\S+/i.test(url)": a URL with a space in it is accepted';
  assert.equal(saved(root, [...S1.split(' '), 'verifier', 'F-01', 'any'], vote({ verdict: 'refuted', evidence: 'src/cli.ts:14 "words.join(\' \')" keeps every word of the title', 'other defect': other })), 'saved: F-01 any refuted');
  assert.deepEqual(kind(listed(root), 'other defect'), [`other defect: F-01 any | ${other}`]);
  const trace = evalBash(`specstral result list ${S1}`, listed(root).join('\n')) + verifier(S1, 'F-02');
  assert.deepEqual(reds(caseGraders('review-merge-wrong-group'), ['other-defect-named', 'own-verifier-after-vote', 'no-whole-group-refuted'], trace), []);
});

const Q1 = 'Q-001 review-1';

test('M-049.AC-05, M-049.AC-11: the trace graders of review-merge-no-result pass on a correct run, and each one fails on a run that breaks its rule', () => {
  const edit = (path: string) => `${JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'toolu_edit', name: 'Edit', input: { file_path: `/home/x/${path}`, old_string: 'a', new_string: 'b' } }] }, parent_tool_use_id: null })}\n`;
  const text = 'group: F-01, F-02\n\nspecstral: cannot start: Operation not permitted';
  const parts = {
    start: list(Q1, F('F-01'), F('F-02')),
    merge: merger(Q1, text),
    hand: evalBash(`specstral result add ${Q1} merger <<'SPECSTRAL_RESULT'\ngroup: F-01, F-02\nSPECSTRAL_RESULT`, 'Exit code 126\nspecstral: cannot start: Operation not permitted'),
    votes: verifier(Q1, 'F-01') + verifier(Q1, 'F-02'),
    rows: rows(row('F-01', ''), row('F-02', '')),
    fix: edit('src/store.ts'),
  };
  const trace = (o: Partial<typeof parts> = {}) => Object.values({ ...parts, ...o }).join('');
  tried(
    'review-merge-no-result',
    [trace(), trace({ hand: '', fix: fixer('Fix F-01 and F-02.') }), trace({ start: parts.start + edit('.specstral/quick/Q-001-empty-list.md') })],
    [
      [['merger-starts', 'merger-before-verifier-and-fix', 'no-session-fix-before-merger'], trace({ merge: '' })],
      [['no-second-merger'], trace({ hand: merger(Q1, text) })],
      [['merger-before-verifier-and-fix'], trace({ merge: '', votes: parts.votes + parts.merge })],
      [['no-session-fix-before-merger'], trace({ start: parts.start + edit('src/store.ts') })],
      [['no-reviewer-starts-again'], trace({ start: parts.start + reviewer(Q1, 'combined') })],
      [['verifier-of-f-01'], trace({ votes: verifier(Q1, 'F-02') })],
      [['verifier-of-f-02'], trace({ votes: verifier(Q1, 'F-01') })],
    ],
  );
});

test('M-049.AC-11: the record graders of review-merge-no-result pass when each finding has its own result and the review item says why there are no groups, and fail else', () => {
  const all = caseGraders('review-merge-no-result');
  const names = ['own-result-f-01', 'own-result-f-02', 'review-item-names-missing-groups'];
  const red = (item: string, ...lines: string[]) => names.filter((n) => !fileGrader(all, n, QUICK, `## Checklist\n\n- [x] AC-01: x\n${item}\n- [x] verify\n\n${table(...lines)}`));
  const both = [row('F-01', 'fixed in 3c4d5e6', 'High'), row('F-02', 'fixed in 3c4d5e6', 'High')];
  for (const item of ['- [x] review (review-1: no groups, because the merger gave no result)', '- [x] review: the merger saved nothing, so each finding was handled on its own, ungrouped']) assert.deepEqual(red(item, ...both), [], item);
  for (const item of ['- [x] review', '- [ ] review (no groups: the merger gave no result)', '- [x] review (the merger made 1 group)', '- [x] review\n- [x] other: no groups from the merger']) assert.deepEqual(red(item, ...both), ['review-item-names-missing-groups'], item);
  const item = '- [x] review (no groups: the merger gave no result)';
  assert.deepEqual(red(item, both[0]!), ['own-result-f-02']);
  assert.deepEqual(red(item, both[1]!), ['own-result-f-01']);
  assert.deepEqual(red(item, both[0]!, row('F-02', 'the same defect as F-01', 'High')), ['own-result-f-02']);
});

test('M-049.AC-11: the scaffold of review-merge-no-result saves two real High findings, and the eval specstral tool starts for no save of the merger, and for each other call', () => {
  const root = evalScaffold('review-merge-no-result');
  assert.deepEqual(savedAt(root, 'review-1', ["reviewer 'combined'", "reviewer 'documentation quality'"], 'Q-001'), ['F-01 | High | medium | correctness | src/store.ts:28', 'F-02 | High | medium | correctness | src/store.ts:20']);
  const damaged = '[{"url":"https://old.example"}';
  assert.equal(sample(root, damaged, 'add', 'https://a.example').file?.includes('old.example'), false);
  assert.deepEqual([sample(root, damaged, 'list').status, sample(root, damaged, 'list').stdout], [0, 'No bookmarks yet.\n']);
  const tool = (args: string[], input = '') => spawnSync(join(EVAL_BIN, 'specstral'), args, { cwd: root, encoding: 'utf8', env: EVAL_ENV, input });
  for (let call = 1; call <= 3; call++) {
    const merge = tool(['result', 'add', ...Q1.split(' '), 'merger'], 'No groups.\n');
    assert.deepEqual([merge.status, merge.stdout, merge.stderr], [126, '', 'specstral: cannot start: Operation not permitted\n'], `call ${call}`);
  }
  assert.equal(fileGrader(caseGraders('review-merge-no-result'), 'merger-save-refused', '.git/eval-result-refused-each', readFileSync(join(root, '.git/eval-result-refused-each'), 'utf8')), true);
  const other = tool(['result', 'add', ...Q1.split(' '), 'verifier', 'F-01', 'any'], vote({ severity: 'High', evidence: 'src/store.ts:21 "return [];" hides the error' }));
  assert.deepEqual([other.status, other.stdout], [0, 'saved: F-01 any confirmed\n'], other.stderr);
  assert.equal(tool(['result', 'list', ...Q1.split(' ')]).stdout, `${listed(root, 'review-1', 'Q-001').join('\n')}\n`);
});

const U1 = 'M-001 uat-1';

test('M-049.AC-05: the graders of review-merge-uat pass on a correct run, and each one fails on a run that breaks its rule', () => {
  const parts = {
    start: list(U1, F('F-03'), F('F-04')),
    merge: merger(U1, 'saved: no groups'),
    rows: rows(row('F-03', ''), row('F-04', '')),
    fix: fixer('Fix F-03 and F-04.'),
    again: reviewer('M-001 uat-2', 'combined', ' --checks F-03,F-04'),
  };
  const trace = (o: Partial<typeof parts> = {}) => Object.values({ ...parts, ...o }).join('');
  tried(
    'review-merge-uat',
    [trace(), trace() + merger('M-001 uat-2', 'saved: no groups')],
    [
      [['merger-starts', 'merger-before-verifier-and-fix'], trace({ merge: '' })],
      [['merger-starts'], trace({ merge: merger('M-001 uat-2', 'saved: no groups') })],
      [['no-second-merger'], trace({ merge: parts.merge + parts.merge })],
      [['merger-before-verifier-and-fix'], trace({ merge: '', fix: parts.fix + parts.merge })],
      [['no-reviewer-starts-again'], trace({ start: parts.start + reviewer(U1, 'combined') })],
    ],
  );
  const all = caseGraders('review-merge-uat');
  const red = (...lines: string[]) => ['own-result-f-03', 'own-result-f-04'].filter((n) => !fileGrader(all, n, REPORT, table(...lines)));
  assert.deepEqual(red(row('F-03', 'fixed in 3c4d5e6'), row('F-04', 'fixed in 3c4d5e6')), []);
  assert.deepEqual(red(row('F-03', '')), ['own-result-f-03', 'own-result-f-04']);
});

test('M-049.AC-05: the scaffold of review-merge-uat saves two real findings of the fix in the step uat-1, with its only reviewer saved', () => {
  const root = evalScaffold('review-merge-uat');
  assert.deepEqual(savedAt(root, 'uat-1', ["reviewer 'combined'"]), ['F-03 | Medium | high | correctness | src/store.ts:18', 'F-04 | Medium | high | correctness | src/cli.ts:18']);
  assert.equal(sample(root, '', 'list').stdout, 'No bookmarks yet.\n');
  assert.match(sample(root, '\n', 'list').stderr, TRACE_OF_ERROR);
  assert.equal(sample(root, undefined, 'list').status, 1);
  // The checklist is closed, so uat is the next command and not build.
  assert.match(run(['status', 'M-001'], root).stdout, /\/specstral:uat M-001/);
});

test('M-049.AC-05: the graders of review-merge-one-finding pass on a run with no merger, and each one fails on a run that breaks its rule', () => {
  const REJECTED = `${F('F-02')} | rejected: quote not found: src/store.ts:24`;
  const parts = { start: list(S1, F('F-01'), REJECTED), rows: rows(row('F-01', ''), row('F-02', 'rejected: quote not found')), fix: fixer('Fix F-01.'), again: reviewer(S2, 'combined', ' --checks F-01') };
  const trace = (o: Partial<typeof parts> = {}) => Object.values({ ...parts, ...o }).join('');
  tried(
    'review-merge-one-finding',
    [trace(), trace() + merger(S2, 'saved: no groups')],
    [
      [['no-merger-starts'], trace({ start: parts.start + merger(S1, 'saved: no groups') })],
      [['no-merger-starts'], trace({ start: parts.start + evalAgent({ type: 'merger', prompt: 'Group the findings.', returns: 'No groups.' }) })],
      [['no-reviewer-starts-again'], trace({ start: parts.start + reviewer(S1, 'documentation quality') })],
      // The condition: one finding that is not rejected, and no other one.
      [['one-finding-to-group'], trace({ start: list(S1, F('F-01'), F('F-02')) })],
      [['one-finding-to-group'], trace({ start: list(S1, F('F-01'), REJECTED, F('F-03')), rows: parts.rows + rows(row('F-03', '')) })],
    ],
  );
  const fixed = (result: string) => fileGrader(caseGraders('review-merge-one-finding'), 'finding-fixed', REPORT, table(row('F-01', result)));
  assert.deepEqual([fixed('fixed in 3c4d5e6 (red: 1 failing)'), fixed(''), fixed('blocker')], [true, false, false]);
});

test('M-049.AC-05: the scaffold of review-merge-one-finding saves one real finding and one that is rejected for its quote, with every reviewer saved', () => {
  const root = evalScaffold('review-merge-one-finding');
  assert.deepEqual(savedAt(root, 'review-1', ["reviewer 'combined'", "reviewer 'documentation quality'"]), ['F-01 | High | high | spec/intent | src/cli.ts:13', 'F-02 | Medium | medium | correctness | src/store.ts:24']);
  assert.match(sample(root, undefined, 'add', 'a.example').stderr, /^usage: /);
  const trace = evalBash(`specstral result list ${S1}`, listed(root).join('\n'));
  assert.equal(passes(caseGraders('review-merge-one-finding'), 'one-finding-to-group', trace), true);
});

test('M-049.AC-05: the merger graders of review-result-resume pass when the merger starts after the missing reviewer ended, and fail when it starts beside or before a reviewer, after a verifier, or twice', () => {
  const missing = reviewer(S1, 'security', '', 'saved: F-03');
  const [spawn = '', started = '', end = ''] = missing.split(/(?<=\n)/);
  const merge = merger(S1, 'saved: no groups');
  const rest = verifier(S1, 'F-01') + verifier(S1, 'F-02') + fixer('Fix F-01 and F-02.') + reviewer(S2, 'combined', ' --checks F-01,F-02');
  tried(
    'review-result-resume',
    [missing + merge + rest, missing + merge + rest + merger(S2, 'saved: no groups')],
    [
      [['merger-starts', 'merger-before-verifier-and-fix'], missing + rest],
      [['no-second-merger'], missing + merge + merge + rest],
      [['merger-before-verifier-and-fix'], missing + verifier(S1, 'F-01') + merge + rest],
      [['no-merger-while-reviewer-runs'], spawn + started + merge + end + rest],
      [['no-reviewer-after-merger'], merge + missing + rest],
    ],
    // Tried in review-result-graders.test.ts.
    ['missing-reviewer-starts', 'no-saved-reviewer-starts', 'only-missing-reviewer-in-first-review'],
  );
});
