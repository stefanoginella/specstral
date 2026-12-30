import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CART_REPORT, QUICK_FILE, RESULTS, WS_SPEC, checkResult, findingRow, read, refusal, reviewProject, reviewQuick, reviewRecord, run, saved, write } from './helpers.ts';

// A failed check of the newest checker result needs its row in ## Findings: a refusal of `set <ID> done`, and a
// warning of `check` (M-050.AC-06, M-050 D-04, .specstral/architecture/worker-results.md ## Failed checks at the close).

const UNITS = [
  { id: 'M-001', record: CART_REPORT, state: WS_SPEC },
  { id: 'Q-001', record: QUICK_FILE, state: QUICK_FILE },
];

function project(): string {
  const root = reviewProject();
  reviewQuick(root);
  return root;
}

// Puts these ## Findings rows in the record in place of its body.
function rows(root: string, file: string, lines: string[]): void {
  const text = read(root, file);
  write(root, file, `${text.slice(0, text.indexOf('## Checklist'))}${reviewRecord(lines)}`);
}
const row = (location: string, lens = 'checker', id = 'F-01') => findingRow(id, 'High', 'blocker', { lens, location, 'bug class': 'check-failed' });

// The failed-check lines of check, for the whole project and for the unit, which are the same. They are warnings on
// the record, and check exits with 0.
function warnings(root: string, id = 'M-001', record = CART_REPORT): string[] {
  const of = (...args: string[]) => {
    const result = run(['check', ...args], root);
    assert.equal(result.status, 0, result.stdout);
    return result.stdout.split('\n').filter((l) => / failed-check: /.test(l));
  };
  const all = of();
  assert.deepEqual(of(id), all, `check ${id}`);
  for (const line of all) assert.ok(line.startsWith(`warn ${record}`), line);
  return all;
}

const done = (root: string, id = 'M-001') => run(['set', id, 'done'], root);
function refuses(root: string, id = 'M-001', state = WS_SPEC): { text: string; next: string } {
  const { head, problems, next } = refusal(done(root, id));
  assert.match(head, /^failed-check: /);
  assert.match(read(root, state), /\nstatus: building\n/);
  return { text: [head, ...problems].join('\n'), next };
}
function closes(root: string, id = 'M-001'): void {
  const result = done(root, id);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, `${id}: building → done\n`);
}

const LINT = 'npm run lint: 2 errors in src/store.ts';
const failing = (...fail: string[]) => checkResult({ fail, result: 'fail' });
const verify = (root: string, text: string, step = 'verify-1', id = 'M-001') => saved(root, [id, step, 'checker'], text);

for (const { id, record, state } of UNITS) {
  test(`M-050.AC-06: a failed check of ${id} with no row is a warning of check and a refusal of set done, which name the check and its step, until it has its row`, () => {
    const root = project();
    verify(root, failing(LINT), 'verify-3', id);
    const [warning = '', ...more] = warnings(root, id, record);
    assert.deepEqual(more, []);
    const { text, next } = refuses(root, id, state);
    for (const shown of [warning, text]) assert.ok(shown.includes('npm run lint') && shown.includes('verify-3'), shown);
    // The two ways out: a new run of the checker, or a row with the lens and this location.
    assert.match(next, /\bchecker\b/);
    assert.ok(next.includes('npm run lint') && next.includes('## Findings'), next);
    rows(root, record, [row('npm run lint')]);
    assert.deepEqual(warnings(root, id, record), []);
    closes(root, id);
  });
}

test('M-050.AC-06: a row of another check, or of another lens, is no row for the failed check', () => {
  const root = project();
  verify(root, failing('npm run test: 1 failing'));
  for (const other of [row('npm run test:unit'), row('npm run'), row('CI=1 npm run test'), row('npm run test', 'correctness'), row('src/store.ts:6')]) {
    rows(root, CART_REPORT, [other]);
    assert.equal(warnings(root).length, 1, other);
    refuses(root);
  }
});

test('M-050.AC-06: a row names a check alone or beside others, with a comma or a semicolon between them, and backticks do not count', () => {
  const root = project();
  verify(root, failing(LINT));
  for (const location of ['npm run lint', '`npm run lint`', 'npm run build, npm run lint', '`npm run lint`; `npm run build`']) {
    rows(root, CART_REPORT, [row(location)]);
    assert.deepEqual(warnings(root), [], location);
  }
  verify(root, failing('`npm run size`: 12 kB'), 'verify-2');
  rows(root, CART_REPORT, [row('npm run size')]);
  closes(root);
});

test('M-050.AC-06: only the failed checks with no row are named', () => {
  const root = project();
  verify(root, failing(LINT, 'npm run build: 1 error', 'DoD "README documents each command": no `list` section'));
  rows(root, CART_REPORT, [row('npm run build')]);
  const text = warnings(root).join('\n');
  assert.ok(text.includes('npm run lint') && text.includes('DoD "README documents each command"'), text);
  assert.equal(text.includes('npm run build'), false, text);
  const refused = refuses(root).text;
  assert.ok(refused.includes('npm run lint') && refused.includes('DoD "README documents each command"'), refused);
  rows(root, CART_REPORT, [row('npm run build'), row('npm run lint', 'checker', 'F-02'), row('DoD "README documents each command"', 'checker', 'F-03')]);
  closes(root);
});

test('M-050.AC-06: the name in the message goes into the location cell as it is, also with a "|" or a comma in it', () => {
  for (const [name, cell] of [['grep -c TODO | wc', 'grep -c TODO \\| wc'], ['lint, types, and format', 'lint, types, and format']] as const) {
    const root = project();
    verify(root, failing(`${name}: 2 lines`));
    const { next } = refuses(root);
    assert.ok(next.includes(cell), next);
    rows(root, CART_REPORT, [row(cell)]);
    assert.deepEqual(warnings(root), [], name);
    closes(root);
  }
});

test('M-050.AC-06: only the newest checker result counts, of any step, and also a second one of the same step', () => {
  const root = project();
  verify(root, failing(LINT));
  assert.equal(warnings(root).length, 1);
  verify(root, failing('npm run build: 1 error'), 'verify-2');
  const [warning = ''] = warnings(root);
  assert.ok(warning.includes('npm run build') && !warning.includes('npm run lint'), warning);
  verify(root, checkResult(), 'verify-2');
  assert.deepEqual(warnings(root), []);
  verify(root, failing(LINT), 'verify-1');
  assert.equal(warnings(root).length, 1);
  verify(root, checkResult({ 'not run': 'npm run e2e: no browser here', result: 'fail' }), 'uat-1');
  assert.deepEqual(warnings(root), []);
  closes(root);
});

test('M-050.AC-06: a failed check of an implementer, and a unit with no checker result, give no warning and no refusal', () => {
  const root = project();
  closes(root, 'Q-001');
  saved(root, ['M-001', 'build-1', 'implementer'], ['commits: none', `fail: ${LINT}`, 'later: none', 'wrong AC tests: none', 'major HOW choices: none', 'live writes: none', 'red runs: none', 'not reproduced: none', 'open: none', 'extras: none', ''].join('\n'));
  assert.deepEqual(warnings(root), []);
  closes(root);
});

test('M-050.AC-06: a unit that is done gets no warning, when its row is gone', () => {
  const root = project();
  verify(root, failing(LINT));
  rows(root, CART_REPORT, [row('npm run lint')]);
  closes(root);
  rows(root, CART_REPORT, []);
  assert.deepEqual(warnings(root), []);
});

test('M-050.AC-06: a damaged state file is the error of finding-row alone, and set done refuses', () => {
  const root = project();
  verify(root, failing(LINT));
  const file = `${RESULTS}/M-001/state.json`;
  write(root, file, read(root, file).slice(0, -20));
  const check = run(['check', 'M-001'], root);
  assert.equal(check.status, 1);
  assert.ok(check.stdout.includes(`error ${file} finding-row: `), check.stdout);
  assert.doesNotMatch(check.stdout, / failed-check: /);
  assert.match(refusal(done(root)).head, /^finding-row: /);
  assert.match(read(root, WS_SPEC), /\nstatus: building\n/);
});
