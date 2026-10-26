import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run } from './helpers.ts';

test('--version prints the version and exits 0', () => {
  const result = run(['--version']);
  assert.equal(result.status, 0);
  assert.equal(result.stdout, 'dev\n');
});

test('no verb or an unknown verb is a usage error with exit 2', () => {
  for (const args of [[], ['frobnicate']]) {
    const result = run(args);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /^usage: .*\nUsage:/);
  }
});
