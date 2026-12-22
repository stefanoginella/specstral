import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Project, findRoot } from '../project.ts';
import { workspaceKey } from '../workspace.ts';
import type { Workspace } from '../workspace.ts';
import { clientGitReason, mayUseClient } from './client-forms.ts';
import { inClient } from './client-git.ts';
import { remoteReads, remoteReason } from './client-remote.ts';
import { denial } from './pre-tool-use.ts';
import { secretCommandReason } from './secret-commands.ts';
import { braceWords, isSecretPath, namesSecret, secretReason } from './secrets.ts';
import type { Found } from './secrets.ts';
import { readCommands } from './shell.ts';
import type { Command } from './shell.ts';

// The tool guard (.specstral/architecture/tool-guard.md): two PreToolUse hooks. `guard`, of the whole
// plugin, denies a call whose text shows the print of a secret or of the client remote URL, and for a
// Specstral agent also client git outside its forms. `guard-client`, of the command files, denies that
// client git in the session. They open no file that the call names. They fail open: any error or bad
// input lets the call run.

type Hook = 'guard' | 'guard-client';

interface Call {
  cwd: string;
  tool: string;
  input: Record<string, unknown>;
  ours: boolean; // A Specstral agent makes the call.
}

function parseCall(raw: string, cwd: string): Call | undefined {
  const data: unknown = JSON.parse(raw);
  if (typeof data !== 'object' || data === null) return undefined;
  const { cwd: dir, tool_name: tool, tool_input: input, agent_type: agent } = data as Record<string, unknown>;
  if (typeof tool !== 'string' || typeof input !== 'object' || input === null) return undefined;
  if (dir !== undefined && typeof dir !== 'string') return undefined;
  return { cwd: dir ?? cwd, tool, input: input as Record<string, unknown>, ours: typeof agent === 'string' && agent.startsWith('specstral:') };
}

function secretPath(cwd: string, path: unknown): Found | undefined {
  return typeof path === 'string' && isSecretPath(cwd, path) ? { file: path, folder: cwd } : undefined;
}

// The first pattern of a Grep glob that names a secret file. The glob can hold several patterns,
// with a space or a comma between them; a `!` pattern excludes its files.
function secretGlob(folder: string, glob: unknown): Found | undefined {
  if (typeof glob !== 'string') return undefined;
  const patterns = braceWords(glob).flatMap((word) => word.split(/[\s,]+/));
  const file = patterns.find((pattern) => !pattern.startsWith('!') && namesSecret(pattern));
  return file === undefined ? undefined : { file, folder };
}

// The reason of the secret rules, or undefined.
function secretRule({ cwd, tool, input }: Call, commands: Command[]): string | undefined {
  if (tool === 'Bash') return secretCommandReason(commands, cwd);
  let file: Found | undefined;
  if (tool === 'Read') file = secretPath(cwd, input.file_path);
  if (tool === 'Grep') file = secretPath(cwd, input.path) ?? secretGlob(resolve(cwd, typeof input.path === 'string' ? input.path : ''), input.glob);
  return file && secretReason(file, cwd);
}

// The workspace of the project, or undefined with workspace mode off or a key that is no path.
function clientOf(project: Project): Workspace | undefined {
  const client = workspaceKey(project);
  return client?.problem ? undefined : client;
}

// The text of the call comes first: only a call that can break a rule pays for the git calls of the
// root search. The rules stand in the order of the contract, and the first break wins. A call gets
// one reason: `guard-client` is silent on a call that `guard` denies or judges by all the rules.
function decide(raw: string, cwd: string, hook: Hook): string {
  const call = parseCall(raw, cwd);
  if (!call || (hook === 'guard-client' && call.ours)) return '';
  const commands = call.tool === 'Bash' && typeof call.input.command === 'string' ? readCommands(call.input.command, call.cwd) : [];
  const secret = secretRule(call, commands);
  if (secret !== undefined) return hook === 'guard' && new Project(findRoot(call.cwd)).hasConfig ? denial(secret) : '';
  const reads = remoteReads(commands);
  const judged = (hook === 'guard-client' || call.ours) && mayUseClient(commands);
  if (!judged && (hook === 'guard-client' || reads.length === 0)) return '';
  const project = new Project(findRoot(call.cwd));
  const client = project.hasConfig ? clientOf(project) : undefined;
  if (!client) return '';
  if (reads.some((path) => inClient(client, path))) return hook === 'guard' ? denial(remoteReason(client)) : '';
  const reason = judged ? clientGitReason(client, commands) : undefined;
  return reason === undefined ? '' : denial(reason);
}

function run(cwd: string, hook: Hook): string {
  try {
    return decide(readFileSync(0, 'utf8'), cwd, hook);
  } catch {
    return '';
  }
}

// Each reads the hook input from stdin, and returns the decision JSON, or '' to let the call run.
export const runGuardHook = (cwd: string): string => run(cwd, 'guard');
export const runGuardClientHook = (cwd: string): string => run(cwd, 'guard-client');
