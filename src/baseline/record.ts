import { createHash } from 'node:crypto';
import { fileLines, quoteLine } from '../commands/quote.ts';
import { LIMIT, isSecretFile, refused, type Refusal } from '../commands/target.ts';
import type { Workspace } from '../workspace.ts';
import { SEVERITIES, lastSession, topOf, type Finding, type Scope, type Session, type Severity, type State, type Unit, type Vote } from './state.ts';
import { areaHits, assign, riskOrder, unitChars } from './units.ts';

// `specstral baseline record` (.specstral/architecture/baseline-review.md ## Verb, ## Findings): one
// agent's return on stdin, after its header line. The quote check of `specstral quote` on each
// location and each cited quote, the fingerprint and dedup (M-016 D-05, D-17), the verifiers due
// from the reserve (D-07), and the units of the files a lens did not read (D-11). The state keeps no
// quote and no line of the reviewed code (D-14).

const FIELDS = ['lens', 'location', 'quote', 'bug class', 'severity', 'confidence', 'pre-existing', 'description', 'threat model', 'rationale', 'fix'] as const;
const REQUIRED = FIELDS.filter((f) => f !== 'threat model');
const METHODS = { reproduce: '1 reproduce', trace: '2 trace', spec: '3 spec' } as const;
const PANEL = ['reproduce', 'trace', 'spec'];
// The bug class of a verifier's `other defect:` lead.
export const LEAD = 'verifier-lead';
const SECRET_FILE = 'secret file';

// The quote check of the run: a file read once, never a secret file.
class Quotes {
  private files = new Map<string, string[] | undefined>();
  private root: string;
  private ws: Workspace | undefined;
  private secrets: Set<string>;
  constructor(root: string, ws: Workspace | undefined, secrets: Set<string>) {
    this.root = root;
    this.ws = ws;
    this.secrets = secrets;
  }

  isSecret(path: string): boolean {
    return this.secrets.has(path) || isSecretFile(path);
  }

  lines(file: string): string[] | undefined {
    if (this.isSecret(file)) return undefined;
    if (!this.files.has(file)) this.files.set(file, fileLines(this.root, undefined, file, this.ws));
    return this.files.get(file);
  }

  // The line that holds the quote near the cited line, or undefined.
  find(file: string, line: number, text: string): number | undefined {
    return quoteLine(this.lines(file), line, text);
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

const CITE = /([^\s"'`(\[]+):(\d+) "/g;

// The text with each `<file:line> "<quote>"` cut to its file:line (M-016 D-14). With quotes, each
// quote is checked: the longest quote that the file holds near its line wins; misses names the
// file:line of each quote that is not found.
function cut(text: string, quotes?: Quotes): { text: string; misses: string[] } {
  const misses: string[] = [];
  let out = '';
  let from = 0;
  CITE.lastIndex = 0;
  for (let m = CITE.exec(text); m; m = CITE.exec(text)) {
    const at = `${m[1]}:${m[2]}`;
    const open = m.index + m[0].length - 1;
    const ends = closings(text, open);
    let end = ends[0];
    if (quotes) {
      const found = [...ends].reverse().find((j) => quotes.find(m[1]!, Number(m[2]), text.slice(open + 1, j)) !== undefined);
      if (found === undefined) misses.push(at);
      else end = found;
    }
    // An unclosed quote: the rest of the text goes.
    const stop = end === undefined ? text.length : end + 1;
    out += `${text.slice(from, m.index)}${at}`;
    from = stop;
    CITE.lastIndex = stop;
  }
  return { text: `${out}${text.slice(from)}`.replace(/\s+/g, ' ').trim(), misses };
}

function sha(text: string): string {
  return createHash('sha256').update(text).digest('hex').slice(0, 12);
}

// The fingerprint of a flagged line (M-016 D-05, D-17): the path from the repo root, the bug class,
// and the whole line with all whitespace removed; `:<n>`, the rank of the line among the lines of
// the file with the same text. A secret file hashes `secret file` as its line.
function fingerprint(repoPath: string, bugClass: string, lines: string[] | undefined, line: number | undefined): string {
  if (!lines || line === undefined) return `${sha(`${repoPath}\0${bugClass}\0${SECRET_FILE}`)}:1`;
  const flat = (l: string) => l.replace(/\s/g, '');
  const text = flat(lines[line - 1]!);
  const n = 1 + lines.slice(0, line - 1).filter((l) => flat(l) === text).length;
  return `${sha(`${repoPath}\0${bugClass}\0${text}`)}:${n}`;
}

// The verifier methods of a finding by `strict` (review.md ## Pipeline): a panel of 3 per High or
// Critical, 1 `any` per Medium, none per Low or verifier lead.
export function methodsOf(f: Finding): string[] {
  if (f.lead || f.severity === 'Low') return [];
  return f.severity === 'Medium' ? ['any'] : PANEL;
}

function severityOf(text: string | undefined): Severity | undefined {
  return SEVERITIES.find((s) => s.toLowerCase() === (text ?? '').trim().toLowerCase());
}

interface LensReturn {
  blocks: Map<string, string>[];
  notRead: string[];
}

// The block format of plugin/agents/reviewer.md ## Return with the fix: line of a baseline brief
// (M-016 D-15): each block with all its fields, then the Checked: and Files not read: lines last.
function parseLens(body: string[]): LensReturn | undefined {
  const lines = body.filter((l) => l.trim() !== '');
  const notRead = /^Files not read:\s*(.*)$/.exec(lines.at(-1) ?? '');
  if (!notRead || !/^Checked:\s*\S/.test(lines.at(-2) ?? '')) return undefined;
  const blocks: Map<string, string>[] = [];
  let none = false;
  let last: string | undefined;
  for (const line of lines.slice(0, -2)) {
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
    if (!severityOf(b.get('severity')) || !/^(high|medium|low)$/i.test(b.get('confidence')!) || !/^(yes|no)$/i.test(b.get('pre-existing')!)) return undefined;
  }
  const list = notRead[1]!.trim();
  return { blocks, notRead: list === '' || list === 'none' ? [] : list.split(/,\s*/).filter((p) => p !== '') };
}

const VOTE_KEYS = ['verdict', 'method', 'severity', 'evidence', 'trigger', 'test path', 'test result', 'test text', 'other defect'];

// The block of plugin/agents/verifier.md ## Return: its fields, the indented test text skipped.
function parseVote(body: string[]): Map<string, string> | undefined {
  const fields = new Map<string, string>();
  for (const line of body) {
    const m = /^([a-z][a-z ]*?):\s?(.*)$/.exec(line);
    if (m && VOTE_KEYS.includes(m[1]!)) fields.set(m[1]!, m[2]!.trim());
  }
  for (const k of ['verdict', 'method', 'severity', 'evidence', 'other defect']) if (!fields.get(k)) return undefined;
  if (!/^(confirmed|plausible|refuted)$/.test(fields.get('verdict')!)) return undefined;
  if (fields.get('verdict') === 'plausible' && !fields.get('trigger')) return undefined;
  if (!(Object.values(METHODS) as string[]).includes(fields.get('method')!) || !severityOf(fields.get('severity'))) return undefined;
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
  verify: string[];
  deferred: string[];
}

function pending(state: State): Unit[] {
  return riskOrder(
    state,
    state.units.filter((u) => u.status === 'pending'),
  );
}

// The pending lens units past the lens agents left move to deferred, the last first.
function fitLens(state: State, session: Session, out: Out): void {
  const left = Math.max(0, session.budget!.lens - session.spent.lens);
  const units = pending(state);
  while (units.length > left) {
    const u = units.pop()!;
    u.status = 'deferred';
    out.deferred.push(`deferred: ${u.id}`);
  }
}

// The verifiers due, from the reserve, Critical first, then High, then Medium (M-016 D-07). When
// they exceed it, the last pending lens unit moves to deferred, and its agent goes to the verifiers.
function allocate(state: State, session: Session, out: Out): void {
  const budget = session.budget!;
  const assigned = (session.assigned ??= []);
  let free = budget.verifiers - session.spent.verifiers - assigned.length;
  const order = [...state.findings].sort((a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity) || (a.id < b.id ? -1 : 1));
  const named = new Map<string, string[]>();
  done: for (const f of order) {
    for (const method of methodsOf(f)) {
      const key = `${f.id} ${method}`;
      if (f.votes.some((v) => v.method === method) || assigned.includes(key)) continue;
      if (free <= 0) {
        const last = pending(state).at(-1);
        if (!last) break done;
        last.status = 'deferred';
        budget.lens--;
        budget.verifiers++;
        free++;
        out.deferred.push(`deferred: ${last.id}`);
      }
      assigned.push(key);
      free--;
      named.set(f.id, [...(named.get(f.id) ?? []), method]);
    }
  }
  for (const [id, methods] of named) out.verify.push(`verify: ${id} ${methods.join(',')}`);
}

export function budgetLine(session: Session): string {
  const { budget, spent } = session;
  const left = (n: number) => Math.max(0, n);
  return `budget: ${spent.lens + spent.verifiers} of ${budget!.set} spent (lens ${left(budget!.lens - spent.lens)} left, verifiers ${left(budget!.verifiers - spent.verifiers)} left)`;
}

function newId(state: State): string {
  return `F-${String(state.nextFinding++).padStart(2, '0')}`;
}

// A finding of a lens block: its location quote found, fingerprinted, and not a duplicate; or the
// rejected line; or undefined for a duplicate.
function lensFinding(ctx: Context, quotes: Quotes, unit: Unit, b: Map<string, string>): Finding | string | undefined {
  const location = b.get('location')!;
  const quote = b.get('quote')!;
  const bugClass = b.get('bug class')!;
  const rejected = `rejected: quote not found: ${location}`;
  const at = /^(.+):(\d+)$/.exec(location);
  let file: string;
  let lines: string[] | undefined;
  let line: number | undefined;
  if (!at) {
    if (quote !== SECRET_FILE || !quotes.isSecret(location)) return rejected;
    file = location;
  } else {
    file = at[1]!;
    lines = quotes.lines(file);
    line = quotes.find(file, Number(at[2]), quote);
    if (line === undefined) return rejected;
  }
  const prefix = ctx.scope.repo.prefix;
  const print = fingerprint(prefix !== '' && file.startsWith(prefix) ? file.slice(prefix.length) : file, bugClass, lines, line);
  if (ctx.state.findings.some((f) => f.fingerprint === print)) return undefined;
  const threat = b.get('threat model');
  return {
    id: '',
    unit: unit.id,
    lens: b.get('lens')!,
    severity: severityOf(b.get('severity'))!,
    confidence: b.get('confidence')!.toLowerCase(),
    preExisting: b.get('pre-existing')!.toLowerCase(),
    location: line === undefined ? file : `${file}:${line}`,
    bugClass,
    description: cut(b.get('description')!).text,
    rationale: cut(b.get('rationale')!, quotes).text,
    ...(threat ? { threat: cut(threat).text } : {}),
    fix: cut(b.get('fix')!).text,
    fingerprint: print,
    votes: [],
  };
}

// The units of the files that a lens did not read (M-016 D-11): no secret file, only the files of
// the scan, each in the area that holds it, pending while the lens agents left have room, else
// deferred.
function notReadUnits(ctx: Context, quotes: Quotes, session: Session, unit: Unit, paths: string[], out: Out): void {
  const { state } = ctx;
  for (const entry of paths) {
    const path = entry.replace(/\s*\([^)]*\)\s*$/, '').trim();
    if (/\(secret file\)\s*$/.test(entry) || quotes.isSecret(path)) continue;
    const file = state.files.find((f) => f.path === path);
    const id = `${path}#${unit.group}`;
    if (!file || state.units.some((u) => u.id === id)) continue;
    const room = session.budget!.lens - session.spent.lens - pending(state).length > 0;
    const [area = unit.area] = assign(state.areas, [file], topOf(ctx.scope)).keys();
    const added: Unit = { id, area, base: path, group: unit.group, files: [path], status: file.chars > LIMIT ? 'not run: file over the unit size' : room ? 'pending' : 'deferred' };
    state.units.push(added);
    if (added.status === 'pending') out.found.push(`unit: ${id} ${unit.group} ${unitChars(state, added)} ${areaHits(state).get(added.area) ?? 0}`);
    else if (added.status === 'deferred') out.deferred.push(`deferred: ${id}`);
    else out.found.push(`not run: ${id} file over the unit size`);
  }
}

function recordLens(ctx: Context, quotes: Quotes, session: Session, unit: Unit, body: string[], out: Out): void {
  session.spent.lens++;
  const parsed = parseLens(body);
  if (!parsed) {
    out.found.push('return: no shape');
    return;
  }
  unit.status = 'covered';
  for (const b of parsed.blocks) {
    const f = lensFinding(ctx, quotes, unit, b);
    if (typeof f === 'string') out.found.push(f);
    else if (f) {
      f.id = newId(ctx.state);
      ctx.state.findings.push(f);
      out.found.push(`finding: ${f.id} ${f.location} ${f.bugClass}`);
    }
  }
  notReadUnits(ctx, quotes, session, unit, parsed.notRead, out);
}

const OTHER = /^(Critical|High|Medium|Low) ([^\s"]+):(\d+) "/i;

// A verifier's vote, its quotes checked; a vote whose quote is not found has no shape (review.md
// ## Pipeline). Its `other defect:` becomes a listed lead.
function recordVote(ctx: Context, quotes: Quotes, session: Session, finding: Finding, method: string, body: string[], out: Out): void {
  session.spent.verifiers++;
  const assigned = session.assigned ?? [];
  const key = `${finding.id} ${method}`;
  if (assigned.includes(key)) assigned.splice(assigned.indexOf(key), 1);
  const fields = parseVote(body);
  const used = fields?.get('method');
  const evidence = fields && cut(fields.get('evidence')!, quotes);
  let lead: Finding | undefined;
  let leadOk = true;
  const other = fields?.get('other defect');
  if (other !== undefined && other !== 'none') {
    const m = OTHER.exec(other);
    const open = m ? m[0].length - 1 : -1;
    const end = m ? [...closings(other, open, ': ')].reverse().find((j) => quotes.find(m[2]!, Number(m[3]), other.slice(open + 1, j)) !== undefined) : undefined;
    if (!m || end === undefined) leadOk = false;
    else {
      const file = m[2]!;
      const lines = quotes.lines(file);
      const line = quotes.find(file, Number(m[3]), other.slice(open + 1, end))!;
      const prefix = ctx.scope.repo.prefix;
      const print = fingerprint(prefix !== '' && file.startsWith(prefix) ? file.slice(prefix.length) : file, LEAD, lines, line);
      if (!ctx.state.findings.some((f) => f.fingerprint === print)) {
        lead = { id: '', unit: finding.unit, lens: 'verifier', severity: severityOf(m[1])!, confidence: 'low', preExisting: 'no', location: `${file}:${line}`, bugClass: LEAD, description: cut(other.slice(end + 3)).text, rationale: `the ${method} verifier of ${finding.id}`, fix: '', fingerprint: print, lead: true, votes: [] };
      }
    }
  }
  const methodOk = used !== undefined && (method === 'any' || used === METHODS[method as keyof typeof METHODS]);
  if (!fields || !evidence || evidence.misses.length > 0 || !leadOk || !methodOk) {
    out.found.push('return: no shape');
    return;
  }
  const trigger = fields.get('trigger');
  const vote: Vote = { method, used: used!, verdict: fields.get('verdict') as Vote['verdict'], severity: severityOf(fields.get('severity'))!, evidence: evidence.text, ...(trigger ? { trigger: cut(trigger).text } : {}) };
  finding.votes.push(vote);
  if (lead) {
    lead.id = newId(ctx.state);
    ctx.state.findings.push(lead);
    out.found.push(`finding: ${lead.id} ${lead.location} ${LEAD}`);
  }
}

const NEXT = 'put the header line first: agent: lens <unit id> or agent: verifier <F-##> <method>, then optional rotate: lines, then the return; run specstral baseline record again.';

export function record(ctx: Context, input: string): string[] | Refusal {
  const { state } = ctx;
  const lines = input.split('\n').map((l) => l.replace(/\r$/, ''));
  let i = lines.findIndex((l) => l.trim() !== '');
  const header = i < 0 ? '' : lines[i]!.trim();
  const lens = /^agent: lens (\S+)$/.exec(header);
  const verifier = /^agent: verifier (F-\d{2,}) (any|reproduce|trace|spec)$/.exec(header);
  if (!lens && !verifier) return refused('stdin starts with no header line "agent: lens <unit id>" or "agent: verifier <F-##> <method>".', NEXT);
  const session = lastSession(state);
  if (!session.budget) return refused('this session has no budget yet.', `run specstral baseline units${ctx.scope.path !== undefined ? ` ${ctx.scope.path}` : ''} first.`);
  const unit = lens && state.units.find((u) => u.id === lens[1]);
  if (lens && (!unit || unit.status.startsWith('not run'))) return refused(`${lens[1]} is no runnable unit of the scope ${ctx.scope.slug}.`, 'name a unit of specstral baseline units, then run specstral baseline record again.');
  const finding = verifier && state.findings.find((f) => f.id === verifier[1]);
  if (verifier) {
    const [, id, method] = verifier;
    if (!finding || !methodsOf(finding).includes(method!)) return refused(`${id} gets no ${method} verifier.`, 'name a verifier of a verify: line, then run specstral baseline record again.');
    if (finding.votes.some((v) => v.method === method)) return refused(`${id} has a ${method} vote already.`, 'record each verifier once.');
  }
  const rotate: string[] = [];
  for (i++; i < lines.length && (lines[i]!.startsWith('rotate:') || lines[i]!.trim() === ''); i++) {
    if (lines[i]!.trim() === '') continue;
    const m = /^rotate: (\S+) \(seen in ([^()]+)\)$/.exec(lines[i]!.trim());
    if (!m) return refused(`stdin line ${i + 1} is not "rotate: <credential name> (seen in <file:line>)".`, NEXT);
    rotate.push(`${m[1]} (seen in ${m[2]})`);
  }
  const names = new Set((state.rotate ?? []).map((r) => r.split(' ')[0]));
  for (const r of rotate) {
    if (names.has(r.split(' ')[0])) continue;
    names.add(r.split(' ')[0]);
    (state.rotate ??= []).push(r);
  }
  const quotes = new Quotes(ctx.root, ctx.ws, new Set(state.secrets));
  const out: Out = { found: [], verify: [], deferred: [] };
  const body = lines.slice(i);
  if (unit) recordLens(ctx, quotes, session, unit, body, out);
  else recordVote(ctx, quotes, session, finding!, verifier![2]!, body, out);
  fitLens(state, session, out);
  allocate(state, session, out);
  return [...out.found, ...out.verify, ...out.deferred, budgetLine(session)];
}
