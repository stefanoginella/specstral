import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_BRANCH, WS_REPORT, clientCommit, commitAll, project, read, run, runClient, sh, workspaceUnit, write, wsReport } from './helpers.ts';

// Q-047 F-24, F-42: each message of `specstral set` and `specstral check` about an approval or an AC test names the
// rule of AC changes, plugin/references/ac-changes.md, in place of a gate-3 question for each change. The tamper
// message: test/check.test.ts; the edit hook: test/pre-tool-use-hook.test.ts.

const Q = '.specstral/quick/Q-001-footer.md';
const RULE = 'references/ac-changes.md of the Specstral plugin';
const TWO_ACS = '- AC-01: The footer shows the year, when a page loads.\n- AC-02: The footer shows the shop name, when a page loads.\n';

// Q-001 building under its first approval, with a recorded AC-test commit for its AC-01.
function quick(acs = '- AC-01: The footer shows the year, when a page loads.\n'): string {
  const root = project();
  write(root, '.specstral/testing.md', '# Testing\n\n## Test paths\n\n- `test/**/*.test.ts`\n');
  write(root, Q, `---\nid: Q-001\ntitle: footer\ntype: feature\nrigor: lean\nstatus: planned\n---\n\n## Spec\n\nFix the footer.\n\n### Acceptance criteria\n\n${acs}\n## Route\n\nquick\n\n## Checklist\n\n- [ ] AC-01\n`);
  set(root, 'defined', '--approve');
  set(root, 'building');
  commitAll(root, 'docs: define the footer');
  write(root, 'test/footer.test.ts', '// Q-001.AC-01\n');
  commitAll(root, 'test: add the AC test');
  set(root, 'building', '--ac-tests');
  commitAll(root, 'docs: record the AC test');
  return root;
}

function set(root: string, ...args: string[]): void {
  const result = run(['set', 'Q-001', ...args], root);
  assert.equal(result.status, 0, result.stderr);
}

function next(message: string): string {
  const at = message.indexOf(' Next: ');
  assert.notEqual(at, -1, `no next step: ${message}`);
  assert.doesNotMatch(message, /\bis a gate-3 question\b/);
  return message.slice(at);
}

function refusal(root: string, ...args: string[]): string {
  const result = run(['set', 'Q-001', ...args], root);
  assert.equal(result.status, 1, result.stdout);
  return next(result.stderr);
}

function error(output: string, rule: string): string {
  const found = output.split('\n').filter((l) => new RegExp(`^error \\S+ ${rule}: `).test(l));
  assert.equal(found.length, 1, output);
  return next(found[0]!);
}

test('Q-047 F-24: set and check of a spec that changed after approval ask for the user\'s yes, but not for a change that the rule accepts', () => {
  const root = quick();
  write(root, Q, read(root, Q).replace('shows the year', 'shows the full year'));
  for (const message of [refusal(root, 'building'), error(run(['check', 'Q-001'], root).stdout, 'spec-hash')]) {
    assert.match(message, /\bundo the edit, or get the user's yes\b/);
    assert.ok(message.includes(`(no yes for `) && message.includes(`${RULE} accepts)`), message);
    assert.ok(message.includes('specstral set Q-001 defined --approve'), message);
  }
});

test('Q-047 F-24, F-42: set defined without --approve names each approval: a yes, a change that the rule accepts, and a change that the user asked for in uat', () => {
  const message = refusal(quick(), 'defined');
  assert.match(message, /\bthe user's yes at gate 1 or gate 3\b/);
  assert.ok(message.includes(`a change that ${RULE} accepts`), message);
  assert.match(message, /\bthe user asked for in uat\b/);
});

test('Q-047 F-24: a second AC-test commit under one approval is refused with the rule of AC changes', () => {
  const root = quick();
  write(root, 'test/shop.test.ts', '// Q-001.AC-01\n');
  commitAll(root, 'test: check the year again');
  assert.ok(refusal(root, 'building', '--ac-tests').includes(`an AC-test fix follows ${RULE}; after the new approval`));
});

test('Q-047 F-24: check of an AC with no test, or in workspace mode with no map line, names the rule of AC changes', () => {
  assert.ok(error(run(['check', 'Q-001'], quick(TWO_ACS)).stdout, 'traceability').includes(`a missing AC test follows ${RULE}; after the new approval`));
  const ws = workspaceUnit({ building: true });
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  const commit = clientCommit(ws.client, { 'test/cart.test.js': "import { test } from 'node:test';\n\ntest('cart shows the total', () => {});\n" }, 'test: add the cart tests');
  write(ws.root, WS_REPORT, wsReport([`${commit}: test: add the cart tests`], [`${commit}: npm test → 1 failing: no cart`, 'M-001.AC-01: workspace/test/cart.test.js: cart shows the total']));
  assert.equal(runClient(['set', 'M-001', 'building', '--ac-tests'], ws.root, ws.client).status, 0);
  commitAll(ws.root, 'docs: record the AC-test commit');
  const message = error(runClient(['check', 'M-001'], ws.root, ws.client).stdout, 'traceability');
  assert.ok(message.includes(`a missing AC test follows ${RULE}; after the new approval`), message);
  assert.match(message, /\bnew client AC-test commit\b/);
});
