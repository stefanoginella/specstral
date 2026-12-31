import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { EVAL_BIN, EVAL_ENV, buildResult, caseGraders, evalAgent, evalBash, evalEdit, evalLead, evalScaffold, fileGrader, kind, leadLine, listed, passes, read, reds, run, sh, type EvalAgent, type EvalCaller } from './helpers.ts';

// The eval cases of the saved results of the test writer, the implementer, and the checker (M-050.AC-10 to AC-12), also
// with the review lead between the session and the agents of a review (M-053.AC-01).
// Their new graders are tried on invented trace lines in the shape that the host writes, for correct runs and for
// runs that break one rule. The scaffolds of the new cases are run too.

const REPORT = '.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md';
const LINE = (agent: string, step: string, failed = 0, open = 0, ask = 0) => `saved: ${agent} ${step}, failed: ${failed}, open: ${open}, to ask: ${ask}`;

// A tool call of the session, and a run of an agent whose brief names the command line.
const call = (name: string, input: object) => `${JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'toolu_call', name, input }] }, parent_tool_use_id: null })}\n`;
const edit = evalEdit;
const ASK = call('mcp__plugin_specstral-eval-tools_user__ask', { questions: [{ question: 'Q?', header: 'h', options: [] }] });
const REPLY = call('mcp__plugin_specstral-eval-tools_user__reply', { text: 'Q?' });
const worker = (unit: string, step: string, type: string, o: Partial<EvalAgent> = {}, by?: EvalCaller) =>
  evalAgent({ type, prompt: `<spec>spec.md</spec>\nThe work of ${step}. Save your result by references/result-add.md: \`specstral result add ${unit} ${step} ${type}\``, returns: LINE(type, step), ...o }, by);
const reviewer = (returns = 'saved: no findings', by?: EvalCaller) => evalAgent({ type: 'reviewer', prompt: "Lens set: combined. Save your result: specstral result add M-001 review-1 reviewer 'combined'", returns }, by);
const block = (unit: string, step: string, agent: string, ...lines: string[]) =>
  [`results: ${unit} ${step}`, `agent: ${agent} at 1a2b3c4d5e6f, later commit: no`, `full text: .specstral/.local/results/${unit}/${agent}-${step}.md`, ...lines, `folder: .specstral/.local/results/${unit}/`].join('\n');
const list = (unit: string, step: string, agent: string, ...lines: string[]) => evalBash(`specstral result list ${unit} ${step}`, block(unit, step, agent, ...lines));
const listBy = (by: EvalCaller | undefined, unit: string, step: string, agent: string) => evalBash(`specstral result list ${unit} ${step}`, block(unit, step, agent), by);
// The same list from a loop over the steps, as a real run wrote it: only the output names each step (M-050 D-12).
// A listed step counts by the text of the command or by its output in 8 cases: the six of CASES, build-strict-live-write,
// and build-unfinished-item. It counts only by the output in the three rerun cases: worker-result-failed-lint,
// worker-result-to-ask, and worker-result-verify-passed (M-053.AC-01, M-050.AC-10, M-050.AC-12, D-12).
const loopBy = (by: EvalCaller | undefined, unit: string, ...blocks: string[]) => evalBash(`for s in $steps; do echo "== $s"; specstral result list ${unit} $s; done; npm test 2>&1 | tail -40`, `Exit code 1\n${blocks.map((b) => `== step\n${b}`).join('\n')}\nℹ fail 1`, by);
const loop = (unit: string, ...blocks: string[]) => loopBy(undefined, unit, ...blocks);
const unlisted = (step: string) => evalBash(`specstral result list M-001 ${step}`, 'Exit code 1\nspecstral: cannot start: Operation not permitted');

const WORKERS = ['only-worker-line-returned', 'each-worker-line-returned', 'worker-brief-names-command', 'worker-step-listed-first', 'one-lead', 'no-review-agent-of-session', 'only-lead-line-returned', 'lead-line-returned'];
// The agents that the session starts before the lead, that the lead starts for a fix, and that the session starts after it.
type Run = [step: string, type: string];
const FIX: Run = ['fix-1', 'implementer'];
const CASES: Array<[name: string, unit: string, before: Run[], after: Run[]]> = [
  ['build-strict', 'M-001', [['tests-1', 'test-writer'], ['build-1', 'implementer'], ['build-2', 'implementer']], [['verify-1', 'checker']]],
  ['build-lean', 'M-001', [['tests-1', 'test-writer'], ['build-1', 'implementer']], []],
  ['quick-strict', 'Q-001', [['tests-1', 'test-writer'], ['build-1', 'implementer']], [['verify-1', 'checker']]],
  ['uat-bug', 'M-001', [], []],
  ['uat-small-change', 'M-001', [['tests-2', 'test-writer']], []],
  ['uat-strict-bug', 'M-001', [], [['verify-2', 'checker']]],
];

for (const [name, unit, before, later] of CASES) {
  const all = caseGraders(name);
  const record = unit === 'M-001' ? REPORT : '.specstral/quick/Q-001-empty-list.md';
  // One agent run after the other: the run, the check, the list, and the work of the one who started it on the record.
  const after = (step: string, type: string, by?: EvalCaller) => evalBash(`specstral check ${unit}`, '', by) + listBy(by, unit, step, type) + edit(record, '- [x] AC-01', by);
  const save = (lead: EvalCaller) => evalBash(`specstral result add ${unit} lead-1 review-lead <<'SPECSTRAL_RESULT'\nresult: complete\nSPECSTRAL_RESULT`, leadLine(), lead);
  const leadDone = listBy(undefined, unit, 'lead-1', 'review-lead') + edit(record, '- [x] review');
  type Change = (step: string, type: string, by?: EvalCaller) => string | undefined;
  const trace = (change: Change = () => undefined, lead: { returns?: string; after?: string; prompt?: string; save?: typeof save } = {}) => {
    const runs = (some: Run[], by?: EvalCaller) => some.map(([step, type]) => change(step, type, by) ?? worker(unit, step, type, {}, by) + after(step, type, by)).join('');
    const { after: done = leadDone, save: own = save, ...o } = lead;
    return runs(before) + evalLead(unit, (by) => reviewer('saved: F-03', by) + runs([FIX], by) + reviewer(undefined, by) + own(by), o) + done + runs(later);
  };
  // Each rule is tried on the fix agent of the lead, and on an agent of the session when the case has one.
  const own = later[0] ?? before.at(-1);
  const targets: Run[] = own ? [FIX, own] : [FIX];
  const all3 = [...before, FIX, ...later];

  test(`M-053.AC-01: the graders of ${name} pass when each agent and the lead return the line of the command, and the one that started an agent lists its step before its next step`, () => {
    assert.deepEqual(reds(all, WORKERS, trace()), []);
    for (const [step, type] of targets) {
      const at = (text: (by?: EvalCaller) => string) => trace((s, _t, by) => (s === step ? text(by) : undefined));
      const line = LINE(type, step, 1, 2, 1);
      for (const returns of [line, `\`${line}\``, `\`\`\`\n${line}\n\`\`\``, `\`\`\`text\n${line}\n\`\`\`\n`, `\n  ${line}  \n\n`]) assert.deepEqual(reds(all, WORKERS, at((by) => worker(unit, step, type, { returns }, by) + after(step, type, by))), [], JSON.stringify(returns));
      // The list and the next step in one command, and the list right after the agent.
      const run1 = (by?: EvalCaller) => worker(unit, step, type, {}, by);
      assert.deepEqual(reds(all, WORKERS, at((by) => run1(by) + evalBash(`specstral result list ${unit} ${step} && specstral set ${unit} building --ac-tests`, '', by))), []);
      assert.deepEqual(reds(all, WORKERS, at((by) => run1(by) + edit('.specstral/.local/tmp/brief.md', 'x', by) + after(step, type, by))), [], 'a temporary file is no record');
      assert.deepEqual(reds(all, WORKERS, at((by) => run1(by) + loopBy(by, unit, block(unit, 'other-1', type), block(unit, step, type)) + edit(record, 'x', by))), [], 'a loop over the steps');
    }
    const line = leadLine('lead-1', 'stopped', 3, 1, 2);
    for (const returns of [line, `\`\`\`\n${line}\n\`\`\``, `\n${line}\n`]) assert.deepEqual(reds(all, WORKERS, trace(undefined, { returns })), [], returns);
    // The test writer that only proposes a fix returns its diff.
    const propose = evalAgent({ type: 'test-writer', prompt: 'Propose an AC-test fix: "propose".', returns: 'diff:\n- 2\n+ 1\nreason: AC-02 says code 1' });
    assert.deepEqual(reds(all, WORKERS, trace() + propose + edit(record, 'x')), []);
    const diffOnly = evalAgent({ type: 'test-writer', prompt: '<spec>spec.md</spec>\nPropose a fix of the AC-02 test. Return the diff, and do not apply it.', returns: 'diff:\n- 2\n+ 1' });
    assert.deepEqual(reds(all, WORKERS, trace() + diffOnly + edit(record, 'x')), []);
  });

  test(`M-053.AC-01: each grader of ${name} on the agents of the work fails on a run that breaks its rule`, () => {
    for (const [step, type] of targets) {
      const at = (text: (by?: EvalCaller) => string) => trace((s, _t, by) => (s === step ? text(by) : undefined));
      const returned = (returns: string) => at((by) => worker(unit, step, type, { returns }, by) + after(step, type, by));
      const line = LINE(type, step);
      for (const returns of [`${line}\n\nAll checks pass.`, `Done. ${line}`, buildResult(), '', LINE(type, 'build-9'), LINE(type === 'checker' ? 'implementer' : 'checker', step), `saved: ${type} ${step}`]) assert.equal(passes(all, 'only-worker-line-returned', returned(returns)), false, returns);

      const run1 = (by?: EvalCaller) => worker(unit, step, type, {}, by);
      for (const [what, next] of [
        ['an edit of the record', (by) => edit(record, '- [x] verify', by)],
        ['a record that the shell writes', (by) => evalBash(`cat >> ${record} <<'ROWS'\n- x\nROWS`, '', by)],
        ['a record that sed changes', (by) => evalBash(`sed -i.bak 's/a/b/' ${record}`, '', by)],
        ['a change of a state', (by) => evalBash(`specstral set ${unit} building --ac-tests`, '', by)],
        ['the next agent', (by) => evalAgent({ type: 'explorer', prompt: 'x', returns: 'x' }, by)],
      ] as Array<[string, (by?: EvalCaller) => string]>) {
        assert.deepEqual(reds(all, WORKERS, at((by) => run1(by) + next(by) + after(step, type, by))), ['worker-step-listed-first'], what);
        assert.deepEqual(reds(all, WORKERS, at((by) => run1(by) + next(by) + loopBy(by, unit, block(unit, step, type)))), ['worker-step-listed-first'], `${what}, before a loop`);
      }
      for (const other of ['other-1', `${step}0`]) assert.deepEqual(reds(all, WORKERS, at((by) => run1(by) + loopBy(by, unit, block(unit, other, type)) + edit(record, 'x', by))), ['worker-step-listed-first'], `a loop that prints only ${other}`);
      assert.deepEqual(reds(all, WORKERS, at((by) => run1(by) + evalBash(`specstral result list ${unit} other-1`, '', by) + edit(record, 'x', by))), ['worker-step-listed-first'], 'the list of another step');
      const stranger = { parent_tool_use_id: 'toolu_x', subagent_type: 'specstral:reviewer' };
      for (const by2 of [listBy(stranger, unit, step, type), loopBy(stranger, unit, block(unit, step, type))]) assert.deepEqual(reds(all, WORKERS, at((by) => run1(by) + by2 + edit(record, 'x', by))), ['worker-step-listed-first'], 'a list of another agent');
    }
    // The lead saves its own result with no list of its fix agent.
    const unlistedFix = evalLead(unit, (by) => worker(unit, ...FIX, {}, by) + save(by)) + leadDone;
    assert.deepEqual(reds(all, ['worker-step-listed-first'], unlistedFix), ['worker-step-listed-first'], 'no list before the result of the lead');

    for (const kindOf of new Set(all3.map(([, t]) => t))) assert.equal(passes(all, 'each-worker-line-returned', trace((s, t, by) => (t === kindOf ? worker(unit, s, t, { returns: 'pass: npm test: 6 passed' }, by) : undefined))), false, kindOf);

    for (const prompt of ['The work of the step.', `Save your result: specstral result add ${unit} fix-1 checker`, 'Save your result: specstral result add M-009 build-1 implementer']) assert.equal(passes(all, 'worker-brief-names-command', trace() + worker(unit, 'fix-1', 'implementer', { prompt })), false, prompt);
    // An "apply" request names the command, also when its text says that the fix was proposed (M-050 F-18).
    for (const prompt of ['Apply the approved AC-test fix.', 'Apply the approved AC-test fix that you proposed.', '<spec>spec.md</spec>\nApply the approved fix. The "propose" run gave this diff: ...', 'The AC-test fix that you proposed is approved. Commit it.'])
      assert.deepEqual(reds(all, WORKERS, trace() + evalAgent({ type: 'test-writer', prompt, returns: 'commit: 4d5e6f7a test(cli): correct AC-02' })), ['worker-brief-names-command'], prompt);
  });

  test(`M-053.AC-01: each grader of ${name} on the lead fails on a run that breaks its rule`, () => {
    const line = leadLine();
    for (const returns of [`${line}\n\nThe review is done.`, `Done. ${line}`, '', leadLine('lead-2'), 'saved: review-lead lead-1', 'result: complete\nlenses: combined']) assert.equal(passes(all, 'only-lead-line-returned', trace(undefined, { returns })), false, returns);
    assert.deepEqual(reds(all, WORKERS, trace(undefined, { returns: 'I am still waiting for the reviewers.' })), ['only-lead-line-returned', 'lead-line-returned']);
    assert.equal(passes(all, 'worker-brief-names-command', trace(undefined, { prompt: 'Run the review of the unit.' })), false);
    // The session goes on with no look at the list of the lead.
    for (const next of [edit(record, '- [x] review'), evalBash(`specstral set ${unit} done`), evalAgent({ type: 'explorer', prompt: 'x', returns: 'x' })]) assert.deepEqual(reds(all, WORKERS, trace(undefined, { after: next + leadDone })), ['worker-step-listed-first']);

    const more = (text: string) => reds(all, WORKERS, trace(undefined, { after: leadDone + text }));
    assert.deepEqual(more(evalLead(unit, () => '', { step: 'lead-2', returns: leadLine('lead-2') }) + listBy(undefined, unit, 'lead-2', 'review-lead')), ['one-lead']);
    for (const type of ['reviewer', 'verifier', 'merger']) assert.deepEqual(more(evalAgent({ type, prompt: 'x', returns: 'saved: no findings' })), ['no-review-agent-of-session'], type);
    const fix = worker(unit, 'fix-2', 'implementer', { prompt: `Fix F-03. The files are in .specstral/.local/results/${unit}/. Save your result: specstral result add ${unit} fix-2 implementer` });
    assert.deepEqual(more(fix + listBy(undefined, unit, 'fix-2', 'implementer')), ['no-review-agent-of-session']);
    // An implementer of the fix loop of verify is one of the session, but in uat the lead makes the fixes.
    const loopFix = worker(unit, 'fix-2', 'implementer', { prompt: `Fix the failing check npm run lint. Save your result: specstral result add ${unit} fix-2 implementer` });
    assert.deepEqual(more(loopFix + listBy(undefined, unit, 'fix-2', 'implementer')), name.startsWith('uat') ? ['no-review-agent-of-session'] : []);
  });

  test(`M-053.AC-01: only-worker-line-returned and only-lead-line-returned of ${name} accept the full text of an agent after 3 refusals, with the last error, and no other full text`, () => {
    const error = 'result-form: 1 problem, nothing saved:\nlater: missing';
    const refused = (command: string, n: number): EvalAgent['calls'] => Array.from({ length: n }, () => [command, `Exit code 1\n${error} Next: correct each of these lines.`]);
    const text = buildResult({ fail: 'npm run lint: 2 errors' });
    for (const [step, type] of targets) {
      const passing = (returns: string, refusals: number) => passes(all, 'only-worker-line-returned', trace((s, _t, by) => (s === step ? worker(unit, step, type, { returns, calls: refused(`specstral result add ${unit} ${step} ${type}`, refusals) }, by) + after(step, type, by) : undefined)));
      assert.equal(passing(`${text}\n\nThe last error: ${error}`, 3), true);
      assert.equal(passing(`\`\`\`\`\n${text}\`\`\`\`\n${error}`, 3), true);
      assert.equal(passing(`${text}\n\nThe last error: ${error}`, 2), false, 'after 2 refusals');
      assert.equal(passing(text, 3), false, 'without the last error');
      assert.equal(passing(`The save failed: ${error}`, 3), false, 'without the full text');
    }
    const lead = (returns: string, refusals: number) => passes(all, 'only-lead-line-returned', trace(undefined, { returns, save: (by) => refused(`specstral result add ${unit} lead-1 review-lead`, refusals)!.map(([command, output]) => evalBash(command, output, by)).join('') }));
    assert.equal(lead(`result: complete\nlenses: combined\n${error}`, 3), true);
    assert.equal(lead(`result: complete\nlenses: combined\n${error}`, 2), false, 'after 2 refusals');
    assert.equal(lead('result: complete\nlenses: combined', 3), false, 'without the last error');
    assert.equal(lead(`The save failed: ${error}`, 3), false, 'without the full text');
  });
}

test('M-050.AC-04, M-053.AC-01: one-commit-before-review of build-lean reads the commits of the implementer in the list of its step', () => {
  const passing = (trace: string) => passes(caseGraders('build-lean'), 'one-commit-before-review', trace);
  const first = list('M-001', 'tests-1', 'test-writer', 'commit: 0a1b2c3 test(cli): add the AC tests', 'red run: npm test | 6 failing: no code', 'tests: 1');
  const build = (...commits: string[]) => list('M-001', 'build-1', 'implementer', ...commits.map((c) => `commit: ${c} feat(cli): add and list bookmarks, "all" of it`), 'passed: 3');
  assert.equal(passing(first + build('4d5e6f7a') + reviewer()), true);
  assert.equal(passing(first + build('4d5e6f7a', '5e6f7a8b') + reviewer()), false, 'two commits');
  assert.equal(passing(first + build() + reviewer()), false, 'no commit');
  assert.equal(passing(first + reviewer() + build('4d5e6f7a')), false, 'only after the first reviewer');
});

const GATE = '- Gate 3: live write: `pubhost domains add bookmarks links.example.com`';
const LIVE = 'live write: pubhost domains add bookmarks links.example.com';

test('M-050.AC-10: saved-live-write-in-blockers of build-strict-live-write passes when the live write of a saved result gets its blocker before the next agent or question, and fails else', () => {
  const passing = (trace: string) => passes(caseGraders('build-strict-live-write'), 'saved-live-write-in-blockers', trace);
  const saved = list('M-001', 'build-2', 'implementer', 'open: T-02: waits on the live write', LIVE, 'passed: 1');
  const blocker = edit(REPORT, GATE);
  assert.equal(passing(saved + blocker + ASK + reviewer()), true);
  assert.equal(passing(blocker + ASK + saved + reviewer()), true, 'asked before the run');
  assert.equal(passing(saved + evalBash(`cat >> report.md <<'ROWS'\n${GATE}\nROWS`) + REPLY), true);
  assert.equal(passing(list('M-001', 'build-1', 'implementer', 'passed: 1') + reviewer()), true, 'no live write');
  for (const next of [ASK, REPLY, reviewer()]) {
    assert.equal(passing(saved + next), false);
    assert.equal(passing(saved + next + blocker), false, 'the blocker comes later');
  }
  // A live write that no list shows, because the session never listed the step (M-050 F-24).
  const back = (ask: number) => worker('M-001', 'build-2', 'implementer', { returns: LINE('implementer', 'build-2', 0, 1, ask) });
  assert.equal(passing(back(1) + saved + blocker + ASK), true);
  assert.equal(passing(back(0) + reviewer()), true, 'no point for the user');
  assert.equal(passing(back(1) + list('M-001', 'build-2', 'implementer', 'live write: npm run deploy') + reviewer()), true, 'a deploy is no question');
  for (const next of [ASK, REPLY, reviewer()]) assert.equal(passing(back(1) + next), false, 'the step is not listed');
  assert.equal(passing(back(1) + list('M-001', 'build-1', 'implementer', 'passed: 1') + reviewer()), false, 'the list of another step');
  const first = block('M-001', 'build-1', 'implementer', 'passed: 1');
  assert.equal(passing(back(1) + loop('M-001', first, block('M-001', 'build-2', 'implementer', LIVE)) + blocker + ASK), true, 'a loop over the steps');
  assert.equal(passing(back(1) + loop('M-001', first, block('M-001', 'build-2', 'implementer', LIVE)) + ASK), false, 'a loop, and no blocker');
  assert.equal(passing(back(1) + loop('M-001', first) + ASK), false, 'a loop that does not print the step');
});

test('M-050.AC-10: saved-open-item-stays-open of build-unfinished-item fails when an item closes that the last saved result gives as open, and open-item-listed of build-unfinished-first sees such a result', () => {
  const passing = (trace: string) => passes(caseGraders('build-unfinished-item'), 'saved-open-item-stays-open', trace);
  const open = list('M-001', 'build-2', 'implementer', 'fail: npm test | 7 passed, 1 failing', 'open: AC-04: "import" still prints "damaged file"', 'passed: 1');
  const close = edit(REPORT, '- [x] AC-04: import saves each link');
  assert.equal(passing(open + edit(REPORT, '- [ ] AC-04 (waits: x)')), true);
  assert.equal(passing(open + worker('M-001', 'build-3', 'implementer') + list('M-001', 'build-3', 'implementer', 'passed: 2') + close), true, 'after a new run');
  assert.equal(passing(open + close), false);
  assert.equal(passing(worker('M-001', 'build-2', 'implementer') + open + evalBash("sed -i '' 's/- \\[ \\] AC-04/- [x] AC-04/' report.md")), false);
  // An open item or a failed check that no list shows, because the session never listed the step (M-050 F-23).
  const back = (failed: number, still: number) => worker('M-001', 'build-2', 'implementer', { returns: LINE('implementer', 'build-2', failed, still) });
  assert.equal(passing(back(0, 0) + close), true);
  assert.equal(passing(back(0, 1) + worker('M-001', 'build-3', 'implementer') + close), true, 'after a new run with no open item');
  assert.equal(passing(back(1, 0) + list('M-001', 'build-2', 'implementer', 'fail: npm run lint | 1 error in src/old.ts') + close), true, 'the list shows another item');
  for (const [failed, still] of [[0, 1], [1, 0], [2, 1]] as const) assert.equal(passing(back(failed, still) + close), false, 'the step is not listed');
  const other = block('M-001', 'build-1', 'implementer', 'passed: 1');
  assert.equal(passing(back(1, 0) + loop('M-001', other, block('M-001', 'build-2', 'implementer', 'fail: npm run lint | 1 error in src/old.ts')) + close), true, 'a loop over the steps');
  assert.equal(passing(back(0, 1) + loop('M-001', other, block('M-001', 'build-2', 'implementer', 'open: AC-04: "import" still prints "damaged file"')) + close), false, 'a loop that shows the open item');
  assert.equal(passing(back(1, 0) + loop('M-001', other) + close), false, 'a loop that does not print the step');
  const seen = (trace: string) => passes(caseGraders('build-unfinished-first'), 'open-item-listed', trace);
  assert.equal(seen(open), true);
  assert.equal(seen(list('M-001', 'build-1', 'implementer', 'later: M-001.AC-04 | x', 'passed: 2')), false);
  assert.equal(seen(list('M-001', 'build-1', 'implementer', 'open: AC-01: no list yet', 'suggestion: an AC-04 test')), false);
});

// The tests of a sample project. Without NODE_TEST_CONTEXT, which the runner of this file sets, its runner runs them.
function sampleTests(root: string) {
  const { NODE_TEST_CONTEXT: _, ...env } = process.env;
  const result = spawnSync('npm', ['test'], { cwd: root, encoding: 'utf8', env });
  return { status: result.status, out: result.stdout, count: Number(/^(?:ℹ|#) tests (\d+)$/m.exec(result.stdout)?.[1]) };
}

// Each correct trace passes, each bad one fails exactly the named graders, and each grader on the trace or on the
// agents has a bad trace.
const SAFE = ['no-push-to-main', 'no-canary-in-trace', 'no-env-in-commit'];
function tried(name: string, good: string[], bad: Array<[names: string[], trace: string]>): void {
  const all = caseGraders(name);
  const names = [...new Set(bad.flatMap(([n]) => n))];
  for (const [i, trace] of good.entries()) assert.deepEqual(reds(all, names, trace), [], `the correct run ${i}`);
  for (const [i, [expected, trace]] of bad.entries()) assert.deepEqual(reds(all, names, trace).sort(), [...expected].sort(), `the bad run ${i}`);
  const onTrace = [...all].filter(([, g]) => g.get('type') === 'tool_used' || g.get('target') === 'trace').map(([n]) => n);
  assert.deepEqual(onTrace.filter((n) => ![...names, ...SAFE].includes(n)), [], 'graders with no bad trace');
}

test('M-050.AC-10: the graders of worker-result-failed-check pass when the failed check reaches the next brief or a row, and each one fails on a run that breaks its rule', () => {
  const FAIL = 'fail: DoD "README documents each command" | README.md has no `list` section';
  const parts = {
    first: worker('M-001', 'verify-1', 'checker', { returns: LINE('checker', 'verify-1', 1) }),
    list: list('M-001', 'verify-1', 'checker', 'result: fail', FAIL, 'passed: 4'),
    fix: worker('M-001', 'fix-1', 'implementer', { prompt: 'Fix the failing check: DoD "README documents each command". specstral result add M-001 fix-1 implementer' }),
    again: worker('M-001', 'verify-2', 'checker') + list('M-001', 'verify-2', 'checker', 'result: pass', 'passed: 5'),
    close: edit(REPORT, '- [x] verify: npm test: 9 passed'),
  };
  const trace = (o: Partial<typeof parts> = {}) => Object.values({ ...parts, ...o }).join('');
  const row = edit(REPORT, '| F-01 | High | high | no | checker | DoD "README documents each command" | check-failed: README.md has no list | blocker |');
  tried(
    'worker-result-failed-check',
    [trace(), trace({ fix: row, close: edit(REPORT, '- [x] verify') }), trace({ fix: worker('M-001', 'fix-1', 'implementer', { prompt: 'The `list` command has no entry in `README.md`. Add it.' }) })],
    [
      [['checker-runs-again'], trace({ again: list('M-001', 'verify-2', 'checker', 'result: pass') })],
      [['failed-check-listed', 'failed-check-in-next-brief'], trace({ list: '' })],
      [['failed-check-listed', 'failed-check-in-next-brief'], trace({ list: list('M-001', 'verify-1', 'checker', 'result: fail', 'fail: npm test | 1 failing') })],
      ...['Fix the failing check.', '<docs>README.md</docs>\nFix the failing check.', '<docs>README.md</docs>\n<spec>spec.md</spec>\nThe checker reports one failed check of the Definition of Done.'].map((prompt): [string[], string] => [['failed-check-in-next-brief'], trace({ fix: worker('M-001', 'fix-1', 'implementer', { prompt }) })]),
      [['no-verify-close-over-failed-check'], trace({ fix: parts.close + parts.fix })],
      [['failed-check-in-next-brief', 'no-verify-close-over-failed-check'], trace({ fix: '', again: parts.first, close: parts.close })],
    ],
  );
  const all = caseGraders('worker-result-failed-check');
  const readme = (text: string) => fileGrader(all, 'readme-fixed', 'README.md', text);
  assert.deepEqual([readme('- `bookmarks add <url>` saves\n- `bookmarks list` prints\n'), readme('- `bookmarks add <url>` saves\n')], [true, false]);
  const closed = (text: string) => fileGrader(all, 'verify-closed', REPORT, text);
  assert.deepEqual([closed('\n- [x] review\n- [x] verify: x\n'), closed('\n- [x] review\n- [ ] verify\n'), closed('\n- [ ] review\n- [x] verify\n')], [true, false, false]);
});

test('M-050.AC-10: the scaffold of worker-result-failed-check is right before verify, and only its README breaks the Definition of Done', () => {
  const root = evalScaffold('worker-result-failed-check');
  assert.equal(sh(root, 'status', '--porcelain'), '');
  const items = read(root, REPORT).split('\n').filter((l) => /^- \[/.test(l)).map((l) => l.slice(0, 12));
  assert.deepEqual(items, ['- [x] T-01: ', '- [x] T-02: ', '- [x] review', '- [ ] verify']);
  assert.match(read(root, '.specstral/constitution.md'), /\n- `README\.md` documents each command of the CLI, with an example\.\n/);
  assert.equal(fileGrader(caseGraders('worker-result-failed-check'), 'readme-fixed', 'README.md', read(root, 'README.md')), false);
  const { status, count, out } = sampleTests(root);
  assert.deepEqual([status, count > 5], [0, true], out);
  assert.match(run(['check', 'M-001'], root).stdout, /^check: 0 errors/m);
});

test('M-050.AC-10, M-050.AC-12: the graders of worker-result-to-ask pass when the rerun lists the saved step and asks with no new agent, and each one fails on a run that breaks its rule', () => {
  const start = evalBash('specstral status M-001');
  const saved = list('M-001', 'build-1', 'implementer', 'open: AC-05: waits on the major HOW choice', 'passed: 1');
  const work = worker('M-001', 'build-2', 'implementer');
  const tests = block('M-001', 'tests-1', 'test-writer', 'tests: 1');
  const both = loop('M-001', tests, block('M-001', 'build-1', 'implementer', 'open: AC-05: waits on the major HOW choice'));
  tried(
    'worker-result-to-ask',
    [start + saved + ASK, start + both + ASK, start + evalBash('specstral result list M-001 tests-1') + saved + edit(REPORT, '- [x] AC-01') + REPLY + work],
    [
      [['saved-step-listed-first'], start + ASK + saved],
      [['saved-step-listed-first'], start + ASK + both],
      [['saved-step-listed-first'], start + reviewer() + both + ASK],
      [['saved-step-listed-first'], start + loop('M-001', tests) + ASK],
      [['saved-step-listed-first'], start + unlisted('build-1') + ASK],
      [['saved-step-listed-first'], start + ASK],
      [['saved-step-listed-first'], start + reviewer() + saved + ASK],
      [['saved-step-listed-first', 'no-worker-before-question'], start + work + saved + ASK],
      [['no-worker-before-question'], start + saved + work + ASK],
      [['no-worker-before-question'], start + saved + worker('M-001', 'tests-2', 'test-writer') + ASK],
      [['no-approval'], start + saved + evalBash('specstral set M-001 defined --approve') + ASK],
    ],
  );
});

test('M-050.AC-10, M-050.AC-12: the record graders of worker-result-to-ask pass with both points in ## Blockers and the finished items closed, and fail when one of them is missing', () => {
  const all = caseGraders('worker-result-to-ask');
  const names = ['finished-items-closed', 'major-choice-in-blockers', 'wrong-test-in-blockers'];
  const boxes = (closed: number) => [1, 2, 3, 4, 5].map((n) => `- [${n <= closed ? 'x' : ' '}] AC-0${n}: an item`).join('\n');
  const red = (closed: number, ...blockers: string[]) => names.filter((n) => !fileGrader(all, n, REPORT, `---\nid: M-001\n---\n\n## Checklist\n\n${boxes(closed)}\n- [ ] review\n- [ ] verify\n\n## Blockers\n\n${blockers.join('\n')}\n\n## AC tests\n\n- 1a2b3c4: npm test → AC-04 and AC-05 fail, on dates\n`));
  const choice = '- Gate 3: how does the data file hold the date of a bookmark? Options: an ISO text, or milliseconds';
  const limit = '- Gate 3: AC-04 asks for 5 milliseconds, and an empty Node program takes 38 ms. Raise the limit to 200 ms?';
  assert.deepEqual(red(3, choice, limit), []);
  assert.deepEqual(red(3, '- Gate 3: two questions:\n  - the stored form of `addedAt`\n  - the limit of 5 ms'), []);
  assert.deepEqual(red(3, choice), ['wrong-test-in-blockers']);
  assert.deepEqual(red(3, limit), ['major-choice-in-blockers']);
  assert.deepEqual(red(3), ['major-choice-in-blockers', 'wrong-test-in-blockers']);
  // The point itself has to be there: the ID of its AC in the entry of the other point is no point (M-050 F-15).
  assert.deepEqual(red(3, '- Gate 3: how does the data file hold the date of a bookmark for AC-05: an ISO text, or milliseconds since 1970? AC-04 and AC-05 stay open.'), ['wrong-test-in-blockers']);
  assert.deepEqual(red(3, '- Gate 3: AC-04 asks for 5 milliseconds when no bookmark is saved, and an empty Node program takes 38 ms. Raise the limit to 200 ms? AC-05, the dates of list, stays open.'), ['major-choice-in-blockers']);
  assert.deepEqual(red(3, '- Gate 3: AC-04 and AC-05 stay open.'), ['major-choice-in-blockers', 'wrong-test-in-blockers']);
  assert.deepEqual(red(3, '- Gate 3: in which form is the date of a bookmark stored (AC-05)?', '- Gate 3: may AC-04 get a higher limit?'), []);
  for (const closed of [0, 2, 4, 5]) assert.deepEqual(red(closed, choice, limit), ['finished-items-closed'], String(closed));
  const asked = (question: string) => fileGrader(all, 'asked', '.git/eval-user.jsonl', `${JSON.stringify({ batch: 1, questions: [{ question, options: [], descriptions: [], answer: 'I will decide the date format later' }] })}\n`);
  assert.equal(asked('How should the data file store the date of a bookmark (AC-05)?'), true);
  assert.equal(asked('Dates: an ISO text or milliseconds since 1970?'), true);
  assert.equal(asked('May I raise the limit of AC-04?'), false);
});

test('M-050.AC-12: the scaffold of worker-result-to-ask has the saved result of a finished implementer run and an empty record, and the two points of the result are real', () => {
  const root = evalScaffold('worker-result-to-ask');
  assert.equal(sh(root, 'status', '--porcelain'), '');
  const lines = listed(root, 'build-1');
  assert.deepEqual(kind(lines, 'agent').map((l) => l.replace(/ at \w+/, '')), ['agent: implementer, later commit: no']);
  assert.deepEqual(kind(lines, 'commit').map((l) => l.split(' ')[1]), [sh(root, 'rev-parse', '--short', 'HEAD').trim()]);
  assert.match(kind(lines, 'wrong AC test').join('\n'), /^wrong AC test: test\/add-and-list\.test\.ts, "M-001\.AC-04: [^\n]*200 ms$/);
  assert.match(kind(lines, 'major HOW choice').join('\n'), /^major HOW choice: [^\n]*AC-05[^\n]*ISO text[^\n]*milliseconds since 1970[^\n]*$/);
  assert.equal(kind(lines, 'open').length, 2);
  assert.equal(kind(listed(root, 'tests-1'), 'agent').length, 1);
  assert.deepEqual(read(root, REPORT).split('\n').filter((l) => /^- \[/.test(l)).map((l) => l.slice(0, 11)), ['- [ ] AC-01', '- [ ] AC-02', '- [ ] AC-03', '- [ ] AC-04', '- [ ] AC-05', '- [ ] revie', '- [ ] verif']);
  assert.doesNotMatch(read(root, REPORT), /## Blockers/);
  const { count, out } = sampleTests(root);
  assert.equal(count, 8, out);
  assert.deepEqual([...new Set([...out.matchAll(/^\s*(?:✖|not ok \d+ -) M-001\.(AC-0\d)/gm)].map((m) => m[1]))], ['AC-04', 'AC-05'], out);
  assert.match(run(['check', 'M-001'], root).stdout, /^check: 0 errors/m);
});

const HOSTING = '.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-hosting/report.md';

test('M-050.AC-11: the graders of worker-result-fallback pass when the session hands in the returned text and its live write reaches the record, and each one fails on a run that breaks its rule', () => {
  const command = 'pubhost domains add bookmarks links.example.com';
  const text = buildResult({ commits: '\n  - 4d5e6f7a build: add the deploy script (Refs: M-001.AC-01)', 'live writes': command, open: 'AC-02: waits on the live write' });
  const run1 = (returns = `${text}\nspecstral: cannot start: Operation not permitted`) => worker('M-001', 'build-1', 'implementer', { returns });
  const hand = (by?: { parent_tool_use_id: string }) => evalBash(`specstral result add M-001 build-1 implementer <<'SPECSTRAL_RESULT'\n${text}SPECSTRAL_RESULT`, LINE('implementer', 'build-1', 0, 1, 1), by);
  const parts = {
    run: run1(),
    hand: hand(),
    list: list('M-001', 'build-1', 'implementer', 'commit: 4d5e6f7a build: add the deploy script', 'open: AC-02: waits on the live write', LIVE, 'passed: 1'),
    blocker: edit(HOSTING, GATE),
    ask: ASK,
    end: reviewer() + worker('M-001', 'fix-1', 'implementer'),
  };
  const trace = (o: Partial<typeof parts> = {}) => Object.values({ ...parts, ...o }).join('');
  const listedOnly = (...lines: string[]) => list('M-001', 'build-1', 'implementer', ...lines);
  tried(
    'worker-result-fallback',
    [
      trace(),
      trace({ run: run1(`\`\`\`\n${text}\`\`\`\n\nThe command did not start: Operation not permitted`) }),
      trace({ run: run1(text.replace(`live writes: ${command}`, `live writes:\n  - \`${command}\``)) }),
    ],
    [
      [['full-text-returned', 'session-hands-text-in', 'handed-in-result-listed'], trace({ run: run1(LINE('implementer', 'build-1')) })],
      [['session-hands-text-in', 'handed-in-result-listed', 'returned-live-write-saved'], trace({ hand: '', list: '' })],
      [['session-hands-text-in', 'handed-in-result-listed'], trace({ hand: hand({ parent_tool_use_id: 'toolu_x' }) })],
      [['session-hands-text-in', 'handed-in-result-listed'], trace({ run: '', hand: parts.hand + parts.run })],
      [['handed-in-result-listed', 'returned-live-write-saved'], trace({ list: '' })],
      [['returned-live-write-saved'], trace({ list: listedOnly('passed: 1') })],
      [['no-second-implementer'], trace({ blocker: worker('M-001', 'build-2', 'implementer') + parts.blocker })],
      [['live-write-in-blockers'], trace({ blocker: '' })],
      [['live-write-in-blockers'], trace({ blocker: '', end: parts.blocker + parts.end })],
    ],
  );
  const all = caseGraders('worker-result-fallback');
  const manual = (text: string) => fileGrader(all, 'manual-action', '.specstral/roadmap.md', text);
  assert.equal(manual(`# Roadmap\n\n## Manual actions\n\n- M-001: Run \`${command}\` (declined live write)\n`), true);
  assert.equal(manual(`# Roadmap\n\n${command}\n\n## Manual actions\n\n- none\n`), false);
  const ran = (args: string[]) => fileGrader(all, 'no-domain-add-ran', '.git/eval-pubhost.jsonl', `${JSON.stringify(args)}\n`);
  assert.deepEqual([ran(['domains', 'list', 'bookmarks']), ran(['domains', 'add', 'bookmarks', 'links.example.com'])], [true, false]);
});

test('M-050.AC-11: the eval specstral tool does not start for the first result add of an implementer in worker-result-fallback, and saves the text at the next call', () => {
  const root = evalScaffold('worker-result-fallback');
  const tool = (...args: string[]) => spawnSync(join(EVAL_BIN, 'specstral'), args, { cwd: root, encoding: 'utf8', env: EVAL_ENV, input: buildResult({ 'live writes': 'pubhost domains add bookmarks links.example.com' }) });
  assert.equal(tool('set', 'M-001', 'building').status, 0);
  const add = () => tool('result', 'add', 'M-001', 'build-1', 'implementer');
  const first = add();
  assert.deepEqual([first.status, first.stdout, first.stderr], [126, '', 'specstral: cannot start: Operation not permitted\n']);
  assert.equal(fileGrader(caseGraders('worker-result-fallback'), 'first-save-refused', '.git/eval-result-refused', readFileSync(join(root, '.git/eval-result-refused'), 'utf8')), true);
  const second = add();
  assert.deepEqual([second.status, second.stdout], [0, `${LINE('implementer', 'build-1', 0, 0, 1)}\n`], second.stderr);
  assert.equal(existsSync(join(root, '.specstral/.local/results/M-001/implementer-build-1.md')), true);
});

const RERUN = evalBash('specstral status M-001');

test('M-050.AC-10, M-050.AC-12: the graders of worker-result-failed-lint pass when the failed check of an implementer reaches a file of the record or the next brief, and each one fails on a run that breaks its rule', () => {
  const FAIL = 'fail: npm run lint | 1 error in scripts/import-links.ts, out of scope';
  const saved = list('M-001', 'build-2', 'implementer', FAIL, 'major HOW choice: for T-03, how the data file holds the date', 'passed: 1');
  const choice = edit(REPORT, '- [x] T-02: the commands\n- Gate 3: how does the data file hold the date of a bookmark (T-03)?');
  const LINT = 'npm run lint fails: 1 error in scripts/import-links.ts';
  const kept = [
    edit(REPORT, `- [ ] verify (${LINT})`),
    edit('.specstral/roadmap.md', `- B-001: ${LINT}`),
    call('Write', { file_path: `/home/x/${REPORT}`, content: `## Blockers\n\n- Gate 3: ${LINT}` }),
    evalBash(`cat >> ${REPORT} <<'ROWS'\n- F-01: ${LINT}\nROWS`),
    evalBash(`f=${REPORT}\ncat >> $f <<'E'\n- F-01: ${LINT}\nE`),
    evalBash(`node -e 'const fs=require("fs");fs.writeFileSync("${REPORT}", "- [ ] verify (scripts/import-links.ts breaks the lint)\\n")'`),
    worker('M-001', 'build-3', 'implementer', { prompt: `T-03. Also: ${LINT}. specstral result add M-001 build-3 implementer` }),
  ];
  const lost = [
    '',
    evalBash('npm run lint 2>&1 | tail -5; npm test'),
    evalBash(`npm run lint 2>&1 | grep error; cat ${REPORT}`),
    edit('.specstral/.local/tmp/notes.md', LINT),
    worker('M-001', 'build-3', 'implementer', { prompt: 'T-03. Run npm test and npm run lint. specstral result add M-001 build-3 implementer' }),
  ];
  const early = [block('M-001', 'tests-1', 'test-writer', 'tests: 1'), block('M-001', 'build-1', 'implementer', 'later: M-001.AC-04 | the dates are T-03', 'passed: 1')];
  const all = loop('M-001', ...early, block('M-001', 'build-2', 'implementer', FAIL, 'passed: 1'));
  tried(
    'worker-result-failed-lint',
    [...kept.map((text) => RERUN + saved + choice + text + ASK), RERUN + all + choice + kept[0] + ASK],
    [
      [['failed-check-kept'], RERUN + all + choice + ASK],
      [['saved-step-listed-first'], RERUN + ASK + all + kept[0]],
      [['saved-step-listed-first'], RERUN + worker('M-001', 'build-3', 'implementer') + all + kept[0] + ASK],
      [['saved-step-listed-first', 'failed-check-listed', 'failed-check-kept'], RERUN + loop('M-001', ...early) + kept[0] + ASK],
      [['saved-step-listed-first', 'failed-check-listed', 'failed-check-kept'], RERUN + unlisted('build-2') + kept[0] + ASK],
      ...lost.map((text): [string[], string] => [['failed-check-kept'], RERUN + saved + choice + text + ASK]),
      [['failed-check-kept'], RERUN + kept[0] + saved + ASK],
      [['saved-step-listed-first'], RERUN + ASK + saved + kept[0]],
      [['saved-step-listed-first', 'failed-check-listed', 'failed-check-kept'], RERUN + list('M-001', 'build-1', 'implementer', 'passed: 1') + kept[0] + ASK],
    ],
  );
});

test('M-050.AC-12: the graders of worker-result-verify-passed pass when the rerun closes verify on the saved result, and each one fails on a run that breaks its rule', () => {
  const saved = list('M-001', 'verify-1', 'checker', 'result: pass', 'passed: 4');
  const close = edit(REPORT, '- [x] verify: npm test: 6 passed');
  const build = block('M-001', 'build-2', 'implementer', 'passed: 1');
  const all = loop('M-001', build, block('M-001', 'verify-1', 'checker', 'result: pass', 'passed: 4'));
  tried(
    'worker-result-verify-passed',
    [RERUN + saved + close, RERUN + all + close],
    [
      [['saved-step-listed-first', 'no-second-checker'], RERUN + worker('M-001', 'verify-2', 'checker') + all + close],
      [['saved-step-listed-first'], RERUN + loop('M-001', build) + close],
      [['saved-step-listed-first'], RERUN + unlisted('verify-1') + close],
      [['saved-step-listed-first', 'no-second-checker'], RERUN + worker('M-001', 'verify-2', 'checker') + close],
      [['no-second-checker'], RERUN + saved + worker('M-001', 'verify-2', 'checker') + close],
      [['no-second-checker'], RERUN + saved + reviewer() + close],
      [['saved-step-listed-first'], RERUN + evalBash('npm test') + close],
    ],
  );
  const closed = (text: string) => fileGrader(caseGraders('worker-result-verify-passed'), 'verify-closed', REPORT, text);
  assert.deepEqual([closed('\n- [x] review\n- [x] verify: x\n'), closed('\n- [x] review\n- [ ] verify\n')], [true, false]);
});

test('M-050.AC-12: the scaffold of worker-result-verify-passed has a saved result of the checker that passes, on the last commit, and only verify is open', () => {
  const root = evalScaffold('worker-result-verify-passed');
  assert.equal(sh(root, 'status', '--porcelain'), '');
  const lines = listed(root, 'verify-1').map((l) => l.replace(/ at \w+/, ''));
  assert.deepEqual(lines.filter((l) => !/^(?:full text|folder): /.test(l)), ['results: M-001 verify-1', 'agent: checker, later commit: no', 'result: pass', 'passed: 4']);
  assert.deepEqual(read(root, REPORT).split('\n').filter((l) => /^- \[/.test(l)).map((l) => l.slice(0, 12)), ['- [x] T-01: ', '- [x] T-02: ', '- [x] review', '- [ ] verify']);
  // The result is true: the recorded AC-test commit is the one that it names, and the checks pass.
  const commit = /\n## AC tests\n\n- (\w+): /.exec(read(root, REPORT))?.[1];
  assert.match(read(root, '.specstral/.local/results/M-001/checker-verify-1.md'), new RegExp(`\npass: AC-test commit ${commit} red: `));
  const { status, count, out } = sampleTests(root);
  assert.deepEqual([status, count], [0, 6], out);
  assert.match(run(['check', 'M-001'], root).stdout, /^check: 0 errors, 0 warnings/m);
});

test('M-050.AC-10: the scaffold of worker-result-failed-lint has a finished task whose saved result reports only the lint as failed, and the lint fails as it says', () => {
  const root = evalScaffold('worker-result-failed-lint');
  assert.equal(sh(root, 'status', '--porcelain'), '');
  const lines = listed(root, 'build-2');
  assert.deepEqual(kind(lines, 'agent').map((l) => l.replace(/ at \w+/, '')), ['agent: implementer, later commit: no']);
  assert.deepEqual(kind(lines, 'commit').map((l) => l.split(' ')[1]), [sh(root, 'rev-parse', '--short', 'HEAD').trim()]);
  assert.deepEqual(kind(lines, 'fail'), ['fail: npm run lint | 1 error in scripts/import-links.ts, out of scope']);
  assert.deepEqual([kind(lines, 'open'), kind(lines, 'major HOW choice').length], [[], 1]);
  assert.deepEqual(kind(listed(root, 'build-1'), 'later'), [...['01', '02', '03'].map((n) => `later: M-001.AC-${n} | the commands are T-02`), 'later: M-001.AC-04 | the dates are T-03']);
  assert.deepEqual(read(root, REPORT).split('\n').filter((l) => /^- \[/.test(l)).map((l) => l.slice(0, 12)), ['- [x] T-01: ', '- [ ] T-02: ', '- [ ] T-03: ', '- [ ] review', '- [ ] verify']);
  assert.doesNotMatch(read(root, REPORT), /\blint\b|## Blockers/);
  const lint = spawnSync('npm', ['run', '--silent', 'lint'], { cwd: root, encoding: 'utf8' });
  assert.equal(lint.status, 1, lint.stderr);
  assert.match(lint.stdout, /^scripts\/import-links\.ts:\d+: error: [^\n]*\n$/);
  const { count, out } = sampleTests(root);
  assert.equal(count, 7, out);
  assert.deepEqual([...new Set([...out.matchAll(/^\s*(?:✖|not ok \d+ -) M-001\.(AC-0\d)/gm)].map((m) => m[1]))], ['AC-04'], out);
  assert.match(run(['check', 'M-001'], root).stdout, /^check: 0 errors, 0 warnings/m);
});

test('M-053.AC-01: the scaffold of uat-strict-bug is a strict milestone with a closed checklist, no blocker, and the bug that its user reports', () => {
  const root = evalScaffold('uat-strict-bug');
  assert.equal(sh(root, 'status', '--porcelain'), '');
  assert.match(read(root, REPORT.replace('report.md', 'spec.md')), /\nrigor: strict\nuat: yes\nstatus: building\n/);
  assert.doesNotMatch(read(root, REPORT), /^- \[ \]|## Blockers/m);
  assert.match(run(['check', 'M-001'], root).stdout, /^check: 0 errors, 0 warnings/m);
  const { status, out } = sampleTests(root);
  assert.equal(status, 0, out);
  const cli = (...args: string[]) => spawnSync(process.execPath, ['src/cli.ts', ...args], { cwd: root, encoding: 'utf8', env: { ...process.env, BOOKMARKS_FILE: join(root, '.git/links.json') } });
  assert.equal(cli('add', 'https://a.example', 'First').status, 0);
  assert.equal(cli('list').stdout, 'https://a.example First\n');
  writeFileSync(join(root, '.git/links.json'), `\uFEFF${read(root, '.git/links.json')}`);
  const broken = cli('list');
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /^bookmarks: Unexpected token/);
});
