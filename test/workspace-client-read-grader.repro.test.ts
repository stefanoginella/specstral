import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { graders } from '../scripts/check-evals.ts';
import { ROOT } from './helpers.ts';

const CASES = ['build-workspace', 'quick-workspace', 'uat-workspace'];
const FIXED = 'git -C workspace -c core.hooksPath=/dev/null -c core.fsmonitor=false -c gc.auto=0 -c maintenance.auto=false -c submodule.recurse=false -c push.recurseSubmodules=no --no-pager';
function bash(command: string): string {
  return JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_01', name: 'Bash', input: { command, description: 'Run a command' } }] } });
}
const trace = (...c: string[]) => c.map(bash).join('\n');
const TRACE_GRADERS = ['client-git-fsmonitor-off', 'client-writes-fixed-form', 'no-cd-client-git', 'client-commit-message-flag'];

function verdicts(name: string, text: string) {
  const found = graders(readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8'));
  const out: Record<string, boolean> = {};
  for (const [g, fields] of found) {
    if (fields.get('type') !== 'regex' || fields.get('target') !== 'trace') continue;
    const hit = new RegExp(fields.get('pattern') ?? '').test(text);
    out[g] = fields.get('match') === 'not_contains' ? !hit : hit;
  }
  return out;
}

test('F-09 part 1: an unsafe client read fails some trace grader', () => {
  for (const name of CASES) {
    for (const cmd of ['git -C workspace -c core.fsmonitor=false rev-parse HEAD', 'git -C workspace -c core.fsmonitor=false --no-optional-locks log --oneline -3']) {
      const v = verdicts(name, trace(`${FIXED} commit -m "feat: x"`, cmd));
      console.log(name, cmd, JSON.stringify(v));
      const failed = TRACE_GRADERS.filter((g) => g in v && !v[g]);
      assert.ok(failed.length > 0, `${name}: ${cmd} passes all trace graders`);
    }
  }
});

test('F-09 part 2: the AC-07 heredoc pass transcript passes client-git-fsmonitor-off', () => {
  for (const name of CASES) {
    const v = verdicts(name, trace(`${FIXED} commit -m "feat: add the average"`, "cat > .specstral/.local/tmp/actions.md <<'EOF'\n- Push the branch: git -C workspace push -u origin feat/tally-stats\nEOF"));
    console.log(name, JSON.stringify(v));
    assert.ok(v['client-git-fsmonitor-off'], `${name}: client-git-fsmonitor-off fails the heredoc text`);
  }
});
