import { closeSync, lstatSync, openSync, readFileSync, readSync, rmSync } from 'node:fs';
import { isAbsolute, join, posix, relative, resolve, sep } from 'node:path';
import { StringDecoder } from 'node:string_decoder';
import { parseArgs } from 'node:util';
import { scanText } from '../baseline/patterns.ts';
import {
  decodePath,
  encodePath,
  isFinished,
  lastSession,
  loadState,
  newRun,
  newState,
  reportPathOf,
  saveState,
  scopeOf,
  SEVERITIES,
  topOf,
  TMP,
  type Area,
  type ScanFile,
  type Scope,
  type State,
} from '../baseline/state.ts';
import { areaHits, budgetOf, charsOf, cutUnits, hitsOf, riskOrder, TRIGGERS, unitChars, unitLine } from '../baseline/units.ts';
import { classUnits } from '../baseline/checklist.ts';
import { lookup, lookupDeps, lookupLine } from '../baseline/registry.ts';
import { isRepo } from '../git.ts';
import { refuse, usage } from '../issues.ts';
import { Project, findRoot } from '../project.ts';
import { readWorkspace, type Workspace } from '../workspace.ts';
import { record } from '../baseline/record.ts';
import { report } from '../baseline/report.ts';
import { dueVerifiers, nextSpawns, type Due } from '../baseline/spawn.ts';
import { importReport } from '../baseline/import.ts';
import type { CheckResult } from './check.ts';
import { HEAD_BYTES, LIMIT, Refusal, commitOf, fileHead, isBinary, minChars, pathNames, refused, uncommitted, type Repo } from './target.ts';

// `specstral baseline <step> [<path>]` (.specstral/architecture/baseline-review.md ## Verb): one
// deterministic step of a baseline review on the state of one scope. Every read of the client repo
// goes through the workspace reader in its safe git form; the only writes are the run folder and
// temporary files in the root's .specstral/.local/.

const STEPS = ['scan', 'import', 'units', 'lookup', 'next', 'record', 'report'] as const;

interface Options {
  path?: string;
  budget?: number;
  allLenses: boolean;
  input?: string;
  file?: string;
  max: number;
}

function options(step: string, argv: string[]): Options {
  let values: { budget?: string; 'all-lenses'?: boolean; input?: string; file?: string; max?: string };
  let positionals: string[];
  try {
    ({ values, positionals } = parseArgs({ args: argv, options: { budget: { type: 'string' }, 'all-lenses': { type: 'boolean' }, input: { type: 'string' }, file: { type: 'string' }, max: { type: 'string' } }, allowPositionals: true, strict: true }));
  } catch (error) {
    throw usage((error as Error).message.split('\n')[0] ?? 'bad arguments');
  }
  if (positionals.length > 1) throw usage(`baseline ${step} takes at most one path.`);
  if (step !== 'units' && (values.budget !== undefined || values['all-lenses'])) throw usage(`--budget and --all-lenses are options of baseline units only.`);
  if (step !== 'units' && step !== 'record' && step !== 'import' && values.input !== undefined) throw usage(`--input is an option of baseline units, record, and import only.`);
  if ((step === 'import') !== (values.file !== undefined)) throw usage(step === 'import' ? 'baseline import takes --file <report>: a SARIF 2.1.0 file or a free-form report.' : '--file is an option of baseline import only.');
  if (step !== 'next' && values.max !== undefined) throw usage(`--max is an option of baseline next only.`);
  if (values.budget !== undefined && !/^[1-9]\d*$/.test(values.budget)) throw usage(`--budget takes a whole number of agents of 1 or more: ${values.budget}.`);
  if (values.max !== undefined && !/^[1-9]\d*$/.test(values.max)) throw usage(`--max takes a whole number of spawns of 1 or more: ${values.max}.`);
  return { path: positionals[0], budget: values.budget === undefined ? undefined : Number(values.budget), allLenses: values['all-lenses'] ?? false, input: values.input, file: values.file, max: values.max === undefined ? MAX : Number(values.max) };
}

// The spawns of one `next` without --max: the agent queue's limit (references/agents.md).
const MAX = 8;

// The input of units or record from --input <file> (M-016 D-26): a regular file in the root's
// .specstral/.local/tmp/, read, then deleted; without --input, stdin.
function inputOf(root: string, cwd: string, file: string | undefined): (() => string) | Refusal {
  if (file === undefined) return () => readFileSync(0, 'utf8');
  const abs = resolve(cwd, file);
  const rel = relative(join(root, TMP), abs);
  const next = `write the input with the file tool to a new file in ${TMP}/, then run the step again with --input <file>.`;
  if (rel === '' || rel.split(sep)[0] === '..' || isAbsolute(rel)) return refused(`--input ${file} is no file in ${TMP}/.`, next);
  let text: string;
  try {
    if (!lstatSync(abs).isFile()) return refused(`--input ${file} is no regular file.`, next);
    text = readFileSync(abs, 'utf8');
  } catch {
    return refused(`--input ${file} cannot be read.`, next);
  }
  rmSync(abs, { force: true });
  return () => text;
}

// The chars of a large file, read in bounded chunks: no more than one chunk in memory.
function streamChars(abs: string): number {
  const fd = openSync(abs, 'r');
  try {
    const decoder = new StringDecoder('utf8');
    const buf = Buffer.alloc(1 << 20);
    let chars = 0;
    for (let n = readSync(fd, buf); n > 0; n = readSync(fd, buf)) chars += decoder.write(buf.subarray(0, n)).length;
    return chars + decoder.end().length;
  } finally {
    closeSync(fd);
  }
}

// Specstral's own files: no part of the app under review (M-016 D-20).
const OWN = '.specstral/';

// The files of the scope as they are in the working tree, regular text files only, with their
// chars and hits; the secret files by name, never read, and each file with a private-key hit as
// a secret file (M-016 D-29); no .specstral/ file. A file whose bytes alone make it over the unit
// size is counted in chunks and not scanned: no lens reads it (baseline-review.md ## Units).
function scanFiles(repo: Repo, rel: string): { files: ScanFile[]; secrets: string[] } | Refusal {
  const listed = pathNames(repo, rel);
  if (listed instanceof Refusal) return listed;
  const files: ScanFile[] = [];
  const keys: string[] = [];
  for (const name of listed.names) {
    if (name.startsWith(OWN)) continue;
    const abs = join(repo.dir, name);
    const path = `${repo.prefix}${name}`;
    try {
      const stat = lstatSync(abs);
      if (!stat.isFile()) continue;
      if (stat.size > HEAD_BYTES && isBinary(fileHead(abs))) continue;
      if (minChars(stat.size) > LIMIT) {
        files.push({ path, chars: streamChars(abs), hits: {} });
        continue;
      }
      const content = readFileSync(abs);
      if (isBinary(content)) continue;
      const text = content.toString('utf8');
      const hits = scanText(path, text);
      if (hits.has('private-key')) keys.push(path);
      else files.push({ path, chars: text.length, hits: Object.fromEntries(hits) });
    } catch {
      // A file gone since ls-files, or one the user cannot read: no lens reads it either.
      continue;
    }
  }
  const secrets = [...listed.secrets.filter((p) => !p.slice(repo.prefix.length).startsWith(OWN)), ...keys].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return { files, secrets };
}

function counts(state: State): { pending: number; deferred: number } {
  return { pending: state.units.filter((u) => u.status === 'pending').length, deferred: state.units.filter((u) => u.status === 'deferred').length };
}

function scan(root: string, scope: Scope): string[] | Refusal {
  const loaded = loadState(root, scope);
  if (loaded instanceof Refusal) return loaded;
  if (loaded) {
    // The agents of an earlier session never return: their spawns are free again.
    for (const u of loaded.units) delete u.out;
    for (const f of loaded.findings) delete f.out;
  }
  if (loaded && isFinished(loaded, dueVerifiers(loaded).length)) {
    return refused(`the baseline of ${scope.slug} is finished: no unit or verifier is left to run, and its report is written.`, newRun(scope));
  }
  const head = commitOf(scope.repo, 'HEAD');
  if (!head) return refused(`${scope.repo.client ? `the client repo ${scope.repo.label}` : 'the root'} has no commit yet, so the baseline has no head.`, 'commit the files, then run /specstral:review --baseline again.');
  const found = scanFiles(scope.repo, scope.rel);
  if (found instanceof Refusal) return found;
  const listed = uncommitted(scope.repo, scope.rel);
  if (listed instanceof Refusal) return listed;
  const changed = listed.filter((p) => !p.slice(scope.repo.prefix.length).startsWith(OWN));
  const state = loaded ?? newState(scope, head);
  state.files = found.files;
  state.secrets = found.secrets;
  if (loaded) {
    state.heads.latest = head;
    const last = lastSession(state);
    // A session with nothing spent is reused: its spawns were cleared above, so the lens agents
    // that a `next` lent to them are free again.
    if (last.spent.lens + last.spent.verifiers === 0) {
      last.head = head;
      delete last.moved;
    } else state.sessions.push({ head, spent: { lens: 0, verifiers: 0 } });
  }
  saveState(root, scope, state);
  const lines = [`scope: ${scope.slug}`, `path: ${encodePath(topOf(scope))}`, `repo: ${scope.repo.label}`, `head: ${head}`, `uncommitted: ${changed.length} files`, `report: ${encodePath(reportPathOf(scope))}`];
  if (loaded) {
    const { pending, deferred } = counts(state);
    lines.push(`resume: ${pending} pending, ${deferred} deferred`);
  }
  for (const f of found.files) {
    lines.push(`file: ${encodePath(f.path)} ${f.chars}`);
    for (const [cls, at] of Object.entries(f.hits)) lines.push(`hit: ${encodePath(f.path)} ${cls} ${at.join(',')}`);
  }
  for (const path of found.secrets) lines.push(`secret: ${encodePath(path)}`);
  return lines;
}

const AREA = /^area:\s+(.+?)\s+(\S+)\s+(\S+)\s*$/;

// The recon map: one `area: <path> <boundaries> <triggers>` line per area, each list comma-separated
// or `-`, the path in the encoded form of a path field or as it is; other lines are no part of it.
// An area named twice gets the union of its lists.
function parseMap(input: string): Area[] | Refusal {
  const areas = new Map<string, Area>();
  const list = (text: string) => (text === '-' ? [] : text.split(',').filter((t) => t !== ''));
  for (const [i, raw] of input.split('\n').entries()) {
    const line = raw.replace(/\r$/, '');
    if (!line.startsWith('area:')) continue;
    const m = AREA.exec(line);
    const next = `fix the area: lines (area: <path> <boundaries> <triggers>, each list comma-separated or -; triggers ${TRIGGERS.join(', ')}), then run specstral baseline units again.`;
    if (!m) return refused(`map line ${i + 1} is not "area: <path> <boundaries> <triggers>".`, next);
    const path = posix.normalize(decodePath(m[1]!)).replace(/\/+$/, '') || '.';
    const triggers = list(m[3]!);
    const unknown = triggers.find((t) => !(TRIGGERS as readonly string[]).includes(t));
    if (unknown !== undefined) return refused(`map line ${i + 1} names the trigger "${unknown}".`, next);
    const area = areas.get(path) ?? { path, boundaries: [], triggers: [] };
    area.boundaries = [...new Set([...area.boundaries, ...list(m[2]!)])];
    area.triggers = [...new Set([...area.triggers, ...triggers])];
    areas.set(path, area);
  }
  return [...areas.values()];
}

function units(root: string, scope: Scope, opts: Options, stdin: () => string): string[] | Refusal {
  const state = loadState(root, scope);
  if (state instanceof Refusal) return state;
  if (!state) return refused(`the scope ${scope.slug} has no baseline state.`, `run specstral baseline scan${scope.path !== undefined ? ` ${scope.path}` : ''} first.`);
  const first = state.units.length === 0;
  if (first) {
    const areas = parseMap(stdin());
    if (areas instanceof Refusal) return areas;
    state.areas = areas;
    // The class units of the checklist first (M-017 D-01, D-03), then the area units.
    state.units = [...classUnits(state.files, state.secrets, topOf(scope), scope.repo.prefix), ...cutUnits(areas, state.files, state.secrets, topOf(scope), opts.allLenses)];
  }
  const hits = areaHits(state);
  const runnable = riskOrder(state, state.units.filter((u) => u.status === 'pending' || u.status === 'deferred'), hits);
  // The verifiers due before this session's first spawn: those of the lens findings of earlier
  // sessions, and those of the imported findings, a part of their own (M-018 D-03).
  const due = dueVerifiers(state, 'lens');
  const imported = dueVerifiers(state, 'imported');
  const budget = budgetOf(runnable.length, opts.budget, due.length, imported.length);
  runnable.forEach((u, i) => (u.status = i < budget.lens ? 'pending' : 'deferred'));
  // A new budget starts the session's lending again: no lens agent is moved to the verifiers yet.
  const session = lastSession(state);
  session.budget = budget;
  delete session.moved;
  saveState(root, scope, state);
  const chars = charsOf(state);
  const lines = runnable.map((u) => unitLine(u, unitChars(chars, u), hitsOf(hits, u)));
  for (const u of riskOrder(state, state.units.filter((u) => u.status.startsWith('not run')), hits)) lines.push(`not run: ${encodePath(u.id)} ${u.status.slice('not run: '.length)}`);
  const methods = new Map<string, string[]>();
  for (const { finding, method } of due) {
    const list = methods.get(finding.id);
    if (list) list.push(method);
    else methods.set(finding.id, [method]);
  }
  for (const [id, list] of methods) lines.push(`due: ${id} ${list.join(',')}`);
  lines.push(...importedLines(state, imported));
  // The lookup only for a packages unit that can still run (M-017 F-04): a covered one reads no hint.
  const names = state.units.some((u) => u.group === 'packages' && (u.status === 'pending' || u.status === 'deferred')) ? lookupLine(depsOf(scope, state)) : undefined;
  if (names) lines.push(names);
  lines.push(`budget: ${budget.set} (lens ${budget.lens}, verifiers ${budget.verifiers}${budget.imported ? `, imported ${budget.imported}` : ''})`);
  for (const u of runnable.slice(budget.lens)) lines.push(`deferred: ${encodePath(u.id)}`);
  return lines;
}

// The imported findings by source and severity, each with its verifiers due (M-018.AC-05):
// `imported: <source> <severity> <n> (verifiers <m>)`, the sources in import order.
function importedLines(state: State, due: Due[]): string[] {
  const groups = new Map<string, Map<string, { n: number; verifiers: number }>>();
  for (const f of state.findings) {
    if (f.source === undefined) continue;
    const bySeverity = groups.get(f.source) ?? new Map();
    groups.set(f.source, bySeverity);
    const g = bySeverity.get(f.severity) ?? { n: 0, verifiers: 0 };
    g.n++;
    g.verifiers += due.filter((d) => d.finding === f).length;
    bySeverity.set(f.severity, g);
  }
  const lines: string[] = [];
  for (const [source, bySeverity] of groups) {
    for (const s of SEVERITIES) {
      const g = bySeverity.get(s);
      if (g) lines.push(`imported: ${encodePath(source)} ${s} ${g.n} (verifiers ${g.verifiers})`);
    }
  }
  return lines;
}

// `import` (M-018): on a state of the scope, before or after its units; the state is saved only
// when the step succeeds and changed it.
function importStep(root: string, cwd: string, ws: Workspace | undefined, scope: Scope, opts: Options, input: (() => string) | undefined): string[] | Refusal {
  const state = loadState(root, scope);
  if (state instanceof Refusal) return state;
  if (!state) return refused(`the scope ${scope.slug} has no baseline state.`, `run specstral baseline scan${scope.path !== undefined ? ` ${scope.path}` : ''} first.`);
  const result = importReport({ root, ws, scope, state, cwd }, opts.file!, input);
  if (result instanceof Refusal) return result;
  if (result.changed) saveState(root, scope, state);
  return result.lines;
}

// The direct dependencies of the scope's manifests, read from the working tree (ai-checklist.md
// ## Registry lookup).
function depsOf(scope: Scope, state: State) {
  const prefix = scope.repo.prefix;
  return lookupDeps(
    state.files.map((f) => f.path),
    (path) => {
      try {
        return readFileSync(join(scope.repo.dir, path.startsWith(prefix) ? path.slice(prefix.length) : path), 'utf8');
      } catch {
        return undefined;
      }
    },
  );
}

// `lookup` (M-017 D-04, D-07): the registry requests, only on a state with units; no state change.
async function lookupStep(root: string, scope: Scope): Promise<string[] | Refusal> {
  const state = loadState(root, scope);
  if (state instanceof Refusal) return state;
  if (!state || state.units.length === 0) return refused(`the scope ${scope.slug} has no baseline units yet.`, `run specstral baseline scan${scope.path !== undefined ? ` ${scope.path}` : ''}, then specstral baseline units.`);
  const deps = depsOf(scope, state);
  if (deps.length === 0) return ['lookup: no names'];
  return lookup(deps);
}

// The spawns that the budget allows now (M-016 D-22).
function next(scope: Scope, state: State, max: number): string[] | Refusal {
  const session = lastSession(state);
  if (!session.budget) return refused('this session has no budget yet.', `run specstral baseline units${scope.path !== undefined ? ` ${scope.path}` : ''} first.`);
  return nextSpawns(state, session, max, encodePath);
}

// next, record, and report: on a state with units; the state is saved only when the step succeeds.
function later(root: string, ws: Workspace | undefined, scope: Scope, step: string, opts: Options, stdin: () => string): string[] | Refusal {
  const state = loadState(root, scope);
  if (state instanceof Refusal) return state;
  if (!state || state.units.length === 0) return refused(`the scope ${scope.slug} has no baseline units yet.`, `run specstral baseline scan${scope.path !== undefined ? ` ${scope.path}` : ''}, then specstral baseline units.`);
  const lines = step === 'next' ? next(scope, state, opts.max) : step === 'record' ? record({ root, ws, scope, state }, stdin()) : report(root, scope, state);
  if (!(lines instanceof Refusal)) saveState(root, scope, state);
  return lines;
}

export function runBaseline(argv: string[], cwd: string): CheckResult | Promise<CheckResult> {
  const [step, ...rest] = argv;
  if (step === undefined || !(STEPS as readonly string[]).includes(step)) throw usage(`baseline takes a step: ${STEPS.join(', ')}.`);
  const opts = options(step, rest);
  if (!isRepo(cwd)) throw refuse('setup', 'this folder is not a git repository.', 'run /specstral:setup.');
  const project = new Project(findRoot(cwd));
  const done = (lines: string[]) => ({ text: lines.join('\n'), code: lines[0]?.startsWith('refused: ') ? 1 : 0 });
  const input = inputOf(project.root, cwd, opts.input);
  if (input instanceof Refusal) return done(input.lines);
  const ws = readWorkspace(project);
  if (ws?.problem) return done(refused(`the workspace "${ws.path}": ${ws.problem.text}.`, '/specstral:setup').lines);
  const scope = scopeOf(project, ws, cwd, opts.path);
  if (scope instanceof Refusal) return done(scope.lines);
  if (step === 'lookup') return lookupStep(project.root, scope).then((r) => done(r instanceof Refusal ? r.lines : r));
  let result: string[] | Refusal;
  if (step === 'scan') result = scan(project.root, scope);
  else if (step === 'import') result = importStep(project.root, cwd, ws, scope, opts, opts.input === undefined ? undefined : input);
  else if (step === 'units') result = units(project.root, scope, opts, input);
  else result = later(project.root, ws, scope, step, opts, input);
  return done(result instanceof Refusal ? result.lines : result);
}
