import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Project } from '../project.ts';
import { REVIEWS, clientRepo, existingPath, refused, rootRepo, slugOf, type Refusal, type Repo } from '../commands/target.ts';
import { clientPath, type Workspace } from '../workspace.ts';

// The scope and the state of a baseline review (.specstral/architecture/baseline-review.md ## Scope,
// ## Verb): one state.json per run folder, written atomically. It holds file paths, sizes, line
// numbers, and hashes, never a line of the reviewed code.

export const TMP = '.specstral/.local/tmp';

// The status of a unit whose file alone is over the unit size (baseline-review.md ## Units).
export const OVER = 'not run: file over the unit size';

// A path field of the verb output: `%` as `%25` and a space as `%20`, so one fact per line keeps its
// space-separated fields (M-016 D-27); an input takes that form too.
export function encodePath(path: string): string {
  return path.replaceAll('%', '%25').replaceAll(' ', '%20');
}

export function decodePath(field: string): string {
  return field.replace(/%2[05]/g, (m) => (m === '%20' ? ' ' : '%'));
}

export interface Scope {
  // `root`, `workspace`, or `path-<slug>`.
  slug: string;
  // The path argument from the project root (`.` for the root); none for the whole client repo.
  path?: string;
  repo: Repo;
  // The scope path in the repo, from the repo root; '' for the whole repo.
  rel: string;
  // The run folder, from the project root.
  folder: string;
}

// The scope of a step: no path is the root, or the client repo in workspace mode; `.` is the root;
// a path under the workspace path is in the client repo. No path and `.` are one root scope
// outside workspace mode (M-016 D-01).
export function scopeOf(project: Project, ws: Workspace | undefined, cwd: string, arg: string | undefined): Scope | Refusal {
  const folder = (slug: string) => `${REVIEWS}/baseline-${slug}`;
  if (arg === undefined) {
    if (ws) return { slug: 'workspace', repo: clientRepo(ws), rel: '', folder: folder('workspace') };
    return { slug: 'root', path: '.', repo: rootRepo(project.root), rel: '', folder: folder('root') };
  }
  const rel = existingPath(project.root, cwd, arg);
  if (rel === undefined) return refused(`${arg} is no path in the project.`, 'name a folder or file of the project, or no path for the whole repo.');
  if (rel === '') return { slug: 'root', path: '.', repo: rootRepo(project.root), rel: '', folder: folder('root') };
  const slug = slugOf(`path-${rel}`);
  const client = ws && clientPath(ws, project.root, rel);
  if (ws && (client !== undefined || resolve(project.root, rel) === resolve(ws.dir))) {
    return { slug, path: rel, repo: clientRepo(ws), rel: client ?? '', folder: folder(slug) };
  }
  return { slug, path: rel, repo: rootRepo(project.root), rel, folder: folder(slug) };
}

export interface ScanFile {
  path: string;
  chars: number;
  // Per class, the line numbers of its hits.
  hits: Record<string, number[]>;
  // The sha-256 of the file's bytes in the working tree (M-020); none in a state of 0.6.0.
  hash?: string;
}

export interface Area {
  path: string;
  boundaries: string[];
  triggers: string[];
}

export type UnitStatus = 'pending' | 'covered' | 'deferred' | `not run: ${string}`;

export interface Unit {
  id: string;
  // The area of the recon map that holds the unit's files.
  area: string;
  group: string;
  files: string[];
  // The secret files of the unit's cut, which its lens checks by name (M-016 D-29).
  secrets?: string[];
  status: UnitStatus;
  // Set by `next` when it hands the unit out, cleared by `record` (M-016 D-22).
  out?: boolean;
  // The returns with no shape: a second one ends the unit.
  tries?: number;
  // The sha-256 of each of its files when its lens returned (M-020): a later scan compares them;
  // none in a state of 0.6.0, and no secret file (its name only).
  hashes?: Record<string, string>;
  // The count of its files edited, added, or removed since it was covered, or of its files when a
  // later run cut it: it runs again (M-020); cleared when its lens returns.
  changed?: number;
}

export interface Budget {
  set: number;
  lens: number;
  verifiers: number;
  // The verifiers of the imported findings, apart from the lens budget (M-018 D-03); none with --budget.
  imported?: number;
}

// One session of the run: from a scan to its report. The budget of the last `units` call, the
// agents that `record` counted, and the lens agents that went to the verifiers (M-016 D-07, D-22).
export interface Session {
  head: string;
  budget?: Budget;
  spent: { lens: number; verifiers: number };
  moved?: number;
}

export const SEVERITIES = ['Critical', 'High', 'Medium', 'Low'] as const;
export type Severity = (typeof SEVERITIES)[number];

// One verifier vote (plugin/agents/verifier.md ## Return), each quote cut to its file:line.
export interface Vote {
  // The method of the request: `any`, `reproduce`, `trace`, or `spec`.
  method: string;
  // The method line of the return: `1 reproduce`, `2 trace`, or `3 spec`.
  used: string;
  verdict: 'confirmed' | 'plausible' | 'refuted';
  severity: Severity;
  evidence: string;
  trigger?: string;
  // The later run of a revalidation (M-020), and how a refuting vote closes the finding.
  round?: number;
  closed?: 'fixed' | 'false positive';
}

// One finding (.specstral/architecture/review.md ## Pipeline) without its quote: the location
// points to the line, and each quote of the text is cut to its file:line (M-016 D-14).
export interface Finding {
  id: string;
  unit: string;
  lens: string;
  severity: Severity;
  confidence: string;
  preExisting: string;
  location: string;
  bugClass: string;
  description: string;
  rationale: string;
  threat?: string;
  fix: string;
  fingerprint: string;
  // A verifier's `other defect:`, listed and not reviewed.
  lead?: boolean;
  // The source tag of an imported finding: a SARIF driver name, or a free-form report's file name
  // without its extension (M-018); none for a lens finding.
  source?: string;
  // A SARIF result with a suppressions entry: listed, with no verifier (M-018 D-07).
  suppressed?: boolean;
  votes: Vote[];
  // The methods that `next` handed out and that have not returned (M-016 D-22).
  out?: string[];
  // Per method, the returns with no shape: a second one ends that verifier; a revalidation counts
  // under `<method>@<round>`.
  tries?: Record<string, number>;
  // The later run that revalidates the finding (M-020): its votes carry that round.
  recheck?: number;
  // The result of a closed finding: `fixed`, `fixed: file removed`, `fixed: line gone, not
  // verified`, or `false positive: <reason>`, and the later run that closed it.
  closed?: string;
  closedIn?: number;
}

// A later run of the scope (M-020): the head commit of the run before, the first F-## number of the
// run, and whether the report before still waits to be kept as report-<date>-<n>.md.
export interface Run {
  before: string;
  firstNew: number;
  keep?: boolean;
  // Set until the run's first report: a scan before it goes on with this run.
  open?: boolean;
}

export interface State {
  version: 1;
  scope: { slug: string; path?: string; repo: string };
  heads: { first: string; latest: string };
  areas: Area[];
  files: ScanFile[];
  secrets: string[];
  units: Unit[];
  sessions: Session[];
  findings: Finding[];
  nextFinding: number;
  // The `rotate <credential name> (seen in <file:line>)` texts, without `rotate `.
  rotate?: string[];
  // Set by `report`, cleared by `record`: a report written after the last record.
  reported?: boolean;
  // The local date of the last report, YYYY-MM-DD (M-020 D-05).
  reportedOn?: string;
  // The later runs, in order (M-020).
  runs?: Run[];
}

// The scope folder from the project root, where a file at the top of the scope has its area.
export function topOf(scope: Scope): string {
  return scope.path ?? (scope.repo.client ? scope.repo.label : '.');
}

// The first 12 hex chars of the sha-256 of a text: the hash of a fingerprint (M-016 D-05).
export function sha12(text: string): string {
  return createHash('sha256').update(text).digest('hex').slice(0, 12);
}

// The Next: action of a state that cannot go on.
export function newRun(scope: Scope): string {
  return `delete ${scope.folder}/ for a new run, then run specstral baseline scan again.`;
}

export function statePath(scope: Scope): string {
  return `${scope.folder}/state.json`;
}

export function reportPathOf(scope: Scope): string {
  return `${scope.folder}/report.md`;
}

export function newState(scope: Scope, head: string): State {
  return {
    version: 1,
    scope: { slug: scope.slug, ...(scope.path !== undefined ? { path: scope.path } : {}), repo: scope.repo.label },
    heads: { first: head, latest: head },
    areas: [],
    files: [],
    secrets: [],
    units: [],
    sessions: [{ head, spent: { lens: 0, verifiers: 0 } }],
    findings: [],
    nextFinding: 1,
  };
}

// The state of the scope, or undefined when it has none; a state of another scope that has the
// same slug, or one that is not JSON, is refused.
export function loadState(root: string, scope: Scope): State | undefined | Refusal {
  const path = statePath(scope);
  if (!existsSync(join(root, path))) return undefined;
  let state: State;
  try {
    state = JSON.parse(readFileSync(join(root, path), 'utf8')) as State;
  } catch {
    return refused(`${path} is not a JSON state.`, newRun(scope));
  }
  if (state.version !== 1 || state.scope?.slug !== scope.slug) return refused(`${path} is no state of version 1 for the scope ${scope.slug}.`, newRun(scope));
  // A root state of an earlier build stored no path for the root.
  const stored = state.scope.path ?? (state.scope.slug === 'root' ? '.' : undefined);
  if (stored !== scope.path || state.scope.repo !== scope.repo.label) {
    // Another path with the same slug: any form of this path gives that slug again.
    const resume = `/specstral:review --baseline${stored === undefined ? '' : ` ${stored}`}`;
    return refused(`${scope.folder}/ holds the run of ${stored ?? `the whole repo ${state.scope.repo}`}, which has the same scope slug.`, `go on with that run (${resume}), or delete ${scope.folder}/ to start a run of ${scope.path ?? 'the whole repo'} (that run and its report are lost).`);
  }
  return state;
}

// Writes a run file atomically: a temporary file, then a rename, so a crash keeps the last good one.
export function writeAtomic(root: string, path: string, text: string): void {
  mkdirSync(join(root, TMP), { recursive: true });
  const tmp = join(root, TMP, `baseline-${process.pid}-${Date.now()}-${path.split('/').at(-1)}`);
  writeFileSync(tmp, text);
  renameSync(tmp, join(root, path));
}

export function saveState(root: string, scope: Scope, state: State): void {
  mkdirSync(join(root, scope.folder), { recursive: true });
  writeAtomic(root, statePath(scope), `${JSON.stringify(state, null, 1)}\n`);
}

// A run is finished when it has units, no unit or verifier is left to run, and a report was
// written after the last record (M-016 D-13; baseline-review.md ## Verb, scan).
export function isFinished(state: State, verifiersLeft: number): boolean {
  return state.units.length > 0 && !state.units.some((u) => u.status === 'pending' || u.status === 'deferred') && verifiersLeft === 0 && state.reported === true;
}

export function lastSession(state: State): Session {
  const last = state.sessions.at(-1);
  if (last) return last;
  const session: Session = { head: state.heads.latest, spent: { lens: 0, verifiers: 0 } };
  state.sessions.push(session);
  return session;
}
