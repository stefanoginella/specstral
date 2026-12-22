import { gitCall } from './client-git.ts';
import type { GitCall } from './client-git.ts';
import { DUMP_REASON, NAMES_SCRIPT, braceWords, isSecretPath, namesSecret, secretReason } from './secrets.ts';
import { XARGS, has, program, splitArgs } from './shell.ts';
import type { Args, ArgSpec, Command, Pipe, Redirect, Scope, Word } from './shell.ts';

// The Bash rules of .specstral/architecture/tool-guard.md ## Secrets: a command that prints a part
// of a secret file, or the environment. One question decides: does the call print it?

interface Tool extends ArgSpec {
  first?: boolean; // The first operand is a pattern or a script, no file,
  given?: string[]; // unless one of these options gives it.
  none?: boolean; // The tool reads only its stdin.
  quiet?: string[]; // The options with which it prints no part of a line.
  inputs?: string[]; // The options whose value is a glob of input files,
  files?: string[]; // or the path of one.
  runs?: boolean; // The first operand is a command: the options end there.
}

const GREP: Tool = {
  short: 'efABCmdD',
  long: ['regexp', 'file', 'include', 'exclude', 'exclude-from', 'exclude-dir', 'max-count', 'after-context', 'before-context', 'context', 'label', 'binary-files', 'directories', 'devices'],
  counts: ['A', 'B', 'C', 'after-context', 'before-context', 'context'],
  first: true,
  given: ['e', 'f', 'regexp', 'file'],
  quiet: ['q', 'c', 'l', 'L', 'quiet', 'silent', 'count', 'files-with-matches', 'files-without-match'],
  inputs: ['include'],
};
const RG: Tool = {
  short: 'efgtTABCmjMrEd',
  long: ['regexp', 'file', 'glob', 'iglob', 'type', 'type-not', 'after-context', 'before-context', 'context', 'max-count', 'threads', 'max-columns', 'replace', 'encoding', 'max-depth', 'sort', 'sortr', 'ignore-file', 'pre', 'pre-glob', 'color', 'colors', 'engine'],
  first: true,
  given: ['e', 'f', 'regexp', 'file', 'files'],
  quiet: ['q', 'c', 'l', 'quiet', 'count', 'count-matches', 'files', 'files-with-matches', 'files-without-match'],
  inputs: ['g', 'glob', 'iglob'],
};
const SED: Tool = { short: 'efl', long: ['expression', 'file', 'line-length'], counts: ['l'], first: true, given: ['e', 'f', 'expression', 'file'], quiet: ['i', 'I', 'in-place'] };
const AWK: Tool = { short: 'Fvf', long: ['field-separator', 'assign', 'file'], first: true, given: ['f', 'file'] };
const JQ: Tool = { short: 'fL', long: ['from-file', 'indent'], pairs: ['arg', 'argjson', 'slurpfile', 'rawfile'], first: true, given: ['f', 'from-file'], files: ['slurpfile', 'rawfile'] };
const YQ: Tool = { short: 'poI', long: ['input-format', 'output-format', 'indent', 'from-file'], first: true, given: ['from-file'], quiet: ['i', 'inplace', 'in-place'] };
const DIFF: Tool = { short: 'xXIUC', long: ['exclude', 'exclude-from', 'ignore-matching-lines', 'label'], quiet: ['q', 'brief'] };

const PLAIN = 'cat tac nl head tail less more bat batcat strings xxd od hexdump hd base64 base32 cut uniq comm paste join fold fmt column rev expand unexpand pr zcat gcat gtac ghead gtail gcut guniq gbase64';
const TOOLS = new Map<string, Tool>([
  ...PLAIN.split(' ').map((name): [string, Tool] => [name, {}]),
  ...['grep', 'egrep', 'fgrep', 'zgrep', 'ggrep', 'ag', 'ack'].map((name): [string, Tool] => [name, GREP]),
  ...['awk', 'gawk', 'mawk', 'nawk'].map((name): [string, Tool] => [name, AWK]),
  ...['diff', 'gdiff', 'sdiff', 'colordiff'].map((name): [string, Tool] => [name, DIFF]),
  ...['sort', 'gsort'].map((name): [string, Tool] => [name, { short: 'oktST', long: ['output', 'key', 'field-separator'], quiet: ['o', 'output'] }]),
  ...['sed', 'gsed'].map((name): [string, Tool] => [name, SED]),
  ...['jq', 'gojq'].map((name): [string, Tool] => [name, JQ]),
  ['rg', RG],
  ['yq', YQ],
  ['tr', { none: true }],
  ['xargs', { ...XARGS, none: true, files: ['a', 'arg-file'], runs: true }],
]);

// The interpreters of an inline script: `code` holds the options before the script.
interface Interpreter extends ArgSpec {
  code: string[];
}
const JS: Interpreter = { short: 'rC', long: ['require', 'import', 'loader', 'env-file', 'env-file-if-exists', 'input-type', 'conditions'], code: ['e', 'p', 'eval', 'print'] };
const INTERPRETERS = new Map<string, Interpreter>([
  ...['node', 'nodejs', 'bun', 'tsx', 'ts-node'].map((name): [string, Interpreter] => [name, JS]),
  ['python', { short: 'WXm', code: ['c'] }],
  ['ruby', { short: 'rICE', attached: 'K', code: ['e'] }],
  ['perl', { short: 'MmI', code: ['e', 'E'] }],
  ['php', { short: 'dc', code: ['r'] }],
  ['lua', { short: 'l', code: ['e'] }],
  ['osascript', { short: 'l', code: ['e'] }],
]);

const NAMES_STDIN = NAMES_SCRIPT.replace('process.argv[1]', '0');

function first<T>(items: T[], find: (item: T) => string | undefined): string | undefined {
  for (const item of items) {
    const found = find(item);
    if (found !== undefined) return found;
  }
  return undefined;
}

// The secret file that a word names as a path.
function pathIn(word: Word, folder = '/'): string | undefined {
  return (word.brace ? braceWords(word.text) : [word.text]).find((path) => isSecretPath(folder, path));
}

// The same for a glob that the program reads; a `!` glob excludes its files.
function globIn({ text }: Word): string | undefined {
  return text.startsWith('!') ? undefined : braceWords(text).find(namesSecret);
}

// The same for a git argument: a pathspec that is no exclude, or `<rev>:<path>`.
function gitPathIn(word: Word): string | undefined {
  if (/^:(?:[!^]|\([^)]*exclude)/.test(word.text)) return undefined;
  const path = word.text.replace(/^:(?:\([^)]*\)|\/|\d:)?/, '');
  const text = path.slice(path.indexOf(':') + 1);
  return (word.brace ? braceWords(text) : [text]).find(namesSecret);
}

// The same for a plain text, such as a heredoc body or a line that `echo` prints.
function textIn(text: string): string | undefined {
  return text.split(/\s+/).map((part) => part.slice(part.indexOf(':') + 1)).find(namesSecret);
}

// A name in the text of a script counts at the start of a string or after a blank in one, so
// `process.env`, `config().env`, and `event.key` are no files.
function scriptIn(code: string): string | undefined {
  for (const { 0: text, index } of code.matchAll(/[\w.~/*?${}@+-]+/g)) {
    const before = code[index - 1] ?? '\n';
    if (!/["'` \t=,:<]/.test(before) || !namesSecret(text)) continue;
    if (/\.(?:pem|key)$/.test(text) && !/["'`]/.test(before)) continue;
    // A blank before it that starts the line: a chained member, as in `z\n  .env()`.
    if (/[ \t]/.test(before) && /(?:^|\n)[ \t]*$/.test(code.slice(Math.max(0, index - 80), index))) continue;
    return text;
  }
  return undefined;
}

// The descriptor of the scope around that a descriptor writes to, or 'file'. The last redirect wins,
// and a copy (`2>&1`) takes the state before it.
function sink(redirects: Redirect[], fd: number): number | 'file' {
  for (let i = redirects.length - 1; i >= 0; i--) {
    const { fd: from, op, target } = redirects[i]!;
    if (from !== fd || op.startsWith('<')) continue;
    const copy = op === '>&' ? target.text : /^\/dev\/(?:fd\/(\d+)|stdout|stderr)$/.exec(target.text)?.[1] ?? { '/dev/stdout': '1', '/dev/stderr': '2' }[target.text];
    if (copy === undefined) {
      // A terminal, or a program that gets the output.
      if (target.text === '/dev/tty' || target.text === '$()') return -1;
      return 'file';
    }
    if (!/^\d+$/.test(copy)) return 'file';
    fd = Number(copy);
  }
  return fd;
}

// True when the output of the command goes to a file.
export function toFile(command: Command): boolean {
  let fd = sink(command.redirects, 1);
  for (let scope: Scope | undefined = command.scope; scope && fd !== 'file'; scope = scope.parent) fd = sink(scope.redirects, fd);
  return fd === 'file';
}

const isScript = ({ words }: Command, count: number, script: string) => words.length === count && words[0]?.text === 'node' && words[1]?.text === '-e' && words[2]?.text === script;

// The names command, or a command whose output goes to its stdin form.
function isNames(command: Command): boolean {
  if (isScript(command, 4, NAMES_SCRIPT)) return true;
  const next = command.pipe?.parts[command.part! + 1];
  return next?.length === 1 && isScript(next[0]!, 3, NAMES_STDIN) && command.redirects.every((r) => r.fd !== 1);
}

// The files that a `find` gives: its start paths and its name tests, without a negated or pruned one.
function foundIn({ words, folder }: Command): string | undefined {
  const found: string[] = [];
  const groups: Array<{ count: number; not: boolean }> = [];
  let not = false;
  let starts = true;
  for (let i = 1; i < words.length; i++) {
    const { text } = words[i]!;
    const count = found.length;
    if (/^-(?:exec|ok)(?:dir)?$/.test(text)) while (i < words.length && words[i]!.text !== ';' && words[i]!.text !== '+') i++;
    if (/^[-(!]/.test(text)) starts = false;
    if (text === '!' || text === '-not') {
      not = !not;
      continue;
    }
    if (text === '(') groups.push({ count, not });
    let from = count;
    if (starts || /^-i?(?:name|path|wholename)$/.test(text)) {
      const word = starts ? words[i] : words[++i];
      const file = word && !not ? (starts ? pathIn(word, folder) : globIn(word)) : undefined;
      if (file !== undefined) found.push(file);
    } else if (text === ')') {
      const group = groups.pop();
      from = group?.count ?? count;
      if (group?.not) found.length = from;
    }
    if (words[i + 1]?.text === '-prune') found.length = from;
    not = false;
  }
  return found[0];
}

// The secret file that the output of a command in a pipe can name.
function listedIn(command: Command): string | undefined {
  const { words, redirects, part } = command;
  const name = program(words);
  if (name === 'find') return foundIn(command);
  const tool = TOOLS.get(name);
  const body = first(redirects, (r) => (r.body === undefined ? undefined : textIn(r.body)));
  if (body !== undefined) return body;
  if (tool === GREP || tool === RG) {
    const args = splitArgs(words.slice(1), tool);
    const files = inputsOf(tool, args);
    if (files.length > 0 || part === 0) return first(files, (w) => pathIn(w, command.folder)) ?? globsOf(tool, args);
    // A filter of the names before it: its pattern keeps or drops them.
    if (has(args, ['v', 'invert-match'])) return undefined;
    const pattern = args.options.find((o) => o.name === 'e' || o.name === 'regexp')?.value ?? args.operands[0];
    return pattern?.text.replace(/[\\^$()]/g, '').split('|').find(namesSecret);
  }
  if (tool?.first || tool?.none) return undefined;
  return first(words.slice(1), ({ text }) => (/^(?:-|:?!|:\^|:\()/.test(text) ? undefined : textIn(text)));
}

const argsOf = (tool: Tool, words: Word[]) => splitArgs(words.slice(1), tool, tool.runs);

// The operands and the option values of a tool that are input files.
function inputsOf(tool: Tool, args: Args): Word[] {
  const files = args.options.flatMap(({ name, value }) => (value && tool.files?.includes(name) ? [value] : []));
  return [...files, ...operandsOf(tool, args)];
}

function operandsOf(tool: Tool, args: Args): Word[] {
  if (tool.none) return [];
  if (!tool.first || has(args, tool.given)) return args.operands;
  // `yq eval <expression> <file>`.
  const skip = tool === YQ && /^(?:e|ea|eval|eval-all)$/.test(args.operands[0]?.text ?? '') ? 2 : 1;
  return args.operands.slice(skip);
}

const globsOf = (tool: Tool, { options }: Args) => first(options, ({ name, value }) => (value && tool.inputs?.includes(name) ? globIn(value) : undefined));

// The secret file in the names that `xargs` or `find` gives to its command. The result of each pipe
// and `find` is kept, so a long pipe is read once.
class Names {
  private readonly finds = new Map<Command, string | undefined>();
  private readonly pipes = new Map<Pipe, { part: number; file: string } | undefined>();

  given({ from }: Command): string | undefined {
    if (!from) return undefined;
    if (program(from.words) === 'find') {
      if (!this.finds.has(from)) this.finds.set(from, foundIn(from));
      return this.finds.get(from) ?? this.given(from);
    }
    return first(from.redirects, (r) => (r.body === undefined ? undefined : textIn(r.body))) ?? this.piped(from);
  }

  // The secret file that the parts of the pipe before the command name.
  piped({ pipe, part = 0 }: Command): string | undefined {
    if (!pipe) return undefined;
    if (!this.pipes.has(pipe)) this.pipes.set(pipe, this.search(pipe));
    const found = this.pipes.get(pipe);
    return found && found.part < part ? found.file : undefined;
  }

  private search({ parts }: Pipe): { part: number; file: string } | undefined {
    for (const [part, commands] of parts.entries()) {
      const file = first(commands, listedIn);
      if (file !== undefined) return { part, file };
    }
    return undefined;
  }
}

const stdinFile = ({ redirects, folder }: Command) => first(redirects, ({ op, target }) => (op === '<' || op === '<>' ? pathIn(target, folder) : undefined));

function toolFile(tool: Tool, command: Command, names: Names): string | undefined {
  const args = argsOf(tool, command.words);
  if (has(args, tool.quiet)) return undefined;
  return first(inputsOf(tool, args), (w) => pathIn(w, command.folder)) ?? globsOf(tool, args) ?? stdinFile(command) ?? names.given(command);
}

// The input files of a read or line tool that prints a part of them, also through `<`.
export function inputFiles({ words, redirects }: Command): Word[] {
  const tool = TOOLS.get(program(words));
  if (!tool && words.length > 0) return [];
  const args = argsOf(tool ?? {}, words);
  if (has(args, tool?.quiet)) return [];
  return [...inputsOf(tool ?? {}, args), ...redirects.filter(({ op }) => op === '<' || op === '<>').map((r) => r.target)];
}

// The scripts in the text of an interpreter call, and the files that it gives them.
function inlineOf(spec: Interpreter, command: Command): { args: Args; scripts: string[]; files: Word[] } | undefined {
  const args = splitArgs(command.words.slice(1), spec, true);
  const { operands } = args;
  if (has(args, spec.code)) {
    const isCode = (i: number) => i === 0 || spec.code.includes(operands[i - 1]!.text.replace(/^--?/, ''));
    return { args, scripts: operands.filter((_, i) => isCode(i)).map((w) => w.text), files: operands.filter((w, i) => !isCode(i) && !w.text.startsWith('-')) };
  }
  // The script of a heredoc: `python3 - <<EOF`.
  const body = command.redirects.findLast((r) => r.body !== undefined)?.body;
  if (body === undefined || (operands[0] && operands[0].text !== '-')) return undefined;
  return { args, scripts: [body], files: operands.slice(1) };
}

function inlineFile(spec: Interpreter, command: Command, names: Names): string | undefined {
  const inline = inlineOf(spec, command);
  // `perl -i` prints to the file.
  if (!inline || has(inline.args, ['i'])) return undefined;
  return first(inline.scripts, scriptIn) ?? first(inline.files, (w) => pathIn(w, command.folder)) ?? stdinFile(command) ?? names.given(command);
}

export const GIT_LOG: ArgSpec = { short: 'SGnLO', long: ['grep', 'author', 'committer', 'since', 'until', 'after', 'before'] };
export const GIT_GREP: Tool = { ...GREP, short: 'efABCm', attached: 'O', inputs: [], quiet: [...GREP.quiet!, 'name-only'] };
// A patch option prints the lines also with an option that gives only a summary.
const PATCH = ['p', 'u', 'patch', 'patch-with-stat', 'patch-with-raw', 'U', 'unified', 'L', 'c', 'cc'];
const SUMMARY = ['s', 'no-patch', 'quiet', 'stat', 'shortstat', 'numstat', 'dirstat', 'summary', 'compact-summary', 'name-only', 'name-status', 'raw'];

function gitFile({ command, sub, args: rest }: GitCall, names: Names): string | undefined {
  const file = (args: Args) => first(args.operands, gitPathIn);
  if (sub === 'show' || sub === 'diff' || sub === 'log') {
    const args = splitArgs(rest, GIT_LOG);
    const patch = has(args, PATCH) || (sub !== 'log' && !has(args, SUMMARY));
    // `show <rev>:<path>` prints the file with each option.
    if (!patch) return sub === 'show' ? first(args.operands.filter((w) => /^[^:]+:|^:\d:/.test(w.text)), gitPathIn) : undefined;
    return file(args) ?? first(args.options, ({ name, value }) => (name === 'L' && value ? gitPathIn(value) : undefined));
  }
  if (sub === 'blame' || sub === 'annotate') return file(splitArgs(rest, { short: 'LS', attached: 'CM' }));
  if (sub === 'grep') {
    const args = splitArgs(rest, GIT_GREP);
    return has(args, GIT_GREP.quiet) ? undefined : first(inputsOf(GIT_GREP, args), gitPathIn);
  }
  if (sub === 'cat-file') {
    const args = splitArgs(rest, {});
    if (has(args, ['t', 's', 'e', 'batch-check'])) return undefined;
    if (!has(args, ['batch', 'batch-command'])) return file(args);
    return first(command.redirects, (r) => (r.body === undefined ? undefined : textIn(r.body))) ?? names.piped(command);
  }
  return undefined;
}

// True for a command that prints the whole environment.
function isDump({ words, from }: Command): boolean {
  const name = program(words);
  if (name === 'set') return words.length === 1;
  // `xargs` and `find` give the command its arguments.
  if (from) return false;
  if (name === 'env') return !has(splitArgs(words.slice(1), { short: 'uCSP' }, true), ['i', 'ignore-environment', 'S', 'split-string', 'help', 'version']);
  const args = splitArgs(words.slice(1), {});
  if (args.operands.length > 0) return false;
  if (name === 'printenv') return !has(args, ['help', 'version']);
  if (name === 'export') return args.options.every((o) => o.name === 'p');
  return (name === 'declare' || name === 'typeset') && args.options.every((o) => o.name === 'p' || o.name === 'x');
}

function secretFile(command: Command, names: Names): string | undefined {
  // `$(< .env)`: a shell prints the file.
  if (command.words.length === 0) return stdinFile(command);
  const git = gitCall(command);
  if (git) return gitFile(git, names);
  const name = program(command.words);
  const tool = TOOLS.get(name);
  if (tool) return toolFile(tool, command, names);
  const interpreter = INTERPRETERS.get(name.replace(/^(python|ruby|php|perl|lua)[\d.]+$/, '$1'));
  return interpreter && inlineFile(interpreter, command, names);
}

// The reason to deny the commands of a Bash call, or undefined when none prints a secret.
export function secretCommandReason(commands: Command[]): string | undefined {
  const names = new Names();
  return first(commands, (command) => {
    if (toFile(command)) return undefined;
    if (isDump(command)) return DUMP_REASON;
    const file = isNames(command) ? undefined : secretFile(command, names);
    return file === undefined ? undefined : secretReason(file);
  });
}
