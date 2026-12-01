import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { run, project, write, read, sh, commitAll, clientRepo, workspaceKey, ignore, type RunResult } from './helpers.ts';

// Reproduction tests of the M-020 review findings F-01 to F-03, on the helpers of
// test/baseline-rerun.test.ts. A later `/specstral:review --baseline` on the same scope (M-020, .specstral/architecture/baseline-review.md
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
// F-01: a covered class unit whose only file loses its signal hit by the fix runs again, and its
// earlier finding is revalidated.
test('M-020 F-01: a covered checklist class unit whose file was edited out of the class runs again and revalidates its finding', () => {
  const root = app({ 'src/app/key.ts': 'export const key = process.env.NEXT_PUBLIC_API_KEY;\n' });
  fullRun(root, 'src', map(...FOUR.trim().split('\n'), area('src/app')), {
    lens: { 'src#client-secrets': [at(1, 'NEXT_PUBLIC_API_KEY', 'public-env-secret', 'Medium', 'src/app/key.ts')] },
    votes: { 'F-01 any': confirmed('src/app/key.ts:1 "NEXT_PUBLIC_API_KEY"') },
  });
  write(root, 'src/app/key.ts', 'export const key = process.env.API_KEY;\n');
  commitAll(root, 'fix: keep the key on the server');
  const scan = ok(baseline(root, ['scan', 'src']));
  assert.deepEqual(values(scan, 'changed'), ['src/app/key.ts'], scan);
  const units = ok(baseline(root, ['units', 'src']));
  assert.ok(unitLines(units).some((u) => u.id === 'src#client-secrets' && u.changed === 1), units);
  assert.deepEqual(values(units, 'revalidate'), ['F-01 any'], units);
});

// F-02: a second scan before units, with a new folder still unmapped, goes on with the same later run.
test('M-020 F-02: a second scan of a later run before its units keeps the head of the run before and the findings that the first scan closed', () => {
  const root = app();
  fullRun(root, 'src', FOUR, { lens: { 'src/util#correctness': [at(1, 'n * 2', 'overflow', 'Medium', 'src/util/math.ts')] }, votes: { 'F-01 any': confirmed('src/util/math.ts:1 "n * 2"') } });
  const firstHead = head(root);
  rmSync(join(root, 'src/util/math.ts'));
  write(root, 'src/newf/b.ts', 'export const b = 1;\n');
  commitAll(root, 'feat: replace math with b');
  ok(baseline(root, ['scan', 'src']));
  ok(baseline(root, ['scan', 'src']));
  ok(baseline(root, ['units', 'src']));
  drive(root, 'src', {});
  ok(baseline(root, ['report', 'src']));
  const report = read(root, REPORT);
  assert.ok(section(report, 'Changes').includes(`- Run before: head ${firstHead}`), report);
  assert.deepEqual(changes(report, 'Fixed'), ['F-01'], report);
});

// F-03: a finding whose verifier had no result keeps that result when no verifier is left to revalidate it.
test('M-020 F-03: an earlier finding listed with no verifier result keeps that result when the budget leaves no revalidation for it', () => {
  const root = app();
  ok(baseline(root, ['scan', 'src']));
  ok(fed(root, ['units', 'src'], FOUR));
  const noShape = (id: string) => `agent: verifier ${id} any\nverdict: maybe\n`;
  for (let round = 0; round < 50; round++) {
    const n = next(root, 'src');
    if (n.done) break;
    for (const s of n.spawns) {
      let input: string;
      if (s.kind === 'lens') input = lensReturn(s.id, s.id === 'src/api#security' ? [at(4, 'list.splice(0)', 'missing-auth', 'Medium'), at(6, 'req.token == expected', 'weak-compare', 'Medium')] : []);
      else input = s.id === 'F-02' ? noShape('F-02') : voteReturn('F-01', 'any', confirmed('src/api/server.ts:4 "list.splice(0)"'));
      ok(fed(root, ['record', 'src'], input));
    }
  }
  ok(baseline(root, ['report', 'src']));
  assert.equal(byId(findingRows(read(root, REPORT))).get('F-02')?.result, 'listed: no verifier result');
  write(root, 'src/api/server.ts', edited(7, '  const size = list.length;'));
  commitAll(root, 'refactor: size');
  ok(baseline(root, ['scan', 'src']));
  ok(baseline(root, ['units', 'src', '--budget', '1']));
  drive(root, 'src', { votes: { 'F-01 any': { verdict: 'refuted', evidence: 'src/api/server.ts:4 "list.splice(0)" runs only after the token check', closed: 'fixed' } } });
  ok(baseline(root, ['report', 'src']));
  const report = read(root, REPORT);
  assert.equal(byId(findingRows(report)).get('F-02')?.result, 'listed: no verifier result', report);
  assert.deepEqual(changes(report, 'Not revalidated'), ['F-02'], report);
});

// F-13: a scan that goes on with an open later run revalidates again a finding whose unit it puts back.
test('M-020 F-13: a second scan of an open later run that edits a unit again revalidates its finding again, though its round was decided', () => {
  const root = app();
  fullRun(root, 'src', FOUR, { lens: { 'src/api#security': [at(4, 'list.splice(0)', 'missing-auth', 'Medium')] }, votes: { 'F-01 any': confirmed('src/api/server.ts:4 "list.splice(0)"') } });
  write(root, 'src/api/server.ts', edited(7, '  const size = list.length;'));
  commitAll(root, 'refactor: size');
  ok(baseline(root, ['scan', 'src']));
  ok(baseline(root, ['units', 'src']));
  drive(root, 'src', { votes: { 'F-01 any': confirmed('src/api/server.ts:4 "list.splice(0)"') } });
  write(root, 'src/api/server.ts', edited(4, '  if (req.method === "DELETE" && req.token === expected) return list.splice(0);'));
  commitAll(root, 'fix: check the token before a delete');
  const scan = ok(baseline(root, ['scan', 'src']));
  assert.deepEqual(values(scan, 'changed'), ['src/api/server.ts'], scan);
  const units = ok(baseline(root, ['units', 'src']));
  assert.deepEqual(values(units, 'revalidate'), ['F-01 any'], units);
});
