import { clientRead, clientWrite, isClient, quoted, workspacePrefix } from '../workspace.ts';
import type { Workspace } from '../workspace.ts';
import { gitCall, inClient } from './client-git.ts';
import type { GitCall } from './client-git.ts';
import { CONFIG } from './client-remote.ts';
import { GIT_GREP, GIT_LOG } from './secret-commands.ts';
import { has, splitArgs } from './shell.ts';
import type { Args, Command, Word } from './shell.ts';

// The rule of .specstral/architecture/tool-guard.md ## Client git: git runs in the client repo only
// in the read form or the write form, and the shell of the session never moves into its folder.

// The `-c` settings of a form, from the one text of the form.
const settingsOf = (form: string): string[][] => [...form.matchAll(/ -c (\S+?)=(\S+)/g)].map(([, key = '', value = '']) => [key, value]);
const READ_SETTINGS = settingsOf(clientRead(''));
const WRITE_SETTINGS = settingsOf(clientWrite(''));

const WRITES = ['switch', 'add', 'commit', 'push', 'fetch', 'merge', 'tag', 'merge-tree', 'commit-tree', 'restore'];
const LS_FILES = ['c', 'cached', 'o', 'others', 'exclude-standard', 'z'];

// The value that git takes for a setting: the last one wins, and a key has no case.
function setting({ options }: GitCall, key: string): string | undefined {
  let found: string | undefined;
  for (const { name, value } of options) {
    if (!value || (name !== 'c' && name !== 'config-env')) continue;
    const [given = '', ...rest] = value.text.split('=');
    if (given.toLowerCase() === key.toLowerCase()) found = name === 'c' ? rest.join('=') : undefined;
  }
  return found;
}

// True when the option is given, and none of its opposites comes after it.
const holds = ({ options }: Pick<Args, 'options'>, name: string, opposites: string[] = []) => options.findLast((o) => o.name === name || opposites.includes(o.name))?.name === name;

const only = ({ options }: Args, names: string[]) => options.every((o) => names.includes(o.name));

const isRange = ({ text }: Word) => (text !== '..' && /(?:^|[^/])\.{2,3}(?!\/)/.test(text)) || text.endsWith('^!');
// A pathspec with no `--` before it, by its look: the guard does not look for the file.
const isPath = ({ text }: Word) => /^:|^\.\.?(?:\/|$)|[*?]|\/$|^[^:]*\.(?!x$)[a-z]\w*$/i.test(text);

// True for a diff of commits or of the index, which reads no file of the working tree. An expansion
// can hold a range, so it counts as one.
function noWorkTree(args: Word[]): boolean {
  if (has(splitArgs(args, GIT_LOG), ['cached', 'staged'])) return true;
  const end = args.findIndex((w) => w.text === '--');
  const { options, operands } = splitArgs(end === -1 ? args : args.slice(0, end), GIT_LOG);
  if (options.some((o) => o.name === 'no-index')) return false;
  return operands.some((w) => w.dynamic || isRange(w)) || (end === -1 ? operands.filter((w) => !isPath(w)) : operands).length > 1;
}

// True for a `git grep` that runs a textconv program or the pager of the git config. git takes the
// start of a long name too.
function grepRuns(args: Word[]): boolean {
  const { options } = splitArgs(args, GIT_GREP);
  const textconv = options.findLast((o) => /^(?:no-)?textc/.test(o.name))?.name;
  return textconv?.startsWith('textc') || options.some((o) => /^(?:O$|op)/.test(o.name));
}

// True for a `%G` format, which runs the signature program of the git config; `%%` is a plain `%`.
const showsSignature = ({ options }: Args) => options.some(({ name, value }) => (name === 'format' || name === 'pretty') && /%[-+ ]?G/.test(value?.text.replaceAll('%%', '') ?? ''));

function isRead(call: GitCall): boolean {
  const { sub, args } = call;
  if (!holds(call, 'no-optional-locks') || !READ_SETTINGS.every(([key = '', value]) => setting(call, key) === value)) return false;
  if (sub === 'grep') return !grepRuns(args);
  if (sub === 'rev-parse' || sub === 'merge-base') return true;
  if (sub === 'config') {
    const parsed = splitArgs(args, CONFIG);
    return has(parsed, ['get']) && parsed.operands.length === 1;
  }
  if (sub === 'log' || sub === 'show' || sub === 'diff') {
    const parsed = splitArgs(args, GIT_LOG);
    const safe = setting(call, 'log.showSignature') === 'false' && !holds(parsed, 'show-signature', ['no-show-signature']) && !showsSignature(parsed);
    return safe && holds(parsed, 'no-textconv', ['textconv']) && holds(parsed, 'no-ext-diff', ['ext-diff']) && (sub !== 'diff' || noWorkTree(args));
  }
  const parsed = splitArgs(args, {});
  if (sub === 'ls-files') return only(parsed, LS_FILES);
  if (sub === 'symbolic-ref') return parsed.operands.length === 1 && only(parsed, ['q', 'quiet', 'short']);
  return sub === 'cat-file' && parsed.operands.length === 0 && parsed.options.length > 0 && only(parsed, ['batch']);
}

function isWrite(call: GitCall): boolean {
  const { sub, args } = call;
  if (!holds(call, 'no-pager', ['p', 'paginate']) || !WRITE_SETTINGS.every(([key = '', value]) => setting(call, key) === value)) return false;
  if (sub === 'worktree') return args[0]?.text === 'add' || args[0]?.text === 'remove';
  // `--recurse-submodules` undoes the settings of the form.
  const recurse = splitArgs(args, { short: 'mF', long: ['message', 'file'] }).options.findLast((o) => /^(?:no-)?recurse-submodules$/.test(o.name));
  return WRITES.includes(sub) && (recurse?.name !== 'recurse-submodules' || /^(?:no|false)$/.test(recurse.value?.text ?? ''));
}

// True for `git -C '<path>'` with the workspace path, in one of the two forms.
function inForm(client: Workspace, call: GitCall): boolean {
  const { options, folder, repo } = call;
  return options.some((o) => o.name === 'C') && folder !== undefined && repo === folder && isClient(client, folder) && (isRead(call) || isWrite(call));
}

// The git call of a command that runs in a known repo; `git --version` runs in none.
function repoCall(command: Command): GitCall | undefined {
  const call = gitCall(command);
  return call && call.sub !== '' && call.repo !== undefined ? call : undefined;
}

// The folder to which a `cd` moves the shell itself.
const movesTo = ({ subshell, target }: Command) => (subshell ? undefined : target);

// True when a command can break the rule, by the text alone: only such a call needs the project.
export function mayUseClient(commands: Command[]): boolean {
  return commands.some((command) => movesTo(command) !== undefined || repoCall(command) !== undefined);
}

function gitReason(client: Workspace, sub: string): string {
  const path = workspacePrefix(client);
  const status = sub === 'status' ? ' In place of git status: specstral status shows the client branch and the number of its changed files.' : '';
  return `Git runs in the client repo only in one of two forms, because a hook or a program of the client's git config can run in another one. Both run from the project root. A read: ${clientRead(path)} <command>, with grep, ls-files (only -c, -o, --exclude-standard, -z), rev-parse, merge-base, config --get <key>, symbolic-ref [--quiet] [--short] <ref>, or cat-file --batch. For log, show, and a diff of two commits or of --cached, add -c log.showSignature=false to these options, and --no-textconv --no-ext-diff after the command. No read takes an option that runs a program of the git config: grep --textconv or -O, --show-signature, or a %G format. A write: ${clientWrite(path)} <command>, with ${WRITES.join(', ')}, worktree add, or worktree remove.${status}`;
}

function moveReason(client: Workspace): string {
  return `This cd moves the shell into the client folder, and the next commands would run there. Run a client command in a subshell from the project root: (cd ${quoted(workspacePrefix(client))} && <command>). Git takes -C ${quoted(workspacePrefix(client))} in place of a cd.`;
}

// The reason to deny the commands of a Bash call, or undefined when each one keeps the rule.
export function clientGitReason(client: Workspace, commands: Command[]): string | undefined {
  const broken = commands.map(repoCall).find((call) => call?.repo !== undefined && inClient(client, call.repo) && !inForm(client, call));
  if (broken) return gitReason(client, broken.sub);
  const moved = commands.map(movesTo).some((folder) => folder !== undefined && inClient(client, folder));
  return moved ? moveReason(client) : undefined;
}
