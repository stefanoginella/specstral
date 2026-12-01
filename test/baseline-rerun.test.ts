import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { run, project, write, read, sh, commitAll, clientRepo, workspaceKey, ignore, type RunResult } from './helpers.ts';

// A later `/specstral:review --baseline` on the same scope (M-020, .specstral/architecture/baseline-review.md
// ## Rerun): `scan` finds the files edited, added, or removed since their units were covered, by the
// sha-256 of each file in the state; `units` runs only the deferred and changed units under the IDs of
// the first run; the verifiers revalidate the earlier findings of a unit that runs again; the report
// shows what the fixes closed and keeps the report of the run before.

// ---------------------------------------------------------------------------------------------------
// The steps, as the skill runs them (M-016 D-22, D-26).

function baseline(root: string, args: string[], input = ''): RunResult {
  return run(['baseline', ...args], root, {}, input);
}

function ok(result: RunResult): string {
  assert.equal(result.status, 0, result.stdout + result.stderr);
  return result.stdout;
}

let inputs = 0;
function fed(root: string, args: string[], input: string): RunResult {
  const file = `.specstral/.local/tmp/baseline-input-${++inputs}.txt`;
  write(root, file, input);
  return baseline(root, [...args, '--input', file]);
}

function refusedStep(result: RunResult, what: string): void {
  assert.equal(result.status, 1, `${what}\n${result.stdout}${result.stderr}`);
  const lines = result.stdout.split('\n');
  assert.match(lines[0] ?? '', /^refused: \S/, `${what}\n${result.stdout}`);
  assert.ok(lines.some((l) => /^Next: \S/.test(l)), `${what}: a Next: line\n${result.stdout}`);
}

function values(stdout: string, key: string): string[] {
  return stdout
    .split('\n')
    .filter((line) => line.startsWith(`${key}: `))
    .map((line) => line.slice(key.length + 2));
}

const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');

// The fingerprint of baseline-findings.md ## Findings: sha-256 of <path>\0<bug class>\0<line>, the line
// with all whitespace removed, the first 12 hex chars, then :<n>.
function fingerprint(path: string, bugClass: string, line: string, n = 1): string {
  return `${sha256(`${path}\0${bugClass}\0${line.replace(/\s/g, '')}`).slice(0, 12)}:${n}`;
}

function groupFingerprint(slug: string, area: string, bugClass: string): string {
  return sha256(`${slug}\0${area}\0${bugClass}`).slice(0, 12);
}

function head(dir: string): string {
  return sh(dir, 'rev-parse', 'HEAD').trim();
}

// A git repo with the files, .specstral/.local/ ignored as setup does, in one commit after the init.
function repo(files: Record<string, string>): string {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  for (const [path, content] of Object.entries(files)) write(root, path, content);
  commitAll(root, 'feat: add the app');
  return root;
}

const area = (path: string, boundaries = '-', triggers = '-') => `area: ${path} ${boundaries} ${triggers}`;
const map = (...areas: string[]) => `${areas.join('\n')}\n`;

// A lens finding in the block format of plugin/agents/reviewer.md ## Return, with the fix: line of a
// baseline brief.
interface Finding {
  location: string;
  quote: string;
  bugClass: string;
  severity: string;
}

function lensReturn(unit: string, findings: Finding[] = []): string {
  const lines = [`agent: lens ${unit}`];
  for (const f of findings) {
    const [file, line] = f.location.split(/:(?=\d+$)/);
    lines.push('- lens: security', `  location: ${f.location}`, `  quote: ${f.quote}`, `  bug class: ${f.bugClass}`, `  severity: ${f.severity}`, '  confidence: high', '  pre-existing: no', `  description: the ${f.bugClass} defect of this line`, '  threat model: a caller of the API; the request; that callers are trusted', `  rationale: ${file}:${line} "${f.quote}" is the flagged code`, '  fix: guard the line');
  }
  if (findings.length === 0) lines.push('No findings.');
  lines.push(`Checked: ${unit.split('#')[1]}; ${unit.split('#')[0]}; no runs`, 'Files not read: none');
  return `${lines.join('\n')}\n`;
}

// A verifier vote in the block format of plugin/agents/verifier.md ## Return; a revalidation request
// adds `closed: fixed` or `closed: false positive` to a refuted vote.
interface Vote {
  verdict: 'confirmed' | 'plausible' | 'refuted';
  evidence: string;
  closed?: 'fixed' | 'false positive';
  severity?: string;
}

function voteReturn(id: string, method: string, v: Vote): string {
  const used = { reproduce: '1 reproduce', trace: '2 trace', spec: '3 spec', any: '2 trace' }[method];
  const lines = [`agent: verifier ${id} ${method}`, `verdict: ${v.verdict}`, `method: ${used}`, `severity: ${v.severity ?? 'Medium'}`, `evidence: ${v.evidence}`];
  if (v.verdict === 'plausible' || method === 'reproduce') lines.push('trigger: the request as written → the wrong result');
  if (v.closed !== undefined) lines.push(`closed: ${v.closed}`);
  lines.push('other defect: none');
  return `${lines.join('\n')}\n`;
}

const confirmed = (evidence: string, severity = 'Medium'): Vote => ({ verdict: 'confirmed', evidence, severity });
const PANEL = ['reproduce', 'trace', 'spec'];

// The spawns of one `specstral baseline next`: a revalidation verifier ends with ` revalidate`.
interface Spawn {
  kind: 'lens' | 'verifier';
  id: string;
  method?: string;
  revalidate?: boolean;
}

function next(root: string, path: string | undefined, max?: number): { out: string; spawns: Spawn[]; wait: boolean; done: boolean } {
  const out = ok(baseline(root, ['next', ...(path === undefined ? [] : [path]), ...(max === undefined ? [] : ['--max', String(max)])]));
  const spawns: Spawn[] = [];
  for (const line of out.split('\n')) {
    const verifier = /^spawn: verifier (F-\d{2,}) (reproduce|trace|spec|any)( revalidate)?$/.exec(line);
    const lens = /^spawn: lens (\S+)$/.exec(line);
    if (verifier) spawns.push({ kind: 'verifier', id: verifier[1]!, method: verifier[2]!, revalidate: verifier[3] !== undefined });
    else if (lens) spawns.push({ kind: 'lens', id: lens[1]! });
  }
  return { out, spawns, wait: out.split('\n').includes('wait'), done: out.split('\n').includes('done') };
}

interface Plan {
  // The findings of each lens unit; none for a unit that is not named.
  lens?: Record<string, Finding[]>;
  // The vote of each verifier spawn, by `<F-##> <method>`.
  votes?: Record<string, Vote>;
}

// The spawn loop as the skill runs it: next, then one record per spawn line, until done. Returns every
// spawn and every record output.
function drive(root: string, path: string | undefined, plan: Plan): { spawns: Spawn[]; recorded: string } {
  const spawns: Spawn[] = [];
  let recorded = '';
  for (let round = 0; round < 100; round++) {
    const n = next(root, path);
    if (n.done) return { spawns, recorded };
    assert.ok(n.spawns.length > 0, `next handed out nothing and is not done\n${n.out}`);
    for (const s of n.spawns) {
      spawns.push(s);
      let input: string;
      if (s.kind === 'lens') input = lensReturn(s.id, plan.lens?.[s.id] ?? []);
      else {
        const v = plan.votes?.[`${s.id} ${s.method}`];
        assert.ok(v, `no vote planned for verifier ${s.id} ${s.method}${s.revalidate ? ' revalidate' : ''}`);
        input = voteReturn(s.id, s.method!, v);
      }
      recorded += ok(fed(root, ['record', ...(path === undefined ? [] : [path])], input));
    }
  }
  assert.fail('the spawn loop did not end');
}

// A whole run: scan, units with the map (and a budget), the spawn loop, and the report.
function fullRun(root: string, path: string | undefined, mapText: string | undefined, plan: Plan, budget?: number): { scan: string; units: string; spawns: Spawn[]; recorded: string; report: string } {
  const p = path === undefined ? [] : [path];
  const scan = ok(baseline(root, ['scan', ...p]));
  const args = ['units', ...p, ...(budget === undefined ? [] : ['--budget', String(budget)])];
  const units = ok(mapText === undefined ? baseline(root, args) : fed(root, args, mapText));
  const loop = drive(root, path, plan);
  const report = ok(baseline(root, ['report', ...p]));
  return { scan, units, ...loop, report };
}

// The lines of a ## section of a markdown text, up to the next ## heading.
function section(report: string, heading: string): string {
  const text = `\n${report}`;
  const start = text.indexOf(`\n## ${heading}\n`);
  assert.ok(start >= 0, `no ## ${heading}\n${report}`);
  const rest = text.slice(start + heading.length + 5);
  const end = rest.search(/\n## /);
  return end < 0 ? rest : rest.slice(0, end + 1);
}

interface Row {
  id: string;
  location: string;
  result: string;
  fingerprint: string;
}

function findingRows(report: string): Row[] {
  const lines = section(report, 'Findings').split('\n');
  const at = lines.findIndex((l) => l.startsWith('| ID | Severity |'));
  assert.ok(at >= 0, `the ## Findings table\n${report}`);
  const rows: Row[] = [];
  for (const line of lines.slice(at + 2)) {
    if (!line.startsWith('| ')) break;
    const cells = line.slice(2, -2).split(' | ');
    rows.push({ id: cells[0]!, location: cells[5]!, result: cells[7]!, fingerprint: cells[8]! });
  }
  return rows;
}

const byId = (rows: Row[]) => new Map(rows.map((r) => [r.id, r]));

// The `## Changes` line of one kind: its F-## list, `none` as an empty list.
function changes(report: string, kind: string): string[] {
  const line = section(report, 'Changes').split('\n').find((l) => l.startsWith(`- ${kind}: `));
  assert.ok(line, `no "- ${kind}:" line in ## Changes\n${report}`);
  const list = line.slice(kind.length + 4).trim();
  return list === 'none' ? [] : list.split(', ');
}

// The unit lines of `units`: the ID and the count of changed files of a changed unit.
function unitLines(stdout: string): Array<{ id: string; changed?: number }> {
  return values(stdout, 'unit').map((rest) => {
    const m = /^(\S+) (\S+) (\d+) (\d+)(?: changed (\d+))?$/.exec(rest);
    assert.ok(m, `unit: <id> <lens> <chars> <hits> [changed <n>]: ${rest}`);
    return m[5] === undefined ? { id: m[1]! } : { id: m[1]!, changed: Number(m[5]) };
  });
}

// The class units of the checklist: their not-run lines are left out where only the areas count.
const CLASS_UNIT = /#(?:baas|client-secrets|spend|packages|agent-config)\b/;
const areaOnly = (lines: string[]) => lines.filter((l) => !CLASS_UNIT.test(l));

const STATE = '.specstral/.local/reviews/baseline-path-src/state.json';
const REPORT = '.specstral/.local/reviews/baseline-path-src/report.md';
const FOLDER = '.specstral/.local/reviews/baseline-path-src';

// ---------------------------------------------------------------------------------------------------
// A small app in four areas of src/.

const LIST = 'export const list: string[] = [];\n';
const SAVE = 'export const save = (items: string[]) => items.join("\\n");\n';
const MATH = 'export const twice = (n: number) => n * 2;\n';
const SERVER = [
  'import { list } from "../lib/list.ts";',
  '',
  'export function serve(req: { method: string; token: string }, expected: string) {',
  '  if (req.method === "DELETE") return list.splice(0);',
  '  if (req.method === "PUT") list.push(req.token);',
  '  if (req.token == expected) list.reverse();',
  '  const size = list.length * 2;',
  '  const tmp = size;',
  '  if (req.method === "POST") list.push(req.method);',
  '  if (req.method === "HEAD") return [];',
  '  return list.slice(0, tmp);',
  '}',
  '',
];
const line = (n: number) => SERVER[n - 1]!;
const SERVER_TEXT = SERVER.join('\n');
const edited = (n: number, text: string) => SERVER.map((l, i) => (i === n - 1 ? text : l)).join('\n');

function app(extra: Record<string, string> = {}): string {
  return repo({ 'src/api/server.ts': SERVER_TEXT, 'src/lib/list.ts': LIST, 'src/store/save.ts': SAVE, 'src/util/math.ts': MATH, ...extra });
}

const FOUR = map(area('src/api', 'http'), area('src/lib'), area('src/store'), area('src/util'));

function at(n: number, quote: string, bugClass: string, severity: string, file = 'src/api/server.ts'): Finding {
  return { location: `${file}:${n}`, quote, bugClass, severity };
}

// ---------------------------------------------------------------------------------------------------
// AC-01: the changed files of a scope.

test('M-020.AC-01: scan prints a changed: line per file of a covered unit that was edited, removed, or added since the run, an uncommitted edit too; none for the same content after a new commit; a secret file only when added or removed, and no hash of it', () => {
  const env = (value: string) => `SYNC_TOKEN=${value}\n`;
  const root = app({ 'src/lib/.env': env(['k7Rt', 'Qw9z', 'Lm3x'].join('')) });
  // An uncommitted edit at the first run: the run covers that content.
  write(root, 'src/util/math.ts', 'export const twice = (n: number) => n + n;\n');
  fullRun(root, 'src', FOUR, {});
  const last = head(root);

  const same = baseline(root, ['scan', 'src']);
  refusedStep(same, 'a finished scope with no changed file');
  assert.ok(same.stdout.split('\n')[0]!.includes(last), `the refusal names the last head commit ${last}\n${same.stdout}`);
  assert.ok(values(same.stdout, 'Next')[0]!.includes(`${FOLDER}/`), `the Next: line names the folder to delete for a full new run\n${same.stdout}`);

  // The edit committed with the same content: still no changed file.
  commitAll(root, 'feat: double by addition');
  const committed = baseline(root, ['scan', 'src']);
  refusedStep(committed, 'the same content after a new commit');
  assert.ok(committed.stdout.split('\n')[0]!.includes(last), committed.stdout);

  write(root, 'src/api/server.ts', edited(7, '  const size = list.length;'));
  rmSync(join(root, 'src/store/save.ts'));
  write(root, 'src/lib/extra.ts', 'export const extra = 1;\n');
  write(root, 'src/lib/.env', env(['p2Vb', 'Nc8s', 'Hd4f'].join('')));
  write(root, 'src/api/.env', env(['Yx5g', 'Tj1w', 'Ek6q'].join('')));
  const scan = ok(baseline(root, ['scan', 'src']));
  assert.deepEqual(values(scan, 'changed').sort(), ['src/api/.env', 'src/api/server.ts', 'src/lib/extra.ts', 'src/store/save.ts'], scan);
  const state = read(root, STATE);
  for (const value of [env(['k7Rt', 'Qw9z', 'Lm3x'].join('')), env(['p2Vb', 'Nc8s', 'Hd4f'].join('')), env(['Yx5g', 'Tj1w', 'Ek6q'].join(''))]) {
    assert.equal(state.includes(sha256(value)), false, 'the state holds no hash of a secret file');
  }
  assert.ok(state.includes(sha256(edited(7, '  const size = list.length;'))), 'the state holds the sha-256 of each scanned file');
});

test('M-020.AC-01: scan prints no changed: line for a file of a unit that never ran, edited or added, and goes on as a resume', () => {
  const root = app();
  // A budget of 13: lens 9, so the 3 src/util units (no boundary, last in risk order) are deferred.
  fullRun(root, 'src', map(area('src/api', 'http'), area('src/lib', 'http'), area('src/store', 'http'), area('src/util')), {}, 13);
  write(root, 'src/util/math.ts', 'export const twice = (n: number) => n + n;\n');
  write(root, 'src/util/round.ts', 'export const round = Math.round;\n');
  commitAll(root, 'feat: change the deferred area');
  const scan = ok(baseline(root, ['scan', 'src']));
  assert.deepEqual(values(scan, 'changed'), [], scan);
  assert.deepEqual(values(scan, 'resume'), ['0 pending, 3 deferred'], scan);
});

// ---------------------------------------------------------------------------------------------------
// Workspace mode: the same rules in the client repo, which stays as it was.

interface Snapshot {
  status: string;
  refs: string;
  config: string;
  hooks: string[];
  index: string;
  fetchHead: boolean;
  files: string;
}

function snapshot(client: string): Snapshot {
  return {
    status: sh(client, '--no-optional-locks', 'status', '--porcelain', '-uall', '--ignored'),
    refs: sh(client, 'for-each-ref', '--format=%(refname) %(objectname)'),
    config: readFileSync(join(client, '.git/config'), 'utf8'),
    hooks: readdirSync(join(client, '.git/hooks')).sort(),
    index: readFileSync(join(client, '.git/index')).toString('base64'),
    fetchHead: existsSync(join(client, '.git/FETCH_HEAD')),
    files: readdirSync(client, { recursive: true }).map(String).filter((p) => !p.startsWith('.git/') && p !== '.git').sort().join('\n'),
  };
}

test('M-020.AC-01, AC-05: in workspace mode, a finished client scope with no change is refused with the client head, a later run prints the changed client files, runs only their units, and the client repo is the same after every step', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  workspaceKey(root, 'workspace/');
  commitAll(root, 'chore: name the workspace');
  ignore(root, '/workspace/');
  const client = join(root, 'workspace');
  clientRepo(client);
  write(client, 'src/db.ts', 'export const find = (id: string) => id.trim();\n');
  write(client, 'lib/math.ts', 'export const twice = (n: number) => n * 2;\n');
  sh(client, 'add', '-A');
  sh(client, 'commit', '-q', '-m', 'feat: add the store');
  const wsMap = map(area('workspace/src', 'http'), area('workspace/lib'));
  const finding = at(1, 'id.trim()', 'input-validation', 'Medium', 'workspace/src/db.ts');
  fullRun(root, undefined, wsMap, { lens: { 'workspace/src#security': [finding] }, votes: { 'F-01 any': confirmed('workspace/src/db.ts:1 "id.trim()"') } });
  const first = head(client);

  const before = snapshot(client);
  const same = baseline(root, ['scan']);
  refusedStep(same, 'a finished client scope with no changed file');
  assert.ok(same.stdout.split('\n')[0]!.includes(first), `the refusal names the client head ${first}\n${same.stdout}`);
  assert.ok(values(same.stdout, 'Next')[0]!.includes('.specstral/.local/reviews/baseline-workspace/'), same.stdout);
  assert.deepEqual(snapshot(client), before, 'the client repo changed: a refused scan');

  write(client, 'src/db.ts', 'export const find = (id: string) => id.trim().toLowerCase();\n');
  sh(client, 'commit', '-q', '-am', 'fix: normalize the id');
  const changedState = snapshot(client);
  const scan = ok(baseline(root, ['scan']));
  assert.deepEqual(values(scan, 'changed'), ['workspace/src/db.ts'], scan);
  assert.deepEqual(snapshot(client), changedState, 'the client repo changed: scan');
  const units = ok(baseline(root, ['units']));
  assert.deepEqual(areaOnly(unitLines(units).map((u) => `${u.id} ${u.changed}`)), ['workspace/src#security 1', 'workspace/src#correctness 1', 'workspace/src#contract 1'], units);
  assert.deepEqual(values(units, 'revalidate'), ['F-01 any'], units);
  const loop = drive(root, undefined, { votes: { 'F-01 any': { verdict: 'refuted', evidence: 'workspace/src/db.ts:1 "toLowerCase()"', closed: 'fixed' } } });
  assert.equal(loop.spawns.some((s) => s.id.startsWith('workspace/lib')), false, 'no unit of the unchanged area runs');
  ok(baseline(root, ['report']));
  assert.deepEqual(snapshot(client), changedState, 'the client repo changed: the later run');
  const report = read(root, '.specstral/.local/reviews/baseline-workspace/report.md');
  assert.equal(byId(findingRows(report)).get('F-01')?.result, 'fixed', report);
  assert.equal(existsSync(join(client, '.specstral')), false);
});

// ---------------------------------------------------------------------------------------------------
// AC-02: the units of a later run.

test('M-020.AC-02: units lists the earlier deferred units first, then each changed covered unit in risk order with its count of changed files, under the first run IDs; no unit of an unchanged area; a unit with no file left is not run; and a revalidate line per earlier finding in the budget', () => {
  const root = app({ 'src/old/legacy.ts': 'export const legacy = true;\n' });
  const five = map(area('src/api', 'http'), area('src/lib', 'http'), area('src/old', 'http'), area('src/util', 'http'), area('src/store'));
  // A budget of 18: lens 12, so the 3 src/store units (no boundary) are deferred.
  const first = fullRun(root, 'src', five, {
    lens: { 'src/api#security': [at(4, 'list.splice(0)', 'missing-auth', 'Medium')], 'src/util#correctness': [at(1, 'n * 2', 'overflow', 'Medium', 'src/util/math.ts')] },
    votes: { 'F-01 any': confirmed('src/api/server.ts:4 "list.splice(0)"'), 'F-02 any': confirmed('src/util/math.ts:1 "n * 2"') },
  }, 18);
  const firstIds = unitLines(first.units).map((u) => u.id);
  assert.deepEqual(values(first.units, 'deferred'), ['src/store#security', 'src/store#correctness', 'src/store#contract'], first.units);

  write(root, 'src/api/server.ts', edited(7, '  const size = list.length;'));
  write(root, 'src/lib/extra.ts', 'export const extra = 1;\n');
  rmSync(join(root, 'src/old'), { recursive: true });
  commitAll(root, 'feat: change three areas');
  ok(baseline(root, ['scan', 'src']));
  const units = ok(baseline(root, ['units', 'src']));
  const lines = areaOnly(unitLines(units).map((u) => (u.changed === undefined ? u.id : `${u.id} changed ${u.changed}`)));
  assert.deepEqual(lines, [
    'src/store#security',
    'src/store#correctness',
    'src/store#contract',
    'src/api#security changed 1',
    'src/lib#security changed 1',
    'src/api#correctness changed 1',
    'src/lib#correctness changed 1',
    'src/api#contract changed 1',
    'src/lib#contract changed 1',
  ], units);
  for (const u of unitLines(units)) assert.ok(firstIds.includes(u.id) || values(first.units, 'deferred').includes(u.id), `${u.id} is a unit ID of the first run`);
  assert.deepEqual(areaOnly(values(units, 'not run')), ['src/old#security no file left', 'src/old#correctness no file left', 'src/old#contract no file left'], units);
  assert.deepEqual(values(units, 'revalidate'), ['F-01 any'], units);
  // Lens 9; verifiers ceil(9 / 2) = 5, plus 1 to revalidate F-01.
  assert.deepEqual(values(units, 'budget'), ['15 (lens 9, verifiers 6)'], units);
});

// ---------------------------------------------------------------------------------------------------
// AC-03: the revalidation of the earlier findings.

// The first run of the app: eight findings of src/api, F-04 and F-05 Low, F-07 rejected by its verifier,
// F-08 on src/api/old.ts; a budget of 30 (lens 20, verifiers 10) fits every unit and verifier.
function revalidationApp(): string {
  const root = app({ 'src/api/old.ts': 'export const old = (x: string) => x.repeat(1000);\n' });
  fullRun(root, 'src', FOUR, {
    lens: {
      'src/api#security': [
        at(4, 'list.splice(0)', 'missing-auth', 'Medium'),
        at(5, 'list.push(req.token)', 'leak', 'High'),
        at(6, 'req.token == expected', 'weak-compare', 'Medium'),
        at(7, 'list.length * 2', 'naming', 'Low'),
        at(8, 'const tmp = size', 'naming', 'Low'),
        at(9, 'list.push(req.method)', 'unbounded-growth', 'High'),
        at(10, 'return []', 'wrong-status', 'Medium'),
        at(1, 'x.repeat(1000)', 'unbounded-growth', 'Medium', 'src/api/old.ts'),
      ],
    },
    votes: {
      'F-01 any': confirmed('src/api/server.ts:4 "list.splice(0)"'),
      ...Object.fromEntries(PANEL.map((m) => [`F-02 ${m}`, confirmed('src/api/server.ts:5 "list.push(req.token)"', 'High')])),
      'F-03 any': confirmed('src/api/server.ts:6 "req.token == expected"'),
      ...Object.fromEntries(PANEL.map((m) => [`F-06 ${m}`, confirmed('src/api/server.ts:9 "list.push(req.method)"', 'High')])),
      'F-07 any': { verdict: 'refuted', evidence: 'src/api/server.ts:10 "return []" answers a HEAD request as the spec says' },
      'F-08 any': confirmed('src/api/old.ts:1 "x.repeat(1000)"'),
    },
  }, 30);
  return root;
}

test('M-020.AC-03: each earlier Medium+ finding of a unit that runs again gets its verifiers and ends open, fixed, or false positive; a Low by its flagged line; a removed file is fixed with no agent; a rejected finding gets none', () => {
  const root = revalidationApp();
  const fixedLine = '  if (req.method === "DELETE" && req.token === expected) return list.splice(0);';
  write(root, 'src/api/server.ts', SERVER.map((l, i) => (i === 3 ? fixedLine : i === 6 ? '  const size = list.length;' : l)).join('\n'));
  rmSync(join(root, 'src/api/old.ts'));
  commitAll(root, 'fix: check the token before a delete');
  ok(baseline(root, ['scan', 'src']));
  const units = ok(baseline(root, ['units', 'src']));
  assert.deepEqual(values(units, 'revalidate').sort(), ['F-01 any', 'F-02 reproduce,trace,spec', 'F-03 any', 'F-06 reproduce,trace,spec'], units);
  const votes: Record<string, Vote> = {
    'F-01 any': { verdict: 'refuted', evidence: 'src/api/server.ts:4 "req.token === expected" guards the delete', closed: 'fixed' },
    'F-02 reproduce': confirmed('src/api/server.ts:5 "list.push(req.token)"', 'High'),
    'F-02 trace': confirmed('src/api/server.ts:5 "list.push(req.token)"', 'High'),
    'F-02 spec': { verdict: 'refuted', evidence: 'src/api/server.ts:5 "list.push(req.token)" stores a token the spec allows', closed: 'fixed' },
    'F-03 any': { verdict: 'refuted', evidence: 'src/api/server.ts:6 "req.token == expected" compares two strings, as == does for strings', closed: 'false positive' },
    'F-06 reproduce': { verdict: 'refuted', evidence: 'src/api/server.ts:9 "list.push(req.method)" pushes one short method name', closed: 'false positive' },
    'F-06 trace': { verdict: 'refuted', evidence: 'src/api/server.ts:11 "list.slice(0, tmp)" bounds what goes out', closed: 'fixed' },
    'F-06 spec': confirmed('src/api/server.ts:9 "list.push(req.method)"', 'High'),
  };
  const loop = drive(root, 'src', { votes });
  const verifiers = loop.spawns.filter((s) => s.kind === 'verifier');
  assert.ok(verifiers.every((s) => s.revalidate), `each verifier of the later run is a revalidation\n${JSON.stringify(verifiers)}`);
  for (const id of ['F-04', 'F-05', 'F-07', 'F-08']) assert.equal(verifiers.some((s) => s.id === id), false, `${id} gets no agent`);
  ok(baseline(root, ['report', 'src']));
  const rows = byId(findingRows(read(root, REPORT)));
  assert.equal(rows.get('F-01')?.result, 'fixed');
  assert.equal(rows.get('F-02')?.result, 'confirmed');
  assert.match(rows.get('F-03')?.result ?? '', /^false positive: \S/);
  assert.equal(rows.get('F-04')?.result, 'fixed: line gone, not verified');
  assert.equal(rows.get('F-05')?.result, 'listed');
  assert.equal(rows.get('F-06')?.result, 'fixed', 'a panel closes as false positive only when every closing vote says so');
  assert.match(rows.get('F-07')?.result ?? '', /^rejected: /);
  assert.equal(rows.get('F-08')?.result, 'fixed: file removed');
});

test('M-020.AC-03: a finding with no verifier left in the budget keeps its result and is named as not revalidated', () => {
  const root = app();
  fullRun(root, 'src', FOUR, {
    lens: { 'src/api#security': [at(4, 'list.splice(0)', 'missing-auth', 'Medium'), at(6, 'req.token == expected', 'weak-compare', 'Medium')] },
    votes: { 'F-01 any': confirmed('src/api/server.ts:4 "list.splice(0)"'), 'F-02 any': confirmed('src/api/server.ts:6 "req.token == expected"') },
  });
  write(root, 'src/api/server.ts', edited(7, '  const size = list.length;'));
  commitAll(root, 'refactor: size');
  ok(baseline(root, ['scan', 'src']));
  // One agent: it goes to the first revalidation; none is left for F-02.
  ok(baseline(root, ['units', 'src', '--budget', '1']));
  const loop = drive(root, 'src', { votes: { 'F-01 any': { verdict: 'refuted', evidence: 'src/api/server.ts:4 "list.splice(0)" runs only after the token check', closed: 'fixed' } } });
  assert.deepEqual(loop.spawns.map((s) => `${s.kind} ${s.id}`), ['verifier F-01'], JSON.stringify(loop.spawns));
  ok(baseline(root, ['report', 'src']));
  const report = read(root, REPORT);
  assert.equal(byId(findingRows(report)).get('F-02')?.result, 'confirmed', report);
  assert.deepEqual(changes(report, 'Not revalidated'), ['F-02'], report);
});

// ---------------------------------------------------------------------------------------------------
// AC-04: one finding per defect across runs.

test('M-020.AC-04: an earlier finding that its verifier finds open on an edited line, and that the lens reports on that line, keeps its F-## with the new location and fingerprint; a new finding gets the next F-##', () => {
  const root = app();
  fullRun(root, 'src', FOUR, { lens: { 'src/api#security': [at(4, 'list.splice(0)', 'missing-auth', 'Medium')] }, votes: { 'F-01 any': confirmed('src/api/server.ts:4 "list.splice(0)"') } });
  const moved = '  if (req.method === "DELETE") return list.splice(0, list.length);';
  write(root, 'src/api/server.ts', [...SERVER.slice(0, 3), '  // The routes.', moved, ...SERVER.slice(4)].join('\n'));
  commitAll(root, 'refactor: splice the whole list');
  ok(baseline(root, ['scan', 'src']));
  ok(baseline(root, ['units', 'src']));
  const first = next(root, 'src');
  assert.ok(first.spawns.some((s) => s.kind === 'verifier' && s.id === 'F-01' && s.revalidate), first.out);
  assert.equal(first.spawns.some((s) => s.id === 'src/api#security'), false, `the lens of the unit waits for the revalidation of its findings\n${first.out}`);
  for (const s of first.spawns) {
    const input = s.kind === 'lens' ? lensReturn(s.id) : voteReturn(s.id, s.method!, confirmed('src/api/server.ts:5 "list.splice(0, list.length)"'));
    ok(fed(root, ['record', 'src'], input));
  }
  drive(root, 'src', { lens: { 'src/api#security': [at(5, 'list.splice(0, list.length)', 'missing-auth', 'Medium'), at(6, 'list.push(req.token)', 'leak', 'Medium')] }, votes: { 'F-02 any': confirmed('src/api/server.ts:6 "list.push(req.token)"') } });
  ok(baseline(root, ['report', 'src']));
  const rows = findingRows(read(root, REPORT));
  assert.deepEqual(rows.map((r) => r.id).sort(), ['F-01', 'F-02'], read(root, REPORT));
  const f01 = byId(rows).get('F-01')!;
  assert.equal(f01.location, 'src/api/server.ts:5');
  assert.equal(f01.fingerprint, fingerprint('src/api/server.ts', 'missing-auth', moved));
  assert.equal(byId(rows).get('F-02')?.location, 'src/api/server.ts:6');
  const state = JSON.parse(read(root, STATE)) as { findings: Array<{ id: string; location: string; fingerprint: string }> };
  assert.deepEqual(state.findings.map((f) => [f.id, f.location, f.fingerprint]).sort(), [
    ['F-01', 'src/api/server.ts:5', fingerprint('src/api/server.ts', 'missing-auth', moved)],
    ['F-02', 'src/api/server.ts:6', fingerprint('src/api/server.ts', 'leak', line(5))],
  ]);
});

test('M-020.AC-04: a lens finding with the fingerprint of a fixed finding makes it open again under its ID', () => {
  const root = app();
  fullRun(root, 'src', FOUR, { lens: { 'src/api#security': [at(4, 'list.splice(0)', 'missing-auth', 'Medium')] }, votes: { 'F-01 any': confirmed('src/api/server.ts:4 "list.splice(0)"') } });
  write(root, 'src/api/server.ts', edited(7, '  const size = list.length;'));
  commitAll(root, 'refactor: size');
  ok(baseline(root, ['scan', 'src']));
  ok(baseline(root, ['units', 'src']));
  drive(root, 'src', {
    lens: { 'src/api#security': [at(4, 'list.splice(0)', 'missing-auth', 'Medium')] },
    votes: { 'F-01 any': { verdict: 'refuted', evidence: 'src/api/server.ts:7 "list.length" changed', closed: 'fixed' } },
  });
  ok(baseline(root, ['report', 'src']));
  const report = read(root, REPORT);
  const rows = findingRows(report);
  assert.deepEqual(rows.map((r) => [r.id, r.location, r.result]), [['F-01', 'src/api/server.ts:4', 'confirmed']], report);
  assert.deepEqual(changes(report, 'Fixed'), [], report);
});

test('M-020.AC-04: a lens finding with the fingerprint of a false positive or a rejected finding is dropped, and the next new finding gets the next F-##', () => {
  const root = app();
  fullRun(root, 'src', FOUR, {
    lens: { 'src/api#security': [at(4, 'list.splice(0)', 'missing-auth', 'Medium'), at(10, 'return []', 'wrong-status', 'Medium')] },
    votes: { 'F-01 any': confirmed('src/api/server.ts:4 "list.splice(0)"'), 'F-02 any': { verdict: 'refuted', evidence: 'src/api/server.ts:10 "return []" is the HEAD answer' } },
  });
  write(root, 'src/api/server.ts', edited(7, '  const size = list.length;'));
  commitAll(root, 'refactor: size');
  ok(baseline(root, ['scan', 'src']));
  ok(baseline(root, ['units', 'src']));
  const loop = drive(root, 'src', {
    lens: { 'src/api#security': [at(4, 'list.splice(0)', 'missing-auth', 'Medium'), at(10, 'return []', 'wrong-status', 'Medium'), at(5, 'list.push(req.token)', 'leak', 'Medium')] },
    votes: { 'F-01 any': { verdict: 'refuted', evidence: 'src/api/server.ts:4 "list.splice(0)" is the documented reset', closed: 'false positive' }, 'F-03 any': confirmed('src/api/server.ts:5 "list.push(req.token)"') },
  });
  assert.deepEqual(values(loop.recorded, 'finding').map((f) => f.split(' ')[0]), ['F-03'], loop.recorded);
  ok(baseline(root, ['report', 'src']));
  const rows = byId(findingRows(read(root, REPORT)));
  assert.deepEqual([...rows.keys()].sort(), ['F-01', 'F-02', 'F-03']);
  assert.match(rows.get('F-01')!.result, /^false positive: /);
  assert.match(rows.get('F-02')!.result, /^rejected: /);
});

// ---------------------------------------------------------------------------------------------------
// AC-05: the new folders of a later run.

test('M-020.AC-05: a later scan names each new folder in no area of the stored map; units adds the area lines for it, and the other areas keep their unit IDs and run only when changed', () => {
  const root = app();
  fullRun(root, 'src', FOUR, {});
  write(root, 'src/billing/pay.ts', 'export const pay = (cents: number) => cents;\n');
  write(root, 'src/billing/api/charge.ts', 'export const charge = (id: string) => id;\n');
  commitAll(root, 'feat: add billing');
  const scan = ok(baseline(root, ['scan', 'src']));
  assert.deepEqual(values(scan, 'changed').sort(), ['src/billing/api/charge.ts', 'src/billing/pay.ts'], scan);
  assert.deepEqual(values(scan, 'new folder'), ['src/billing'], scan);
  // The recon of the new folder; an area: line of an old area changes nothing.
  const units = ok(fed(root, ['units', 'src'], map(area('src/billing/api', 'http'), area('src/billing'), area('src/lib', 'http'))));
  assert.deepEqual(areaOnly(unitLines(units).map((u) => `${u.id} ${u.changed}`)), [
    'src/billing/api#security 1',
    'src/billing/api#correctness 1',
    'src/billing/api#contract 1',
    'src/billing#security 1',
    'src/billing#correctness 1',
    'src/billing#contract 1',
  ], units);
  const state = JSON.parse(read(root, STATE)) as { areas: Array<{ path: string; boundaries: string[] }> };
  assert.deepEqual(state.areas.find((a) => a.path === 'src/lib')?.boundaries, [], 'an old area keeps its line of the stored map');
});

// The resume of an unfinished run (M-016 D-09) holds: a run that stopped with deferred units and a new
// commit that changes only their files.
test('M-020.AC-05 (was M-016.AC-05): a second run on the same scope keeps the state after a new commit, offers only the pending and deferred units, goes on with the next F-##, and its report names both head commits', () => {
  const root = repo({ 'src/api/server.ts': SERVER_TEXT, 'src/lib/list.ts': LIST });
  const two = map(area('src/api', 'http'), area('src/lib'));
  ok(baseline(root, ['scan', 'src']));
  ok(fed(root, ['units', 'src', '--budget', '3'], two));
  const n1 = next(root, 'src', 1);
  assert.deepEqual(n1.spawns.map((s) => s.id), ['src/api#security']);
  ok(fed(root, ['record', 'src'], lensReturn('src/api#security', [at(4, 'list.splice(0)', 'missing-auth', 'Medium')])));
  assert.deepEqual(next(root, 'src', 1).spawns.map((s) => `${s.id} ${s.method}`), ['F-01 any']);
  ok(fed(root, ['record', 'src'], voteReturn('F-01', 'any', confirmed('src/api/server.ts:4 "list.splice(0)"'))));
  ok(baseline(root, ['report', 'src']));
  const firstHead = head(root);
  write(root, 'src/lib/list.ts', 'export const list: string[] = ["first"];\n');
  commitAll(root, 'feat: seed the list');
  const second = head(root);
  const scan = ok(baseline(root, ['scan', 'src']));
  assert.deepEqual(values(scan, 'head'), [second], scan);
  assert.deepEqual(values(scan, 'changed'), [], scan);
  assert.deepEqual(values(scan, 'resume'), ['0 pending, 5 deferred'], scan);
  const resumed = ok(baseline(root, ['units', 'src', '--budget', '6']));
  const rest = ['src/api#correctness', 'src/api#contract', 'src/lib#security', 'src/lib#correctness', 'src/lib#contract'];
  assert.deepEqual(areaOnly(unitLines(resumed).map((u) => u.id)), rest, resumed);
  assert.deepEqual(values(resumed, 'budget'), ['6 (lens 4, verifiers 2)'], resumed);
  assert.deepEqual(values(resumed, 'deferred'), ['src/lib#contract'], resumed);
  assert.deepEqual(next(root, 'src').spawns.map((s) => s.id), rest.slice(0, 4));
  const recorded = ok(fed(root, ['record', 'src'], lensReturn('src/api#correctness', [at(5, 'list.push(req.token)', 'leak', 'Medium')])));
  assert.match(recorded, /\bF-02\b/, recorded);
  ok(baseline(root, ['report', 'src']));
  const report = read(root, REPORT);
  const summary = section(report, 'Summary');
  assert.ok(summary.includes(firstHead.slice(0, 7)), `the first head commit\n${summary}`);
  assert.ok(summary.includes(second.slice(0, 7)), `the new head commit\n${summary}`);
  assert.deepEqual(findingRows(report).map((r) => r.id).sort(), ['F-01', 'F-02']);
  assert.ok(section(report, 'Coverage').includes('- src/api#security: covered\n'), report);
});

// ---------------------------------------------------------------------------------------------------
// AC-06 and AC-07: the report, the handoff files, and the rows of a later run.

// Two routed groups: missing-auth in src/api (F-01, High: the plan) and leak in src/lib (F-02 and F-03,
// Medium: a quick); then a later run that fixes F-01, finds F-02 a false positive, and keeps F-03.
const LIB = ['export const list: string[] = [];', 'export const all = () => list;', 'export const first = () => list[0];', ''];

function routedApp(): { root: string; firstReport: string; firstHead: string; g1: string; g2: string } {
  const root = app({ 'src/lib/list.ts': LIB.join('\n') });
  const run1 = fullRun(root, 'src', FOUR, {
    lens: {
      'src/api#security': [at(4, 'list.splice(0)', 'missing-auth', 'High')],
      'src/lib#correctness': [at(2, 'list;', 'leak', 'Medium', 'src/lib/list.ts'), at(3, 'list[0]', 'leak', 'Medium', 'src/lib/list.ts')],
    },
    votes: {
      ...Object.fromEntries(PANEL.map((m) => [`F-01 ${m}`, confirmed('src/api/server.ts:4 "list.splice(0)"', 'High')])),
      'F-02 any': confirmed('src/lib/list.ts:2 "() => list"'),
      'F-03 any': confirmed('src/lib/list.ts:3 "list[0]"'),
    },
  });
  const g1 = groupFingerprint('path-src', 'src/api', 'missing-auth');
  const g2 = groupFingerprint('path-src', 'src/lib', 'leak');
  assert.deepEqual(values(run1.report, 'row').sort(), [`Baseline group ${g1}: src/api, High`, `Baseline group ${g2}: src/lib, Medium`].sort(), run1.report);
  return { root, firstReport: read(root, REPORT), firstHead: head(root), g1, g2 };
}

function laterRun(root: string, lens: Record<string, Finding[]> = {}, extraVotes: Record<string, Vote> = {}): string {
  write(root, 'src/api/server.ts', edited(4, '  if (req.method === "DELETE" && req.token === expected) return list.splice(0);'));
  write(root, 'src/lib/list.ts', [...LIB.slice(0, 3), 'export const size = () => list.length;', ''].join('\n'));
  commitAll(root, 'fix: check the token before a delete');
  ok(baseline(root, ['scan', 'src']));
  ok(baseline(root, ['units', 'src']));
  drive(root, 'src', {
    lens,
    votes: {
      ...Object.fromEntries(PANEL.map((m) => [`F-01 ${m}`, { verdict: 'refuted', evidence: 'src/api/server.ts:4 "req.token === expected" guards the delete', closed: 'fixed', severity: 'High' } as Vote])),
      'F-02 any': { verdict: 'refuted', evidence: 'src/lib/list.ts:2 "() => list" is the read API the spec names', closed: 'false positive' },
      'F-03 any': confirmed('src/lib/list.ts:3 "list[0]"'),
      ...extraVotes,
    },
  });
  return ok(baseline(root, ['report', 'src']));
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

test('M-020.AC-06: the report of a later run holds ## Changes, shows fixed and false positive in the Result column, counts them in the summary, routes none of them, drops the handoff of a group with no open finding, and keeps the report before unchanged as report-<date>-<n>.md', () => {
  const { root, firstReport, firstHead, g2 } = routedApp();
  const plan = '.specstral/.local/handoff/baseline-path-src-plan.md';
  const quick = `.specstral/.local/handoff/baseline-path-src-${g2}.md`;
  assert.equal(existsSync(join(root, plan)), true);
  laterRun(root);
  const kept = readdirSync(join(root, FOLDER)).filter((f) => /^report-.+\.md$/.test(f));
  assert.deepEqual(kept, [`report-${today()}-1.md`], `the report before, by the date it was written`);
  assert.equal(readFileSync(join(root, FOLDER, kept[0]!), 'utf8'), firstReport, 'the report before is unchanged');
  const report = read(root, REPORT);
  assert.notEqual(report, firstReport);
  const order = ['Summary', 'Changes', 'Coverage', 'Findings', 'Remediation', 'Details'].map((h) => report.indexOf(`\n## ${h}\n`));
  assert.ok(order.every((n, i) => n > 0 && (i === 0 || n > order[i - 1]!)), `the sections in order\n${report}`);
  assert.ok(section(report, 'Changes').includes(firstHead), `## Changes names the head commit of the run before\n${report}`);
  assert.deepEqual(changes(report, 'Fixed'), ['F-01']);
  assert.deepEqual(changes(report, 'False positive'), ['F-02']);
  assert.deepEqual(changes(report, 'Still open'), ['F-03']);
  assert.deepEqual(changes(report, 'New'), []);
  assert.deepEqual(changes(report, 'Not revalidated'), []);
  const rows = byId(findingRows(report));
  assert.equal(rows.get('F-01')?.result, 'fixed');
  assert.match(rows.get('F-02')?.result ?? '', /^false positive: \S/);
  const counts = section(report, 'Summary').split('\n').find((l) => l.startsWith('- Findings: ')) ?? '';
  assert.match(counts, /\b1 fixed\b/, report);
  assert.match(counts, /\b1 false positive\b/, report);
  const remediation = section(report, 'Remediation');
  assert.doesNotMatch(remediation, /\bF-0[12]\b/, remediation);
  assert.match(remediation, /\bF-03\b/, remediation);
  assert.equal(existsSync(join(root, plan)), false, 'the plan handoff of the fixed group is removed');
  const handoff = read(root, quick);
  assert.match(handoff, /\bF-03\b/);
  assert.doesNotMatch(handoff, /\bF-02\b/, handoff);
});

test('M-020.AC-07: report prints a remove: line for the row of a group whose findings are all fixed or false positive, none for a group with an open finding, and a row: line per new group', () => {
  const { root, g1, g2 } = routedApp();
  write(root, '.specstral/roadmap.md', `# Roadmap\n\n## Backlog\n\n- B-001: Baseline group ${g1}: src/api, High (added 2026-12-01)\n- B-002: Baseline group ${g2}: src/lib, Medium (added 2026-12-01)\n`);
  commitAll(root, 'docs: add baseline review rows');
  const out = laterRun(root);
  assert.deepEqual(values(out, 'remove'), [`B-001 Baseline group ${g1}`], out);
  assert.deepEqual(values(out, 'row'), [], out);
});

test('M-020.AC-07: a new group of a later run prints its row: line, and a group with an open finding keeps its row', () => {
  const { root, g1, g2 } = routedApp();
  write(root, '.specstral/roadmap.md', `# Roadmap\n\n## Backlog\n\n- B-001: Baseline group ${g1}: src/api, High (added 2026-12-01)\n- B-002: Baseline group ${g2}: src/lib, Medium (added 2026-12-01)\n`);
  commitAll(root, 'docs: add baseline review rows');
  const out = laterRun(root, { 'src/api#correctness': [at(5, 'list.push(req.token)', 'unbounded-growth', 'Medium')] }, { 'F-04 any': confirmed('src/api/server.ts:5 "list.push(req.token)"') });
  assert.deepEqual(values(out, 'row'), [`Baseline group ${groupFingerprint('path-src', 'src/api', 'unbounded-growth')}: src/api, Medium`], out);
  assert.equal(values(out, 'remove').some((r) => r.includes(g2)), false, out);
});

// ---------------------------------------------------------------------------------------------------
// AC-08: a run folder of 0.6.0, with no file hashes.

// The state as 0.6.0 wrote it: no key that M-020 adds (the file and unit hashes, the later runs, the
// changed counts, and the revalidation marks).
function asOldState(root: string): void {
  const state = JSON.parse(read(root, STATE)) as Record<string, unknown> & { files: Array<Record<string, unknown>>; units: Array<Record<string, unknown>>; findings: Array<Record<string, unknown>> };
  const old = new Set(['version', 'scope', 'heads', 'areas', 'files', 'secrets', 'units', 'sessions', 'findings', 'nextFinding', 'rotate', 'reported']);
  for (const key of Object.keys(state)) if (!old.has(key)) delete state[key];
  for (const f of state.files) for (const key of Object.keys(f)) if (!['path', 'chars', 'hits'].includes(key)) delete f[key];
  for (const u of state.units) for (const key of Object.keys(u)) if (!['id', 'area', 'group', 'files', 'secrets', 'status', 'out', 'tries'].includes(key)) delete u[key];
  const findingKeys = ['id', 'unit', 'lens', 'severity', 'confidence', 'preExisting', 'location', 'bugClass', 'description', 'rationale', 'threat', 'fix', 'fingerprint', 'lead', 'source', 'suppressed', 'votes', 'out', 'tries'];
  for (const f of state.findings) {
    for (const key of Object.keys(f)) if (!findingKeys.includes(key)) delete f[key];
    for (const v of f.votes as Array<Record<string, unknown>>) for (const key of Object.keys(v)) if (!['method', 'used', 'verdict', 'severity', 'evidence', 'trigger'].includes(key)) delete v[key];
  }
  write(root, STATE, `${JSON.stringify(state, null, 1)}\n`);
  assert.equal(read(root, STATE).includes(sha256(LIST)), false, 'the 0.6.0 state holds no file hash');
}

test('M-020.AC-08: scan on a state with no file hashes takes as changed each file that differs from the last head commit, an uncommitted edit too, keeps the findings with their IDs, and stores the hashes for the next scan', () => {
  const root = app();
  fullRun(root, 'src', FOUR, { lens: { 'src/api#security': [at(4, 'list.splice(0)', 'missing-auth', 'Medium')] }, votes: { 'F-01 any': confirmed('src/api/server.ts:4 "list.splice(0)"') } });
  asOldState(root);
  write(root, 'src/store/save.ts', 'export const save = (items: string[]) => items.join(",");\n');
  commitAll(root, 'feat: save as csv');
  write(root, 'src/util/math.ts', 'export const twice = (n: number) => n + n;\n');
  const scan = ok(baseline(root, ['scan', 'src']));
  assert.deepEqual(values(scan, 'changed').sort(), ['src/store/save.ts', 'src/util/math.ts'], scan);
  const state = JSON.parse(read(root, STATE)) as { findings: Array<{ id: string; location: string }> };
  assert.deepEqual(state.findings.map((f) => [f.id, f.location]), [['F-01', 'src/api/server.ts:4']]);
  const text = read(root, STATE);
  for (const content of [LIST, SERVER_TEXT]) assert.ok(text.includes(sha256(content)), 'the scan stores the hash of each file of an unchanged covered unit');

  // The next scan compares by hash: with the commit of the last head gone, an unchanged file is not changed.
  sh(root, 'checkout', '-q', '--orphan', 'rewritten');
  commitAll(root, 'feat: one commit');
  sh(root, 'branch', '-D', 'main');
  sh(root, 'reflog', 'expire', '--expire=now', '--all');
  sh(root, 'gc', '-q', '--prune=now');
  const again = ok(baseline(root, ['scan', 'src']));
  assert.deepEqual(values(again, 'changed'), [], again);
});
