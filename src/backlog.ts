import { join } from 'node:path';
import { contentLines, sections, type Doc, type Line } from './markdown.ts';
import type { Project } from './project.ts';

// The due field of a `## Backlog` row of roadmap.md (.specstral/architecture/file-contracts.md
// ## Frontmatter and section contracts): the `(due …)` group directly before `(added <YYYY-MM-DD>)`
// at the end of the row. A `(due …)` group elsewhere in the row is text. `check` and `status` read it
// with this one parser, so `status` shows no row whose value `check` refuses.

// The row up to the last `)` before ` (added <YYYY-MM-DD>)`; the due field is read from its end.
const BACKLOG_ROW = /^- (B-\d{3,}): (.*\)) \(added \d{4}-\d{2}-\d{2}\)$/;
const MILESTONE = /^M-\d{3,}$/;

export interface DueRow {
  id: string;
  value: string;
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

// The start of the balanced parenthesized group that ends the text, or -1 when it is unbalanced.
function lastGroupStart(text: string): number {
  let depth = 0;
  for (let i = text.length - 1; i >= 0; i--) {
    if (text[i] === ')') depth++;
    else if (text[i] === '(' && --depth === 0) return i;
  }
  return -1;
}

export function dueField(line: Line): DueRow | undefined {
  const match = BACKLOG_ROW.exec(line.text);
  if (!match) return undefined;
  const head = match[2] ?? '';
  const start = lastGroupStart(head);
  // The group is the whole text, or follows a space after the text.
  if (start < 0 || (start > 0 && head[start - 1] !== ' ')) return undefined;
  const group = head.slice(start);
  if (!group.startsWith('(due ')) return undefined;
  const value = group.slice('(due '.length, -1);
  const kind = isRealDate(value) ? 'date' : MILESTONE.test(value) ? 'milestone' : 'invalid';
  return { id: match[1] ?? '', value, kind };
}

// The roadmap.md of the working tree. The row parsers below take this doc, or one read from a git ref.
export function roadmapDoc(project: Project): Doc | undefined {
  return project.doc(join(project.dir, 'roadmap.md'));
}

// The lines of every level-2 section of roadmap.md with the title, without HTML comments. No
// roadmap.md: none.
function roadmapLines(roadmap: Doc | undefined, title: string): Line[] {
  if (!roadmap) return [];
  return sections(roadmap)
    .filter((s) => s.level === 2 && s.title === title)
    .flatMap((s) => contentLines(roadmap, s));
}

// The rows with a due field of every `## Backlog` section of roadmap.md, in row order (HTML
// comments left out). No roadmap.md: none.
export function dueRows(roadmap: Doc | undefined): DueRow[] {
  return roadmapLines(roadmap, 'Backlog').flatMap((l) => dueField(l) ?? []);
}

export interface BacklogRow {
  id: string;
  // The row's text, without its ID and its due and added groups.
  text: string;
  // The whole line.
  line: string;
  added: string;
  // The date of the ` Checked: <date>.` that ends the text.
  checked?: string;
  due?: DueRow;
}

// The rows of every `## Backlog` section, in row order. A row with no added date is a section error of
// `check`, and is left out here.
export function backlogRows(roadmap: Doc | undefined): BacklogRow[] {
  return roadmapLines(roadmap, 'Backlog').flatMap((l) => {
    const [, id, head, added] = /^- (B-\d{3,}): (.*) \(added (\d{4}-\d{2}-\d{2})\)$/.exec(l.text) ?? [];
    if (id === undefined || head === undefined || added === undefined) return [];
    const due = dueField(l);
    const text = due ? head.slice(0, -`(due ${due.value})`.length).trimEnd() : head;
    const checked = / Checked: (\S+)\.$/.exec(text)?.[1];
    return [{ id, text, line: l.text, added, due, checked: checked !== undefined && isRealDate(checked) ? checked : undefined }];
  });
}

// The rows of `## Next` of roadmap.md, or of `## Later` (.specstral/architecture/file-contracts.md ## Frontmatter and
// section contracts, M-029): a `Quick:` pointer row or an initiative row with no mark, in row order
// (HTML comments left out). `ids` are the written-out `B-###` of the row, each once: a
// `B-### to B-###` range gives its two ends, and the IDs inside it are not read (M-029 D-03).
// `ranges` are the ranges of the row, as the numbers of their two ends: a backlog row inside a
// range is still named by the row. `check` and `status` read the rows with this one parser.
export interface NextRow {
  line: number;
  // The row without its `- `.
  text: string;
  quick: boolean;
  ids: string[];
  ranges: [number, number][];
}

const idNumber = (id: string) => Number(id.slice(2));

export function nextRows(roadmap: Doc | undefined, title: 'Next' | 'Later' = 'Next'): NextRow[] {
  return roadmapLines(roadmap, title)
    .filter((l) => l.text.startsWith('- '))
    .map((l) => {
      const text = l.text.slice(2);
      const ids = [...new Set([...text.matchAll(/\bB-\d{3,}\b/g)].map((m) => m[0]))];
      const ranges = [...text.matchAll(/\b(B-\d{3,}) to (B-\d{3,})\b/g)].map((m): [number, number] => {
        const [a, b] = [idNumber(m[1] ?? ''), idNumber(m[2] ?? '')];
        return [Math.min(a, b), Math.max(a, b)];
      });
      return { line: l.line, text, quick: text.startsWith('Quick:'), ids, ranges };
    });
}

// Whether the row still names a backlog row that `## Backlog` holds: a written-out ID, or an ID
// inside one of its ranges.
export function namesHeldRow(row: NextRow, held: Set<string>): boolean {
  return row.ids.some((id) => held.has(id)) || [...held].some((id) => row.ranges.some(([a, b]) => idNumber(id) >= a && idNumber(id) <= b));
}

// The IDs of the rows of every `## Backlog` section of roadmap.md.
export function backlogIds(roadmap: Doc | undefined): Set<string> {
  const ids = roadmapLines(roadmap, 'Backlog').map((l) => /^- (B-\d{3,}):/.exec(l.text)?.[1]);
  return new Set(ids.filter((id): id is string => id !== undefined));
}

// The local date of the process (the system clock and TZ), as YYYY-MM-DD.
export function localToday(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
