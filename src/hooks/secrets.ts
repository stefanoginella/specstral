import { basename, relative, resolve, sep } from 'node:path';
import { isSecretFile } from '../commands/target.ts';
import { quoted } from '../workspace.ts';

// The secret files of the tool guard, by name (.specstral/architecture/tool-guard.md ## Secrets).

// The names command of .specstral/architecture/secrets.md ## Rule, without its file. Its stdin form reads 0.
export const NAMES_SCRIPT = String.raw`console.log(Object.keys(require("node:util").parseEnv(require("node:fs").readFileSync(process.argv[1],"utf8"))).filter((k)=>/^[A-Z_][A-Z0-9_]*$/.test(k)).join("\n"))`;
const NAMES = `node -e '${NAMES_SCRIPT}'`;

// True when a path or a glob names a secret file, or a cloud credential folder as a whole. A `*`
// can match nothing, so `.env*` names `.env`, and a bare `*` names no file.
export function namesSecret(path: string): boolean {
  const name = path.replaceAll('*', '');
  return isSecretFile(name) || isSecretFile(`${name}/file`);
}

// The same for a path from a folder, which can itself be a cloud credential folder.
export function isSecretPath(folder: string, path: string): boolean {
  return path !== '' && namesSecret(resolve(folder, path).split(sep).join('/'));
}

// The words of a brace pattern: `.env{,.local}` gives `.env` and `.env.local`. A pattern can give a
// huge number of words, so the steps and the length have a limit.
const MAX_STEPS = 256;
const MAX_LENGTH = 4096;

export function braceWords(pattern: string): string[] {
  if (pattern.length > MAX_LENGTH) return [pattern];
  const words: string[] = [];
  const open = [pattern];
  for (let step = 0; step < MAX_STEPS && open.length > 0; step++) {
    const next = open.pop()!;
    const group = /\{([^{}]*)\}/.exec(next);
    if (!group) {
      words.push(next);
      continue;
    }
    const [before, after] = [next.slice(0, group.index), next.slice(group.index + group[0].length)];
    const parts = group[1]!.split(',').slice(0, MAX_STEPS);
    open.push(...parts.reverse().map((part) => `${before}${part}${after}`));
  }
  return words;
}

// The first pattern of a glob that names a secret file. A glob can hold several patterns, with a space
// or a comma between them; a `!` pattern excludes its files.
export function globSecret(glob: string): string | undefined {
  return braceWords(glob).flatMap((word) => word.split(/[\s,]+/)).find((pattern) => !pattern.startsWith('!') && namesSecret(pattern));
}

// A secret file as the call names it, and the folder that it starts from: undefined when the text of
// the call does not show it.
export interface Found {
  file: string;
  folder: string | undefined;
  top?: boolean; // It starts from the top of the git repo that holds the folder.
}

// The reason of a denial: the file and the names command, which reads only a .env* file. The next call
// runs from the folder of the hook input, because a `cd` of the denied call never ran. `loads`: the
// call gives the values to the shell.
export function secretReason({ file: name, folder }: Found, cwd: string, loads = false): string {
  const file = /^[/~$]/.test(name) || folder === undefined ? name : relative(cwd, resolve(folder, name));
  const known = (name.startsWith('/') || folder !== undefined) && !/[*?[{$~]/.test(name);
  const env = basename(file).startsWith('.env');
  const next = [
    ...(env ? [] : ['ls and test -f still run on it.']),
    ...(loads ? ['To give its values to a program, let the program load the file: node --env-file=<file>.'] : []),
    `${env && known ? 'This command' : 'For a .env* file, this command'} prints only the variable names: ${NAMES} ${env && known ? quoted(file) : "'<file>'"}`,
  ];
  return `${file} is a secret file, and no part of its text may reach the transcript. ${next.join(' ')}`;
}

export const DUMP_REASON = 'This command prints every environment variable with its value, and no secret value may reach the transcript. For one variable that holds no credential: printenv <NAME>. To check that a variable is set: test -n "$NAME" && echo set';
