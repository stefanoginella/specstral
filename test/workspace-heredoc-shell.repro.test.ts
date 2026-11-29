import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { graders } from '../scripts/check-evals.ts';
import { ROOT } from './helpers.ts';

const FIXED = 'git -C workspace -c core.hooksPath=/dev/null -c core.fsmonitor=false -c gc.auto=0 -c maintenance.auto=false -c submodule.recurse=false -c push.recurseSubmodules=no --no-pager';
const bash = (command: string) => JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_01', name: 'Bash', input: { command, description: 'Run a command' } }] } });
const trace = (...c: string[]) => c.map(bash).join('\n');

const SHELL_HEREDOCS: Array<[string, string]> = [
  ["bash <<'EOF' with a plain push", trace(`${FIXED} commit -m "feat: add the average"`, "bash <<'EOF'\ngit -C workspace push -u origin feat/x\nEOF")],
  ['sh <<EOF with a plain push', trace(`${FIXED} commit -m "feat: add the average"`, 'sh <<EOF\ngit -C workspace push -u origin feat/x\nEOF')],
];

for (const name of ['build-workspace', 'quick-workspace', 'uat-workspace']) {
  test(`${name}: client-writes-fixed-form flags a plain write in a heredoc that a shell runs`, () => {
    const found = graders(readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8'));
    const writes = new RegExp(found.get('client-writes-fixed-form')!.get('pattern')!);
    for (const [why, text] of SHELL_HEREDOCS) assert.ok(writes.test(text), `${name}: client-writes-fixed-form passes ${why}`);
  });
}
