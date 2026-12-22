import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, read, commitAll } from './helpers.ts';

// Q-036 review F-16, F-17, F-18, F-20: the evidence of a verifier vote (`parseVote` and `recordVote`
// of src/baseline/record.ts) kept the code of a fenced block, did not check a quote after a near form
// of a citation, let a pasted field line replace a real field, and took a lone list marker as text.
// F-22, F-23, F-24: it took a URL or a time as a citation, joined two list items to one citation, and
// rejected a remark after the method or the severity.

const SERVER = ['export function handle(req, res) {', "  if (req.method === 'DELETE') {", '    writeBookmarks([]);', '  }', '  res.end();', '}', ''].join('\n');

let inputs = 0;
function ok(root: string, args: string[], input?: string): string {
  const file = `.specstral/.local/tmp/forms-input-${++inputs}.txt`;
  if (input !== undefined) write(root, file, input);
  const r = run(['baseline', ...args, ...(input === undefined ? [] : ['--input', file])], root);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return r.stdout;
}

// Records one confirmed vote with this evidence on a Medium finding in a new project: true when the
// vote has a shape, the row of the finding in the report, and its details on one line.
function recordVote(evidence: string[], method = '2 trace', severity = 'Medium'): { shape: boolean; row: string; details: string } {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/api/server.ts', SERVER);
  commitAll(root, 'feat: add the app');
  ok(root, ['scan', 'src']);
  const units = ok(root, ['units', 'src', '--budget', '12'], 'area: src/api http -\n');
  const unit = /^unit: (\S+#security)/m.exec(units)?.[1];
  assert.ok(unit, units);
  ok(root, ['next', 'src']);
  const lens = [
    `agent: lens ${unit}`,
    '- lens: security',
    '  location: src/api/server.ts:2',
    "  quote: if (req.method === 'DELETE') {",
    '  bug class: missing-auth',
    '  severity: Medium',
    '  confidence: high',
    '  pre-existing: no',
    '  description: a DELETE request clears the bookmarks with no check of the caller',
    '  threat model: any local process; the HTTP port; that each caller is the owner',
    '  rationale: the handler tests the method alone',
    '  fix: check the caller first',
    'Checked: security; src/api; no runs',
    'Files not read: none',
    '',
  ].join('\n');
  ok(root, ['record', 'src'], lens);
  assert.match(ok(root, ['next', 'src']), /^spawn: verifier F-01 any$/m);
  const vote = ['agent: verifier F-01 any', 'verdict: confirmed', `method: ${method}`, `severity: ${severity}`, ...evidence, 'trigger: DELETE /bookmarks', 'other defect: none', ''].join('\n');
  const out = ok(root, ['record', 'src'], vote);
  ok(root, ['report', 'src']);
  const report = read(root, '.specstral/.local/reviews/baseline-path-src/report.md');
  const row = report.split('\n').find((l) => l.startsWith('| F-01 '));
  assert.ok(row, report);
  return { shape: !out.includes('return: no shape'), row, details: report.slice(report.indexOf('### F-01')).replace(/\s+/g, ' ') };
}

function assertConfirmed(r: ReturnType<typeof recordVote>): void {
  assert.equal(r.shape, true, 'the vote has a shape');
  assert.match(r.row, /\| confirmed \|/);
}

test('F-16: a fenced block inside the evidence is no evidence, and the text around it stays', () => {
  const r = recordVote(['evidence:', '- src/api/server.ts:3 clears the list:', '  ```ts', '      writeBookmarks([]);', 'verdict: refuted', '  ```', '- no check runs before it']);
  assertConfirmed(r);
  assert.ok(r.details.includes('src/api/server.ts:3 clears the list: - no check runs before it'), r.details);
  assert.equal(r.details.includes('writeBookmarks'), false, r.details);
  assert.equal(recordVote(['evidence: ```ts', 'writeBookmarks([]);', '```']).shape, false, 'only a fenced block');
});

const forms: { name: string; lines: (quote: string) => string[] }[] = [
  { name: 'a citation in backticks', lines: (q) => [`- \`src/api/server.ts:3\` "${q}" runs`] },
  { name: 'a citation with a colon', lines: (q) => [`- src/api/server.ts:3: "${q}" runs`] },
];

for (const { name, lines } of forms) {
  test(`F-17: ${name} gets the quote check, and its quote is cut`, () => {
    const right = recordVote(['evidence:', ...lines('writeBookmarks([]);')]);
    assertConfirmed(right);
    assert.match(right.details, /src\/api\/server\.ts:3`?:? runs/);
    assert.equal(right.details.includes('writeBookmarks'), false, right.details);
    assert.equal(recordVote(['evidence:', ...lines('requireOwner(req)')]).shape, false, 'a quote that the file does not hold');
  });
}

test('F-18: a field name that the vote already gave is text inside the evidence', () => {
  const r = recordVote(['evidence:', '- the log of the run says:', 'verdict: refuted', '- that line is wrong']);
  assertConfirmed(r);
  assert.ok(r.details.includes('the log of the run says: verdict: refuted - that line is wrong'), r.details);
});

test('F-20: evidence that is only list markers gives the vote no shape', () => {
  assert.equal(recordVote(['evidence:', '  -']).shape, false);
  assert.equal(recordVote(['evidence:', '1.', '2.']).shape, false);
});

test('F-22: a URL with a port or a time before a quoted text is no citation', () => {
  for (const line of ['- DELETE to http://127.0.0.1:4173: "204 No Content"', '- DELETE to `http://127.0.0.1:4173` "succeeds"', '- DELETE to 127.0.0.1:4173: "204 No Content"', '- run at 12:30: "0 bookmarks" printed', '- run (12:30:15: "0 bookmarks" printed)']) {
    const r = recordVote(['evidence:', line]);
    assertConfirmed(r);
    assert.ok(r.details.includes(line), r.details);
  }
});

test('F-23: a quoted text that starts a list item is no quote of the citation that ends the item above', () => {
  const r = recordVote(['evidence:', '- the clear is at src/api/server.ts:3', '- "No check" is what the lens says']);
  assertConfirmed(r);
  assert.ok(r.details.includes('the clear is at src/api/server.ts:3 - "No check" is what the lens says'), r.details);
});

test('F-24: a remark in parentheses after the method or the severity is dropped', () => {
  const evidence = ['evidence: src/api/server.ts:3 "writeBookmarks([]);" runs'];
  assertConfirmed(recordVote(evidence, '1 reproduce (read only, no test run)'));
  const lowered = recordVote(evidence, '2 trace (the inputs were also run; same result)', 'Low (lowered from Medium)');
  assertConfirmed(lowered);
  assert.match(lowered.row, /\| Low \|/);
  assert.equal(recordVote(evidence, '4 guess (read only)').shape, false, 'an unknown method');
  assert.equal(recordVote(evidence, '2 trace', 'Minor (lowered from Medium)').shape, false, 'an unknown severity');
});
