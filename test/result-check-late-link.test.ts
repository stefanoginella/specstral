import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { CART_REPORT, CORRECTNESS, EMPTY_TITLE, RESULTS, WS_SPEC, commitAll, findingRow, linkOut, read, refusal, review, reviewProject, reviewRecord, run, saved, sh, write } from './helpers.ts';

// A saved finding that a link or a tracked file hides after its save still stops check and set done
// (M-048.AC-07, D-15, M-048 F-85, .specstral/architecture/review-results.md ## Check and release).

const FOLDER = `${RESULTS}/M-001`;
const HIGH = { ...EMPTY_TITLE, severity: 'High' };

// The one finding-row line of check is an error on this path, and set done refuses and names the path.
function stopped(root: string, path: string): void {
  for (const args of [['check'], ['check', 'M-001']]) {
    const check = run(args, root);
    assert.equal(check.status, 1, check.stdout);
    const [line = '', ...more] = check.stdout.split('\n').filter((l) => / finding-row: /.test(l));
    assert.ok(line.startsWith(`error ${path} finding-row: `), check.stdout);
    assert.deepEqual(more, []);
  }
  const { head } = refusal(run(['set', 'M-001', 'done'], root));
  assert.ok(head.startsWith('finding-row: ') && head.includes(path), head);
  assert.match(read(root, WS_SPEC), /\nstatus: building\n/);
}

for (const path of ['.specstral', '.specstral/.local', RESULTS, FOLDER]) {
  test(`M-048.AC-07: check and set done refuse, when ${path} becomes a symlink after a save`, () => {
    const root = reviewProject();
    saved(root, CORRECTNESS, review([HIGH]));
    linkOut(root, path);
    stopped(root, path);
  });
}

test('M-048.AC-07: check and set done refuse, when a merge puts a tracked symlink in the place of the saved results', () => {
  const root = reviewProject();
  sh(root, 'switch', '-q', '-c', 'contribution');
  mkdirSync(join(root, RESULTS), { recursive: true });
  symlinkSync('../../..', join(root, FOLDER));
  sh(root, 'add', '-f', FOLDER);
  commitAll(root, 'feat: contribute');
  sh(root, 'switch', '-q', 'i-001-shop');
  commitAll(root, 'chore: diverge');
  saved(root, CORRECTNESS, review([HIGH]));
  sh(root, 'merge', '-q', '--no-edit', 'contribution');
  assert.equal(existsSync(join(root, FOLDER, 'F-01.md')), false, 'the merge kept the saved finding');
  stopped(root, FOLDER);
});

test('M-048.AC-07: check and set done refuse, when git tracks a file of the results folder, also with a row for each saved finding', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([HIGH]));
  write(root, CART_REPORT, `---\nid: M-001\n---\n\n${reviewRecord([findingRow('F-01', 'High')])}`);
  assert.equal(run(['check', 'M-001'], root).status, 0);
  sh(root, 'add', '-f', `${FOLDER}/F-01.md`);
  stopped(root, `${FOLDER}/F-01.md`);
});

test('M-048.AC-07: check and set done refuse, when git tracks a file of the results folder of a unit with no saved result', () => {
  const root = reviewProject();
  write(root, `${FOLDER}/notes.md`, 'old\n');
  sh(root, 'add', '-f', `${FOLDER}/notes.md`);
  commitAll(root);
  stopped(root, `${FOLDER}/notes.md`);
});
