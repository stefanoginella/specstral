import { homedir } from 'node:os';
import { basename, isAbsolute, resolve } from 'node:path';

// Reads the text of a Bash call for the tool guard (.specstral/architecture/tool-guard.md ## Commands):
// each simple command that it runs, also in a nested shell and behind a wrapper. It is no full shell:
// it throws on a text that it cannot read, and the guard then lets the call run. One pass over the
// text with no step back, a limit on the scripts in each other, and one on the function calls keep it fast.

export interface Word {
  // Without its quotes. An expansion stays as `$NAME`, `${NAME}`, or, for the output of a command, `$()`.
  text: string;
  quoted: boolean;
  dynamic: boolean; // It holds an expansion, so the text is not the whole value.
  brace: boolean; // It holds an unquoted `{`, so the shell expands a brace pattern.
}

export interface Redirect {
  fd: number;
  op: string;
  target: Word;
  body?: string; // The text of a heredoc or a here-string.
}

// A group, a loop, or a nested shell. Its redirects hold for each command in it.
export interface Scope {
  redirects: Redirect[];
  parent?: Scope | undefined;
}

export interface Pipe {
  parts: Command[][];
}

export interface Command {
  words: Word[]; // The program and its arguments, without the wrappers before it.
  assignments: Array<{ name: string; value: Word }>;
  redirects: Redirect[];
  scope: Scope | undefined;
  subshell: boolean; // A `cd` here changes no folder after it.
  folder: string | undefined; // The current folder, or undefined when the text does not show it.
  target?: string | undefined; // The folder after a `cd` or `pushd`, when the text shows it.
  from: Command | undefined; // The `xargs` or `find` that runs the command on its files.
  pipe?: Pipe; // The innermost pipe around the command, and the index of its part.
  part?: number;
  envFiles?: Word[]; // The files that a wrapper loads for the command: `uv run --env-file .env`.
}

export interface Args {
  options: Array<{ name: string; value?: Word | undefined }>;
  operands: Word[];
}

// The options of a program that take a value: the letters, the long names, and the long names with
// two values (the second one counts).
export interface ArgSpec {
  short?: string;
  long?: string[];
  pairs?: string[];
}

// Splits the words after a program. With `first`, the options end at the first operand.
export function splitArgs(words: Word[], { short = '', long = [], pairs = [] }: ArgSpec, first = false): Args {
  const options: Args['options'] = [];
  const operands: Word[] = [];
  let i = 0;
  for (; i < words.length; i++) {
    const word = words[i]!;
    const { text } = word;
    if (text === '--') return { options, operands: operands.concat(words.slice(i + 1)) };
    if (!text.startsWith('-') || text === '-') {
      if (first) return { options, operands: words.slice(i) };
      operands.push(word);
    } else if (text.startsWith('--')) {
      const equals = text.indexOf('=');
      const name = text.slice(2, equals === -1 ? undefined : equals);
      if (pairs.includes(name)) i++;
      if (equals !== -1) options.push({ name, value: { ...word, text: text.slice(equals + 1) } });
      else options.push({ name, value: long.includes(name) || pairs.includes(name) ? words[++i] : undefined });
    } else {
      for (let j = 1; j < text.length; j++) {
        const name = text[j]!;
        const rest = text.slice(j + 1);
        if (!short.includes(name)) {
          options.push({ name });
          continue;
        }
        options.push({ name, value: rest ? { ...word, text: rest } : words[++i] });
        break;
      }
    }
  }
  return { options, operands };
}

export const has = ({ options }: Args, names: string[] = []): boolean => options.some(({ name }) => names.includes(name));

export const program = (words: Word[]): string => basename(words[0]?.text ?? '');

interface Wrapper extends ArgSpec {
  skip?: number; // The operands before the command.
  assigns?: boolean; // `NAME=value` words can stand before the command.
  sub?: string; // The subcommand that runs a command: `uv run`.
}

export const XARGS: ArgSpec = { short: 'InPLsdEaRSJ', long: ['max-args', 'max-procs', 'max-chars', 'delimiter', 'arg-file'] };
// The text that `xargs -I` replaces with each name, or undefined: then the names stand after the words.
export function replaced({ words }: Command): string | undefined {
  const option = splitArgs(words.slice(1), XARGS, true).options.find((o) => ['I', 'J', 'i', 'replace'].includes(o.name));
  return option && (option.value?.text ?? '{}');
}

const WRAPPERS = new Map<string, Wrapper>([
  ['sudo', { short: 'ughpCTRDrtU', long: ['user', 'group', 'host', 'prompt', 'chdir', 'chroot'], assigns: true }],
  ['command', {}],
  ['exec', { short: 'a' }],
  ['time', { short: 'fo' }],
  ['nohup', {}],
  ['nice', { short: 'n', long: ['adjustment'] }],
  ['timeout', { short: 'sk', long: ['signal', 'kill-after'], skip: 1 }],
  ['env', { short: 'uCSP', long: ['unset', 'chdir', 'split-string'], assigns: true }],
  ['xargs', XARGS],
  ['npx', { short: 'pcw', long: ['package', 'call', 'workspace'] }],
  ['bunx', { short: 'p', long: ['package'] }],
  ['pnpm', { short: 'CF', long: ['dir', 'filter'], sub: 'exec' }],
  ['uv', { short: 'pw', long: ['with', 'python', 'env-file', 'extra', 'group', 'package', 'project', 'directory'], sub: 'run' }],
  ['poetry', { short: 'CP', long: ['directory', 'project'], sub: 'run' }],
  ['pipenv', { sub: 'run' }],
  ['bundle', { sub: 'exec' }],
]);
const SHELLS = new Set(['bash', 'sh', 'zsh', 'dash', 'ksh']);

// Texts that are read again, in each other: `bash -c`, `eval`, backticks, `find -exec`, a heredoc body.
const MAX_SCRIPTS = 10;
// The sum of the body lengths of the function calls that are judged. A call after it is not followed.
const MAX_CALLED = 1_000_000;

const ASSIGNMENT = /^[A-Za-z_]\w*\+?=/;
const ASSIGNS = /([A-Za-z_]\w*)(?:\[[^\]\s]*\])?\+?=/y;
const PLAIN = /[^ \t\r\n\\'"`$<>|&;()]+/y;
const OPENS = /(?:if|while|until|for|select|case|function|\{|\[\[)(?=[\s;&|()<>]|$)|\(\(?/y;
const CLOSES = /;;&|;;|;&|\)|(?:then|elif|else|fi|do|done|esac|\})(?=[\s;&|()<>]|$)/y;
const REDIRECT = /(\d*)(<<<|<<-?|<>|<&|<(?!\()|>>|>\||>&|>(?!\())|&>>?/y;

interface Heredoc {
  redirect: Redirect;
  strip: boolean;
  place: string | undefined; // The folder of the command that reads the body.
  then?: () => void; // Reads the body as a script.
}

// A simple command as it stands in the text: its place there, and the indexes of the commands that it added.
interface Simple extends Pick<Command, 'words' | 'assignments' | 'redirects' | 'scope'> {
  start: number;
  end: number;
  first: number;
  after: number;
}

// The text around the one command of a function body.
const BODY_START = /^\{(?:\s|#.*\n)*$/;
const BODY_END = /^\s*(?:;(?:\s|#.*\n)*)?\}/;
const isArguments = (word: Word) => word.dynamic && word.text === '$@';

const newWord = (): Word => ({ text: '', quoted: false, dynamic: false, brace: false });

function unreadable(): never {
  throw new Error('unreadable shell text');
}

// The path that a word names from a folder, or undefined when the text does not show it.
export function pathOf(word: Word, folder: string | undefined): string | undefined {
  const path = word.quoted ? word.text : word.text.replace(/^~(?=\/|$)/, homedir());
  const shown = !word.dynamic && (word.quoted || !/[*?[{~]/.test(path)) && (folder !== undefined || isAbsolute(path));
  return shown ? resolve(folder ?? '/', path) : undefined;
}

// The folder after a `cd`, `pushd`, or `popd`; undefined when only the shell knows it, as after `cd -`.
function follow(folder: string | undefined, words: Word[]): string | undefined {
  const { operands: [target, ...rest] } = splitArgs(words.slice(1), {});
  if (!target) return program(words) === 'cd' ? homedir() : undefined;
  return program(words) === 'popd' || target.text === '-' || rest.length > 0 ? undefined : pathOf(target, folder);
}

// The commands of the `-exec` actions of a `find`.
function findActions(words: Word[]): Word[][] {
  const actions: Word[][] = [];
  let start = -1;
  words.forEach(({ text }, i) => {
    if (start === -1) {
      if (/^-(?:exec|ok)(?:dir)?$/.test(text)) start = i + 1;
    } else if (text === ';' || (text === '+' && words[i - 1]?.text === '{}')) {
      actions.push(words.slice(start, i));
      start = -1;
    }
  });
  return actions;
}

class Reader {
  readonly commands: Command[] = [];
  private text = '';
  private pos = 0;
  private place: string | undefined; // The current folder.
  private subshell = false;
  private scope: Scope | undefined;
  private from: Command | undefined;
  private heredocs: Heredoc[] = [];
  private scripts = 0;
  private last: Simple | undefined; // The last simple command of the text.
  private functions = new Map<string, Simple>(); // The functions whose body is one command with "$@".
  private calling = false;
  private called = 0;

  constructor(folder: string) {
    this.place = folder;
  }

  // Reads a whole text as a list of commands.
  script(text: string, scope?: Scope): void {
    if (this.scripts === MAX_SCRIPTS) unreadable();
    const saved = { text: this.text, pos: this.pos, scope: this.scope, heredocs: this.heredocs, last: this.last };
    this.scripts++;
    Object.assign(this, { text, pos: 0, scope, heredocs: [] });
    this.list(['']);
    Object.assign(this, saved);
    this.scripts--;
  }

  private at(pattern: RegExp): RegExpExecArray | undefined {
    pattern.lastIndex = this.pos;
    return pattern.exec(this.text) ?? undefined;
  }

  private match(pattern: RegExp): RegExpExecArray | undefined {
    const found = this.at(pattern);
    if (found) this.pos += found[0].length;
    return found;
  }

  // Skips blanks and a comment.
  private blank(): void {
    this.match(/(?:[ \t\r]+|\\\n)+/y);
    if (this.text[this.pos] !== '#') return;
    const end = this.text.indexOf('\n', this.pos);
    this.pos = end === -1 ? this.text.length : end;
  }

  // Skips blanks, comments, and new lines. A heredoc body starts after a new line.
  private gap(): void {
    for (this.blank(); this.text[this.pos] === '\n'; this.blank()) {
      this.pos++;
      if (this.heredocs.length > 0) this.bodies();
    }
  }

  private bodies(): void {
    const heredocs = this.heredocs;
    this.heredocs = [];
    for (const { redirect, strip } of heredocs) {
      const lines: string[] = [];
      while (this.pos < this.text.length) {
        const end = this.text.indexOf('\n', this.pos);
        const stop = end === -1 ? this.text.length : end;
        const line = this.text.slice(this.pos, stop);
        this.pos = Math.min(stop + 1, this.text.length);
        const bare = strip ? line.replace(/^\t+/, '') : line;
        if (bare === redirect.target.text) break;
        lines.push(bare);
      }
      redirect.body = lines.join('\n');
    }
    for (const { redirect, place, then } of heredocs) {
      if (!redirect.target.quoted) this.attempt(() => this.expansions(redirect.body ?? '', place));
      if (then) this.attempt(then);
    }
  }

  // Reads a heredoc body. One that it cannot read stops only itself: the shell still runs the commands
  // around it. The limit of nested scripts stops the whole read.
  private attempt(read: () => void): void {
    const saved = { ...this };
    try {
      read();
    } catch (error) {
      if (this.scripts === MAX_SCRIPTS) throw error;
      Object.assign(this, saved);
    }
  }

  // Reads the `$(…)` and the backticks in a heredoc body whose end word has no quotes. A quote is
  // plain text there.
  private expansions(text: string, place: string | undefined): void {
    if (this.scripts === MAX_SCRIPTS) unreadable();
    const saved = { text: this.text, pos: this.pos, place: this.place, last: this.last };
    const word = newWord();
    this.scripts++;
    Object.assign(this, { text, pos: 0, place });
    for (;;) {
      this.match(/[^\\$`]+/y);
      const char = this.text[this.pos];
      if (char === undefined) break;
      if (char === '$') this.dollar(word, true);
      else if (char === '`') this.backticks(word, true);
      else this.pos += 2;
    }
    Object.assign(this, saved);
    this.scripts--;
  }

  // Reads commands up to one of the closing words, or '' for the end of the text, and returns it.
  private list(ends: string[]): string {
    for (;;) {
      this.gap();
      if (this.pos === this.text.length) return ends.includes('') ? '' : unreadable();
      const end = this.match(CLOSES)?.[0];
      if (end !== undefined) return ends.includes(end) ? end : unreadable();
      if (!this.match(/;/y)) this.andOr();
    }
  }

  private andOr(): void {
    const before = this.place;
    const start = this.commands.length;
    for (;;) {
      this.pipeline();
      this.blank();
      if (!this.match(/&&|\|\|/y)) break;
      this.gap();
    }
    if (!this.match(/&/y)) return;
    this.place = before;
    for (const command of this.commands.slice(start)) command.subshell = true;
  }

  private pipeline(): void {
    const before = this.place;
    const starts: number[] = [];
    do {
      if (starts.length > 0) this.gap();
      this.place = before;
      starts.push(this.commands.length);
      this.command();
      this.blank();
    } while (this.match(/\|(?!\|)&?/y));
    if (starts.length === 1) return;
    this.place = before;
    const pipe: Pipe = { parts: starts.map((start, i) => this.commands.slice(start, starts[i + 1])) };
    pipe.parts.forEach((commands, part) => {
      for (const command of commands) {
        command.subshell = true;
        if (!command.pipe) Object.assign(command, { pipe, part });
      }
    });
  }

  private command(): void {
    this.blank();
    while (this.match(/(?:!|time(?:[ \t]+-p)?)(?=[ \t])/y)) this.blank();
    const open = this.match(OPENS)?.[0];
    if (open === undefined) this.simple();
    else this.compound(open);
  }

  private compound(open: string): void {
    const scope: Scope = { redirects: [], parent: this.scope };
    this.scope = scope;
    this.body(open);
    this.scope = scope.parent;
    do this.blank();
    while (this.redirect(scope.redirects));
  }

  private body(open: string): void {
    if (open === '((') this.arithmetic();
    else if (open === '(') this.nested(() => this.list([')']));
    else if (open === '{') this.list(['}']);
    else if (open === '[[') this.condition();
    else if (open === 'case') this.cases();
    else if (open === 'if') {
      this.list(['then']);
      while (this.list(['then', 'elif', 'else', 'fi']) !== 'fi');
    } else if (open === 'function') {
      this.blank();
      const name = this.word()?.text ?? '';
      this.match(/[ \t]*\([ \t]*\)/y);
      this.definition(name);
    } else {
      if (open === 'for' || open === 'select') this.loopWords();
      this.list(['do']);
      this.list(['done']);
    }
  }

  // The body of a function: its commands count, and a `cd` in it runs only at a call. When the body is
  // one command with "$@", the command counts only at each call.
  private definition(name: string): void {
    const before = this.place;
    this.gap();
    const start = this.pos;
    this.command();
    this.place = before;
    this.functions.delete(name);
    const { last, text } = this;
    if (last?.words.filter(isArguments).length !== 1) return;
    if (!BODY_START.test(text.slice(start, last.start)) || !BODY_END.test(text.slice(last.end))) return;
    this.commands.splice(last.first, last.after - last.first);
    this.functions.set(name, last);
  }

  // Runs a simple command, or the body of the function that it calls. A call in that body is not followed.
  private call(words: Word[], assignments: Command['assignments'], redirects: Redirect[]): void {
    const body = this.calling ? undefined : this.functions.get(words[0]?.text ?? '');
    if (body) this.called += body.end - body.start;
    if (!body || this.called > MAX_CALLED) return this.run(words, assignments, redirects, this.from);
    this.calling = true;
    this.run(
      body.words.flatMap((word) => (isArguments(word) ? words.slice(1) : [word])),
      [...assignments, ...body.assignments],
      // The last redirect wins: the one of the command, then of the braces, then of the call.
      [...redirects, ...(body.scope?.redirects ?? []), ...body.redirects],
      this.from,
    );
    this.calling = false;
  }

  private loopWords(): void {
    this.blank();
    if (this.match(/\(\(/y)) return this.arithmetic();
    do this.blank();
    while (!this.at(/do(?=\s)/y) && this.word());
  }

  private condition(): void {
    for (;;) {
      this.gap();
      if (this.match(/\]\](?=[\s;&|)]|$)/y)) return;
      if (!this.word() && !this.match(/[<>|&()]/y)) unreadable();
    }
  }

  private cases(): void {
    this.blank();
    this.word();
    this.gap();
    if (!this.match(/in(?=\s)/y)) unreadable();
    for (;;) {
      this.gap();
      if (this.match(/esac(?=[\s;&|)]|$)/y)) return;
      this.match(/\(/y);
      do {
        this.blank();
        this.word();
        this.blank();
      } while (this.match(/\|/y));
      if (!this.match(/\)/y)) unreadable();
      if (this.list([';;', ';&', ';;&', 'esac']) === 'esac') return;
    }
  }

  // Runs a part that has its own current folder.
  private nested(read: () => void): void {
    const { place, subshell } = this;
    this.subshell = true;
    read();
    Object.assign(this, { place, subshell });
  }

  // `$(…)`, `<(…)`, and `>(…)`, after the bracket. The output goes to a word, not to the scope around.
  private substitution(): void {
    const { scope, heredocs } = this;
    Object.assign(this, { scope: undefined, heredocs: [] });
    this.nested(() => this.list([')']));
    Object.assign(this, { scope, heredocs });
  }

  private simple(): void {
    const words: Word[] = [];
    const assignments: Command['assignments'] = [];
    const redirects: Redirect[] = [];
    const start = this.pos;
    for (;;) {
      this.blank();
      if (this.redirect(redirects)) continue;
      const name = words.length === 0 ? this.match(ASSIGNS)?.[1] : undefined;
      if (name !== undefined) {
        assignments.push({ name, value: this.word() ?? newWord() });
        continue;
      }
      const word = this.word();
      if (!word) break;
      words.push(word);
      if (words.length === 1 && this.match(/[ \t]*\([ \t]*\)/y)) return this.definition(word.text);
    }
    if (words.length + assignments.length + redirects.length === 0) unreadable();
    const first = this.commands.length;
    this.call(words, assignments, redirects);
    this.last = { words, assignments, redirects, scope: this.scope, start, end: this.pos, first, after: this.commands.length };
  }

  private redirect(redirects: Redirect[]): boolean {
    const found = this.match(REDIRECT);
    if (!found) return false;
    const [both, digits = '', op = '>'] = found;
    this.blank();
    const target = this.word() ?? unreadable();
    const fd = digits === '' ? (op.startsWith('<') ? 0 : 1) : Number(digits);
    const redirect: Redirect = { fd, op, target };
    if (both.startsWith('&') || (op === '>&' && digits === '' && !/^(?:\d+|-)$/.test(target.text))) {
      redirects.push({ fd: 1, op: '>', target }, { fd: 2, op: '>&', target: { ...newWord(), text: '1' } });
      return true;
    }
    if (op === '<<<') redirect.body = target.text;
    if (op === '<<' || op === '<<-') this.heredocs.push({ redirect, strip: op === '<<-', place: this.place });
    redirects.push(redirect);
    return true;
  }

  private word(): Word | undefined {
    const word = newWord();
    const start = this.pos;
    for (;;) {
      const plain = this.match(PLAIN)?.[0];
      if (plain !== undefined) {
        word.text += plain;
        word.brace ||= plain.includes('{');
      }
      const char = this.text[this.pos];
      if (char === '\\') this.escape(word);
      else if (char === "'") this.single(word);
      else if (char === '"') this.double(word);
      else if (char === '$') this.dollar(word, false);
      else if (char === '`') this.backticks(word, false);
      else if (this.match(/[<>]\(/y)) this.output(word, () => this.substitution());
      else if (char === '(' && this.pos > start && /[?*+@!]/.test(this.text[this.pos - 1]!)) word.text += (this.match(/\([^()'"\n]*\)/y) ?? unreadable())[0];
      else if (char === '(' && this.text[this.pos - 1] === '=') this.array();
      else return this.pos === start ? undefined : word;
    }
  }

  private array(): void {
    this.pos++;
    do this.gap();
    while (this.word());
    if (!this.match(/\)/y)) unreadable();
  }

  private escape(word: Word): void {
    const next = this.text[this.pos + 1];
    this.pos = Math.min(this.pos + 2, this.text.length);
    if (next === '\n') return;
    word.text += next ?? '\\';
    word.quoted = true;
  }

  private single(word: Word): void {
    const end = this.text.indexOf("'", this.pos + 1);
    if (end === -1) unreadable();
    word.text += this.text.slice(this.pos + 1, end);
    word.quoted = true;
    this.pos = end + 1;
  }

  private double(word: Word): void {
    word.quoted = true;
    this.pos++;
    for (;;) {
      word.text += this.match(/[^"\\$`]+/y)?.[0] ?? '';
      const char = this.text[this.pos];
      if (char === '$') this.dollar(word, true);
      else if (char === '`') this.backticks(word, true);
      else if (char === '\\') {
        const next = this.text[this.pos + 1] ?? unreadable();
        word.text += next === '\n' ? '' : '$`"\\'.includes(next) ? next : `\\${next}`;
        this.pos += 2;
      } else if (char === '"') {
        this.pos++;
        return;
      } else unreadable();
    }
  }

  // A `$'…'` string.
  private ansi(word: Word): void {
    word.quoted = true;
    for (;;) {
      word.text += this.match(/[^'\\]+/y)?.[0] ?? '';
      const char = this.text[this.pos++] ?? unreadable();
      if (char === "'") return;
      const next = this.text[this.pos++] ?? unreadable();
      word.text += next === 'n' ? '\n' : next === 't' ? '\t' : next;
    }
  }

  private dollar(word: Word, inDouble: boolean): void {
    if (this.match(/\$\(\(/y)) return this.output(word, () => this.arithmetic());
    if (this.match(/\$\(/y)) return this.output(word, () => this.substitution());
    if (!inDouble && this.match(/\$'/y)) return this.ansi(word);
    const braced = this.match(/\$\{[#!]?(\w*)/y);
    const name = braced ? `\${${braced[1]}}` : this.match(/\$(?:[A-Za-z_]\w*|[\d@*#?$!-])/y)?.[0];
    if (braced) this.parameter(inDouble);
    if (name !== undefined) word.dynamic = true;
    // A `$` with no name is plain text, and `$"` starts a double-quoted string.
    else if (this.text[++this.pos] !== '"' || inDouble) word.text += '$';
    word.text += name ?? '';
  }

  private output(word: Word, read: () => void): void {
    read();
    word.text += '$()';
    word.dynamic = true;
  }

  // The rest of a `${…}`.
  private parameter(inDouble: boolean): void {
    const inner = newWord();
    for (;;) {
      this.match(/[^}\\'"`$]+/y);
      const char = this.text[this.pos];
      if (char === '}') {
        this.pos++;
        return;
      }
      if (char === undefined) unreadable();
      if (char === '"') this.double(inner);
      else if (char === '`') this.backticks(inner, inDouble);
      else if (char === '$') this.dollar(inner, inDouble);
      else if (char === "'" && !inDouble) this.single(inner);
      else this.pos += char === '\\' ? 2 : 1;
    }
  }

  // The rest of a `((…))`.
  private arithmetic(): void {
    const inner = newWord();
    for (let open = 0; ; ) {
      this.match(/[^()"`$]+/y);
      const char = this.text[this.pos];
      if (char === '"') this.double(inner);
      else if (char === '`') this.backticks(inner, false);
      else if (char === '$') this.dollar(inner, false);
      else if (char === undefined) unreadable();
      else if (char === ')' && open === 0) return void (this.match(/\)\)/y) ?? unreadable());
      else {
        open += char === '(' ? 1 : -1;
        this.pos++;
      }
    }
  }

  private backticks(word: Word, inDouble: boolean): void {
    let source = '';
    this.pos++;
    for (;;) {
      source += this.match(/[^`\\]+/y)?.[0] ?? '';
      const char = this.text[this.pos++] ?? unreadable();
      if (char === '`') break;
      const next = this.text[this.pos++] ?? unreadable();
      source += '`$\\'.includes(next) || (inDouble && next === '"') ? next : `\\${next}`;
    }
    this.output(word, () => this.nested(() => this.script(source)));
  }

  // Adds a simple command, without its wrappers, and reads the script or the action that it runs.
  private run(words: Word[], assignments: Command['assignments'], redirects: Redirect[], from: Command | undefined): void {
    const envFiles: Word[] = [];
    for (;;) {
      const name = program(words);
      const wrapper = WRAPPERS.get(name);
      if (!wrapper) break;
      let { options, operands } = splitArgs(words.slice(1), wrapper, true);
      if (wrapper.sub !== undefined) {
        if (operands[0]?.text !== wrapper.sub) break;
        ({ options, operands } = splitArgs(operands.slice(1), wrapper, true));
      }
      envFiles.push(...options.flatMap(({ name: option, value }) => (option === 'env-file' && value ? [value] : [])));
      // `command -v` only looks a program up.
      if (name === 'command' && options.some((o) => /^v$/i.test(o.name))) break;
      let start = wrapper.skip ?? 0;
      const added: Command['assignments'] = [];
      for (; wrapper.assigns && ASSIGNMENT.test(operands[start]?.text ?? ''); start++) {
        const value = operands[start]!;
        const equals = value.text.indexOf('=');
        added.push({ name: value.text.slice(0, equals).replace('+', ''), value: { ...value, text: value.text.slice(equals + 1) } });
      }
      if (start >= operands.length) break;
      if (name === 'xargs') {
        from = this.add(words, assignments, redirects, from);
        if (replaced(from) === undefined) operands = [...operands, { ...newWord(), text: '{}', dynamic: true }];
      }
      if (added.length > 0) assignments = [...assignments, ...added];
      words = operands.slice(start);
    }
    const command = Object.assign(this.add(words, assignments, redirects, from), { envFiles });
    const name = program(words);
    if (name === 'cd' || name === 'pushd' || name === 'popd') {
      this.place = follow(this.place, words);
      command.target = this.place;
    }
    if (name === 'find') this.actions(command);
    else if (name === 'eval') this.inner(words.slice(1).map((w) => w.text).join(' '), command);
    else if (SHELLS.has(name)) this.shell(command);
  }

  private add(words: Word[], assignments: Command['assignments'], redirects: Redirect[], from: Command | undefined): Command {
    const command: Command = { words, assignments, redirects, scope: this.scope, subshell: this.subshell, folder: this.place, from };
    this.commands.push(command);
    return command;
  }

  private actions(find: Command): void {
    if (this.scripts === MAX_SCRIPTS) unreadable();
    this.scripts++;
    for (const words of findActions(find.words)) this.run(words, find.assignments, find.redirects, find);
    this.scripts--;
  }

  // Reads the script of a command, with the redirects of the command around it.
  private inner(text: string, command: Command): void {
    const from = this.from;
    this.from = command.from;
    this.script(text, { redirects: command.redirects, parent: command.scope });
    this.from = from;
  }

  private shell(command: Command): void {
    const { options, operands } = splitArgs(command.words.slice(1), { short: 'oO', long: ['rcfile', 'init-file'] }, true);
    const has = (name: string) => options.some((o) => o.name === name);
    if (has('c')) return operands[0] && this.nested(() => this.inner(operands[0]!.text, command));
    if (operands.length > 0 && operands[0]!.text !== '-' && !has('s')) return;
    const input = command.redirects.findLast((r) => r.op.startsWith('<<'));
    if (input?.op === '<<<') return this.nested(() => this.inner(input.target.text, command));
    // The body of a heredoc comes only after the new line.
    const heredoc = this.heredocs.find((h) => h.redirect === input);
    if (!heredoc) return;
    heredoc.then = () => {
      const place = this.place;
      this.place = command.folder;
      this.nested(() => this.inner(heredoc.redirect.body ?? '', command));
      this.place = place;
    };
  }
}

// Each simple command of a Bash text, a nested one before or after the one around it. Throws on a
// text that it cannot read.
export function readCommands(text: string, folder: string): Command[] {
  const reader = new Reader(folder);
  reader.script(text);
  return reader.commands;
}
