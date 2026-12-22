import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, read, commitAll } from './helpers.ts';

// Q-036.AC-06: `specstral baseline record` counts a verifier vote whose evidence is a list below the
// `evidence:` line (.specstral/architecture/baseline-findings.md `- Verifiers`). The evidence is the
// text on that line, on the lines below it up to the next field, or both; each of its quotes is
// checked, and a vote with no evidence text has no shape.

const SERVER = [
  "import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';",
  "import { writeBookmarks } from './store.ts';",
  'export function handle(req: IncomingMessage, res: ServerResponse) {',
  "  if (req.method === 'DELETE') {",
  '    writeBookmarks([]);',
  '  }',
  '  res.end();',
  '}',
  'export const server = createServer(handle);',
  '',
].join('\n');

const CLI = [
  "import { server } from '../api/server.ts';",
  'const command = process.argv[2];',
  "if (command === 'list') {",
  "  console.log('no bookmarks');",
  "} else if (command === 'serve') {",
  "  server.listen(4000, '127.0.0.1');",
  '}',
  '',
].join('\n');

let inputs = 0;
function ok(root: string, args: string[], input?: string): string {
  const file = `.specstral/.local/tmp/evidence-input-${++inputs}.txt`;
  if (input !== undefined) write(root, file, input);
  const r = run(['baseline', ...args, ...(input === undefined ? [] : ['--input', file])], root);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return r.stdout;
}

const values = (out: string, key: string) =>
  out
    .split('\n')
    .filter((l) => l.startsWith(`${key}: `))
    .map((l) => l.slice(key.length + 2));

interface Recorded {
  returns: string[];
  result: string;
  details: string;
}

// Records one verifier vote on a Medium finding in a new project: the `return:` values of the record
// output, then the Result of the finding and its `## Details` block in the report, on one line.
function recordVote(evidence: string[], after: string[] = []): Recorded {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/api/server.ts', SERVER);
  write(root, 'src/api/store.ts', 'export const writeBookmarks = (list: string[]) => list.length;\n');
  write(root, 'src/cli/main.ts', CLI);
  commitAll(root, 'feat: add the app');
  ok(root, ['scan', 'src']);
  ok(root, ['units', 'src', '--budget', '12'], 'area: src/api http -\narea: src/cli - -\n');
  assert.ok(values(ok(root, ['next', 'src']), 'spawn').includes('lens src/api#security'));
  const lens = [
    'agent: lens src/api#security',
    '- lens: security',
    '  location: src/api/server.ts:4',
    "  quote: if (req.method === 'DELETE') {",
    '  bug class: missing-auth',
    '  severity: Medium',
    '  confidence: high',
    '  pre-existing: no',
    '  description: a DELETE request clears the bookmarks with no check of the caller',
    '  threat model: any local process; the HTTP port; that each caller is the owner',
    '  rationale: src/api/server.ts:5 "writeBookmarks([]);" runs for each caller',
    '  fix: check the caller first',
    'Checked: security; src/api; no runs',
    'Files not read: none',
    '',
  ].join('\n');
  assert.equal(values(ok(root, ['record', 'src'], lens), 'finding').length, 1);
  assert.ok(values(ok(root, ['next', 'src']), 'spawn').includes('verifier F-01 any'));
  const vote = ['agent: verifier F-01 any', 'verdict: confirmed', 'method: 2 trace', 'severity: Medium', ...evidence, 'trigger: DELETE /bookmarks from any caller', ...after, 'other defect: none', ''].join('\n');
  const out = ok(root, ['record', 'src'], vote);
  ok(root, ['report', 'src']);
  const report = read(root, '.specstral/.local/reviews/baseline-path-src/report.md');
  const row = report.split('\n').find((l) => l.startsWith('| F-01 '));
  assert.ok(row, report);
  const start = report.indexOf('### F-01');
  assert.ok(start >= 0, report);
  const result = ['confirmed', 'listed: no verifier result', 'listed: not verified (budget)'].find((r) => row.includes(`| ${r} |`));
  return { returns: values(out, 'return'), result: result ?? row, details: report.slice(start).replace(/\s+/g, ' ') };
}

// The vote counts, and the details hold each text, in this order.
function assertCounts(r: Recorded, texts: string[]): void {
  assert.deepEqual(r.returns, [], 'the vote has a shape');
  assert.equal(r.result, 'confirmed');
  let from = 0;
  for (const text of texts) {
    const at = r.details.indexOf(text, from);
    assert.ok(at >= 0, `"${text}" is missing, or not in its order, in: ${r.details}`);
    from = at + text.length;
  }
}

function assertNoShape(r: Recorded): void {
  assert.deepEqual(r.returns, ['no shape']);
  assert.notEqual(r.result, 'confirmed');
}

const DASHES = [
  'evidence:',
  '  - src/api/server.ts:4 "if (req.method === \'DELETE\') {" is entered on the method alone; the next statement is src/api/server.ts:5 "writeBookmarks([]);".',
  '  - src/api/server.ts:9 "createServer(handle)" is the only use of the handler.',
];
const DASHES_TEXT = ['src/api/server.ts:4 is entered on the method alone; the next statement is src/api/server.ts:5.', 'src/api/server.ts:9 is the only use of the handler.'];

const layouts: { name: string; evidence: string[]; texts: string[]; quotes: string[] }[] = [
  { name: 'an indented dash list', evidence: DASHES, texts: DASHES_TEXT, quotes: ["if (req.method === 'DELETE') {", 'writeBookmarks([]);', 'createServer(handle)'] },
  { name: 'a dash list with no indent', evidence: DASHES.map((l) => l.trim()), texts: DASHES_TEXT, quotes: ["if (req.method === 'DELETE') {", 'writeBookmarks([]);', 'createServer(handle)'] },
  {
    name: 'a number list with no indent below a line of text',
    evidence: [
      'evidence:',
      'Trace, from the request to the data loss:',
      '1. src/cli/main.ts:5 "} else if (command === \'serve\') {" opens the port on loopback.',
      '2. src/api/server.ts:9 "export const server = createServer(handle);": `handle` is the only request handler.',
    ],
    texts: ['Trace, from the request to the data loss:', 'src/cli/main.ts:5 opens the port on loopback.', 'src/api/server.ts:9: `handle` is the only request handler.'],
    quotes: ["else if (command === 'serve')", 'export const server = createServer(handle);'],
  },
  {
    name: 'an indented list below an indented line of text',
    evidence: [
      'evidence:',
      '  Path from the trigger to the wrong result (read only, nothing run):',
      '  - src/cli/main.ts:5 "command === \'serve\'" starts the server; src/cli/main.ts:6 "server.listen(4000, \'127.0.0.1\')" binds it.',
    ],
    texts: ['Path from the trigger to the wrong result (read only, nothing run):', 'src/cli/main.ts:5 starts the server; src/cli/main.ts:6 binds it.'],
    quotes: ["command === 'serve'", 'server.listen(4000'],
  },
];

for (const { name, evidence, texts, quotes } of layouts) {
  test(`Q-036.AC-06: a vote with its evidence as ${name} counts, and the report holds the whole list with no quote`, () => {
    const r = recordVote(evidence);
    assertCounts(r, texts);
    for (const quote of quotes) assert.equal(r.details.includes(quote), false, `the details hold the quote ${quote}`);
  });
}

test('Q-036.AC-06: evidence on the evidence: line and on the lines below it counts as one text', () => {
  const r = recordVote(['evidence: src/api/server.ts:4 "req.method === \'DELETE\'" is the only condition', '  - src/api/server.ts:5 "writeBookmarks([]);" then clears the list']);
  assertCounts(r, ['src/api/server.ts:4 is the only condition', 'src/api/server.ts:5 then clears the list']);
});

test('Q-036.AC-06: a list item whose quote the file does not hold gives the vote no shape', () => {
  const wrong = '  - src/api/server.ts:7 "requireOwner(req)" comes too late.';
  // The same list counts without the wrong item, so the quote is what rejects it.
  assertCounts(recordVote(DASHES), DASHES_TEXT);
  assertNoShape(recordVote([...DASHES, wrong]));
  assertNoShape(recordVote(['evidence: src/api/server.ts:5 "writeBookmarks([]);" clears the list', wrong]));
});

test('Q-036.AC-06: the test text below the evidence is no evidence, and a vote with no evidence text has no shape', () => {
  // Its citation has a quote that the file does not hold: read as evidence, it would reject the vote.
  const testText = ['test path: test/delete.repro.test.ts', 'test result: red: 1 failing', 'test text:', '  // src/api/server.ts:7 "requireOwner(req)"', "  test('a DELETE request keeps the bookmarks', () => {});"];
  const r = recordVote(DASHES, testText);
  assertCounts(r, DASHES_TEXT);
  assert.equal(r.details.includes('a DELETE request keeps the bookmarks'), false, r.details);
  assertNoShape(recordVote(['evidence:']));
  assertNoShape(recordVote(['evidence:', '  ']));
  assertNoShape(recordVote(['evidence:'], ['test text:', "  test('a DELETE request keeps the bookmarks', () => {});"]));
});
