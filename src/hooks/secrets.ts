import { basename } from 'node:path';
import { isSecretFile } from '../commands/target.ts';
import { quoted } from '../workspace.ts';

// The secret files of the tool guard, by name (.specstral/architecture/tool-guard.md ## Secrets).

// The names command of .specstral/architecture/secrets.md ## Rule, without its file.
const NAMES = String.raw`node -e 'console.log(Object.keys(require("node:util").parseEnv(require("node:fs").readFileSync(process.argv[1],"utf8"))).filter((k)=>/^[A-Z_][A-Z0-9_]*$/.test(k)).join("\n"))'`;

// True when a path or a glob names a secret file, or a cloud credential folder as a whole. A `*`
// can match nothing, so `.env*` names `.env`, and a bare `*` names no file.
export function namesSecret(path: string): boolean {
  const name = path.replaceAll('*', '');
  return isSecretFile(name) || isSecretFile(`${name}/file`);
}

// The words of a brace pattern: `.env{,.local}` gives `.env` and `.env.local`.
export function braceWords(pattern: string): string[] {
  const group = /\{([^{}]*)\}/.exec(pattern);
  if (!group) return [pattern];
  const [before, after] = [pattern.slice(0, group.index), pattern.slice(group.index + group[0].length)];
  return (group[1] ?? '').split(',').flatMap((part) => braceWords(`${before}${part}${after}`));
}

// The reason of a denial: the file and the names command, which reads only a .env* file.
export function secretReason(file: string): string {
  const names = `prints only the variable names: ${NAMES}`;
  const next = basename(file).startsWith('.env') && !file.includes('*') ? `This command ${names} ${quoted(file)}` : `For a .env* file, this command ${names} '<file>'`;
  return `${file} is a secret file, and no part of its text may reach the transcript. ${next}`;
}
