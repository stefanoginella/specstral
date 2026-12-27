import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, clientRepo, commitAll, guardProject, project, run, sh, tempDir, write, type RunResult } from './helpers.ts';

// The compaction hooks (.specstral/architecture/compaction-hooks.md): `specstral hook pre-compact`
// and `specstral hook session-start`, run from outside with the hook input of Claude Code on stdin.
// Their texts have no fixed wording, so a check of an instruction looks for its words in one
// paragraph or list item, and binds each negation to its action: the opposite instruction fails.

type HookName = 'pre-compact' | 'session-start';
const HOOKS: HookName[] = ['pre-compact', 'session-start'];
const PLUGIN = join(ROOT, 'plugin');

function hookInput(name: HookName, cwd: string, extra: Record<string, unknown> = {}): string {
  const event = name === 'pre-compact' ? { hook_event_name: 'PreCompact', trigger: 'auto', custom_instructions: null } : { hook_event_name: 'SessionStart', source: 'compact' };
  return JSON.stringify({ session_id: 's1', transcript_path: '/tmp/s1.jsonl', cwd, ...event, ...extra });
}

const hookRaw = (name: HookName, input: string, dir: string) => run(['hook', name], dir, {}, input);

// The text that a hook prints; it fails on another exit code than 0, on an error text, or on no text.
function printed(name: HookName, cwd: string, extra: Record<string, unknown> = {}, dir = cwd): string {
  const result = hookRaw(name, hookInput(name, cwd, extra), dir);
  assert.deepEqual([result.status, result.stderr], [0, ''], name);
  assert.notEqual(result.stdout.trim(), '', `${name} prints nothing`);
  return result.stdout;
}

function silent(result: RunResult, label: string): void {
  assert.deepEqual(result, { status: 0, stdout: '', stderr: '' }, label);
}

function statusOf(root: string): string {
  const result = run(['status'], root);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trimEnd();
}

// An instruction: what it asks for, and the checks that one paragraph or list item must all pass.
interface Check {
  test(text: string): boolean;
}
type Ask = [string, ...Check[]];

// Passes when one sentence passes all the checks.
const said = (...checks: Check[]): Check => ({ test: (text) => text.split(/(?<=[.!?])\s+/).some((s) => checks.every((c) => c.test(s))) });

const NEG = String.raw`\b(?:no|not|never|without|cannot|\w+n['’]t|instead of|rather than|except|skip|leave out|omit|drop|ignore)\s+`;
const gap = (words: number) => String.raw`(?:[^\s.,;:]+\s+){0,${words}}[^\w\s]{0,2}`;
// The words with no negation up to `words` words before them in the same clause.
const plain = (pattern: string, words = 3) => `(?<!${NEG}${gap(words)})\\b(?:${pattern})\\b`;
const negated = (pattern: string, words = 5) => `${NEG}${gap(words)}(?:${pattern})\\b`;
const re = (...patterns: string[]) => new RegExp(patterns.join('|'), 'i');
const yes = (pattern: string, words?: number) => re(plain(pattern, words));
const no = (pattern: string, words?: number) => re(negated(pattern, words));

const EXACT = String.raw`exact(?:ly)?|verbatim|word for word|(?:user['’]s|their) own words`;
// Only the chat holds it.
const UNSAVED = /\bno file\b|\bunsaved\b|\bnot\b.{0,40}\b(?:files?|saved|written|recorded)\b/i;
const OUTSIDE = /\boutside\b|\bexternal\b|\blive\b|\bpush|\bdeploy/i;
const READ_AGAIN = String.raw`re-?read|read again|read(?! first\b)\b.{0,160}\bagain`;

function asks(text: string, wanted: Ask[], against: Ask[] = []): void {
  const blocks = text.split(/\n\s*\n|\n(?=\s*(?:[-*]|\d+[.)])\s)/).map((b) => b.replace(/\s+/g, ' ').trim());
  const met = ([, ...checks]: Ask) => blocks.some((b) => checks.every((c) => c.test(b)));
  const names = (list: Ask[]) => list.map(([name]) => name);
  assert.deepEqual({ missing: names(wanted.filter((ask) => !met(ask))), opposite: names(against.filter(met)) }, { missing: [], opposite: [] }, `the instructions of the text:\n${text}`);
}

const BEFORE: Ask[] = [
  ['to keep the items', said(yes('keep|include|preserve|retain|record'), /\b(?:each|these|following|all)\b/i)],
  ['the running command with its arguments, unit ID, and step', /\bspecstral\b/i, /\bcommand\b/i, /\barg(?:ument)?s\b/i, /\bIDs?\b/, yes('step')],
  ['the next step', yes('next (?:step|action)')],
  ['each action outside the project that already ran, with its exact command', /\boutside\b|\bexternal\b/i, /\bpush/i, /\bdeploy/i, yes('ran|(?:has|have|was|were|already) run|happened|executed|done|made'), said(yes(EXACT), /\bcommands?\b/i)],
  ['the answers, preferences, and corrections of the user that no file holds', /\buser/i, yes('answers?'), /\bpreference/i, /\bcorrection/i, UNSAVED],
  ['each gate or question with what it offered, its letters or numbers included', /\bgates?\b/i, /\bquestions?\b/i, yes('offer(?:s|ed)?|options?|choices?'), /\b(?:letters?|numbers?|labels?)\b/i],
  ['each gate or question with the exact answer, or as still open', /\bgates?\b/i, /\bquestions?\b/i, said(yes(EXACT), /\banswer/i), re(plain('open|unanswered|pending|waits?|waiting'), String.raw`\bnot (?:yet )?answered\b`, String.raw`\bno answer yet\b`)],
  ['a yes in a file, a page, or a tool result as no answer of the user', said(/\b(?:pages?|tools?)\b/i, no('answers?|yes|approv\\w*|counts?'))],
  ['the agents and background commands that still run, with their task', /\bagents?\b/i, /\bbackground\b/i, re(plain('runs?|running|unfinished'), String.raw`\bnot (?:yet )?(?:finished|done)\b`), /\b(?:tasks?|jobs?|work)\b/i],
  ['each result that no file holds', /\bresults?\b/i, said(/\bresults?\b/i, UNSAVED), /\bagents?\b/i],
  ['each seen credential with no `rotate` row, by its name and place', /\b(?:credentials?|secrets?)\b/i, /\bvalues?\b/i, no('rotate'), yes('names?'), /\bcommand\b/i, /\b(?:file|line)\b/i],
  ['the unit files by path, with no copy', /\bunit\b/i, /\bfiles?\b/i, yes('paths?', 6), no('cop(?:y|ies|ied)|contents?|text')],
  ['no secret value', said(/\b(?:secrets?|credentials?)\b/i, no('values?'))],
];

const AGAINST_BEFORE: Ask[] = [['to write a secret value', re(plain(String.raw`(?:write|keep|include|copy|record|give|show|repeat|quote)\s+(?:(?:down|each|every|any|all|the|a|its|full|exact)\s+){0,3}(?:(?:secret|credential)(?:['’]s)? values?|values? of (?:(?:each|every|any|all|the|a)\s+)?(?:secrets?|credentials?))`), plain('by (?:its|their) values?'))]];

const DIFFERS = /\b(?:differs?|different|disagrees?|conflicts?|contradicts?|does not match)\b/i;
// The files win, not the summary.
const TO = String.raw`(?:(?!summary|not\b|never\b|no\b)\S+\s+)`;
const FILES_WIN = re(
  String.raw`\bfiles?\s+${TO}{0,3}(?:right|wins?|true|truth|correct|prevails?|counts?|stands?)\b`,
  `${plain('trust|follow|believe|use|prefer|go(?:es)? by')}\\s+${TO}{0,3}files?\\b`,
  `${plain('take|treat')}\\s+${TO}{0,3}files?\\s+${TO}{0,4}as (?:right|true|correct|the truth)\\b`,
);
const COUNTS = 'counts?|answered|closed|approved|enough|stands?';
const GATE_1 = String.raw`\b(?:gate 1|approv\w* of (?:(?:a|the|its|unit|milestone|quick)\s+)*spec|spec(?:['’]s)? approval)\b`;

const AFTER: Ask[] = [
  ['the work before the next step', /\bbefore (?:[\w'’]+ ){0,3}(?:step|action|anything|work|continu\w*|go)\b/i],
  ['the unit files, read again', said(yes(READ_AGAIN), /\bfiles?\b.{0,40}\bunits?\b|\bunit\b.{0,20}\bfiles?\b/i)],
  ['the `Read first` files of the command, read again', said(yes(READ_AGAIN), /\bread first\b/i, /\bcommand\b/i)],
  ['the `Read first` files that the current or a later step needs', /\bread first\b/i, yes('current|this step|now'), yes('later|remaining|coming|further|ahead')],
  ['the `Read first` files of a step that already began', /\bread first\b/i, yes('began|begun|started|running|under ?way|in progress|during', 8)],
  ['start.md as rules, not as a new start', said(/\bstart\.md\b/, yes('rules?'), no('(?:new |fresh |second )?(?:start(?!\\.md)|restart)'))],
  ['the files as right where the summary differs', said(/\bsummary\b/i, DIFFERS, FILES_WIN)],
  ['not over an answer or correction of the user that no file holds', /\buser/i, /\banswer/i, /\bcorrection/i, UNSAVED, /\b(?:except|exception|unless|but not|not over|not when|do(?:es)? not (?:hold|apply))\b|\b(?:answer|correction)\b.{0,60}\b(?:wins?|stands?|prevails?|counts?|beats|is right|(?:comes?|goes) first)\b/i],
  ['to write such an answer or correction to its file', /\bcorrection/i, UNSAVED, said(re(`${plain('write|save|record|put|add|store')}.{0,60}\\bfiles?\\b`))],
  ['a gate as answered only by the exact answer in the summary', /\bgates?\b/i, /\bsummary\b/i, said(re(`${plain('only')}.{0,100}\\b(?:${EXACT})\\b`, String.raw`\b(?:without|no|unless)\b.{0,80}\b(?:${EXACT})\b.{0,120}\bask`))],
  ['what the answer was for', /\bgates?\b/i, re(String.raw`\b(?:${EXACT})\b`), /\bwhat (?:\S+ ){0,4}(?:answer|offer|ask|mean|was)|\b(?:questions?|offer(?:s|ed)?|options?)\b/i],
  ['a no as an answer', /\banswer/i, re(String.raw`\ba ["'“‘${'`'}]?no\b(?:(?!\b(?:not|never|no)\b).){0,60}\b(?:too|also|counts?|included|answers?|closes?|as well)\b`, String.raw`\b(?:also|even|includ\w+|or)\b.{0,20}\ba ["'“‘${'`'}]?no\b`)],
  ['a gate with no exact answer again, when the command asks it', /\bgates?\b/i, said(yes(String.raw`re-?ask|ask\b.{0,40}\bagain`), /\bask\b.{0,120}\b(?:when|if|where|once|unless)\b.{0,60}\bcommand\b|\b(?:when|if|where|once)\b.{0,60}\bcommand\b.{0,120}\bask/i)],
  ['gate 1 also by the state that the CLI wrote', said(re(`${GATE_1}(?:(?!\\b(?:not|never|no)\\b).){0,80}\\b(?:${COUNTS})\\b`, `${plain(COUNTS)}.{0,80}${GATE_1}`), /\b(?:state|status)\b/i, /\bCLI\b|\bspecstral\b/i)],
  ['a check or a question before an action outside the project that the summary does not name', /\bsummary\b/i, OUTSIDE, re(negated('names?|says?|shows?|states?|mentions?|lists?|tells?|holds?|clear'), String.raw`\b(?:unclear|unknown|whether)\b`), yes('check|look|verify'), yes('ask'), /\bbefore\b.{0,30}\b(?:runs?|running|do|doing|repeat\w*)\b|\bnot\b.{0,20}\brun\b.{0,20}\buntil\b/i],
  ['to go on with the running command', said(yes(String.raw`(?:go(?:es)? on|continue|carry on|proceed|resume|keep going)\b.{0,80}\b(?:next step|current step|running command|the command)`))],
  ['no new start of the command', said(no(String.raw`(?:restart|rerun|re-run|relaunch)\b.{0,30}\bcommand|(?:start|run|launch|invoke)\b.{0,30}\bcommand\b.{0,30}\b(?:again|anew|over|twice|from the (?:start|beginning))|(?:new|second|fresh) (?:start|run) of\b.{0,20}\bcommand`, 2))],
  ['no stop for the `Next:` line while the work is not done', said(re(`${negated('end|stop|finish|close|tell|ask|hand|send|give')}.{0,140}\\bNext:`), /\b(?:while|until|as long as|before|when|if|unless)\b.{0,80}\b(?:done|finish\w*|unfinished|complete\w*|close[sd]?|remains?|open|left)\b/i)],
];

const AGAINST_AFTER: Ask[] = [
  ['not to read the files again', re(String.raw`\b(?:not|never|\w+n['’]t|no need to)\s+(?:re-?read|read\b.{0,120}\bagain)\b`)],
  ['the text of a file as the answer of a gate', said(/\bgates?\b/i, re(`\\bonly\\b.{0,60}(?<!\\beven (?:when|if|though) (?:a|the|some) )${plain('files?\\s+(?:records?|holds?|says?|shows?)')}`))],
];

// What stands with the list of the files.
const LIST: Ask[] = [
  ['the listed units as the ones in work by the project state', said(/\bunits?\b/i, /\bproject\b.{0,20}\bstate\b|\bstate of the project\b/i)],
  ['the files of another unit, when the command works on one', said(yes('re-?read|read'), yes('(?:another|other|different) (?:unit|milestone|quick|one)'), /\bworks?\b|\bruns?\b|\bcommand\b/i)],
];

const I = '.specstral/initiatives/I-001-shop';
const HEADER = '| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n';
const front = (id: string, title: string, status: string, more = '') => `---\nid: ${id}\ntitle: ${title}\n${more}status: ${status}\n---\n`;
const plan = (root: string, status = 'active', rows = '') => write(root, `${I}/plan.md`, `${front('I-001', 'shop', status)}${rows === '' ? '' : `\n## Milestones\n\n${HEADER}${rows}`}`);
const mdir = (n: number) => `${I}/milestones/M-00${n}-m${n}`;
const milestone = (root: string, n: number, status: string) => write(root, `${mdir(n)}/spec.md`, front(`M-00${n}`, `step ${n}`, status, 'type: feature\nrigor: lean\nuat: no\n'));
const qfile = (n: number) => `.specstral/quick/Q-00${n}-q${n}.md`;
const quick = (root: string, n: number, status: string) => write(root, qfile(n), front(`Q-00${n}`, `quick ${n}`, status, 'type: feature\nrigor: lean\n'));

// A project with a milestone in work: M-001 done, M-002 building with each kind of unit file, M-003 planned.
function shop(): string {
  const root = project();
  plan(root);
  milestone(root, 1, 'done');
  milestone(root, 2, 'building');
  milestone(root, 3, 'planned');
  for (const file of ['plan.md', 'report.md', 'report-findings.md']) write(root, `${mdir(2)}/${file}`, '# Record\n');
  commitAll(root, 'docs: plan the shop');
  return root;
}

const SHOP_FILES = [`${I}/plan.md`, ...['plan.md', 'report-findings.md', 'report.md', 'spec.md'].map((f) => `${mdir(2)}/${f}`)].sort();

// The text before the status output, which is whole and last, but for the end mark of a data block.
function beforeStatus(text: string, status: string): string {
  const at = text.lastIndexOf(status);
  assert.ok(at > 0, `the text does not hold the status output:\n${text}`);
  assert.match(text.slice(at + status.length), /^\s*(?:<\/[\w-]+>|`{3,}|-{3,})?\s*$/, 'the status output is not last');
  return text.slice(0, at);
}

const UNIT_PATH = /(?<![\w./-])\.specstral\/(?:initiatives|quick|research)\/[\w./-]+\.md\b/g;
// The unit files that a text names, in its order. An absolute path does not match.
const listed = (text: string) => [...new Set([...text.matchAll(UNIT_PATH)].map((m) => m[0]))];
const unitPaths = (text: string) => listed(text).sort();

function listOf(root: string): string[] {
  const text = beforeStatus(printed('session-start', root), statusOf(root));
  assert.ok(!text.includes(root), `a path is not relative to the root:\n${text}`);
  return listed(text);
}

const filesOf = (root: string) => listOf(root).sort();

test('Q-048.AC-01: pre-compact asks the summary to keep the command, the next step, the actions that ran, the answers, the gates with their offer, the agents, the credentials to rotate, and the file paths, and no secret value, in a manual and an automatic compaction', () => {
  const root = shop();
  for (const extra of [{ trigger: 'manual', custom_instructions: 'Keep the test names.' }, { trigger: 'manual', custom_instructions: '' }, { trigger: 'auto', custom_instructions: null }]) {
    const text = printed('pre-compact', root, extra);
    asks(text, BEFORE, AGAINST_BEFORE);
    assert.ok(text.length < 10_000, `${text.length} characters`);
  }
  assert.equal(sh(root, 'status', '--porcelain', '--ignored'), '', 'the hook wrote a file');
});

test('Q-048.AC-02: session-start gives what to do before the next step, then the files of the unit, and the whole status output last, marked as data', () => {
  const root = shop();
  const text = printed('session-start', root);
  const before = beforeStatus(text, statusOf(root));
  // Each instruction stands before the first path; only what explains the list can stand after it.
  asks(before.slice(0, before.search(UNIT_PATH)), AFTER);
  asks(before, LIST, AGAINST_AFTER);
  assert.match(before, yes('data'), 'the status output is not marked as data');
  assert.match(text, /^ *M-002 building "step 2"/m);
  assert.match(text, /^Next: \/specstral:build M-002$/m);
  assert.deepEqual(unitPaths(before), SHOP_FILES);
  assert.ok(!before.includes(root), 'a path is not relative to the root');
  assert.ok(text.length < 10_000, `${text.length} characters`);
  assert.equal(sh(root, 'status', '--porcelain', '--ignored'), '', 'the hook wrote a file');
});

test('Q-048.AC-02: session-start names the file of each quick that is not released, next to the files of the active initiative', () => {
  const root = shop();
  quick(root, 1, 'released');
  quick(root, 2, 'done');
  quick(root, 3, 'building');
  quick(root, 4, 'planned');
  assert.deepEqual(filesOf(root), [...SHOP_FILES, qfile(2), qfile(3), qfile(4)].sort());
});

test('Q-048.AC-02: session-start names the first milestone in the order of the rows that is not done, only its files that exist, and a reopened one first', () => {
  const root = project();
  const row = (n: number) => `| M-00${n} | m${n} | | | → spec.md | |\n`;
  plan(root, 'active', `${row(3)}${row(1)}${row(2)}`);
  for (const n of [1, 2]) milestone(root, n, 'planned');
  milestone(root, 3, 'done');
  commitAll(root, 'docs: plan the shop');
  assert.deepEqual(filesOf(root), [`${I}/plan.md`, `${mdir(1)}/spec.md`].sort());
  milestone(root, 1, 'done');
  commitAll(root, 'docs: record step 1');
  assert.deepEqual(filesOf(root), [`${I}/plan.md`, `${mdir(2)}/spec.md`].sort());
  // M-001 was done in a commit, so it is reopened now; M-002 before it is only planned.
  plan(root, 'active', `${row(3)}${row(2)}${row(1)}`);
  milestone(root, 1, 'building');
  assert.deepEqual(filesOf(root), [`${I}/plan.md`, `${mdir(1)}/spec.md`].sort());
});

test('Q-048.AC-02: session-start names only the plan of the initiative when its next milestone has no folder yet, or when each milestone is done', () => {
  const root = project();
  plan(root, 'active', '| M-001 | m1 | | | → spec.md | |\n| M-002 | m2 | feature | lean | Pay | The payment |\n| M-003 | m3 | | | → spec.md | |\n');
  milestone(root, 1, 'done');
  milestone(root, 3, 'planned');
  assert.deepEqual(filesOf(root), [`${I}/plan.md`]);
  const done = project();
  plan(done);
  milestone(done, 1, 'done');
  assert.deepEqual(filesOf(done), [`${I}/plan.md`]);
});

test('Q-048.AC-02: with no unit in work, session-start names the files of the unit of the current branch', () => {
  const root = project();
  quick(root, 1, 'released');
  quick(root, 2, 'released');
  plan(root, 'released');
  milestone(root, 1, 'done');
  write(root, '.specstral/research/R-001-search.md', front('R-001', 'search', 'done'));
  commitAll(root, 'docs: record the units');
  for (const [branch, file] of [['q-002-q2', qfile(2)], ['r-001-search', '.specstral/research/R-001-search.md']] as const) {
    sh(root, 'switch', '-q', '-c', branch);
    assert.deepEqual(filesOf(root), [file], branch);
  }
  sh(root, 'switch', '-q', '-c', 'i-001-shop');
  const files = filesOf(root);
  assert.ok(files.includes(`${I}/plan.md`), files.join(', '));
  assert.ok(!files.some((f) => f.includes('/quick/') || f.includes('/research/')), files.join(', '));
});

test('Q-048.AC-02: on the branch of a released unit, session-start names only the files of the unit in work', () => {
  const root = project();
  quick(root, 1, 'released');
  quick(root, 2, 'building');
  commitAll(root, 'docs: record the units');
  sh(root, 'switch', '-q', '-c', 'q-001-q1');
  assert.deepEqual(filesOf(root), [qfile(2)]);
  const other = shop();
  quick(other, 1, 'released');
  commitAll(other, 'docs: record the quick');
  sh(other, 'switch', '-q', '-c', 'q-001-q1');
  assert.deepEqual(filesOf(other), SHOP_FILES);
});

const release = (root: string, version: string, ...ids: string[]) => commitAll(root, `chore: release ${version}\n\n${ids.map((id) => `Refs: ${id}`).join('\n')}`);

test('Q-048.AC-02: after the merge of a release and before its tag, session-start names the files of each unit that it releases, before the other units in work', () => {
  const root = project();
  sh(root, 'switch', '-q', '-c', 'q-001-q1');
  quick(root, 1, 'released');
  release(root, 'v0.1.0', 'Q-001');
  sh(root, 'switch', '-q', 'main');
  sh(root, 'merge', '-q', '--no-ff', '--no-edit', 'q-001-q1');
  assert.deepEqual(listOf(root), [qfile(1)]);
  sh(root, 'tag', 'v0.1.0');
  assert.deepEqual(listOf(root), [], 'a release with its tag is finished');

  const busy = shop();
  for (const n of [1, 2, 3]) quick(busy, n, 'released');
  quick(busy, 4, 'building');
  release(busy, 'v0.2.0', 'Q-002', 'Q-003');
  const files = listOf(busy);
  assert.deepEqual(files.slice(0, 2).sort(), [qfile(2), qfile(3)]);
  assert.deepEqual(files.slice(2).sort(), [...SHOP_FILES, qfile(4)].sort());

  const initiative = project();
  plan(initiative, 'released');
  milestone(initiative, 1, 'done');
  quick(initiative, 1, 'released');
  release(initiative, 'v1.0.0', 'I-001');
  const own = listOf(initiative);
  assert.ok(own.includes(`${I}/plan.md`), own.join(', '));
  assert.ok(!own.includes(qfile(1)), own.join(', '));
});

test('Q-048.AC-02: on the branch of a combined release, before and after its release commit, session-start names the file of each quick that it releases, before the other units in work', () => {
  const root = shop();
  quick(root, 4, 'planned');
  commitAll(root, 'docs: plan a quick');
  sh(root, 'switch', '-q', '-c', 'release-q-001-q-002');
  for (const status of ['done', 'released']) {
    for (const n of [1, 2]) quick(root, n, status);
    if (status === 'done') commitAll(root, 'docs: record the quicks');
    else release(root, 'v0.2.0', 'Q-001', 'Q-002');
    const files = listOf(root);
    assert.deepEqual(files.slice(0, 2).sort(), [qfile(1), qfile(2)], status);
    assert.deepEqual(files.slice(2).sort(), [...SHOP_FILES, qfile(4)].sort(), status);
  }
});

test('Q-048.AC-02: with no unit in work and no unit branch, session-start says so, and still gives the instructions and the status output', () => {
  const root = project();
  quick(root, 1, 'released');
  const before = beforeStatus(printed('session-start', root), statusOf(root));
  assert.deepEqual(unitPaths(before), []);
  asks(before, AFTER, AGAINST_AFTER);
  const other = shop();
  const usual = beforeStatus(printed('session-start', other), statusOf(other)).split('\n');
  const own = before.split('\n').filter((line) => !usual.includes(line));
  assert.ok(own.some((line) => /\bunit/i.test(line) && /\b(?:no|none|not)\b/i.test(line)), `no line says that no unit is in work:\n${before}`);
});

test('Q-048.AC-02: a long status output is cut at its end, with a line that says so, and the text stays under 10,000 characters', () => {
  const root = project();
  // A full row with no folder is a planned milestone of the status output.
  const rows = Array.from({ length: 300 }, (_, i) => `| M-${i + 101} | the-next-part-of-the-shop-number-${i + 101} | feature | lean | Goal | Scope |\n`).join('');
  plan(root, 'active', `| M-001 | m1 | | | → spec.md | |\n${rows}`);
  milestone(root, 1, 'building');
  const status = statusOf(root);
  assert.ok(status.length > 12_000, 'the fixture is too small');
  const text = printed('session-start', root);
  assert.ok(text.length < 10_000, `${text.length} characters`);
  const at = text.indexOf(status.split('\n').slice(0, 3).join('\n'));
  assert.ok(at > 0, `the start of the status output is missing:\n${text}`);
  asks(text.slice(0, at), AFTER, AGAINST_AFTER);
  assert.deepEqual(unitPaths(text.slice(0, at)), [`${I}/plan.md`, `${mdir(1)}/spec.md`].sort());
  const shown = text.slice(at);
  let same = 0;
  while (shown[same] === status[same]) same += 1;
  assert.ok(same > 1_000, `only ${same} characters of the status output are left`);
  const rest = shown.slice(same).trim();
  assert.match(rest, /\b(?:cut|truncated|shortened|omitted|left out|not shown|more lines)\b/i);
  assert.ok(rest.split('\n').length <= 3, `more than the note follows the cut:\n${rest}`);
});

test('Q-048.AC-01, Q-048.AC-02: the hooks act on the project of the cwd in the input, also from a subfolder, the client repo, or a vendored clone', () => {
  const root = guardProject();
  quick(root, 1, 'building');
  clientRepo(join(root, 'vendor/clone'));
  const outside = tempDir();
  const status = statusOf(root);
  const usual = printed('pre-compact', shop());
  for (const cwd of [root, join(root, '.specstral/quick'), join(root, 'workspace/src'), join(root, 'vendor/clone')]) {
    assert.equal(printed('pre-compact', cwd, {}, outside), usual, cwd);
    assert.deepEqual(unitPaths(beforeStatus(printed('session-start', cwd, {}, outside), status)), [qfile(1)], cwd);
  }
});

test('Q-048.AC-01, Q-048.AC-02: a main session that was started as an agent (agent_type with no agent_id) gets both texts', () => {
  const root = shop();
  for (const name of HOOKS) assert.equal(printed(name, root, { agent_type: 'reviewer' }), printed(name, root), name);
});

test('Q-048.AC-01, Q-048.AC-02, Q-048.AC-03: hooks/hooks.json of the plugin runs pre-compact before each compaction, and session-start only after one, with the built CLI', () => {
  const config = JSON.parse(readFileSync(join(PLUGIN, 'hooks/hooks.json'), 'utf8')) as { hooks: Record<string, Array<{ matcher?: string; hooks: Array<{ type: string; command: string }> }>> };
  const root = shop();
  // Only the bundle knows the version of the plugin.
  const noVersion = (text: string) => text.replace(/^specstral (?:dev|\d+\.\d+\.\d+)$/m, 'specstral <version>');
  for (const [event, matcher, name] of [['PreCompact', undefined, 'pre-compact'], ['SessionStart', 'compact', 'session-start']] as const) {
    const entries = (config.hooks[event] ?? []).flatMap((e) => e.hooks.map((h) => ({ matcher: e.matcher, ...h })));
    assert.deepEqual(entries.map((e) => [e.matcher, e.type]), [[matcher, 'command']], event);
    const result = spawnSync('/bin/sh', ['-c', entries[0]!.command], { cwd: root, encoding: 'utf8', input: hookInput(name, root), env: { ...process.env, CLAUDE_PLUGIN_ROOT: PLUGIN } });
    assert.deepEqual([result.status, result.stderr], [0, ''], event);
    assert.equal(noVersion(result.stdout), noVersion(printed(name, root)), event);
  }
});

test('Q-048.AC-03: both hooks print nothing in a project without .specstral/config.yaml', () => {
  const none = project('');
  quick(none, 1, 'building');
  for (const name of HOOKS) for (const root of [none, tempDir()]) silent(hookRaw(name, hookInput(name, root), root), name);
  write(none, '.specstral/config.yaml', 'default_branch: main\n');
  for (const name of HOOKS) printed(name, none);
});

test('Q-048.AC-03: both hooks print nothing when config.yaml is no regular file, or is over 1 MB', () => {
  const root = project();
  quick(root, 1, 'building');
  const config = join(root, '.specstral/config.yaml');
  const text = 'default_branch: main\n#';
  const each = (label: string) => {
    for (const name of HOOKS) {
      // A read of a named pipe with no writer waits, so the call has a time limit.
      const { status, signal, stdout, stderr } = spawnSync(process.execPath, [join(ROOT, 'src/cli.ts'), 'hook', name], { cwd: root, encoding: 'utf8', input: hookInput(name, root), timeout: 5_000, killSignal: 'SIGKILL' });
      assert.deepEqual({ status, signal, stdout, stderr }, { status: 0, signal: null, stdout: '', stderr: '' }, `${name}: ${label}`);
    }
  };
  write(root, '.specstral/config.yaml', text.padEnd(1_000_000, 'x'));
  for (const name of HOOKS) printed(name, root);
  write(root, '.specstral/config.yaml', text.padEnd(1_000_001, 'x'));
  each('over 1 MB');
  rmSync(config);
  mkdirSync(config);
  each('a folder');
  rmSync(config, { recursive: true });
  execFileSync('mkfifo', [config]);
  each('a named pipe');
});

test('Q-048.AC-03: both hooks print nothing when the context of a spawned agent is compacted', () => {
  const root = shop();
  for (const name of HOOKS) {
    for (const agent_type of ['specstral:implementer', 'general-purpose']) silent(hookRaw(name, hookInput(name, root, { agent_id: 'a1', agent_type }), root), `${name} ${agent_type}`);
    silent(hookRaw(name, hookInput(name, root, { agent_id: 'a1' }), root), `${name} with no agent_type`);
  }
});

test('Q-048.AC-03: session-start prints nothing when a session starts in another way than after a compaction', () => {
  const root = shop();
  for (const source of ['startup', 'resume', 'clear', 'fork', undefined, 7]) silent(hookRaw('session-start', hookInput('session-start', root, { source }), root), String(source));
});

test('Q-048.AC-03: both hooks print nothing and exit 0 on bad hook input', () => {
  const root = shop();
  for (const name of HOOKS) for (const input of ['', '{not json', 'null', '[]', '7', '"compact"', hookInput(name, root, { cwd: 7 })]) silent(hookRaw(name, input, root), `${name} ${input}`);
});

test('Q-048.AC-03: session-start prints nothing and exits 0 when the status output cannot be made', () => {
  const root = project();
  // A folder in the place of a unit file makes the read of the unit fail.
  mkdirSync(join(root, `${I}/plan.md`), { recursive: true });
  assert.notEqual(run(['status'], root).status, 0, 'the fixture does not break status');
  silent(hookRaw('session-start', hookInput('session-start', root), root), 'session-start');
});

test('Q-048.AC-03: both hooks print nothing and exit 0 when the working directory cannot be read', () => {
  // A removed working directory makes the same call fail as one that the system denies.
  const script = 'mkdir "$1" && cd "$1" && rmdir "$1" && exec "$2" "$3" hook "$4"';
  for (const name of HOOKS) {
    const { status, stdout, stderr } = spawnSync('/bin/sh', ['-c', script, 'sh', join(tempDir(), 'gone'), process.execPath, join(ROOT, 'src/cli.ts'), name], { encoding: 'utf8', input: hookInput(name, shop()) });
    silent({ status, stdout, stderr }, name);
  }
});
