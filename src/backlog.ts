import { join } from 'node:path';
import { contentLines, sections, type Line } from './markdown.ts';
import type { Project } from './project.ts';

// The due field of a `## Backlog` row of roadmap.md (.specstral/architecture/file-contracts.md
// ## Frontmatter and section contracts): the `(due …)` group directly before `(added <YYYY-MM-DD>)`
// at the end of the row. A `(due …)` group elsewhere in the row is text. `check` and `status` read it
// with this one parser, so `status` shows no row whose value `check` refuses.

const DUE_FIELD = /^- (B-\d{3,}): (?:.+ )?\(due ([^()]*)\) \(added \d{4}-\d{2}-\d{2}\)$/;
const MILESTONE = /^M-\d{3,}$/;

export interface DueRow {
  id: string;
  value: string;
  line: number;
  // A real date, a milestone ID, or a value that is neither.
  kind: 'date' | 'milestone' | 'invalid';
}

// A real calendar date in the form YYYY-MM-DD (no 2026-02-30, no 2026-2-3).
export function isRealDate(text: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  // setUTCFullYear, not Date.UTC: Date.UTC maps the years 0 to 99 to 1900 to 1999.
  const at = new Date(0);
  at.setUTCFullYear(year, month - 1, day);
  return at.getUTCFullYear() === year && at.getUTCMonth() === month - 1 && at.getUTCDate() === day;
}

export function dueField(line: Line): DueRow | undefined {
  const match = DUE_FIELD.exec(line.text);
  if (!match) return undefined;
  const value = match[2] ?? '';
  const kind = isRealDate(value) ? 'date' : MILESTONE.test(value) ? 'milestone' : 'invalid';
  return { id: match[1] ?? '', value, line: line.line, kind };
}

// The rows with a due field of every `## Backlog` section of roadmap.md, in row order (HTML
// comments left out). No roadmap.md: none.
export function dueRows(project: Project): DueRow[] {
  const roadmap = project.doc(join(project.dir, 'roadmap.md'));
  if (!roadmap) return [];
  return sections(roadmap)
    .filter((s) => s.level === 2 && s.title === 'Backlog')
    .flatMap((s) => contentLines(roadmap, s))
    .flatMap((l) => dueField(l) ?? []);
}

// The local date of the process (the system clock and TZ), as YYYY-MM-DD.
export function localToday(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
