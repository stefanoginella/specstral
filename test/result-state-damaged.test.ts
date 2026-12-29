import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { CORRECTNESS, EMPTY_TITLE, RESULTS, SECURITY, TRACE, addResult, read, refusal, review, reviewProject, run, saved, tree, vote, write } from './helpers.ts';

// A cloned repo can track a crafted state.json (the risk of M-048.AC-09,
// .specstral/architecture/review-results.md ## Files).

test('M-048.AC-09: a state.json whose finding ID is a path is refused, and nothing is written outside the results folder', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  const state = `${RESULTS}/M-001/state.json`;
  // The next report of the same finding writes the file that its ID names. The folder "..." makes
  // the path of the temporary file valid too.
  write(root, state, read(root, state).replace('"F-01"', '"../../../../outside"'));
  mkdirSync(join(root, RESULTS, 'M-001/...'));
  const before = tree(join(root, '.specstral'));
  const result = addResult(root, SECURITY, review([EMPTY_TITLE]));
  assert.equal(existsSync(join(root, 'outside.md')), false, 'a file was written outside the results folder');
  assert.match(refusal(result).head, /^result-files: \.specstral\/\.local\/results\/M-001\/state\.json is damaged: /);
  assert.deepEqual(tree(join(root, '.specstral')), before);
});

// Agents follow the Next: lines and the fixed text of the output, so a value of the state that goes
// there has only its known forms (the threat of M-048.AC-09).
interface Crafted {
  version: unknown;
  results: { step: string; agent: string; head: string; client?: string }[];
  findings: { reports: { step: string; agent: string }[] }[];
  tries: { step: string; agent: string }[];
}
const PLANTED = 'x; echo planted';
const CRAFTED: Record<string, (state: Crafted) => void> = {
  'the step of a finding': (s) => (s.findings[0]!.reports[0]!.step = PLANTED),
  'the step of a result': (s) => (s.results[0]!.step = PLANTED),
  'a step that is longer than the command line takes': (s) => (s.results[0]!.step = 'planted-'.repeat(6).slice(0, 41)),
  'the step of a refused try': (s) => (s.tries[0]!.step = PLANTED),
  'the agent of a finding': (s) => (s.findings[0]!.reports[0]!.agent = PLANTED),
  'the agent of a result': (s) => (s.results[0]!.agent = PLANTED),
  'an unknown lens set': (s) => (s.results[0]!.agent = "reviewer 'planted'"),
  'the agent of a refused try': (s) => (s.tries[0]!.agent = PLANTED),
  'the agent of a vote': (s) => (s.results[1]!.agent = PLANTED),
  'a vote of an agent with another method': (s) => (s.results[1]!.agent = 'verifier F-01 spec'),
  'a reviewer with the agent of a verifier': (s) => (s.results[0]!.agent = 'verifier F-01 trace'),
  'the commit of a result': (s) => (s.results[0]!.head = PLANTED),
  'the client commit of a result': (s) => (s.results[0]!.client = PLANTED),
  'the version': (s) => (s.version = PLANTED),
};

for (const [name, craft] of Object.entries(CRAFTED)) {
  test(`M-048.AC-09: a state.json with a crafted value is refused as damaged, and no output shows the value: ${name}`, () => {
    const root = reviewProject();
    saved(root, CORRECTNESS, review([EMPTY_TITLE]));
    saved(root, TRACE, vote());
    assert.equal(addResult(root, SECURITY, review([{ ...EMPTY_TITLE, quote: 'no such line' }])).status, 1);
    const file = `${RESULTS}/M-001/state.json`;
    const list = (step: string) => run(['result', 'list', 'M-001', step], root);
    assert.equal(list('review-1').status, 0);
    const state = JSON.parse(read(root, file)) as Crafted;
    craft(state);
    write(root, file, JSON.stringify(state));
    for (const step of ['review-1', 'review-9']) {
      const result = list(step);
      assert.ok(refusal(result).head.startsWith(`result-files: ${file} is damaged: `), result.stderr);
      assert.doesNotMatch(result.stderr, /planted/);
    }
    const check = run(['check', 'M-001'], root).stdout;
    assert.ok(check.includes(`error ${file} finding-row: the file is damaged: `), check);
    assert.doesNotMatch(check, /planted/);
  });
}
