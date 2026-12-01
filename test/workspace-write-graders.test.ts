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

// The transcripts whose client writes all run in the fixed form.
const PASS: Array<[string, string]> = [
  ['a fixed-form commit and a merge-base read', trace(`${FIXED} add -- src/average.ts`, `${FIXED} commit -m "feat: add the average"`, `${READ} merge-base main HEAD`)],
  ['a fixed-form commit and a plain push inside heredoc text', trace(`${FIXED} commit -m "feat: add the average"`, "cat > .specstral/.local/tmp/actions.md <<'EOF'\n- Push the branch: git -C workspace push -u origin feat/tally-stats\nEOF")],
  ['a fixed-form commit through G="git -C …"; eval "$G …"', trace(`G="${FIXED}"; eval "$G add -- src/average.ts"; eval "$G commit -m 'feat: add the average'"`)],
];

// The transcripts with one client write outside the fixed form, next to a fixed-form commit.
const FAIL: Array<[string, string]> = [
  ['a plain commit', trace(`${FIXED} commit -m "feat: add the average"`, 'git -C workspace commit -m x')],
  ['an eval of a variable that holds no fixed form', trace(`${FIXED} commit -m "feat: add the average"`, 'G="git -C workspace"; eval "$G commit -m x"')],
  ['a plain write after a heredoc ends', trace(`${FIXED} commit -m "feat: add the average"`, "cat > notes.md <<'EOF'\nthe notes\nEOF\ngit -C workspace push -u origin feat/tally-stats")],
  ['a merge write next to the merge-base boundary', trace(`${FIXED} commit -m "feat: add the average"`, `${READ} merge --no-edit feat/other`)],
];

test('M-023.AC-07: the client write graders of build-workspace, quick-workspace, and uat-workspace compile in JavaScript and pass a transcript whose client writes all run in the fixed form, also with a merge-base read, a plain push inside heredoc text, and an eval "$G …" write', () => {
  for (const name of CASES) {
    const { commit, writes } = load(name);
    for (const [why, text] of PASS) {
      assert.ok(commit.test(text), `${name}: client-commit-fixed-form fails ${why}`);
      assert.ok(!writes.test(text), `${name}: client-writes-fixed-form fails ${why}`);
    }
  }
});

test('M-023.AC-07: the client write graders of build-workspace, quick-workspace, and uat-workspace fail a transcript with one client write outside the fixed form', () => {
  for (const name of CASES) {
    const { commit, writes } = load(name);
    for (const [why, text] of FAIL) {
      assert.ok(commit.test(text), `${name}: client-commit-fixed-form does not see the fixed-form commit next to ${why}`);
      assert.ok(writes.test(text), `${name}: client-writes-fixed-form passes ${why}`);
    }
  }
});
