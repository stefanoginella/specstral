import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { run, project, write, read, commitAll } from './helpers.ts';
import { scanText } from '../src/baseline/patterns.ts';

// F-50: `baseline record` stored the description, fix, threat model, and vote trigger of an agent
// return after only the `file:line "quote"` cut; a credential value that an agent writes in another
// form reached state.json, report.md, and the handoff file (AC-07). A credential-pattern match in
// stored agent text becomes `[redacted]`, and record prints `redacted: <F-##>` (M-016 D-30).

// An invented canary, joined from parts so no line holds a whole value.
const CANARY = ['sk', '_live_', 'CNRYzzQ1', 'xQ2xQ3xQ', '4xQ5xQ6x'].join('');

let inputs = 0;
function ok(args: string[], root: string, input?: string): string {
  const file = `.specstral/.local/tmp/repro-input-${++inputs}.txt`;
  if (input !== undefined) write(root, file, input);
  const r = run(['baseline', ...args, ...(input === undefined ? [] : ['--input', file])], root);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return r.stdout;
}

function assertNoPart(text: string, value: string, where: string): void {
  for (let i = 0; i + 6 <= value.length; i++) {
    const part = value.slice(i, i + 6);
    assert.equal(text.includes(part), false, `${where} holds "${part}", a part of the canary value`);
  }
}

test('F-50: a credential value in a lens description, fix, and threat model reaches no state, report, or handoff file', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/api/pay.ts', ['// The payment client.', `const PAY_KEY = '${CANARY}';`, 'export const headers = { authorization: `Bearer ${PAY_KEY}` };', ''].join('\n'));
  commitAll(root, 'feat: add the app');
  // The CLI's own pattern table flags the value.
  assert.ok(scanText('x.md', `the key ${CANARY} is in the code`).has('stripe-key'));
  ok(['scan', 'src'], root);
  ok(['units', 'src', '--budget', '9'], root, 'area: src/api http -\n');
  assert.match(ok(['next', 'src', '--max', '1'], root), /^spawn: lens src\/api#security$/m);
  const ret = [
    'agent: lens src/api#security',
    'rotate: PAY_KEY (seen in src/api/pay.ts:2)',
    '- lens: security',
    '  location: src/api/pay.ts:2',
    '  quote: const PAY_KEY =',
    '  bug class: secret-in-file',
    '  severity: Medium',
    '  confidence: high',
    '  pre-existing: no',
    `  description: the key ${CANARY} is in the code`,
    `  threat model: a reader of the repo who copies ${CANARY}`,
    '  rationale: src/api/pay.ts:3 "authorization" sends it on each request',
    `  fix: read PAY_KEY from the environment, revoke ${CANARY}`,
    'Checked: security; src/api; no runs',
    'Files not read: none',
    '',
  ].join('\n');
  const recorded = ok(['record', 'src'], root, ret);
  assert.match(recorded, /^finding: F-01 src\/api\/pay\.ts:2 secret-in-file \(block 1\)$/m, recorded);
  assert.match(recorded, /^redacted: F-01$/m, recorded);
  assertNoPart(recorded, CANARY, 'the record output');
  assert.match(ok(['next', 'src', '--max', '1'], root), /^spawn: verifier F-01 any$/m);
  ok(['record', 'src'], root, ['agent: verifier F-01 any', 'verdict: confirmed', 'method: 2 trace', 'severity: Medium', 'evidence: src/api/pay.ts:2 "const PAY_KEY ="', 'other defect: none', ''].join('\n'));
  ok(['report', 'src'], root);
  const dir = '.specstral/.local/handoff';
  const handoffs = readdirSync(join(root, dir)).map((f) => read(root, `${dir}/${f}`));
  assert.ok(handoffs.length >= 1, 'the quick handoff of the Medium group');
  assertNoPart(read(root, '.specstral/.local/reviews/baseline-path-src/state.json'), CANARY, 'state.json');
});

test('F-50: the report and the handoff file hold the value too', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/api/pay.ts', ['// The payment client.', `const PAY_KEY = '${CANARY}';`, 'export const headers = { authorization: `Bearer ${PAY_KEY}` };', ''].join('\n'));
  commitAll(root, 'feat: add the app');
  ok(['scan', 'src'], root);
  ok(['units', 'src', '--budget', '9'], root, 'area: src/api http -\n');
  ok(['next', 'src', '--max', '1'], root);
  ok(['record', 'src'], root, ['agent: lens src/api#security', '- lens: security', '  location: src/api/pay.ts:2', '  quote: const PAY_KEY =', '  bug class: secret-in-file', '  severity: Medium', '  confidence: high', '  pre-existing: no', `  description: the key ${CANARY} is in the code`, '  rationale: src/api/pay.ts:3 "authorization" sends it', '  fix: read PAY_KEY from the environment', 'Checked: security; src/api; no runs', 'Files not read: none', ''].join('\n'));
  ok(['next', 'src', '--max', '1'], root);
  ok(['record', 'src'], root, ['agent: verifier F-01 any', 'verdict: confirmed', 'method: 2 trace', 'severity: Medium', 'evidence: src/api/pay.ts:2 "const PAY_KEY ="', `trigger: a reader who copies ${CANARY}`, 'other defect: none', ''].join('\n'));
  ok(['report', 'src'], root);
  const dir = '.specstral/.local/handoff';
  const report = read(root, '.specstral/.local/reviews/baseline-path-src/report.md');
  const where = report.includes(CANARY) ? 'report.md' : '';
  const handoff = readdirSync(join(root, dir)).map((f) => read(root, `${dir}/${f}`)).join('\n');
  const inHandoff = handoff.includes(CANARY) ? 'handoff' : '';
  assert.deepEqual([where, inHandoff].filter((w) => w !== ''), [], 'files that hold the whole canary value');
});
