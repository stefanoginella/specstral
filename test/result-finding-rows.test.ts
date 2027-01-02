import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CART_REPORT, EMPTY_TITLE, PATH_READ, QUICK_FILE, RESULTS, WS_SPEC, addResult, findingRow, read, refusal, review, reviewProject, reviewQuick, reviewRecord, run, saved, write, type Block } from './helpers.ts';

// A saved Medium, High, or Critical finding needs its row in ## Findings (M-048.AC-07, D-03,
// .specstral/architecture/review-results.md ## Check and release, rule finding-row).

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

// The finding-row errors of check, for the whole project and for the unit, which are the same.
function errors(root: string, id: string): string[] {
  const of = (...args: string[]) => run(['check', ...args], root).stdout.split('\n').filter((l) => / finding-row: /.test(l));
  const all = of();
  assert.deepEqual(of(id), all, `check ${id}`);
  return all;
}

function done(root: string, id: string) {
  return run(['set', id, 'done'], root);
}

const LOW: Block = { ...EMPTY_TITLE, severity: 'Low', 'bug class': 'naming' };
const CRITICAL: Block = { ...PATH_READ, severity: 'Critical', 'bug class': 'data-loss' };
const WRONG: Block = { ...EMPTY_TITLE, quote: 'Number(title)', 'bug class': 'made-up' };

for (const { id, record, state } of UNITS) {
  test(`M-048.AC-07: check names each saved Medium, High, and Critical finding of ${id} with no row, and set done refuses`, () => {
    const root = project();
    const args = [id, 'review-1', 'reviewer', 'combined'];
    saved(root, args, review([EMPTY_TITLE, PATH_READ, CRITICAL, LOW]));
    const found = errors(root, id);
    for (const line of found) assert.ok(line.startsWith(`error ${record}`), line);
    assert.deepEqual([...new Set(found.join('\n').match(/F-\d{2}/g))].sort(), ['F-01', 'F-02', 'F-03']);
    const refused = refusal(done(root, id));
    assert.match(refused.head, /^finding-row: /);
    for (const f of ['F-01', 'F-02', 'F-03']) assert.ok([refused.head, ...refused.problems].join('\n').includes(f), f);
    assert.match(read(root, state), /\nstatus: building\n/);

    rows(root, record, [findingRow('F-01', 'Medium'), findingRow('F-03', 'Critical', undefined, CRITICAL)]);
    assert.deepEqual([...new Set(errors(root, id).join('\n').match(/F-\d{2}/g))], ['F-02']);
    rows(root, record, [findingRow('F-01', 'Medium'), findingRow('F-02', 'High', 'rejected: not reachable (spec scope)', PATH_READ), findingRow('F-03', 'Critical', undefined, CRITICAL)]);
    assert.deepEqual(errors(root, id), []);
    assert.equal(done(root, id).status, 0);
  });

  test(`M-048.AC-07: a rejected finding of ${id} needs its row too`, () => {
    const root = project();
    const args = [id, 'review-1', 'reviewer', 'combined'];
    assert.equal(addResult(root, args, review([WRONG])).status, 1);
    saved(root, args, review([WRONG]));
    const found = errors(root, id);
    assert.equal(found.length, 1);
    assert.match(found[0]!, /\bF-01\b/);
    assert.match(refusal(done(root, id)).head, /^finding-row: .*\bF-01\b/);
  });

  test(`M-048.AC-07: only Low findings, or no saved results, give ${id} no error, and set done works`, () => {
    for (const save of [true, false]) {
      const root = project();
      if (save) saved(root, [id, 'review-1', 'reviewer', 'combined'], review([LOW]));
      assert.deepEqual(errors(root, id), []);
      const result = done(root, id);
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stdout, `${id}: building → done\n`);
    }
  });

  test(`M-048.AC-07: a state file of ${id} that is damaged or has another version is an error on that file, and set done refuses`, () => {
    const root = project();
    saved(root, [id, 'review-1', 'reviewer', 'combined'], review([LOW]));
    const file = `${RESULTS}/${id}/state.json`;
    const good = read(root, file);
    assert.equal((JSON.parse(good) as { version: number }).version, 1);
    for (const bad of [good.slice(0, good.length / 2), JSON.stringify({ ...(JSON.parse(good) as object), version: 99 })]) {
      write(root, file, bad);
      const result = run(['check'], root);
      assert.equal(result.status, 1);
      const found = result.stdout.split('\n').filter((l) => l.startsWith('error '));
      assert.equal(found.length, 1, result.stdout);
      assert.ok(found[0]!.startsWith(`error ${file}`), found[0]);
      assert.equal(done(root, id).status, 1);
      assert.match(read(root, state), /\nstatus: building\n/);
    }
  });
}
