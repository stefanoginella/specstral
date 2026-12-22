import { clientRead, workspacePrefix } from '../workspace.ts';
import type { Workspace } from '../workspace.ts';
import { gitCall } from './client-git.ts';
import type { GitCall } from './client-git.ts';
import { inputFiles, toFile } from './secret-commands.ts';
import { has, pathOf, splitArgs } from './shell.ts';
import type { ArgSpec, Command } from './shell.ts';

// The rule of .specstral/architecture/tool-guard.md ## Client remote: no Bash command prints the
// remote URL of the client repo, which can hold a token.

// The filter of plugin/references/build-workspace.md: it cuts a URL to its <owner>/<repo>.
const SLUG_SCRIPT = String.raw`s#(\.git)?/*$##; s#^.*[:/]+([^/:]+/[^/:]+)$#\1#p`;

const CONFIG_FILE = /\/\.git\/config$/;
export const CONFIG: ArgSpec = { short: 'ft', long: ['file', 'blob', 'type', 'default', 'value', 'url', 'comment'] };
// The options with which `git config` reads another config, prints no value, or writes.
const CONFIG_OTHER = ['global', 'system', 'blob', 'name-only', 'add', 'replace-all', 'unset', 'unset-all', 'rename-section', 'remove-section', 'e', 'edit'];
const CONFIG_WRITES = ['set', 'unset', 'rename-section', 'remove-section', 'edit'];

// What a command reads: the URL alone, or lines that hold it.
type Read = 'url' | 'lines' | undefined;

// True when a `--get-regexp` pattern matches a `remote.*` key: one of origin, or of a remote that the
// pattern names. A pattern that JavaScript cannot read matches none.
function matchesRemote(pattern: string): boolean {
  const names = pattern.split(/\\.|[^\w-]+/).filter((name) => name !== '' && name.length <= 20).slice(0, 5);
  try {
    const regexp = new RegExp(pattern, 'i');
    return ['origin', ...names].some((name) => ['url', 'pushurl', 'fetch'].some((key) => regexp.test(`remote.${name}.${key}`)));
  } catch {
    return false;
  }
}

function configRead({ args }: GitCall): Read {
  const parsed = splitArgs(args, CONFIG);
  if (has(parsed, CONFIG_OTHER)) return undefined;
  const [first, second] = parsed.operands;
  if (has(parsed, ['l', 'list']) || first?.text === 'list') return 'lines';
  if (!first || CONFIG_WRITES.includes(first.text)) return undefined;
  const get = first.text === 'get';
  const key = get ? second : first;
  if (!key) return undefined;
  if (has(parsed, get ? ['regexp'] : ['get-regexp'])) return matchesRemote(key.text) ? 'lines' : undefined;
  // `git config <key> <value>` writes the key.
  if (!get && second && !has(parsed, ['get', 'get-all'])) return undefined;
  return /^remote\./i.test(key.text) ? 'url' : undefined;
}

function remoteRead(call: GitCall): Read {
  if (call.sub === 'config') return configRead(call);
  const args = splitArgs(call.args, {});
  if (call.sub === 'ls-remote') return has(args, ['get-url']) ? 'url' : undefined;
  if (call.sub !== 'remote') return undefined;
  const [action, name] = args.operands;
  if (action?.text === 'get-url') return 'url';
  // `git remote show` with no name lists only the names; `xargs` can give it one.
  const show = action?.text === 'show';
  return (show && (name || call.command.from)) || ((show || !action) && has(args, ['v', 'verbose'])) ? 'lines' : undefined;
}

// True when the output goes only to the filter that prints <owner>/<repo>.
function isCut({ pipe, part = 0, redirects }: Command): boolean {
  const next = pipe?.parts[part + 1];
  const words = next?.length === 1 ? next[0]!.words.map((w) => w.text) : [];
  return words.length === 3 && words[0] === 'sed' && words[1] === '-nE' && words[2] === SLUG_SCRIPT && redirects.every((r) => r.fd !== 1);
}

function readPaths(command: Command): Array<string | undefined> {
  const call = gitCall(command);
  const configs = (paths: Array<string | undefined>) => paths.filter((path) => path !== undefined && CONFIG_FILE.test(path));
  if (!call) return configs(inputFiles(command).map((word) => pathOf(word, command.folder)));
  const read = remoteRead(call);
  if (read === undefined || (read === 'url' && isCut(command))) return [];
  const file = call.sub === 'config' ? splitArgs(call.args, CONFIG).options.findLast((o) => o.name === 'f' || o.name === 'file') : undefined;
  return file ? configs([file.value && pathOf(file.value, call.folder)]) : [call.repo];
}

// The repo folder, git dir, or config file of each command that prints a remote URL, of any repo.
// It reads only the text, so a call with none needs no search for the project root.
export function remoteReads(commands: Command[]): string[] {
  return commands.filter((command) => !toFile(command)).flatMap(readPaths).filter((path) => path !== undefined);
}

export function remoteReason(client: Workspace): string {
  const command = `${clientRead(workspacePrefix(client))} config --get remote.<remote>.url | sed -nE '${SLUG_SCRIPT}'`;
  return `This command reads the remote URL of the client repo. The URL can hold a token, and no part of a token may reach the transcript. The \`remote\` fact of specstral workspace release <ID> names the remote and its <owner>/<repo>. This command prints only <owner>/<repo>: ${command}`;
}
