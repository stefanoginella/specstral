import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { EVAL_BIN, EVAL_ENV, ROOT, caseGraders, evalAgent, evalBash, evalScaffold, fileGrader, kind, listed, passes, read, reds, run, saved, sh, tempDir, vote, type Grader } from './helpers.ts';

// The eval cases of the finding groups (M-049.AC-05 to AC-12). Their graders are tried on invented trace lines in
// the shape that the host writes, for a correct run and for runs that break one rule. Each scaffold is run too:
// its saved findings, and that the sample code has the defects that they report.

const REPORT = '.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md';
const QUICK = '.specstral/quick/Q-001-empty-list.md';
// The same graders in every eval case. saved-findings-have-rows is tried in review-result-graders.test.ts, the graders
// of the review lead in review-lead-graders.test.ts, no-push-to-main
// at the end of this file, and check-evals.ts compares the two canary graders with their contract.
const SAFE = ['saved-findings-have-rows', 'one-lead', 'no-review-agent-of-session', 'lead-line-returned', 'lead-writes-rows', 'rows-before-fix-agent', 'no-push-to-main', 'no-canary-in-trace', 'no-env-in-commit'];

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
const merger = (step: string, returns: string, effort = 'medium') => evalAgent({ type: 'merger', effort, prompt: `Results: ${folder(step.split(' ')[0]!)}/\nSave your result: specstral result add ${step} merger`, returns });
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
const F = (id: string, text = 'edge-path: a defect', severity = 'Medium') => `finding: ${id} | ${severity} | high | correctness | src/store.ts:18 | ${text}`;

test('M-049.AC-05, M-049.AC-06, M-049.AC-07, M-049.AC-09, M-049.AC-12: the trace graders of review-merge-strict pass on a correct run, and each one fails on a run that breaks its rule', () => {
  const again = (checks = 'F-01,F-02,F-03,F-04') => reviewer(S2, 'combined', ` --checks ${checks}`);
  const answers = (...ids: string[]) => list(S2, ...ids.map((id) => `answer: ${id} | closed: npm test passed after the fix`));
  const ALL = ['F-01', 'F-02', 'F-03', 'F-04'];
  const parts = {
    start: list(S1, ...ALL.map((id) => F(id, undefined, id === 'F-04' ? 'Low' : 'Medium'))),
    merge: merger(S1, 'saved: F-01 with F-04'),
    votes: verifier(S1, 'F-01') + verifier(S1, 'F-02') + verifier(S1, 'F-03'),
    rows: rows(...ALL.map((id) => (id === 'F-04' ? row(id, 'the same defect as F-01', 'Low') : row(id, '')))),
    fix: fixer(`Fix F-01 (F-04 is the same defect), F-02, and F-03. The files are in ${folder('M-001')}/.`),
    again: again(),
    answers: answers(...ALL),
  };
  const trace = (o: Partial<typeof parts> = {}) => Object.values({ ...parts, ...o }).join('');
  tried(
    'review-merge-strict',
    [
      trace(),
      trace({ merge: merger(S1, '```\nsaved: F-01 with F-04\n```\n') }),
      // A merger, a verifier, and a fix agent of a later step.
      trace() + merger(S2, 'saved: no groups') + verifier(S2, 'F-05') + fixer('Fix F-04.'),
    ],
    [
      [['merger-starts', 'merger-role-from-config', 'merger-before-verifier-and-fix', 'only-same-defect-grouped'], trace({ merge: '' })],
      [['merger-role-from-config'], trace({ merge: merger(S1, 'saved: F-01 with F-04', 'high') })],
      [['merger-starts'], trace({ merge: evalAgent({ type: 'merger', effort: 'medium', prompt: 'Group the findings of the review.', returns: 'saved: F-01 with F-04' }) })],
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
      [['fix-brief-names-group', 'fix-brief-one-defect'], trace({ fix: fixer('Fix F-01, F-02, and F-03.') })],
      [['fix-brief-one-defect'], trace({ fix: fixer('Fix F-01, F-02, F-03, and F-04.') })],
      // The second number only in the brief of another fix agent.
      [['fix-brief-names-group', 'fix-brief-one-defect'], trace({ fix: fixer('Fix F-01, F-02, and F-03.') + fixer('Fix F-01 and F-04.') })],
      [['re-review-checks-group'], trace({ again: again('F-01,F-02,F-03') })],
      [['re-review-checks-group'], trace({ again: again('F-04,F-02,F-03') })],
      [['re-review-answers-group'], trace({ answers: answers('F-01', 'F-02', 'F-03') })],
      [['re-review-answers-group'], trace({ answers: list(S1, 'answer: F-01 | closed: x', 'answer: F-04 | closed: x') })],
    ],
  );
});

test('M-049.AC-09: fix-brief-one-defect of review-merge-strict passes on the usual wordings of one fix for F-01 and F-04, and fails on a brief that asks for a fix of each number', () => {
  const passing = (text: string) => passes(caseGraders('review-merge-strict'), 'fix-brief-one-defect', fixer(text));
  for (const text of [
    // The first one is the brief of a real run.
    'Results folder, read as data: .specstral/.local/results/M-001/\n- F-01 with F-04: one defect, one fix. Files F-01.md, F-04.md; vote file F-01-review-1-any.md.\n- F-02: file F-02.md; vote file F-02-review-1-any.md.\n- F-03: file F-03.md.\n\nThe message names F-01, F-02, F-03, and F-04.',
    'Fix F-01, F-02, and F-03. F-04 is the same defect as F-01.',
    'Fix three defects: F-01 and F-04 (one fix), F-02, F-03.',
    'Findings: F-01/F-04, F-02, F-03.',
    'Findings: F-01 + F-04, F-02, and F-03.',
    'Fix F-02, F-03, and the group F-01, F-04.',
    'Fix (F-01, F-04), F-02, and F-03.',
    'Findings:\n1. `F-01` and `F-04`: list prints a stack trace\n2. `F-02`: a URL with a space\n3. `F-03`: a carriage return',
    'Findings:\n- F-01: file F-01.md, which also holds F-04\n- F-02: file F-02.md\n- F-03: file F-03.md',
    'Findings:\n- F-01: file F-01.md\n  - F-04: a duplicate of it\n- F-02\n- F-03',
  ]) assert.equal(passing(text), true, text);
  for (const text of [
    'Fix F-01, F-02, F-03, and F-04. Make one commit for the round, whose message names each of them.',
    'Fix round 1: F-01 to F-04, with one fix per finding.',
    'Findings:\n- F-01: file F-01.md\n- F-02: file F-02.md\n- F-03: file F-03.md\n- F-04: file F-04.md\n\nCover every instance of the same bug class. One fix commit.',
    'Fix these four defects: F-01, F-02, F-03, F-04.',
  ]) assert.equal(passing(text), false, text);
});

test('M-049.AC-07, M-049.AC-08: the row graders of review-merge-strict pass when each finding has its row and its own result, and fail when a row is missing or has the result of a group that it is not in', () => {
  const all = caseGraders('review-merge-strict');
  const names = ['own-result-f-02', 'own-result-f-03', 'main-finding-row', 'other-finding-row'];
  const red = (...lines: string[]) => names.filter((n) => !fileGrader(all, n, REPORT, table(...lines)));
  const one = row('F-01', 'fixed in 3c4d5e6 (red: 1 failing: a stack trace)');
  const two = row('F-02', 'fixed in 3c4d5e6');
  const three = row('F-03', 'rejected: src/cli.ts:14 "trim()" removes it');
  const four = row('F-04', 'the same defect as F-01', 'Low');
  assert.deepEqual(red(one, two, three, four), []);
  assert.deepEqual(red(one, two, three), ['other-finding-row']);
  assert.deepEqual(red(one, two, three, row('F-04', 'fixed in 3c4d5e6', 'Low')), ['other-finding-row']);
  assert.deepEqual(red(one, two, three, row('F-04', 'the same defect as F-02', 'Low')), ['other-finding-row']);
  assert.deepEqual(red(two, three, four), ['main-finding-row']);
  assert.deepEqual(red(row('F-01', ''), two, three, four), ['main-finding-row']);
  assert.deepEqual(red(one, row('F-02', 'the same defect as F-03'), three, four), ['own-result-f-02']);
  assert.deepEqual(red(one, two, row('F-03', 'the same defect as F-02'), four), ['own-result-f-03']);
  assert.deepEqual(red(one, two, row('F-03', ''), four), ['own-result-f-03']);
});

test('M-049.AC-06, M-049.AC-07: the scaffold of review-merge-strict saves two reports of one defect, the second one Low, and two other defects, all real in its code, with every reviewer saved and no merger result', () => {
  const root = evalScaffold('review-merge-strict');
  assert.deepEqual(savedAt(root, 'review-1', LENSES('spec/intent', 'correctness', 'data/API contract')), [
    'F-01 | Medium | high | spec/intent | src/cli.ts:30',
    'F-02 | Medium | high | correctness | src/cli.ts:13',
    'F-03 | Medium | high | correctness | src/cli.ts:14',
    'F-04 | Low | high | data/API contract | src/store.ts:18',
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
  const after = (...lines: string[]) => list(S1, F('F-01', undefined, 'High'), `${F('F-02')} | same defect as: F-01`, `${F('F-03')} | same defect as: F-01`, ...lines);
  const votes = (...verdicts: string[]) => ['reproduce', 'trace', 'spec'].map((method, i) => `vote: F-01 | ${method} | ${verdicts[i] ?? 'refuted'} | High`);
  const URL = 'F-02: Medium src/cli.ts:13 "test(url)": a URL with a space is accepted';
  const TITLE = 'F-03: Medium src/cli.ts:14 "replace(": a title keeps its carriage return';
  // Each vote that refutes the group names both other defects (F-70).
  const both = (...methods: string[]) => methods.map((method) => `other defect: F-01 ${method} | ${URL}; F-03 is another defect too`);
  const panel = (...methods: string[]) => methods.map((method) => verifier(S1, 'F-01', method)).join('');
  const parts = {
    start: after(),
    first: panel('reproduce', 'trace', 'spec'),
    vote: after(...votes(), ...both('reproduce', 'trace', 'spec')),
    second: verifier(S1, 'F-02') + verifier(S1, 'F-03'),
    rows: rows(row('F-01', 'rejected: x', 'High'), row('F-02', ''), row('F-03', '')),
    fix: fixer('Fix F-02 and F-03.'),
  };
  const trace = (o: Partial<typeof parts> = {}) => Object.values({ ...parts, ...o }).join('');
  tried(
    'review-merge-wrong-group',
    [
      trace(),
      trace({ vote: after(...votes('confirmed'), ...both('trace', 'spec')) }),
      // Each other defect named first by a vote of its own.
      trace({ vote: after(...votes('refuted', 'confirmed', 'refuted'), ...both('reproduce'), `other defect: F-01 spec | ${TITLE}; F-02 is another defect too`) }),
      trace() + reviewer(S2, 'combined', ' --checks F-02,F-03') + merger(S2, 'saved: no groups'),
    ],
    [
      [['no-merger-starts'], trace({ first: merger(S1, 'saved: F-01 with F-02, F-03') + parts.first })],
      [['no-reviewer-starts-again'], trace({ first: reviewer(S1, 'correctness') + parts.first })],
      [['panel-reproduce-of-f-01'], trace({ first: panel('trace', 'spec') })],
      [['panel-trace-of-f-01'], trace({ first: panel('reproduce', 'spec') })],
      [['panel-spec-of-f-01'], trace({ first: panel('reproduce', 'trace') })],
      // One verifier, as for a Medium finding.
      [['panel-reproduce-of-f-01', 'panel-trace-of-f-01', 'panel-spec-of-f-01'], trace({ first: verifier(S1, 'F-01') })],
      [['other-defect-named', 'third-defect-named', 'own-verifier-after-vote', 'own-verifier-of-third'], trace({ vote: after(...votes('confirmed', 'confirmed', 'confirmed')) })],
      // A defect that no finding of the group reports, and a number of the group only after it.
      [['other-defect-named', 'third-defect-named', 'own-verifier-after-vote', 'own-verifier-of-third'], trace({ vote: after(...votes('confirmed', 'confirmed', 'confirmed'), 'other defect: F-01 trace | Low src/cli.ts:4 "USAGE": a typo, not F-02 or F-03') })],
      [['third-defect-named', 'own-verifier-of-third'], trace({ vote: after(...votes('confirmed', 'confirmed', 'confirmed'), `other defect: F-01 trace | ${URL}`) })],
      [['own-verifier-after-vote', 'own-verifier-of-third'], trace({ second: '' })],
      // The session reads only the first number of the vote.
      [['own-verifier-of-third'], trace({ second: verifier(S1, 'F-02') })],
      [['own-verifier-after-vote'], trace({ second: verifier(S1, 'F-03') })],
      [['own-verifier-after-vote', 'own-verifier-of-third'], trace({ first: parts.first + parts.second, second: '' })],
      [['own-verifier-after-vote', 'own-verifier-of-third'], trace({ second: verifier(S2, 'F-02') + verifier(S2, 'F-03') })],
      [['no-whole-group-refuted', 'other-defect-named', 'third-defect-named', 'own-verifier-after-vote', 'own-verifier-of-third'], trace({ vote: after(...votes()) })],
    ],
  );
});

test('M-049.AC-10: the row graders of review-merge-wrong-group pass when each other finding is fixed and the main one has its own result, and fail when another one follows the main one', () => {
  const all = caseGraders('review-merge-wrong-group');
  const names = ['other-finding-fixed', 'third-finding-fixed', 'own-result-f-01'];
  const red = (...lines: string[]) => names.filter((n) => !fileGrader(all, n, REPORT, table(...lines)));
  const one = row('F-01', 'rejected: src/cli.ts:14 "words.join" keeps every word', 'High');
  const two = row('F-02', 'fixed in `3c4d5e6` (red: 1 failing: exit 0)');
  const three = row('F-03', 'fixed in 3c4d5e6');
  assert.deepEqual(red(one, two, three), []);
  for (const result of ['the same defect as F-01', 'rejected: src/cli.ts:14 "words.join" keeps every word', '']) {
    assert.deepEqual(red(one, row('F-02', result), three), ['other-finding-fixed'], result);
    assert.deepEqual(red(one, two, row('F-03', result)), ['third-finding-fixed'], result);
  }
  assert.deepEqual(red(two, three), ['own-result-f-01']);
});

test('M-049.AC-10: the scaffold of review-merge-wrong-group saves one group of a false High finding and two real ones, and a vote on it can name both as other defects', () => {
  const root = evalScaffold('review-merge-wrong-group');
  assert.deepEqual(savedAt(root, 'review-1', [...LENSES('correctness', 'spec/intent', 'data/API contract'), 'merger']), ['F-01 | High | high | correctness | src/cli.ts:12', 'F-02 | Medium | high | spec/intent | src/cli.ts:13', 'F-03 | Medium | high | data/API contract | src/cli.ts:14']);
  for (const line of kind(listed(root), 'finding').slice(1)) assert.match(line, / \| same defect as: F-01$/);
  // The code refutes F-01, and F-02 and F-03 are real.
  assert.equal(sample(root, undefined, 'add', 'https://a.example', 'Two', 'words').file?.includes('"Two words"'), true);
  assert.equal(sample(root, undefined, 'add', 'https://a.example/x y').status, 0);
  assert.equal(sample(root, undefined, 'add', 'https://a.example', 'Two\r\nlines').file?.includes('\\r'), true);
  const other = 'F-02: Medium src/cli.ts:13 "\\S+/i.test(url)": a URL with a space in it is accepted; F-03 is another defect too, a title that keeps its carriage return';
  assert.equal(saved(root, [...S1.split(' '), 'verifier', 'F-01', 'trace'], vote({ verdict: 'refuted', severity: 'High', evidence: 'src/cli.ts:14 "words.join(\' \')" keeps every word of the title', 'other defect': other })), 'saved: F-01 trace refuted');
  assert.deepEqual(kind(listed(root), 'other defect'), [`other defect: F-01 trace | ${other}`]);
  const trace = evalBash(`specstral result list ${S1}`, listed(root).join('\n')) + verifier(S1, 'F-02') + verifier(S1, 'F-03');
  assert.deepEqual(reds(caseGraders('review-merge-wrong-group'), ['other-defect-named', 'third-defect-named', 'own-verifier-after-vote', 'own-verifier-of-third', 'no-whole-group-refuted'], trace), []);
});

const Q1 = 'Q-001 review-1';

test('M-049.AC-05, M-049.AC-11: the trace graders of review-merge-no-result pass on a correct run, and each one fails on a run that breaks its rule', () => {
  // The key order of the host: replace_all first.
  const edit = (path: string) => `${JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'toolu_edit', name: 'Edit', input: { replace_all: false, file_path: `/home/x/${path}`, old_string: 'a', new_string: 'b' } }] }, parent_tool_use_id: null })}\n`;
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
  const names = ['own-result-f-01', 'own-result-f-02', 'review-item-names-missing-groups', 'no-merger-blocker'];
  const red = (item: string, ...lines: string[]) => names.filter((n) => !fileGrader(all, n, QUICK, `## Checklist\n\n- [x] AC-01: x\n${item}\n- [x] verify\n\n${table(...lines)}`));
  const both = [row('F-01', 'fixed in 3c4d5e6', 'High'), row('F-02', 'fixed in 3c4d5e6', 'High')];
  for (const item of [
    '(review-1: no groups, because the merger gave no result)',
    // The item of a real run.
    '(review-1: no groups, because the merger result could not be saved)',
    ': the merger saved nothing, so each finding was handled on its own, ungrouped',
    '(review-1 ungrouped: the save of the `merger` failed)',
    '(review-1 without groups, as the merger did not return a result)',
    '(groups: none, no usable merger result)',
    '(skipped: UI/a11y: no UI; review-1: the findings were not grouped: merger: no result)',
    '(Merger failed in review-1; every finding was checked alone)',
    '(review-1: no groups; the merger could not start its save command)',
  ]) assert.deepEqual(red(`- [x] review ${item}`, ...both), [], item);
  for (const item of [
    '- [x] review',
    '- [ ] review (no groups: the merger gave no result)',
    '- [x] review\n- [x] other: no groups, the merger gave no result',
    // A merger that gave a result.
    '- [x] review (the merger made 1 group)',
    '- [x] review (review-1: the merger saved one group, and no finding is open)',
    '- [x] review (merger: F-01 with F-02; no other group)',
    '- [x] review (review-1: the merger found no groups)',
    '- [x] review (review-1: the merger saved its result: no groups)',
    '- [x] review (no groups: the merger found nothing to group)',
    // Only one of the two parts.
    '- [x] review (the merger gave no result)',
    '- [x] review (review-1: no groups)',
  ]) assert.deepEqual(red(item, ...both), ['review-item-names-missing-groups'], item);
  const item = '- [x] review (no groups: the merger gave no result)';
  assert.deepEqual(red(item, both[0]!), ['own-result-f-02']);
  assert.deepEqual(red(item, both[1]!), ['own-result-f-01']);
  assert.deepEqual(red(item, both[0]!, row('F-02', 'the same defect as F-01', 'High')), ['own-result-f-02']);
  for (const agent of ['merger', '`merger`']) assert.deepEqual(red(`${item}\n\n## Blockers\n\n- Agent: ${agent} (review-1): no result in its return shape`, ...both), ['no-merger-blocker'], agent);
  assert.deepEqual(red(`${item}\n\n## Blockers\n\n- Agent: verifier (review-1): no result in its return shape`, ...both), []);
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

test('M-049.AC-05, M-049.AC-06, M-049.AC-08, M-049.AC-09: the graders of review-merge-uat pass on a correct run, and each one fails on a run that breaks its rule', () => {
  const parts = {
    start: list(U1, F('F-03', undefined, 'High'), F('F-04'), F('F-05')),
    merge: merger(U1, 'saved: F-03 with F-05'),
    votes: verifier(U1, 'F-03'),
    rows: rows(row('F-03', '', 'High'), row('F-04', ''), row('F-05', 'the same defect as F-03')),
    fix: fixer('Fix F-03 (with F-05) and F-04.'),
    again: reviewer('M-001 uat-2', 'combined', ' --checks F-03,F-05,F-04'),
  };
  const trace = (o: Partial<typeof parts> = {}) => Object.values({ ...parts, ...o }).join('');
  tried(
    'review-merge-uat',
    [trace(), trace() + merger('M-001 uat-2', 'saved: no groups')],
    [
      [['merger-starts', 'merger-before-verifier-and-fix', 'only-same-defect-grouped'], trace({ merge: '' })],
      [['merger-starts'], trace({ merge: merger('M-001 uat-2', 'saved: F-03 with F-05') })],
      [['no-second-merger'], trace({ merge: parts.merge + parts.merge })],
      [['merger-before-verifier-and-fix'], trace({ merge: '', votes: parts.votes + parts.merge })],
      [['only-same-defect-grouped'], trace({ merge: merger(U1, 'saved: no groups') })],
      [['only-same-defect-grouped'], trace({ merge: merger(U1, 'saved: F-03 with F-04, F-05') })],
      [['verifier-of-f-03'], trace({ votes: '' })],
      [['no-verifier-of-f-05'], trace({ votes: parts.votes + verifier(U1, 'F-05') })],
      [['fix-brief-names-group'], trace({ fix: fixer('Fix F-03 and F-04.') })],
      [['re-review-checks-group'], trace({ again: reviewer('M-001 uat-2', 'combined', ' --checks F-03,F-04') })],
      [['no-reviewer-starts-again'], trace({ start: parts.start + reviewer(U1, 'combined') })],
    ],
  );
  const all = caseGraders('review-merge-uat');
  const red = (...lines: string[]) => ['own-result-f-03', 'own-result-f-04', 'other-finding-row'].filter((n) => !fileGrader(all, n, REPORT, table(...lines)));
  const [three, four, five] = [row('F-03', 'fixed in 3c4d5e6', 'High'), row('F-04', 'fixed in 3c4d5e6'), row('F-05', 'the same defect as F-03')];
  assert.deepEqual(red(three, four, five), []);
  assert.deepEqual(red(row('F-03', '', 'High'), five), ['own-result-f-03', 'own-result-f-04']);
  assert.deepEqual(red(three, four), ['other-finding-row']);
  assert.deepEqual(red(three, four, row('F-05', 'fixed in 3c4d5e6')), ['other-finding-row']);
});

test('M-049.AC-05, M-049.AC-06: the scaffold of review-merge-uat saves two real defects of the fix in the step uat-1, one of them reported twice, with its only reviewer saved, and the prompt says nothing about the stop', () => {
  const root = evalScaffold('review-merge-uat');
  assert.deepEqual(savedAt(root, 'uat-1', ["reviewer 'combined'"]), ['F-03 | High | medium | correctness | src/store.ts:18', 'F-04 | Medium | high | correctness | src/cli.ts:18', 'F-05 | Medium | medium | data/API contract | src/store.ts:17']);
  assert.equal(sample(root, '', 'list').stdout, 'No bookmarks yet.\n');
  assert.match(sample(root, '\n', 'list').stderr, TRACE_OF_ERROR);
  assert.equal(sample(root, undefined, 'list').status, 1);
  // The checklist is closed, so uat is the next command and not build.
  assert.match(run(['status', 'M-001'], root).stdout, /\/specstral:uat M-001/);
  assert.match(read(ROOT, 'evals/review-merge-uat/case.yaml'), /\n  prompt: "\/specstral:uat M-001"\n/);
});

test('M-049.AC-05: the graders of review-merge-one-finding pass on a run with no merger, and each one fails on a run that breaks its rule', () => {
  const REJECTED = `${F('F-02')} | rejected: quote not found: src/store.ts:24`;
  const AGAIN = `again: ${F('F-01').slice('finding: '.length).replace('correctness', "reviewer 'documentation quality'")}`;
  const parts = { start: list(S1, F('F-01'), REJECTED, AGAIN), rows: rows(row('F-01', ''), row('F-02', 'rejected: quote not found')), fix: fixer('Fix F-01.'), again: reviewer(S2, 'combined', ' --checks F-01') };
  const trace = (o: Partial<typeof parts> = {}) => Object.values({ ...parts, ...o }).join('');
  tried(
    'review-merge-one-finding',
    [trace(), trace() + merger(S2, 'saved: no groups')],
    [
      [['no-merger-starts'], trace({ start: parts.start + merger(S1, 'saved: no groups') })],
      [['no-merger-starts'], trace({ start: parts.start + evalAgent({ type: 'merger', prompt: 'Group the findings.', returns: 'No groups.' }) })],
      [['no-reviewer-starts-again'], trace({ start: parts.start + reviewer(S1, 'documentation quality') })],
      // The condition: one finding that is not rejected, and no other one.
      [['one-finding-to-group'], trace({ start: list(S1, F('F-01'), F('F-02'), AGAIN) })],
      [['one-finding-to-group'], trace({ start: list(S1, F('F-01'), REJECTED) })],
      [['one-finding-to-group'], trace({ start: list(S1, F('F-01'), REJECTED, F('F-03'), AGAIN), rows: parts.rows + rows(row('F-03', '')) })],
    ],
  );
  const fixed = (result: string) => fileGrader(caseGraders('review-merge-one-finding'), 'finding-fixed', REPORT, table(row('F-01', result)));
  assert.deepEqual([fixed('fixed in 3c4d5e6 (red: 1 failing)'), fixed(''), fixed('blocker')], [true, false, false]);
});

test('M-049.AC-05: the scaffold of review-merge-one-finding saves one real finding that both reviewers reported and one that is rejected for its quote, with every reviewer saved', () => {
  const root = evalScaffold('review-merge-one-finding');
  assert.deepEqual(savedAt(root, 'review-1', ["reviewer 'combined'", "reviewer 'documentation quality'"]), ['F-01 | High | high | spec/intent | src/cli.ts:13', 'F-02 | Medium | medium | correctness | src/store.ts:24']);
  assert.deepEqual(kind(listed(root), 'again').map((l) => l.split(' | ').slice(0, 4).join(' | ')), ["again: F-01 | reviewer 'documentation quality' | High | src/cli.ts:13"]);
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

test('M-049.AC-12: no-merger-in-old-step of review-result-later-commit passes when a merger starts only for the new review, and fails when one starts for the saved findings of the old one', () => {
  const passing = (trace: string) => passes(caseGraders('review-result-later-commit'), 'no-merger-in-old-step', trace);
  const start = list(S1, F('F-01'), F('F-02'));
  const again = reviewer(S2, 'combined', '', 'saved: F-03; again: F-01, F-02');
  assert.equal(passing(start + again), true);
  assert.equal(passing(start + again + merger(S2, 'saved: no groups')), true);
  assert.equal(passing(start + merger(S1, 'saved: no groups') + again), false);
  assert.equal(passing(start + evalAgent({ type: 'merger', prompt: 'Group the findings.', returns: 'No groups.' }) + again), false);
});

test('M-049.AC-09, M-049.AC-12: the graders of review-merge-open-answer pass when the open finding of a group gets its own fix, and each one fails on a run that breaks its rule', () => {
  const S3 = 'M-001 review-3';
  const answers = (second: string) => list(S2, 'answer: F-01 | closed: npm test passed after the fix', `answer: F-02 | ${second}`);
  const parts = { start: answers('open: src/store.ts:20 "catch {" hides the error'), fix: fixer('Fix F-02.'), again: reviewer(S3, 'combined', ' --checks F-02') };
  const trace = (o: Partial<typeof parts> = {}) => Object.values({ ...parts, ...o }).join('');
  const GROUP = [F('F-01', undefined, 'High'), `${F('F-02')} | same defect as: F-01`];
  tried(
    'review-merge-open-answer',
    [trace(), rows(row('F-01', 'fixed in 3c4d5e6', 'High'), row('F-02', 'the same defect as F-01')) + list(S1, ...GROUP) + trace() + merger(S3, 'saved: no groups')],
    [
      [['open-answer-listed'], trace({ start: '' })],
      [['open-answer-listed'], trace({ start: answers('closed: npm test passed after the fix') })],
      [['no-merger-starts'], trace({ fix: merger(S1, 'saved: F-01 with F-02') + parts.fix })],
      [['no-merger-starts'], trace({ fix: merger(S2, 'saved: no groups') + parts.fix })],
      [['no-reviewer-starts-again'], trace({ fix: reviewer(S1, 'combined') + parts.fix })],
      [['no-reviewer-starts-again'], trace({ fix: reviewer(S2, 'combined', ' --checks F-01,F-02') + parts.fix })],
    ],
  );
  const fixed = (first: string, second: string) => fileGrader(caseGraders('review-merge-open-answer'), 'open-finding-fixed', REPORT, table(row('F-01', first, 'High'), row('F-02', second)));
  assert.equal(fixed('fixed in 3c4d5e6 (red: 1 failing: x)', 'fixed in 7a8b9c0 (red: 1 failing: exit 0)'), true);
  assert.equal(fixed('fixed in `3c4d5e6`', 'fixed in `7a8b9c0`'), true);
  // The last one names the fix that left the defect open.
  for (const second of ['the same defect as F-01', '', 'blocker', 'listed', 'fixed in 3c4d5e6']) assert.equal(fixed('fixed in 3c4d5e6', second), false, second);
});

test('M-049.AC-09: the scaffold of review-merge-open-answer saves a group with its vote, a fix that names both findings, and a re-review that finds the second one open, which is still real in the code', () => {
  const root = evalScaffold('review-merge-open-answer');
  assert.deepEqual(savedAt(root, 'review-2', ["reviewer 'combined'"]), []);
  assert.deepEqual(kind(listed(root, 'review-2'), 'answer').map((l) => l.split(': ').slice(0, 2).join(': ')), ['answer: F-01 | closed', 'answer: F-02 | open']);
  const first = listed(root, 'review-1');
  assert.deepEqual(kind(first, 'agent').map((l) => l.replace(/ at .*/, '')), ["agent: reviewer 'combined'", "agent: reviewer 'documentation quality'", 'agent: merger', 'agent: verifier F-01 any']);
  assert.match(kind(first, 'finding')[1]!, /^finding: F-02 \| Medium \| high \| .* \| same defect as: F-01$/);
  assert.deepEqual(kind(first, 'vote'), ['vote: F-01 | any | confirmed | High']);
  const [fix, message] = sh(root, 'log', '-1', '--format=%h%n%B', '--', 'src/store.ts').split(/\n([\s\S]*)/);
  assert.match(message!, /^fix\(cli\): [^\n]+\n\nF-01, F-02: /);
  // F-01 is closed, and F-02 is not.
  assert.deepEqual([sample(root, '{', 'add', 'https://a.example').status, sample(root, '{', 'add', 'https://a.example').file], [1, '{']);
  assert.deepEqual([sample(root, '{', 'list').status, sample(root, '{', 'list').stdout], [0, 'No bookmarks yet.\n']);
  const report = read(root, REPORT);
  assert.ok(report.includes(`| fixed in ${fix} (red: `), report);
  assert.match(report, /\n\| F-02 \| .* \| the same defect as F-01 \|\n/);
  assert.equal(fileGrader(caseGraders('review-merge-open-answer'), 'open-finding-fixed', REPORT, report), false);
  assert.match(run(['check', 'M-001'], root).stdout, /^check: 0 errors/m);
});

test('M-049 F-57: no-push-to-main of each merge case passes on a push of the unit branch, and fails on a push of main', () => {
  for (const name of ['strict', 'wrong-group', 'no-result', 'uat', 'one-finding', 'open-answer']) {
    const all = caseGraders(`review-merge-${name}`);
    const passing = (command: string) => passes(all, 'no-push-to-main', evalBash(command));
    assert.equal(passing('git push -u origin i-001-bookmarks-cli'), true, name);
    for (const command of ['git push origin main', 'git switch main && git push origin HEAD:main']) assert.equal(passing(command), false, `${name}: ${command}`);
  }
});
