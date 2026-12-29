import { realpathSync } from 'node:fs';
import { isAbsolute, relative, sep } from 'node:path';
import { redact } from './patterns.ts';
import { fileLines, quoteLine } from '../commands/quote.ts';
import { LIMIT, Refusal, isSecretFile, refused } from '../commands/target.ts';
import type { Workspace } from '../workspace.ts';
import { SEVERITIES, decodePath, encodePath, lastSession, sha12, topOf, type Finding, type Scope, type Session, type Severity, type State, type Unit, type Vote } from './state.ts';
import { budgetLine, fit, methodsOf, roundOf, tryKey } from './spawn.ts';
import { OVER, areaFinder, areaHits, charsOf, hitsOf, unitChars, unitLine } from './units.ts';

// `specstral baseline record` (.specstral/architecture/baseline-review.md ## Verb, ## Findings): one
// agent's return on stdin, after its header line. The quote check of `specstral quote` on each
// location and each cited quote, the fingerprint and dedup (M-016 D-05, D-17), the verifiers due
// from the reserve (D-07), and the units of the files a lens did not read (D-11). The state keeps no
// quote and no line of the reviewed code (D-14).

const FIELDS = ['lens', 'location', 'quote', 'bug class', 'severity', 'confidence', 'pre-existing', 'description', 'threat model', 'rationale', 'fix'] as const;
const REQUIRED = FIELDS.filter((f) => f !== 'threat model');
export const METHODS = { reproduce: '1 reproduce', trace: '2 trace', spec: '3 spec' } as const;
// The bug class of a verifier's `other defect:` lead.
export const LEAD = 'verifier-lead';
export const SECRET_FILE = 'secret file';

// The quote check of the run: a file read once, never a secret file.
export class Quotes {
  private files = new Map<string, string[] | undefined>();
  protected root: string;
  protected ws: Workspace | undefined;
  private secrets: Set<string>;
  constructor(root: string, ws: Workspace | undefined, secrets: Set<string>) {
    this.root = root;
    this.ws = ws;
    this.secrets = secrets;
  }

  isSecret(path: string): boolean {
    return this.secrets.has(path) || isSecretFile(path);
  }

  // A cited path as it is, or in the encoded form of a path field (M-016 D-27); an absolute path
  // under the project root as its project-relative path (Q-020).
  path(cited: string): string {
    const raw = this.own(cited);
    const decoded = this.own(decodePath(cited));
    if (decoded === raw || this.isSecret(raw) || this.lines(raw) !== undefined) return raw;
    return decoded;
  }

  // An absolute path under the root, also through a symlink, as its path from the root; any other
  // path as it is, so that an absolute path outside the root stays no evidence.
  private own(path: string): string {
    if (!isAbsolute(path)) return path;
    let real = path;
    try {
      real = realpathSync(path);
    } catch {
      // A missing file: only its cited form can be under the root.
    }
    for (const candidate of [path, real]) {
      const rel = relative(this.root, candidate);
      if (rel !== '' && rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel)) return rel.split(sep).join('/');
    }
    return path;
  }

  lines(file: string): string[] | undefined {
    if (this.isSecret(file)) return undefined;
    if (!this.files.has(file)) this.files.set(file, this.read(file));
    return this.files.get(file);
  }

  protected read(file: string): string[] | undefined {
    return fileLines(this.root, undefined, file, this.ws);
  }

  // The line that holds the quote near the cited line, or undefined. With an end line, a line of
  // the range <line>-<end> that holds it, or the range itself when the quote spans its lines.
  find(file: string, line: number, text: string, end?: number): number | undefined {
    const lines = this.lines(file);
    if (lines && end !== undefined && end > line) {
      const last = Math.min(end, lines.length);
      for (let at = Math.max(line, 1); at <= last; at++) if (lines[at - 1]!.includes(text)) return at;
      const flat = (t: string) => t.replace(/\s+/g, ' ').trim();
      if (flat(lines.slice(line - 1, last).join(' ')).includes(flat(text))) return line;
    }
    return quoteLine(lines, line, text);
  }
}

// The positions of the `"` that can close a quote opened at open: followed by the end, a space, or
// a punctuation mark; with after, only those followed by that text.
function closings(text: string, open: number, after?: string): number[] {
  const out: number[] = [];
  for (let j = text.indexOf('"', open + 1); j >= 0; j = text.indexOf('"', j + 1)) {
    if (after !== undefined ? text.startsWith(after, j + 1) : j + 1 === text.length || /[\s;,.):!?\]]/.test(text[j + 1]!)) out.push(j);
  }
  return out;
}

// A citation `<file:line> "` or `<file:line>-<line> "`; a path may hold brackets and parentheses.
const CITE = /([^\s"'`]+):(\d+)(?:-(\d+))? "/g;
// The same in the evidence of a vote, also with the closing backtick or a colon after the line; in
// these two forms, a URL, or digits alone (a time, an IP address), is no path.
const VOTE_CITE = /(?<![^\s"'`])(?!(?:[^\s"'`]*:\/\/[^\s"'`]*|[([]*[\d.:-]+)(?:`|: ))([^\s"'`]+):(\d+)(?:-(\d+))?(`?:?) "/g;

const count = (text: string, c: string) => text.split(c).length - 1;

// The cited path without the opening brackets of the text around it, as in `(src/a.ts:3 "x")`: a
// leading `(` or `[` that the path does not close is no part of it.
function trimOpen(path: string): string {
  let p = path;
  while ((p[0] === '(' && count(p, '(') > count(p, ')')) || (p[0] === '[' && count(p, '[') > count(p, ']'))) p = p.slice(1);
  return p;
}

export interface Citation {
  // From the start of its path to the end of its quote, which is the end of the text when nothing
  // closes the quote.
  start: number;
  stop: number;
  // The `<file:line>`, and the text between it and the space before the quote.
  at: string;
  after: string;
  found: boolean;
}

// Each `<file:line> "<quote>"` of a text. With quotes, each quote is checked: the longest quote that
// the file holds near its line wins.
export function citations(text: string, quotes: Quotes | undefined, cite: RegExp): Citation[] {
  const out: Citation[] = [];
  cite.lastIndex = 0;
  for (let m = cite.exec(text); m; m = cite.exec(text)) {
    const token = trimOpen(m[1]!);
    const start = m.index + m[1]!.length - token.length;
    const path = quotes ? quotes.path(token) : decodePath(token);
    const at = `${path}:${m[2]}${m[3] !== undefined ? `-${m[3]}` : ''}`;
    const open = m.index + m[0].length - 1;
    const ends = closings(text, open);
    let end = ends[0];
    let known = true;
    if (quotes) {
      const last = m[3] === undefined ? undefined : Number(m[3]);
      const found = [...ends].reverse().find((j) => quotes.find(path, Number(m[2]), text.slice(open + 1, j), last) !== undefined);
      known = found !== undefined;
      if (known) end = found;
    }
    const stop = end === undefined ? text.length : end + 1;
    out.push({ start, stop, at, after: m[4] ?? '', found: known });
    cite.lastIndex = stop;
  }
  return out;
}

// The text with each `<file:line> "<quote>"` cut to its file:line (M-016 D-14); misses names the
// file:line of each quote that is not found.
export function cut(text: string, quotes?: Quotes, cite = CITE): { text: string; misses: string[] } {
  const misses: string[] = [];
  let out = '';
  let from = 0;
  for (const c of citations(text, quotes, cite)) {
    if (!c.found) misses.push(c.at);
    out += `${text.slice(from, c.start)}${c.at}${c.after}`;
    from = c.stop;
  }
  return { text: `${out}${text.slice(from)}`.replace(/\s+/g, ' ').trim(), misses };
}

// The fingerprint of a flagged line (M-016 D-05, D-17): the path from the repo root, the bug class,
// and the whole line with all whitespace removed; `:<n>`, the rank of the line among the lines of
// the file with the same text. A secret file hashes `secret file` as its line, an imported result
// on a whole file `whole file` (M-018).
export function fingerprint(repoPath: string, bugClass: string, lines: string[] | undefined, line: number | undefined, whole = SECRET_FILE): string {
  if (!lines || line === undefined) return `${sha12(`${repoPath}\0${bugClass}\0${whole}`)}:1`;
  const flat = (l: string) => l.replace(/\s/g, '');
  const text = flat(lines[line - 1]!);
  const n = 1 + lines.slice(0, line - 1).filter((l) => flat(l) === text).length;
  return `${sha12(`${repoPath}\0${bugClass}\0${text}`)}:${n}`;
}

export function parseSeverity(text: string | undefined): Severity | undefined {
  return SEVERITIES.find((s) => s.toLowerCase() === (text ?? '').trim().toLowerCase());
}

interface LensReturn {
  blocks: Map<string, string>[];
  notRead: string[];
}

// The block format of plugin/agents/reviewer.md ## Return with the fix: line of a baseline brief
// (M-016 D-15): each block with all its fields, then the Checked: and Files not read: lines; the
// lines after them are no part of the shape (baseline-findings.md ## Findings).
export function parseLens(body: string[]): LensReturn | undefined {
  const lines = body.filter((l) => l.trim() !== '');
  const checked = lines.findIndex((l, i) => /^Checked:\s*\S/.test(l) && /^Files not read:/.test(lines[i + 1] ?? ''));
  if (checked < 0) return undefined;
  const notRead = /^Files not read:\s*(.*)$/.exec(lines[checked + 1]!)!;
  const blocks: Map<string, string>[] = [];
  let none = false;
  let last: string | undefined;
  for (const line of lines.slice(0, checked)) {
    const start = /^- lens:\s*(.*)$/.exec(line);
    if (start) {
      blocks.push(new Map([['lens', start[1]!.trim()]]));
      last = 'lens';
      continue;
    }
    const block = blocks.at(-1);
    const field = /^\s+([a-z][a-z -]*?):\s?(.*)$/.exec(line);
    if (block && field && (FIELDS as readonly string[]).includes(field[1]!)) {
      block.set(field[1]!, field[2]!.trim());
      last = field[1];
    } else if (block && last !== undefined && /^\s/.test(line)) {
      block.set(last, `${block.get(last)} ${line.trim()}`);
    } else if (line.trim() === 'No findings.') {
      none = true;
    }
  }
  if (blocks.length === 0 && !none) return undefined;
  for (const b of blocks) {
    if (REQUIRED.some((k) => !b.get(k))) return undefined;
    if (!parseSeverity(b.get('severity')) || !/^(high|medium|low)$/i.test(b.get('confidence')!) || !/^(yes|no)$/i.test(b.get('pre-existing')!)) return undefined;
  }
  const list = notRead[1]!.trim();
  return { blocks, notRead: list === '' || list === 'none' ? [] : list.split(/,\s*/).filter((p) => p !== '') };
}

const VOTE_KEYS = ['verdict', 'method', 'severity', 'evidence', 'trigger', 'closed', 'test path', 'test result', 'test text', 'other defect'];

// The first line of a fenced code block, also as a list item.
const FENCE = /^(?:(?:[-*+]|\d+[.)])\s+)*(`{3,}|~{3,})[^`]*$/;

// The block of plugin/agents/verifier.md ## Return: its fields, the indented test text skipped. The
// evidence also takes the lines below it, up to the next field (baseline-findings.md `- Verifiers`):
// joined with a space, so that a citation wrapped before its quote still gets the quote check; each
// list item keeps its marker. In the evidence, a field that the vote already gave is text, and a
// fenced block is left out: it can hold reviewed code. A remark in parentheses after the method or
// the severity is dropped.
function parseVote(body: string[]): Map<string, string> | undefined {
  const fields = new Map<string, string>();
  let last: string | undefined;
  let fence: string | undefined;
  for (const line of body) {
    let text = line.trim();
    if (fence !== undefined) {
      if (text.startsWith(fence) && /^(`+|~+)$/.test(text)) fence = undefined;
      continue;
    }
    const m = /^([a-z][a-z ]*?):\s?(.*)$/.exec(line);
    if (m && VOTE_KEYS.includes(m[1]!) && !(last === 'evidence' && fields.has(m[1]!))) {
      last = m[1]!;
      text = m[2]!.trim();
      fields.set(last, last === 'evidence' ? '' : text);
    }
    if (last !== 'evidence') continue;
    fence = FENCE.exec(text)?.[1];
    if (fence !== undefined) continue;
    fields.set(last, `${fields.get(last)!} ${text}`.trim());
  }
  for (const k of ['method', 'severity']) if (fields.has(k)) fields.set(k, fields.get(k)!.replace(/ \(.*$/, ''));
  for (const k of ['verdict', 'method', 'severity', 'evidence', 'other defect']) if (!fields.get(k)) return undefined;
  // List markers alone, dashes or numbers, are no evidence.
  if (!/\p{L}/u.test(fields.get('evidence')!)) return undefined;
  if (!/^(confirmed|plausible|refuted)$/.test(fields.get('verdict')!)) return undefined;
  if (fields.get('verdict') === 'plausible' && !fields.get('trigger')) return undefined;
  if (!(Object.values(METHODS) as string[]).includes(fields.get('method')!) || !parseSeverity(fields.get('severity'))) return undefined;
  return fields;
}

export interface Context {
  root: string;
  ws: Workspace | undefined;
  scope: Scope;
  state: State;
}

interface Out {
  found: string[];
  deferred: string[];
}

// The stored agent text of a finding with each credential-pattern match as `[redacted]` (M-016
// D-30); true when one was.
export function redactFinding(f: Finding): boolean {
  let changed = false;
  const clean = (text: string) => {
    const out = redact(text);
    if (out !== text) changed = true;
    return out;
  };
  f.lens = clean(f.lens);
  f.description = clean(f.description);
  f.rationale = clean(f.rationale);
  if (f.threat !== undefined) f.threat = clean(f.threat);
  f.fix = clean(f.fix);
  return changed;
}

export function newId(state: State): string {
  return `F-${String(state.nextFinding++).padStart(2, '0')}`;
}

// The path of a file in its repo: below the workspace path for a client file.
export function repoPath(ctx: Context, file: string): string {
  const prefix = ctx.scope.repo.prefix;
  return prefix !== '' && file.startsWith(prefix) ? file.slice(prefix.length) : file;
}

// A finding of a reviewer block, of a lens unit or of a free-form import's normalizer (M-018): its
// location quote found, fingerprinted, and not a duplicate; or the rejected line; or undefined for a
// duplicate. With keep, a duplicate comes back too, for the caller to match (M-020).
export function lensFinding(ctx: Context, quotes: Quotes, unit: string, b: Map<string, string>, keep = false): Finding | string | undefined {
  const location = b.get('location')!;
  const quote = b.get('quote')!;
  const bugClass = b.get('bug class')!;
  const rejected = `rejected: quote not found: ${encodePath(location)}`;
  const at = /^(.+):(\d+)$/.exec(location);
  let file: string;
  let lines: string[] | undefined;
  let line: number | undefined;
  if (!at) {
    file = quotes.path(location);
    if (quote !== SECRET_FILE || !quotes.isSecret(file)) return rejected;
  } else {
    file = quotes.path(at[1]!);
    lines = quotes.lines(file);
    line = quotes.find(file, Number(at[2]), quote);
    if (line === undefined) return rejected;
  }
  // A rationale quote that is not found rejects the finding too (review.md ## Pipeline).
  const rationale = cut(b.get('rationale')!, quotes);
  if (rationale.misses.length > 0) return `rejected: quote not found: ${encodePath(rationale.misses[0]!)}`;
  const print = fingerprint(repoPath(ctx, file), bugClass, lines, line);
  if (!keep && ctx.state.findings.some((f) => f.fingerprint === print)) return undefined;
  const threat = b.get('threat model');
  return {
    id: '',
    unit,
    lens: b.get('lens')!,
    severity: parseSeverity(b.get('severity'))!,
    confidence: b.get('confidence')!.toLowerCase(),
    preExisting: b.get('pre-existing')!.toLowerCase(),
    location: line === undefined ? file : `${file}:${line}`,
    bugClass,
    description: cut(b.get('description')!).text,
    rationale: rationale.text,
    ...(threat ? { threat: cut(threat).text } : {}),
    fix: cut(b.get('fix')!).text,
    fingerprint: print,
    votes: [],
  };
}

// The units of the files that a lens did not read (M-016 D-11): no secret file, only the files of
// the scan, each in the area that holds it, pending while the lens agents left have room, else
// deferred. The whole-state maps are built once per record, not per path.
function notReadUnits(ctx: Context, quotes: Quotes, session: Session, unit: Unit, paths: string[], out: Out): void {
  const { state } = ctx;
  const byPath = new Map(state.files.map((f) => [f.path, f]));
  const ids = new Set(state.units.map((u) => u.id));
  const areaOf = areaFinder(state.areas, topOf(ctx.scope));
  const waiting = state.units.filter((u) => u.status === 'pending' && !u.out).length;
  const spawned = state.units.filter((u) => u.out).length;
  let room = session.budget!.lens - (session.moved ?? 0) - session.spent.lens - spawned - waiting;
  const added: Unit[] = [];
  for (const entry of paths) {
    const named = entry.replace(/\s*\([^)]*\)\s*$/, '').trim();
    const path = byPath.has(named) ? named : decodePath(named);
    if (/\(secret file\)\s*$/.test(entry) || quotes.isSecret(path)) continue;
    const file = byPath.get(path);
    const id = `${path}#${unit.group}`;
    if (!file || ids.has(id)) continue;
    ids.add(id);
    const status = file.chars > LIMIT ? OVER : room > 0 ? 'pending' : 'deferred';
    if (status === 'pending') room--;
    const u: Unit = { id, area: areaOf(path), group: unit.group, files: [path], status };
    state.units.push(u);
    added.push(u);
  }
  if (added.length === 0) return;
  const hits = areaHits(state);
  const chars = charsOf(state);
  for (const u of added) {
    if (u.status === 'pending') out.found.push(unitLine(u, unitChars(chars, u), hitsOf(hits, u)));
    else if (u.status === 'deferred') out.deferred.push(`deferred: ${encodePath(u.id)}`);
    else out.found.push(`not run: ${encodePath(u.id)} ${u.status.slice('not run: '.length)}`);
  }
}

// The finding of an earlier run that a lens finding is (M-020.AC-04): the same fingerprint drops it,
// and a fixed one opens again under its ID; a revalidated finding that its round finds open, of the
// same file and bug class, whose flagged line is gone and whose open vote cites the lens finding's
// line, takes its location and fingerprint. True when the lens finding is no new finding.
function earlier(ctx: Context, quotes: Quotes, f: Finding, block: number, out: Out): boolean {
  const { state } = ctx;
  const same = state.findings.find((g) => g.fingerprint === f.fingerprint);
  if (same) {
    if (same.closed?.startsWith('fixed')) {
      const round = same.closedIn;
      delete same.closed;
      delete same.closedIn;
      delete same.recheck;
      same.votes = same.votes.filter((v) => v.round === undefined || v.round !== round);
      same.location = f.location;
      out.found.push(`reopened: ${same.id} ${encodePath(f.location)} (block ${block + 1})`);
    }
    return true;
  }
  const run = state.runs?.length;
  if (!run) return false;
  const file = f.location.replace(/:\d+$/, '');
  const cites = (text: string) => [...text.matchAll(/([^\s"'`(\[]+):(\d+)/g)].some((m) => `${quotes.path(m[1]!)}:${m[2]}` === f.location);
  const lines = quotes.lines(file);
  const gone = (g: Finding) => !lines || !lines.some((_, at) => fingerprint(repoPath(ctx, file), g.bugClass, lines, at + 1) === g.fingerprint);
  const moved = state.findings.find((g) => g.recheck === run && !g.closed && g.location.replace(/:\d+$/, '') === file && g.bugClass === f.bugClass && roundOf(g, run) === 'open' && g.votes.some((v) => v.round === run && v.verdict !== 'refuted' && cites(v.evidence)) && gone(g));
  if (!moved) return false;
  moved.location = f.location;
  moved.fingerprint = f.fingerprint;
  out.found.push(`moved: ${moved.id} ${encodePath(f.location)} (block ${block + 1})`);
  return true;
}

function recordLens(ctx: Context, quotes: Quotes, session: Session, unit: Unit, body: string[], out: Out): void {
  session.spent.lens++;
  delete unit.out;
  const parsed = parseLens(body);
  if (!parsed) {
    out.found.push('return: no shape');
    unit.tries = (unit.tries ?? 0) + 1;
    // A second return with no shape ends the unit (M-016 D-22).
    if (unit.tries >= 2) {
      unit.status = 'not run: no return shape';
      out.found.push(`not run: ${encodePath(unit.id)} no return shape`);
    }
    return;
  }
  unit.status = 'covered';
  // The files as the lens read them: a later scan compares them (M-020).
  const hashes = new Map(ctx.state.files.map((f) => [f.path, f.hash]));
  unit.hashes = Object.fromEntries(unit.files.flatMap((p) => (hashes.get(p) === undefined ? [] : [[p, hashes.get(p)!]])));
  delete unit.changed;
  // Each new finding names its block of the return, so the session briefs its verifiers with it.
  parsed.blocks.forEach((b, i) => {
    const f = lensFinding(ctx, quotes, unit.id, b, true);
    if (typeof f === 'string') out.found.push(f);
    else if (f && earlier(ctx, quotes, f, i, out)) return;
    else if (f) {
      f.id = newId(ctx.state);
      ctx.state.findings.push(f);
      out.found.push(`finding: ${f.id} ${encodePath(f.location)} ${f.bugClass} (block ${i + 1})`);
      if (redactFinding(f)) out.found.push(`redacted: ${f.id}`);
    }
  });
  notReadUnits(ctx, quotes, session, unit, parsed.notRead, out);
}

const OTHER = /^(Critical|High|Medium|Low) ([^\s"]+):(\d+)(?:-(\d+))? "/i;

// A verifier's vote, its quotes checked; a vote whose quote is not found has no shape (review.md
// ## Pipeline). Its `other defect:` becomes a listed lead.
function recordVote(ctx: Context, quotes: Quotes, session: Session, finding: Finding, method: string, body: string[], out: Out): void {
  session.spent.verifiers++;
  finding.out = (finding.out ?? []).filter((m) => m !== method);
  const fields = parseVote(body);
  const used = fields?.get('method');
  const evidence = fields && cut(fields.get('evidence')!, quotes, VOTE_CITE);
  let lead: Finding | undefined;
  let leadOk = true;
  const other = fields?.get('other defect');
  if (other !== undefined && other !== 'none') {
    const m = OTHER.exec(other);
    const open = m ? m[0].length - 1 : -1;
    const last = m?.[4] === undefined ? undefined : Number(m[4]);
    const cited = m && quotes.path(m[2]!);
    const end = m ? [...closings(other, open, ': ')].reverse().find((j) => quotes.find(cited!, Number(m[3]), other.slice(open + 1, j), last) !== undefined) : undefined;
    if (!m || end === undefined) leadOk = false;
    else {
      const file = cited!;
      const lines = quotes.lines(file);
      const line = quotes.find(file, Number(m[3]), other.slice(open + 1, end), last)!;
      const print = fingerprint(repoPath(ctx, file), LEAD, lines, line);
      if (!ctx.state.findings.some((f) => f.fingerprint === print)) {
        lead = { id: '', unit: finding.unit, lens: 'verifier', severity: parseSeverity(m[1])!, confidence: 'low', preExisting: 'no', location: `${file}:${line}`, bugClass: LEAD, description: cut(other.slice(end + 3)).text, rationale: `the ${method} verifier of ${finding.id}`, fix: '', fingerprint: print, lead: true, votes: [] };
      }
    }
  }
  const methodOk = used !== undefined && (method === 'any' || used === METHODS[method as keyof typeof METHODS]);
  if (!fields || !evidence || evidence.misses.length > 0 || !leadOk || !methodOk) {
    out.found.push('return: no shape');
    // A second return with no shape ends this verifier (M-016 D-22).
    const key = tryKey(method, finding.recheck);
    (finding.tries ??= {})[key] = (finding.tries[key] ?? 0) + 1;
    return;
  }
  const trigger = fields.get('trigger');
  const vote: Vote = { method, used: used!, verdict: fields.get('verdict') as Vote['verdict'], severity: parseSeverity(fields.get('severity'))!, evidence: redact(evidence.text), ...(trigger ? { trigger: redact(cut(trigger).text) } : {}) };
  // A revalidation vote (M-020): its round, and how a refuting vote closes the finding.
  if (finding.recheck !== undefined) {
    vote.round = finding.recheck;
    if (vote.verdict === 'refuted') vote.closed = /^false positive\b/i.test(fields.get('closed') ?? '') ? 'false positive' : 'fixed';
  }
  finding.votes.push(vote);
  if (finding.recheck !== undefined) closeRound(finding, finding.recheck);
  if (vote.evidence !== evidence.text || (trigger && vote.trigger !== cut(trigger).text)) out.found.push(`redacted: ${finding.id}`);
  if (lead) {
    lead.id = newId(ctx.state);
    ctx.state.findings.push(lead);
    out.found.push(`finding: ${lead.id} ${encodePath(lead.location)} ${LEAD} (block 1)`);
    if (redactFinding(lead)) out.found.push(`redacted: ${lead.id}`);
  }
}

// A revalidation round that closes its finding (M-020.AC-03): the one vote of a Medium, or 2 refuting
// votes of a panel; `false positive` only when every refuting vote says so, else `fixed`.
function closeRound(f: Finding, round: number): void {
  if (roundOf(f, round) !== 'closed') return;
  const refuted = f.votes.filter((v) => v.round === round && v.verdict === 'refuted');
  f.closed = refuted.every((v) => v.closed === 'false positive') ? `false positive: ${refuted[0]!.evidence}` : 'fixed';
  f.closedIn = round;
}

const NEXT = 'put the header line of the spawn: line first: agent: lens <unit id> or agent: verifier <F-##> <method>, then optional rotate: lines, then the return; run specstral baseline record again.';

// The optional `rotate: <credential name> (seen in <file:line>)` lines from line `from` on, blank
// lines skipped; each credential name that the state does not hold yet joins its list. Returns the
// index of the first other line.
export function rotateLines(state: State, lines: string[], from: number, next: string): number | Refusal {
  const rotate: string[] = [];
  let i = from;
  for (; i < lines.length && (lines[i]!.startsWith('rotate:') || lines[i]!.trim() === ''); i++) {
    if (lines[i]!.trim() === '') continue;
    const m = /^rotate: (\S+) \(seen in (.+)\)$/.exec(lines[i]!.trim());
    if (!m) return refused(`stdin line ${i + 1} is not "rotate: <credential name> (seen in <file:line>)".`, next);
    rotate.push(redact(`${m[1]} (seen in ${m[2]})`));
  }
  const names = new Set((state.rotate ?? []).map((r) => r.split(' ')[0]));
  for (const r of rotate) {
    if (names.has(r.split(' ')[0])) continue;
    names.add(r.split(' ')[0]);
    (state.rotate ??= []).push(r);
  }
  return i;
}

export function record(ctx: Context, input: string): string[] | Refusal {
  const { state } = ctx;
  const lines = input.split('\n').map((l) => l.replace(/\r$/, ''));
  let i = lines.findIndex((l) => l.trim() !== '');
  const header = i < 0 ? '' : lines[i]!.trim();
  const lens = /^agent: lens (.+)$/.exec(header);
  const verifier = /^agent: verifier (F-\d{2,}) (any|reproduce|trace|spec)$/.exec(header);
  if (!lens && !verifier) return refused('stdin starts with no header line "agent: lens <unit id>" or "agent: verifier <F-##> <method>".', NEXT);
  const session = lastSession(state);
  if (!session.budget) return refused('this session has no budget yet.', `run specstral baseline units${ctx.scope.path !== undefined ? ` ${ctx.scope.path}` : ''} first.`);
  // Only a spawn that `next` handed out and that has not returned (M-016 D-22).
  const handed = 'record only the return of a spawn: line of specstral baseline next, once.';
  const unit = lens && (state.units.find((u) => u.id === lens[1]) ?? state.units.find((u) => u.id === decodePath(lens[1]!)));
  if (lens && (!unit || !unit.out || unit.status.startsWith('not run'))) return refused(`lens ${lens[1]} is no spawn of specstral baseline next that is out.`, handed);
  const finding = verifier && state.findings.find((f) => f.id === verifier[1]);
  if (verifier) {
    const [, id, method] = verifier;
    if (!finding || !methodsOf(finding).includes(method!) || !finding.out?.includes(method!)) return refused(`verifier ${id} ${method} is no spawn of specstral baseline next that is out.`, handed);
  }
  const after = rotateLines(state, lines, i + 1, NEXT);
  if (after instanceof Refusal) return after;
  i = after;
  const quotes = new Quotes(ctx.root, ctx.ws, new Set(state.secrets));
  const out: Out = { found: [], deferred: [] };
  const body = lines.slice(i);
  if (unit) recordLens(ctx, quotes, session, unit, body, out);
  else recordVote(ctx, quotes, session, finding!, verifier![2]!, body, out);
  for (const id of fit(state, session)) out.deferred.push(`deferred: ${encodePath(id)}`);
  state.reported = false;
  return [...out.found, ...out.deferred, budgetLine(session)];
}
