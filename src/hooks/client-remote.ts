import { clientRead, workspacePrefix } from '../workspace.ts';
import type { Workspace } from '../workspace.ts';
import { gitCall } from './client-git.ts';
import type { GitCall } from './client-git.ts';
import { inputFiles, isHidden } from './secret-commands.ts';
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

// The POSIX classes of a bracket expression, for a JavaScript one.
const CLASSES: Record<string, string> = {
  alnum: 'a-zA-Z0-9', alpha: 'a-zA-Z', blank: ' \\t', cntrl: '\\x00-\\x1f\\x7f', digit: '0-9', graph: '!-~', lower: 'a-z',
  print: ' -~', punct: '!-\\/:-@\\[-`{-~', space: '\\s', upper: 'A-Z', xdigit: '0-9a-fA-F',
};
// The parts of a POSIX pattern that JavaScript reads in another way: a word edge, an escape, a
// bracket expression, `{,n}`, and a `?` after `+`, `}`, or `(`.
const POSIX = /\[\[:[<>]:\]\]|\\[\s\S]|\[(\^?)(\]?(?:\[:\w+:\]|[^\]])*)\]|\{,|[+}(]\?/g;
const MAX_PATTERN = 1000;

// A pattern of `git config --get-regexp` as JavaScript reads it. Throws on one that it cannot read.
function posixRegExp(pattern: string): RegExp {
  if (pattern.length > MAX_PATTERN) throw new Error('long pattern');
  const source = pattern.replace(POSIX, (part: string, not: string | undefined, set: string | undefined) => {
    if (part.startsWith('[[:<') || part.startsWith('[[:>') || part === '\\<' || part === '\\>') return '\\b';
    if (part === '{,') return '{0,';
    if (part.startsWith('\\')) return part;
    if (set === undefined || /\[[.=]/.test(set)) throw new Error('unreadable pattern');
    return `[${not}${set.replace(/\[:(\w+):\]|[\\[\]]/g, (item, name: string | undefined) => (name === undefined ? `\\${item}` : (CLASSES[name] ?? '')))}]`;
  });
  return new RegExp(source, 'i');
}

// True when a `--get-regexp` pattern matches a `remote.*` key: one of origin, or of a remote that the
// pattern names. A pattern that the guard cannot read counts as a match.
function matchesRemote(pattern: string): boolean {
  const names = pattern.split(/\\.|[^\w-]+/).filter((name) => name !== '' && name.length <= 20).slice(0, 5);
  try {
    const regexp = posixRegExp(pattern);
    return ['origin', ...names].some((name) => ['url', 'pushurl', 'fetch'].some((key) => regexp.test(`remote.${name}.${key}`)));
  } catch {
    return true;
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
  const args = splitArgs(call.args, { short: 'o', long: ['upload-pack', 'sort', 'server-option'] });
  if (call.sub === 'var') return has(args, ['l']) ? 'lines' : undefined;
  // With no remote name, it prints the URL that it takes, to stderr.
  if (call.sub === 'ls-remote') return args.operands.length === 0 || has(args, ['get-url']) ? 'lines' : undefined;
  if (call.sub !== 'remote') return undefined;
  const [action, name] = args.operands;
  if (action?.text === 'get-url') return 'url';
  // `git remote show` with no name lists only the names; `xargs` can give it one.
  if (action?.text === 'show' || action?.text === 'prune') return name || call.command.from || has(args, ['v', 'verbose']) ? 'lines' : undefined;
  return !action && has(args, ['v', 'verbose']) ? 'lines' : undefined;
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
  return commands.filter((command) => !isHidden(command) || gitCall(command)?.sub === 'ls-remote').flatMap(readPaths).filter((path) => path !== undefined);
}

export function remoteReason(client: Workspace): string {
  const command = `${clientRead(workspacePrefix(client))} config --get remote.<remote>.url | sed -nE '${SLUG_SCRIPT}'`;
  return `This command reads the remote URL of the client repo. The URL can hold a token, and no part of a token may reach the transcript. The \`remote\` fact of specstral workspace release <ID> names the remote and its <owner>/<repo>. This command prints only <owner>/<repo>: ${command}`;
}
