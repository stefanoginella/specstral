import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { CORRECTNESS, EMPTY_TITLE, RESULTS, SECURITY, TRACE, addResult, read, refusal, review, reviewProject, run, saved, tree, vote, write } from './helpers.ts';

// A state.json with a crafted value is damaged (.specstral/architecture/review-results.md ## Files).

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
// there has only its known forms.
interface Crafted {
  version: unknown;
  results: { step: string; agent: string; head: string; client?: string; again: unknown }[];
  findings: { reports: { step: string; agent: string }[] }[];
  tries: { step: string; agent: string; files: unknown }[];
}
const PLANTED = 'x; echo planted';
const CRAFTED: Record<string, (state: Crafted) => void> = {
  'the step of a finding': (s) => (s.findings[0]!.reports[0]!.step = PLANTED),
  'the step of a result': (s) => (s.results[0]!.step = PLANTED),
  'a step that is longer than the command line takes': (s) => (s.results[0]!.step = 'planted-'.repeat(6).slice(0, 41)),
  'the step of a refused try': (s) => (s.tries[0]!.step = PLANTED),
  'the agent of a finding': (s) => (s.findings[0]!.reports[0]!.agent = PLANTED),
  'the agent of a result': (s) => (s.results[0]!.agent = PLANTED),
  'a lens set in no plain form': (s) => (s.results[0]!.agent = "reviewer 'planted; planted'"),
  'a report that came back and is not there': (s) => (s.results[0]!.again = [{ finding: 'F-01', report: 1 }]),
  'the files of a refused try': (s) => (s.tries[0]!.files = PLANTED),
  'the agent of a refused try': (s) => (s.tries[0]!.agent = PLANTED),
  'the agent of a vote': (s) => (s.results[1]!.agent = PLANTED),
  'a vote of an agent with another method': (s) => (s.results[1]!.agent = 'verifier F-01 spec'),
  'a reviewer with the agent of a verifier': (s) => (s.results[0]!.agent = 'verifier F-01 trace'),
  'the commit of a result': (s) => (s.results[0]!.head = PLANTED),
  'the client commit of a result': (s) => (s.results[0]!.client = PLANTED),
  'the version': (s) => (s.version = PLANTED),
};

test('M-048.AC-07: a state.json with a crafted value is an error of check and refused by result list as damaged, and no output shows the value', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  saved(root, TRACE, vote());
  assert.equal(addResult(root, SECURITY, review([{ ...EMPTY_TITLE, quote: 'no such line' }])).status, 1);
  const file = `${RESULTS}/M-001/state.json`;
  const good = read(root, file);
  assert.equal(run(['result', 'list', 'M-001', 'review-1'], root).status, 0);
  for (const [name, craft] of Object.entries(CRAFTED)) {
    const state = JSON.parse(good) as Crafted;
    craft(state);
    write(root, file, JSON.stringify(state));
    const list = run(['result', 'list', 'M-001', 'review-1'], root);
    assert.ok(refusal(list).head.startsWith(`result-files: ${file} is damaged: `), `${name}: ${list.stderr}`);
    const check = run(['check', 'M-001'], root).stdout;
    assert.ok(check.includes(`error ${file} finding-row: the file is damaged: `), `${name}: ${check}`);
    assert.doesNotMatch(list.stderr + check, /planted/, name);
  }
});
