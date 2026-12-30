import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { ALL_READ, CHECKED, CORRECTNESS, EMPTY_TITLE, PATH_READ, SECURITY, TRACE, clientCommit, clientRepo, commitAll, ignore, kind, listed, refusal, review, reviewProject, run, saved, sh, vote, workspaceKey, write } from './helpers.ts';

// The short lines of one step (M-048.AC-05, .specstral/architecture/review-results.md ## Output of list).

const head = (dir: string) => sh(dir, 'rev-parse', 'HEAD').trim().slice(0, 12);

test('M-048.AC-05: result list prints each kind of line of the step, in order, and which agents read an older commit', () => {
  const root = reviewProject();
  const first = head(root);
  saved(root, CORRECTNESS, `${review([EMPTY_TITLE], [CHECKED, 'Files not read: src/big.ts'])}rotate: SHOP_TOKEN (seen in src/config.ts:3)\n`);
  write(root, 'README.md', '# Shop\n');
  commitAll(root, 'docs: add a readme');
  const second = head(root);
  assert.notEqual(second, first);
  saved(root, SECURITY, review([PATH_READ, EMPTY_TITLE]));
  saved(root, TRACE, vote({ 'other defect': 'Low src/store.ts:11 "items.slice(0, items.length - 1)": the last item is missing' }));
  saved(root, ['M-001', 'review-1', 'verifier', 'F-01', 'reproduce'], vote({ method: '1 reproduce', severity: 'Low', 'test path': 'test/empty-title.test.ts', 'test result': 'red: 1 failing: title is "undefined"', 'test text': "\n  test('an empty title', () => {});" }));
  saved(root, ['M-001', 'review-1', 'reviewer', 'combined', '--checks', 'F-01,F-02'], ['F-01: closed: npm test passed after the fix', 'F-02: closed in text, not proven: npm run e2e', CHECKED, ALL_READ, ''].join('\n'));
  assert.deepEqual(listed(root), [
    'results: M-001 review-1',
    `agent: reviewer 'correctness' at ${first}, later commit: yes`,
    `agent: reviewer 'security' at ${second}, later commit: no`,
    `agent: verifier F-01 trace at ${second}, later commit: no`,
    `agent: verifier F-01 reproduce at ${second}, later commit: no`,
    `agent: reviewer 'combined' at ${second}, later commit: no`,
    'finding: F-01 | Medium | high | correctness | src/store.ts:6 | edge-path: an empty title is saved as "undefined"',
    'finding: F-02 | High | low | pre-existing | security | src/serve.ts:5 | injection: a path with ../ reads any file',
    'vote: F-01 | trace | confirmed | Medium',
    'vote: F-01 | reproduce | confirmed | Low | test: red',
    'answer: F-01 | closed: npm test passed after the fix',
    'answer: F-02 | closed in text, not proven: npm run e2e',
    'again: F-01 | reviewer \'security\' | Medium | src/store.ts:6 | edge-path: an empty title is saved as "undefined"',
    "not read: src/big.ts | reviewer 'correctness'",
    'rotate: SHOP_TOKEN (seen in src/config.ts:3)',
    'other defect: F-01 trace | Low src/store.ts:11 "items.slice(0, items.length - 1)": the last item is missing',
    'folder: .specstral/.local/results/M-001/',
  ]);
});

test('M-048.AC-05: result list shows only the results of its step', () => {
  const root = reviewProject();
  const at = head(root);
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  saved(root, ['M-001', 'review-2', 'reviewer', 'combined'], review([PATH_READ]));
  assert.deepEqual(listed(root, 'review-2'), [
    'results: M-001 review-2',
    `agent: reviewer 'combined' at ${at}, later commit: no`,
    'finding: F-02 | High | low | pre-existing | security | src/serve.ts:5 | injection: a path with ../ reads any file',
    'folder: .specstral/.local/results/M-001/',
  ]);
  assert.deepEqual(kind(listed(root), 'finding').map((l) => l.slice(0, 13)), ['finding: F-01']);
});

test('M-048.AC-05: a step with no saved result exits with code 1, and Next: names the steps that have one', () => {
  const root = reviewProject();
  const none = refusal(run(['result', 'list', 'M-001', 'review-1'], root));
  assert.equal(none.head, 'result-step: M-001 has no saved result of the step review-1.');
  saved(root, CORRECTNESS, review([]));
  saved(root, ['M-001', 'uat-1', 'reviewer', 'combined'], review([]));
  const other = refusal(run(['result', 'list', 'M-001', 'review-9'], root));
  assert.equal(other.head, 'result-step: M-001 has no saved result of the step review-9.');
  assert.ok(other.next.includes('review-1') && other.next.includes('uat-1'), other.next);
});

test('M-048.AC-05: in workspace mode, the agent line also names the client commit, and a later client commit counts', () => {
  const root = reviewProject();
  workspaceKey(root, 'workspace/');
  ignore(root, '/workspace/');
  const client = join(root, 'workspace');
  clientRepo(client);
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  const at = `agent: reviewer 'correctness' at ${head(root)} client ${head(client)}`;
  assert.deepEqual(kind(listed(root), 'agent'), [`${at}, later commit: no`]);
  clientCommit(client, { 'src/more.ts': 'export const more = 1;\n' }, 'feat: add more');
  assert.deepEqual(kind(listed(root), 'agent'), [`${at}, later commit: yes`]);
});
