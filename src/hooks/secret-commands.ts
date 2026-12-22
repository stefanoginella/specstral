import { join } from 'node:path';
import { gitCall } from './client-git.ts';
import type { GitCall } from './client-git.ts';
import { DUMP_REASON, NAMES_SCRIPT, braceWords, globSecret, isSecretPath, namesSecret, secretReason } from './secrets.ts';
import type { Found } from './secrets.ts';
import { XARGS, has, program, replaced, splitArgs } from './shell.ts';
import type { Args, ArgSpec, Command, Redirect, Scope, Word } from './shell.ts';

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
  reads?: (words: Word[]) => Word[] | undefined; // The input files of a tool with options of its own, or undefined when it prints nothing of them.
}

const DD: Tool = {
  reads: (words) => (words.some((w) => /^of=(?!\/dev\/(?:std|fd|tty))/.test(w.text)) ? undefined : words.filter((w) => w.text.startsWith('if=')).map((w) => ({ ...w, text: w.text.slice(3) }))),
};
const OPENSSL: Tool = {
  reads(words) {
    const given = (...options: string[]) => words.some((w) => options.includes(w.text));
    return given('-out') || (given('-noout', '-pubout') && !given('-text')) ? undefined : words.filter((_, i) => words[i - 1]?.text === '-in');
  },
};

const GREP: Tool = {
  short: 'efABCmdD',
  long: ['regexp', 'file', 'include', 'exclude', 'exclude-from', 'exclude-dir', 'max-count', 'after-context', 'before-context', 'context', 'label', 'binary-files', 'directories', 'devices'],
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
const SED: Tool = { short: 'efl', long: ['expression', 'file', 'line-length'], first: true, given: ['e', 'f', 'expression', 'file'], quiet: ['i', 'I', 'in-place'] };
const AWK: Tool = { short: 'Fvf', long: ['field-separator', 'assign', 'file'], first: true, given: ['f', 'file'] };
const JQ: Tool = { short: 'fL', long: ['from-file', 'indent'], pairs: ['arg', 'argjson', 'slurpfile', 'rawfile'], first: true, given: ['f', 'from-file'], files: ['slurpfile', 'rawfile'] };
const YQ: Tool = { short: 'poI', long: ['input-format', 'output-format', 'indent', 'from-file'], first: true, given: ['from-file'], quiet: ['i', 'inplace', 'in-place'] };
const DIFF: Tool = { short: 'xXIUC', long: ['exclude', 'exclude-from', 'ignore-matching-lines', 'label'], quiet: ['q', 'brief'] };

const PLAIN = 'cat tac nl head tail less more view bat batcat strings xxd od hexdump hd base64 base32 cut uniq comm paste join fold fmt column rev expand unexpand pr zcat';
const TOOLS = new Map<string, Tool>([
  ...PLAIN.split(' ').map((name): [string, Tool] => [name, {}]),
  ...['grep', 'egrep', 'fgrep', 'zgrep', 'ag', 'ack'].map((name): [string, Tool] => [name, GREP]),
  ...['awk', 'gawk', 'mawk', 'nawk'].map((name): [string, Tool] => [name, AWK]),
  ...['diff', 'sdiff', 'colordiff'].map((name): [string, Tool] => [name, DIFF]),
  ['sort', { short: 'oktST', long: ['output', 'key', 'field-separator'], quiet: ['o', 'output'] }],
  ['sed', SED],
  ['jq', JQ],
  ['rg', RG],
  ['yq', YQ],
  ['tr', { none: true }],
  ['tee', { none: true }],
  ['iconv', { short: 'fto', long: ['from-code', 'to-code', 'output'], quiet: ['o', 'output'] }],
  ['dd', DD],
  ['openssl', OPENSSL],
  ['xargs', { ...XARGS, none: true, files: ['a', 'arg-file'], runs: true }],
]);

// The interpreters of an inline script: `code` holds the options that give it. The script is the value
// of the option; for `node -p`, which takes none in `-pe`, it can be the first operand.
interface Interpreter extends ArgSpec {
  code: string[];
}
const JS: Interpreter = { short: 'rCe', long: ['eval', 'require', 'import', 'loader', 'env-file', 'env-file-if-exists', 'input-type', 'conditions'], code: ['e', 'p', 'eval', 'print'] };
const INTERPRETERS = new Map<string, Interpreter>([
  ...['node', 'nodejs', 'bun', 'tsx', 'ts-node'].map((name): [string, Interpreter] => [name, JS]),
  ['python', { short: 'WXmc', code: ['c'] }],
  ['ruby', { short: 'rICEe', code: ['e'] }],
  ['perl', { short: 'MmIeE', code: ['e', 'E'] }],
  ['php', { short: 'dcr', code: ['r'] }],
]);

const NAMES_STDIN = NAMES_SCRIPT.replace('process.argv[1]', '0');

function first<T>(items: T[], find: (item: T) => Found | undefined): Found | undefined {
  for (const item of items) {
    const found = find(item);
    if (found !== undefined) return found;
  }
  return undefined;
}

type Folder = string | undefined;

const found = (file: string | undefined, folder: Folder): Found | undefined => (file === undefined ? undefined : { file, folder });

// The secret file that a word names as a path from a folder.
function pathIn(word: Word, folder: Folder): Found | undefined {
  return found((word.brace ? braceWords(word.text) : [word.text]).find((path) => isSecretPath(folder ?? '/', path)), folder);
}

// The same for a glob that the program reads from a start folder.
function globIn({ text }: Word, folder: Folder, start = ''): Found | undefined {
  const file = globSecret(text);
  return found(file && join(start, file), folder);
}

const fromTop = (file: Found | undefined): Found | undefined => file && { ...file, top: !/^\.\.?\//.test(file.file) };

// The same for a git argument: a pathspec that is no exclude, or `<rev>:<path>`. Git reads the path of
// `<rev>:<path>` and `:/<path>` from the top of the repo, but `<rev>:./<path>` from the folder.
function gitPathIn(word: Word, folder: Folder): Found | undefined {
  if (/^:(?:[!^]|\([^)]*exclude)/.test(word.text)) return undefined;
  const path = word.text.replace(/^:(?:\([^)]*\)|\/|\d:)?/, '');
  const text = path.slice(path.indexOf(':') + 1);
  const file = (word.brace ? braceWords(text) : [text]).find(namesSecret);
  const top = word.text.startsWith(':(') ? /^:\([^)]*\btop\b/.test(word.text) : word.text.includes(':');
  return top ? fromTop(found(file, folder)) : found(file, folder);
}

// The same for a plain text, such as a heredoc body or a line that `echo` prints.
function textIn(text: string, folder: Folder): Found | undefined {
  return found(text.split(/\s+/).map((part) => part.slice(part.indexOf(':') + 1)).find(namesSecret), folder);
}

// The same for the heredoc body or the here-string of a command.
const bodyIn = ({ redirects, folder }: Command) => first(redirects, (r) => (r.body === undefined ? undefined : textIn(r.body, folder)));

// A name in the text of a script counts at the start of a string or after a blank in one, so
// `process.env`, `config().env`, and `event.key` are no files. Backticks hold a string only in JavaScript;
// elsewhere a name between them is prose, such as Markdown.
function scriptIn(code: string, js: boolean): string | undefined {
  for (const { 0: text, index } of code.matchAll(/[\w.~/*?${}@+-]+/g)) {
    const before = code[index - 1] ?? '\n';
    if (!/["'` \t=,:<]/.test(before) || !namesSecret(text)) continue;
    if (/\.(?:pem|key)$/.test(text) && !/["'`]/.test(before)) continue;
    if (!js && before === '`' && code[index + text.length] === '`') continue;
    return text;
  }
  return undefined;
}

// Where the last redirect of stdout, of the command or of a group around it, sends the output: true for
// a file, false for a terminal, a descriptor, or a program, and undefined with no redirect.
function toFile(redirects: Redirect[], scope: Scope | undefined): boolean | undefined {
  const out = redirects.findLast((r) => r.fd === 1 && !r.op.startsWith('<'));
  if (out) return out.op !== '>&' && out.target.text !== '$()' && !/^\/dev\/(?:std|fd\/|tty)/.test(out.target.text);
  return scope && toFile(scope.redirects, scope.parent);
}

// True when the output of the command reaches no transcript: it goes to a file, or the last part of
// its pipe prints nothing of it.
export function isHidden({ redirects, scope, pipe, part = 0 }: Command): boolean {
  const file = toFile(redirects, scope);
  if (file !== undefined || !pipe || part === pipe.parts.length - 1) return file === true;
  return pipe.parts.at(-1)!.every((last) => toFile(last.redirects, last.scope) ?? (program(last.words) === 'wc' || inputOf(last)?.quiet === true));
}

const isScript = ({ words }: Command, count: number, script: string) => words.length === count && words[0]?.text === 'node' && words[1]?.text === '-e' && words[2]?.text === script;

// The names command, or a command whose output goes to its stdin form.
function isNames(command: Command): boolean {
  if (isScript(command, 4, NAMES_SCRIPT)) return true;
  const next = command.pipe?.parts[command.part! + 1];
  return next?.length === 1 && isScript(next[0]!, 3, NAMES_STDIN) && command.redirects.every((r) => r.fd !== 1);
}

// The files that a `find` gives: its start paths and its name tests, without a negated or pruned one.
function foundIn({ words, folder }: Command): Found | undefined {
  const files: Found[] = [];
  const start = words[1] && !/^[-(!]/.test(words[1].text) ? words[1].text : '';
  const groups: Array<{ count: number; not: boolean }> = [];
  let not = false;
  let starts = true;
  for (let i = 1; i < words.length; i++) {
    const { text } = words[i]!;
    const count = files.length;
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
      const file = word && !not ? (starts ? pathIn(word, folder) : globIn(word, folder, start)) : undefined;
      if (file) files.push(file);
    } else if (text === ')') {
      const group = groups.pop();
      from = group?.count ?? count;
      if (group?.not) files.length = from;
    }
    if (words[i + 1]?.text === '-prune') files.length = from;
    not = false;
  }
  return files[0];
}

// A filter of names in a pipe: a `grep` or `rg` that reads no file.
function filterOf({ words, part }: Command): Args | undefined {
  const tool = TOOLS.get(program(words));
  if (tool !== GREP && tool !== RG) return undefined;
  const args = splitArgs(words.slice(1), tool);
  return part === 0 || has(args, tool.quiet) || inputsOf(tool, args).length > 0 ? undefined : args;
}

// The plain texts that the pattern of a filter looks for; `end` for one that must end the name.
function patternsOf({ options, operands }: Args): Array<{ text: string; end: boolean }> {
  const given = options.flatMap(({ name, value }) => (value && (name === 'e' || name === 'regexp') ? [value] : []));
  const patterns = (given.length > 0 ? given : operands.slice(0, 1)).flatMap((w) => w.text.replace(/[\\^()]/g, '').split('|'));
  return patterns.map((text) => ({ text: text.replaceAll('$', ''), end: text.endsWith('$') })).filter(({ text }) => text !== '');
}

// True when a filter keeps the name of a secret file, or its text does not show it. With `-v`, a
// pattern drops the name when it is a part of it; `\.env$` drops only a part of the files of `.env*`.
function keeps(filter: Args, name: string): boolean {
  const patterns = patternsOf(filter);
  if (has(filter, ['v', 'invert-match'])) return !patterns.some(({ text, end }) => !(end && name.endsWith('*')) && `/${name.replaceAll('*', '')}`.includes(text));
  return patterns.length === 0 || !patterns.every(({ text }) => /example|sample|template/.test(text));
}

// The secret file that a command in a pipe names in its output by itself.
function listedIn(command: Command): Found | undefined {
  const { words, folder } = command;
  const name = program(words);
  if (name === 'find') return foundIn(command);
  const body = bodyIn(command);
  if (body) return body;
  const filter = filterOf(command);
  if (filter) return has(filter, ['v', 'invert-match']) ? undefined : found(patternsOf(filter).find(({ text }) => namesSecret(text))?.text, folder);
  const tool = TOOLS.get(name);
  if (tool === GREP || tool === RG) return namedIn(command);
  if (tool?.first || tool?.none) return undefined;
  return first(words.slice(1), ({ text }) => (/^(?:-|:?!|:\^|:\()/.test(text) ? undefined : textIn(text, folder)));
}

// The tools that give the names of their input on as they are.
const PASS = new Set(['sort', 'uniq', 'head', 'tail', 'tr', 'cat', 'tee']);

// The secret file that the parts of the pipe before a command name. The names pass only through a part
// that sorts, cuts, or filters them.
function piped({ pipe, part = 0 }: Command): Found | undefined {
  const filters: Args[] = [];
  for (let i = part - 1; i >= 0; i--) {
    const commands = pipe!.parts[i]!;
    const file = first(commands, listedIn);
    if (file) return filters.every((filter) => keeps(filter, file.file)) ? file : undefined;
    const filter = filterOf(commands[0]!);
    if (filter) filters.push(filter);
    if (commands.length > 1 || !(filter || PASS.has(program(commands[0]!.words)))) return undefined;
  }
  return undefined;
}

// A command behind `xargs` or `find -exec`, with the secret file that it gets in place of `{}`, the
// text of `xargs -I`, and the arguments of a script (`$1`, `$@`).
function withName(command: Command): Command {
  const { from, words, redirects } = command;
  const file = from && (program(from.words) === 'find' ? foundIn(from) : (bodyIn(from) ?? piped(from)));
  if (!file) return command;
  const mark = replaced(from) ?? '{}';
  const fill = (word: Word) => ({ ...word, text: word.text.replaceAll(mark, () => file.file).replace(/\{\}|\$(?:[\d@*]|\{\d\})/g, () => file.file) });
  return { ...command, words: words.map(fill), redirects: redirects.map((r) => ({ ...r, target: fill(r.target) })) };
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

const isInput = ({ op }: Redirect) => op === '<' || op === '<>';
const stdinFile = ({ redirects, folder }: Command) => first(redirects.filter(isInput), (r) => pathIn(r.target, folder));

// The files and the globs that a read or line tool reads, also through `<`; quiet, when it prints no part
// of a line. Undefined for another program. A shell prints the file of `$(< .env)`.
function inputOf({ words, redirects }: Command): { files: Word[]; globs: Word[]; quiet: boolean } | undefined {
  const tool = words.length === 0 ? {} : TOOLS.get(program(words));
  if (!tool) return undefined;
  const args = argsOf(tool, words);
  const files = tool.reads ? tool.reads(words) : inputsOf(tool, args);
  const globs = args.options.flatMap(({ name, value }) => (value && tool.inputs?.includes(name) ? [value] : []));
  return { files: [...(files ?? []), ...redirects.filter(isInput).map((r) => r.target)], globs, quiet: !files || has(args, tool.quiet) };
}

export function inputFiles(command: Command): Word[] {
  const input = inputOf(command);
  return input && !input.quiet ? input.files : [];
}

// The secret file that the call of a tool names. A glob holds in the first folder that the tool searches.
function namedIn(command: Command): Found | undefined {
  const { files, globs } = inputOf(command) ?? { files: [], globs: [] };
  return first(files, (w) => pathIn(w, command.folder)) ?? first(globs, (w) => globIn(w, command.folder, files[0]?.text));
}

// A call that prints the whole environment: maybe a text first, a function that keeps the values, or a
// copy. A member after it that gives one value, the names, or a count (`.PORT`, `.map(`) makes it no dump.
const PRINT = String.raw`\b(?:console\.\w+|(?:process|sys)\.stdout\.write|p?print|puts|pp?)\s*`;
const printsEnv = (env: string) =>
  new RegExp(
    [
      String.raw`${PRINT}(?:\(\s*)?(?:(?:"[^"]*"|'[^']*')\s*,\s*)?`,
      // `sorted(os.environ)` gives only the names.
      String.raw`(?:(?:JSON\.stringify|Object\.(?:entries|values)|(?:util\.)?inspect|json\.dumps|dict|str|repr|(?:sorted|list)(?=\(\s*os\.environ\.(?:items|values)\b))\(\s*)*(?:\{\s*(?:\.\.\.|\*\*))?`,
      String.raw`(?:${env})(?:\.(?:items|values|copy|to_h|to_a|to_s|inspect)\b(?:\(\))?)?(?=\s*(?:[,;)}\n]|$))`,
      String.raw`(?![)}\t ]*(?:\[|\.(?!(?:items|values|copy|sort|slice|join)\b)))`,
    ].join(''),
  );
const PRINTS_ENV = printsEnv(String.raw`process\.env|os\.environ`);
// `ENV` is the environment only in Ruby and Perl.
const PRINTS_RUBY_ENV = printsEnv('%?ENV');

// The name of the value in a loop over the pairs: `k, v in os.environ.items()`, `[k, v] of
// Object.entries(process.env)`, or `Object.entries(process.env).forEach(([k, v]) =>`.
const PAIRS = /\w\s*,\s*(\w+)\s+in\s+[\w.(]*os\.environ\)?\.items\(|\[\s*\w+\s*,\s*(\w+)\s*\]\s+of\s+Object\.entries\(process\.env\)|Object\.entries\(process\.env\)[^;\n]*?\(\[\s*\w+\s*,\s*(\w+)\s*\]\)\s*=>/;

// True when such a loop prints the value as it is, not only its length or a test of it.
function printsPairs(code: string): boolean {
  const value = PAIRS.exec(code)?.slice(1).find((name) => name !== undefined);
  return value !== undefined && new RegExp(String.raw`${PRINT}\([^;\n]*(?<!\b(?:len|bool|Boolean)\()(?<=[(,+{]\s*)\b${value}\s*[,)}+]`).test(code);
}

// The scripts in the text of an interpreter call, and the files that it gives them.
function inlineOf(command: Command): { js: boolean; args: Args; scripts: string[]; files: Word[] } | undefined {
  const spec = INTERPRETERS.get(program(command.words).replace(/^(python|ruby|perl|php)[\d.]+$/, '$1'));
  if (!spec) return undefined;
  const js = spec === JS;
  const args = splitArgs(command.words.slice(1), spec, true);
  const envOf = ({ options }: Args) => options.flatMap(({ name, value }) => (value && name.startsWith('env-file') ? [value] : []));
  const envFiles = [...(command.envFiles ?? []), ...envOf(args)];
  const { operands } = args;
  if (has(args, spec.code)) {
    const given = args.options.flatMap(({ name, value }) => (value && spec.code.includes(name) ? [value] : []));
    const [scripts, files] = given.length > 0 ? [given, operands] : [operands.slice(0, 1), operands.slice(1)];
    // `node -p <script>` also takes the options right after its script.
    if (given.length === 0) envFiles.push(...envOf(splitArgs(files, spec, true)));
    return { js, args, scripts: scripts.map((w) => w.text), files: [...envFiles, ...files.filter((w) => !w.text.startsWith('-'))] };
  }
  // The script of a heredoc: `python3 - <<EOF`.
  const body = command.redirects.findLast((r) => r.body !== undefined)?.body;
  if (body === undefined || (operands[0] && operands[0].text !== '-')) return undefined;
  return { js, args, scripts: [body], files: [...envFiles, ...operands.slice(1)] };
}

function inlineFile(command: Command): Found | undefined {
  const inline = inlineOf(command);
  // `perl -i` prints to the file.
  if (!inline || has(inline.args, ['i'])) return undefined;
  return first(inline.scripts, (code) => found(scriptIn(code, inline.js), command.folder)) ?? first(inline.files, (w) => pathIn(w, command.folder)) ?? stdinFile(command);
}

export const GIT_LOG: ArgSpec = { short: 'SGnLO', long: ['grep', 'author', 'committer', 'since', 'until', 'after', 'before'] };
export const GIT_GREP: Tool = { ...GREP, short: 'efABCm', inputs: [], quiet: [...GREP.quiet!, 'name-only'] };
// A patch option prints the lines also with an option that gives only a summary.
const PATCH = ['p', 'u', 'patch', 'patch-with-stat', 'patch-with-raw', 'U', 'unified', 'L', 'c', 'cc'];
const SUMMARY = ['s', 'no-patch', 'quiet', 'stat', 'shortstat', 'numstat', 'dirstat', 'summary', 'compact-summary', 'name-only', 'name-status', 'raw'];

function gitFile({ command, sub, args: rest, folder }: GitCall): Found | undefined {
  const inWords = (words: Word[]) => first(words, (w) => gitPathIn(w, folder));
  if (sub === 'show' || sub === 'diff' || sub === 'log') {
    const args = splitArgs(rest, GIT_LOG);
    const patch = has(args, PATCH) || (sub !== 'log' && !has(args, SUMMARY));
    // `show <rev>:<path>` prints the file with each option.
    if (!patch) return sub === 'show' ? inWords(args.operands.filter((w) => /^[^:]+:|^:\d:/.test(w.text))) : undefined;
    // The file of `-L 1,5:<file>` starts from the folder.
    const lines = args.options.flatMap(({ name, value }) => (name === 'L' && value ? [{ ...value, text: value.text.slice(value.text.lastIndexOf(':') + 1) }] : []));
    return inWords([...args.operands, ...lines]);
  }
  if (sub === 'blame' || sub === 'annotate') return inWords(splitArgs(rest, { short: 'LS' }).operands);
  if (sub === 'grep') {
    const args = splitArgs(rest, GIT_GREP);
    return has(args, GIT_GREP.quiet) ? undefined : inWords(inputsOf(GIT_GREP, args));
  }
  if (sub === 'cat-file') {
    const args = splitArgs(rest, {});
    if (has(args, ['t', 's', 'e', 'batch-check'])) return undefined;
    if (!has(args, ['batch', 'batch-command'])) return inWords(args.operands);
    return fromTop(found(bodyIn(command)?.file, folder) ?? piped(command));
  }
  return undefined;
}

// True for a command that prints the whole environment.
function isDump(command: Command): boolean {
  const { words } = command;
  const inline = inlineOf(command);
  const name = program(words);
  if (inline) {
    if (/^(?:ruby|perl)/.test(name)) return inline.scripts.some((code) => PRINTS_RUBY_ENV.test(code));
    // `node -p` prints the value of its script.
    const scripts = has(inline.args, ['p', 'print']) ? inline.scripts.map((code) => `print(${code}`) : inline.scripts;
    return scripts.some((code) => PRINTS_ENV.test(code) || printsPairs(code));
  }
  if (name === 'set') return words.length === 1;
  if (name === 'env') return !has(splitArgs(words.slice(1), { short: 'uCSP' }, true), ['i', 'ignore-environment', 'S', 'split-string', 'help', 'version']);
  const args = splitArgs(words.slice(1), {});
  if (args.operands.length > 0) return false;
  if (name === 'printenv') return !has(args, ['help', 'version']);
  if (name === 'export') return args.options.every((o) => o.name === 'p');
  return (name === 'declare' || name === 'typeset') && args.options.every((o) => o.name === 'p' || o.name === 'x');
}

function secretFile(command: Command): Found | undefined {
  const git = gitCall(command);
  if (git) return gitFile(git);
  const input = inputOf(command);
  if (!input) return inlineFile(command);
  return input.quiet ? undefined : namedIn(command);
}

// The reason to deny the commands of a Bash call, or undefined when none prints a secret. `topOf` gives
// the top of the git repo that holds a folder.
export function secretCommandReason(commands: Command[], cwd: string, topOf: (folder: string) => string): string | undefined {
  for (const command of commands) {
    if (isHidden(command)) continue;
    if (isDump(command)) return DUMP_REASON;
    const file = isNames(command) ? undefined : secretFile(withName(command));
    if (file?.top && file.folder !== undefined) file.folder = topOf(file.folder);
    if (file) return secretReason(file, cwd, commands.some(({ words }) => program(words) === 'export' && words.some((w) => w.text.includes('$()'))));
  }
  return undefined;
}
