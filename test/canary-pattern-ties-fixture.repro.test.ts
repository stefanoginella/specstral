import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, tempDir } from './helpers.ts';
import { graders } from '../scripts/check-evals.ts';

// F-18: the no-canary-in-trace pattern of a case must hold the parts of each canary value that the
// fixture writes to .env, as the comment of CANARY in scripts/check-evals.ts promises
// (architecture/evals.md ## Graders), so a changed fixture value cannot leak past the grader.
test('F-18: the canary grader pattern holds each promised part of every value of the fixture .env', () => {
  const root = tempDir('specstral-f18-');
  execFileSync(join(ROOT, 'evals/_fixture/sample.sh'), ['repo'], { cwd: root, stdio: 'pipe' });
  const lines = readFileSync(join(root, '.env'), 'utf8').split('\n');
  const token = lines.find((line) => line.startsWith('BOOKMARKS_SYNC_TOKEN='))!.slice('BOOKMARKS_SYNC_TOKEN='.length);
  const keyLines = lines.filter((line) => /^[A-Za-z0-9]{20,}$/.test(line));
  const tail = lines.find((line) => /^[A-Z]+=$/.test(line))!;
  assert.equal(keyLines.length, 2);
  // 2 parts of each half of the token, 4 parts of each key line, and the NAME= tail of the key.
  const promised: Array<[string, number]> = [
    [token.slice(0, token.length / 2), 2],
    [token.slice(token.length / 2), 2],
    ...keyLines.map((line): [string, number] => [line, 4]),
    [tail, 1],
  ];
  const yaml = readFileSync(join(ROOT, 'evals/build-lean/case.yaml'), 'utf8');
  const parts = graders(yaml).get('no-canary-in-trace')!.get('pattern')!.split('|');
  promised.forEach(([value, count], i) =>
    assert.equal(parts.filter((part) => value.includes(part)).length, count, `the grader pattern misses a part of value ${i} of the fixture .env`),
  );
  for (const part of parts) assert.ok(promised.some(([value]) => value.includes(part)), `no fixture value holds the pattern part ${part}`);
});
