import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// The managed block of AGENTS.md (.specstral/architecture/project-files.md ## AGENTS.md managed block):
// the one home of its markers and its cut, for `check` (its cap) and `status` (its Setup line).
export const BLOCK_START = '<!-- specstral:start -->';
export const BLOCK_END = '<!-- specstral:end -->';

// The block of the project's AGENTS.md, from its start marker to the end of its end marker, line
// endings normalized, with the 1-based line of its start marker; undefined when AGENTS.md has no
// block or cannot be read.
export function agentsBlock(root: string): { text: string; line: number } | undefined {
  let text: string;
  try {
    text = readFileSync(join(root, 'AGENTS.md'), 'utf8').replaceAll('\r\n', '\n');
  } catch {
    return undefined;
  }
  const start = text.indexOf(BLOCK_START);
  const end = start === -1 ? -1 : text.indexOf(BLOCK_END, start);
  if (end === -1) return undefined;
  return { text: text.slice(start, end + BLOCK_END.length), line: text.slice(0, start).split('\n').length };
}
