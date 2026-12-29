import { existsSync, mkdirSync, readFileSync, readdirSync, rmdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { NO_SIGNATURE, git, gitBytes, gitLines, worktrees, commonDir } from './git.ts';
import { refuse, type CliError } from './issues.ts';
import { parseDoc } from './markdown.ts';
import { milestoneRows, parseUnitName, statOf } from './project.ts';

// Global ID allocation (.specstral/architecture/cli.md ## CLI): a mkdir lock in the git common dir,
// the IDs that `.specstral/` defines (unit file and folder names, milestone rows, backlog rows) in
// every worktree, in all refs, and in their history, and a high-water file in the git common dir.
// The history keeps the IDs of rows and files that left, so IDs are never reused.

export type IdType = 'I' | 'M' | 'Q' | 'R' | 'B';

const LOCK_NAME = 'specstral-id.lock';
const HIGH_WATER_NAME = 'specstral-ids';

function sleep(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

// Runs `fn` while this process holds the lock folder; `held` is the refusal when another one keeps it.
export function holdLock<T>(lock: string, fn: () => T, held: () => CliError, timeoutMs: number): T {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    try {
      mkdirSync(lock);
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      if (Date.now() >= deadline) throw held();
      sleep(25 + Math.random() * 25);
    }
  }
  try {
    return fn();
  } finally {
    rmdirSync(lock);
  }
}

export function withLock<T>(gitCommonDir: string, fn: () => T, timeoutMs = 10_000): T {
  const lock = join(gitCommonDir, LOCK_NAME);
  const held = () => refuse('id-lock', `the ID lock ${lock} is still held after ${Math.round(timeoutMs / 1000)} s.`, `wait for the other specstral process, or remove ${lock} when no specstral process runs.`);
  return holdLock(lock, fn, held, timeoutMs);
}

// The `.specstral/` trees of all refs and of each worktree's HEAD, each unique tree once.
export function refTrees(root: string): string[] {
  const commits = new Set(gitLines(root, ['for-each-ref', '--format=%(objectname)']));
  for (const wt of worktrees(root)) {
    const head = git(wt, ['rev-parse', '--verify', '--quiet', 'HEAD']);
    if (head.ok) commits.add(head.stdout.trim());
  }
  if (commits.size === 0) return [];
  const input = [...commits].map((c) => `${c}:.specstral`).join('\n') + '\n';
  const out = git(root, ['cat-file', '--batch-check=%(objectname) %(objecttype)'], input).stdout;
  const trees = new Set<string>();
  for (const line of out.split('\n')) {
    const [sha, type] = line.split(' ');
    if (type === 'tree' && sha) trees.add(sha);
  }
  return [...trees];
}

// The max ID per type among the IDs that `.specstral/` defines: unit file and folder names,
// milestone rows, and backlog rows, in every worktree, in all refs, and in their history. An ID
// that only text names does not count (.specstral/architecture/cli.md ## CLI).
export function scanMaxIds(root: string): Map<string, number> {
  const max = new Map<string, number>();
  for (const id of definedIds(root, true, true)) {
    const [type = '', n = ''] = id.split('-');
    if (Number(n) > (max.get(type) ?? 0)) max.set(type, Number(n));
  }
  return max;
}

export function formatId(type: IdType, n: number): string {
  return `${type}-${String(n).padStart(3, '0')}`;
}

// The highest allocated ID per type, as JSON: {"B": 3, "Q": 12}.
function readHighWater(path: string): Record<string, number> {
  if (!existsSync(path)) return {};
  try {
    const data: unknown = JSON.parse(readFileSync(path, 'utf8'));
    return data !== null && typeof data === 'object' ? (data as Record<string, number>) : {};
  } catch {
    return {};
  }
}

// Allocates the next ID of a type and runs `create` with it, inside the lock.
// The high-water file covers IDs that are printed but not yet written (new B).
export function allocate<T>(root: string, type: IdType, create: (id: string) => T): T {
  const dir = commonDir(root);
  return withLock(dir, () => {
    const path = join(dir, HIGH_WATER_NAME);
    const high = readHighWater(path);
    const recorded = Number.isInteger(high[type]) ? (high[type] ?? 0) : 0;
    const next = Math.max(scanMaxIds(root).get(type) ?? 0, recorded) + 1;
    const result = create(formatId(type, next));
    writeFileSync(path, `${JSON.stringify({ ...high, [type]: next })}\n`);
    return result;
  });
}

function unitIdsInPath(path: string, ids: Set<string>): void {
  for (const segment of path.split('/')) {
    const parsed = parseUnitName(segment);
    if (parsed) ids.add(parsed.id);
  }
}

function walkNames(dir: string, base: string, ids: Set<string>): void {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    unitIdsInPath(relative(base, path), ids);
    if (statOf(path)?.isDirectory() && relative(base, path) !== '.local') walkNames(path, base, ids);
  }
}

// An initiative plan.md, relative to `.specstral/`.
const INITIATIVE_PLAN = /^initiatives\/I-\d{3,}-[a-z0-9-]+\/plan\.md$/;

function rowIds(path: string, text: string, ids: Set<string>): void {
  for (const row of milestoneRows(parseDoc(path, text), '')) ids.add(row.id);
}

// The contents of git blobs, from one `cat-file --batch` call.
function blobs(root: string, shas: string[]): string[] {
  if (shas.length === 0) return [];
  const out = gitBytes(root, ['cat-file', '--batch'], `${shas.join('\n')}\n`);
  const texts: string[] = [];
  for (let at = 0; at < out.length; ) {
    const eol = out.indexOf(0x0a, at);
    if (eol === -1) break;
    const [, type, size] = out.subarray(at, eol).toString('utf8').split(' ');
    if (type !== 'blob') {
      at = eol + 1;
      continue;
    }
    const end = eol + 1 + Number(size);
    texts.push(out.subarray(eol + 1, end).toString('utf8'));
    at = end + 1;
  }
  return texts;
}

const ROADMAP = 'roadmap.md';

// A backlog row of roadmap.md, in any section, outside HTML comments: the template comment holds a sample row.
const COMMENT = /<!--[\s\S]*?-->/g;
const BACKLOG_ROW = /^- (B-\d{3,}):/gm;

export function addRoadmapRowIds(text: string, ids: Set<string>): void {
  for (const match of text.replace(COMMENT, '').matchAll(BACKLOG_ROW)) ids.add(match[1] ?? '');
}

// The blobs of the files that define IDs as rows: initiative plan.md files and, with
// backlog, roadmap.md. Paths are relative to `.specstral/`.
interface RowFiles {
  backlog: boolean;
  plans: Set<string>;
  roadmaps: Set<string>;
}

function addRowFile(rel: string, sha: string, files: RowFiles): void {
  if (INITIATIVE_PLAN.test(rel)) files.plans.add(sha);
  else if (files.backlog && rel === ROADMAP) files.roadmaps.add(sha);
}

function readRowFiles(root: string, files: RowFiles, ids: Set<string>): void {
  for (const text of blobs(root, [...files.plans])) rowIds('plan.md', text, ids);
  for (const text of blobs(root, [...files.roadmaps])) addRoadmapRowIds(text, ids);
}

// The unit IDs of the paths, and the row IDs of each row file version, that any commit of
// the history of all refs changed under `.specstral/`: the retired IDs of removed rows, files,
// and folders (.specstral/architecture/cli.md ## CLI). A merge that alone adds a row is not
// seen here; the ref trees cover a merge at a ref tip.
function historyIds(root: string, files: RowFiles, ids: Set<string>): void {
  const log = git(root, [...NO_SIGNATURE, 'log', '--all', '--no-renames', '--raw', '--no-abbrev', '--format=', '--', '.specstral']);
  if (!log.ok) return;
  for (const line of log.stdout.split('\n')) {
    const [meta = '', path = ''] = line.split('\t');
    if (!meta.startsWith(':') || !path.startsWith('.specstral/')) continue;
    const rel = path.slice('.specstral/'.length);
    unitIdsInPath(rel, ids);
    for (const sha of meta.split(' ').slice(2, 4)) if (!/^0+$/.test(sha)) addRowFile(rel, sha, files);
  }
}

// The IDs that `.specstral/` defines: unit file and folder names (I, M, Q, R), milestone rows of
// initiative plan.md files (M), and, with backlog, the backlog rows of roadmap.md (B). In the
// given working tree, and, with git, in every worktree, in all refs, and in any commit of their
// history. An ID that only text names is not defined.
function definedIds(root: string, withGit: boolean, backlog: boolean): Set<string> {
  const ids = new Set<string>();
  const roots = withGit ? [root, ...worktrees(root)] : [root];
  for (const wt of roots) {
    const dir = join(wt, '.specstral');
    if (!existsSync(dir)) continue;
    walkNames(dir, dir, ids);
    const initiatives = join(dir, 'initiatives');
    for (const name of existsSync(initiatives) ? readdirSync(initiatives) : []) {
      const plan = join(initiatives, name, 'plan.md');
      if (INITIATIVE_PLAN.test(`initiatives/${name}/plan.md`) && existsSync(plan)) rowIds(plan, readFileSync(plan, 'utf8'), ids);
    }
    const roadmap = join(dir, ROADMAP);
    if (backlog && statOf(roadmap)?.isFile()) addRoadmapRowIds(readFileSync(roadmap, 'utf8'), ids);
  }
  if (!withGit) return ids;
  const files: RowFiles = { backlog, plans: new Set(), roadmaps: new Set() };
  for (const tree of refTrees(root)) {
    for (const line of gitLines(root, ['ls-tree', '-r', tree])) {
      const [meta = '', path = ''] = line.split('\t');
      unitIdsInPath(path, ids);
      const sha = meta.split(' ')[2];
      if (sha) addRowFile(path, sha, files);
    }
  }
  historyIds(root, files, ids);
  readRowFiles(root, files, ids);
  return ids;
}

// Unit IDs (I, M, Q, R) that exist as a file or folder under `.specstral/`, and the IDs of
// milestone rows in initiative plan.md files: in the given working tree, and, with git, in
// every worktree, in all refs, and in any commit of their history.
export function knownUnitIds(root: string, withGit: boolean): Set<string> {
  return definedIds(root, withGit, false);
}
