import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ALL_READ, CHECKED, CORRECTNESS, EMPTY_TITLE, RESULTS, SECURITY, TRACE, WS_SPEC, addResult, linkOut, read, refusal, review, reviewProject, run, saved, tempDir, vote, write } from './helpers.ts';

// The Next: of a refusal goes to its reader: the agent that runs `result add` is read-only, and the session
// makes a repair (M-048 F-14, F-102, F-108 to F-114, .specstral/architecture/review-results.md ## Files).

const FOLDER = `${RESULTS}/M-001`;
const STATE = `${FOLDER}/state.json`;
const list = (root: string, step = 'review-1') => refusal(run(['result', 'list', 'M-001', step], root));

const BROKEN: Record<string, [rule: string, breaks: (root: string) => void]> = {
  'a state of another version': ['result-files', (root) => write(root, STATE, read(root, STATE).replace('"version": 1', '"version": 2'))],
  'a symlink on the way': ['result-folder', (root) => void linkOut(root, '.specstral/.local')],
  'a unit that is not building': ['result-state', (root) => write(root, WS_SPEC, read(root, WS_SPEC).replace('\nstatus: building\n', '\nstatus: done\n'))],
};
for (const [what, [rule, breaks]] of Object.entries(BROKEN)) {
  test(`result add gives its agent no repair step for ${what}, and names where the session finds it`, () => {
    const root = reviewProject();
    saved(root, CORRECTNESS, review([EMPTY_TITLE]));
    breaks(root);
    const { head, next } = refusal(addResult(root, SECURITY, review([])));
    assert.ok(head.startsWith(`${rule}: `), head);
    assert.equal(next, 'return your full result and this error, and change nothing in the project. The session finds the repair with specstral result list M-001 review-1 or specstral check M-001.');
  });
}

test('result add gives the same Next: for a unit that is not in the working tree', () => {
  const { head, next } = refusal(addResult(reviewProject(), ['M-009', 'review-1', 'reviewer', 'combined'], review([])));
  assert.match(head, /^unknown-unit: /);
  assert.match(next, /^return your full result and this error, and change nothing in the project\./);
});

test('result list keeps the repair of a damaged state, and leaves a link to the user', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  write(root, STATE, '{');
  assert.match(list(root).next, /add each missing row, then delete that folder/);
  linkOut(root, FOLDER);
  assert.match(list(root).next, /The user decides about a link: .* put a real folder in its place, then compare .* with ## Findings/);
});

test('the lock refusal asks for one more run, and leaves the lock to the session', () => {
  const root = reviewProject();
  mkdirSync(join(root, FOLDER, '.lock'), { recursive: true });
  const code = 'const start = Date.now(); let looks = 0; Date.now = () => start + ++looks * 1000;';
  const { head, next } = refusal(run(['result', 'add', ...CORRECTNESS], root, { NODE_OPTIONS: `--import=data:text/javascript,${encodeURIComponent(code)}` }, review([])));
  assert.ok(head.includes(`${FOLDER}/.lock`), head);
  assert.match(next, /^run the same command again; when it fails again, return your full result and this error, and remove nothing\./);
});

test('result list with no result of the step first says to hand in a returned text', () => {
  const root = reviewProject();
  assert.match(list(root).next, /^hand in the full text that an agent returned, with specstral result add\. Then start the agents/);
  saved(root, CORRECTNESS, review([]));
  assert.match(list(root, 'review-2').next, /^hand in the full text .* list a step that has one: review-1\.$/);
});

test('an answer that is not in --checks is not to be dropped', () => {
  const root = reviewProject();
  const next = (input: string) => refusal(addResult(root, ['M-001', 'review-2', 'reviewer', 'combined', '--checks', 'F-01'], input)).next;
  assert.match(next(['F-01: closed: npm test', 'F-09: open: src/store.ts:6 is unchanged', CHECKED, ALL_READ].join('\n')), /Do not drop an answer .* return your full result and this error/);
  assert.doesNotMatch(next([CHECKED, ALL_READ].join('\n')), /drop an answer/);
});

test('in a folder that is no git repo, result add gives the refusal of set', () => {
  const dir = tempDir();
  const add = refusal(addResult(dir, CORRECTNESS, review([])));
  assert.deepEqual(add, refusal(run(['set', 'M-001', 'done'], dir)));
  assert.match(add.head, /^setup: /);
});

test('the refusal of a quote on a secret file gives the form for it, and never the copy of a line', () => {
  const root = reviewProject();
  write(root, '.npmrc', 'invented text\n');
  const next = (location: string, quote: string) => refusal(addResult(root, CORRECTNESS, review([{ ...EMPTY_TITLE, location, quote }]))).next;
  for (const text of [next('.npmrc:1', 'invented'), next('config/service-account.json', 'secret file')]) {
    assert.match(text, /^cite a secret file by its path with no line and `secret file` as its quote, and never read it; for another file with a credential, cite a line that shows the defect in a file that you can read;/);
    assert.doesNotMatch(text, /copy/);
  }
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  assert.match(refusal(addResult(root, TRACE, vote({ evidence: '.npmrc:1 "invented" is tracked; src/store.ts:6 "nope"' }))).next, /^copy each other quote again .* never read it/);
  assert.doesNotMatch(next('src/store.ts:6', 'nope'), /secret/);
});
