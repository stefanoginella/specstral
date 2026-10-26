import { parseYaml, type Field, type YamlError } from './yaml.ts';

// A project Markdown file: frontmatter, body lines, and the parsed sections.
// All line numbers are 1-based and count from the top of the file.

export interface Doc {
  path: string;
  text: string;
  lines: string[];
  hasFrontmatter: boolean;
  fields: Field[];
  yamlErrors: YamlError[];
  // Index (0-based) of the first body line.
  bodyStart: number;
}

export interface Line {
  text: string;
  line: number;
}

export interface Section {
  title: string;
  level: number;
  // 0-based index of the heading line, and of the line after the section.
  start: number;
  end: number;
}

export function normalize(text: string): string {
  return text.replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');
}

export function parseDoc(path: string, raw: string, options: { maps: boolean } = { maps: false }): Doc {
  const text = normalize(raw);
  const lines = text.split('\n');
  if (lines[0] !== '---') {
    return { path, text, lines, hasFrontmatter: false, fields: [], yamlErrors: [], bodyStart: 0 };
  }
  const close = lines.indexOf('---', 1);
  if (close === -1) {
    return { path, text, lines, hasFrontmatter: false, fields: [], yamlErrors: [{ line: 1, message: 'frontmatter has no closing "---"' }], bodyStart: 0 };
  }
  const yaml = parseYaml(lines.slice(1, close).join('\n'), options);
  const shift = (n: number) => n + 1;
  return {
    path,
    text,
    lines,
    hasFrontmatter: true,
    fields: yaml.fields.map((f) => ({ ...f, line: shift(f.line), lastLine: shift(f.lastLine) })),
    yamlErrors: yaml.errors.map((e) => ({ ...e, line: shift(e.line) })),
    bodyStart: close + 1,
  };
}

// config.yaml: the whole file is the YAML subset, with nested maps.
export function parseConfig(path: string, raw: string): Doc {
  const text = normalize(raw);
  const yaml = parseYaml(text, { maps: true });
  const lines = text.split('\n');
  return { path, text, lines, hasFrontmatter: true, fields: yaml.fields, yamlErrors: yaml.errors, bodyStart: lines.length };
}

export function field(doc: Doc, key: string): Field | undefined {
  return doc.fields.find((f) => f.key === key);
}

export function scalar(doc: Doc, key: string): string | undefined {
  const value = field(doc, key)?.value;
  return typeof value === 'string' ? value : undefined;
}

export function list(doc: Doc, key: string): string[] {
  const value = field(doc, key)?.value;
  return Array.isArray(value) ? value : [];
}

// Headings outside fenced code blocks, in file order.
export function sections(doc: Doc): Section[] {
  const found: Section[] = [];
  let fenced = false;
  for (let i = doc.bodyStart; i < doc.lines.length; i++) {
    const text = doc.lines[i] ?? '';
    if (/^\s*(```|~~~)/.test(text)) fenced = !fenced;
    if (fenced) continue;
    const match = /^(#{1,6})[ ]+(.+?)[ ]*#*[ ]*$/.exec(text);
    if (match) found.push({ title: match[2] ?? '', level: match[1]?.length ?? 0, start: i, end: doc.lines.length });
  }
  for (const [index, section] of found.entries()) {
    const next = found.slice(index + 1).find((s) => s.level <= section.level);
    if (next) section.end = next.start;
  }
  return found;
}

// The section with this title, at this level, inside `within` when given.
export function findSection(doc: Doc, title: string, level = 2, within?: Section): Section | undefined {
  return sections(doc).find(
    (s) => s.level === level && s.title === title && (!within || (s.start > within.start && s.end <= within.end)),
  );
}

// Lines from `start` to `end` (0-based) without HTML comments; empty lines are dropped.
export function withoutComments(doc: Doc, start: number, end: number): Line[] {
  const result: Line[] = [];
  let inComment = false;
  for (let i = start; i < end; i++) {
    let text = doc.lines[i] ?? '';
    let kept = '';
    while (text !== '') {
      const marker = text.indexOf(inComment ? '-->' : '<!--');
      if (marker === -1) {
        if (!inComment) kept += text;
        text = '';
      } else {
        if (!inComment) kept += text.slice(0, marker);
        text = text.slice(marker + (inComment ? 3 : 4));
        inComment = !inComment;
      }
    }
    if (kept.trim() !== '') result.push({ text: kept.trimEnd(), line: i + 1 });
  }
  return result;
}

// Lines of a section without its heading, blank lines, and HTML comments. Subsections
// are left out, unless `subsections` is true: then their heading lines are content too.
export function contentLines(doc: Doc, section: Section, options: { subsections?: boolean } = {}): Line[] {
  const subsection = options.subsections ? undefined : sections(doc).find((s) => s.start > section.start && s.start < section.end && s.level > section.level);
  return withoutComments(doc, section.start + 1, subsection ? subsection.start : section.end);
}

// Text of a section: from its heading line up to the next heading of the same or a higher level.
export function sectionText(doc: Doc, section: Section): string {
  return doc.lines.slice(section.start, section.end).join('\n');
}

export interface Table {
  header: string[];
  rows: Array<{ cells: string[]; line: number }>;
}

export function splitRow(text: string): string[] {
  const cells: string[] = [];
  let current = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\\' && text[i + 1] === '|') {
      current += '|';
      i++;
    } else if (ch === '|') {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  if (text.trimStart().startsWith('|')) cells.shift();
  if (text.trimEnd().endsWith('|') && !text.trimEnd().endsWith('\\|')) cells.pop();
  return cells;
}

const SEPARATOR = /^\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?$/;

// A table that fills the content lines. Undefined when the lines are not a table.
export function parseTable(lines: Line[]): Table | undefined {
  const [header, separator, ...rows] = lines;
  if (!header || !separator || !header.text.trim().startsWith('|') || !SEPARATOR.test(separator.text.trim())) return undefined;
  return {
    header: splitRow(header.text),
    rows: rows.map((row) => ({ cells: splitRow(row.text), line: row.line })),
  };
}
