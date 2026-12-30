import { posix } from 'node:path';
import { Quotes, SECRET_FILE, citations, fingerprint } from '../baseline/record.ts';
import { fileLines } from '../commands/quote.ts';
import type { Workspace } from '../workspace.ts';
import { splitOther, unwrap, type Block, type Review, type Vote } from './form.ts';
import type { Checked } from './state.ts';

// The quote check of a saved result (.specstral/architecture/review-results.md ## Quotes).

// `<file:line> "`, also with a closing backtick or a colon after the line. A URL, localhost with a port,
// or digits alone (a time, an IP address), is no path. VOTE_CITE of the baseline review
// (src/baseline/record.ts) excludes a URL or digits only before a backtick or a colon, not before a plain
// space, and knows no localhost; it stays as it is, because the baseline review does not change
// (I-010 D-04).
const CITE = /(?<![^\s"'`])(?!(?:[^\s"'`]*:\/\/[^\s"'`]*|[([]*(?:localhost:)?[\d.:-]+)(?:`|:? ))([^\s"'`]+):(\d+)(?:-(\d+))?(`?:?) "/g;
const MARK = '[quote not found]';
const REDACTED = '[redacted]';

// A quote that is not found: its problem line, its file, and whether the file is a secret one or the quote
// is the text for one. The caller then says how a secret file is cited, not where to read the line.
export interface Miss {
  line: string;
  file: string;
  secret: boolean;
}
type Wrong = Pick<Miss, 'file' | 'secret'> & { at: string };

const missOf = (where: string, { at, file, secret }: Wrong): Miss => ({ line: `${where}: quote not found: ${at}`, file, secret });

// A path with the commit before it, for a line that the diff removed: `<base>:<file>`.
function split(path: string): { base?: string; file: string } {
  const m = /^([0-9a-f]{7,64}):(.+)$/s.exec(path);
  return m ? { base: m[1]!, file: m[2]! } : { file: path };
}

// The file of a location: without its base commit and its lines.
export const fileOf = (location: string) => split(location.replace(/:\d+(?:-\d+)?$/, '')).file;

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

  // An empty quote is in each line, so it is no evidence; and no file has a line 0.
  override find(file: string, line: number, text: string, end?: number): number | undefined {
    return text.trim() === '' || line < 1 ? undefined : super.find(file, line, text, end);
  }

  wrong(at: string, path: string, quote: string): Wrong {
    return { at, file: split(path).file, secret: this.isSecret(path) || quote === SECRET_FILE };
  }
}

// A text with a mark after each citation whose quote is not found. The quote of a secret file can be a line
// of it, so it is redacted, up to the last `"` before the next citation: a value can hold a `"` too.
function markQuotes(text: string, quotes: ResultQuotes): { text: string; wrong: Wrong[] } {
  const all = citations(text, quotes, CITE);
  const wrong: Wrong[] = [];
  let out = '';
  let from = 0;
  for (const [i, { start, stop, at, found }] of all.entries()) {
    if (found) continue;
    const path = at.replace(/:\d+(?:-\d+)?$/, '');
    const open = text.indexOf('"', start);
    wrong.push(quotes.wrong(at, path, text.slice(open + 1, stop - 1)));
    if (quotes.isSecret(path)) {
      const close = text.lastIndexOf('"', (all[i + 1]?.start ?? text.length) - 1);
      out += `${text.slice(from, open)}"${REDACTED}" ${MARK}`;
      from = close > open ? close + 1 : stop;
    } else {
      out += `${text.slice(from, stop)} ${MARK}`;
      from = stop;
    }
  }
  return { text: out + text.slice(from), wrong };
}

// The place of a finding whose location quote is not found.
function reject(at: string, path: string, quote: string, quotes: ResultQuotes): Place {
  return { location: at, quote: quotes.isSecret(path) ? REDACTED : quote, rejected: at, wrong: quotes.wrong(at, path, unwrap(quote)) };
}

type Place = Pick<Checked, 'location' | 'quote' | 'fingerprint' | 'rejected'> & { wrong?: Wrong };

// The location with the line on which its quote is found, and the fingerprint of that line; or the
// location as rejected. The fingerprint has no base commit: a removed line that comes back is the
// same finding.
function locate(block: Block, quotes: ResultQuotes): Place {
  const { location, quote } = block;
  const plain = unwrap(quote);
  const print = (path: string, line?: number) => fingerprint(split(path).file, block.bugClass, line === undefined ? undefined : quotes.lines(path), line);
  const m = /^(.+?):(\d+)(?:-(\d+))?$/s.exec(location);
  if (!m) {
    const path = quotes.path(location);
    return plain === SECRET_FILE && quotes.isSecret(path) ? { location: path, quote: plain, fingerprint: print(path) } : reject(path, path, quote, quotes);
  }
  const path = quotes.path(m[1]!);
  // The backticks around a quote are a part of it only when the line holds them.
  for (const text of new Set([quote, plain])) {
    const line = quotes.find(path, Number(m[2]), text, m[3] === undefined ? undefined : Number(m[3]));
    if (line !== undefined) return { location: `${path}:${line}`, quote: text, fingerprint: print(path, line) };
  }
  return reject(`${path}${location.slice(m[1]!.length)}`, path, quote, quotes);
}

// The answers of a re-review after the quote check, and its wrong quotes.
export function checkAnswers(answers: Review['answers'], quotes: ResultQuotes): { answers: Review['answers']; misses: Miss[] } {
  const checked = answers.map(({ id, text }) => ({ id, ...markQuotes(text, quotes) }));
  return {
    answers: checked.map(({ id, text }) => ({ id, text })),
    misses: checked.flatMap(({ id, wrong }) => wrong.map((w) => missOf(`answer ${id}`, w))),
  };
}

// The location of an `other defect:`, less its number, that has no line, which only a secret file can have.
const OTHER_SECRET = /^\S+ ([^\s"][^"]*?)(?:(?<!:\d+(?:-\d+)?[`:]?) "secret file"| \(secret file\)):/;

// The wrong quotes of a vote.
export function checkVote({ evidence, trigger = '', otherDefect = '' }: Vote, quotes: ResultQuotes): Miss[] {
  const cited = OTHER_SECRET.exec(splitOther(otherDefect).text)?.[1];
  const path = cited === undefined ? undefined : quotes.path(unwrap(cited));
  const noSecret = path === undefined || quotes.isSecret(path) ? [] : [quotes.wrong(path, path, SECRET_FILE)];
  return [
    ...markQuotes(evidence, quotes).wrong.map((w) => missOf('vote, evidence', w)),
    ...markQuotes(trigger, quotes).wrong.map((w) => missOf('vote, trigger', w)),
    ...[...noSecret, ...markQuotes(otherDefect, quotes).wrong].map((w) => missOf('vote, other defect', w)),
  ];
}

// The findings of a reviewer after the quote check, and its wrong quotes.
export function checkFindings(blocks: Review['blocks'], quotes: ResultQuotes): { findings: Checked[]; misses: Miss[] } {
  const misses: Miss[] = [];
  const findings = blocks.map((block, i) => {
    const { wrong: missed, ...place } = locate(block, quotes);
    if (missed) misses.push(missOf(`block ${i + 1}, location`, missed));
    const wrong: string[] = [];
    // The rejected quote of a secret file can stand in the texts with no citation too.
    const value = place.quote === REDACTED ? unwrap(block.quote) : '';
    const marked = (name: string, given: string) => {
      const checked = markQuotes(value.length < 4 || value === SECRET_FILE ? given : given.replaceAll(value, REDACTED), quotes);
      misses.push(...checked.wrong.map((w) => missOf(`block ${i + 1}, ${name}`, w)));
      wrong.push(...checked.wrong.map((w) => w.at));
      return checked.text;
    };
    const description = marked('description', block.description);
    const threat = block.threatModel === undefined ? {} : { threatModel: marked('threat model', block.threatModel) };
    return { ...block, ...place, description, ...threat, rationale: marked('rationale', block.rationale), wrong };
  });
  return { findings, misses };
}
