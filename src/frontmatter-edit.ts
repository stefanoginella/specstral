import { parseDoc } from './markdown.ts';
import { formatScalar } from './yaml.ts';

// Rewrites only the given frontmatter fields. Every other byte of the file stays.
// A missing field goes at the end of the frontmatter. Lines are split on "\n", so the
// indexes match the parsed (LF) text; new lines take the line ending of the closing "---".
export function setFields(raw: string, updates: Record<string, string | string[]>): string {
  const doc = parseDoc('file.md', raw);
  const lines = raw.split('\n');
  const close = doc.bodyStart - 1;
  const cr = (lines[close] ?? '').endsWith('\r') ? '\r' : '';
  const render = (key: string, value: string | string[]) =>
    (typeof value === 'string' ? [`${key}: ${formatScalar(value)}`] : [`${key}:`, ...value.map((v) => `  - ${formatScalar(v)}`)]).map((l) => l + cr);

  const replaced = new Map<number, { last: number; lines: string[] }>();
  const appended: string[] = [];
  for (const [key, value] of Object.entries(updates)) {
    const f = doc.fields.find((field) => field.key === key);
    if (f) replaced.set(f.line - 1, { last: f.lastLine - 1, lines: render(key, value) });
    else appended.push(...render(key, value));
  }
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const replacement = replaced.get(i);
    if (replacement) {
      out.push(...replacement.lines);
      i = replacement.last;
      continue;
    }
    if (i === close) out.push(...appended);
    out.push(lines[i] ?? '');
  }
  return out.join('\n');
}
