import { readFileSync } from 'node:fs';
import { rootOf } from './input.ts';

// The compaction hooks (.specstral/architecture/compaction-hooks.md). `pre-compact` prints what the
// summary keeps; the host gives this text to the model that writes the summary. It fails open: bad
// input, an error, or the compaction of a spawned agent gives no text.

const BEFORE = `This project uses Specstral. After the compaction, the session goes on from your summary and the project files, so what neither holds is lost. Besides your usual content, keep each of these that applies:

- The Specstral command that the session runs, if any: its name, arguments, and unit ID (for example \`/specstral:build M-002\`), the step that it is at, and the next step.
- The user's answers, preferences, and corrections that no file holds yet.
- Each gate or question to the user: the exact words of the user's answer, or that it is still open. Why: "approved" without the user's words does not count as a yes.
- Each spawned agent or background command that still runs, with its task, and each result that no file holds yet.
- The unit files (the plans, specs, and records in \`.specstral/\`) by path, not their content. Why: the session reads them again, and a copy gets out of date.

Write no secret value: name a secret by its variable or credential name, never by its value or a part of it. Why: the summary is stored as plain text.`;

// The project root of a compaction of the main session, or undefined when the hook stays silent.
function compactedRoot(raw: string, cwd: string): string | undefined {
  const data: unknown = JSON.parse(raw);
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return undefined;
  const { cwd: dir = cwd, agent_id: agent } = data as Record<string, unknown>;
  if (typeof dir !== 'string' || (agent !== undefined && agent !== null)) return undefined;
  return rootOf(dir);
}

// Reads the hook input from stdin. Returns the instructions for the summary, or ''.
export function runPreCompactHook(cwd: string): string {
  try {
    return compactedRoot(readFileSync(0, 'utf8'), cwd) === undefined ? '' : BEFORE;
  } catch {
    return '';
  }
}
