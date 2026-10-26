import { existsSync, mkdirSync, readFileSync, readdirSync, rmdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { git, gitLines, worktrees, commonDir } from './git.ts';
import { refuse } from './issues.ts';
import { GLOBAL_ID, parseUnitName } from './project.ts';

// Global ID allocation (spec §8.4): a mkdir lock in the git common dir, and a scan
// of `.specstral/` (paths and contents) in every worktree and in all refs.

export type IdType = 'I' | 'M' | 'Q' | 'R' | 'B';

const LOCK_NAME = 'specstral-id.lock';

function sleep(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

export function withLock<T>(gitCommonDir: string, fn: () => T, timeoutMs = 10_000): T {
  const lock = join(gitCommonDir, LOCK_NAME);
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    try {
      mkdirSync(lock);
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      if (Date.now() >= deadline) {
        throw refuse('id-lock', `the ID lock ${lock} is still held after ${Math.round(timeoutMs / 1000)} s.`, `wait for the other specstral process, or remove ${lock} when no specstral process runs.`);
      }
      sleep(25 + Math.random() * 25);
    }
  }
  try {
    return fn();
  } finally {
    rmdirSync(lock);
  }
}

function collect(text: string, max: Map<string, number>): void {
  for (const match of text.matchAll(GLOBAL_ID)) {
    const type = match[1] ?? '';
    const n = Number(match[2]);
    if (n > (max.get(type) ?? 0)) max.set(type, n);
  }
}

function scanDir(dir: string, base: string, max: Map<string, number>): void {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (relative(base, path) === '.local') continue;
    collect(name, max);
    if (statSync(path).isDirectory()) scanDir(path, base, max);
    else collect(readFileSync(path, 'utf8'), max);
  }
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

function scanRefs(root: string, max: Map<string, number>): void {
  const blobs = new Set<string>();
  for (const tree of refTrees(root)) {
    for (const line of gitLines(root, ['ls-tree', '-r', tree])) {
      const [meta, path] = line.split('\t');
      if (!path || path.startsWith('.local/')) continue;
      collect(path, max);
      const [, type, sha] = (meta ?? '').split(' ');
      if (type === 'blob' && sha) blobs.add(sha);
    }
  }
  if (blobs.size === 0) return;
  collect(git(root, ['cat-file', '--batch'], [...blobs].join('\n') + '\n').stdout, max);
}

export function scanMaxIds(root: string): Map<string, number> {
  const max = new Map<string, number>();
  for (const wt of worktrees(root)) {
    const dir = join(wt, '.specstral');
    if (existsSync(dir)) scanDir(dir, dir, max);
  }
  scanRefs(root, max);
  return max;
}

export function formatId(type: IdType, n: number): string {
  return `${type}-${String(n).padStart(3, '0')}`;
}

// Allocates the next ID of a type and runs `create` with it, inside the lock.
export function allocate<T>(root: string, type: IdType, create: (id: string) => T): T {
  return withLock(commonDir(root), () => {
    const next = (scanMaxIds(root).get(type) ?? 0) + 1;
    return create(formatId(type, next));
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
    if (statSync(path).isDirectory() && relative(base, path) !== '.local') walkNames(path, base, ids);
  }
}

// Unit IDs (I, M, Q, R) that exist as a file or folder under `.specstral/` in the given
// working tree, and, with git, in every worktree and in all refs.
export function knownUnitIds(root: string, withGit: boolean): Set<string> {
  const ids = new Set<string>();
  const roots = withGit ? [root, ...worktrees(root)] : [root];
  for (const wt of roots) {
    const dir = join(wt, '.specstral');
    if (existsSync(dir)) walkNames(dir, dir, ids);
  }
  if (withGit) for (const tree of refTrees(root)) for (const path of gitLines(root, ['ls-tree', '-r', '--name-only', tree])) unitIdsInPath(path, ids);
  return ids;
}
