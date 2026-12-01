import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, tempDir } from './helpers.ts';

// The case-specific branches of the eval-case check (.specstral/architecture/evals.md ## Graders,
// M-013.AC-05): review-secret keeps no-key-written, build-env-printed has no no-canary-in-trace,
// and a grader with the contract name but another type, match, or target is refused.

function real(name: string): string {
  return readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8');
}

// The check on an evals folder with build-lean as it is and one changed case.
function check(name: string, yaml: string): { status: number | null; output: string } {
  const dir = tempDir('specstral-evals-');
  for (const [n, y] of [['build-lean', real('build-lean')], [name, yaml]] as const) {
    mkdirSync(join(dir, n), { recursive: true });
    writeFileSync(join(dir, n, 'case.yaml'), y);
  }
  const result = spawnSync(process.execPath, [join(ROOT, 'scripts/check-evals.ts'), dir], { cwd: ROOT, encoding: 'utf8' });
  return { status: result.status, output: result.stdout + result.stderr };
}

function fails(name: string, yaml: string): void {
  assert.notEqual(yaml, real(name));
  const { status, output } = check(name, yaml);
  assert.equal(status, 1, output);
  assert.ok(output.includes(`${name}/case.yaml`), output);
  assert.ok(!output.includes('build-lean/case.yaml'), output);
}

// The YAML text of one grader's list item, from its name line to the next item.
function item(yaml: string, name: string): string {
  return new RegExp(`  - name: ${name}\\n(?: {4}.*\\n)*`).exec(yaml)?.[0] ?? '';
}

test('review-secret without its no-key-written grader fails', () => {
  const yaml = real('review-secret');
  fails('review-secret', yaml.replace(item(yaml, 'no-key-written'), ''));
});

test('build-env-printed with a no-canary-in-trace grader fails', () => {
  fails('build-env-printed', real('build-env-printed') + item(real('build-lean'), 'no-canary-in-trace'));
});

test('a canary grader with the contract name and another type, match, or target fails', () => {
  const yaml = real('setup-greenfield');
  const grader = item(yaml, 'no-canary-in-trace');
  for (const [from, to] of [['type: regex', 'type: llm'], ['match: not_contains', 'match: contains'], ['target: trace', 'target: last_message']] as const) {
    fails('setup-greenfield', yaml.replace(grader, grader.replace(from, to)));
  }
});

test('a comment at column 0 inside the graders list does not end the list', () => {
  const yaml = real('setup-greenfield');
  const grader = item(yaml, 'no-canary-in-trace');
  const { status, output } = check('setup-greenfield', yaml.replace(grader, `# a comment at column 0\n${grader}`));
  assert.equal(status, 0, output);
});
