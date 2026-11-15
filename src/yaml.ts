// The restricted YAML subset of .specstral/architecture/file-contracts.md ## Frontmatter and section contracts: `key: value` with string scalars,
// lists of strings (inline `[a, b]` or block `- a`), and one level of nested
// maps (only where `maps` is allowed). Full-line comments and blank lines are
// skipped. Anything else is an error.

export type Value = string | string[] | Map;
export interface Map {
  [key: string]: string | string[];
}

export interface Field {
  key: string;
  value: Value;
  // 1-based line numbers, relative to the first line of the parsed text.
  line: number;
  lastLine: number;
}

export interface YamlError {
  line: number;
  message: string;
}

export interface YamlResult {
  fields: Field[];
  errors: YamlError[];
}

const KEY = /^([A-Za-z_][A-Za-z0-9_-]*):(?:[ ]+(.*))?$/;
const NESTED_KEY = /^([ ]+)([A-Za-z_][A-Za-z0-9_-]*):(?:[ ]+(.*))?$/;
const ITEM = /^([ ]*)-(?:[ ]+(.*))?$/;

function skippable(line: string): boolean {
  return /^\s*(#.*)?$/.test(line);
}

export function parseScalar(raw: string): string {
  const text = raw.trim();
  if (text.startsWith('"')) {
    const match = /^"((?:[^"\\]|\\["\\])*)"$/.exec(text);
    if (!match) throw new Error('bad double-quoted string (only \\" and \\\\ escapes)');
    return (match[1] ?? '').replace(/\\(["\\])/g, '$1');
  }
  if (text.startsWith("'")) {
    const match = /^'((?:[^']|'')*)'$/.exec(text);
    if (!match) throw new Error('bad single-quoted string');
    return (match[1] ?? '').replaceAll("''", "'");
  }
  if (text === '') throw new Error('empty value; leave the field out');
  if (/^[[\]{}&*!|>%@`,#?:-]/.test(text) && !/^-[^\s]/.test(text)) throw new Error(`plain value cannot start with "${text[0]}"; quote it`);
  if (/: |:$| #/.test(text)) throw new Error('plain value contains ": " or " #"; quote it');
  return text;
}

function splitInline(inner: string): string[] {
  const items: string[] = [];
  let current = '';
  let quote: string | undefined;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i] ?? '';
    if (quote) {
      current += ch;
      if (quote === '"' && ch === '\\') current += inner[++i] ?? '';
      else if (ch === quote) {
        if (quote === "'" && inner[i + 1] === "'") current += inner[++i];
        else quote = undefined;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
    } else if (ch === ',') {
      items.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (quote) throw new Error('unclosed quote in list');
  items.push(current);
  return items;
}

export function parseInlineValue(raw: string): string | string[] {
  const text = raw.trim();
  if (!text.startsWith('[')) return parseScalar(text);
  if (!text.endsWith(']')) throw new Error('inline list must end with "]"');
  const inner = text.slice(1, -1).trim();
  if (inner === '') return [];
  return splitInline(inner).map((item) => {
    const value = parseScalar(item);
    if (/^[^"'].*[[\]]/.test(item.trim())) throw new Error('nested lists are not allowed');
    return value;
  });
}

export function parseYaml(text: string, options: { maps: boolean } = { maps: false }): YamlResult {
  const lines = text.split('\n');
  const fields: Field[] = [];
  const errors: YamlError[] = [];
  const seen = new Set<string>();
  let i = 0;

  const fail = (index: number, message: string) => errors.push({ line: index + 1, message });

  while (i < lines.length) {
    const line = lines[i] ?? '';
    if (skippable(line)) {
      i++;
      continue;
    }
    if (line.includes('\t')) {
      fail(i, 'tab character; indent with spaces');
      i++;
      continue;
    }
    const match = KEY.exec(line);
    if (!match) {
      fail(i, /^\s/.test(line) ? 'unexpected indentation' : 'expected "key: value"');
      i++;
      continue;
    }
    const key = match[1] ?? '';
    const start = i;
    if (seen.has(key)) fail(i, `duplicate key "${key}"`);
    seen.add(key);
    i++;

    if (match[2] !== undefined && match[2].trim() !== '') {
      try {
        fields.push({ key, value: parseInlineValue(match[2]), line: start + 1, lastLine: start + 1 });
      } catch (error) {
        fail(start, `${key}: ${(error as Error).message}`);
      }
      continue;
    }

    // A block list or a nested map follows.
    // Blank and comment lines inside the block are skipped; the block ends at the next top-level key.
    const children: number[] = [];
    while (i < lines.length && (skippable(lines[i] ?? '') || /^\s|^-/.test(lines[i] ?? ''))) {
      if (!skippable(lines[i] ?? '')) children.push(i);
      i++;
    }
    if (children.length === 0) {
      fail(start, `${key}: no value; leave the field out`);
      continue;
    }
    const lastLine = (children.at(-1) ?? start) + 1;
    const first = lines[children[0] ?? start] ?? '';
    if (ITEM.test(first)) {
      const items: string[] = [];
      for (const index of children) {
        const item = ITEM.exec(lines[index] ?? '');
        if (!item) {
          fail(index, `${key}: expected "- item"`);
          continue;
        }
        try {
          if ((item[2] ?? '').trim().startsWith('[')) throw new Error('nested lists are not allowed');
          items.push(parseScalar(item[2] ?? ''));
        } catch (error) {
          fail(index, `${key}: ${(error as Error).message}`);
        }
      }
      fields.push({ key, value: items, line: start + 1, lastLine });
      continue;
    }
    if (!options.maps) {
      fail(children[0] ?? start, `${key}: nested maps are not allowed in this file`);
      continue;
    }
    const map: Map = {};
    const indent = NESTED_KEY.exec(first)?.[1]?.length;
    for (const index of children) {
      const nested = NESTED_KEY.exec(lines[index] ?? '');
      if (!nested || nested[1]?.length !== indent) {
        fail(index, `${key}: expected "  key: value" (one level of nesting only)`);
        continue;
      }
      const nestedKey = nested[2] ?? '';
      if (nestedKey in map) fail(index, `duplicate key "${key}.${nestedKey}"`);
      try {
        if (nested[3] === undefined || nested[3].trim() === '') throw new Error('no value; leave the field out');
        map[nestedKey] = parseInlineValue(nested[3]);
      } catch (error) {
        fail(index, `${key}.${nestedKey}: ${(error as Error).message}`);
      }
    }
    fields.push({ key, value: map, line: start + 1, lastLine });
  }
  return { fields, errors };
}

// Plain when the value parses back to itself, else double-quoted.
export function formatScalar(value: string): string {
  try {
    if (parseScalar(value) === value && value.trim() === value) return value;
  } catch {
    // falls through to quoting
  }
  return `"${value.replace(/(["\\])/g, '\\$1')}"`;
}
