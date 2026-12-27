import { existsSync, realpathSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';

// What the hooks share (.specstral/architecture/cli.md ## Hooks): the read of a tool call, the output
// of a denial, the real path of a file, and the project root.

export const CONFIG = '.specstral/config.yaml';

export interface Call {
  cwd: string;
  tool: string;
  input: Record<string, unknown>;
  agent: unknown;
}

// The tool call of a hook input, or undefined for a bad one. Throws on a text that is no JSON.
export function parseCall(raw: string, cwd: string): Call | undefined {
  const data: unknown = JSON.parse(raw);
  if (typeof data !== 'object' || data === null) return undefined;
  const { cwd: dir = cwd, tool_name: tool, tool_input: input, agent_type: agent } = data as Record<string, unknown>;
  if (typeof tool !== 'string' || typeof input !== 'object' || input === null || typeof dir !== 'string') return undefined;
  return { cwd: dir, tool, input: input as Record<string, unknown>, agent };
}

// The output of a PreToolUse hook that denies the call.
export function denial(reason: string): string {
  return JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason } });
}

// The path with its links resolved; a part that does not exist stays as it is. The native call also
// gives the true case on a case-insensitive file system.
export function realPath(path: string): string {
  try {
    return realpathSync.native(path);
  } catch {
    return dirname(path) === path ? path : join(realPath(dirname(path)), basename(path));
  }
}

// The project root: the nearest folder at or above a folder that holds config.yaml. It asks no git: the
// folder can be in another repo of the project.
export function rootOf(cwd: string): string | undefined {
  for (let dir = resolve(cwd); ; dir = dirname(dir)) {
    if (existsSync(join(dir, CONFIG))) return dir;
    if (dirname(dir) === dir) return undefined;
  }
}
