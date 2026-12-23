import { realpathSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

// What the PreToolUse hooks share (.specstral/architecture/cli.md ## Hooks): the read of the hook
// input, the output of a denial, and the real path of a file.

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
