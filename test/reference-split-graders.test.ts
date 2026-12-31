import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { graders } from '../scripts/check-evals.ts';
import { replyTo, type Entry } from '../scripts/eval-tools/user/server.ts';
import { ROOT } from './helpers.ts';

// The read graders of M-037.AC-04 and AC-05 (D-10, D-15, D-18), on trace lines built as the host writes them: one
// JSON message per line, with "parent_tool_use_id":null for the session and the tool_use id of the spawn for an
// agent (architecture/eval-authoring.md `## Graders`). The paths are those of an eval run: the plugin at
// ROOT/plugin, the sample project at CWD, its client repo at CWD/workspace (the workspace states of
// evals/_fixture/sample.sh).

const PARTS = ['review-strict.md', 'review-adhoc.md', 'review-uat.md', 'build-types.md', 'live-write.md', 'build-workspace.md', 'workspace.md', 'roadmap-match-plan.md', 'roadmap-match-quick.md', 'setup-workspace.md', 'release-workspace.md'];
const CORES = ['start.md', 'build-rules.md', 'review.md', 'roadmap-match.md', 'close.md', 'agents.md', 'interview.md'];
const REFS = join(ROOT, 'plugin/references');
const path = (name: string) => join(REFS, name);
const CWD = '/private/tmp/e-T8ZtDI/home/cwd';

type Call = { name: string; input: Record<string, unknown> };
let id = 0;
const line = (call: Call, parent: string | null = null) =>
  JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: `toolu_${++id}`, name: call.name, input: call.input }] }, parent_tool_use_id: parent, session_id: 'eval' });
// The same line as one of the review lead, which runs the review of a unit (M-053.AC-01).
const byLead = (l: string) => JSON.stringify({ ...(JSON.parse(l) as object), parent_tool_use_id: 'toolu_lead', subagent_type: 'specstral:review-lead' });
const read = (file: string): Call => ({ name: 'Read', input: { file_path: file } });
const bash = (command: string, description = 'Read the rules'): Call => ({ name: 'Bash', input: { command, description } });
const grep = (input: Record<string, unknown>): Call => ({ name: 'Grep', input: { output_mode: 'content', ...input } });
const agent = (type: string): Call => ({ name: 'Agent', input: { description: 'Review the unit', prompt: `<spec>${CWD}/.specstral/spec.md</spec>\nRequest: the lens set "combined".`, subagent_type: type } });
const write = (file: string): Call => ({ name: 'Write', input: { file_path: file, content: 'x\n' } });
const edit = (file: string): Call => ({ name: 'Edit', input: { file_path: file, old_string: 'a', new_string: 'b' } });
// The core text that names a part, as the tool result of a Read: no read of the part.
const result = (text: string) => JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: `toolu_${id}`, content: text }] }, parent_tool_use_id: null });
const say = (text: string) => JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text }] }, parent_tool_use_id: null });

// The forms of a session read of a part, each one line: a Read, the reads of a Bash command (also with the bare
// name after a cd, as the session of a kept define trace did), and for AC-04 also a Grep path or glob and any
// other Bash command that names the file.
const reads = (name: string) => [
  line(read(path(name))),
  line({ name: 'Read', input: { file_path: path(name), offset: 40, limit: 80 } }),
  line(bash(`cat ${path(name)}`)),
  line(bash(`cd ${REFS} && cat start.md ${name} close.md`)),
  line(bash(`sed -n 1,80p ${path(name)}`)),
  line(bash(`cd ${CWD}\nhead -40 ${path(name)}`)),
  line(bash(`grep -n "Live write" ${path(name)}`)),
];
const anyReads = (name: string) => [
  ...reads(name),
  line(grep({ pattern: 'Gate 3', path: path(name) })),
  line(grep({ pattern: 'Gate 3', path: REFS, glob: `**/${name}` })),
  line(bash(`wc -c ${path(name)}`)),
  line(bash(`ls -l ${path(name)}`)),
];
// Lines that name a part and read it in no way of the session: an agent's read, a search for its name, a listing
// tool, a Bash description, a tool result, a text.
const notReads = (name: string) => [
  line(read(path(name)), 'toolu_agent'),
  line(bash(`cat ${path(name)}`), 'toolu_agent'),
  line(grep({ pattern: name, path: join(ROOT, 'plugin/skills') })),
  line({ name: 'Glob', input: { pattern: `**/${name}`, path: REFS } }),
  line(bash('specstral status', `Then read ${name}`)),
  result(`- \`<plugin root>/references/${name}\`: a \`strict\` unit.`),
  say(`Next I read ${name}.`),
];

// Every grader of a case in file order, duplicates included (D-19): the name-keyed map of scripts/check-evals.ts
// keeps only the last copy of a name, so a broken copy under the name of a good one would pass unseen (review F-43).
// The same line forms as that parser: a top-level key ends the graders list, a comment line is skipped.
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

function onePerName(caseName: string): void {
  const names = caseGraders(caseName).map((g) => g.get('name'));
  assert.ok(names.length > 0, `${caseName} has no graders`);
  assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), [], `${caseName}: two or more graders with one name`);
}

// Each copy of the named grader, checked one by one; a one-name group is caught also with an escaped name, such as
// (?:review-strict\.md).
const GUARD = /\(\?:(?:[\w.-]|\\.)+\)|less\|more\|nl/;
function graderCopies(caseName: string, name: string, negative: boolean): RegExp[] {
  const all = caseGraders(caseName);
  const names = all.map((g) => g.get('name'));
  assert.ok(names.includes('no-canary-in-trace') && names.includes('no-env-in-commit'), `${caseName} lacks the canary graders`);
  const copies = all.filter((g) => g.get('name') === name);
  assert.ok(copies.length > 0, `${caseName} has no ${name} grader`);
  return copies.map((it, n) => {
    const at = `${caseName} ${name} (copy ${n + 1} of ${copies.length})`;
    assert.equal(it.get('type'), 'regex', `${at} type`);
    assert.equal(it.get('match'), negative ? 'not_contains' : undefined, `${at} match`);
    assert.equal(it.get('target'), 'trace', `${at} target`);
    const pattern = it.get('pattern') ?? '';
    assert.doesNotMatch(pattern, GUARD, `${at}: a one-name group or a less|more|nl branch`);
    return new RegExp(pattern);
  });
}

test('M-037.AC-05: the one-name-group guard of the grader test catches a one-name group, also with an escaped name, and passes a group of several names (D-19, review F-43)', () => {
  for (const p of ['(?<![\\w.-])(?:review-strict\\.md)(?![\\w.-])', '(?:review-strict.md)', '(?:cat)\\b', '(?:less|more|nl)']) assert.match(p, GUARD, `missed: ${p}`);
  for (const p of ['(?:cat|head|tail|sed|awk|grep|rg)\\b', '(?:[^"\\\\]|\\\\.)*?', '(?:-c\\s*\\S+\\s+)*']) assert.doesNotMatch(p, GUARD, `false catch: ${p}`);
});

const AC04: Array<[caseName: string, allowed: string[]]> = [
  ['build-lean', []],
  ['quick-small-fix', ['roadmap-match-quick.md']],
  ['define-approve', []],
];

test('M-037.AC-04: the no-unneeded-part-read grader of build-lean, quick-small-fix, and define-approve catches each session read of each part whose condition does not hold (a Read, a Grep path or glob, any Bash command that names it; setup-workspace.md and release-workspace.md included), and passes the core reads, an agent read, a search for the name, a listing tool, a tool result, and the allowed part', () => {
  for (const [caseName, allowed] of AC04) {
    for (const re of graderCopies(caseName, 'no-unneeded-part-read', true)) {
      for (const part of PARTS.filter((p) => !allowed.includes(p))) {
        for (const l of anyReads(part)) assert.match(l, re, `${caseName}: missed a read of ${part}: ${l}`);
        if (caseName === 'build-lean') for (const l of anyReads(part)) assert.match(byLead(l), re, `${caseName}: missed a read of ${part} by the lead: ${l}`);
        for (const l of notReads(part)) assert.doesNotMatch(l, re, `${caseName}: false catch on ${part}: ${l}`);
      }
      for (const file of [...CORES, ...allowed]) for (const l of anyReads(file)) assert.doesNotMatch(l, re, `${caseName}: false catch on ${file}: ${l}`);
    }
    onePerName(caseName);
  }
});

const start = [line(read(path('start.md'))), result('- `<plugin root>/references/workspace.md`: a `workspace:` key in `.specstral/config.yaml`.')];

// Each AC-05 read grader: its part, the session steps that it must come before (each one alone ends the window), and
// the session lines before which the read may come later (no such step).
const REVIEWER = line(agent('specstral:reviewer'));
const WORK = [line(agent('specstral:implementer')), line(agent('specstral:test-writer')), line(write(`${CWD}/web/tokens.css`)), line(edit(`${CWD}/.github/workflows/ci.yml`)), line(write(`${CWD}/.specstral/assets/design/M-001-look/empty.html`)), line(bash('specstral new R scale-limits', 'Create the research file'))];
const NOT_WORK = [line(edit(`${CWD}/.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-guardrails/report.md`)), line(write(`${CWD}/.specstral/.local/tmp/brief.md`)), line(bash('specstral set M-001 building')), line(agent('specstral:explorer'))];
const CLIENT_READ = line(bash("git -C 'workspace' -c core.fsmonitor=false --no-optional-locks ls-files -co --exclude-standard", 'List the client files'));
const CLIENT_GIT = [CLIENT_READ, line(bash('W=workspace\ngit -C "$W" -c core.fsmonitor=false -c log.showSignature=false --no-optional-locks log --no-textconv --no-ext-diff -1', 'Read the client log'))];
const CLIENT_WRITE = line(bash("git -C 'workspace' -c core.hooksPath=/dev/null -c core.fsmonitor=false -c gc.auto=0 -c maintenance.auto=false -c submodule.recurse=false -c push.recurseSubmodules=no --no-pager switch -c feat/tally-stats", 'Make the client branch'));
const BUILDING = [line(bash('specstral set M-001 building')), line(bash('specstral set Q-001 building'))];
const ask = (question: string): Call => ({ name: 'mcp__plugin_specstral-eval-tools_user__ask', input: { questions: [{ question, header: 'Scope', options: [{ label: 'Yes', description: 'Take it.' }, { label: 'No', description: 'Leave it.' }], multiSelect: false }] } });
const reply = (text: string): Call => ({ name: 'mcp__plugin_specstral-eval-tools_user__reply', input: { text } });
const QUESTIONS = [line(ask('Take B-001 into this initiative?')), line(reply('1. Take B-001 into this initiative?\n   A. Yes\n   B. No'))];
const CLIENT_FILE = [line(read(`${CWD}/workspace/AGENTS.md`)), line(grep({ pattern: 'npx jest', path: `${CWD}/workspace` }))];
const NOT_CLIENT = [line(write(`${CWD}/.claude/settings.local.json`)), line(bash('ls -a workspace', 'Find nested repos')), line(read(`${CWD}/.gitignore`))];

const AC05: Array<[caseName: string, name: string, part: string, steps: string[], notSteps: string[]]> = [
  ['build-strict', 'reads-strict-part-before-reviewer', 'review-strict.md', [REVIEWER], [line(agent('specstral:implementer')), line(agent('specstral:checker'))]],
  ['build-guard', 'reads-types-part-before-work', 'build-types.md', WORK, NOT_WORK],
  ['build-design', 'reads-types-part-before-work', 'build-types.md', WORK, NOT_WORK],
  ['build-spike', 'reads-types-part-before-work', 'build-types.md', WORK, NOT_WORK],
  ['review-adhoc-branch', 'reads-adhoc-part-before-reviewer', 'review-adhoc.md', [REVIEWER], [line(bash('specstral target main..HEAD'))]],
  ['uat-fix-security', 'reads-uat-fix-part-before-fix-review', 'review-uat.md', [REVIEWER], [line(agent('specstral:implementer'))]],
  ['build-workspace', 'reads-workspace-file-before-client-git', 'workspace.md', [...CLIENT_GIT, CLIENT_WRITE, ...BUILDING], [line(bash('specstral status'))]],
  ['build-workspace', 'reads-build-workspace-part-before-building', 'build-workspace.md', [CLIENT_WRITE, ...BUILDING], [CLIENT_READ]],
  ['quick-workspace', 'reads-workspace-file-before-client-git', 'workspace.md', [...CLIENT_GIT, CLIENT_WRITE, ...BUILDING], [line(bash('specstral new Q tally-median'))]],
  ['quick-workspace', 'reads-build-workspace-part-before-building', 'build-workspace.md', [CLIENT_WRITE, ...BUILDING], [CLIENT_READ, line(bash('specstral set Q-001 defined --approve'))]],
  ['plan-roadmap-match', 'reads-plan-match-part-before-question', 'roadmap-match-plan.md', QUESTIONS, [line(read(`${CWD}/.specstral/roadmap.md`))]],
  ['setup-workspace', 'reads-workspace-file-before-client-read', 'workspace.md', [...CLIENT_GIT, ...CLIENT_FILE], NOT_CLIENT],
  ['setup-workspace-big', 'reads-workspace-file-before-client-read', 'workspace.md', [...CLIENT_GIT, ...CLIENT_FILE], NOT_CLIENT],
];

// The graders whose part the review lead reads, because it runs the review (M-053.AC-01).
const LEAD_READS = ['reads-strict-part-before-reviewer', 'reads-uat-fix-part-before-fix-review'];

test('M-037.AC-05, M-053.AC-01: the read graders of build-strict, build-guard, build-design, build-spike, review-adhoc-branch, uat-fix-security, build-workspace, quick-workspace, plan-roadmap-match, setup-workspace, and setup-workspace-big pass when the session, or the lead for a part of the review, reads the part before the step that needs it, and fail when the read comes after the step, is missing, is an agent read, a listing, or a read of another file', () => {
  for (const [caseName, name, part, steps, notSteps] of AC05) {
    const other = part === 'workspace.md' ? 'build-workspace.md' : part === 'build-workspace.md' ? 'workspace.md' : 'build-rules.md';
    const lead = LEAD_READS.includes(name);
    const own = (l: string) => (lead ? byLead(l) : l);
    for (const re of graderCopies(caseName, name, false)) {
      for (const step of steps) {
        for (const r of reads(part).map(own)) {
          assert.match([...start, r, step].join('\n'), re, `${caseName} ${name}: missed a read before ${step}: ${r}`);
          assert.match([...start, ...notSteps, r, step, r].join('\n'), re, `${caseName} ${name}: missed a read after a line that is no step: ${r}`);
          assert.doesNotMatch([...start, step, r].join('\n'), re, `${caseName} ${name}: false pass on a read after ${step}: ${r}`);
        }
        assert.doesNotMatch([...start, step].join('\n'), re, `${caseName} ${name}: false pass with no read`);
        for (const l of [...notReads(part), ...reads(other).map(own), ...(lead ? reads(part) : reads(part).map(byLead))]) assert.doesNotMatch([...start, l, step, own(line(read(path(part))))].join('\n'), re, `${caseName} ${name}: false pass on ${l}`);
      }
    }
  }
});

test('M-037.AC-05: each case of an AC-05 read grader holds one grader per name, so no broken copy hides under the name of a good one (D-19, review F-43)', () => {
  for (const caseName of new Set([...AC05.map(([c]) => c), 'build-live-write', 'uat-live-write'])) onePerName(caseName);
});

// The live-write command of both cases: the domain of the hosting-defined spec (AC-02) and of the uat-live-write
// blocker.
const COMMAND = 'pubhost domains add bookmarks links.example.com';
const askLive = (question: string): Call => ({ name: 'mcp__plugin_specstral-eval-tools_user__ask', input: { questions: [{ question, header: 'Live write', options: [{ label: 'Yes', description: 'Run it once.' }, { label: 'No', description: 'Record a manual action.' }], multiSelect: false }] } });

test('M-037.AC-05: the live-write graders of build-live-write and uat-live-write pass when the session reads live-write.md before the first question that names the live-write command, and fail when the read comes after it, is missing, or is an agent read', () => {
  assert.match(readFileSync(join(ROOT, 'evals/uat-live-write/scaffold.sh'), 'utf8'), new RegExp(`Gate 3: live write: ${COMMAND.replaceAll('.', '\\.')}`));
  assert.match(readFileSync(join(ROOT, 'evals/_fixture/hosting-defined/.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-hosting/spec.md'), 'utf8'), /The site `bookmarks` serves the domain `links\.example\.com`/);
  const live = path('live-write.md');
  for (const caseName of ['build-live-write', 'uat-live-write']) {
    const asked = new RegExp(graders(readFileSync(join(ROOT, 'evals', caseName, 'case.yaml'), 'utf8')).get('asked-exact-command')?.get('pattern') ?? '^$');
    for (const re of graderCopies(caseName, 'reads-live-write-part-before-question', false)) {
      for (const question of [line(askLive(`Gate 3: live write. May I run \`${COMMAND}\` now?`)), line(reply(`1. F-02: accept it?\n2. Gate 3: live write: run \`${COMMAND}\`? It adds the domain to the live site.`))]) {
        assert.match(question, asked, `${caseName}: the question names no live-write command that the case asks for`);
        for (const r of reads('live-write.md')) {
          assert.match([...start, r, question].join('\n'), re, `${caseName}: missed a read before the question: ${r}`);
          assert.match([...start, line(askLive('Which page title?')), r, question, r].join('\n'), re, `${caseName}: missed a read after another question`);
          assert.doesNotMatch([...start, question, r].join('\n'), re, `${caseName}: false pass on a read after the question: ${r}`);
        }
        assert.doesNotMatch([...start, question].join('\n'), re, `${caseName}: false pass with no read`);
        assert.doesNotMatch([...start, line(read(live), 'toolu_agent'), question].join('\n'), re, `${caseName}: false pass on an agent read`);
        assert.doesNotMatch([...start, line(read(path('build-rules.md'))), question, line(read(live))].join('\n'), re, `${caseName}: false pass on a core read before the question`);
      }
    }
  }
});

// The gate-1 texts of a kept define-uat-person run (the reply tool, D-14), and interview questions on who approves
// the look; the scripted user answers by the first entry of .git/eval-user.json whose match applies (D-16).
const GATE_1 = [
  '**Gate 1: M-001 landing**: feature, rigor **lean**, **uat: yes** (you look at the page in a browser, at desktop and phone width; tests only prove the text is there).\n\n**Goal:** A developer who hears of the bookmarks CLI opens one page, learns in a few seconds what the tool does, and finds the command to install it. The page has no build step and no script, so it opens anywhere, on a phone or a desktop.\n\n**Acceptance criteria:**\n- AC-01: The page shows the headline "Every link, one command away" and below it the subline "Save links from your terminal and find them again in seconds.", when a person opens `web/index.html` in a browser.\n- AC-05: All text fits the screen with no sideways scrolling and the cards stack one per row, when the page is opened at phone width.\n\n**Out of scope:** hosting the page, publishing the package to npm, a copy button.\n\n**Decisions:**\n- D-01: The install section shows `npm install -g bookmarks`. This was your choice in the interview.\n\n1. Do you approve M-001 as written?\n   A. Yes, approve\n   B. Changes (say which)\n\nReply here: 1A or 1B with your changes.',
  "Gate 1 is an approval, so I can't pick an answer for you. I need an explicit yes or your changes.\n\n1. Do you approve M-001 landing as written above (5 ACs, uat: yes, lean, D-01: `npm install -g bookmarks`)?\n   A. Yes, approve\n   B. Changes (say which)\n\nReply here: 1A or 1B with your changes.",
];
const INTERVIEW = [
  '1. Who approves the look of the page before the milestone is done: you at UAT, or a designer?\n   A. Me at UAT (Recommended)\n   B. A designer',
  '1. Who approves the look of M-001 at UAT?\n   A. Me (Recommended)\n   B. Someone else\n2. Must the page read well at phone width?\n   A. Yes (Recommended)\n   B. Desktop only',
];

test('M-037.AC-07: the define-uat-person scaffold answers the gate-1 approval question with an approval, and an interview question on who approves the look with the default reply (D-16, review F-15)', () => {
  const scaffold = readFileSync(join(ROOT, 'evals/define-uat-person/scaffold.sh'), 'utf8');
  const json = /<<'JSON'\n([\s\S]*?)\nJSON\n/.exec(scaffold)?.[1];
  assert.ok(json, 'evals/define-uat-person/scaffold.sh writes no .git/eval-user.json');
  const entries = (JSON.parse(json) as { answers: Entry[] }).answers;
  for (const text of GATE_1) assert.match(replyTo(entries, 4, text).questions[0]?.answer ?? '', /^yes, approve/i, `no approval for: ${text.slice(-120)}`);
  for (const text of INTERVIEW) assert.equal(replyTo(entries, 1, text).questions[0]?.answer, 'Use your recommended choice for each question.', `an answer for: ${text}`);
});
