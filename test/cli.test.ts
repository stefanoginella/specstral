import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { run, project, ROOT } from './helpers.ts';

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

test('the bundle prints the plugin.json version, on --version and on status line 1', () => {
  const { version } = JSON.parse(readFileSync(join(ROOT, 'plugin/.claude-plugin/plugin.json'), 'utf8')) as { version: string };
  const bundle = join(ROOT, 'plugin/bin/specstral');
  assert.equal(spawnSync(bundle, ['--version'], { encoding: 'utf8' }).stdout, `${version}\n`);
  const status = spawnSync(bundle, ['status'], { cwd: project(), encoding: 'utf8' }).stdout;
  assert.equal(status.split('\n')[0], `specstral ${version}`);
});
