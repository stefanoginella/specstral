import { closeSync, constants, fstatSync, ftruncateSync, lstatSync, mkdirSync, openSync, readFileSync, statSync, writeSync, type Stats } from 'node:fs';
import { join } from 'node:path';
import { checklist } from '../commands/set.ts';
import { blockers } from '../commands/status.ts';
import { Project, findRoot, type Unit } from '../project.ts';

// The Stop hook of .specstral/architecture/cli.md ## Hooks. It continues the session while a `building` unit has open
// checklist items and no blocker, up to 3 times in a row. While the session has background work
// (a spawned agent, a background command, or a monitor), it allows the stop and does not count it:
// the work's end or event restarts the session. It fails open: any error or bad input allows the stop.

const MAX_CONTINUATIONS = 3;
// The counter file, in the project's own `.specstral/.local/` folder (Q-021 D-03).
const LOCAL = '.local';
const COUNTER = 'stop-hook.json';
// Opens without following a final link; where the platform has no O_NOFOLLOW (Windows), the lstat checks stand alone.
const NO_FOLLOW = constants.O_NOFOLLOW ?? 0;
// A stated blocker, in the `## Blockers` line format of .specstral/architecture/file-contracts.md ## Frontmatter and section contracts.
const BLOCKER = /^- (F-\d{2,}|Gate 3|Agent): \S/;

interface Input {
  session: string;
  cwd: string;
  active: boolean;
  // The session has background work: `background_tasks` lists at least one object entry.
  backgroundWork: boolean;
}

// The list holds only in-flight work, so any object entry (not an array) counts, whatever its type or status.
// An optional field: a bad shape counts as no background work, so the checklist rule applies.
function backgroundWork(tasks: unknown): boolean {
  if (!Array.isArray(tasks)) return false;
  return tasks.some((task: unknown) => typeof task === 'object' && task !== null && !Array.isArray(task));
}

function parseInput(raw: string, cwd: string): Input | undefined {
  const data: unknown = JSON.parse(raw);
  if (typeof data !== 'object' || data === null) return undefined;
  const { session_id: session, cwd: dir, stop_hook_active: active, background_tasks: tasks } = data as Record<string, unknown>;
  if (typeof session !== 'string' || typeof active !== 'boolean') return undefined;
  if (dir !== undefined && typeof dir !== 'string') return undefined;
  return { session, cwd: dir ?? cwd, active, backgroundWork: backgroundWork(tasks) };
}

// The continuations already made in this session. A new user prompt, a restart by a background task's end
// or event (stop_hook_active false), or another session counts as 0.
function count(fd: number, input: Input): number {
  if (!input.active) return 0;
  try {
    const saved = JSON.parse(readFileSync(fd, 'utf8')) as { session?: unknown; count?: unknown };
    return saved.session === input.session && typeof saved.count === 'number' ? saved.count : 0;
  } catch {
    return 0;
  }
}

// The block reason for a `building` milestone or quick with open items and no blocker.
function openWork(project: Project, unit: Unit): string | undefined {
  if ((unit.type !== 'M' && unit.type !== 'Q') || project.status(unit) !== 'building') return undefined;
  const open = checklist(project, unit).open.length;
  if (open === 0 || blockers(project, unit).some((line) => BLOCKER.test(line))) return undefined;
  return `${unit.id}: ${open} open checklist item${open === 1 ? '' : 's'}, no blocker. Continue, or write the blocker before you ask the user. When this session does not build ${unit.id}, end the turn.`;
}

function lstatOrNone(path: string): Stats | undefined {
  try {
    return lstatSync(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}

// Runs `use` with the counter file open, read and write, or returns undefined (the stop is allowed) when
// `.specstral` or its `.local` folder is no real folder, or the counter is no regular file of its own.
// No step follows a link, also in a race with a swap: mkdir never follows one, the process works from the
// verified folder itself (chdir, then the same device and inode as the lstat), and the open refuses a final link.
function withCounter<T>(specstral: string, use: (fd: number) => T): T | undefined {
  if (!lstatSync(specstral).isDirectory()) return undefined;
  const local = join(specstral, LOCAL);
  if (!lstatOrNone(local)) mkdirSync(local);
  const folder = lstatSync(local);
  if (!folder.isDirectory()) return undefined;
  const back = process.cwd();
  process.chdir(local);
  let fd: number | undefined;
  try {
    const here = statSync('.');
    if (here.dev !== folder.dev || here.ino !== folder.ino) return undefined;
    const file = lstatOrNone(COUNTER);
    if (file && !file.isFile()) return undefined;
    fd = openSync(COUNTER, constants.O_RDWR | constants.O_CREAT | constants.O_NONBLOCK | NO_FOLLOW, 0o644);
    const opened = fstatSync(fd);
    // A hard link would write to a file elsewhere too.
    if (!opened.isFile() || opened.nlink !== 1) return undefined;
    return use(fd);
  } finally {
    if (fd !== undefined) closeSync(fd);
    process.chdir(back);
  }
}

function decide(raw: string, cwd: string): string {
  const input = parseInput(raw, cwd);
  if (!input || input.backgroundWork) return '';
  const project = new Project(findRoot(input.cwd));
  const reason = project.units.map((unit) => openWork(project, unit)).find((r) => r !== undefined);
  if (reason === undefined) return '';
  const blocked = withCounter(project.dir, (fd) => {
    const done = count(fd, input);
    if (done >= MAX_CONTINUATIONS) return false;
    // The count is written before the block, so a failed write allows the stop.
    ftruncateSync(fd, 0);
    writeSync(fd, `${JSON.stringify({ session: input.session, count: done + 1 })}\n`, 0);
    return true;
  });
  return blocked === true ? JSON.stringify({ decision: 'block', reason }) : '';
}

// Reads the hook input from stdin. Returns the decision JSON, or '' to allow the stop.
export function runStopHook(cwd: string): string {
  try {
    return decide(readFileSync(0, 'utf8'), cwd);
  } catch {
    return '';
  }
}
