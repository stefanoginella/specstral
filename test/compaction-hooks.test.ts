import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, clientRepo, commitAll, guardProject, project, run, sh, tempDir, write, type RunResult } from './helpers.ts';

// The compaction hooks (.specstral/architecture/compaction-hooks.md): `specstral hook pre-compact`
// and `specstral hook session-start`, run from outside with the hook input of Claude Code on stdin.
// Their texts have no fixed wording, so a check of an instruction looks for its words in one
// paragraph or list item.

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

// An instruction: what it asks for, and the patterns that one paragraph or list item must all match.
type Ask = [string, ...RegExp[]];

const NOT = /\b(?:no|not|never|without|don't|instead of)\b/i;
const EXACT = /\b(?:exact(?:ly)?|verbatim|word for word|own words)\b/i;

function asks(text: string, wanted: Ask[]): void {
  const blocks = text.split(/\n\s*\n|\n(?=\s*(?:[-*]|\d+[.)])\s)/).map((b) => b.replace(/\s+/g, ' '));
  const missing = wanted.filter(([, ...patterns]) => !blocks.some((b) => patterns.every((p) => p.test(b)))).map(([name]) => name);
  assert.deepEqual(missing, [], `the text does not ask for these:\n${text}`);
}

const BEFORE: Ask[] = [
  ['the running command with its unit ID', /\bspecstral\b/i, /\bcommand\b/i, /\bIDs?\b/],
  ['the next step', /\bnext (?:step|action)\b/i],
  ['the answers and preferences of the user that no file holds', /\buser/i, /\banswer/i, /\bpreference/i, /\bfiles?\b/i],
  ['each gate or question with the exact answer, or as still open', /\bgates?\b/i, /\bquestions?\b/i, EXACT, /\b(?:open|unanswered|pending|waits?|waiting)\b/i],
  ['the agents that still run, or whose results no file holds', /\bagents?\b/i, /\b(?:runs?|running)\b/i, /\bresults?\b/i, /\bfiles?\b/i],
  ['the unit files by path, with no copy', /\bunit\b/i, /\bfiles?\b/i, /\bpaths?\b/i, NOT, /\b(?:cop(?:y|ies)|contents?)\b/i],
  ['no secret value', /\b(?:secrets?|credentials?)\b/i, /\bvalues?\b/i, NOT],
];

const AFTER: Ask[] = [
  ['the work before the next step', /\bbefore\b/i],
  ['the unit files, read again', /\bread\b|\bre-?read\b/i, /\bagain\b|\bre-?read\b/i, /\bunit\b/i, /\bfiles?\b/i],
  ['the `Read first` files of the command, read again', /\bread first\b/i, /\bcommand\b/i],
  ['start.md as rules', /\bstart\.md\b/],
  ['the files as right where the summary differs', /\bsummary\b/i, /\b(?:differs?|different|disagrees?|conflicts?|contradicts?|does not match)\b/i, /\bfiles?\b[^.]*\b(?:right|wins?|true|truth|correct|prevail)\b|\b(?:trust|follow|take|use|believe)\b[^.]*\bfiles?\b/i],
  ['a gate again with no exact yes', /\bgates?\b/i, /\bask|\bre-?ask/i, /\bagain\b|\bre-?ask/i, EXACT, /\byes\b/i],
  ['to go on with the work', /\b(?:go on|goes on|continue|carry on|proceed|resume|keep going)\b/i],
  ['no new start of the command', NOT, /\b(?:start|restart|rerun|re-run|run)\b/i, /\bcommand\b/i],
  ['no stop for the `Next:` line', NOT, /\bNext:/],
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

// The unit files that a text names, sorted. An absolute path does not match.
const unitPaths = (text: string) => [...new Set([...text.matchAll(/(?<![\w./-])\.specstral\/(?:initiatives|quick|research)\/[\w./-]+\.md\b/g)].map((m) => m[0]))].sort();

function filesOf(root: string): string[] {
  const text = beforeStatus(printed('session-start', root), statusOf(root));
  assert.ok(!text.includes(root), `a path is not relative to the root:\n${text}`);
  return unitPaths(text);
}

test('Q-048.AC-01: pre-compact asks the summary to keep the command, the next step, the answers, the gates, the agents, and the file paths, and no secret value, in a manual and an automatic compaction', () => {
  const root = shop();
  for (const extra of [{ trigger: 'manual', custom_instructions: 'Keep the test names.' }, { trigger: 'manual', custom_instructions: '' }, { trigger: 'auto', custom_instructions: null }]) {
    const text = printed('pre-compact', root, extra);
    asks(text, BEFORE);
    assert.ok(text.length < 10_000, `${text.length} characters`);
  }
  assert.equal(sh(root, 'status', '--porcelain', '--ignored'), '', 'the hook wrote a file');
});

test('Q-048.AC-02: session-start gives what to do before the next step, the files of the unit, and the whole status output last, marked as data', () => {
  const root = shop();
  const text = printed('session-start', root);
  const before = beforeStatus(text, statusOf(root));
  asks(before, AFTER);
  assert.match(before, /\bdata\b/i, 'the status output is not marked as data');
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

test('Q-048.AC-02: with no unit in work and no unit branch, session-start says so, and still gives the instructions and the status output', () => {
  const root = project();
  quick(root, 1, 'released');
  const before = beforeStatus(printed('session-start', root), statusOf(root));
  assert.deepEqual(unitPaths(before), []);
  asks(before, AFTER);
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
  asks(text.slice(0, at), AFTER);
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
  for (const cwd of [root, join(root, '.specstral/quick'), join(root, 'workspace/src'), join(root, 'vendor/clone')]) {
    asks(printed('pre-compact', cwd, {}, outside), BEFORE);
    assert.deepEqual(unitPaths(beforeStatus(printed('session-start', cwd, {}, outside), status)), [qfile(1)], cwd);
  }
});

test('Q-048.AC-01, Q-048.AC-02: a main session that was started as an agent (agent_type with no agent_id) gets both texts', () => {
  const root = shop();
  const extra = { agent_type: 'reviewer' };
  asks(printed('pre-compact', root, extra), BEFORE);
  asks(beforeStatus(printed('session-start', root, extra), statusOf(root)), AFTER);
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
