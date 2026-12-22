import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { Project } from '../project.ts';
import { workspaceKey } from '../workspace.ts';
import type { Workspace } from '../workspace.ts';
import { clientGitReason } from './client-forms.ts';
import { inClient, isBelow } from './client-git.ts';
import { remoteReads, remoteReason } from './client-remote.ts';
import { denial, parseCall } from './input.ts';
import type { Call } from './input.ts';
import { secretCommandReason } from './secret-commands.ts';
import { globSecret, isSecretPath, secretReason } from './secrets.ts';
import type { Found } from './secrets.ts';
import { readCommands } from './shell.ts';
import type { Command } from './shell.ts';

// The tool guard (.specstral/architecture/tool-guard.md): two PreToolUse hooks. `guard`, of the whole
// plugin, denies a call whose text shows the print of a secret or of the client remote URL, and for a
// Specstral agent also client git outside its forms. `guard-client`, of the command files, denies that
// client git in the session. They open no file that the call names. They fail open: any error or bad
// input lets the call run.

const CONFIG = '.specstral/config.yaml';
const MAX_CONFIG = 1_000_000;

type Hook = 'guard' | 'guard-client';

function secretPath(cwd: string, path: unknown): Found | undefined {
  return typeof path === 'string' && isSecretPath(cwd, path) ? { file: path, folder: cwd } : undefined;
}

function secretGlob(cwd: string, { path, glob }: Call['input']): Found | undefined {
  const file = typeof glob === 'string' ? globSecret(glob) : undefined;
  return file === undefined ? undefined : { file, folder: resolve(cwd, typeof path === 'string' ? path : '') };
}

// The reason of the secret rules, or undefined.
function secretRule({ cwd, tool, input }: Call, commands: Command[], root: string): string | undefined {
  if (tool === 'Bash') return secretCommandReason(commands, cwd, (folder) => topOf(root, folder));
  let file: Found | undefined;
  if (tool === 'Read') file = secretPath(cwd, input.file_path);
  if (tool === 'Grep') file = secretPath(cwd, input.path) ?? secretGlob(cwd, input);
  return file && secretReason(file, cwd);
}

// The project root: the nearest folder at or above a folder that holds config.yaml. It asks no git: the
// folder can be in another repo of the project.
function rootOf(cwd: string): string | undefined {
  for (let dir = resolve(cwd); ; dir = dirname(dir)) {
    if (existsSync(join(dir, CONFIG))) return dir;
    if (dirname(dir) === dir) return undefined;
  }
}

// The workspace of the project, or undefined with workspace mode off or a key that is no path. Somebody
// else can have written the repo, so a config.yaml that is a device or a huge file is not read, and the
// client folder must be below the root, links followed, with a .git folder, which no clone can bring: a
// submodule holds a .git file. An error, as for a link to itself, also gives undefined: it must not cancel
// a denial of the secret rules.
function clientOf(root: string): Workspace | undefined {
  try {
    const file = statSync(join(root, CONFIG));
    const client = file.isFile() && file.size <= MAX_CONFIG ? workspaceKey(new Project(root)) : undefined;
    return client && !client.problem && isBelow(root, client.dir) && statSync(join(client.dir, '.git')).isDirectory() ? client : undefined;
  } catch {
    return undefined;
  }
}

// The top of the git repo that holds a folder, without a call of git: the client folder, else the root.
function topOf(root: string, folder: string): string {
  const client = clientOf(root);
  return client && inClient(client, folder) ? client.dir : root;
}

// The rules stand in the order of the contract, and the first break wins. A call gets one reason:
// `guard-client` is silent on a call that `guard` denies or judges by all the rules.
function decide(raw: string, cwd: string, hook: Hook): string {
  const call = parseCall(raw, cwd);
  const root = call && rootOf(call.cwd);
  // A Specstral agent makes the call.
  const ours = typeof call?.agent === 'string' && call.agent.startsWith('specstral:');
  if (!root || (hook === 'guard-client' && ours)) return '';
  const commands = call.tool === 'Bash' && typeof call.input.command === 'string' ? readCommands(call.input.command, call.cwd) : [];
  const secret = secretRule(call, commands, root);
  if (secret !== undefined) return hook === 'guard' ? denial(secret) : '';
  const client = commands.length > 0 ? clientOf(root) : undefined;
  if (!client) return '';
  if (remoteReads(commands).some((path) => inClient(client, path))) return hook === 'guard' ? denial(remoteReason(client)) : '';
  const reason = hook === 'guard-client' || ours ? clientGitReason(client, commands) : undefined;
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
