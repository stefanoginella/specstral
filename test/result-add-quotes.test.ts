import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { CORRECTNESS, EMPTY_TITLE, PATH_READ, RESULTS, SECURITY, TRACE, addResult, clientCommit, clientRepo, clientState, commitAll, ignore, kind, listed, read, refusal, review, reviewProject, run, saved, sh, vote, workspaceKey, write, type Block } from './helpers.ts';

// `specstral result add` checks each quote of a result (M-048.AC-03, D-04, D-09,
// .specstral/architecture/review-results.md ## Quotes).

const WRONG: Block = { ...EMPTY_TITLE, quote: 'Number(title)' };
const WRONG_RATIONALE: Block = { ...PATH_READ, rationale: 'the url goes to join() unchecked, src/serve.ts:4 "path: string"' };
const LOCATION_MISS = 'block 1, location: quote not found: src/store.ts:6';

// The files of findings and votes; a try can change the state file, which the session does not read.
function texts(root: string, id = 'M-001'): string[] {
  const dir = join(root, RESULTS, id);
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.md')).sort() : [];
}

// The result is refused for exactly these quotes, and no finding or vote is saved.
function missed(root: string, args: string[], input: string, problems: string[]): void {
  const before = texts(root);
  const found = refusal(addResult(root, args, input));
  assert.match(found.head, new RegExp(`^result-quote: ${problems.length} quotes? not found, nothing saved:$`));
  assert.deepEqual([...found.problems].sort(), [...problems].sort());
  assert.deepEqual(texts(root), before);
}

function notListed(root: string, step = 'review-1'): void {
  assert.equal(run(['result', 'list', 'M-001', step], root).status, 1);
}

test('M-048.AC-03: the first result with wrong quotes is refused with each one named, and nothing is saved', () => {
  const root = reviewProject();
  missed(root, CORRECTNESS, review([WRONG, WRONG_RATIONALE]), [LOCATION_MISS, 'block 2, rationale: quote not found: src/serve.ts:4']);
  notListed(root);
});

test('M-048.AC-03: a corrected second try is saved with no mark', () => {
  const root = reviewProject();
  missed(root, CORRECTNESS, review([WRONG]), [LOCATION_MISS]);
  assert.equal(saved(root, CORRECTNESS, review([EMPTY_TITLE])), 'saved: F-01');
  assert.deepEqual(kind(listed(root), 'finding'), ['finding: F-01 | Medium | high | correctness | src/store.ts:6 | edge-path: an empty title is saved as "undefined"']);
});

test('M-048.AC-03: a location quote that is still wrong at the second try marks its finding as rejected, and only that one', () => {
  const root = reviewProject();
  missed(root, CORRECTNESS, review([WRONG, PATH_READ]), [LOCATION_MISS]);
  assert.equal(saved(root, CORRECTNESS, review([WRONG, PATH_READ])), 'saved: F-01, F-02');
  assert.deepEqual(kind(listed(root), 'finding'), [
    'finding: F-01 | Medium | high | correctness | src/store.ts:6 | edge-path: an empty title is saved as "undefined" | rejected: quote not found: src/store.ts:6',
    'finding: F-02 | High | low | pre-existing | security | src/serve.ts:5 | injection: a path with ../ reads any file',
  ]);
});

test('M-048.AC-03: a rationale quote that is still wrong at the second try keeps the finding and marks the citation', () => {
  const root = reviewProject();
  missed(root, SECURITY, review([WRONG_RATIONALE]), ['block 1, rationale: quote not found: src/serve.ts:4']);
  assert.equal(saved(root, SECURITY, review([WRONG_RATIONALE])), 'saved: F-01');
  assert.deepEqual(kind(listed(root), 'finding'), ['finding: F-01 | High | low | pre-existing | security | src/serve.ts:5 | injection: a path with ../ reads any file | wrong citation: src/serve.ts:4']);
  assert.match(read(root, `${RESULTS}/M-001/F-01.md`), /src\/serve\.ts:4[^\n]*\[quote not found\]/);
});

test('M-048.AC-03: two agents, and two steps of one agent, do not share their tries', () => {
  const root = reviewProject();
  missed(root, CORRECTNESS, review([WRONG]), [LOCATION_MISS]);
  missed(root, SECURITY, review([WRONG]), [LOCATION_MISS]);
  missed(root, ['M-001', 'review-2', 'reviewer', 'correctness'], review([WRONG]), [LOCATION_MISS]);
});

test('M-048.AC-03: a refusal for the form is no try, and a saved result ends the count', () => {
  const root = reviewProject();
  assert.match(refusal(addResult(root, CORRECTNESS, review([{ ...WRONG, severity: undefined }]))).head, /^result-form: /);
  missed(root, CORRECTNESS, review([WRONG]), [LOCATION_MISS]);
  assert.equal(saved(root, CORRECTNESS, review([WRONG])), 'saved: F-01');
  missed(root, CORRECTNESS, review([{ ...WRONG, 'bug class': 'wrong-result' }]), [LOCATION_MISS]);
});

test('M-048.AC-03: the saved location has the line on which the quote was found, up to 5 lines from the cited one', () => {
  const root = reviewProject();
  assert.equal(saved(root, CORRECTNESS, review([{ ...EMPTY_TITLE, location: 'src/store.ts:1' }])), 'saved: F-01');
  assert.match(kind(listed(root), 'finding')[0]!, / \| src\/store\.ts:6 \| /);
  missed(root, CORRECTNESS, review([{ ...EMPTY_TITLE, location: 'src/store.ts:12' }]), ['block 1, location: quote not found: src/store.ts:12']);
});

test('M-048.AC-03: a vote with a wrong quote is refused at every try', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  const wrong = vote({ verdict: 'refuted', evidence: 'src/store.ts:6 "Number(title)" handles it', 'other defect': 'Low src/store.ts:11 "items.slice(1)": the first item is missing' });
  for (let i = 0; i < 3; i++) missed(root, TRACE, wrong, ['vote, evidence: quote not found: src/store.ts:6', 'vote, other defect: quote not found: src/store.ts:11']);
  assert.deepEqual(kind(listed(root), 'vote'), []);
});

test('M-048.AC-03: a wrong quote in an answer of a re-review is refused once, then saved with its mark', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([EMPTY_TITLE]));
  const args = ['M-001', 'review-2', 'reviewer', 'combined', '--checks', 'F-01'];
  const input = review([]).replace('No findings.', 'F-01: open: src/store.ts:6 "Number(title)" is unchanged');
  missed(root, args, input, ['answer F-01: quote not found: src/store.ts:6']);
  assert.equal(saved(root, args, input), 'saved: no findings');
  const answers = kind(listed(root, 'review-2'), 'answer');
  assert.equal(answers.length, 1);
  assert.match(answers[0]!, /^answer: F-01 \| open: src\/store\.ts:6[^\n]*\[quote not found\]/);
});

test('M-048.AC-03: the quote of a line that the diff removed is looked up at the base commit', () => {
  const root = reviewProject();
  const base = sh(root, 'rev-parse', '--short', 'HEAD').trim();
  write(root, 'src/store.ts', '// The store is in another file now.\n');
  commitAll(root, 'refactor: move the store');
  const gone: Block = { ...EMPTY_TITLE, rationale: 'the check left with the line' };
  missed(root, CORRECTNESS, review([gone]), [LOCATION_MISS]);
  assert.equal(saved(root, CORRECTNESS, review([{ ...gone, location: `${base}:src/store.ts:6` }])), 'saved: F-01');
  const [line = ''] = kind(listed(root), 'finding');
  assert.ok(line.includes('src/store.ts:6') && !line.includes('rejected'), line);
});

test('M-048.AC-03: in workspace mode, the quote of a client file is looked up in the client repo, which stays unchanged', () => {
  const root = reviewProject();
  workspaceKey(root, 'workspace/');
  ignore(root, '/workspace/');
  const client = join(root, 'workspace');
  clientRepo(client);
  const base = sh(client, 'rev-parse', '--short', 'HEAD').trim();
  clientCommit(client, { 'src/app.ts': 'export const total = (a: number, b: number) => a - b;\n' }, 'refactor: change the total');
  const before = clientState(client);
  const now: Block = { ...EMPTY_TITLE, location: 'workspace/src/app.ts:1', quote: '=> a - b', rationale: 'the total subtracts' };
  missed(root, CORRECTNESS, review([{ ...now, quote: '=> a + b' }]), ['block 1, location: quote not found: workspace/src/app.ts:1']);
  assert.equal(saved(root, CORRECTNESS, review([now, { ...now, location: `${base}:workspace/src/app.ts:1`, quote: '=> a + b', 'bug class': 'removed-line' }])), 'saved: F-01, F-02');
  assert.match(kind(listed(root), 'finding')[0]!, / \| workspace\/src\/app\.ts:1 \| /);
  assert.deepEqual(clientState(client), before);
});

test('M-048.AC-03: a changed secret file is cited by its path and "secret file", in a finding and in a vote', () => {
  const root = reviewProject();
  write(root, 'config/service.key', 'invented text, no key\n');
  commitAll(root, 'chore: add the service settings');
  const secret: Block = { ...EMPTY_TITLE, location: 'config/service.key', quote: 'secret file', 'bug class': 'secret-in-file', description: 'the diff starts to track the service key', rationale: 'git tracks config/service.key (secret file)' };
  assert.equal(saved(root, CORRECTNESS, review([secret])), 'saved: F-01');
  assert.deepEqual(kind(listed(root), 'finding'), ['finding: F-01 | Medium | high | correctness | config/service.key | secret-in-file: the diff starts to track the service key']);
  assert.equal(saved(root, TRACE, vote({ evidence: 'config/service.key (secret file) is in the last commit' })), 'saved: F-01 trace confirmed');
});
