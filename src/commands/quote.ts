import { readFileSync, statSync } from 'node:fs';
import { isAbsolute, join, relative } from 'node:path';
import { parse } from '../args.ts';
import { git } from '../git.ts';
import { usage } from '../issues.ts';
import { Project, findRoot } from '../project.ts';
import { clientGit, clientPath, readWorkspace, type Workspace } from '../workspace.ts';
import type { CheckResult } from './check.ts';

// The quote check of a review (.specstral/architecture/review.md ## Pipeline, .specstral/architecture/cli.md ## CLI). Stdin keeps quotes with `'` or `$(` out of
// the shell. Paths are from the repo root, as a diff prints them. A path under the workspace path
// reads the client repo (.specstral/architecture/workspace.md ## CLI).

const LINE = /^(?:([0-9a-f]{7,64}):)?(.+?):(\d+) (.+)$/;
const WINDOW = 5;

interface Quote {
  at: string;
  base?: string;
  file: string;
  line: number;
  text: string;
}

function parseLines(input: string): Quote[] {
  const quotes: Quote[] = [];
  for (const [i, raw] of input.split('\n').entries()) {
    const text = raw.replace(/\r$/, '');
    if (text.trim() === '') continue;
    const m = LINE.exec(text);
    if (!m) throw usage(`stdin line ${i + 1} is not "[<base>:]<file>:<line> <quote>": ${text}`);
    const [, base, file = '', line = '0', quote = ''] = m;
    quotes.push({ at: text.slice(0, text.length - quote.length - 1), base, file, line: Number(line), text: quote });
  }
  if (quotes.length === 0) throw usage('quote reads lines "[<base>:]<file>:<line> <quote>" on stdin; none given.');
  return quotes;
}

// A file of the working tree, or of a commit for a line that the diff removed. A path that
// leaves the repo, or that is not a file, is no evidence. A commit of a path under the workspace
// path is a commit of the client repo; without a client repo there, the quote is a miss.
export function fileLines(root: string, base: string | undefined, file: string, ws: Workspace | undefined): string[] | undefined {
  const rel = relative(root, join(root, file));
  if (rel === '' || rel.startsWith('..') || isAbsolute(rel)) return undefined;
  if (base !== undefined) {
    const client = ws && clientPath(ws, root, file);
    if (ws && client !== undefined) {
      if (ws.problem?.kind === 'missing' || ws.problem?.kind === 'not-repo') return undefined;
      const result = clientGit(ws.dir, ['show', `${base}:${client}`]);
      return result.ok ? result.stdout.split('\n') : undefined;
    }
    const result = git(root, ['show', `${base}:${file}`]);
    return result.ok ? result.stdout.split('\n') : undefined;
  }
  try {
    if (!statSync(join(root, file)).isFile()) return undefined;
    return readFileSync(join(root, file), 'utf8').split('\n');
  } catch {
    return undefined;
  }
}

// The line (1-based) of the lines that holds the quote, within WINDOW lines of the cited line:
// the cited line first, then the nearest, the earlier one of two at the same distance.
export function quoteLine(lines: string[] | undefined, line: number, text: string): number | undefined {
  if (!lines) return undefined;
  for (let d = 0; d <= WINDOW; d++) {
    for (const at of d === 0 ? [line] : [line - d, line + d]) {
      if (at >= 1 && at <= lines.length && lines[at - 1]!.includes(text)) return at;
    }
  }
  return undefined;
}

export function runQuote(argv: string[], cwd: string): CheckResult {
  if (parse(argv, []).positionals.length > 0) throw usage('quote takes no arguments; it reads its lines on stdin.');
  const quotes = parseLines(readFileSync(0, 'utf8'));
  const root = findRoot(cwd);
  const ws = readWorkspace(new Project(root));
  const files = new Map<string, string[] | undefined>();
  const misses: string[] = [];
  for (const q of quotes) {
    const key = `${q.base ?? ''}:${q.file}`;
    if (!files.has(key)) files.set(key, fileLines(root, q.base, q.file, ws));
    const lines = files.get(key);
    if (quoteLine(lines, q.line, q.text) === undefined) misses.push(`quote not found: ${q.at}`);
  }
  const summary = `quote: ${quotes.length - misses.length} found, ${misses.length} not found`;
  return { text: [...misses, summary].join('\n'), code: misses.length > 0 ? 1 : 0 };
}
