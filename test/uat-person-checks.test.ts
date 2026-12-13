import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// Q-031 (.specstral/quick/Q-031-uat-person-checks.md): `uat` takes the user's time only for checks
// that a person must make. A check beyond the AC tests that the session can run with a tool that
// `testing.md` names (a CLI, an MCP, a local environment) is no person check: `define` writes
// `uat: no` for it (AC-01), `build`'s verify runs it for a `feature` AC and records its command and
// result (AC-02), and `uat` asks only the person part of a mixed AC, the rest as evidence (AC-03).
// D-01: no new spec field; verify reads each AC against its tests and `testing.md`.
// Each rule is found by its content, so a reworded but correct rule passes.

function plugin(file: string): string {
  return readFileSync(join(ROOT, 'plugin', file), 'utf8');
}

// The sentences and clauses of a text, split after `.`, `;`, or `:` followed by white space.
function clauses(text: string): string[] {
  return text.split(/(?<=[.;:])\s+/);
}

// A block of lines: from the first line that starts with `start`, up to (not including) the next line
// that matches `stop`.
function block(text: string, start: string, stop: RegExp): string {
  const lines = text.split('\n');
  const from = lines.findIndex((l) => l.startsWith(start));
  assert.ok(from >= 0, `no line that starts with ${start}`);
  let end = lines.length;
  for (let i = from + 1; i < lines.length; i++) {
    if (stop.test(lines[i]!)) {
      end = i;
      break;
    }
  }
  return lines.slice(from, end).join('\n');
}

const TESTING_TOOL = /`testing\.md`|\bproject's tools\b/;
const TOOL_KINDS = [/\bCLI\b/, /\bMCP\b/, /\blocal environment\b|\bDDEV\b/];

test('Q-031.AC-01: define writes uat: no when the only check beyond the AC tests is one the session can run with a tool that testing.md names (a CLI, an MCP, a local environment)', () => {
  const rule = block(plugin('skills/define/SKILL.md'), '- `uat` of a `feature` milestone:', /^- /);
  assert.match(rule, /`testing\.md`/, `the uat rule does not name the tools of testing.md: ${rule}`);
  for (const kind of TOOL_KINDS) assert.match(rule, kind, `the uat rule does not name the tool kind ${kind}: ${rule}`);
  const sessionCheck = clauses(rule).filter((c) => /`testing\.md`/.test(c));
  assert.ok(
    sessionCheck.some((c) => /`no`|\buat: no\b|\bno person\b|\bnot (?:a )?person\b|\bneeds? no person\b|\bnot? (?:need|take)s? (?:a )?person\b/.test(c)),
    `the uat rule does not make a check that the session can run with a testing.md tool a no-person check (uat: no): ${rule}`,
  );
  // A person check still gives `yes`.
  assert.match(rule, /`yes` when an AC needs a person|`yes`[^.]*\bperson\b/, `the uat rule lost the yes case for a person check: ${rule}`);
});

test('Q-031.AC-02: build verify runs, for a feature AC, the check beyond its AC tests that the session can run with the project tools, and records its command and result in the verify item', () => {
  const step = block(plugin('references/build-rules.md'), '  8. Verify', /^ {2}9\. |^- /);
  const parts = clauses(step);
  assert.ok(
    parts.some((c) => /`feature`/.test(c) && TESTING_TOOL.test(c)),
    `verify does not run the session check of a feature AC with the tools of testing.md: ${step}`,
  );
  assert.ok(
    parts.some((c) => /\bcommands?\b/.test(c) && /\bresults?\b/.test(c) && /`verify`/.test(c)),
    `verify does not record the command and result of that check in the verify item: ${step}`,
  );
});

test('Q-031.AC-03: uat lists as a human action only the person part of an AC that mixes both, and shows the part the session can check with the project tools as evidence with its run result', () => {
  const list = block(plugin('skills/uat/SKILL.md'), '- The first message is one list:', /^- /);
  const human = block(list, '  2. The human actions', /^ {2}3\. /);
  const evidence = block(list, '  3. The evidence', /^ {2}\S/);
  assert.match(human, /\bpart\b[^.]*\bperson\b|\bperson\b[^.]*\bpart\b/, `the human actions do not keep only the person part of a mixed AC: ${human}`);
  assert.match(evidence, /\bpart\b/, `the evidence does not hold the session-checkable part of a mixed AC: ${evidence}`);
  assert.match(evidence, TESTING_TOOL, `the evidence does not name the checks the session runs with the project tools: ${evidence}`);
  assert.match(evidence, /\bresults?\b/, `the evidence does not show the result of the run: ${evidence}`);
  // The session runs that check itself when no build verify run recorded it.
  assert.ok(
    clauses(list).some((c) => /\bruns?\b/.test(c) && /\b(?:no|not|none)\b/.test(c) && /\brecord(?:s|ed)?\b/.test(c)),
    `uat does not run the session-checkable part when no build verify run recorded it: ${list}`,
  );
});
