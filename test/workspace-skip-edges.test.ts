import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { milestoneHash } from '../src/hash.ts';
import { WS_SPEC, project, read, run, runClient, sh, workspaceUnit, write } from './helpers.ts';

// M-023.AC-04 and AC-03 edges (F-15, F-16, F-17): the line test of the mode-off skip, its one
// warning, and a refused scp-form remote URL.

const REPORT = '.specstral/initiatives/I-001-shop/milestones/M-001-cart/report.md';
// An AC-test commit that the root does not hold.
const GONE = '0123456789abcdef0123456789abcdef01234567';

// A root project with no workspace: key and M-001 at status, its AC-test commit gone, and the record
// text of report.md; the root test file names no AC ID.
function unit(record: string, status = 'building'): string {
  const root = project();
  write(root, '.specstral/testing.md', '# Testing\n\n## Test paths\n\n- `test/**/*.test.ts`\n');
  write(root, 'test/cart.test.ts', '// no IDs\n');
  write(root, '.specstral/initiatives/I-001-shop/plan.md', '---\nid: I-001\ntitle: shop\nstatus: active\n---\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n| M-001 | cart | | | → spec.md | |\n');
  const spec = `---\nid: M-001\ntitle: cart\ntype: feature\nrigor: lean\nuat: no\nstatus: ${status}\nspec_hash: HASH\n---\n\n## Acceptance criteria\n\n- AC-01: The cart shows the total, when an item is added.\n- AC-02: The cart shows zero, when it is empty.\n`;
  const hash = milestoneHash(spec);
  write(root, WS_SPEC, spec.replace('spec_hash: HASH\n', `spec_hash: ${hash}\nac_test_commits:\n  - ${GONE} ${hash.slice(0, 12)}\n`));
  write(root, REPORT, `---\nid: M-001\n---\n\n${record}`);
  return root;
}

const issueLines = (stdout: string) => stdout.split('\n').filter((l) => /^(error|warn) /.test(l));

test('M-023.AC-04: with no workspace: key, an empty ## Client commits heading, or one with only its template comment, and no map line, is no client commit line: check gives the tamper and traceability errors', () => {
  for (const section of ['## Client commits\n\n', '## Client commits\n\n<!-- - <commit>: <subject> -->\n']) {
    const building = run(['check'], unit(section));
    assert.match(building.stdout, new RegExp(`^error \\S+ tamper: AC-test commit ${GONE.slice(0, 12)} of M-001 `, 'm'), building.stdout);
    const done = run(['check'], unit(section, 'done'));
    for (const ac of ['M-001.AC-01', 'M-001.AC-02']) assert.match(done.stdout, new RegExp(`^error \\S+ traceability: ${ac} has no test that names it`, 'm'), done.stdout);
    for (const out of [building, done]) {
      assert.doesNotMatch(out.stdout, / workspace: /, out.stdout);
      assert.equal(out.status, 1, out.stdout);
    }
  }
});

test('M-023.AC-04: with no workspace: key and a map line, or a full-SHA ## Client commits line, check exits 0 and its only issue line is the one workspace warning at the ac_test_commits line', () => {
  const records = [
    '## AC tests\n\n- M-001.AC-01: workspace/test/cart.test.js: cart shows the total\n- M-001.AC-02: workspace/test/cart.test.js: cart is empty\n',
    `## Client commits\n\n- ${GONE}: test: add the cart tests\n`,
  ];
  for (const record of records) {
    const root = unit(record);
    const out = run(['check'], root);
    const at = read(root, WS_SPEC).split('\n').indexOf('ac_test_commits:') + 1;
    const lines = issueLines(out.stdout);
    assert.equal(lines.length, 1, out.stdout);
    assert.match(lines[0]!, new RegExp(`^warn ${WS_SPEC.replaceAll('.', '\\.')}:${at} workspace: `), out.stdout);
    assert.equal(out.status, 0, out.stdout);
  }
});

test('M-023.AC-03: set building refuses and check reports a scp-form remote URL whose <owner>/<repo> part holds shell syntax, with its set-url fix, and nothing of it runs', () => {
  const ws = workspaceUnit();
  sh(ws.client, 'config', 'remote.origin.url', 'git@github.com:o/r$(touch${IFS}pwned).git');
  const item = "remote.origin.url (.git/config): git -C 'workspace' remote set-url origin <url>";
  const set = runClient(['set', 'M-001', 'building'], ws.root, ws.client);
  assert.equal(set.status, 1, set.stdout + set.stderr);
  assert.deepEqual(set.stderr.split('\n').slice(1).filter((l) => l !== '' && !/ Next: /.test(l)), [item], set.stderr);
  const check = runClient(['check', 'M-001'], ws.root, ws.client);
  const errors = check.stdout.split('\n').filter((l) => /^error \S+ workspace-config: /.test(l));
  assert.equal(errors.length, 1, check.stdout);
  assert.ok(errors[0]!.includes(' remote.origin.url (.git/config).') && errors[0]!.endsWith(" Next: git -C 'workspace' remote set-url origin <url>"), check.stdout);
  assert.equal(check.status, 1, check.stdout);
  for (const dir of [ws.root, ws.client]) assert.equal(existsSync(join(dir, 'pwned')), false, 'a URL part ran as a shell command');
});
