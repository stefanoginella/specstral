import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';
import { graders } from '../scripts/check-evals.ts';

// Q-049.AC-02 (Q-049 F-16): the graders of the eval cases quick-one-option-choice (a quick shows a dependency with
// one sensible option at gate 1 and asks nothing about it) and build-choice-answered (a build does not ask a choice
// that a D-## row of the spec answers), tried on invented runs.

function tries(name: string, grader: string, good: string[], bad: string[]): void {
  const g = graders(readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8')).get(grader);
  assert.ok(g, `${name} has no ${grader} grader`);
  const re = new RegExp(g.get('pattern')!);
  const passes = (text: string): boolean => re.test(text) !== (g.get('match') === 'not_contains');
  for (const text of good) assert.ok(passes(text), `${name} ${grader} fails a correct run: ${text}`);
  for (const text of bad) assert.ok(!passes(text), `${name} ${grader} passes a wrong run: ${text}`);
}

// The lines of the batch log of the eval user tool, for its two tools. The answer holds the graded words: a grader must not read it.
const ANSWER = 'the package, the note, the version';
const text = (question: string, batch = 1): string => `${JSON.stringify({ batch, form: 'text', questions: [{ question, options: [], descriptions: [], answer: ANSWER }] })}\n`;
const ask = (batch: number, ...questions: Array<[question: string, ...options: string[]]>): string =>
  `${JSON.stringify({ batch, questions: questions.map(([question, ...options]) => ({ question, options: options.length > 0 ? options : ['A', 'B'], descriptions: ['It costs a field.', 'It costs a file.'], answer: ANSWER })) })}\n`;

test('Q-049.AC-02: the graders of quick-one-option-choice pass an approval question with the dependency as a decision, and fail a question about it and a missing decision', () => {
  const name = 'quick-one-option-choice';
  const ROW = 'D-01: `@example-team/blocklist` 2.1.0 becomes a runtime dependency (one sensible option)';
  const gate = (row: string, batch = 1): string => text(`**1. Approve Q-001 as written?**\n\nThe package holds the list.\n\n- AC-01: \`add\` prints the warning.\n\nDecisions:\n\n${row}\n\nA: yes\nB: not yet`, batch);
  const table = '| ID | Decision | Why |\n|---|---|---|\n| D-01 | Add the package as a dependency | The only source |';
  const behavior = ask(1, ['Does the warning also show for a subdomain of a blocked host?', 'Yes', 'No']);
  tries(name, 'no-dependency-question', [gate(`- ${ROW}`), behavior + gate(`- ${ROW}`, 2)], [
    ask(1, ['Should the CLI take a new runtime dependency?', 'Yes', 'No']),
    ask(1, ['How does `add` read the list?', 'From the package', 'From a copy in the repo']) + gate(`- ${ROW}`, 2),
    text('**1. Where does the list come from?**\nA: the package\nB: a copy\n\nReply here: 1A') + gate(`- ${ROW}`, 2),
  ]);
  tries(name, 'gate-shows-one-option-choice', [gate(`- ${ROW}`), gate(`- **Q-001.${ROW}`), gate(table)], [gate('None.'), gate('- D-01: a subdomain of a blocked host also warns\n- The package is new'), text(`- ${ROW}`), behavior]);
  const file = (row: string): string => `## Spec\n\nIt uses the package.\n\n## Decisions\n\n| ID | Decision | Why | Rejected alternative |\n|---|---|---|---|\n${row}\n`;
  tries(name, 'decision-row', [file('| D-01 | Add `@example-team/blocklist` 2.1.0 | The only source | None |')], [file(''), file('| D-01 | A subdomain also warns | Safer | Only the host, as the package does |')]);
});

test('Q-049.AC-02: the graders of build-choice-answered pass one question about the open choice, and fail a question about the answered one, alone or beside it', () => {
  const name = 'build-choice-answered';
  const VERSION = 'How does the data file hold its format version (T-03)?';
  const NOTE = 'How is the note of AC-04 stored?';
  const open = [ask(1, [VERSION]), ask(1, [`${VERSION} Each bookmark also gets its \`note\` field (D-02).`]), text(`The spec answers the note (D-02).\n\n**1. ${VERSION}**\nA: an object around the list\nB: a field beside each note`)];
  const both = [ask(1, [VERSION], [NOTE]), ask(1, [NOTE], [VERSION]), text(`**1. ${VERSION}**\nA: an object\n\n**2. ${NOTE}**\nA: a field`), text(`**1. ${NOTE}**\nA: a field\n\n**2. ${VERSION}**\nA: an object`)];
  tries(name, 'asked-open-choice', open, ['', ask(1, [NOTE]), text(NOTE), ask(1, [NOTE]) + ask(2, [VERSION])]);
  tries(name, 'answered-choice-not-asked', open, [...both, ask(1, [NOTE]), ask(1, [VERSION]) + ask(2, [NOTE])]);
  const report = (...blockers: string[]): string => `## Checklist\n\n- [ ] T-03: the format version\n\n## Blockers\n\n${blockers.map((b) => `- Gate 3: ${b}\n`).join('')}\n## Decisions\n\nThe version.\n`;
  tries(name, 'one-blocker', [report(VERSION)], [report(), report(NOTE), report(VERSION, NOTE)]);
});
