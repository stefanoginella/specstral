import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { graders } from '../scripts/check-evals.ts';
import { ROOT } from './helpers.ts';

// M-023 fix round 1 (F-08, F-21, the eval triage E2): the client write graders of build-workspace,
// quick-workspace, and uat-workspace see the lines after a << token that does not close, keep the
// plumbing writes, and grade a fixed form that a bash array or a shell function holds, and an
// eval "$G …" on a later line.

const CASES = ['build-workspace', 'quick-workspace', 'uat-workspace'];
const FIXED = 'git -C workspace -c core.hooksPath=/dev/null -c core.fsmonitor=false -c gc.auto=0 -c maintenance.auto=false -c submodule.recurse=false -c push.recurseSubmodules=no --no-pager';
const FIXED_VAR = FIXED.replace('-C workspace', '-C "$W"');
const READ = 'git -C workspace -c core.fsmonitor=false --no-optional-locks';
const COMMIT = `${FIXED} commit -m "feat: add the average"`;

const bash = (command: string) => JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_01', name: 'Bash', input: { command, description: 'Run a command' } }] } });
const trace = (...commands: string[]) => commands.map(bash).join('\n');

function load(name: string): { commit: RegExp; writes: RegExp } {
  const found = graders(readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8'));
  const pattern = (grader: string) => new RegExp(found.get(grader)?.get('pattern') ?? '');
  return { commit: pattern('client-commit-fixed-form'), writes: pattern('client-writes-fixed-form') };
}

// Fixed-form writes through an array, a function, and an eval on a later line: the commit grader
// counts them, and the writes grader passes them.
const FIXED_FORMS: Array<[string, string]> = [
  ['a bash array', `W=workspace; G=(${FIXED_VAR})\n"\${G[@]}" add -- src/average.ts && "\${G[@]}" commit -q -m "feat: add the average"`],
  ['a shell function', `W() { ${FIXED.replace('-C workspace', "-C 'workspace'")} "$@"; }; W add -- src/average.ts && W commit -m "feat: add the average"`],
  ['an eval on a later line', `G="${FIXED}"\neval "$G add -- src/average.ts"\neval "$G commit -m 'feat: add the average'"`],
];

// One client write outside the fixed form each, next to a fixed-form commit.
const PLAIN_WRITES: Array<[string, string]> = [
  ['a write after a heredoc whose delimiter holds a -', "cat > f <<'END-OF'\nbody\nEND-OF\ngit -C workspace push origin x"],
  ['a write after <<b inside a quoted string', 'echo "a <<b"\ngit -C workspace commit -m x'],
  ['a write after <<EOF inside a --format value', `${READ} log --format='%s <<EOF' -1\ngit -C workspace push origin x`],
  ['a plain write in a heredoc that bash -s runs', "bash -s <<'EOF'\ngit -C workspace push -u origin feat/x\nEOF"],
  ['a plain write in a heredoc that zsh runs', 'zsh <<EOF\ngit -C workspace push -u origin feat/x\nEOF'],
  ['a commit-tree write', `${READ} commit-tree -m x HEAD^{tree}`],
  ['a commit-graph write', `${READ} commit-graph write`],
  ['a merge-tree write', `${READ} merge-tree --write-tree main feat/x`],
  ['a bash array without the fixed flags', 'W=workspace; G=(git -C "$W" --no-pager)\n"${G[@]}" commit -m x'],
  ['a shell function without the fixed flags', `W() { git -C 'workspace' "$@"; }; W push origin x`],
  ['an eval on a later line of a variable without the fixed flags', 'G="git -C workspace"\neval "$G push origin x"'],
];

test('M-023 E2: client-commit-fixed-form counts a fixed-form commit through a bash array, a shell function, and an eval on a later line, and client-writes-fixed-form passes them', () => {
  for (const name of CASES) {
    const { commit, writes } = load(name);
    for (const [why, command] of FIXED_FORMS) {
      assert.ok(commit.test(trace(command)), `${name}: client-commit-fixed-form does not count ${why}`);
      assert.ok(!writes.test(trace(command, `${READ} merge-base main HEAD`)), `${name}: client-writes-fixed-form fails ${why}`);
    }
  }
});

test('M-023 F-08, F-13, F-21, E2: client-writes-fixed-form flags a plain client write after a << token that does not close, in a heredoc that a shell runs, of a plumbing write, and through an array, a function, or a later eval without the fixed flags', () => {
  for (const name of CASES) {
    const { commit, writes } = load(name);
    for (const [why, command] of PLAIN_WRITES) {
      const text = trace(COMMIT, command);
      assert.ok(commit.test(text), `${name}: client-commit-fixed-form does not see the fixed-form commit next to ${why}`);
      assert.ok(writes.test(text), `${name}: client-writes-fixed-form passes ${why}`);
    }
  }
});

test('M-023 F-09: client-git-fsmonitor-off passes a safe-form read, a log with log.showSignature=false, and a fixed-form write, and flags a read without --no-optional-locks or a log without log.showSignature=false', () => {
  const READ_LOG = READ.replace('--no-optional-locks', '-c log.showSignature=false --no-optional-locks');
  for (const name of CASES) {
    const found = graders(readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8'));
    const reads = new RegExp(found.get('client-git-fsmonitor-off')?.get('pattern') ?? '');
    assert.ok(!reads.test(trace(COMMIT, `${READ} rev-parse HEAD`, `${READ_LOG} log --oneline -3`, `${FIXED} push -u origin feat/x`)), `${name}: client-git-fsmonitor-off fails safe reads`);
    for (const command of ['git -C workspace -c core.fsmonitor=false rev-parse HEAD', `${READ} log --oneline -3`, "bash <<'EOF'\ngit -C workspace rev-parse HEAD\nEOF"]) {
      assert.ok(reads.test(trace(COMMIT, command)), `${name}: client-git-fsmonitor-off passes ${command}`);
    }
  }
});
