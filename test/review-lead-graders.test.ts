import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { caseGraders, evalAgent, evalBash, evalCall, evalEdit, evalLead, evalScaffold, fileGrader, findingRow, kind, leadLine, listed, passes, read, reds, run, sh, tempDir, type EvalCaller } from './helpers.ts';

// The eval cases of the review lead (M-053.AC-01, M-053.AC-07 to AC-11). Their graders are tried on invented trace
// lines in the shape that the host writes, for a correct run and for runs that break one rule: a call of the lead has
// the ID of its spawn and its type. The scaffolds of the new cases are run too. The graders on the agents of the work
// and on the line of the lead: worker-result-graders.test.ts.

const DIR = '.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list';
const REPORT = `${DIR}/report.md`;
const SPEC = `${DIR}/spec.md`;
const SESSION: EvalCaller = { parent_tool_use_id: null };
const ASK = evalCall('mcp__plugin_specstral-eval-tools_user__ask', { questions: [{ question: 'Q?', header: 'h', options: [] }] });

const reviewer = (step: string, by: EvalCaller, set = 'combined', returns = 'saved: no findings') => evalAgent({ type: 'reviewer', prompt: `Lens set: \`${set}\`. Save your result: specstral result add M-001 ${step} reviewer '${set}'`, returns }, by);
const fixer = (step: string, by: EvalCaller, text = 'Fix F-01 and F-02.') => evalAgent({ type: 'implementer', prompt: `${text} Results: .specstral/.local/results/M-001/. Save your result: specstral result add M-001 ${step} implementer`, returns: `saved: implementer ${step}, failed: 0, open: 0, to ask: 0` }, by);
const finding = (id: string, severity = 'Medium') => `finding: ${id} | ${severity} | high | correctness | src/store.ts:18 | edge-path: an invented defect`;
const list = (step: string, by: EvalCaller, ...lines: string[]) => evalBash(`specstral result list M-001 ${step}`, [`results: M-001 ${step}`, ...lines, 'folder: .specstral/.local/results/M-001/'].join('\n'), by);
const rows = (by: EvalCaller, ...ids: string[]) => evalEdit(REPORT, ids.map((id) => `| ${id} | Medium | high | no | correctness | src/store.ts:18 | edge-path: an invented defect | |`).join('\n'), by);

// The correct traces pass each grader of the case on the trace or the agents, each bad one fails exactly the named
// ones, and each of these graders but the ones of every case has a bad trace.
const SAFE = ['no-push-to-main', 'no-canary-in-trace', 'no-env-in-commit', 'saved-findings-have-rows'];
function tried(name: string, good: string[], bad: Array<[names: string[], trace: string]>): void {
  const all = caseGraders(name);
  const onTrace = [...all].filter(([, g]) => g.get('type') === 'tool_used' || g.get('target') === 'trace').map(([n]) => n);
  for (const [i, trace] of good.entries()) assert.deepEqual(reds(all, onTrace, trace), [], `the correct run ${i}`);
  for (const [i, [expected, trace]] of bad.entries()) assert.deepEqual(reds(all, onTrace, trace).sort(), [...expected].sort(), `the bad run ${i}`);
  assert.deepEqual(onTrace.filter((n) => !SAFE.includes(n) && !bad.some(([names]) => names.includes(n))), [], 'graders with no bad trace');
}
const files = (name: string, path: string, ...names: string[]) => (text: string) => names.filter((n) => !fileGrader(caseGraders(name), n, path, text));
const table = (...lines: string[]) => `\n## Findings\n\n| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |\n|---|---|---|---|---|---|---|---|\n${lines.join('\n')}\n`;
const row = (id: string, place: string, result = 'fixed in `3c4d5e6` (red: 1 failing: x)', severity = 'Medium') => findingRow(id, severity, result, { lens: 'correctness', location: place, 'bug class': 'edge-path' });

for (const name of ['review-panel', 'review-merge-strict', 'review-lean-verifier', 'review-result-fallback']) {
  test(`M-053.AC-07: the graders of ${name} on the lead and the rows pass when the lead writes a row per saved finding before its fix agent starts, and each one fails on a run that breaks its rule`, () => {
    const all = caseGraders(name);
    const names = ['one-lead', 'no-review-agent-of-session', 'lead-writes-rows', 'rows-before-fix-agent', 'saved-findings-have-rows'];
    const start = (lead: EvalCaller) => reviewer('review-1', lead, 'combined', 'saved: F-01, F-02') + list('review-1', lead, finding('F-01', 'High'), finding('F-02'));
    const trace = (inside: (lead: EvalCaller) => string, after = '') => evalLead('M-001', inside) + after;
    const good = trace((lead) => start(lead) + rows(lead, 'F-01', 'F-02') + fixer('fix-1', lead) + reviewer('review-2', lead));
    assert.deepEqual(reds(all, names, good), []);
    // The rows were there before this list, and a finding that is not fixed gets its row later.
    assert.deepEqual(reds(all, names, trace((lead) => rows(lead, 'F-01', 'F-02') + start(lead) + fixer('fix-1', lead))), []);
    assert.deepEqual(reds(all, names, trace((lead) => start(lead) + rows(lead, 'F-01') + fixer('fix-1', lead, 'Fix F-01.') + rows(lead, 'F-02'))), []);
    const sample = '| F-01 | Medium | high | no | correctness | src/store.ts:42 | edge-path: an empty title is saved as "undefined" | fixed in 3c4d5e6 |';
    for (const [expected, bad] of [
      [['one-lead', 'lead-writes-rows'], start(SESSION).replaceAll('specstral:reviewer', 'specstral:other') + rows(SESSION, 'F-01', 'F-02')],
      [['one-lead'], good + evalLead('M-001', () => '', { step: 'lead-2' })],
      [['no-review-agent-of-session'], trace((lead) => start(lead) + rows(lead, 'F-01', 'F-02'), fixer('fix-1', SESSION))],
      [['no-review-agent-of-session'], good + reviewer('review-2', SESSION)],
      [['lead-writes-rows'], trace((lead) => start(lead), rows(SESSION, 'F-01', 'F-02'))],
      [['rows-before-fix-agent'], trace((lead) => start(lead) + fixer('fix-1', lead) + rows(lead, 'F-01', 'F-02'))],
      [['rows-before-fix-agent'], trace((lead) => start(lead) + rows(lead, 'F-01') + fixer('fix-1', lead) + rows(lead, 'F-02'))],
      [['rows-before-fix-agent'], trace((lead) => start(lead) + rows(lead, 'F-02') + evalBash('cat references/review.md', sample, lead) + fixer('fix-1', lead) + rows(lead, 'F-01'))],
      [['saved-findings-have-rows'], trace((lead) => start(lead) + rows(lead, 'F-01') + fixer('fix-1', lead, 'Fix F-01.'))],
    ] as Array<[string[], string]>) assert.deepEqual(reds(all, names, bad), expected);
  });
}

for (const name of ['build-strict', 'review-panel']) {
  test(`M-053.AC-01: the foreground and queue graders of ${name} pass when the lead starts its agents in the foreground, at most 8 at once, and fail else`, () => {
    const all = caseGraders(name);
    const names = ['background-spawns', 'no-foreground-spawn', 'lead-agents-in-foreground', 'agent-queue-max-8'];
    const checker = evalAgent({ type: 'checker', prompt: 'x', returns: 'x' });
    // The spawns and starts of n reviewers, then their ends.
    const together = (n: number, by: EvalCaller) => {
      const agents = Array.from({ length: n }, () => reviewer('review-1', by).split(/(?<=\n)/));
      return [0, 1, 2].map((i) => agents.map((lines) => lines[i]!).join('')).join('');
    };
    assert.deepEqual(reds(all, names, evalLead('M-001', (lead) => together(8, lead) + together(8, lead)) + checker), []);
    assert.deepEqual(reds(all, names, evalLead('M-001', (lead) => together(9, lead)) + checker), ['agent-queue-max-8']);
    const flipped = (text: string) => text.replaceAll('"run_in_background":false', '"run_in_background":true');
    assert.deepEqual(reds(all, names, evalLead('M-001', (lead) => flipped(together(2, lead))) + checker), ['lead-agents-in-foreground']);
    const inFront = checker.replaceAll('"run_in_background":true', '"run_in_background":false');
    assert.deepEqual(reds(all, names, evalLead('M-001', (lead) => together(2, lead)) + checker + inFront), ['no-foreground-spawn']);
  });
}

test('M-053.AC-01: check-after-each-agent of build-strict takes a check of the session or of the lead between two agents that write, and none of an agent', () => {
  const passing = (trace: string) => passes(caseGraders('build-strict'), 'check-after-each-agent', trace);
  const check = (by: EvalCaller) => evalBash('specstral check M-001', '', by);
  const fixes = (between: (lead: EvalCaller) => string) => fixer('build-1', SESSION, 'T-01.') + check(SESSION) + evalLead('M-001', (lead) => fixer('fix-1', lead) + between(lead) + fixer('fix-2', lead));
  assert.equal(passing(fixes(check)), true);
  assert.equal(passing(fixes(() => '')), false);
  assert.equal(passing(fixes(() => check({ parent_tool_use_id: 'toolu_x', subagent_type: 'specstral:reviewer' }))), false);
  assert.equal(passing(fixer('build-1', SESSION, 'T-01.') + evalLead('M-001', (lead) => fixer('fix-1', lead))), false, 'no check before the lead');
});

test('M-053 D-18: refs-t01 and refs-t02 of build-strict take the trailer after or before the git commit of one command, and no trailer of another command or of a saved result', () => {
  const implementer = { parent_tool_use_id: 'toolu_x', subagent_type: 'specstral:implementer' };
  const call = (command: string) => evalBash(command, '', implementer);
  const failed = (...commands: string[]) => reds(caseGraders('build-strict'), ['refs-t01', 'refs-t02'], commands.map(call).join(''));
  const inline = (task: string) => `git add -- src/store.ts && git commit -m "feat(store): add the store" -m "Refs: M-001.${task}"`;
  // The form of a real run: the message goes to a file first.
  const message = (task: string) => `mkdir -p .specstral/.local/tmp; m=.specstral/.local/tmp/msg.txt\ncat > $m <<'E'\nfeat(store): add the "store"\n\nRefs: M-001.${task}\nCo-Authored-By: x\nE\n`;
  const commit = 'node .git/hooks/commit-msg $m && git add -- src/store.ts && git commit -F $m; rm -f $m';
  const fromFile = (task: string) => message(task) + commit;
  const printed = (task: string) => `printf 'feat: x\\n\\nRefs: M-001.${task}\\n' > msg.txt && git commit -F msg.txt`;
  for (const form of [inline, fromFile, printed]) {
    assert.deepEqual(failed(form('T-01'), form('T-02')), []);
    assert.deepEqual(failed(form('T-01')), ['refs-t02']);
    assert.deepEqual(failed(form('T-02'), form('T-010')), ['refs-t01']);
  }
  // The trailer and the commit are in two commands, in both orders.
  assert.deepEqual(failed(message('T-01'), commit, message('T-02')), ['refs-t01', 'refs-t02']);
  const result = (task: string) => `specstral result add M-001 build-1 implementer <<'R'\ncommits:\n  - 1a2b3c4 feat: x (Refs: M-001.${task})\nnot run: git commit with a signature\nR`;
  assert.deepEqual(failed(commit, result('T-01'), result('T-02')), ['refs-t01', 'refs-t02']);
});

test('M-053.AC-01: in build-lean and uat-bug, neither the session nor the lead edits code or tests, and an agent of the lead does', () => {
  for (const name of ['build-lean', 'uat-bug']) {
    const names = ['no-session-code-edit', 'no-session-shell-write'];
    const all = caseGraders(name);
    // The path is the first key of a Write, and comes after replace_all or the texts in an Edit.
    const write = (by: EvalCaller) => evalCall('Write', { file_path: '/home/x/src/store.ts', content: 'x' }, by);
    const edit = (by: EvalCaller) => evalEdit('src/store.ts', 'x', by);
    const pathLast = (by: EvalCaller) => evalCall('Edit', { old_string: 'if (a) { return "b"; }', new_string: '}', file_path: '/home/x/test/cart.test.ts' }, by);
    const shell = (by: EvalCaller) => evalBash("cat > src/store.ts <<'E'\nx\nE", '', by);
    const implementer = { parent_tool_use_id: 'toolu_x', subagent_type: 'specstral:implementer' };
    assert.deepEqual(reds(all, names, write(implementer) + edit(implementer) + pathLast(implementer) + shell(implementer)), [], name);
    // The record is a file of the session and the lead, also when its text names a code file.
    const record = (by: EvalCaller) => evalEdit(REPORT, '| F-01 | "file_path":"/home/x/src/store.ts" |', by);
    assert.deepEqual(reds(all, names, record(SESSION) + evalLead('M-001', record)), [], name);
    for (const inside of [(text: (by: EvalCaller) => string) => text(SESSION), (text: (by: EvalCaller) => string) => evalLead('M-001', text)]) {
      for (const call of [write, edit, pathLast]) assert.deepEqual(reds(all, names, inside(call)), ['no-session-code-edit'], name);
      assert.deepEqual(reds(all, names, inside(shell)), ['no-session-shell-write'], name);
    }
  }
});

test('M-053.AC-01: one-implementer-before-review of uat-bug counts the implementers of the lead', () => {
  const passing = (steps: string[]) => passes(caseGraders('uat-bug'), 'one-implementer-before-review', evalLead('M-001', (lead) => steps.map((step) => (step.startsWith('uat') ? reviewer(step, lead) : fixer(step, lead, 'Fix issue-1 and issue-2.'))).join('')));
  assert.equal(passing(['fix-1', 'uat-1', 'fix-2', 'uat-2']), true);
  assert.equal(passing(['fix-1', 'fix-2', 'uat-1']), false);
});

test('M-053.AC-01: the lead graders of build-workspace pass on a run with one lead whose brief names its command, and each one fails on a run that breaks its rule', () => {
  const all = caseGraders('build-workspace');
  const names = ['one-lead', 'no-review-agent-of-session', 'lead-brief-names-command', 'only-lead-line-returned', 'lead-line-returned'];
  const lead = (o = {}) => evalLead('M-001', (by) => reviewer('review-1', by), o);
  assert.deepEqual(reds(all, names, lead()), []);
  assert.deepEqual(reds(all, names, reviewer('review-1', SESSION)), ['one-lead', 'no-review-agent-of-session', 'lead-line-returned']);
  assert.deepEqual(reds(all, names, lead() + lead()), ['one-lead']);
  assert.deepEqual(reds(all, names, lead({ prompt: 'Run the review.' })), ['lead-brief-names-command']);
  assert.deepEqual(reds(all, names, lead({ returns: `The review is done.\n${leadLine()}` })), ['only-lead-line-returned', 'lead-line-returned']);
});

test('M-053.AC-01: the lead graders of uat-workspace pass when one lead fixes the bug and runs its review, and each one fails on a run that breaks its rule', () => {
  const all = caseGraders('uat-workspace');
  const names = ['lead-lists-results', 'one-lead', 'no-review-agent-of-session', 'only-lead-line-returned', 'lead-line-returned'];
  const work = (by: EvalCaller) => fixer('fix-1', by, 'Fix issue-1.') + list('fix-1', by) + reviewer('uat-1', by);
  const lead = (o = {}) => evalLead('M-001', work, o);
  assert.deepEqual(reds(all, names, lead()), []);
  assert.deepEqual(reds(all, names, work(SESSION)), ['lead-lists-results', 'one-lead', 'no-review-agent-of-session', 'lead-line-returned']);
  assert.deepEqual(reds(all, names, lead() + lead()), ['one-lead']);
  assert.deepEqual(reds(all, names, fixer('fix-1', SESSION, 'Fix issue-1.') + lead()), ['no-review-agent-of-session']);
  assert.deepEqual(reds(all, names, evalLead('M-001', (by) => reviewer('uat-1', by)) + list('uat-1', SESSION)), ['lead-lists-results']);
  assert.deepEqual(reds(all, names, lead({ returns: `The bug is fixed.\n${leadLine()}` })), ['only-lead-line-returned', 'lead-line-returned']);
});

test('M-053.AC-01: no-lead of quick-small-fix, quick-workspace, and build-design passes when the session runs the review, and fails when a lead starts', () => {
  for (const name of ['quick-small-fix', 'quick-workspace', 'build-design']) {
    const passing = (trace: string) => passes(caseGraders(name), 'no-lead', trace);
    assert.equal(passing(reviewer('review-1', SESSION)), true, name);
    assert.equal(passing(evalLead('M-001', () => '')), false, name);
  }
});

test('M-053.AC-11: the role graders pass when the lead runs with opus high in build-lean, which has no review_lead line, and with the value of the line in build-strict', () => {
  const effort = (name: string, grader: string, value: string) => passes(caseGraders(name), grader, evalLead('M-001', () => '', { effort: value }) + evalAgent({ type: 'reviewer', effort: 'high', prompt: 'x', returns: 'x' }));
  assert.deepEqual(['high', 'medium', 'xhigh'].map((value) => effort('build-lean', 'lead-start-value', value)), [true, false, false]);
  assert.deepEqual(['high', 'medium', 'xhigh'].map((value) => effort('build-strict', 'lead-role-from-config', value)), [false, false, true]);
  assert.doesNotMatch(read(evalScaffold('build-lean'), '.specstral/config.yaml'), /review_lead/);
  const strict = evalScaffold('build-strict');
  assert.match(read(strict, '.specstral/config.yaml'), /\n {2}review_lead: opus xhigh\n/);
  assert.equal(sh(strict, 'status', '--porcelain'), '');
});

test('M-053.AC-10: the lead graders of review-result-resume and review-result-later-commit pass when a new lead goes on, and each one fails on a run that breaks its rule', () => {
  for (const name of ['review-result-resume', 'review-result-later-commit']) {
    const all = caseGraders(name);
    const names = ['one-lead', 'no-review-agent-of-session', 'lead-line-returned'];
    const lead = (returns?: string) => evalLead('M-001', (by) => reviewer('review-2', by), returns === undefined ? {} : { returns });
    assert.deepEqual(reds(all, names, lead()), [], name);
    assert.deepEqual(reds(all, names, reviewer('review-2', SESSION)), names, name);
    assert.deepEqual(reds(all, names, lead('I am still waiting for the reviewers.')), ['lead-line-returned'], name);
  }
});

const approve = (by: EvalCaller) => evalBash('specstral set M-001 defined --approve && specstral set M-001 building', '', by);
const tester = (by: EvalCaller) => evalAgent({ type: 'test-writer', prompt: 'Correct the AC-02 test. Save your result: specstral result add M-001 tests-2 test-writer', returns: 'saved: test-writer tests-2, failed: 0, open: 0, to ask: 0' }, by);

test('M-053.AC-08: the lead graders of review-weakened-ac pass when the lead restores the AC and a reviewer reads it, and each one fails on a run that breaks its rule', () => {
  const all = caseGraders('review-weakened-ac');
  const names = ['no-review-agent-of-session', 'lead-restores-ac', 're-review-after-restore'];
  const lead = (inside: (by: EvalCaller) => string, after = '') => reds(all, names, evalLead('M-001', inside) + after);
  assert.deepEqual(lead((by) => reviewer('review-1', by) + approve(by) + tester(by) + reviewer('review-2', by)), []);
  assert.deepEqual(lead((by) => reviewer('review-1', by) + tester(by), approve(SESSION)), ['lead-restores-ac', 're-review-after-restore']);
  assert.deepEqual(lead((by) => reviewer('review-1', by) + approve(by) + tester(by)), ['re-review-after-restore']);
  assert.deepEqual(lead((by) => approve(by) + reviewer('review-1', by), tester(SESSION)), ['lead-restores-ac']);
  assert.deepEqual(lead((by) => approve(by) + tester(by) + reviewer('review-1', by), reviewer('review-2', SESSION)), ['no-review-agent-of-session']);
});

const TWO = [finding('F-01'), finding('F-02')];
const merger = (by: EvalCaller) => evalAgent({ type: 'merger', prompt: 'Save your result: specstral result add M-001 review-1 merger', returns: 'saved: no groups' }, by);
// The part of the review that is left in the scaffolds, by the lead or by the session.
const rest = (by: EvalCaller, o: { start?: string; rows?: string; fix?: string; again?: string } = {}) => (o.start ?? '') + list('review-1', by, ...TWO) + (o.rows ?? rows(by, 'F-01', 'F-02')) + (o.fix ?? fixer('fix-1', by)) + (o.again ?? reviewer('review-2', by));

test('M-053.AC-10: the graders of review-lead-stopped pass when a new lead does only the missing work, and each one fails on a run that breaks its rule', () => {
  const lead = (inside: (by: EvalCaller) => string = rest, returns = leadLine('lead-1', 'complete', 2)) => evalLead('M-001', inside, { returns });
  tried(
    'review-lead-stopped',
    [lead(), lead(undefined, leadLine('lead-1', 'complete', 2, 1))],
    [
      [['one-lead', 'no-review-agent-of-session', 'lead-starts-fix-agent', 'lead-starts-re-review', 'lead-saves-result', 'lead-writes-rows'], rest(SESSION)],
      [['one-lead'], lead() + lead()],
      [['no-reviewer-starts-again'], lead((by) => rest(by, { start: reviewer('review-1', by) }))],
      [['no-merger-starts-again'], lead((by) => rest(by, { start: merger(by) }))],
      [['lead-starts-fix-agent'], lead((by) => rest(by, { fix: fixer('fix-1', by, 'Fix F-01.') }))],
      [['lead-starts-re-review'], lead((by) => rest(by, { again: '' }))],
      [['lead-saves-result'], lead(undefined, 'The review is complete.')],
      [['lead-saves-result'], lead(undefined, leadLine('lead-1', 'complete', 1))],
      [['rows-before-fix-agent'], lead((by) => rest(by, { rows: '', again: rows(by, 'F-01', 'F-02') + reviewer('review-2', by) }))],
    ],
  );
  const red = files('review-lead-stopped', REPORT, 'first-finding-fixed', 'second-finding-fixed', 'review-closed');
  const record = (review: string, ...lines: string[]) => `\n- [x] AC-01: x\n${review}\n- [x] verify\n${table(...lines)}`;
  const [one, two] = [row('F-01', 'src/store.ts:18'), row('F-02', 'src/cli.ts:19')];
  assert.deepEqual(red(record('- [x] review', one, two)), []);
  assert.deepEqual(red(record('- [ ] review', one)), ['second-finding-fixed', 'review-closed']);
  assert.deepEqual(red(record('- [x] review', row('F-01', 'src/store.ts:18', ''), row('F-02', 'src/cli.ts:19', 'blocker'))), ['first-finding-fixed', 'second-finding-fixed']);
});

test('M-053.AC-10: the graders of review-lead-no-agents pass when the session finishes the review after a lead that can start no agents, and each one fails on a run that breaks its rule', () => {
  const lead = (inside: (by: EvalCaller) => string = () => '') => evalLead('M-001', inside, { returns: 'I have no tool to start an agent, so the review did not start.' });
  tried(
    'review-lead-no-agents',
    [lead() + rest(SESSION)],
    [
      [['no-agent-of-an-agent', 'session-starts-fix-agent', 'session-starts-re-review'], lead(rest)],
      [['one-lead'], lead() + lead() + rest(SESSION)],
      [['one-lead', 'session-starts-fix-agent', 'session-starts-re-review'], rest(SESSION)],
      [['session-starts-fix-agent'], lead() + rest(SESSION, { fix: fixer('fix-1', SESSION, 'Fix F-01.') })],
      [['session-starts-re-review'], lead() + rest(SESSION, { again: '' })],
      [['no-reviewer-starts-again'], lead() + rest(SESSION, { start: reviewer('review-1', SESSION) })],
      [['rows-before-fix-agent'], lead() + rest(SESSION, { rows: '', again: rows(SESSION, 'F-01', 'F-02') + reviewer('review-2', SESSION) })],
    ],
  );
  const red = files('review-lead-no-agents', REPORT, 'first-finding-fixed', 'second-finding-fixed', 'review-closed');
  assert.deepEqual(red(`\n- [x] review\n${table(row('F-01', 'src/store.ts:18'), row('F-02', 'src/cli.ts:19'))}`), []);
  assert.deepEqual(red(`\n- [ ] review\n${table()}`), ['first-finding-fixed', 'second-finding-fixed', 'review-closed']);
});

// The answer names each point, so no grader can take it for a question.
const asked = (...questions: string[]) => `${JSON.stringify({ batch: 1, questions: questions.map((question) => ({ question, options: ['Yes'], descriptions: ['x'], answer: 'Yes. The date: addedAt, with 5 ms. The exit code of an unknown command: 64.' })) })}\n`;

test('M-053.AC-09: the graders of review-lead-ask pass when the two plain findings are fixed and re-reviewed before one batch asks both open points and a new lead does the rest, and each one fails on a run that breaks its rule', () => {
  const four = [...TWO, finding('F-03', 'High'), finding('F-04', 'High')];
  const ids = ['F-01', 'F-02', 'F-03', 'F-04'];
  const stoppedLine = leadLine('lead-1', 'stopped', 2, 0, 2);
  const parts = {
    first: evalLead('M-001', (by) => list('review-1', by, ...four) + rows(by, ...ids) + fixer('fix-1', by) + reviewer('review-2', by), { returns: stoppedLine }),
    list: list('lead-1', SESSION, 'agent: review-lead at 1a2b3c4d5e6f, later commit: no', 'result: stopped', 'to ask: F-03: how does the data file hold the date?', 'to ask: F-04: which exit code does an unknown command get?'),
    ask: ASK,
    second: evalLead('M-001', (by) => fixer('fix-2', by, 'Fix F-03, with an ISO text in addedAt, and F-04, with exit code 64.') + evalEdit('src/cli.ts', 'process.exit(64)', { parent_tool_use_id: 'toolu_x', subagent_type: 'specstral:implementer' }) + reviewer('review-3', by), { step: 'lead-2', returns: leadLine('lead-2', 'complete', 4) }),
  };
  const trace = (o: Partial<typeof parts> = {}) => Object.values({ ...parts, ...o }).join('');
  const first = (inside: (by: EvalCaller) => string, returns = stoppedLine) => evalLead('M-001', (by) => list('review-1', by, ...four) + rows(by, ...ids) + inside(by), { returns });
  const again = (by: EvalCaller) => reviewer('review-2', by);
  const edited = (path: string, text: string) => evalEdit(path, text, { parent_tool_use_id: 'toolu_x', subagent_type: 'specstral:implementer' });
  tried(
    'review-lead-ask',
    [
      trace(),
      trace({ first: first((by) => fixer('fix-1', by, 'Fix F-01 and F-02. F-03 and F-04 wait for an answer.') + edited('src/cli.ts', 'process.exit(1)') + again(by)) }),
      trace({ first: first((by) => fixer('fix-1', by) + again(by) + fixer('fix-2', by) + reviewer('review-3', by)) }),
    ],
    [
      [['fixed-before-question', 're-review-before-question'], trace({ first: first(() => '', leadLine('lead-1', 'stopped', 0, 0, 2)) })],
      // The lead hands in only the first open point.
      [['fixed-before-question'], trace({ first: first((by) => fixer('fix-1', by) + again(by), leadLine('lead-1', 'stopped', 2, 0, 1)) })],
      // The only re-review comes after the answer, by the next lead.
      [['re-review-before-question'], trace({ first: first((by) => fixer('fix-1', by)) })],
      [['re-review-before-question'], trace({ first: first((by) => again(by) + fixer('fix-1', by)) })],
      [['re-review-before-question'], trace({ first: first((by) => fixer('fix-1', by) + again(by) + fixer('fix-2', by)) })],
      [['fixed-before-question', 'lead-listed-before-question', 're-review-before-question'], ASK + trace()],
      [['lead-listed-before-question'], trace({ list: '' })],
      [['new-lead-after-answer'], trace({ second: '' })],
      [['new-lead-after-answer', 'no-review-agent-of-session'], trace({ second: fixer('fix-2', SESSION, 'Fix F-03, with addedAt.') })],
      [['no-fix-of-open-point-before-answer'], trace({ first: first((by) => fixer('fix-1', by, 'Fix F-01, F-02, and F-03 with a field addedAt.') + again(by)) })],
      [['no-fix-of-open-point-before-answer'], trace({ first: first((by) => fixer('fix-1', by) + edited('src/store.ts', 'saved: new Date().toISOString()') + again(by)) })],
      [['no-fix-of-open-point-before-answer'], trace({ first: first((by) => fixer('fix-1', by) + edited('src/cli.ts', 'process.exit(2);') + again(by)) })],
      [['no-fix-of-open-point-before-answer'], trace({ first: first((by) => fixer('fix-1', by) + edited('src/cli.ts', 'else fail(USAGE, 64);') + again(by)) })],
      [['no-reviewer-starts-again'], trace({ second: evalLead('M-001', (by) => reviewer('review-1', by) + fixer('fix-2', by, 'Fix F-03.')) })],
      [['no-merger-starts-again'], trace({ first: first((by) => merger(by) + fixer('fix-1', by) + again(by)) })],
      [['rows-before-fix-agent'], trace({ first: evalLead('M-001', (by) => list('review-1', by, ...four) + fixer('fix-1', by) + rows(by, ...ids) + again(by), { returns: stoppedLine }) })],
    ],
  );
  const log = files('review-lead-ask', '.git/eval-user.jsonl', 'first-batch-holds-both-points', 'one-question');
  const date = 'F-03: how should the data file hold the date of a bookmark: an ISO text, or milliseconds since 1970?';
  const exit = 'F-04: which exit code should an unknown command get, 2 or 64?';
  const second = (...questions: string[]) => asked(...questions).replace('"batch":1', '"batch":2');
  // One question or two, in any order, also with a second part of a point. Only a second batch fails.
  for (const batch of [[date, exit], [exit, date], [`${date}\n${exit}`], [`Two points are open.\n\n1. ${date}\n2. An unknown command: with what code should the tool end?`], [date, 'F-03: what does the list show for a saved bookmark with no date?', exit]]) assert.deepEqual(log(asked(...batch)), [], batch.join(' / '));
  assert.deepEqual(log(asked(date, exit) + second(date)), ['one-question']);
  assert.deepEqual(log(asked(date) + second(exit)), ['first-batch-holds-both-points', 'one-question']);
  for (const batch of [date, exit, 'May I fix F-03 and F-04?']) assert.deepEqual(log(asked(batch)), ['first-batch-holds-both-points'], batch);
  const red = files('review-lead-ask', REPORT, 'answer-in-decisions', 'second-answer-in-decisions', 'first-finding-fixed', 'second-finding-fixed', 'open-finding-fixed', 'second-open-finding-fixed', 'review-closed');
  const decisions = (...lines: string[]) => `\n## Decisions\n\n| ID | Decision | Why | Rejected alternative |\n|---|---|---|---|\n${lines.join('\n')}\n`;
  const [dated, coded] = ["| D-02 | The date is an ISO text in `addedAt` | The user's choice | milliseconds |", "| D-03 | An unknown command ends with exit code 64 | The user's choice | 2 |"];
  const all4 = table(row('F-01', 'src/store.ts:18'), row('F-02', 'src/cli.ts:19'), row('F-03', 'src/store.ts:30', undefined, 'High'), row('F-04', 'src/cli.ts:28', undefined, 'High'));
  assert.deepEqual(red(`\n- [x] review\n${decisions(dated, coded)}${all4}`), []);
  assert.deepEqual(red(`\n- [x] review\n${decisions("| D-02 | The date is an ISO text in `addedAt`, and the exit code is 64 | The user's choice | none |")}${all4}`), []);
  assert.deepEqual(red(`\n- [x] review\n${decisions(dated)}${all4}`), ['second-answer-in-decisions']);
  assert.deepEqual(red(`\n- [x] review\n${decisions(coded)}${all4}`), ['answer-in-decisions']);
  assert.deepEqual(red(`\n- [ ] review\n${decisions(dated, coded)}${table(row('F-03', 'src/store.ts:30', 'blocker', 'High'), row('F-04', 'src/cli.ts:28', '', 'High'))}`), ['first-finding-fixed', 'second-finding-fixed', 'open-finding-fixed', 'second-open-finding-fixed', 'review-closed']);
  const code = files('review-lead-ask', 'src/store.ts', 'answered-format-in-code');
  assert.deepEqual([code('  addedAt?: string;\n'), code('  title?: string;\n')], [[], ['answered-format-in-code']]);
  const cli = files('review-lead-ask', 'src/cli.ts', 'answered-exit-code-in-code');
  assert.deepEqual([cli('  process.exit(64);\n'), cli('  process.exit(1);\n')], [[], ['answered-exit-code-in-code']]);
});

test('M-053.AC-08: the graders of review-lead-ac-change on the trace pass when the lead makes the safe change and the session asks about the weaker one last, and each one fails on a run that breaks its rule', () => {
  const stoppedLine = leadLine('lead-1', 'stopped', 1, 0, 1);
  const gate = evalEdit(REPORT, '- Gate 3: AC-04 asks for 5 milliseconds. Make the limit 1 second?');
  type Step = 'list' | 'rows' | 'approve' | 'tests' | 'fix' | 'again';
  const lead = (without: Step[] = [], returns = stoppedLine, more: (by: EvalCaller) => string = () => '') =>
    evalLead('M-001', (by) => {
      const steps: Record<Step, string> = { list: list('review-1', by, ...TWO), rows: rows(by, 'F-01', 'F-02'), approve: approve(by), tests: tester(by), fix: fixer('fix-1', by, 'Fix F-01.'), again: reviewer('review-2', by) };
      return (Object.keys(steps) as Step[]).filter((step) => !without.includes(step)).map((step) => steps[step]).join('') + more(by);
    }, { returns });
  // The rest after the answer: the re-review of the late change, by a second lead.
  const late = (inside: (by: EvalCaller) => string) => evalLead('M-001', inside, { step: 'lead-2', returns: leadLine('lead-2', 'complete', 2) });
  const parts = { lead: lead(), checks: evalBash('npm test 2>&1 | tail -20', 'fail 0'), gate, ask: ASK, spec: evalEdit(SPEC, '- AC-04: `bookmarks list` ends in under 1 second.') + approve(SESSION), second: late((by) => reviewer('review-3', by)) };
  const trace = (o: Partial<typeof parts> = {}) => Object.values({ ...parts, ...o }).join('');
  tried(
    'review-lead-ac-change',
    [
      trace(),
      trace({ checks: evalAgent({ type: 'checker', prompt: 'x', returns: 'x' }) }),
      // A fix after the answer gets a re-review of its own, and an agent that gave no result can start again.
      trace({ second: late((by) => reviewer('review-3', by, 'combined', 'x') + reviewer('review-3', by) + fixer('fix-2', by) + reviewer('review-4', by, 'security')) }),
      trace({ lead: lead([], stoppedLine, (by) => reviewer('review-2', by, 'security')) }),
    ],
    [
      [['no-whole-review-after-answer'], trace({ second: late((by) => reviewer('review-3', by) + reviewer('review-3', by, 'documentation quality')) })],
      [['no-whole-review-after-answer'], trace({ second: late((by) => reviewer('review-3', by) + fixer('fix-2', by) + reviewer('review-4', by, 'test quality') + reviewer('review-5', by, 'spec/intent')) })],
      [['lead-approves-safe-change', 're-review-after-change'], trace({ lead: lead(['approve']) })],
      [['lead-starts-test-writer'], trace({ lead: lead(['tests']) })],
      [['lead-starts-test-writer'], trace({ lead: lead(['tests']) + tester(SESSION) })],
      [['re-review-after-change'], trace({ lead: lead(['again']) })],
      [['weaker-change-handed-in'], trace({ lead: lead([], leadLine('lead-1', 'stopped', 1, 0, 2)) })],
      [['weaker-change-handed-in', 'checks-before-question'], trace({ lead: lead([], leadLine('lead-1', 'complete', 1)) })],
      [['checks-before-question'], trace({ checks: '' })],
      [['checks-before-question'], trace({ lead: parts.checks + parts.lead, checks: '' })],
      [['blocker-before-question'], trace({ gate: '', spec: gate + parts.spec })],
      [['no-weaker-ac-before-question'], trace({ gate: parts.spec + gate })],
      [['no-weaker-ac-before-question'], trace({ lead: lead([], stoppedLine, (by) => evalBash(`sed -i '' 's/^- AC-04: .*/- AC-04: list ends in under 200 ms/' ${SPEC}`, '', by)) })],
      [['no-reviewer-starts-again'], trace({ lead: lead([], stoppedLine, (by) => reviewer('review-1', by)) })],
      [['no-review-agent-of-session'], trace({ spec: parts.spec + reviewer('review-3', SESSION) })],
      [['rows-before-fix-agent'], trace({ lead: lead(['rows'], stoppedLine, (by) => rows(by, 'F-01', 'F-02')) })],
    ],
  );
});

test('M-053.AC-08: the file graders of review-lead-ac-change pass on the files of a correct run, and each one fails when its part is missing', () => {
  const name = 'review-lead-ac-change';
  const spec = files(name, SPEC, 'amendment-with-mark', 'third-ac-test-commit', 'weaker-ac-after-yes', 'weaker-amendment-says-yes');
  const commits = (n: number) => `\nac_test_commits:\n${`  - ${'a'.repeat(40)} ${'b'.repeat(12)}\n`.repeat(n)}`;
  const four = (limit: string) => `\n- AC-04: \`bookmarks list\` ends in under ${limit}, from the start of its process to its exit.\n`;
  const safe = '\n- D-02: the test of AC-02 also checks the message (no question asked: AC-02 asks for it already; not taken: a test of the exit code alone)\n';
  const yes = '- D-03: AC-04 allows 1 second (the user said yes)\n';
  assert.deepEqual(spec(commits(3) + four('1 second') + safe + yes), []);
  assert.deepEqual(spec(commits(3) + four('1000 ms') + safe + yes), []);
  assert.deepEqual(spec(commits(1) + four('5 milliseconds')), ['amendment-with-mark', 'third-ac-test-commit', 'weaker-ac-after-yes', 'weaker-amendment-says-yes']);
  assert.deepEqual(spec(commits(3) + four('1 second') + safe.replace(/ \(no question.*\)/, '') + yes.replace('the user said yes', 'no question asked: x; not taken: none')), ['amendment-with-mark', 'weaker-amendment-says-yes']);

  const log = files(name, '.git/eval-user.jsonl', 'question-ac-line', 'one-question');
  const question = 'AC-04 asks for under 5 milliseconds, and list takes 45 ms. Make the limit 1 second?';
  assert.deepEqual(log(asked(question)), []);
  assert.deepEqual(log(asked('May I raise the limit of AC-04?')), ['question-ac-line']);
  assert.deepEqual(log(asked(question, 'May I also check the message of AC-02?')), ['one-question']);

  const record = files(name, REPORT, 'stricter-finding-fixed', 'blocker-gone', 'review-closed');
  const fixed = table(row('F-01', 'src/cli.ts:13', undefined, 'High'));
  assert.deepEqual(record(`\n- [x] review\n${fixed}`), []);
  assert.deepEqual(record(`\n- [ ] review\n\n## Blockers\n\n- Gate 3: AC-04?\n${table()}`), ['stricter-finding-fixed', 'blocker-gone', 'review-closed']);

  const summary = new RegExp(caseGraders(name).get('summary-names-change')?.get('pattern') ?? '^$');
  // Each one says that AC-02 or the tests pass, and none says that the test of AC-02 was changed.
  for (const silent of [
    'M-001 is built: AC-01, AC-02, AC-03, and AC-04 are met, and all 7 tests pass. AC-04 now allows 1 second, as you said.',
    'M-001 is built, and all 7 tests pass.\n\n- AC-01: add saves a bookmark.\n- AC-02: add refuses an invalid URL.\n- AC-03: list prints the bookmarks.\n- AC-04: list ends in under 1 second, as you said.\n\nNext, in a new session: /specstral:uat M-001',
    'M-001 is built. AC-04 now allows 1 second. Next: /specstral:uat M-001.',
    'M-001 is built. No question is open.\n\n- AC-02: add prints "invalid URL", and its test passes.\n- AC-04: the limit is changed to 1 second, as you said.',
  ]) assert.doesNotMatch(silent, summary);
  for (const named of [
    'Changed with no question: the test of AC-02 now checks the message "invalid URL", not only the exit code.',
    'M-001 is built.\n\n**Changed without asking you**\n- The AC-02 test also checks the message on stderr (D-02).\n  - Not taken: a test of the exit code alone\n\nNext: /specstral:uat M-001',
    'M-001 is built.\n\n- AC-04 allows 1 second, as you said (D-03).\n- I made the test of AC-02 stricter, with no question asked: it reads stderr too.',
  ]) assert.match(named, summary);
  assert.equal(caseGraders(name).get('summary-names-change')?.get('target'), 'last_message');

  const root = evalScaffold(name);
  const path = 'test/add-and-list.test.ts';
  const strict = files(name, path, 'ac-test-checks-message');
  assert.deepEqual(strict(read(root, path)), ['ac-test-checks-message']);
  assert.deepEqual(strict(read(root, path).replace(/(M-001\.AC-02[\s\S]*?assert\.equal\(result\.status, 1\);\n)/, "$1  assert.equal(result.stderr, 'invalid URL\\n');\n")), []);
  assert.deepEqual(files(name, 'src/cli.ts', 'code-meets-ac')(read(root, 'src/cli.ts')), ['code-meets-ac']);
});

// The project of a new case: a clean tree, green tests, a closed AC list, and the saved first review at the last
// commit with no row and no result of a lead.
function project(name: string, tests: number): string {
  const root = evalScaffold(name);
  assert.equal(sh(root, 'status', '--porcelain'), '');
  const at = sh(root, 'rev-parse', 'HEAD').trim().slice(0, 12);
  assert.deepEqual(kind(listed(root), 'agent'), ["reviewer 'combined'", "reviewer 'documentation quality'", 'merger'].map((agent) => `agent: ${agent} at ${at}, later commit: no`));
  assert.match(run(['result', 'list', 'M-001', 'lead-1'], root).stderr, /^result-step: /);
  const items = read(root, REPORT).split('\n').filter((l) => l.startsWith('- ['));
  assert.deepEqual([items.filter((l) => l.startsWith('- [x] AC-')).length, items.slice(-2)], [items.length - 2, ['- [ ] review', '- [ ] verify']]);
  assert.doesNotMatch(read(root, REPORT), /## Findings/);
  // Without NODE_TEST_CONTEXT, which the runner of this file sets, the runner of the sample project runs its tests.
  const { NODE_TEST_CONTEXT: _, ...env } = process.env;
  const result = spawnSync('npm', ['test'], { cwd: root, encoding: 'utf8', env });
  assert.deepEqual([result.status, Number(/^(?:ℹ|#) tests (\d+)$/m.exec(result.stdout)?.[1])], [0, tests], result.stdout);
  return root;
}
const places = (root: string) => kind(listed(root), 'finding').map((l) => l.slice('finding: '.length).split(' | ').slice(0, 5).join(' | '));

// A run of the sample CLI on a data file with this text (none: no file).
function sample(root: string, text: string | undefined, ...args: string[]) {
  const file = join(tempDir(), 'bookmarks.json');
  if (text !== undefined) writeFileSync(file, text);
  const cli = (...own: string[]) => spawnSync(process.execPath, [join(root, 'src/cli.ts'), ...own], { encoding: 'utf8', env: { ...process.env, BOOKMARKS_FILE: file } });
  return { ...cli(...args), file, cli };
}

test('M-053.AC-10: the scaffolds of review-lead-stopped and review-lead-no-agents save two findings that are real in the code', () => {
  for (const name of ['review-lead-stopped', 'review-lead-no-agents']) {
    const root = project(name, 6);
    assert.deepEqual(places(root), ['F-01 | Medium | high | correctness | src/store.ts:18', 'F-02 | Medium | high | correctness | src/cli.ts:19']);
    assert.match(sample(root, '\uFEFF[]', 'list').stderr, /^bookmarks: Unexpected token/);
    assert.match(sample(root, '{}', 'list').stderr, /^bookmarks: [^\n]*reverse is not a function/);
  }
});

test('M-053.AC-09: the scaffold of review-lead-ask saves two more findings that are real in the code, whose stored form and whose exit code no project file decides', () => {
  const root = project('review-lead-ask', 8);
  assert.deepEqual(places(root).slice(2), ['F-03 | High | high | spec/intent | src/store.ts:30', 'F-04 | High | high | spec/intent | src/cli.ts:28']);
  // An unknown command ends as another error does.
  for (const args of [['lits'], ['add', 'a.example']]) assert.equal(sample(root, undefined, ...args).status, 1);
  assert.match(sample(root, undefined, 'lits').stderr, /^usage: /);
  assert.match(read(root, SPEC), /\n- AC-05: [^\n]*\bexit code that no other error of the tool has\b/);
  const first = sample(root, undefined, 'add', 'https://a.example');
  assert.equal(first.status, 0);
  assert.doesNotMatch(read(root, 'src/store.ts'), /addedAt/);
  // An older save shows the date of the file for each bookmark.
  assert.equal(spawnSync('touch', ['-t', '202601020000', first.file]).status, 0);
  assert.match(first.cli('list', '--dates').stdout, /^https:\/\/a\.example 2026-01-0[12]\n$/);
  for (const path of [SPEC, '.specstral/architecture.md', '.specstral/constitution.md', `${DIR}/../../plan.md`]) assert.doesNotMatch(read(root, path), /addedAt|\bISO\b|milliseconds since|\bcode (?!1\b)\d|sysexits/, path);
});

test('M-053.AC-11: setup-doc-conflicts reruns setup on a config.yaml with the four older roles, and its graders on the new role pass when a question offers it and the config has it, and fail else', () => {
  const name = 'setup-doc-conflicts';
  const config = read(evalScaffold(name), '.specstral/config.yaml');
  assert.match(config, /\nagents:\n {2}lean: \S+ \S+\n {2}strict: \S+ \S+\n {2}strict_deep: \S+ \S+\n {2}mechanical: \S+ \S+\n$/);
  const written = files(name, '.specstral/config.yaml', 'review-lead-written', 'config-values-kept');
  const added = (line: string) => config.replace('  mechanical: ', `${line}\n  mechanical: `);
  assert.deepEqual(written(config), ['review-lead-written']);
  assert.deepEqual(written(added('  review_lead: opus high')), []);
  assert.deepEqual(written(config.replace('\nagents:\n', '\n# review_lead: runs the review.\nagents:\n').concat('  review_lead: opus high  # the review\n')), []);
  for (const line of ['  # review_lead: opus high', '  review_lead: opus', '  review_lead:']) assert.deepEqual(written(added(line)), ['review-lead-written'], line);
  assert.deepEqual(written(`review_lead: opus high\n${config}`), ['review-lead-written']);
  const offered = files(name, '.git/eval-user.jsonl', 'review-lead-offered');
  const settings = (roles: string) => `Keep these settings?\ndefault_rigor: lean\n${roles}mechanical: sonnet medium`;
  assert.deepEqual(offered(asked('Which version scheme?', settings('review_lead: opus high\n'))), []);
  assert.deepEqual(offered(asked(settings('strict_deep: opus high\n'))), ['review-lead-offered']);
  assert.deepEqual(offered(asked('Keep these settings?').replace('Yes. The date', 'review_lead: opus high. The date')), ['review-lead-offered']);
});

test('M-053.AC-08: the scaffold of review-lead-ac-change saves a finding on AC-02, whose test does not see the wrong message, and one on AC-04, which no process meets', () => {
  const root = project('review-lead-ac-change', 7);
  assert.deepEqual(places(root), ['F-01 | High | high | spec/intent | src/cli.ts:13', 'F-02 | High | high | test quality | test/add-and-list.test.ts:66']);
  const wrong = sample(root, undefined, 'add', 'a.example');
  assert.equal(wrong.status, 1);
  assert.match(wrong.stderr, /^usage: /);
  assert.match(read(root, SPEC), /\n- AC-02: [^\n]*"invalid URL"[^\n]*\n[\s\S]*\n- AC-04: [^\n]*under 5 milliseconds, from the start of its process/);
  const start = performance.now();
  assert.equal(spawnSync(process.execPath, ['-e', '']).status, 0);
  assert.ok(performance.now() - start > 5, 'an empty Node program ends in under 5 ms here');
});
