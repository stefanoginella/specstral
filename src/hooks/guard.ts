import { readFileSync } from 'node:fs';
import { Project, findRoot } from '../project.ts';
import { workspaceKey } from '../workspace.ts';
import { inClient } from './client-git.ts';
import { remoteReads, remoteReason } from './client-remote.ts';
import { denial } from './pre-tool-use.ts';
import { secretCommandReason } from './secret-commands.ts';
import { braceWords, isSecretPath, namesSecret, secretReason } from './secrets.ts';
import { readCommands } from './shell.ts';
import type { Command } from './shell.ts';

// The tool guard (.specstral/architecture/tool-guard.md): a PreToolUse hook of the whole plugin. It
// denies a call whose text shows the print of a secret or of the client remote URL, and opens no
// file that the call names. It fails open: any error or bad input lets the call run.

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

// The reason of the secret rules, or undefined.
function secretRule({ cwd, tool, input }: Call, commands: Command[]): string | undefined {
  if (tool === 'Bash') return secretCommandReason(commands);
  let file: string | undefined;
  if (tool === 'Read') file = secretPath(cwd, input.file_path);
  if (tool === 'Grep') file = secretPath(cwd, input.path) ?? secretGlob(input.glob);
  return file === undefined ? undefined : secretReason(file);
}

// The reason of the client rules in workspace mode, or undefined.
function clientRule(project: Project, reads: string[]): string | undefined {
  const client = workspaceKey(project);
  if (!client || client.problem) return undefined;
  return reads.some((path) => inClient(client, path)) ? remoteReason(client) : undefined;
}

// The text of the call comes first: only a call that can break a rule pays for the git calls of the
// root search. The rules stand in the order of the contract, and the first break wins.
function decide(raw: string, cwd: string): string {
  const call = parseCall(raw, cwd);
  if (!call) return '';
  const commands = call.tool === 'Bash' && typeof call.input.command === 'string' ? readCommands(call.input.command, call.cwd) : [];
  const secret = secretRule(call, commands);
  const reads = secret === undefined ? remoteReads(commands) : [];
  if (secret === undefined && reads.length === 0) return '';
  const project = new Project(findRoot(call.cwd));
  if (!project.hasConfig) return '';
  const reason = secret ?? clientRule(project, reads);
  return reason === undefined ? '' : denial(reason);
}

// Reads the hook input from stdin. Returns the decision JSON, or '' to let the call run.
export function runGuardHook(cwd: string): string {
  try {
    return decide(readFileSync(0, 'utf8'), cwd);
  } catch {
    return '';
  }
}
