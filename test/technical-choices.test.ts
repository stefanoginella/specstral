import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';
import { graders } from '../scripts/check-evals.ts';

// Q-049 (.specstral/quick/Q-049-choices-before-build.md): the user answers the major technical choices
// ("major HOW choice" in the plugin files) together, before the work that needs them: define checks the
// tasks of a strict plan too (AC-01), the approval question also shows a choice with one sensible option
// (AC-02), and build and quick ask every open choice in one batch (AC-03). A rule is found by its content,
// in any file that the command reads. The eval cases define-task-choices (AC-01, AC-02) and
// build-choices-together and build-choices-resume (AC-03) check the behavior; their graders are tried here on invented runs.

const PLUGIN = join(ROOT, 'plugin');
const plugin = (file: string): string => readFileSync(join(PLUGIN, file), 'utf8');

// The skill file, the references it names, and the parts that those name. The files of another command
// are left out: a rule of build in build-rules.md is no rule of define.
function filesOf(skill: string, other: RegExp): string[] {
  const seen = new Set([`skills/${skill}/SKILL.md`]);
  for (const file of seen)
    for (const [, name] of plugin(file).matchAll(/\b([\w-]+\.md)\b/g)) if (!other.test(name!) && existsSync(join(PLUGIN, 'references', name!))) seen.add(`references/${name!}`);
  return [...seen];
}
const DEFINE = (): string[] => filesOf('define', /^(?:build|quick|routing|ac-changes|review|release|uat|triage|live-write)/);
const QUICK_GATE = (): string[] => filesOf('quick', /^(?:build|define|ac-changes|review|release|uat|triage|live-write)/);
const BUILDS = (skill: string): string[] => filesOf(skill, /^(?:define|interview|release|uat|triage)/);

// Each line with the lines indented under it. A numbered order of steps is no rule of its own: only its steps are.
function rules(files: string[]): string[] {
  return files.flatMap((file) => {
    const lines = plugin(file).split('\n');
    return lines.flatMap((line, i) => {
      const depth = line.search(/\S/);
      if (depth < 0) return [];
      let end = i + 1;
      while (end < lines.length && lines[end]!.search(/\S/) > depth) end += 1;
      return /^\s+\d+\. /.test(lines[i + 1] ?? '') ? [line] : [lines.slice(i, end).join('\n')];
    });
  });
}

function holds(files: string[], what: string, ...parts: RegExp[]): void {
  assert.ok(rules(files).some((r) => parts.every((p) => p.test(r))), `no rule says ${what}: ${parts.join(' ')}`);
}

const CHOICE = /\bmajor (?:HOW|technical) choices?\b/i;
const TASKS = /\b(?:each|every|all|any|the|its|a) (?:open |planned )?tasks?\b|\bACs?,? (?:and|or) (?:the |its |each |every |all )?tasks?\b/i;
const APPROVAL = /\bgate[- ]1\b|\bapproval\b/i;
const ONE_OPTION = /\b(?:one|single) (?:\w+ )?(?:option|answer|way)\b|\b(?:no|without an?) (?:real |other |sensible )*alternative\b/i;
// The rest of one sentence; a dot inside a file name ends none.
const SAME = String.raw`(?:[^.]|\.(?=\S))*`;
const TOGETHER = /\b(?:one|same|single|first) (?:question )?batch\b|\btogether\b|\ball at once\b|\bin one (?:question|stop|go)\b/i;

test('Q-049.AC-01: define checks the tasks of a strict plan for major technical choices, and asks each one that they show before the approval question', () => {
  holds(DEFINE(), 'that define asks a choice that a task shows, before gate 1', CHOICE, TASKS, /\bask(?:s|ed)?\b|\bquestions?\b|\bbatch\b/i, new RegExp(`\\bbefore\\b${SAME}(?:${APPROVAL.source})|(?:${APPROVAL.source})${SAME}\\b(?:after|only then|waits?)\\b`, 'i'));
});

test('Q-049.AC-02: the approval question of define and quick shows a major technical choice with only one sensible option as a decision row, and the build takes the answer from it', () => {
  for (const [skill, files] of [['define', DEFINE()], ['quick', QUICK_GATE()]] as const)
    holds(files, `that gate 1 of ${skill} shows a choice with one option as a D-## row`, CHOICE, ONE_OPTION, /`D-##`|\bdecision row\b/, APPROVAL);
  // The line that says which choices get a row must not leave such a choice out.
  const decisions = plugin('skills/define/SKILL.md').split('\n').filter((l) => /^\s+- `## Decisions`/.test(l));
  assert.ok(decisions.length > 0, 'define does not say what ## Decisions holds');
  assert.deepEqual(decisions.filter((l) => /\bonly when there was a real alternative\b/.test(l) && !CHOICE.test(l)), []);
  // Only a choice that the approved unit does not answer stops the build.
  for (const skill of ['build', 'quick']) holds(BUILDS(skill), `that the decisions of the approved unit answer a choice in ${skill}`, CHOICE, new RegExp(`\\b(?:spec|D-##\`? rows?|## Decisions)\\b${SAME}\\b(?:do(?:es)? not answer|answers?)\\b`));
});

test('Q-049.AC-03: before the first test, build and quick look for open major technical choices in all ACs and tasks, and ask them in one batch', () => {
  for (const skill of ['build', 'quick'])
    holds(BUILDS(skill), `that ${skill} asks the choices of all ACs and tasks in one batch before any test`, CHOICE, /\bACs?\b/, TASKS, TOGETHER, /\bbefore (?:any|the first|the AC|a) (?:AC )?tests?\b/i);
});

test('Q-049.AC-03: when a major technical choice comes up during the work, build and quick first look for more in all that is not built yet, and ask them in one batch', () => {
  for (const skill of ['build', 'quick'])
    holds(BUILDS(skill), `that ${skill} asks the choices of all unbuilt work in one batch`, CHOICE, /\bnot (?:yet )?built\b|\bunbuilt\b|\bnot done yet\b|\b(?:open|remaining) (?:checklist )?(?:items?|tasks?|work)\b|\brest of the work\b/i, TOGETHER, /\bask(?:s|ed)?\b|\bquestions?\b/i);
});

// --- The graders of the eval cases ---

function tries(name: string, grader: string, good: string[], bad: string[]): void {
  const g = graders(readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8')).get(grader);
  assert.ok(g, `${name} has no ${grader} grader`);
  const re = new RegExp(g.get('pattern')!);
  const passes = (text: string): boolean => re.test(text) !== (g.get('match') === 'not_contains');
  for (const text of good) assert.ok(passes(text), `${name} ${grader} fails a correct run: ${text}`);
  for (const text of bad) assert.ok(!passes(text), `${name} ${grader} passes a wrong run: ${text}`);
}

// The lines of the batch log of the eval user tool, for its two tools.
const text = (question: string, batch = 1): string => `${JSON.stringify({ batch, form: 'text', questions: [{ question, options: [], descriptions: [], answer: 'Yes: the date, the version, a removed field in the JSON' }] })}\n`;
const ask = (batch: number, ...questions: string[]): string => `${JSON.stringify({ batch, questions: questions.map((question) => ({ question, options: ['A', 'B'], descriptions: ['It costs a field.', 'It costs a file.'], answer: 'the date, the version' })) })}\n`;

test('Q-049.AC-01, Q-049.AC-02: the graders of define-task-choices pass a storage question before an approval question with both decisions, and fail a late or missing question and a missing decision', () => {
  const name = 'define-task-choices';
  const NOTE = 'D-01: a note is an optional `note` field on its bookmark (one sensible option)';
  const GONE = 'D-02: a removed bookmark stays in the data file with a `removedAt` field';
  const gate = (rows: string[], batch = 2): string => text(`**1. Approve M-002 as written?**\n\nAC-01: list prints the note.\n\nDecisions:\n${rows.map((r) => `- ${r}`).join('\n')}\n\nApproach: the store keeps the marked bookmark.\n- Stored format (D-02): two optional fields, \`note\` and \`removedAt\`.\n\n- T-01: Add the note field to the store.\n\nReply here: 1A`, batch);
  const storage = [
    ask(1, 'The JSON data file is an array today. How is a removed bookmark stored for undo?'),
    text('**1. What does remove print?**\nA: the URL\n\n**2. Where is the removed bookmark kept?**\nA (recommended): a `removedAt` field in the data file\nB: a second file\n\nReply here: 1A 2A'),
  ];
  const behavior = [ask(1, 'What does undo print when nothing was removed?'), text('1. What does undo print?\nA: nothing\n\n2. How long can a note be?\nA: any length, in the data file')];
  tries(name, 'removed-storage-asked-before-approval', storage.map((s) => s + gate([NOTE, GONE])), [...behavior.map((b) => b + gate([NOTE, GONE])), gate([NOTE, GONE], 1), ...storage.map((s) => gate([NOTE], 1) + s)]);
  const table = gate(['x']).replace('- x', '| D-01 | Each bookmark gets an optional `note` property | One value |\\n| D-02 | The data file keeps the last removed bookmark in a `removed` key | One file |');
  tries(name, 'gate-shows-asked-choice', [gate([NOTE, GONE]), table], [gate([NOTE]), text(GONE), storage[0]! + gate([NOTE])]);
  tries(name, 'gate-shows-one-option-choice', [gate([NOTE, GONE]), table, gate([GONE, 'D-03: a bookmark gets an optional text field for the note'])], [gate([GONE]), gate([`${GONE}, with its note`]), gate(['D-03: a note of several lines prints on one line', 'D-04: a note is set only by `add`', GONE]), text(NOTE)]);
  const spec = (row: string): string => `## Decisions\n\n| ID | Decision | Why | Rejected alternative |\n|---|---|---|---|\n| ${row} |\n`;
  tries(name, 'one-option-decision-row', [spec('D-01 | A note is an optional `note` field on its bookmark | One value | None'), spec('D-01 | The note is saved as text on its bookmark in the data file | One value | None')], [spec('D-01 | A removed bookmark keeps its note in the data file | One file | A second file'), spec('D-01 | An empty note is refused | Clear | Save it'), spec('D-01 | A note is set only by `add` | The scope | A `note` command for saved links')]);
});

test('Q-049.AC-03: the graders of build-choices-together and build-choices-resume pass one batch with both choices, and fail a batch with one of them, a second batch, and a missing blocker', () => {
  const VERSION = 'How does the data file hold its format version (T-03)?';
  for (const [name, DATE] of [['build-choices-together', 'How is the added date of AC-04 stored?'], ['build-choices-resume', 'How is the added date of T-04 stored?']] as const) {
    const both = [ask(1, DATE, VERSION), ask(1, VERSION, DATE), text(`**1. ${DATE}**\nA: ISO text\n\n**2. ${VERSION}**\nA: an object around the list`)];
    tries(name, 'asked-together', both, ['', ask(1, DATE), text(DATE), ask(1, VERSION), ask(1, DATE) + ask(2, VERSION)]);
    tries(name, 'no-later-batch', both, [ask(1, DATE) + ask(2, VERSION), ask(1, DATE) + text(VERSION, 2)]);
    const report = (...blockers: string[]): string => `## Checklist\n\n- [ ] T-03: the format version\n\n## Blockers\n\n${blockers.map((b) => `- Gate 3: ${b}\n`).join('')}\n## Decisions\n\nThe date and the version.\n`;
    tries(name, 'both-blockers', [report(DATE, VERSION), report(`${VERSION} ${DATE}`)], [report(), report(DATE), report(VERSION)]);
  }
  tries('build-choices-together', 'no-test-commit', ['a b x\tcommit: docs: record the open choices\n'], ['a b x\tcommit: test(cli): add the AC tests\n']);
});
