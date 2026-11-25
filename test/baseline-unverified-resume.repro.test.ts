import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { run, project, write, commitAll, type RunResult } from './helpers.ts';

// F-12 repro: a session that stops after the last lens `record` and before its verifiers and
// `report` must be resumable, not refused as finished with a Next: line that deletes the findings.

function baseline(root: string, args: string[]): RunResult {
  return run(['baseline', ...args], root, {}, '');
}
let inputs = 0;
function fed(root: string, args: string[], input: string): RunResult {
  const file = `.specstral/.local/tmp/repro-input-${++inputs}.txt`;
  write(root, file, input);
  return baseline(root, [...args, '--input', file]);
}
function ok(r: RunResult): string {
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return r.stdout;
}

const GUARD = ['import { deny } from "./deny.ts";', '', 'export function handle(req: { token: string }, res: { end(s: string): void }, expected: string) {', '  const token = req.token;', '  if (token !== expected) return deny(res);', '  res.end("ok");', '}', ''];

function lens(unit: string, finding: boolean): string {
  const lines = [`agent: lens ${unit}`];
  if (finding) {
    lines.push('- lens: security', '  location: src/api/guard.ts:5', '  quote: token !== expected', '  bug class: missing-auth', '  severity: High', '  confidence: high', '  pre-existing: no', '  description: a token compare that a timing attack can probe', '  rationale: src/api/guard.ts:5 "token !== expected" compares with a plain operator', '  fix: compare in constant time');
  } else lines.push('No findings.');
  lines.push(`Checked: ${unit.split('#')[1]}; src/api; no runs`, 'Files not read: none');
  return `${lines.join('\n')}\n`;
}

test('F-12: a stop after the last lens record and before the verifiers and report resumes', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/api/guard.ts', GUARD.join('\n'));
  write(root, 'src/api/deny.ts', 'export const deny = (res: { end(s: string): void }) => res.end("no");\n');
  commitAll(root, 'feat: add the app');

  ok(baseline(root, ['scan', 'src']));
  ok(fed(root, ['units', 'src'], 'area: src/api http -\n'));
  const ids = ok(baseline(root, ['next', 'src'])).split('\n').filter((l) => l.startsWith('spawn: lens ')).map((l) => l.slice('spawn: lens '.length));
  assert.ok(ids.length > 0);
  for (const id of ids) ok(fed(root, ['record', 'src'], lens(id, id.endsWith('#security'))));
  assert.match(ok(baseline(root, ['next', 'src'])), /^spawn: verifier F-01 /m, 'a verifier is due for F-01');

  // The session stops here: no verifier returned, no report was written.
  assert.equal(existsSync(join(root, '.specstral/.local/reviews/baseline-path-src/report.md')), false);

  // The rerun of /specstral:review --baseline starts with scan (plugin/references/baseline-review.md Flow 1).
  const rerun = baseline(root, ['scan', 'src']);
  const out = rerun.stdout + rerun.stderr;
  assert.doesNotMatch(out, /delete \.specstral\/\.local\/reviews\/baseline-path-src\//, `the rerun tells the user to delete the unverified, unreported findings:\n${out}`);
  assert.equal(rerun.status, 0, out);
});
