import { readFileSync } from 'node:fs';
import { Project, findRoot } from '../project.ts';
import { denial } from './pre-tool-use.ts';
import { secretCommandReason } from './secret-commands.ts';
import { braceWords, isSecretPath, namesSecret, secretReason } from './secrets.ts';
import { readCommands } from './shell.ts';

// The tool guard (.specstral/architecture/tool-guard.md): a PreToolUse hook of the whole plugin. It
// denies a call whose text shows the print of a secret, and opens no file that the call names.
// It fails open: any error or bad input lets the call run.

interface Call {
  cwd: string;
  tool: string;
  input: Record<string, unknown>;
}

function parseCall(raw: string, cwd: string): Call | undefined {
  const data: unknown = JSON.parse(raw);
  if (typeof data !== 'object' || data === null) return undefined;
  const { cwd: dir, tool_name: tool, tool_input: input } = data as Record<string, unknown>;
  if (typeof tool !== 'string' || typeof input !== 'object' || input === null) return undefined;
  if (dir !== undefined && typeof dir !== 'string') return undefined;
  return { cwd: dir ?? cwd, tool, input: input as Record<string, unknown> };
}

function secretPath(cwd: string, path: unknown): string | undefined {
  return typeof path === 'string' && isSecretPath(cwd, path) ? path : undefined;
}

// The first pattern of a Grep glob that names a secret file. The glob can hold several patterns,
// with a space or a comma between them; a `!` pattern excludes its files.
function secretGlob(glob: unknown): string | undefined {
  if (typeof glob !== 'string') return undefined;
  const patterns = braceWords(glob).flatMap((word) => word.split(/[\s,]+/));
  return patterns.find((pattern) => !pattern.startsWith('!') && namesSecret(pattern));
}

// The reason to deny the call, or undefined to let it run. The rules of each tool stand here.
function breakReason({ cwd, tool, input }: Call): string | undefined {
  if (tool === 'Bash') return typeof input.command === 'string' ? secretCommandReason(readCommands(input.command, cwd)) : undefined;
  let file: string | undefined;
  if (tool === 'Read') file = secretPath(cwd, input.file_path);
  if (tool === 'Grep') file = secretPath(cwd, input.path) ?? secretGlob(input.glob);
  return file === undefined ? undefined : secretReason(file);
}

// The text of the call comes first: only a call that breaks a rule pays for the git calls of the root search.
function decide(raw: string, cwd: string): string {
  const call = parseCall(raw, cwd);
  const reason = call && breakReason(call);
  if (!call || reason === undefined || !new Project(findRoot(call.cwd)).hasConfig) return '';
  return denial(reason);
}

// Reads the hook input from stdin. Returns the decision JSON, or '' to let the call run.
export function runGuardHook(cwd: string): string {
  try {
    return decide(readFileSync(0, 'utf8'), cwd);
  } catch {
    return '';
  }
}
