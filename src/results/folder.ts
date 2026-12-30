import { lstatSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync, type Stats } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { git } from '../git.ts';
import { holdLock } from '../ids.ts';
import { CliError, escapeControl, refuse } from '../issues.ts';

// The folder of the saved results of one unit (.specstral/architecture/review-results.md ## Files):
// how a write and a removal stay in the project, the lock, and the atomic write.

const PARENTS = ['.specstral', '.local', 'results'];
const LOCK = '.lock';
const LOCK_TIMEOUT_MS = 10_000;

export const resultsFolder = (id: string) => [...PARENTS, id].join('/');

function lstatOrNone(path: string): Stats | undefined {
  try {
    return lstatSync(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}

function makeFolder(name: string): void {
  try {
    mkdirSync(name);
  } catch (error) {
    // Another process can make it at the same time.
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
}

// The repairs name the results of the agents that do the work first: a new review does not bring their points back.
const REPAIR = 'saved results behind it can be lost. The user decides about a link: with their yes, bring each open point of the test-writer, implementer, and checker files behind it to the record, put a real folder in its place, then compare the steps of the review with ## Findings, or run the review again as its next step.';
const CHECKED = 'show the user each open point of the test-writer, implementer, and checker files there, bring only the ones that they confirm to the record';

// A folder on the way that is no real folder, or an entry of git at or in it; `path` names it from the
// project root. The `next` is for the session: `result add` gives its agent another one.
export class FolderRefusal extends CliError {
  path: string;

  constructor(path: string, what: string, next = REPAIR) {
    super(1, 'result-folder', `${path} ${what}.`, next);
    this.path = path;
  }
}

function realFolder(name: string, path: string): Stats {
  const folder = lstatSync(name);
  if (folder.isSymbolicLink()) throw new FolderRefusal(path, 'is a symlink');
  if (!folder.isDirectory()) throw new FolderRefusal(path, 'is no folder');
  return folder;
}

// Refuses a unit file (from the project root) that is a symlink, or that is behind one: it is outside the
// project then.
export function refuseLinkedFile(root: string, file: string): void {
  const names = file.split('/');
  for (const i of names.keys()) {
    const path = names.slice(0, i + 1).join('/');
    if (lstatOrNone(join(root, path))?.isSymbolicLink()) throw new FolderRefusal(path, 'is a symlink', 'the user decides about the link: with their yes, put the real folder or file in its place, then run the same command again.');
  }
}

// Git found no repo here only when no folder from the root up has a `.git`: git says the same about a repo
// that is damaged.
function inRepo(root: string): boolean {
  for (let dir = resolve(root); ; dir = dirname(dir)) {
    if (lstatOrNone(join(dir, '.git'))) return true;
    if (dir === dirname(dir)) return false;
  }
}

const ENTRY_KINDS: Record<string, string> = { 120000: 'link', 160000: 'submodule' };

// Refuses a results folder in which git tracks a file, or an entry of git at the place of the folder or of
// one above it (a link, a submodule, a file), also when it is not in the working tree now: a commit could
// publish a finding, and a tracked state comes from somebody else. A submodule is one entry at its own
// path, so the whole index is read. A file system can take `Results`, and macOS also a long s or the
// ligature of st, for `results`, so the names are compared in upper case, which maps all of these. A folder
// that is no git repo tracks nothing.
function refuseTracked(root: string, id: string): void {
  const folder = resultsFolder(id);
  const index = git(root, ['ls-files', '-s', '-z']);
  if (!index.ok) {
    if (!inRepo(root)) return;
    const [why = ''] = index.stderr.trim().split('\n');
    throw new FolderRefusal(folder, `cannot be checked for files that git tracks: git ls-files failed: ${escapeControl(why)}`, 'repair the git repo, so that git ls-files works in the project folder, then run the same command again.');
  }
  const names = [...PARENTS, id];
  const way = names.map((_, i) => names.slice(0, i + 1).join('/').toUpperCase());
  for (const entry of index.stdout.split('\0')) {
    // `<mode> <object> <stage>`, a tab, then the path.
    const path = entry.slice(entry.indexOf('\t') + 1);
    const upper = path.toUpperCase();
    if (way.includes(upper)) {
      const kind = ENTRY_KINDS[entry.slice(0, 6)] ?? 'file';
      throw new FolderRefusal(path, `is tracked by git as a ${kind}`, `the saved results behind it can be from somebody else. The user decides about this ${kind}: ${CHECKED}, then, with their yes, take it out of git with git rm --cached ${path}, put a real folder with no saved results in its place, then run the review again as its next step.`);
    }
    if (upper.startsWith(`${way.at(-1)}/`)) throw new FolderRefusal(escapeControl(path), 'is tracked by git', `these files can be from somebody else: ${CHECKED}, take them out of git with git rm -r --cached ${folder}, delete that folder, then run the review again as its next step.`);
  }
}

// Goes from the working directory into its folder `name`. Each step starts in the verified folder
// above, and the device and inode are compared after it, so that a folder that is swapped for a link
// at the same time leads nowhere either.
function enter(name: string, path: string): void {
  const folder = realFolder(name, path);
  process.chdir(name);
  const here = statSync('.');
  if (here.dev !== folder.dev || here.ino !== folder.ino) throw new FolderRefusal(path, 'changed during the command');
}

// Runs `use` with the working directory in the folder of these names below the root. A missing folder
// is made with `create`; without it, `use` does not run.
function inFolder<T>(root: string, names: string[], create: boolean, use: () => T): T | undefined {
  const back = process.cwd();
  process.chdir(root);
  try {
    for (const [i, name] of names.entries()) {
      if (!lstatOrNone(name)) {
        if (!create) return undefined;
        makeFolder(name);
      }
      enter(name, names.slice(0, i + 1).join('/'));
      if (create && i === PARENTS.length - 1) ignoreAll();
    }
    return use();
  } finally {
    process.chdir(back);
  }
}

// Writes a file of the working directory under a temporary name, then renames it: a link at its place
// is replaced, not followed, and a crash keeps the last good file. A name with a path would leave the
// folder.
export function writeWhole(name: string, text: string): void {
  if (!/^[\w.-]+$/.test(name)) throw new Error(`"${name}" is no plain file name of a saved result.`);
  const tmp = `.${name}.${process.pid}.tmp`;
  rmSync(tmp, { force: true });
  try {
    writeFileSync(tmp, text, { flag: 'wx' });
    renameSync(tmp, name);
  } catch (error) {
    rmSync(tmp, { force: true });
    throw error;
  }
}

function ignoreAll(): void {
  const name = '.gitignore';
  if (lstatOrNone(name)?.isFile() && readFileSync(name, 'utf8').trim() === '*') return;
  writeWhole(name, '*\n');
}

// Runs `use` in the results folder of the unit, which it makes when it is missing, under its lock. The
// working directory is that folder, so `use` names its files with no path.
export function inResultsFolder<T>(root: string, id: string, use: () => T): T {
  refuseForeign(root, id);
  const lock = `${resultsFolder(id)}/${LOCK}`;
  const held = () => refuse('result-lock', `the lock ${lock} is still held after ${LOCK_TIMEOUT_MS / 1000} s.`, 'run the same command again; when it fails again, return your full result and this error, and remove nothing. The session removes the lock, only when no agent of the unit runs.');
  return inFolder(root, [...PARENTS, id], true, () => holdLock(LOCK, use, held, LOCK_TIMEOUT_MS))!;
}

// Refuses a link on the way before a tracked file: the findings behind the link are the first question.
function refuseForeign(root: string, id: string): void {
  inFolder(root, [...PARENTS, id], false, () => undefined);
  refuseTracked(root, id);
}

// Runs `read` in the results folder of the unit, with no lock; undefined when the folder is missing. A
// link on the way and a tracked file are refused, so that no file of somebody else counts as a saved
// result.
export function readResultsFolder<T>(root: string, id: string, read: () => T): T | undefined {
  refuseForeign(root, id);
  return inFolder(root, [...PARENTS, id], false, read);
}

// Removes the results folder of the unit. Returns why it could not, or undefined when no folder is left.
export function removeResults(root: string, id: string): string | undefined {
  try {
    inFolder(root, PARENTS, false, () => {
      if (!lstatOrNone(id)) return;
      realFolder(id, resultsFolder(id));
      rmSync(id, { recursive: true });
    });
    return undefined;
  } catch (error) {
    return error instanceof CliError ? error.message : `${(error as NodeJS.ErrnoException).code ?? (error as Error).message}.`;
  }
}
