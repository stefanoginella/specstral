import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, readdirSync, readFileSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { run, project, write, read, sh, commitAll, clientRepo, workspaceKey, ignore, type RunResult } from './helpers.ts';

// `specstral baseline <scan|units|next|record|report> [<path>]` (M-016, .specstral/architecture/baseline-review.md
// ## Verb, ## Units, ## Findings, ## Report): the deterministic steps of a baseline review, each on the
// state of one scope folder in .specstral/.local/reviews/baseline-<scope slug>/. The record flow runs as
// the skill runs it (M-016 D-22, D-26): `next` hands out the spawns, and `units` and `record` read their
// input from an --input file in .specstral/.local/tmp/.

const LIMIT = 200_000;
const FINDINGS_HEADER = '| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result | Fingerprint |';

// Invented secret values, joined from parts at run time, so no tracked line holds a whole value and a
// secret scanner does not flag this file.
const ACCESS_KEY = ['AK', 'IA', 'QXZ7', 'MRTB', 'W5NV', 'K3PZ'].join('');
const ENV_TOKEN = ['pq7Xw2', 'Lm9Rt4', 'Vz8Kj6'].join('');
const SYNC_KEY = ['Wy3Tk8Qm', '2Zr6Hx9V', 'n4Lp7Jd1', 'Sg5Bc0Uf'].join('');

function baseline(root: string, args: string[], input = ''): RunResult {
  return run(['baseline', ...args], root, {}, input);
}

// The stdout of a step that must succeed.
function ok(result: RunResult): string {
  assert.equal(result.status, 0, result.stdout + result.stderr);
  return result.stdout;
}

// A step that reads its input from --input <file> (D-26): the file in .specstral/.local/tmp/, as the
// session writes it with the file tool; the step deletes it after the read.
let inputs = 0;
function fed(root: string, args: string[], input: string): RunResult {
  const file = `.specstral/.local/tmp/baseline-input-${++inputs}.txt`;
  write(root, file, input);
  const result = baseline(root, [...args, '--input', file]);
  assert.equal(existsSync(join(root, file)), false, `the step deletes its --input file after the read: specstral baseline ${args.join(' ')}\n${result.stdout}${result.stderr}`);
  return result;
}

// A refusal of baseline-review.md ## Verb: exit 1, `refused: <cause>`, and `Next: <action>`.
function refusedStep(result: RunResult, what: string): void {
  assert.equal(result.status, 1, `${what}\n${result.stdout}${result.stderr}`);
  const lines = result.stdout.split('\n');
  assert.match(lines[0] ?? '', /^refused: \S/, `${what}\n${result.stdout}`);
  assert.ok(lines.some((l) => /^Next: \S/.test(l)), `${what}: a Next: line\n${result.stdout}`);
}

// The spawns of one `specstral baseline next` (D-22): `spawn: verifier <F-##> <method>` and
// `spawn: lens <unit id>` lines, each lens line followed by its unit's `  file:` and `  secret:` lines;
// `wait` or `done`.
interface Spawns {
  out: string;
  verifiers: string[];
  lenses: string[];
  kinds: Array<'verifier' | 'lens'>;
  files: Map<string, string[]>;
  wait: boolean;
  done: boolean;
}

function next(root: string, path: string | undefined, max?: number): Spawns {
  const out = ok(baseline(root, ['next', ...(path === undefined ? [] : [path]), ...(max === undefined ? [] : ['--max', String(max)])]));
  const spawns: Spawns = { out, verifiers: [], lenses: [], kinds: [], files: new Map(), wait: false, done: false };
  let lens: string | undefined;
  for (const line of out.split('\n')) {
    const verifier = /^spawn: verifier (F-\d{2,}) (reproduce|trace|spec|any)$/.exec(line);
    const unit = /^spawn: lens (\S+)$/.exec(line);
    const file = /^ {2}file: (\S+)$/.exec(line);
    if (verifier) {
      spawns.verifiers.push(`${verifier[1]} ${verifier[2]}`);
      spawns.kinds.push('verifier');
      lens = undefined;
    } else if (unit) {
      spawns.lenses.push(unit[1]!);
      spawns.kinds.push('lens');
      spawns.files.set(unit[1]!, []);
      lens = unit[1];
    } else if (file && lens !== undefined) {
      spawns.files.get(lens)!.push(file[1]!);
    } else if (line === 'wait') {
      spawns.wait = true;
    } else if (line === 'done') {
      spawns.done = true;
    }
  }
  return spawns;
}

// The verifier spawns of one F-## with their methods, sorted.
function methodsOf(spawns: Spawns, id: string): string[] {
  return spawns.verifiers.filter((v) => v.startsWith(`${id} `)).map((v) => v.split(' ')[1]!).sort();
}

function values(stdout: string, key: string): string[] {
  return stdout
    .split('\n')
    .filter((line) => line.startsWith(`${key}: `))
    .map((line) => line.slice(key.length + 2));
}

// The class units of the AI-built-app checklist (M-017.AC-01, AC-02): they come before the area units, and
// each class with no signal file prints a `not run:` line; the tests of the area units leave them out.
const CLASS_UNIT = /#(?:baas|client-secrets|spend|packages|agent-config)\b/;
const areaOnly = (lines: string[]) => lines.filter((l) => !CLASS_UNIT.test(l));

// Each 6-char piece of a secret value: none may reach an output or a file.
function assertNoPart(text: string, value: string, where: string): void {
  for (let i = 0; i + 6 <= value.length; i++) {
    const part = value.slice(i, i + 6);
    assert.equal(text.includes(part), false, `${where} holds "${part}", a part of a secret value`);
  }
}

// The fingerprint of baseline-review.md ## Findings (D-05): sha-256 of <path>\0<bug class>\0<line>, the
// line with all whitespace removed, the first 12 hex chars, then :<n>.
function fingerprint(path: string, bugClass: string, line: string, n = 1): string {
  return `${createHash('sha256').update(`${path}\0${bugClass}\0${line.replace(/\s/g, '')}`).digest('hex').slice(0, 12)}:${n}`;
}

// The group fingerprint of baseline-review.md ## Report: sha-256 of <scope slug>\0<area>\0<bug class>.
function groupFingerprint(slug: string, area: string, bugClass: string): string {
  return createHash('sha256').update(`${slug}\0${area}\0${bugClass}`).digest('hex').slice(0, 12);
}

// A git repo with the files, .specstral/.local/ ignored as setup does, in one commit after the init.
function repo(files: Record<string, string>): string {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  for (const [path, content] of Object.entries(files)) write(root, path, content);
  commitAll(root, 'feat: add the app');
  return root;
}

function head(dir: string): string {
  return sh(dir, 'rev-parse', 'HEAD').trim();
}

function chars(root: string, ...paths: string[]): number {
  return paths.reduce((sum, p) => sum + readFileSync(join(root, p), 'utf8').length, 0);
}

// One recon map line (baseline-review.md ## Verb, units): boundaries and triggers comma-separated or -.
function area(path: string, boundaries = '-', triggers = '-'): string {
  return `area: ${path} ${boundaries} ${triggers}`;
}

function map(...areas: string[]): string {
  return `${areas.join('\n')}\n`;
}

interface Unit {
  id: string;
  lens: string;
  chars: string;
  hits: string;
}

function units(stdout: string): Unit[] {
  return values(stdout, 'unit').map((rest) => {
    const m = /^(\S+) (\S+) ([\d,]+) (\d+)$/.exec(rest);
    assert.ok(m, `unit: <id> <lens> <chars> <hits>: ${rest}`);
    return { id: m[1]!, lens: m[2]!, chars: m[3]!.replaceAll(',', ''), hits: m[4]! };
  });
}

// A lens finding in the block format of plugin/agents/reviewer.md ## Return, with the fix: line of a
// baseline brief (D-15).
interface Finding {
  lens: string;
  location: string;
  quote: string;
  bugClass: string;
  severity: string;
  description: string;
  rationale: string;
  fix: string;
  threat?: string;
}

function lensReturn(unit: string, findings: Finding[], options: { rotate?: string[]; files?: string; notRead?: string } = {}): string {
  const lines = [`agent: lens ${unit}`, ...(options.rotate ?? []).map((r) => `rotate: ${r}`)];
  for (const f of findings) {
    lines.push(`- lens: ${f.lens}`, `  location: ${f.location}`, `  quote: ${f.quote}`, `  bug class: ${f.bugClass}`, `  severity: ${f.severity}`, '  confidence: high', '  pre-existing: no', `  description: ${f.description}`);
    if (f.threat !== undefined) lines.push(`  threat model: ${f.threat}`);
    lines.push(`  rationale: ${f.rationale}`, `  fix: ${f.fix}`);
  }
  if (findings.length === 0) lines.push('No findings.');
  const group = unit.split('#')[1] ?? 'security';
  lines.push(`Checked: ${group}; ${options.files ?? unit.split('#')[0]}; no runs`, `Files not read: ${options.notRead ?? 'none'}`);
  return `${lines.join('\n')}\n`;
}

const TRIGGER = 'the request as written → the wrong result';

// A verifier vote in the block format of plugin/agents/verifier.md ## Return; other is its
// `other defect:` field (`<severity> <file:line> "<quote>": <one line>`).
function vote(id: string, method: 'reproduce' | 'trace' | 'spec' | 'any', verdict: 'confirmed' | 'plausible' | 'refuted', severity: string, evidence: string, other = 'none'): string {
  const used = { reproduce: '1 reproduce', trace: '2 trace', spec: '3 spec', any: '2 trace' }[method];
  const lines = [`agent: verifier ${id} ${method}`, `verdict: ${verdict}`, `method: ${used}`, `severity: ${severity}`, `evidence: ${evidence}`];
  if (method === 'reproduce' || verdict === 'plausible') lines.push(`trigger: ${TRIGGER}`);
  lines.push(`other defect: ${other}`);
  return `${lines.join('\n')}\n`;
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
  severity: string;
  location: string;
  text: string;
  result: string;
  fingerprint: string;
}

// The rows of the ## Findings table, in order, after the header line.
function findingRows(report: string): Row[] {
  const lines = section(report, 'Findings').split('\n');
  const at = lines.indexOf(FINDINGS_HEADER);
  assert.ok(at >= 0, `the ## Findings header with the 8 columns and Fingerprint\n${report}`);
  assert.match(lines[at + 1] ?? '', /^\|(?:-{3,}\|){9}$/);
  const rows: Row[] = [];
  for (const line of lines.slice(at + 2)) {
    if (!line.startsWith('| ')) break;
    const cells = line.slice(2, -2).split(' | ');
    assert.equal(cells.length, 9, line);
    rows.push({ id: cells[0]!, severity: cells[1]!, location: cells[5]!, text: cells[6]!, result: cells[7]!, fingerprint: cells[8]! });
  }
  return rows;
}

const REPORT_SRC = '.specstral/.local/reviews/baseline-path-src/report.md';
const STATE_SRC = '.specstral/.local/reviews/baseline-path-src/state.json';
const SLUG = 'path-src';
const PLAN = `.specstral/.local/handoff/baseline-${SLUG}-plan.md`;
const quickPath = (fp: string) => `.specstral/.local/handoff/baseline-${SLUG}-${fp}.md`;

// ---------------------------------------------------------------------------------------------------
// The scan (M-016.AC-03, D-06).

// A root repo with a tracked .env and an untracked key file (named, never read: the key file is
// unreadable), a hardcoded access key in src/config.ts, a raw SQL string in src/db.ts, an ignored dist/
// with a key too, a symlink, and a binary file; then one modified and one new file.
function scanRepo() {
  const root = repo({
    '.gitignore': '.specstral/.local/\ndist/\n',
    '.env': `TOKEN=${ENV_TOKEN}\n`,
    'src/config.ts': `// The storage settings.\nexport const ACCESS_KEY_ID = '${ACCESS_KEY}';\nexport const REGION = 'eu-west-1';\n`,
    'src/db.ts': `import { query } from './sql.ts';\n\nexport const find = (id: string) => query("SELECT * FROM bookmarks WHERE id = " + id);\n`,
    'src/sql.ts': 'export const query = (sql: string) => sql.length;\n',
    'src/util.ts': 'export const twice = (n: number) => n * 2;\n',
    'img/logo.png': `\0PNG${'p'.repeat(40)}`,
  });
  symlinkSync('config.ts', join(root, 'src/link.ts'));
  commitAll(root, 'feat: link the config');
  write(root, 'dist/bundle.js', `const key = '${ACCESS_KEY}';\n`);
  write(root, 'keys/site.pem', `-----BEGIN KEY-----\n${SYNC_KEY}\n`);
  chmodSync(join(root, 'keys/site.pem'), 0o000);
  write(root, 'src/util.ts', 'export const twice = (n: number) => n + n;\n');
  write(root, 'src/new.ts', 'export const fresh = true;\n');
  return root;
}

function hits(stdout: string): Array<{ path: string; class: string; lines: string }> {
  return values(stdout, 'hit').map((rest) => {
    const m = /^(\S+) (\S+) (\d+(?:,\d+)*)$/.exec(rest);
    assert.ok(m, `hit: <path> <class> <line>,<line>…: ${rest}`);
    return { path: m[1]!, class: m[2]!, lines: m[3]! };
  });
}

test('M-016.AC-03: baseline scan prints the scope facts, each file as it is in the working tree with its chars, and each hit as its class and line numbers', () => {
  const root = scanRepo();
  const out = ok(baseline(root, ['scan']));
  assert.deepEqual(values(out, 'scope'), ['root'], out);
  assert.deepEqual(values(out, 'repo'), ['root'], out);
  assert.deepEqual(values(out, 'head'), [head(root)], out);
  assert.deepEqual(values(out, 'uncommitted'), ['3 files'], out);
  assert.deepEqual(values(out, 'report'), ['.specstral/.local/reviews/baseline-root/report.md'], out);
  const files = values(out, 'file');
  for (const path of ['src/config.ts', 'src/db.ts', 'src/sql.ts', 'src/util.ts', 'src/new.ts']) {
    assert.ok(files.includes(`${path} ${chars(root, path)}`), `file: ${path} ${chars(root, path)}\n${out}`);
  }
  const found = hits(out);
  const config = found.filter((h) => h.path === 'src/config.ts');
  const db = found.filter((h) => h.path === 'src/db.ts');
  assert.ok(config.length >= 1, `a hit: line for the hardcoded key\n${out}`);
  assert.ok(db.length >= 1, `a hit: line for the raw SQL string\n${out}`);
  for (const h of config) assert.equal(h.lines, '2', out);
  for (const h of db) assert.equal(h.lines, '3', out);
  const credentialClasses = new Set(config.map((h) => h.class));
  assert.ok(db.every((h) => !credentialClasses.has(h.class)), `the SQL hit has its own class\n${out}`);
  assert.equal(existsSync(join(root, '.specstral/.local/reviews/baseline-root/state.json')), true, 'scan creates the run folder and the state');
});

test('M-016.AC-03: baseline scan names each secret file with nothing read from it, never prints a matched text, and leaves out ignored files, symlinks, and binary files', () => {
  const root = scanRepo();
  const result = baseline(root, ['scan']);
  const out = ok(result);
  assert.deepEqual(values(out, 'secret').sort(), ['.env', 'keys/site.pem'], out);
  for (const line of out.split('\n')) {
    if (/\.env\b|keys\/site\.pem/.test(line)) assert.match(line, /^secret: /, `a secret file is only a secret: line\n${out}`);
    for (const left of ['dist/', 'src/link.ts', 'img/logo.png']) assert.equal(line.includes(left), false, `${left} is left out: ${line}`);
  }
  assertNoPart(result.stdout + result.stderr, ACCESS_KEY, 'the scan output');
  assertNoPart(result.stdout + result.stderr, ENV_TOKEN, 'the scan output');
  assertNoPart(result.stdout + result.stderr, SYNC_KEY, 'the scan output');
  assert.equal(out.includes('SELECT'), false, 'no matched text of the SQL hit');
  const state = read(root, '.specstral/.local/reviews/baseline-root/state.json');
  for (const value of [ACCESS_KEY, ENV_TOKEN, SYNC_KEY]) assertNoPart(state, value, 'state.json');
});

test('M-016.AC-03: baseline scan <path> scopes the run to the files under the path, in its own run folder', () => {
  const root = scanRepo();
  const out = ok(baseline(root, ['scan', 'src']));
  assert.deepEqual(values(out, 'scope'), ['path-src'], out);
  assert.deepEqual(values(out, 'report'), [REPORT_SRC], out);
  const files = values(out, 'file').map((f) => f.split(' ')[0]);
  assert.deepEqual(files.sort(), ['src/config.ts', 'src/db.ts', 'src/new.ts', 'src/sql.ts', 'src/util.ts'], out);
  assert.deepEqual(values(out, 'secret'), [], out);
  assert.equal(existsSync(join(root, STATE_SRC)), true);
});

test('M-016.AC-03: baseline scan prints the chars, not the bytes, of a text file over 600,000 bytes, and leaves out a binary file of that size', () => {
  // 400,000 three-byte chars: 1,200,000 bytes, read in chunks that end inside a char.
  const root = repo({ 'big/euro.txt': '€'.repeat(400_000), 'big/blob.bin': `\0${'x'.repeat(700_000)}`, 'big/small.ts': 'export const small = 1;\n' });
  const out = ok(baseline(root, ['scan', 'big']));
  assert.deepEqual(values(out, 'file').sort(), ['big/euro.txt 400000', `big/small.ts ${chars(root, 'big/small.ts')}`], out);
  for (const line of out.split('\n')) assert.equal(line.includes('big/blob.bin'), false, `the binary file is left out: ${line}`);
});

// ---------------------------------------------------------------------------------------------------
// The units and the budget (M-016.AC-02, AC-03; D-03, D-07).

const SQL = (name: string) => `export const ${name} = (id: string) => query("SELECT * FROM ${name} WHERE id = " + id);\n`;

// src/api (a trust boundary, 1 SQL hit) and src/lib (no boundary, 2 SQL hits in 2 files).
function twoAreas(): string {
  return repo({
    'src/api/server.ts': `import { query } from '../lib/sql.ts';\n${SQL('users')}`,
    'src/lib/sql.ts': 'export const query = (sql: string) => sql.length;\n',
    'src/lib/tags.ts': `import { query } from './sql.ts';\n${SQL('tags')}`,
    'src/lib/notes.ts': `import { query } from './sql.ts';\n${SQL('notes')}`,
  });
}

const TWO_AREAS = map(area('src/api', 'http'), area('src/lib'));
const SIX = ['src/api#security', 'src/api#correctness', 'src/api#contract', 'src/lib#security', 'src/lib#correctness', 'src/lib#contract'];

test('M-017.AC-02 (was M-016.AC-02): baseline units prints each area unit in risk order with its lens, chars, and hits, a budget that fits all with a third for verifiers, and no not run line but the classes with no signal file', () => {
  const root = twoAreas();
  ok(baseline(root, ['scan', 'src']));
  const out = ok(baseline(root, ['units', 'src'], TWO_AREAS));
  const got = units(out);
  assert.deepEqual(got.map((u) => u.id), SIX, out);
  assert.deepEqual(got.map((u) => u.lens), ['security', 'correctness', 'contract', 'security', 'correctness', 'contract'], out);
  const api = String(chars(root, 'src/api/server.ts'));
  const lib = String(chars(root, 'src/lib/sql.ts', 'src/lib/tags.ts', 'src/lib/notes.ts'));
  assert.deepEqual(got.map((u) => u.chars), [api, api, api, lib, lib, lib], out);
  assert.deepEqual(got.map((u) => u.hits), ['1', '1', '1', '2', '2', '2'], out);
  assert.deepEqual(values(out, 'budget'), ['9 (lens 6, verifiers 3)'], out);
  assert.deepEqual(values(out, 'deferred'), [], out);
  assert.deepEqual(areaOnly(values(out, 'not run')), [], out);
});

test('M-016.AC-02: baseline units --budget 6 on 6 units proposes lens 4 and verifiers 2, and defers the last 2 units in risk order; a budget answer reruns units', () => {
  const root = twoAreas();
  ok(baseline(root, ['scan', 'src']));
  ok(baseline(root, ['units', 'src'], TWO_AREAS));
  const out = ok(baseline(root, ['units', 'src', '--budget', '6']));
  assert.deepEqual(units(out).map((u) => u.id), SIX, out);
  assert.deepEqual(values(out, 'budget'), ['6 (lens 4, verifiers 2)'], out);
  assert.deepEqual(values(out, 'deferred'), ['src/lib#correctness', 'src/lib#contract'], out);
});

test('M-016.AC-02, AC-03: the risk order: a trust boundary first, then more hits, then the group order, then the ID; the deferred units keep that order', () => {
  const root = repo({
    'src/a/a.ts': 'export const a = 1;\n',
    'src/b/sql.ts': 'export const query = (sql: string) => sql.length;\n',
    'src/b/one.ts': `import { query } from './sql.ts';\n${SQL('one')}`,
    'src/b/two.ts': `import { query } from './sql.ts';\n${SQL('two')}`,
    'src/c/c.ts': 'export const c = 3;\n',
    'src/d/d.ts': 'export const d = 4;\n',
  });
  ok(baseline(root, ['scan', 'src']));
  const out = ok(baseline(root, ['units', 'src', '--budget', '6'], map(area('src/a'), area('src/b'), area('src/c'), area('src/d', 'http'))));
  const order = ['src/d#security', 'src/d#correctness', 'src/d#contract', 'src/b#security', 'src/b#correctness', 'src/b#contract', 'src/a#security', 'src/c#security', 'src/a#correctness', 'src/c#correctness', 'src/a#contract', 'src/c#contract'];
  const got = units(out);
  assert.deepEqual(got.map((u) => u.id), order, out);
  assert.deepEqual(got.map((u) => u.hits), ['0', '0', '0', '2', '2', '2', '0', '0', '0', '0', '0', '0'], out);
  assert.deepEqual(values(out, 'budget'), ['6 (lens 4, verifiers 2)'], out);
  assert.deepEqual(values(out, 'deferred'), order.slice(4), out);
});

test('M-016.AC-02: performance and ui units come by their triggers; --all-lenses adds simplicity per area, and tests and docs by their triggers, when the scope has more units than the budget fits', () => {
  const files = { 'src/api/server.ts': 'export const serve = () => 200;\n', 'src/lib/list.ts': 'export const list = () => [];\n' };
  const areas = map(area('src/api', 'http', 'tests'), area('src/lib', '-', 'performance,ui,docs'));
  const plain = repo(files);
  ok(baseline(plain, ['scan', 'src']));
  const without = ok(baseline(plain, ['units', 'src'], areas));
  assert.deepEqual(units(without).map((u) => u.id), ['src/api#security', 'src/api#correctness', 'src/api#contract', 'src/lib#security', 'src/lib#correctness', 'src/lib#contract', 'src/lib#performance', 'src/lib#ui'], without);
  const all = repo(files);
  ok(baseline(all, ['scan', 'src']));
  const out = ok(baseline(all, ['units', 'src', '--all-lenses', '--budget', '6'], areas));
  const ids = ['src/api#security', 'src/api#correctness', 'src/api#contract', 'src/api#simplicity', 'src/api#tests', 'src/lib#security', 'src/lib#correctness', 'src/lib#contract', 'src/lib#performance', 'src/lib#ui', 'src/lib#simplicity', 'src/lib#docs'];
  assert.deepEqual(units(out).map((u) => u.id), ids, out);
  assert.deepEqual(values(out, 'budget'), ['6 (lens 4, verifiers 2)'], out);
  assert.deepEqual(values(out, 'deferred'), ids.slice(4), out);
});

// Generated files of exactly n chars in total, in two subfolders of dir.
function generated(dir: string, n: number): Record<string, string> {
  const half = Math.floor(n / 2);
  return { [`${dir}/a/data.ts`]: `//${'a'.repeat(half - 3)}\n`, [`${dir}/b/data.ts`]: `//${'b'.repeat(n - half - 3)}\n` };
}

test('M-016.AC-03: an area over 200,000 chars splits by subfolder into units of their own; an area of exactly 200,000 chars is one unit; the same map and files give the same IDs', () => {
  const files = { ...generated('src/gen', LIMIT + 2), ...generated('src/even', LIMIT) };
  const areas = map(area('src/gen'), area('src/even'));
  const outputs = [repo(files), repo(files)].map((root) => {
    ok(baseline(root, ['scan', 'src']));
    return { root, out: ok(baseline(root, ['units', 'src'], areas)) };
  });
  const { root, out } = outputs[0]!;
  const got = units(out);
  const ids = got.map((u) => u.id).sort();
  const groups = ['security', 'correctness', 'contract'];
  assert.deepEqual(ids, ['src/even', 'src/gen/a', 'src/gen/b'].flatMap((a) => groups.map((g) => `${a}#${g}`)).sort(), out);
  const size = (id: string) => got.find((u) => u.id === id)?.chars;
  assert.equal(size('src/even#security'), String(LIMIT), out);
  assert.equal(size('src/gen/a#security'), String(chars(root, 'src/gen/a/data.ts')), out);
  assert.equal(size('src/gen/b#security'), String(chars(root, 'src/gen/b/data.ts')), out);
  assert.deepEqual(values(outputs[1]!.out, 'unit'), values(out, 'unit'), 'the same IDs, sizes, and order in a second repo with the same map and files');
});

test('M-017.AC-02 (was M-016.AC-03): the files of a folder with no subfolders that exceed 200,000 chars split in path order into <folder>@<n> parts of at most 200,000 chars', () => {
  const file = (n: number) => `//${'f'.repeat(n - 3)}\n`;
  const root = repo({ 'src/flat/a.ts': file(100_000), 'src/flat/b.ts': file(100_000), 'src/flat/c.ts': file(50_000) });
  ok(baseline(root, ['scan', 'src']));
  const out = ok(baseline(root, ['units', 'src'], map(area('src/flat'))));
  const got = units(out);
  const groups = ['security', 'correctness', 'contract'];
  assert.deepEqual(got.map((u) => u.id).sort(), ['src/flat@1', 'src/flat@2'].flatMap((a) => groups.map((g) => `${a}#${g}`)).sort(), out);
  for (const g of groups) {
    assert.equal(got.find((u) => u.id === `src/flat@1#${g}`)?.chars, String(LIMIT), `a.ts and b.ts fill the first part to the limit\n${out}`);
    assert.equal(got.find((u) => u.id === `src/flat@2#${g}`)?.chars, String(chars(root, 'src/flat/c.ts')), out);
  }
  assert.deepEqual(areaOnly(values(out, 'not run')), [], out);
});

// ---------------------------------------------------------------------------------------------------
// The record of one agent's return: quote check, fingerprint, dedup, budget (M-016.AC-04, AC-02; D-05, D-07).

const GUARD = ['import { deny } from "./deny.ts";', '', 'export function handle(req: { token: string }, res: { end(s: string): void }, expected: string) {', '  const token = req.token;', '  if (token !== expected) return deny(res);', '  res.end("ok");', '}', ''];
const GUARD_LINE = '  if (token !== expected) return deny(res);';

function guardRepo(lines = GUARD): string {
  return repo({ 'src/api/guard.ts': lines.join('\n'), 'src/api/deny.ts': 'export const deny = (res: { end(s: string): void }) => res.end("no");\n' });
}

// scan and units on src/api (a trust boundary), with no budget: 3 units, budget 5 (lens 3, verifiers 2);
// then next hands out the 3 lens units.
function started(root: string): Spawns {
  ok(baseline(root, ['scan', 'src']));
  ok(fed(root, ['units', 'src'], map(area('src/api', 'http'))));
  const spawns = next(root, 'src');
  assert.deepEqual(spawns.lenses, ['src/api#security', 'src/api#correctness', 'src/api#contract'], spawns.out);
  return spawns;
}

function weakCheck(line: number, quote: string, lens = 'security', bugClass = 'missing-auth'): Finding {
  return {
    lens,
    location: `src/api/guard.ts:${line}`,
    quote,
    bugClass,
    severity: 'Medium',
    description: 'a token compare that a timing attack can probe',
    rationale: `src/api/guard.ts:${line} "${quote}" compares the token with a plain operator`,
    fix: 'compare the token in constant time',
  };
}

function reportOf(root: string): string {
  ok(baseline(root, ['report', 'src']));
  return read(root, REPORT_SRC);
}

function record(root: string, input: string): string {
  return ok(fed(root, ['record', 'src'], input));
}

test('M-016.AC-04: two findings of the same path, bug class, and flagged line keep one finding with one fingerprint', () => {
  const root = guardRepo();
  started(root);
  record(root, lensReturn('src/api#security', [weakCheck(5, 'token !== expected')]));
  record(root, lensReturn('src/api#correctness', [weakCheck(5, 'token !== expected', 'correctness')]));
  const rows = findingRows(reportOf(root));
  assert.deepEqual(rows.map((r) => [r.id, r.fingerprint]), [['F-01', fingerprint('src/api/guard.ts', 'missing-auth', GUARD_LINE)]]);
});

test('M-016.AC-04: the fingerprint survives a line move and a whitespace change: 3 lines inserted above and a new indentation give the same finding', () => {
  const root = guardRepo();
  started(root);
  record(root, lensReturn('src/api#security', [weakCheck(5, 'token !== expected')]));
  const moved = [...GUARD.slice(0, 3), '// One.', '// Two.', '// Three.', GUARD[3]!, '\t\tif (token  !==  expected)   return deny(res);', ...GUARD.slice(5)];
  write(root, 'src/api/guard.ts', moved.join('\n'));
  record(root, lensReturn('src/api#correctness', [weakCheck(8, 'return deny(res)', 'correctness')]));
  const rows = findingRows(reportOf(root));
  assert.deepEqual(rows.map((r) => [r.id, r.fingerprint]), [['F-01', fingerprint('src/api/guard.ts', 'missing-auth', GUARD_LINE)]]);
});

test('M-016.AC-04: two lenses that quote two parts of one line get one fingerprint, from the whole line', () => {
  const root = guardRepo();
  started(root);
  record(root, lensReturn('src/api#security', [weakCheck(5, 'token !== expected')]));
  record(root, lensReturn('src/api#contract', [weakCheck(5, 'return deny(res)', 'contract')]));
  const rows = findingRows(reportOf(root));
  assert.deepEqual(rows.map((r) => r.fingerprint), [fingerprint('src/api/guard.ts', 'missing-auth', GUARD_LINE)]);
});

test('M-016.AC-04: the location and the fingerprint come from the line where the quote check found the quote, not from the cited line', () => {
  const root = guardRepo();
  started(root);
  // Cited at line 3; the quote is on line 5, inside the quote check's window.
  const out = record(root, lensReturn('src/api#security', [weakCheck(3, 'token !== expected')]));
  assert.deepEqual(values(out, 'finding'), ['F-01 src/api/guard.ts:5 missing-auth (block 1)'], out);
  const rows = findingRows(reportOf(root));
  assert.deepEqual(rows.map((r) => [r.id, r.location, r.fingerprint]), [['F-01', 'src/api/guard.ts:5', fingerprint('src/api/guard.ts', 'missing-auth', GUARD_LINE)]]);
});

test('M-016.AC-04: the same line text a second time in the file gives a :2 fingerprint, the rank among the equal lines of the file, and the state holds no line of code', () => {
  const twice = [...GUARD.slice(0, 7), '', 'export function again(req: { token: string }, res: { end(s: string): void }, expected: string) {', '  const token = req.token;', '  const unused = [1, 2, 3, 4, 5, 6];', '  void unused;', '  res.end("checking");', '      if (token !== expected) return deny(res);', '  res.end("ok");', '}', ''];
  assert.equal(twice[13], '      if (token !== expected) return deny(res);');
  const files = { 'src/api/guard.ts': twice.join('\n'), 'src/api/deny.ts': 'export const deny = (res: { end(s: string): void }) => res.end("no");\n' };
  const only = repo(files);
  started(only);
  record(only, lensReturn('src/api#security', [weakCheck(14, 'token !== expected')]));
  assert.deepEqual(findingRows(reportOf(only)).map((r) => r.fingerprint), [fingerprint('src/api/guard.ts', 'missing-auth', GUARD_LINE, 2)], 'only the second line is flagged, and it is :2');
  const second = repo(files);
  started(second);
  record(second, lensReturn('src/api#security', [weakCheck(14, 'token !== expected')]));
  record(second, lensReturn('src/api#correctness', [weakCheck(5, 'return deny(res)', 'correctness')]));
  const rows = findingRows(reportOf(second));
  assert.deepEqual(rows.map((r) => [r.id, r.location, r.fingerprint]), [
    ['F-01', 'src/api/guard.ts:14', fingerprint('src/api/guard.ts', 'missing-auth', GUARD_LINE, 2)],
    ['F-02', 'src/api/guard.ts:5', fingerprint('src/api/guard.ts', 'missing-auth', GUARD_LINE, 1)],
  ]);
  const state = read(second, STATE_SRC);
  for (const code of ['token !== expected', 'return deny(res)', 'if(token!==expected)returndeny(res);']) assert.equal(state.includes(code), false, `state.json holds "${code}"`);
});

test('M-016.AC-04: an edited line gives a new fingerprint and a new finding', () => {
  const root = guardRepo();
  started(root);
  record(root, lensReturn('src/api#security', [weakCheck(5, 'token !== expected')]));
  const edited = '  if (token != expected) return deny(res);';
  write(root, 'src/api/guard.ts', [...GUARD.slice(0, 4), edited, ...GUARD.slice(5)].join('\n'));
  record(root, lensReturn('src/api#correctness', [weakCheck(5, 'token != expected', 'correctness')]));
  const rows = findingRows(reportOf(root));
  assert.deepEqual(rows.map((r) => [r.id, r.fingerprint]), [
    ['F-01', fingerprint('src/api/guard.ts', 'missing-auth', GUARD_LINE)],
    ['F-02', fingerprint('src/api/guard.ts', 'missing-auth', edited)],
  ]);
});

test('M-016.AC-04: a quote that is not in the file is rejected with rejected: quote not found: <file:line>, and gets no verifier', () => {
  const root = guardRepo();
  started(root);
  const out = record(root, lensReturn('src/api#security', [weakCheck(5, 'token === undefined')]));
  assert.deepEqual(values(out, 'rejected'), ['quote not found: src/api/guard.ts:5'], out);
  assert.deepEqual(values(out, 'finding'), [], out);
  const after = next(root, 'src');
  assert.deepEqual(after.verifiers, [], after.out);
  assert.deepEqual(after.lenses, [], after.out);
  assert.equal(after.wait, true, `two lens agents are out: wait\n${after.out}`);
});

test('M-016.AC-04: a vote whose evidence quote is not in the file has no shape; the verifier gets one respawn, and its vote with a found quote counts', () => {
  const root = guardRepo();
  started(root);
  record(root, lensReturn('src/api#security', [weakCheck(5, 'token !== expected')]));
  assert.deepEqual(next(root, 'src').verifiers, ['F-01 any']);
  const bad = record(root, vote('F-01', 'any', 'confirmed', 'Medium', 'src/api/guard.ts:5 "token === undefined"'));
  assert.deepEqual(values(bad, 'return'), ['no shape'], bad);
  assert.deepEqual(next(root, 'src').verifiers, ['F-01 any'], 'the respawn of the verifier with no shape');
  const good = record(root, vote('F-01', 'any', 'confirmed', 'Medium', 'src/api/guard.ts:5 "token !== expected"'));
  assert.deepEqual(values(good, 'return'), [], good);
  assert.deepEqual(findingRows(reportOf(root)).map((r) => [r.id, r.result]), [['F-01', 'confirmed']]);
});

test('M-016.AC-01, AC-06: a verifier\'s other defect becomes a listed verifier lead after its quote check, gets no verifier, no route, and no row; a lead whose quote is not found gives the vote no shape', () => {
  const root = guardRepo();
  started(root);
  record(root, lensReturn('src/api#security', [weakCheck(5, 'token !== expected')]));
  assert.deepEqual(next(root, 'src').verifiers, ['F-01 any']);
  const evidence = 'src/api/guard.ts:5 "token !== expected"';
  const missed = record(root, vote('F-01', 'any', 'confirmed', 'Medium', evidence, 'High src/api/guard.ts:4 "req.token.trim()": the token is read with no presence check'));
  assert.deepEqual(values(missed, 'return'), ['no shape'], missed);
  assert.deepEqual(values(missed, 'finding'), [], missed);
  assert.deepEqual(next(root, 'src').verifiers, ['F-01 any']);
  const out = record(root, vote('F-01', 'any', 'confirmed', 'Medium', evidence, 'High src/api/guard.ts:4 "const token = req.token": the token is read with no presence check'));
  assert.deepEqual(values(out, 'return'), [], out);
  assert.equal(values(out, 'finding').length, 1, out);
  assert.match(values(out, 'finding')[0]!, /^F-02 src\/api\/guard\.ts:4 /, out);
  const after = next(root, 'src');
  assert.deepEqual(after.verifiers, [], `no verifier for a lead\n${after.out}`);
  ok(baseline(root, ['report', 'src']));
  const report = read(root, REPORT_SRC);
  assert.deepEqual(findingRows(report).map((r) => [r.id, r.severity, r.location, r.result]), [
    ['F-02', 'High', 'src/api/guard.ts:4', 'listed: verifier lead, not reviewed'],
    ['F-01', 'Medium', 'src/api/guard.ts:5', 'confirmed'],
  ]);
  const fp = groupFingerprint(SLUG, 'src/api', 'missing-auth');
  assert.deepEqual(section(report, 'Remediation').split('\n').filter((l) => l.startsWith('- ')), [`- ${fp}: missing-auth in src/api, Medium, F-01 → quick (${quickPath(fp)})`], report);
  assert.equal(existsSync(join(root, PLAN)), false, 'no plan handoff: the High lead has no route');
  assert.equal(read(root, quickPath(fp)).includes('F-02'), false, 'the lead is in no handoff file');
});

test('M-016.AC-04: a finding on a secret file hashes "secret file" as its line, has no quote check, and holds no part of the file', () => {
  const root = repo({ 'src/api/guard.ts': GUARD.join('\n'), 'src/api/.env': `TOKEN=${ENV_TOKEN}\n` });
  const scan = ok(baseline(root, ['scan', 'src']));
  assert.deepEqual(values(scan, 'secret'), ['src/api/.env'], scan);
  ok(fed(root, ['units', 'src'], map(area('src/api', 'http'))));
  assert.ok(next(root, 'src').lenses.includes('src/api#security'));
  const finding: Finding = {
    lens: 'security',
    location: 'src/api/.env',
    quote: 'secret file',
    bugClass: 'secret-in-file',
    severity: 'High',
    description: 'a tracked env file holds the service token',
    rationale: 'git tracks src/api/.env (secret file)',
    fix: 'untrack the file and rotate the token',
  };
  const out = record(root, lensReturn('src/api#security', [finding]));
  assert.deepEqual(values(out, 'rejected'), [], out);
  const report = reportOf(root);
  assert.deepEqual(findingRows(report).map((r) => [r.location, r.fingerprint]), [['src/api/.env', `${createHash('sha256').update('src/api/.env\0secret-in-file\0secret file').digest('hex').slice(0, 12)}:1`]]);
  for (const text of [report, read(root, STATE_SRC), out]) assertNoPart(text, ENV_TOKEN, 'the record');
});

// src/api has a trust boundary; src/lib none: 6 units.
function budgetRepo(extra: Record<string, string> = {}): string {
  const root = repo({
    'src/api/server.ts': ['import { list } from "../lib/list.ts";', '', 'export function serve(req: { url: string; method: string }) {', '  if (req.method === "DELETE") return list.splice(0);', '  return list;', '}', ''].join('\n'),
    'src/lib/list.ts': 'export const list: string[] = [];\n',
    ...extra,
  });
  ok(baseline(root, ['scan', 'src']));
  return root;
}

const OPEN_DELETE: Finding = {
  lens: 'security',
  location: 'src/api/server.ts:4',
  quote: 'req.method === "DELETE"',
  bugClass: 'missing-auth',
  severity: 'High',
  description: 'a DELETE request clears the list with no token check',
  rationale: 'src/api/server.ts:4 "list.splice(0)" runs for any caller',
  fix: 'check the token before the DELETE branch',
  threat: 'a page in the browser; the local port; that only the user calls it',
};

// A finding of the budgetRepo server on one line.
function onServer(line: number, quote: string, bugClass: string, severity: string): Finding {
  return { ...OPEN_DELETE, location: `src/api/server.ts:${line}`, quote, bugClass, severity, rationale: `src/api/server.ts:${line} "${quote}" is unchecked` };
}

test('M-016.AC-02: record refuses a header that next did not hand out, and a refused return spends no agent', () => {
  const root = budgetRepo();
  ok(fed(root, ['units', 'src', '--budget', '6'], TWO_AREAS));
  refusedStep(fed(root, ['record', 'src'], lensReturn('src/api#security', [])), 'a lens return before any next');
  assert.deepEqual(next(root, 'src', 1).lenses, ['src/api#security']);
  refusedStep(fed(root, ['record', 'src'], lensReturn('src/api#correctness', [])), 'a pending unit that next did not hand out');
  refusedStep(fed(root, ['record', 'src'], lensReturn('src/lib#contract', [])), 'a deferred unit');
  const first = record(root, lensReturn('src/api#security', [onServer(5, 'return list', 'leak', 'Medium')]));
  assert.deepEqual(values(first, 'budget'), ['1 of 6 spent (lens 3 left, verifiers 2 left)'], first);
  refusedStep(fed(root, ['record', 'src'], lensReturn('src/api#security', [])), 'a second return of a unit that next handed out once');
  refusedStep(fed(root, ['record', 'src'], vote('F-01', 'any', 'confirmed', 'Medium', 'src/api/server.ts:5 "return list"')), 'a verifier that next did not hand out');
  assert.deepEqual(next(root, 'src', 1).verifiers, ['F-01 any']);
  const voted = record(root, vote('F-01', 'any', 'confirmed', 'Medium', 'src/api/server.ts:5 "return list"'));
  assert.deepEqual(values(voted, 'budget'), ['2 of 6 spent (lens 3 left, verifiers 1 left)'], voted);
});

test('M-016.AC-02: record counts each agent in the budget, also a second spawn after a return with no shape', () => {
  const root = budgetRepo();
  ok(fed(root, ['units', 'src', '--budget', '6'], TWO_AREAS));
  assert.deepEqual(next(root, 'src', 1).lenses, ['src/api#security']);
  const bad = record(root, 'agent: lens src/api#security\nI ran out of time before the findings.\n');
  assert.deepEqual(values(bad, 'return'), ['no shape'], bad);
  assert.deepEqual(values(bad, 'budget'), ['1 of 6 spent (lens 3 left, verifiers 2 left)'], bad);
  assert.deepEqual(next(root, 'src', 1).lenses, ['src/api#security'], 'the respawn after a return with no shape');
  const again = record(root, lensReturn('src/api#security', []));
  assert.deepEqual(values(again, 'return'), [], again);
  assert.deepEqual(values(again, 'budget'), ['2 of 6 spent (lens 2 left, verifiers 2 left)'], again);
});

test('M-016.AC-02: when the verifiers due exceed the reserve, the last pending lens unit that is not spawned moves to deferred and its agent goes to the verifiers', () => {
  const root = budgetRepo();
  ok(fed(root, ['units', 'src', '--budget', '6'], TWO_AREAS));
  assert.deepEqual(next(root, 'src', 1).lenses, ['src/api#security']);
  const out = record(root, lensReturn('src/api#security', [OPEN_DELETE]));
  assert.deepEqual(values(out, 'deferred'), ['src/lib#security'], out);
  assert.deepEqual(values(out, 'budget'), ['1 of 6 spent (lens 2 left, verifiers 3 left)'], out);
  const spawns = next(root, 'src');
  assert.deepEqual(methodsOf(spawns, 'F-01'), ['reproduce', 'spec', 'trace'], spawns.out);
  assert.equal(spawns.verifiers.length, 3, spawns.out);
  assert.deepEqual(spawns.lenses, ['src/api#correctness', 'src/api#contract'], spawns.out);
});

test('M-016.AC-02: a deferral never moves a spawned unit: a --budget 6 run with 4 lens units out spends at most 6 agents', () => {
  const root = budgetRepo();
  ok(fed(root, ['units', 'src', '--budget', '6'], TWO_AREAS));
  const first = next(root, 'src');
  assert.deepEqual(first.lenses, SIX.slice(0, 4), first.out);
  let handed = first.lenses.length + first.verifiers.length;
  const high = record(root, lensReturn('src/api#security', [OPEN_DELETE]));
  assert.deepEqual(values(high, 'deferred'), [], `the other 3 lens units are out: none moves\n${high}`);
  for (const id of first.lenses.slice(1)) {
    const out = record(root, lensReturn(id, []));
    assert.deepEqual(values(out, 'deferred'), [], out);
  }
  const verifiers = next(root, 'src');
  handed += verifiers.lenses.length + verifiers.verifiers.length;
  assert.equal(verifiers.verifiers.length, 2, `the reserve of 2 pays 2 of the 3 panel verifiers\n${verifiers.out}`);
  assert.deepEqual(verifiers.lenses, [], verifiers.out);
  let last = '';
  for (const v of verifiers.verifiers) {
    const [id, method] = v.split(' ') as [string, 'reproduce' | 'trace' | 'spec'];
    last = record(root, vote(id, method, 'confirmed', 'High', 'src/api/server.ts:4 "list.splice(0)"'));
  }
  const end = next(root, 'src');
  handed += end.lenses.length + end.verifiers.length;
  assert.equal(end.done, true, end.out);
  assert.ok(handed <= 6, `the lens and verifier spawns after the question: ${handed}, the confirmed budget: 6`);
  assert.deepEqual(values(last, 'budget'), ['6 of 6 spent (lens 0 left, verifiers 0 left)'], last);
});

test('M-016.AC-02: spare lens agents pay the verifiers due before a pending unit is deferred', () => {
  const root = budgetRepo();
  const out = ok(fed(root, ['units', 'src', '--budget', '30'], TWO_AREAS));
  assert.deepEqual(values(out, 'budget'), ['30 (lens 20, verifiers 10)'], out);
  assert.deepEqual(next(root, 'src', 1).lenses, ['src/api#security']);
  // 4 Highs: 12 panel verifiers due, 10 in the reserve, 14 lens agents past the 5 pending units.
  const highs = [onServer(1, 'import { list }', 'unsafe-import', 'High'), onServer(3, 'export function serve', 'missing-validation', 'High'), onServer(4, 'list.splice(0)', 'data-loss', 'High'), onServer(5, 'return list', 'leak', 'High')];
  const rec = record(root, lensReturn('src/api#security', highs));
  assert.equal(values(rec, 'finding').length, 4, rec);
  assert.deepEqual(values(rec, 'deferred'), [], rec);
  const spawns = next(root, 'src', 20);
  for (const id of ['F-01', 'F-02', 'F-03', 'F-04']) assert.deepEqual(methodsOf(spawns, id), ['reproduce', 'spec', 'trace'], spawns.out);
  assert.equal(spawns.verifiers.length, 12, spawns.out);
  assert.deepEqual(spawns.lenses, SIX.slice(1), spawns.out);
});

test('M-016.AC-02: next hands out the verifiers first, Critical, then High, then Medium, none for a Low, then the lens units in risk order', () => {
  const root = budgetRepo();
  ok(fed(root, ['units', 'src', '--budget', '30'], TWO_AREAS));
  assert.deepEqual(next(root, 'src', 1).lenses, ['src/api#security']);
  // Recorded Medium, Low, High, Critical: F-01 to F-04.
  const findings = [onServer(3, 'req: { url: string; method: string }', 'input-validation', 'Medium'), onServer(1, 'import { list }', 'naming', 'Low'), onServer(5, 'return list', 'leak', 'High'), onServer(4, 'list.splice(0)', 'missing-auth', 'Critical')];
  record(root, lensReturn('src/api#security', findings));
  const spawns = next(root, 'src', 20);
  assert.deepEqual(spawns.verifiers.map((v) => v.split(' ')[0]), ['F-04', 'F-04', 'F-04', 'F-03', 'F-03', 'F-03', 'F-01'], spawns.out);
  assert.deepEqual(methodsOf(spawns, 'F-04'), ['reproduce', 'spec', 'trace'], spawns.out);
  assert.deepEqual(methodsOf(spawns, 'F-03'), ['reproduce', 'spec', 'trace'], spawns.out);
  assert.deepEqual(methodsOf(spawns, 'F-01'), ['any'], spawns.out);
  assert.deepEqual(spawns.kinds, [...Array(7).fill('verifier'), ...Array(5).fill('lens')], `the verifier lines first\n${spawns.out}`);
  assert.deepEqual(spawns.lenses, SIX.slice(1), spawns.out);
  assert.deepEqual(spawns.files.get('src/lib#security'), ['src/lib/list.ts'], spawns.out);
});

test('M-016.AC-02: verifiers draw from the reserve, and a finding with no verifier left is listed: not verified (budget)', () => {
  const root = budgetRepo();
  ok(fed(root, ['units', 'src', '--budget', '3'], TWO_AREAS));
  assert.deepEqual(next(root, 'src', 1).lenses, ['src/api#security']);
  const out = record(root, lensReturn('src/api#security', [onServer(3, 'req: { url: string; method: string }', 'input-validation', 'Medium'), onServer(4, 'list.splice(0)', 'data-loss', 'Medium'), onServer(5, 'return list', 'leak', 'Medium')]));
  assert.deepEqual(values(out, 'deferred'), ['src/api#correctness'], out);
  const spawns = next(root, 'src');
  assert.equal(spawns.verifiers.length, 2, spawns.out);
  assert.deepEqual(spawns.lenses, [], spawns.out);
  const due = spawns.verifiers.map((v) => v.split(' '));
  for (const [, method] of due) assert.equal(method, 'any', spawns.out);
  for (const [id] of due) record(root, vote(id!, 'any', 'confirmed', 'Medium', 'src/api/server.ts:4 "list.splice(0)"'));
  assert.equal(next(root, 'src').done, true);
  const verified = due.map(([id]) => id!);
  const rows = findingRows(reportOf(root));
  assert.equal(rows.length, 3, JSON.stringify(rows));
  for (const row of rows) assert.equal(row.result, verified.includes(row.id) ? 'confirmed' : 'listed: not verified (budget)', JSON.stringify(row));
});

test('M-017.AC-01 (was M-016.AC-02, AC-01): each file under a lens\'s Files not read becomes a unit of that lens\'s group, pending while the lens budget has room, and no secret file becomes one; the class unit of the .env comes first', () => {
  const root = budgetRepo({ 'src/api/extra.ts': 'export const extra = (n: number) => n + 1;\n', 'src/api/.env': `TOKEN=${ENV_TOKEN}\n` });
  const unitsOut = ok(fed(root, ['units', 'src', '--budget', '30'], TWO_AREAS));
  const apiHits = units(unitsOut).find((u) => u.id === 'src/api#security')!.hits;
  assert.deepEqual(next(root, 'src', 2).lenses, ['src#client-secrets', 'src/api#security']);
  const out = record(root, lensReturn('src/api#security', [], { notRead: 'src/api/extra.ts, src/api/.env (secret file)' }));
  assert.deepEqual(units(out), [{ id: 'src/api/extra.ts#security', lens: 'security', chars: String(chars(root, 'src/api/extra.ts')), hits: apiHits }], out);
  assert.deepEqual(values(out, 'deferred'), [], out);
  assert.equal(out.includes('src/api/.env#'), false, `no unit of a secret file\n${out}`);
  const spawns = next(root, 'src', 20);
  assert.deepEqual(spawns.lenses, ['src/api/extra.ts#security', 'src/api#correctness', 'src/api#contract', 'src/lib#security', 'src/lib#correctness', 'src/lib#contract'], spawns.out);
  assert.deepEqual(spawns.files.get('src/api/extra.ts#security'), ['src/api/extra.ts'], spawns.out);
});

test('M-016.AC-02, AC-01: a Files not read unit with no room in the lens budget is deferred, and the report covers it as deferred', () => {
  const root = budgetRepo({ 'src/api/extra.ts': 'export const extra = (n: number) => n + 1;\n' });
  ok(fed(root, ['units', 'src', '--budget', '6'], TWO_AREAS));
  assert.deepEqual(next(root, 'src').lenses, SIX.slice(0, 4));
  const out = record(root, lensReturn('src/api#security', [], { notRead: 'src/api/extra.ts' }));
  assert.deepEqual(values(out, 'deferred'), ['src/api/extra.ts#security'], out);
  assert.deepEqual(values(out, 'unit'), [], out);
  for (const id of SIX.slice(1, 4)) record(root, lensReturn(id, []));
  assert.ok(section(reportOf(root), 'Coverage').includes('- src/api/extra.ts#security: deferred\n'), read(root, REPORT_SRC));
});

test('M-016.AC-06: a severity that the votes lower decides the route: a High that its panel rates Medium goes to its own quick handoff, not the plan', () => {
  const root = budgetRepo();
  ok(fed(root, ['units', 'src', '--budget', '30'], TWO_AREAS));
  assert.deepEqual(next(root, 'src', 1).lenses, ['src/api#security']);
  record(root, lensReturn('src/api#security', [OPEN_DELETE]));
  assert.deepEqual(methodsOf(next(root, 'src'), 'F-01'), ['reproduce', 'spec', 'trace']);
  record(root, vote('F-01', 'reproduce', 'confirmed', 'Medium', 'src/api/server.ts:4 "list.splice(0)"'));
  record(root, vote('F-01', 'trace', 'confirmed', 'Medium', 'src/api/server.ts:4 "list.splice(0)"'));
  record(root, vote('F-01', 'spec', 'refuted', 'High', 'src/api/server.ts:5 "return list"'));
  const out = ok(baseline(root, ['report', 'src']));
  const report = read(root, REPORT_SRC);
  assert.deepEqual(findingRows(report).map((r) => [r.id, r.severity, r.result]), [['F-01', 'Medium', 'confirmed']]);
  const fp = groupFingerprint(SLUG, 'src/api', 'missing-auth');
  const quick = quickPath(fp);
  assert.deepEqual(section(report, 'Remediation').split('\n').filter((l) => l.startsWith('- ')), [`- ${fp}: missing-auth in src/api, Medium, F-01 → quick (${quick})`], report);
  assert.deepEqual(values(out, 'handoff'), [`${quick} /specstral:quick ${quick}`], out);
  assert.deepEqual(values(out, 'row'), [`Baseline group ${fp}: src/api, Medium`], out);
  assert.equal(existsSync(join(root, PLAN)), false, 'no plan handoff');
});

test('M-016.AC-06: a plausible finding is routed: a Critical with one confirmed and two refuted votes is plausible and goes to the plan, a High with the same votes is rejected, and a Medium with a plausible vote goes to its quick handoff', () => {
  const root = budgetRepo();
  ok(fed(root, ['units', 'src', '--budget', '30'], TWO_AREAS));
  assert.deepEqual(next(root, 'src', 1).lenses, ['src/api#security']);
  record(root, lensReturn('src/api#security', [onServer(4, 'list.splice(0)', 'missing-auth', 'Critical'), onServer(5, 'return list', 'leak', 'High'), onServer(3, 'req: { url: string; method: string }', 'input-validation', 'Medium')]));
  assert.equal(next(root, 'src', 20).verifiers.length, 7);
  for (const [id, severity] of [['F-01', 'Critical'], ['F-02', 'High']] as const) {
    record(root, vote(id, 'reproduce', 'confirmed', severity, 'src/api/server.ts:4 "list.splice(0)"'));
    record(root, vote(id, 'trace', 'refuted', severity, 'src/api/server.ts:3 "export function serve" takes no caller input'));
    record(root, vote(id, 'spec', 'refuted', severity, 'src/api/server.ts:3 "export function serve" takes no caller input'));
  }
  record(root, vote('F-03', 'any', 'plausible', 'Medium', 'src/api/server.ts:3 "req: { url: string; method: string }"'));
  const out = ok(baseline(root, ['report', 'src']));
  const report = read(root, REPORT_SRC);
  const rows = findingRows(report);
  assert.deepEqual(rows.map((r) => [r.id, r.severity, r.result.replace(/^rejected: .+$/, 'rejected')]), [
    ['F-01', 'Critical', `plausible: ${TRIGGER}`],
    ['F-02', 'High', 'rejected'],
    ['F-03', 'Medium', `plausible: ${TRIGGER}`],
  ]);
  const plan = groupFingerprint(SLUG, 'src/api', 'missing-auth');
  const quick = groupFingerprint(SLUG, 'src/api', 'input-validation');
  assert.deepEqual(section(report, 'Remediation').split('\n').filter((l) => l.startsWith('- ')), [
    `- ${plan}: missing-auth in src/api, Critical, F-01 → plan (${PLAN})`,
    `- ${quick}: input-validation in src/api, Medium, F-03 → quick (${quickPath(quick)})`,
  ], report);
  assert.deepEqual(values(out, 'row').sort(), [`Baseline group ${plan}: src/api, Critical`, `Baseline group ${quick}: src/api, Medium`].sort(), out);
});

// ---------------------------------------------------------------------------------------------------
// The report, the handoff files, and the row texts (M-016.AC-01, AC-06, AC-07; D-08).

const API = ['import { createServer } from "node:http";', 'import { checkToken } from "./auth.ts";', 'import { clearAll, listAll } from "../store/save.ts";', '', 'export const server = createServer((req, res) => {', '  if (req.method === "GET" && checkToken(req)) return res.end(JSON.stringify(listAll()));', '  if (req.method === "DELETE") return res.end(String(clearAll()));', '  const size = Number(req.headers["x-page-size"]);', '  res.statusCode = 404;', '  res.end(String(size));', '});', ''];
const PAGE = ['// The number of pages of size items: 0 for no items.', 'export function pageCount(total: number, size: number): number {', '  return Math.floor(total / size) + 1;', '}', '', 'export const tmp2 = 10;', ''];
const SAVE = ['import { writeFileSync } from "node:fs";', '', 'const items: string[] = [];', 'export const listAll = () => items;', 'export function clearAll(): number {', '  writeFileSync("bookmarks.json", "[]");', '  return items.length;', '}', ''];
const QUEUE = ['const queue: string[] = [];', 'export function push(x: string): void {', '  queue.push(x);', '}', ''];

const F = {
  offByOne: { lens: 'correctness', location: 'src/store/page.ts:3', quote: 'Math.floor(total / size) + 1', bugClass: 'off-by-one', severity: 'Medium', description: 'an exact multiple of the page size gives one empty page more', rationale: 'src/store/page.ts:1 "0 for no items" is the stated result for no items', fix: 'use Math.ceil(total / size)' },
  naming: { lens: 'correctness', location: 'src/store/page.ts:6', quote: 'tmp2', bugClass: 'naming', severity: 'Low', description: 'a constant with no meaning in its name', rationale: 'src/store/page.ts:6 "tmp2" says nothing', fix: 'name the constant by its use' },
  openDelete: { lens: 'security', location: 'src/api/server.ts:7', quote: 'req.method === "DELETE"', bugClass: 'missing-auth', severity: 'Critical', description: 'a DELETE request clears every bookmark with no token check', rationale: 'src/api/server.ts:6 "checkToken(req)" guards only the GET branch', fix: 'call checkToken before the DELETE branch', threat: 'a page in the browser; the local port; that only the user calls the port' },
  pageSize: { lens: 'security', location: 'src/api/server.ts:8', quote: 'Number(req.headers["x-page-size"])', bugClass: 'input-validation', severity: 'Medium', description: 'a page size header that is not a number becomes NaN', rationale: 'src/api/server.ts:10 "res.end(String(size))" prints it back', fix: 'refuse a page size that is not a positive integer', threat: 'a local caller; the header; that the header is a number' },
  wipe: { lens: 'contract', location: 'src/store/save.ts:6', quote: 'writeFileSync("bookmarks.json", "[]")', bugClass: 'data-loss', severity: 'High', description: 'clear writes an empty data file with no backup', rationale: 'src/store/save.ts:7 "return items.length" reports a count of items it did not clear', fix: 'keep the old file as a backup before the clear' },
  race: { lens: 'correctness', location: 'src/lib/queue.ts:3', quote: 'queue.push(x)', bugClass: 'race', severity: 'Medium', description: 'two pushes can interleave', rationale: 'src/lib/queue.ts:1 "const queue" is shared', fix: 'serialize the pushes' },
} satisfies Record<string, Finding>;

const QUOTES = [...Object.values(F).map((f) => f.quote), '"0 for no items"', 'checkToken(req)', 'res.end(String(size))', 'return items.length'];

// A scope src with four areas: src/api (a trust boundary), src/store, src/lib, and src/data with one file
// over the unit size. next hands out the 9 runnable lens units, and each returns. Findings recorded out
// of severity order: F-01 Medium and F-02 Low (store), F-03 Critical and F-04 Medium (api), F-05 High
// (store), F-06 Medium (lib, refuted). Groups: (api, missing-auth) Critical and (store, data-loss) High
// → plan; (api, input-validation) and (store, off-by-one) Medium → quick.
const REVIEWED_UNITS = ['src/api', 'src/store', 'src/lib'].flatMap((a) => ['security', 'correctness', 'contract'].map((g) => `${a}#${g}`));

function reviewed() {
  const root = repo({
    'src/api/server.ts': API.join('\n'),
    'src/api/auth.ts': 'export const checkToken = (req: { headers: Record<string, unknown> }) => req.headers["x-token"] === process.env.BOOKMARKS_SYNC_TOKEN;\n',
    'src/store/page.ts': PAGE.join('\n'),
    'src/store/save.ts': SAVE.join('\n'),
    'src/lib/queue.ts': QUEUE.join('\n'),
    'src/data/seed.json': `"${'s'.repeat(LIMIT - 2)}"\n`,
  });
  write(root, '.specstral/roadmap.md', '# Roadmap\n\n## Next\n\n- Tags.\n');
  commitAll(root, 'docs: add the roadmap');
  ok(baseline(root, ['scan', 'src']));
  const unitsOut = ok(fed(root, ['units', 'src', '--budget', '30'], map(area('src/api', 'http'), area('src/store'), area('src/lib'), area('src/data'))));
  const lenses = next(root, 'src', 20);
  assert.deepEqual(lenses.lenses.slice().sort(), REVIEWED_UNITS.slice().sort(), lenses.out);
  const rec = (input: string) => record(root, input);
  const found: Record<string, Finding[]> = { 'src/store#correctness': [F.offByOne, F.naming], 'src/api#security': [F.openDelete, F.pageSize], 'src/store#contract': [F.wipe], 'src/lib#correctness': [F.race] };
  for (const [id, findings] of Object.entries(found)) rec(lensReturn(id, findings));
  for (const id of lenses.lenses.filter((u) => !(u in found))) rec(lensReturn(id, []));
  const verifiers = next(root, 'src', 20);
  assert.equal(verifiers.verifiers.length, 9, verifiers.out);
  rec(vote('F-01', 'any', 'confirmed', 'Medium', 'src/store/page.ts:3 "Math.floor(total / size) + 1"'));
  for (const method of ['reproduce', 'trace', 'spec'] as const) rec(vote('F-03', method, 'confirmed', 'Critical', 'src/api/server.ts:7 "req.method ==="'));
  rec(vote('F-04', 'any', 'confirmed', 'Medium', 'src/api/server.ts:8 "Number(req.headers"'));
  for (const method of ['reproduce', 'trace', 'spec'] as const) rec(vote('F-05', method, 'confirmed', 'High', 'src/store/save.ts:6 "writeFileSync("'));
  rec(vote('F-06', 'any', 'refuted', 'Medium', 'src/lib/queue.ts:3 "queue.push(x)" runs in one synchronous call'));
  const report = ok(baseline(root, ['report', 'src']));
  const notRun = values(unitsOut, 'not run');
  return { root, report, notRun, head: head(root) };
}

const GROUPS = {
  openDelete: groupFingerprint(SLUG, 'src/api', 'missing-auth'),
  wipe: groupFingerprint(SLUG, 'src/store', 'data-loss'),
  pageSize: groupFingerprint(SLUG, 'src/api', 'input-validation'),
  offByOne: groupFingerprint(SLUG, 'src/store', 'off-by-one'),
};

test('M-017.AC-02 (was M-016.AC-01): report.md holds ## Summary, ## Coverage, ## Findings, ## Remediation, and ## Details in order, the table ranked by severity, then by ID, with a fingerprint per row; ## Coverage also lists the classes with no signal file', () => {
  const { root, notRun, head: commit } = reviewed();
  const report = read(root, REPORT_SRC);
  const headings = report.split('\n').filter((l) => l.startsWith('## '));
  assert.deepEqual(headings, ['## Summary', '## Coverage', '## Findings', '## Remediation', '## Details'], report);
  const rows = findingRows(report);
  assert.deepEqual(rows.map((r) => [r.id, r.severity]), [['F-03', 'Critical'], ['F-05', 'High'], ['F-01', 'Medium'], ['F-04', 'Medium'], ['F-06', 'Medium'], ['F-02', 'Low']], report);
  for (const row of rows) assert.match(row.fingerprint, /^[0-9a-f]{12}:\d+$/, JSON.stringify(row));
  assert.equal(rows.find((r) => r.id === 'F-03')?.fingerprint, fingerprint('src/api/server.ts', 'missing-auth', API[6]!));
  assert.equal(rows.find((r) => r.id === 'F-03')?.location, 'src/api/server.ts:7');
  assert.equal(rows.find((r) => r.id === 'F-03')?.text, `missing-auth: ${F.openDelete.description}`);
  assert.deepEqual(rows.map((r) => r.result.replace(/^rejected: .+$/, 'rejected')), ['confirmed', 'confirmed', 'confirmed', 'confirmed', 'rejected', 'listed']);
  const summary = section(report, 'Summary');
  assert.match(summary, /\bsrc\b/, 'the scope');
  assert.match(summary, /\broot\b/, 'the repo');
  assert.ok(summary.includes(commit.slice(0, 7)), `the head commit\n${summary}`);
  assert.match(summary, /\bstrict\b/, 'the rigor');
  assert.match(summary, /\b30\b/, 'the budget set');
  assert.match(summary, /\b18\b/, 'the agents spent: 9 lenses and 9 verifiers');
  // The counts by severity, the refuted Medium F-06 with its lens severity.
  for (const [severity, n] of [['Critical', 1], ['High', 1], ['Medium', 3], ['Low', 1]] as const) assert.match(summary, new RegExp(`\\b${n}\\s*${severity}\\b|\\b${severity}\\b\\W{0,3}${n}\\b`), `the ${severity} count\n${summary}`);
  const coverage = areaOnly(section(report, 'Coverage').split('\n').filter((l) => l.startsWith('- ')));
  assert.ok(section(report, 'Coverage').includes('- src#baas: not run: no signal file\n'), report);
  const covered = REVIEWED_UNITS;
  const deferred: string[] = [];
  const overSize = areaOnly(notRun);
  assert.equal(overSize.length, 3, `the 3 units of the file over the unit size\n${overSize.join('\n')}`);
  const notRunLines = overSize.map((line) => {
    const m = /^(\S+) (.+)$/.exec(line);
    assert.ok(m, line);
    assert.equal(m[2], 'file over the unit size', line);
    return `- ${m[1]}: not run: file over the unit size`;
  });
  assert.deepEqual(coverage.sort(), [...covered.map((id) => `- ${id}: covered`), ...deferred.map((id) => `- ${id}: deferred`), ...notRunLines].sort(), report);
  const details = section(report, 'Details');
  const blocks = details.split('\n').filter((l) => l.startsWith('### '));
  assert.deepEqual(blocks.slice().sort(), ['### F-01', '### F-03', '### F-04', '### F-05', '### F-06'], `one block per Medium+ finding, none for the Low\n${details}`);
  const block = (id: string) => {
    const at = details.indexOf(`### ${id}\n`);
    const next = details.indexOf('\n### ', at + 1);
    return details.slice(at, next < 0 ? undefined : next);
  };
  assert.ok(block('F-03').includes('src/api/server.ts:7') && block('F-03').includes(F.openDelete.threat) && block('F-03').includes(F.openDelete.fix), block('F-03'));
  assert.ok(block('F-03').includes('src/api/server.ts:6'), 'the rationale keeps its file:line');
  for (const method of ['reproduce', 'trace', 'spec']) assert.ok(block('F-03').includes(method), `the ${method} vote\n${block('F-03')}`);
  assert.ok(block('F-01').includes(F.offByOne.fix) && block('F-01').includes('src/store/page.ts:3'), block('F-01'));
  for (const quote of QUOTES) assert.equal(report.includes(quote), false, `the report holds the quote ${quote}`);
});

test('M-016.AC-06: one plan handoff holds the Critical and High groups and each Medium-only group gets its own quick handoff, each starting with its exact command', () => {
  const { root, report } = reviewed();
  const quickA = quickPath(GROUPS.pageSize);
  const quickB = quickPath(GROUPS.offByOne);
  assert.deepEqual(values(report, 'report'), [REPORT_SRC], report);
  assert.deepEqual(values(report, 'handoff').sort(), [`${PLAN} /specstral:plan ${PLAN}`, `${quickA} /specstral:quick ${quickA}`, `${quickB} /specstral:quick ${quickB}`].sort(), report);
  assert.deepEqual(readdirSync(join(root, '.specstral/.local/handoff')).sort(), [PLAN, quickA, quickB].map((p) => p.split('/').at(-1)!).sort());
  const files = { plan: read(root, PLAN), quickA: read(root, quickA), quickB: read(root, quickB) };
  const ids = (text: string) => [...new Set(text.match(/\bF-\d{2,}\b/g) ?? [])].sort();
  const check = (text: string, command: string, path: string, findings: string[], fixes: string[], others: string[]) => {
    const lines = text.trimEnd().split('\n');
    assert.equal(lines[0], `${command} ${path}`, text);
    assert.ok(text.includes(REPORT_SRC), `the report path\n${text}`);
    assert.deepEqual(ids(text), findings, text);
    for (const fix of fixes) assert.ok(text.includes(fix), `the fix "${fix}"\n${text}`);
    for (const fix of others) assert.equal(text.includes(fix), false, `another group's fix "${fix}"\n${text}`);
    assert.ok(lines.at(-1)?.includes(`rm ${path}`), `the last line deletes the file\n${text}`);
  };
  check(files.plan, '/specstral:plan', PLAN, ['F-03', 'F-05'], [F.openDelete.fix, F.wipe.fix], [F.pageSize.fix, F.offByOne.fix, F.race.fix, F.naming.fix]);
  check(files.quickA, '/specstral:quick', quickA, ['F-04'], [F.pageSize.fix], [F.openDelete.fix, F.wipe.fix, F.offByOne.fix]);
  check(files.quickB, '/specstral:quick', quickB, ['F-01'], [F.offByOne.fix], [F.openDelete.fix, F.wipe.fix, F.pageSize.fix]);
  for (const text of Object.values(files)) for (const quote of QUOTES) assert.equal(text.includes(quote), false, `a handoff file holds the quote ${quote}`);
  const remediation = section(read(root, REPORT_SRC), 'Remediation').split('\n').filter((l) => l.startsWith('- '));
  assert.deepEqual(remediation.sort(), [
    `- ${GROUPS.openDelete}: missing-auth in src/api, Critical, F-03 → plan (${PLAN})`,
    `- ${GROUPS.wipe}: data-loss in src/store, High, F-05 → plan (${PLAN})`,
    `- ${GROUPS.pageSize}: input-validation in src/api, Medium, F-04 → quick (${quickA})`,
    `- ${GROUPS.offByOne}: off-by-one in src/store, Medium, F-01 → quick (${quickB})`,
  ].sort());
});

const ROWS = [
  `Baseline group ${GROUPS.openDelete}: src/api, Critical`,
  `Baseline group ${GROUPS.wipe}: src/store, High`,
  `Baseline group ${GROUPS.pageSize}: src/api, Medium`,
  `Baseline group ${GROUPS.offByOne}: src/store, Medium`,
];

test('M-016.AC-06: report prints one neutral row text per routed group, none for the Low and the rejected finding, and none twice once roadmap.md holds the row', () => {
  const { root, report } = reviewed();
  assert.deepEqual(values(report, 'row').sort(), [...ROWS].sort(), report);
  const roadmap = read(root, '.specstral/roadmap.md');
  assert.equal(roadmap, '# Roadmap\n\n## Next\n\n- Tags.\n', 'report writes no row: the session does');
  write(root, '.specstral/roadmap.md', `${roadmap}\n## Backlog\n\n- B-001: ${ROWS[0]} (added 2026-11-25)\n- B-002: ${ROWS[3]} (added 2026-11-25)\n`);
  const second = ok(baseline(root, ['report', 'src']));
  assert.deepEqual(values(second, 'row').sort(), [ROWS[1]!, ROWS[2]!].sort(), second);
  write(root, '.specstral/roadmap.md', `${roadmap}\n## Backlog\n\n${ROWS.map((r, i) => `- B-00${i + 1}: ${r} (added 2026-11-25)`).join('\n')}\n`);
  const third = ok(baseline(root, ['report', 'src']));
  assert.deepEqual(values(third, 'row'), [], third);
});

test('M-016.AC-01, AC-07: the rotate line goes into the report summary, and no output, state, report, or handoff file holds a part of the hardcoded key; no row holds it', () => {
  const sync = ['// The headers of the backup sync.', `const SYNC_API_KEY = '${SYNC_KEY}';`, 'export const headers = { authorization: `Bearer ${SYNC_API_KEY}` };', ''];
  const root = repo({ 'src/api/sync.ts': sync.join('\n'), 'src/api/server.ts': API.join('\n') });
  write(root, '.specstral/roadmap.md', '# Roadmap\n\n## Next\n\n- Tags.\n');
  commitAll(root, 'docs: add the roadmap');
  const outs = [baseline(root, ['scan', 'src'])];
  outs.push(fed(root, ['units', 'src', '--budget', '9'], map(area('src/api', 'http'))));
  const lenses = next(root, 'src');
  outs.push({ status: 0, stdout: lenses.out, stderr: '' });
  assert.ok(lenses.lenses.includes('src/api#security'), lenses.out);
  const key: Finding = { lens: 'security', location: 'src/api/sync.ts:2', quote: 'const SYNC_API_KEY =', bugClass: 'secret-in-file', severity: 'Critical', description: 'the sync key is hardcoded in a tracked file', rationale: 'src/api/sync.ts:3 "authorization" sends it on each request', fix: 'read SYNC_API_KEY from the environment and rotate it', threat: 'a reader of the repo; the git history; that the repo stays private' };
  outs.push(fed(root, ['record', 'src'], lensReturn('src/api#security', [key], { rotate: ['SYNC_API_KEY (seen in src/api/sync.ts:2)'] })));
  const panel = next(root, 'src');
  outs.push({ status: 0, stdout: panel.out, stderr: '' });
  assert.deepEqual(methodsOf(panel, 'F-01'), ['reproduce', 'spec', 'trace'], panel.out);
  for (const method of ['reproduce', 'trace', 'spec'] as const) outs.push(fed(root, ['record', 'src'], vote('F-01', method, 'confirmed', 'Critical', 'src/api/sync.ts:2 "const SYNC_API_KEY ="')));
  outs.push(baseline(root, ['report', 'src']));
  for (const out of outs) {
    ok(out);
    assertNoPart(out.stdout + out.stderr, SYNC_KEY, 'a step output');
  }
  const report = read(root, REPORT_SRC);
  assert.match(section(report, 'Summary'), /(?:^|\n)[^\n]*rotate SYNC_API_KEY \(seen in src\/api\/sync\.ts:2\)/, report);
  const handoffs = readdirSync(join(root, '.specstral/.local/handoff')).map((f) => read(root, `.specstral/.local/handoff/${f}`));
  assert.ok(handoffs.length >= 1, 'the plan handoff of the Critical group');
  for (const text of [report, read(root, STATE_SRC), ...handoffs]) assertNoPart(text, SYNC_KEY, 'a written file');
  const rows = values(outs.at(-1)!.stdout, 'row');
  assert.deepEqual(rows, [`Baseline group ${groupFingerprint(SLUG, 'src/api', 'secret-in-file')}: src/api, Critical`]);
  assert.equal(read(root, '.specstral/roadmap.md'), '# Roadmap\n\n## Next\n\n- Tags.\n');
});

// ---------------------------------------------------------------------------------------------------
// The resume (M-016.AC-05, D-09).

test('M-016.AC-05: a second run on the same scope keeps the state after a new commit, offers only the pending and deferred units, goes on with the next F-##, and its report names both head commits', () => {
  const root = budgetRepo();
  ok(fed(root, ['units', 'src', '--budget', '3'], TWO_AREAS));
  assert.deepEqual(next(root, 'src', 1).lenses, ['src/api#security']);
  const medium: Finding = { ...OPEN_DELETE, severity: 'Medium', bugClass: 'input-validation' };
  record(root, lensReturn('src/api#security', [medium]));
  assert.deepEqual(next(root, 'src', 1).verifiers, ['F-01 any']);
  record(root, vote('F-01', 'any', 'confirmed', 'Medium', 'src/api/server.ts:4 "list.splice(0)"'));
  ok(baseline(root, ['report', 'src']));
  const first = head(root);
  write(root, 'src/lib/list.ts', 'export const list: string[] = ["first"];\n');
  commitAll(root, 'feat: seed the list');
  const second = head(root);
  const scan = ok(baseline(root, ['scan', 'src']));
  assert.deepEqual(values(scan, 'head'), [second], scan);
  assert.deepEqual(values(scan, 'resume'), ['0 pending, 5 deferred'], scan);
  const resumed = ok(baseline(root, ['units', 'src', '--budget', '6']));
  assert.deepEqual(units(resumed).map((u) => u.id), SIX.slice(1), resumed);
  assert.deepEqual(values(resumed, 'budget'), ['6 (lens 4, verifiers 2)'], resumed);
  assert.deepEqual(values(resumed, 'deferred'), ['src/lib#contract'], resumed);
  assert.deepEqual(next(root, 'src').lenses, SIX.slice(1, 5));
  const leak: Finding = { ...medium, lens: 'correctness', location: 'src/api/server.ts:5', quote: 'return list', bugClass: 'leak', rationale: 'src/api/server.ts:5 "return list" hands out the shared list' };
  const recorded = record(root, lensReturn('src/api#correctness', [leak]));
  assert.match(recorded, /\bF-02\b/, recorded);
  assert.doesNotMatch(recorded, /\bF-0[13]\b/, recorded);
  const report = reportOf(root);
  const summary = section(report, 'Summary');
  assert.ok(summary.includes(first.slice(0, 7)), `the first head commit\n${summary}`);
  assert.ok(summary.includes(second.slice(0, 7)), `the new head commit\n${summary}`);
  assert.deepEqual(findingRows(report).map((r) => r.id).sort(), ['F-01', 'F-02']);
  assert.ok(section(report, 'Coverage').includes('- src/api#security: covered\n'), report);
});

// ---------------------------------------------------------------------------------------------------
// Workspace mode (M-016.AC-03, AC-07): every step reads the client repo through the workspace reader,
// and the client repo stays as it was.

interface Snapshot {
  status: string;
  refs: string;
  config: string;
  hooks: string[];
  gitEntries: string[];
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
    gitEntries: readdirSync(join(client, '.git')).sort(),
    index: readFileSync(join(client, '.git/index')).toString('base64'),
    fetchHead: existsSync(join(client, '.git/FETCH_HEAD')),
    files: readdirSync(client, { recursive: true }).map(String).filter((p) => !p.startsWith('.git/') && p !== '.git').sort().join('\n'),
  };
}

test('M-016.AC-03, AC-07: in workspace mode, baseline with no path reviews the client repo, names its secret file, holds no part of a client secret, and leaves the client repo unchanged through every step', () => {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  workspaceKey(root, 'workspace/');
  commitAll(root, 'chore: name the workspace');
  ignore(root, '/workspace/');
  const client = join(root, 'workspace');
  clientRepo(client);
  write(client, 'src/db.ts', `import { query } from './sql.ts';\n\nexport const find = (id: string) => query("SELECT * FROM rows WHERE id = " + id);\n`);
  write(client, 'src/config.ts', `// The storage settings.\nexport const ACCESS_KEY_ID = '${ACCESS_KEY}';\n`);
  sh(client, 'add', '-A');
  sh(client, 'commit', '-q', '-m', 'feat: add the store');
  write(client, '.env', `TOKEN=${ENV_TOKEN}\n`);
  const before = snapshot(client);
  const outs: RunResult[] = [];
  // A step with input reads it from an --input file in the root (D-26).
  const step = (args: string[], input?: string) => {
    const result = input === undefined ? baseline(root, args) : fed(root, args, input);
    outs.push(result);
    assert.deepEqual(snapshot(client), before, `the client repo changed: specstral baseline ${args.join(' ')}`);
    return ok(result);
  };
  const scan = step(['scan']);
  assert.deepEqual(values(scan, 'scope'), ['workspace'], scan);
  assert.deepEqual(values(scan, 'repo'), ['workspace'], scan);
  assert.deepEqual(values(scan, 'head'), [head(client)], scan);
  assert.deepEqual(values(scan, 'report'), ['.specstral/.local/reviews/baseline-workspace/report.md'], scan);
  assert.deepEqual(values(scan, 'secret'), ['workspace/.env'], scan);
  const files = values(scan, 'file');
  for (const path of ['src/app.ts', 'src/db.ts', 'src/config.ts']) assert.ok(files.includes(`workspace/${path} ${chars(client, path)}`), `file: workspace/${path}\n${scan}`);
  assert.ok(hits(scan).some((h) => h.path === 'workspace/src/db.ts' && h.lines === '3'), scan);
  assert.ok(hits(scan).some((h) => h.path === 'workspace/src/config.ts' && h.lines === '2'), scan);
  step(['units'], map(area('workspace/src')));
  const lenses = next(root, undefined);
  assert.ok(lenses.lenses.includes('workspace/src#security'), lenses.out);
  assert.deepEqual(snapshot(client), before, 'the client repo changed: specstral baseline next');
  const finding: Finding = { lens: 'security', location: 'workspace/src/db.ts:3', quote: 'SELECT * FROM rows WHERE id =', bugClass: 'injection', severity: 'Medium', description: 'an id from the caller goes into the SQL text', rationale: 'workspace/src/db.ts:3 "query(" runs the built text', fix: 'pass the id as a query parameter' };
  const recorded = step(['record'], lensReturn('workspace/src#security', [finding]));
  assert.deepEqual(values(recorded, 'rejected'), [], recorded);
  assert.deepEqual(next(root, undefined).verifiers, ['F-01 any']);
  step(['record'], vote('F-01', 'any', 'confirmed', 'Medium', 'workspace/src/db.ts:3 "query("'));
  step(['report']);
  assert.equal(existsSync(join(root, '.specstral/.local/reviews/baseline-workspace/state.json')), true);
  const report = read(root, '.specstral/.local/reviews/baseline-workspace/report.md');
  assert.deepEqual(findingRows(report).map((r) => [r.id, r.location, r.result]), [['F-01', 'workspace/src/db.ts:3', 'confirmed']]);
  for (const out of outs) for (const value of [ACCESS_KEY, ENV_TOKEN]) assertNoPart(out.stdout + out.stderr, value, 'a step output');
  for (const value of [ACCESS_KEY, ENV_TOKEN]) {
    assertNoPart(report, value, 'the report');
    assertNoPart(read(root, '.specstral/.local/reviews/baseline-workspace/state.json'), value, 'state.json');
  }
  assert.equal(existsSync(join(client, '.specstral')), false);
});
