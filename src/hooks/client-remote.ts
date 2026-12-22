import { clientRead, workspacePrefix } from '../workspace.ts';
import type { Workspace } from '../workspace.ts';
import { gitCall } from './client-git.ts';
import type { GitCall } from './client-git.ts';
import { inputFiles, isHidden } from './secret-commands.ts';
import { has, pathOf, splitArgs } from './shell.ts';
import type { Args, ArgSpec, Command } from './shell.ts';

// The rule of .specstral/architecture/tool-guard.md ## Client remote: no Bash command prints the
// remote URL of the client repo, which can hold a token.

// The filter of plugin/references/build-workspace.md: it cuts a URL to its <owner>/<repo>.
const SLUG_SCRIPT = String.raw`s#(\.git)?/*$##; s#^.*[:/]+([^/:]+/[^/:]+)$#\1#p`;

const CONFIG_FILE = /\/\.git\/config$/;
export const CONFIG: ArgSpec = { short: 'ft', long: ['file', 'blob', 'type', 'default', 'value', 'url', 'comment'] };
// The options with which `git config` reads another config, prints no value, or removes a key.
const CONFIG_OTHER = ['global', 'system', 'blob', 'name-only', 'unset', 'unset-all', 'remove-section'];

// True when a key pattern can match a remote URL, by its text. No pattern of the call runs: a slow one
// would keep the hook busy past its time limit. One that starts with two letters, the first no `r`, and
// has no `|` outside a group matches only keys of another section (`^branch`); `url.*` can hold a URL too.
function findsRemote(pattern: string): boolean {
  if (/^\^(?!r|url)[a-z]{2}/i.test(pattern) && !pattern.replace(/\([^()]*\)/g, '').includes('|')) return false;
  return /remote|url|origin|upstream/i.test(pattern) || !/[a-z]/i.test(pattern);
}

function readsConfig(args: Args): boolean {
  if (has(args, CONFIG_OTHER)) return false;
  const [first, second] = args.operands;
  if (has(args, ['l', 'list']) || first?.text === 'list') return true;
  const get = first?.text === 'get';
  const key = get ? second : first;
  if (!key) return false;
  if (has(args, get ? ['regexp'] : ['get-regexp'])) return findsRemote(key.text);
  // `git config <key> <value>` writes the key.
  if (!get && second && !has(args, ['get', 'get-all'])) return false;
  return /^remote\./i.test(key.text);
}

// True for a git command that prints the remote URL.
function readsRemote(call: GitCall): boolean {
  if (call.sub === 'config') return readsConfig(splitArgs(call.args, CONFIG));
  const args = splitArgs(call.args, { short: 'o', long: ['upload-pack', 'sort', 'server-option'] });
  if (call.sub === 'var') return has(args, ['l']);
  // With no remote name, it prints the URL that it takes, to stderr.
  if (call.sub === 'ls-remote') return args.operands.length === 0 || has(args, ['get-url']);
  if (call.sub !== 'remote') return false;
  const [action, name] = args.operands;
  if (action?.text === 'get-url') return true;
  // `git remote show` with no name lists only the names.
  const named = (action?.text === 'show' || action?.text === 'prune') && name !== undefined;
  return named || ((!action || action.text === 'show') && has(args, ['v', 'verbose']));
}

// True for the read of one key whose output goes only to the filter that prints <owner>/<repo>.
function isCut({ sub, args, command: { pipe, part = 0, redirects } }: GitCall): boolean {
  if (sub !== 'config' || !has(splitArgs(args, CONFIG), ['get'])) return false;
  const next = pipe?.parts[part + 1];
  const words = next?.length === 1 ? next[0]!.words.map((w) => w.text) : [];
  return words.length === 3 && words[0] === 'sed' && words[1] === '-nE' && words[2] === SLUG_SCRIPT && redirects.every((r) => r.fd !== 1);
}

function readPaths(command: Command): Array<string | undefined> {
  const call = gitCall(command);
  const configs = (paths: Array<string | undefined>) => paths.filter((path) => path !== undefined && CONFIG_FILE.test(path));
  if (!call) return configs(inputFiles(command).map((word) => pathOf(word, command.folder)));
  if (!readsRemote(call) || isCut(call)) return [];
  const file = call.sub === 'config' ? splitArgs(call.args, CONFIG).options.findLast((o) => o.name === 'f' || o.name === 'file') : undefined;
  return file ? configs([file.value && pathOf(file.value, call.folder)]) : [call.repo];
}

// The repo folder, git dir, or config file of each command that prints a remote URL, of any repo.
export function remoteReads(commands: Command[]): string[] {
  return commands.filter((command) => !isHidden(command) || gitCall(command)?.sub === 'ls-remote').flatMap(readPaths).filter((path) => path !== undefined);
}

export function remoteReason(client: Workspace): string {
  const get = `${clientRead(workspacePrefix(client))} config --get`;
  return `This command prints the remote URL of the client repo, which can hold a token, and no part of a token may reach the transcript. The \`remote\` fact of specstral workspace release <ID> names the remote and its <owner>/<repo>. With no unit ID, run these from the project root. The name of the remote: ${get} branch.<branch>.remote. Its <owner>/<repo>: ${get} remote.<remote>.url | sed -nE '${SLUG_SCRIPT}'. For another key: ${get} <key>`;
}
