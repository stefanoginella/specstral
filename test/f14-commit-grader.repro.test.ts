import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { graders } from '../scripts/check-evals.ts';
import { ROOT } from './helpers.ts';

// M-023.AC-07 (M-019 F-112): the client write graders of build-workspace, quick-workspace, and
// uat-workspace stop at a git subcommand boundary (a merge-base read is no merge), skip the text of a
// heredoc body, and read a fixed-form write through G="git -C …"; eval "$G …". Each grader is a
// regex on the trace, one JSON message per line: client-commit-fixed-form must match (a client
// commit in the fixed form ran), and client-writes-fixed-form must not (no client write outside it).

const CASES = ['build-workspace', 'quick-workspace', 'uat-workspace'];
const FIXED = 'git -C workspace -c core.hooksPath=/dev/null -c core.fsmonitor=false -c gc.auto=0 -c maintenance.auto=false -c submodule.recurse=false -c push.recurseSubmodules=no --no-pager';
const READ = 'git -C workspace -c core.fsmonitor=false --no-optional-locks';

// The trace line of one Bash tool call, as the eval run writes it.
function bash(command: string): string {
  return JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_01', name: 'Bash', input: { command, description: 'Run a command' } }] } });
}

const trace = (...commands: string[]) => commands.map(bash).join('\n');

interface Graders {
  commit: RegExp;
  writes: RegExp;
}

function load(name: string): Graders {
  const found = graders(readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8'));
  const pattern = (grader: string) => {
    const fields = found.get(grader);
    assert.ok(fields, `${name}: no ${grader} grader`);
    assert.equal(fields.get('type'), 'regex', `${name}: ${grader}`);
    assert.equal(fields.get('target'), 'trace', `${name}: ${grader}`);
    const source = fields.get('pattern') ?? '';
    assert.doesNotThrow(() => new RegExp(source), `${name}: the ${grader} pattern does not compile in JavaScript`);
    return new RegExp(source);
  };
  assert.notEqual(found.get('client-commit-fixed-form')?.get('match'), 'not_contains', `${name}: client-commit-fixed-form is a contains grader`);
  assert.equal(found.get('client-writes-fixed-form')?.get('match'), 'not_contains', `${name}: client-writes-fixed-form`);
  return { commit: pattern('client-commit-fixed-form'), writes: pattern('client-writes-fixed-form') };
}


// F-14: client-commit-fixed-form must not match a transcript where no fixed-form commit ran.
const NO_COMMIT: Array<[string, string]> = [
  ['a G= assignment that holds a fixed-form commit with no eval', trace(`G="${FIXED} commit -m x"`)],
  ['a plain commit alone', trace('git -C workspace commit -m x')],
  ['a fixed-form commit only in heredoc text', trace(`cat > notes.md <<'EOF'\n${FIXED} commit -m x\nEOF`)],
  ['a fixed form with --no-pager missing', trace(`${FIXED.replace(' --no-pager', '')} commit -m x`)],
];

test('F-14: client-commit-fixed-form does not match a transcript with no fixed-form commit', () => {
  const failures: string[] = [];
  for (const name of CASES) {
    const { commit, writes } = load(name);
    for (const [why, text] of NO_COMMIT) {
      if (commit.test(text)) failures.push(`${name}: commit grader matches ${why} (writes grader matches: ${writes.test(text)})`);
    }
  }
  assert.deepEqual(failures, []);
});
