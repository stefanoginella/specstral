import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { read, ROOT } from './helpers.ts';

// Q-037 (.specstral/quick/Q-037-eval-results-folder.md): git ignores the eval results folder (AC-02), and the docs
// and usage texts name it (AC-03). The driver's refusal (AC-01) is in test/eval-suite-run.test.ts.

const NEW = 'eval-results/<run>';
const OLD = 'evals/results';

test('Q-037.AC-02: the .gitignore of the repo ignores each file of a run in eval-results/', () => {
  const files = ['eval-results/x/aggregate-result.json', 'eval-results/x/logs/a.log', 'eval-results/x/a/report.html'];
  // -v names the ignore file, so a personal ignore file of the user cannot pass the test.
  const result = spawnSync('git', ['check-ignore', '-v', ...files], { cwd: ROOT, encoding: 'utf8' });
  const ignored = result.stdout.split('\n').filter((l) => l.startsWith('.gitignore:')).map((l) => l.split('\t')[1]);
  assert.deepEqual(ignored, files, `${result.stdout}${result.stderr}`);
});

test('Q-037.AC-03: testing.md gives eval-results/<run> as the --out folder and no longer names evals/results', () => {
  const text = read(ROOT, '.specstral/testing.md');
  assert.ok(text.includes(`--out ${NEW}`), `testing.md has no --out ${NEW}`);
  assert.deepEqual(text.split('\n').filter((l) => l.includes(OLD)), []);
});

const EVALS_DOC = read(ROOT, '.specstral/architecture/evals.md');

test('Q-037.AC-03: the run command of evals.md writes to eval-results/<run>', () => {
  assert.ok(EVALS_DOC.includes(`--output-dir ${NEW}`), `evals.md has no --output-dir ${NEW}`);
});

test('Q-037.AC-03: evals.md gives the limit of 20,000 entries as the reason that the results stay out of evals/', () => {
  const rules = EVALS_DOC.split('\n').filter((l) => l.includes('20,000') && l.includes('eval-results/') && /(?<![\w-])evals\/(?!results)/.test(l));
  assert.ok(rules.length > 0, 'evals.md has no line with the 20,000-entry limit, eval-results/, and evals/');
});

test('Q-037.AC-03: evals.md names evals/results only to say that this old path is now eval-results/<run>', () => {
  const sentences = EVALS_DOC.split(/\n|(?<=\.)\s+/).filter((s) => s.includes(OLD));
  assert.ok(sentences.some((s) => s.includes(`${OLD}/<run>`)), 'evals.md does not name the old path');
  assert.deepEqual(sentences.filter((s) => !s.includes(NEW)), []);
});

for (const script of ['scripts/eval-suite.ts', 'scripts/eval-project-reads.ts']) {
  test(`Q-037.AC-03: the header and the usage message of ${script} name eval-results/<run> and not evals/results`, () => {
    const source = read(ROOT, script);
    const header = source.slice(0, source.indexOf('\nimport '));
    const examples = header.split('\n').filter((l) => l.includes(`node ${script} `));
    assert.ok(examples.length > 0, `${script} has no usage line in its header`);
    assert.deepEqual(examples.filter((l) => !l.includes(NEW)), []);
    assert.ok(!source.includes(OLD), `${script} names ${OLD}`);

    // No argument: the script prints its usage and runs nothing.
    const usage = spawnSync(process.execPath, [join(ROOT, script)], { cwd: ROOT, encoding: 'utf8' }).stderr;
    assert.ok(usage.includes(NEW), usage);
  });
}
