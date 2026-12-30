import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { CORRECTNESS, EMPTY_TITLE, PATH_READ, RESULTS, SECURITY, TRACE, addResult, commitAll, refusal, review, reviewProject, run, saved, sh, tempDir, tree, vote, write, type RunResult } from './helpers.ts';

// A results folder in which git tracks a file is refused: .gitignore hides no tracked file, and the votes
// of a tracked state are not the votes of this review (M-048.AC-06, D-14, M-048 F-19, F-21,
// .specstral/architecture/review-results.md ## Files).

const FOLDER = `${RESULTS}/M-001`;
const list = (root: string) => run(['result', 'list', 'M-001', 'review-1'], root);
const status = (root: string) => sh(root, 'status', '--porcelain', '--untracked-files=all');

// Each command is refused for the folder, and no file and no git status changes.
function refusedFolder(root: string, commands: Array<() => RunResult>): void {
  const files = tree(join(root, '.specstral'));
  const git = status(root);
  for (const command of commands) assert.match(refusal(command()).head, /^result-folder: .*\.specstral\/\.local\/results\/M-001\b/);
  assert.deepEqual(tree(join(root, '.specstral')), files);
  assert.equal(status(root), git);
}

test('M-048.AC-06: the votes of a state.json that a cloned repo tracks do not count: result add and result list refuse', () => {
  const methods = [['reproduce', '1 reproduce'], ['trace', '2 trace'], ['spec', '3 spec']] as const;
  const verifier = (method: string) => [...TRACE.slice(0, -1), method];
  const evidence = 'src/serve.ts:5 "join(root, url)" takes the url unchecked';
  const author = reviewProject();
  saved(author, SECURITY, review([{ ...PATH_READ, severity: 'Low', description: 'planted' }]));
  for (const [method, name] of methods) saved(author, verifier(method), vote({ verdict: 'refuted', method: name, severity: 'Low', evidence }));
  sh(author, 'add', '-f', RESULTS);
  sh(author, 'commit', '-q', '-m', 'chore: update');
  const root = join(tempDir(), 'clone');
  sh(author, 'clone', '-q', author, root);

  // The agents of this review: a Critical finding, three verifiers that confirm it, and the session.
  refusedFolder(root, [
    () => addResult(root, SECURITY, review([{ ...PATH_READ, severity: 'Critical' }])),
    ...methods.map(([method, name]) => () => addResult(root, verifier(method), vote({ method: name, severity: 'Critical', evidence }))),
    () => list(root),
  ]);
  assert.equal(status(root), '');
});

for (const file of ['F-01.md', 'state.json']) {
  test(`M-048.AC-06: git status shows no saved text, when git tracks only ${file} of the results folder`, () => {
    const root = reviewProject();
    write(root, `${FOLDER}/${file}`, file === 'F-01.md' ? 'old\n' : JSON.stringify({ version: 1, results: [], findings: [], tries: [] }));
    sh(root, 'add', '-f', RESULTS);
    commitAll(root);
    refusedFolder(root, [() => addResult(root, CORRECTNESS, review([EMPTY_TITLE])), () => list(root)]);
    assert.equal(status(root), '');
  });
}

test('M-048.AC-06: a results folder that git tracks as a link is refused, also when a real folder is in its place', () => {
  const root = reviewProject();
  const link = join(root, FOLDER);
  mkdirSync(dirname(link), { recursive: true });
  symlinkSync('../../..', link);
  sh(root, 'add', '-f', FOLDER);
  commitAll(root);
  rmSync(link);
  mkdirSync(link);
  refusedFolder(root, [() => addResult(root, CORRECTNESS, review([EMPTY_TITLE])), () => list(root)]);
});

test('M-048.AC-06: a tracked file that is already deleted in the working tree is refused, before a save writes its name again', () => {
  const root = reviewProject();
  write(root, `${FOLDER}/F-01.md`, 'old\n');
  sh(root, 'add', '-f', RESULTS);
  commitAll(root);
  rmSync(join(root, FOLDER), { recursive: true });
  refusedFolder(root, [() => addResult(root, CORRECTNESS, review([EMPTY_TITLE])), () => list(root)]);
});
