import { realpathSync } from 'node:fs';
import { basename, dirname, join, sep } from 'node:path';
import type { Workspace } from '../workspace.ts';
import { pathOf, program, splitArgs } from './shell.ts';
import type { Args, ArgSpec, Command, Word } from './shell.ts';

// The git commands of a Bash call, and the repo that each one works in: the base of the client
// rules (.specstral/architecture/tool-guard.md ## Client remote and ## Client git).

export interface GitCall {
  command: Command;
  options: Args['options']; // The options of git itself, before the subcommand.
  sub: string; // The subcommand, or '' for none.
  args: Word[]; // The words after it.
  folder: string | undefined; // Where git runs, after each `-C`; undefined when the text does not show it.
  repo: string | undefined; // The git dir of `--git-dir` or `GIT_DIR`, else the folder.
}

const GIT: ArgSpec = { short: 'Cc', long: ['git-dir', 'work-tree', 'namespace', 'config-env'] };

// The git call of a command, or undefined for another program.
export function gitCall(command: Command): GitCall | undefined {
  if (program(command.words) !== 'git') return undefined;
  const { options, operands: [sub, ...args] } = splitArgs(command.words.slice(1), GIT, true);
  let folder = command.folder;
  for (const { name, value } of options) if (name === 'C' && value) folder = pathOf(value, folder);
  const dir = options.findLast((o) => o.name === 'git-dir')?.value ?? command.assignments.findLast((a) => a.name === 'GIT_DIR')?.value;
  return { command, options, sub: sub?.text ?? '', args, folder, repo: dir ? pathOf(dir, folder) : folder };
}

// The path with its symlinks resolved; a part that does not exist stays as it is.
function real(path: string): string {
  try {
    return realpathSync.native(path);
  } catch {
    return dirname(path) === path ? path : join(real(dirname(path)), basename(path));
  }
}

// True for a path in the folder, not for the folder itself.
export const isBelow = (folder: string, path: string): boolean => real(path).startsWith(real(folder) + sep);

// True for the client folder and each path in it.
export const inClient = ({ dir }: Workspace, path: string): boolean => real(path) === real(dir) || isBelow(dir, path);
