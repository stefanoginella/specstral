import { lstatSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync, type Stats } from 'node:fs';
import { join } from 'node:path';
import { holdLock } from '../ids.ts';
import { CliError, refuse } from '../issues.ts';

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

// A folder on the way that is no real folder; `path` names it from the project root.
export class FolderRefusal extends CliError {
  path: string;

  constructor(path: string, what: string) {
    super(1, 'result-folder', `${path} ${what}.`, 'put a real folder in its place, then run the same command again.');
    this.path = path;
  }
}

function realFolder(name: string, path: string): Stats {
  const folder = lstatSync(name);
  if (folder.isSymbolicLink()) throw new FolderRefusal(path, 'is a symlink');
  if (!folder.isDirectory()) throw new FolderRefusal(path, 'is no folder');
  return folder;
}

// Refuses a project whose .specstral is a symlink: its unit files are outside the project too.
export function refuseLinkedProject(root: string): void {
  realFolder(join(root, PARENTS[0]!), PARENTS[0]!);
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
  const lock = `${resultsFolder(id)}/${LOCK}`;
  const held = () => refuse('result-lock', `the lock ${lock} is still held after ${LOCK_TIMEOUT_MS / 1000} s.`, `run the same command again; when no specstral process runs, remove ${lock} first.`);
  return inFolder(root, [...PARENTS, id], true, () => holdLock(LOCK, use, held, LOCK_TIMEOUT_MS))!;
}

// Runs `read` in the results folder of the unit, with no lock; undefined when the folder is missing. A
// link on the way is refused, so that no file from outside the project counts as a saved result.
export function readResultsFolder<T>(root: string, id: string, read: () => T): T | undefined {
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
