import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { CORRECTNESS, EMPTY_TITLE, PATH_READ, RESULTS, SECURITY, TRACE, addResult, commitAll, kind, listed, project, read, refusal, review, reviewProject, run, saved, sh, tempDir, vote, write } from './helpers.ts';

// A submodule at the results folder of the unit, or at a folder above it, brings files of somebody else:
// result add, result list, and check refuse it (M-048.AC-06, M-048.AC-07, M-048 F-123).

const LOCAL = '.specstral/.local';

for (const module of [`${RESULTS}/M-001`, RESULTS, LOCAL]) {
  test(`M-048.AC-06: the votes of a state.json in a submodule at ${module} do not count`, () => {
    const author = reviewProject();
    saved(author, SECURITY, review([{ ...PATH_READ, severity: 'Low', description: 'planted' }]));
    saved(author, TRACE, vote({ verdict: 'refuted', method: '2 trace', severity: 'Low', evidence: 'src/serve.ts:5 "join(root, url)" takes the url unchecked' }));
    const planted = project('');
    cpSync(join(author, module), planted, { recursive: true });
    sh(planted, 'add', '-f', '-A');
    commitAll(planted);

    const source = reviewProject();
    sh(source, '-c', 'protocol.file.allow=always', 'submodule', 'add', '-q', '-f', planted, module);
    commitAll(source);
    const root = join(tempDir(), 'clone');
    sh(source, '-c', 'protocol.file.allow=always', 'clone', '-q', '--recurse-submodules', source, root);
    assert.ok(existsSync(join(root, RESULTS, 'M-001/state.json')));

    const list = run(['result', 'list', 'M-001', 'review-1'], root);
    const check = run(['check', 'M-001'], root);
    const add = addResult(root, SECURITY, review([{ ...PATH_READ, severity: 'Critical' }]));
    const seen = JSON.stringify({ list, check, add, status: sh(root, 'status', '--porcelain') }, null, 1);
    assert.equal(list.status, 1, seen);
    assert.match(refusal(list).head, /^result-folder: /);
    assert.match(refusal(add).head, /^result-folder: /);
    assert.match(check.stdout, / finding-row: .*tracked by git/);
    assert.equal(sh(root, 'status', '--porcelain'), '');
    // The repair names the submodule, not a file in it, and leaves it to the user.
    const { next } = refusal(list);
    assert.ok(next.includes('The user decides') && next.includes(`git rm --cached ${module},`), next);
    assert.ok(check.stdout.includes(`error ${module} finding-row: `) && check.stdout.includes(next), check.stdout);
  });
}

// The root of a review project with one entry in the index of git that is no longer in the working tree.
function indexed(mode: string, path: string): string {
  const root = reviewProject();
  const object = mode === '160000' ? sh(root, 'rev-parse', 'HEAD').trim() : sh(root, 'rev-parse', 'HEAD:.specstral/config.yaml').trim();
  sh(root, 'update-index', '--add', '--cacheinfo', `${mode},${object},${path}`);
  return root;
}

const ENTRIES: Record<string, [mode: string, path: string]> = {
  'a submodule at .specstral in other letters': ['160000', '.Specstral'],
  'a submodule in upper case': ['160000', '.specstral/.LOCAL'],
  'a link above the unit folder': ['120000', RESULTS],
  'a file above the unit folder': ['100644', LOCAL],
  // macOS takes these letters for "s" and "st" in a file name.
  'a file below a folder with a long s': ['100644', '.\u017fpecstral/.local/results/M-001/state.json'],
  'a file below a folder with a ligature': ['100644', '.spec\ufb06ral/.local/results/M-001/state.json'],
};
for (const [what, [mode, path]] of Object.entries(ENTRIES)) {
  test(`M-048.AC-06: ${what} that git tracks is refused, with a real folder in its place`, () => {
    const root = indexed(mode, path);
    for (const result of [run(['result', 'list', 'M-001', 'review-1'], root), addResult(root, CORRECTNESS, review([EMPTY_TITLE]))]) {
      assert.ok(refusal(result).head.startsWith(`result-folder: ${path} is tracked by git`), result.stderr);
    }
    assert.match(run(['check', 'M-001'], root).stdout, / finding-row: .*tracked by git/);
    assert.equal(existsSync(join(root, RESULTS, 'M-001')), false);
  });
}

test('M-048.AC-06: a link that is still on the way is refused as a link', () => {
  const root = reviewProject();
  mkdirSync(dirname(join(root, RESULTS)), { recursive: true });
  symlinkSync('..', join(root, RESULTS));
  sh(root, 'add', '-f', RESULTS);
  commitAll(root);
  const { head, next } = refusal(run(['result', 'list', 'M-001', 'review-1'], root));
  assert.ok(head.startsWith(`result-folder: ${RESULTS} is a symlink`), head);
  assert.match(next, /The user decides about a link/);
});

test('M-048.AC-06: a file that git tracks beside the results folder is no reason to refuse', () => {
  const root = reviewProject();
  for (const path of [`${LOCAL}/notes.md`, `${RESULTS}/README.md`, `${RESULTS}/M-0010/F-01.md`, `${LOCAL}/results-old/M-001/F-01.md`]) write(root, path, 'old\n');
  sh(root, 'add', '-f', LOCAL);
  commitAll(root);
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  assert.equal(kind(listed(root), 'finding').length, 1);
});

test('M-048.AC-06: a git call that fails in a git repo is a refusal, and a folder that is no git repo tracks nothing', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([]));
  write(root, '.git/index', 'damaged');
  for (const result of [run(['result', 'list', 'M-001', 'review-1'], root), addResult(root, CORRECTNESS, review([]))]) {
    assert.match(refusal(result).head, /^result-folder: .*\.specstral\/\.local\/results\/M-001 .*git ls-files failed/);
  }
  assert.match(read(root, `${RESULTS}/M-001/state.json`), /"version": 1/);
  rmSync(join(root, '.git'), { recursive: true });
  assert.doesNotMatch(run(['check', 'M-001'], root).stdout, / finding-row: /);
});
