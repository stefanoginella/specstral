import { posix } from 'node:path';
import { Quotes, SECRET_FILE, citations, fingerprint } from '../baseline/record.ts';
import { fileLines } from '../commands/quote.ts';
import type { Workspace } from '../workspace.ts';
import { unwrap, type Block, type Review, type Vote } from './form.ts';
import type { Checked } from './state.ts';

// The quote check of a saved result (.specstral/architecture/review-results.md ## Quotes).

// `<file:line> "`, also with a closing backtick or a colon after the line. A URL, or digits alone (a
// time, an IP address), is no path.
const CITE = /(?<![^\s"'`])(?!(?:[^\s"'`]*:\/\/[^\s"'`]*|[([]*[\d.:-]+)(?:`|:? ))([^\s"'`]+):(\d+)(?:-(\d+))?(`?:?) "/g;
const MARK = '[quote not found]';

// A path with the commit before it, for a line that the diff removed: `<base>:<file>`.
function split(path: string): { base?: string; file: string } {
  const m = /^([0-9a-f]{7,64}):(.+)$/.exec(path);
  return m ? { base: m[1]!, file: m[2]! } : { file: path };
}

// The files of one result, also at a base commit. Only the name tells a secret file: no scan ran.
export class ResultQuotes extends Quotes {
  constructor(root: string, ws: Workspace | undefined) {
    super(root, ws, new Set());
  }

  override isSecret(path: string): boolean {
    return super.isSecret(split(path).file);
  }

  // One form per file, so that `./src/a.ts` and `src/a.ts` give the same fingerprint.
  override path(cited: string): string {
    const { base, file } = split(super.path(cited));
    return `${base === undefined ? '' : `${base}:`}${posix.normalize(file)}`;
  }

  protected override read(path: string): string[] | undefined {
    const { base, file } = split(path);
    return fileLines(this.root, base, file, this.ws);
  }

  // An empty quote is in each line, so it is no evidence.
  override find(file: string, line: number, text: string, end?: number): number | undefined {
    return text.trim() === '' ? undefined : super.find(file, line, text, end);
  }
}

// A text with a mark after each citation whose quote is not found; wrong names their file:line.
export function markQuotes(text: string, quotes: ResultQuotes): { text: string; wrong: string[] } {
  const misses = citations(text, quotes, CITE).filter((c) => !c.found);
  let out = '';
  let from = 0;
  for (const { stop } of misses) {
    out += `${text.slice(from, stop)} ${MARK}`;
    from = stop;
  }
  return { text: out + text.slice(from), wrong: misses.map((c) => c.at) };
}

// The location with the line on which its quote is found, and the fingerprint of that line; or the
// location as rejected. The fingerprint has no base commit: a removed line that comes back is the
// same finding.
function locate(block: Block, quotes: ResultQuotes): Pick<Checked, 'location' | 'quote' | 'fingerprint' | 'rejected'> {
  const { location, quote } = block;
  const plain = unwrap(quote);
  const print = (path: string, line?: number) => fingerprint(split(path).file, block.bugClass, line === undefined ? undefined : quotes.lines(path), line);
  const m = /^(.+?):(\d+)(?:-(\d+))?$/.exec(location);
  if (!m) {
    const path = quotes.path(location);
    return plain === SECRET_FILE && quotes.isSecret(path) ? { location: path, quote: plain, fingerprint: print(path) } : { location: path, quote, rejected: path };
  }
  const path = quotes.path(m[1]!);
  // The backticks around a quote are a part of it only when the line holds them.
  for (const text of new Set([quote, plain])) {
    const line = quotes.find(path, Number(m[2]), text, m[3] === undefined ? undefined : Number(m[3]));
    if (line !== undefined) return { location: `${path}:${line}`, quote: text, fingerprint: print(path, line) };
  }
  const at = `${path}${location.slice(m[1]!.length)}`;
  return { location: at, quote, rejected: at };
}

// The answers of a re-review after the quote check, and one problem line per wrong quote.
export function checkAnswers(answers: Review['answers'], quotes: ResultQuotes): { answers: Review['answers']; misses: string[] } {
  const checked = answers.map(({ id, text }) => ({ id, ...markQuotes(text, quotes) }));
  return {
    answers: checked.map(({ id, text }) => ({ id, text })),
    misses: checked.flatMap(({ id, wrong }) => wrong.map((at) => `answer ${id}: quote not found: ${at}`)),
  };
}

// The location of an `other defect:` that has no line, which only a secret file can have.
const OTHER_SECRET = /^\S+ ([^\s"][^"]*?)(?:(?<!:\d+(?:-\d+)?[`:]?) "secret file"| \(secret file\)):/;

// One problem line per wrong quote of a vote.
export function checkVote({ evidence, otherDefect = '' }: Vote, quotes: ResultQuotes): string[] {
  const cited = OTHER_SECRET.exec(otherDefect)?.[1];
  const path = cited === undefined ? undefined : quotes.path(unwrap(cited));
  const noSecret = path === undefined || quotes.isSecret(path) ? [] : [path];
  return [
    ...markQuotes(evidence, quotes).wrong.map((at) => `vote, evidence: quote not found: ${at}`),
    ...[...noSecret, ...markQuotes(otherDefect, quotes).wrong].map((at) => `vote, other defect: quote not found: ${at}`),
  ];
}

// The findings of a reviewer after the quote check, and one problem line per wrong quote.
export function checkFindings(blocks: Review['blocks'], quotes: ResultQuotes): { findings: Checked[]; misses: string[] } {
  const misses: string[] = [];
  const findings = blocks.map((block, i) => {
    const place = locate(block, quotes);
    const rationale = markQuotes(block.rationale, quotes);
    if (place.rejected !== undefined) misses.push(`block ${i + 1}, location: quote not found: ${place.rejected}`);
    misses.push(...rationale.wrong.map((at) => `block ${i + 1}, rationale: quote not found: ${at}`));
    return { ...block, ...place, rationale: rationale.text, wrong: rationale.wrong };
  });
  return { findings, misses };
}
