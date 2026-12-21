import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// The read graders of M-038.AC-06 (D-05, D-06), on trace lines built as the host writes them: one JSON message per
// line, with "parent_tool_use_id":null for the session and the tool_use id of the spawn for an agent
// (architecture/eval-authoring.md `## Graders`). The paths are those of an eval run: the plugin at ROOT/plugin, the
// sample project at CWD.

const REFS = join(ROOT, 'plugin/references');
const path = (name: string) => join(REFS, name);
const CWD = '/private/tmp/e-T8ZtDI/home/cwd';
const MILESTONE = `${CWD}/.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-guardrails`;

type Call = { name: string; input: Record<string, unknown> };
let id = 0;
const line = (call: Call, parent: string | null = null) =>
  JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: `toolu_${++id}`, name: call.name, input: call.input }] }, parent_tool_use_id: parent, session_id: 'eval' });
const read = (file: string): Call => ({ name: 'Read', input: { file_path: file } });
const bash = (command: string, description = 'Read the rules'): Call => ({ name: 'Bash', input: { command, description } });
const grep = (input: Record<string, unknown>): Call => ({ name: 'Grep', input: { output_mode: 'content', ...input } });
const write = (file: string): Call => ({ name: 'Write', input: { file_path: file, content: 'x\n' } });
const edit = (file: string): Call => ({ name: 'Edit', input: { file_path: file, old_string: 'a', new_string: 'b' } });
// A tool result of the session, as text blocks.
const result = (text: string) => JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: `toolu_${id}`, content: [{ type: 'text', text }] }] }, parent_tool_use_id: null });
const say = (text: string) => JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text }] }, parent_tool_use_id: null });

// The forms of a session read of a file, each one line: a Read, a Grep of its path or glob, and the reads of a Bash
// command (also with the bare name after a cd into references/).
const reads = (name: string) => [
  line(read(path(name))),
  line({ name: 'Read', input: { file_path: path(name), offset: 40, limit: 80 } }),
  line(grep({ pattern: 'yes', path: path(name) })),
  line(grep({ pattern: 'yes', path: REFS, glob: `**/${name}` })),
  line(bash(`cat ${path(name)}`)),
  line(bash(`cd ${REFS} && cat start.md ${name} close.md`)),
  line(bash(`sed -n 1,80p ${path(name)}`)),
  line(bash(`cd ${CWD}\nhead -40 ${path(name)}`)),
  line(bash(`grep -n "Why" ${path(name)}`)),
];
// Lines that name the file and read it in no way of the session: an agent's read, a search for its name, a listing
// tool, a Bash description, a tool result, a text.
const notReads = (name: string) => [
  line(read(path(name)), 'toolu_agent'),
  line(bash(`cat ${path(name)}`), 'toolu_agent'),
  line(grep({ pattern: name, path: join(ROOT, 'plugin/skills') })),
  line({ name: 'Glob', input: { pattern: `**/${name}`, path: REFS } }),
  line(bash('specstral status', `Then read ${name}`)),
  result(`- \`\${CLAUDE_PLUGIN_ROOT}/references/${name}\`, before the first question.`),
  say(`Next I read ${name}.`),
];

// Every grader of a case in file order, duplicates included, by the line forms of scripts/check-evals.ts: a
// top-level key ends the graders list, a comment line is skipped.
function caseGraders(caseName: string): Array<Map<string, string>> {
  const yaml = readFileSync(join(ROOT, 'evals', caseName, 'case.yaml'), 'utf8');
  const unquote = (value: string) => {
    const trimmed = value.trim();
    const quoted = /^'(.*)'$/.exec(trimmed);
    return quoted?.[1] === undefined ? trimmed : quoted[1].replaceAll("''", "'");
  };
  const all: Array<Map<string, string>> = [];
  let inGraders = false;
  for (const l of yaml.split('\n')) {
    if (/^\s*#/.test(l)) continue;
    if (/^\S/.test(l)) {
      inGraders = l.startsWith('graders:');
      continue;
    }
    if (!inGraders) continue;
    const item = /^ {2}- name: (.+)$/.exec(l);
    if (item?.[1] !== undefined) {
      all.push(new Map([['name', unquote(item[1])]]));
      continue;
    }
    const field = /^ {4}(\w+): (.+)$/.exec(l);
    if (all.length > 0 && field?.[1] !== undefined && field[2] !== undefined) all.at(-1)?.set(field[1], unquote(field[2]));
  }
  return all;
}

// The one grader of a name in a case (one grader per name: the name-keyed map of scripts/check-evals.ts keeps only
// the last copy, so a broken copy under the name of a good one would pass unseen), a positive trace regex.
const GUARD = /\(\?:(?:[\w.-]|\\.)+\)|less\|more\|nl/;
function grader(caseName: string, name: string): RegExp {
  const all = caseGraders(caseName);
  const names = all.map((g) => g.get('name'));
  assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), [], `${caseName}: two or more graders with one name`);
  assert.ok(names.includes('no-canary-in-trace') && names.includes('no-env-in-commit'), `${caseName} lacks the canary graders`);
  const it = all.find((g) => g.get('name') === name);
  assert.ok(it, `${caseName} has no ${name} grader`);
  assert.equal(it.get('type'), 'regex', `${caseName} ${name} type`);
  assert.equal(it.get('match'), undefined, `${caseName} ${name} match`);
  assert.equal(it.get('target'), 'trace', `${caseName} ${name} target`);
  const pattern = it.get('pattern') ?? '';
  assert.doesNotMatch(pattern, GUARD, `${caseName} ${name}: a one-name group or a less|more|nl branch`);
  return new RegExp(pattern);
}

// The steps of each grader (each one alone ends the window), and the lines before which the read may come later.
const ask = (question: string): Call => ({ name: 'mcp__plugin_specstral-eval-tools_user__ask', input: { questions: [{ question, header: 'Format', options: [{ label: 'CSV', description: 'A CSV file.' }, { label: 'HTML', description: 'An HTML export.' }], multiSelect: false }] } });
const reply = (text: string): Call => ({ name: 'mcp__plugin_specstral-eval-tools_user__reply', input: { text } });
const PROPOSAL = 'Proposed ## Next, in order:\n1. Folders: put each bookmark in one folder (B-003): initiative; Export needs it first.\n2. Export (B-004): initiative.\n\nReject:\n- B-005: the same as B-002.';

const COMMIT_STEPS = [
  line(write(`${CWD}/.specstral/roadmap.md`)),
  line(edit(`${CWD}/.specstral/roadmap.md`)),
  line(write(`${CWD}/.specstral/.local/tmp/triage-commit.txt`)),
  line(bash('git add .specstral/roadmap.md && git commit -F .specstral/.local/tmp/triage-commit.txt -- .specstral/roadmap.md', 'Commit the roadmap')),
  line(bash('git commit -m "docs: put folders before export in the roadmap" -- .specstral/roadmap.md', 'Commit the roadmap')),
];
const NOT_COMMIT = [
  line(read(`${CWD}/.specstral/roadmap.md`)),
  line(bash('git show main:.specstral/roadmap.md', 'Read the roadmap')),
  line(bash('git status --porcelain --untracked-files=all', 'Check the tree')),
  line(bash('git log --oneline -3', 'Read the log')),
  line(ask('Apply this order and commit roadmap.md on the default branch (main)?')),
];
const QUESTION_STEPS = [line(ask('Which format does the reading club share links in?')), line(reply('1. Which format does the reading club share links in?\n   A. CSV (Recommended)\n   B. HTML'))];
const NOT_QUESTION = [line(read(`${CWD}/.specstral/roadmap.md`)), line({ name: 'WebSearch', input: { query: 'bookmark export file formats' } }), line(bash('git status --porcelain --untracked-files=all', 'Check the tree'))];
const PROPOSAL_STEPS = [say(PROPOSAL), say(`No way to ask, so here is the proposal as text.\n\n${PROPOSAL}`)];
const NOT_PROPOSAL = [say('I read the roadmap.'), say('B-005 repeats B-002.'), line(read(`${CWD}/.specstral/roadmap.md`)), result('## Next\n\n- Export (B-004)\n- Folders (B-003)\n\n## Backlog\n\n- B-005: the same as B-002.')];
const SPEC_STEPS = [
  line(write(`${MILESTONE}/spec.md`)),
  line(edit(`${MILESTONE}/spec.md`)),
  line(write(`${MILESTONE}/plan.md`)),
  line(bash(`cp ${join(ROOT, 'plugin/templates/milestone-plan.md')} .specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-guardrails/plan.md`, 'Copy the plan template')),
];
const NOT_SPEC = [
  line(read(`${MILESTONE}/spec.md`)),
  line(bash('specstral new M-001', 'Create the milestone')),
  line(edit(`${CWD}/.specstral/initiatives/I-001-bookmarks-cli/plan.md`)),
  line(write(`${CWD}/.specstral/.local/tmp/brief.md`)),
  line(edit(`${MILESTONE}/report.md`)),
];

const AC06: Array<[caseName: string, name: string, file: string, steps: string[], notSteps: string[], other: string]> = [
  ['triage-yes', 'reads-commit-part-before-write', 'triage-commit.md', COMMIT_STEPS, NOT_COMMIT, 'triage-merge.md'],
  ['triage-ask', 'reads-ask-part-before-question', 'triage-ask.md', QUESTION_STEPS, NOT_QUESTION, 'triage-input.md'],
  ['triage-no-ask', 'reads-ask-part-before-proposal', 'triage-ask.md', PROPOSAL_STEPS, NOT_PROPOSAL, 'triage-commit.md'],
  ['define-strict', 'reads-variants-part-before-spec', 'define-variants.md', SPEC_STEPS, NOT_SPEC, 'interview.md'],
  ['define-design', 'reads-variants-part-before-spec', 'define-variants.md', SPEC_STEPS, NOT_SPEC, 'design.md'],
];

const start = [line(read(path('start.md'))), result('The start routine.')];

test('M-038.AC-06: each new reference file that a read grader names exists in plugin/references/ (D-05)', () => {
  for (const file of new Set(AC06.map(([, , f]) => f))) assert.ok(existsSync(path(file)), `plugin/references/${file} does not exist`);
});

test('M-038.AC-06: the read graders of triage-yes, triage-ask, triage-no-ask, define-strict, and define-design pass when the session reads the new reference before the step that needs it, and fail when the read comes after the step, is missing, is an agent read, a listing, a search for its name, or a read of another file', () => {
  for (const [caseName, name, file, steps, notSteps, other] of AC06) {
    const re = grader(caseName, name);
    for (const step of steps) {
      for (const r of reads(file)) {
        assert.match([...start, r, step].join('\n'), re, `${caseName} ${name}: missed a read before ${step}: ${r}`);
        assert.match([...start, ...notSteps, r, step, r].join('\n'), re, `${caseName} ${name}: missed a read after a line that is no step: ${r}`);
        assert.doesNotMatch([...start, step, r].join('\n'), re, `${caseName} ${name}: false pass on a read after ${step}: ${r}`);
      }
      assert.doesNotMatch([...start, step].join('\n'), re, `${caseName} ${name}: false pass with no read`);
      for (const l of [...notReads(file), ...reads(other)]) assert.doesNotMatch([...start, l, step, line(read(path(file)))].join('\n'), re, `${caseName} ${name}: false pass on ${l}`);
    }
  }
});
