import { existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs';
import { basename, extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { git } from '../git.ts';
import { quoteLine } from '../commands/quote.ts';
import { LIMIT, Refusal, refused } from '../commands/target.ts';
import { clientGit, clientPath, type Workspace } from '../workspace.ts';
import { redact } from './patterns.ts';
import { Quotes, fingerprint, lensFinding, newId, parseLens, redactFinding, repoPath, rotateLines, type Context } from './record.ts';
import { encodePath, type Finding, type Severity } from './state.ts';

// `specstral baseline import [<path>] --file <report> [--input <return>]` (M-018,
// .specstral/architecture/baseline-review.md ## Verb, baseline-findings.md ## Findings): a SARIF
// 2.1.0 file parsed here, or a free-form report handed to one normalizer, whose return comes back
// with --input. The file is read in place and never kept: the state holds only the normalized
// findings, each unverified with its source tag, with no quote, snippet, or line of the code.

// The text of an imported field that a step prints or stores: one line, no control character, at
// most 500 chars.
const MAX = 500;
function clean(text: unknown): string {
  const one = (typeof text === 'string' ? text : '').replace(/[\x00-\x1f\x7f-\x9f]+/g, ' ').replace(/\s+/g, ' ').trim();
  return one.length > MAX ? `${one.slice(0, MAX - 1)}…` : one;
}

export interface ImportContext extends Context {
  cwd: string;
}

// The file of --file: a regular file outside the project, or one in it that git ignores (the
// client repo's git for a file under the workspace path); a tracked or an unignored one is refused
// (M-018 D-02).
function checkFile(root: string, ws: Workspace | undefined, cwd: string, file: string): { abs: string; shown: string } | Refusal {
  const abs = resolve(cwd, file);
  const move = 'move the file out of the project, or into .specstral/.local/, which git ignores, then run the import again.';
  let stat;
  try {
    stat = lstatSync(abs);
  } catch {
    return refused(`--file ${file} does not exist.`, 'name the file that the tool wrote, then run the import again.');
  }
  if (!stat.isFile()) return refused(`--file ${file} is no regular file.`, 'name the report file itself, not a link or a folder, then run the import again.');
  const rel = relative(root, abs);
  if (rel === '' || rel.split(sep)[0] === '..' || isAbsolute(rel)) return { abs, shown: abs };
  const path = rel.split(sep).join('/');
  const client = ws && !ws.problem ? clientPath(ws, root, path) : undefined;
  const ignored = client !== undefined ? clientGit(ws!.dir, ['check-ignore', '-q', '--', client]) : git(root, ['check-ignore', '-q', '--', path]);
  if (!ignored.ok) return refused(`--file ${path} is in the project, and git tracks it or does not ignore it: a commit could publish its findings.`, move);
  return { abs, shown: path };
}

// The source tag of a free-form report: its file name without its extension.
function sourceOf(abs: string): string {
  const name = basename(abs);
  return clean(name.slice(0, name.length - extname(name).length) || name);
}

type Json = Record<string, unknown>;
const obj = (v: unknown): Json | undefined => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Json) : undefined);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);

// A SARIF 2.1.0 log, or undefined for any other text (M-018: that goes free-form).
function sarifOf(text: string): Json | undefined {
  let log: unknown;
  try {
    // A leading UTF-8 byte order mark, which JSON.parse refuses (F-04).
    log = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    return undefined;
  }
  const o = obj(log);
  return o && o.version === '2.1.0' && Array.isArray(o.runs) ? o : undefined;
}

// The rule of a result: by its rule reference (index into the driver, or into an extension of
// tool.extensions), else by its ID in the driver and the extensions, else by ruleIndex.
function ruleOf(run: Json, result: Json): Json | undefined {
  const tool = obj(run.tool);
  const driver = obj(tool?.driver);
  const extensions = arr(tool?.extensions).map(obj);
  const ref = obj(result.rule);
  const component = obj(ref?.toolComponent);
  if (typeof ref?.index === 'number') {
    const owner = typeof component?.index === 'number' ? extensions[component.index] : driver;
    const rule = obj(arr(owner?.rules)[ref.index]);
    if (rule) return rule;
  }
  const id = str(result.ruleId) ?? str(ref?.id);
  if (id !== undefined) {
    for (const owner of [driver, ...extensions]) {
      const rule = arr(owner?.rules).map(obj).find((r) => r?.id === id);
      if (rule) return rule;
    }
  }
  return typeof result.ruleIndex === 'number' ? obj(arr(driver?.rules)[result.ruleIndex]) : undefined;
}

// The severity of M-018 D-06: `security-severity` of the result or its rule by GitHub's bands
// (above 9.0 Critical, 7.0 to 8.9 High, 4.0 to 6.9 Medium, else Low); without one, `level` of the
// result or its rule's default (error High, warning Medium, note and none Low; warning when none).
function severityOf(result: Json, rule: Json | undefined): Severity {
  const raw = obj(result.properties)?.['security-severity'] ?? obj(rule?.properties)?.['security-severity'];
  const score = typeof raw === 'number' || (typeof raw === 'string' && raw.trim() !== '') ? Number(raw) : Number.NaN;
  if (Number.isFinite(score)) return score > 9 ? 'Critical' : score >= 7 ? 'High' : score >= 4 ? 'Medium' : 'Low';
  const level = str(result.level) ?? str(obj(rule?.defaultConfiguration)?.level) ?? 'warning';
  return level === 'error' ? 'High' : level === 'note' || level === 'none' ? 'Low' : 'Medium';
}

// The message of a result: its text, else its rule's message string, else the rule's short
// description.
function messageOf(result: Json, rule: Json | undefined): string {
  const message = obj(result.message);
  const text = str(message?.text);
  if (text !== undefined) return text;
  const id = str(message?.id);
  const strings = obj(rule?.messageStrings);
  return str(obj(id !== undefined ? strings?.[id] : undefined)?.text) ?? str(obj(rule?.shortDescription)?.text) ?? '';
}

// A suppressions entry that suppresses: one whose status is not `rejected` (SARIF 2.1.0 §3.35).
function isSuppressed(result: Json): boolean {
  return arr(result.suppressions).some((s) => obj(s)?.status !== 'rejected');
}

// The separators of a token: spaces, quotes, brackets, and `=:;,`.
const SEPARATORS = /[\s'"`=:;,()[\]{}<>]+/;

// The description of an imported result: its message with each line of the snippet, the flagged
// line, and each token of 8 or more chars of either cut out wherever it stands, also glued to other
// text (F-01); then each token of the message whose core (without its trailing dots or stars) of 8
// or more chars the snippet or the line holds, a cut-off part of a secret too (F-15); then the
// credential patterns redacted, so no code of the scope reaches the state (M-018.AC-03).
function describe(message: string, snippet: string | undefined, line: string | undefined): string {
  let out = message.replace(/[\x00-\x1f\x7f-\x9f]+/g, ' ');
  const code = `${snippet ?? ''}\n${line ?? ''}`;
  const lines = code.split('\n').map((p) => p.trim()).filter((p) => p.length >= 4);
  const tokens = code.split(SEPARATORS).filter((p) => p.length >= 8);
  for (const piece of [...new Set([...lines, ...tokens])].sort((a, b) => b.length - a.length)) out = out.split(piece).join('[code]');
  out = out.replace(new RegExp(`[^${SEPARATORS.source.slice(1, -2)}]+`, 'g'), (token) => {
    const core = token.replace(/^[.*…!?-]+|[.*…!?,-]+$/g, '');
    return core.length >= 8 && code.includes(core) ? token.replace(core, '[code]') : token;
  });
  return clean(redact(out));
}

// The repo path of a SARIF artifact URI (M-018 Scope): a relative URI from the repo root of the
// scope, or an absolute file:// URI under it; undefined for a path outside the repo or another
// scheme.
function uriPath(uri: string, repoDir: string): string | undefined {
  let abs: string;
  if (/^file:/i.test(uri)) {
    try {
      abs = fileURLToPath(uri);
    } catch {
      return undefined;
    }
  } else if (/^[a-z][a-z0-9+.-]*:/i.test(uri)) {
    return undefined;
  } else {
    let decoded = uri;
    try {
      decoded = decodeURIComponent(uri);
    } catch {
      // A stray % stays as it is.
    }
    abs = resolve(repoDir, decoded);
  }
  const real = (p: string) => {
    try {
      return realpathSync(p);
    } catch {
      return p;
    }
  };
  for (const [dir, path] of [[real(repoDir), existsSync(abs) ? real(abs) : abs], [repoDir, abs]] as const) {
    const rel = relative(dir, path);
    if (rel !== '' && rel.split(sep)[0] !== '..' && !isAbsolute(rel)) return rel.split(sep).join('/');
  }
  return undefined;
}

interface Tally {
  lines: string[];
  outside: number;
  duplicates: number;
  noLocation: number;
  notOpen: number;
}

// Adds a new finding of the import to the state, or counts its duplicate (M-018 D-04).
function add(ctx: ImportContext, tally: Tally, f: Finding): void {
  if (ctx.state.findings.some((g) => g.fingerprint === f.fingerprint)) {
    tally.duplicates++;
    return;
  }
  f.id = newId(ctx.state);
  ctx.state.findings.push(f);
  tally.lines.push(`finding: ${f.id} ${encodePath(f.location)} ${f.bugClass}`);
  if (redactFinding(f)) tally.lines.push(`redacted: ${f.id}`);
}

// One SARIF result: skipped (not open, no location, outside the scope), rejected by the quote
// check, a duplicate, or a new unverified finding of its run's driver.
function sarifResult(ctx: ImportContext, quotes: Quotes, tally: Tally, run: Json, source: string, result: Json): void {
  const kind = str(result.kind);
  if (kind === 'pass' || kind === 'notApplicable' || kind === 'informational' || result.baselineState === 'absent') {
    tally.notOpen++;
    return;
  }
  const physical = obj(obj(arr(result.locations)[0])?.physicalLocation);
  const uri = str(obj(physical?.artifactLocation)?.uri);
  if (uri === undefined || uri === '') {
    tally.noLocation++;
    return;
  }
  const { scope, state } = ctx;
  const inRepo = uriPath(uri, scope.repo.dir);
  const inScope = inRepo !== undefined && (scope.rel === '' || inRepo === scope.rel || inRepo.startsWith(`${scope.rel}/`));
  if (!inScope) {
    tally.outside++;
    return;
  }
  const file = `${scope.repo.prefix}${inRepo}`;
  const region = obj(physical?.region);
  const start = typeof region?.startLine === 'number' && Number.isInteger(region.startLine) && region.startLine >= 1 ? region.startLine : undefined;
  const snippetText = str(obj(region?.snippet)?.text);
  const snippet = snippetText?.split('\n').map((l) => l.trim()).find((l) => l !== '');
  const secret = state.secrets.includes(file);
  const scanned = state.files.some((f) => f.path === file);
  if (!secret && !scanned) {
    // An ignored, binary, or .specstral/ file is no file of the review; a missing one is no evidence.
    if (existsSync(resolve(scope.repo.dir, inRepo))) tally.outside++;
    else tally.lines.push(`rejected: quote not found: ${encodePath(start === undefined ? file : `${file}:${start}`)}`);
    return;
  }
  const rule = ruleOf(run, result);
  const bugClass = clean(str(result.ruleId) ?? str(obj(result.rule)?.id) ?? str(rule?.id)) || 'sarif-result';
  const repo = repoPath(ctx, file);
  let location = file;
  let print: string;
  let flagged: string | undefined;
  if (secret) {
    // A secret file is never read: a finding on it by name (M-016 D-29).
    print = fingerprint(repo, bugClass, undefined, undefined);
  } else {
    const lines = quotes.lines(file) ?? [];
    const count = lines.length - (lines.at(-1) === '' ? 1 : 0);
    let line: number | undefined;
    if (start !== undefined) {
      line = start > count ? undefined : snippet === undefined ? start : quoteLine(lines.slice(0, count), start, snippet);
      if (line === undefined) {
        tally.lines.push(`rejected: quote not found: ${encodePath(`${file}:${start}`)}`);
        return;
      }
    } else if (snippet !== undefined) {
      const at = lines.slice(0, count).findIndex((l) => l.includes(snippet));
      if (at < 0) {
        tally.lines.push(`rejected: quote not found: ${encodePath(file)}`);
        return;
      }
      line = at + 1;
    }
    if (line !== undefined) {
      location = `${file}:${line}`;
      flagged = lines[line - 1];
    }
    print = fingerprint(repo, bugClass, line === undefined ? undefined : lines, line, 'whole file');
  }
  add(ctx, tally, {
    id: '',
    unit: '',
    lens: `import: ${source}`,
    severity: severityOf(result, rule),
    confidence: 'low',
    preExisting: 'no',
    location,
    bugClass,
    description: describe(messageOf(result, rule), snippetText, flagged),
    rationale: '',
    fix: '',
    fingerprint: print,
    votes: [],
    source,
    ...(isSuppressed(result) ? { suppressed: true } : {}),
  });
}

function summary(tally: Tally): string[] {
  const lines = [...tally.lines];
  if (tally.outside > 0) lines.push(`skipped: ${tally.outside} outside the scope`);
  if (tally.duplicates > 0) lines.push(`skipped: ${tally.duplicates} duplicates`);
  if (tally.noLocation > 0) lines.push(`skipped: ${tally.noLocation} with no location`);
  if (tally.notOpen > 0) lines.push(`skipped: ${tally.notOpen} not open`);
  return lines;
}

const NEXT = 'pass the normalizer return as given, after optional rotate: lines, with --input <file>; run specstral baseline import again.';

// The import step; the caller saves the state when it changed (`changed`).
export function importReport(ctx: ImportContext, file: string, input: (() => string) | undefined): { lines: string[]; changed: boolean } | Refusal {
  const checked = checkFile(ctx.root, ctx.ws, ctx.cwd, file);
  if (checked instanceof Refusal) return checked;
  let text: string;
  try {
    text = readFileSync(checked.abs, 'utf8');
  } catch {
    return refused(`--file ${file} cannot be read.`, 'name a file that the user can read, then run the import again.');
  }
  const quotes = new Quotes(ctx.root, ctx.ws, new Set(ctx.state.secrets));
  const tally: Tally = { lines: [], outside: 0, duplicates: 0, noLocation: 0, notOpen: 0 };
  const sarif = sarifOf(text);
  if (sarif) {
    if (input) return refused(`--file ${file} is a SARIF 2.1.0 file, which the CLI parses: --input is the return of a free-form normalizer.`, `run specstral baseline import --file ${encodePath(checked.shown)} again, with no --input.`);
    for (const r of arr(sarif.runs)) {
      const run = obj(r);
      if (!run) continue;
      const source = clean(str(obj(obj(run.tool)?.driver)?.name)) || sourceOf(checked.abs);
      for (const result of arr(run.results)) {
        const o = obj(result);
        if (o) sarifResult(ctx, quotes, tally, run, source, o);
      }
    }
    if (tally.lines.some((l) => l.startsWith('finding: '))) ctx.state.reported = false;
    return { lines: summary(tally), changed: true };
  }
  // A free-form report (M-018 D-05): one normalizer reads it, at most the size of one unit.
  if (text.length > LIMIT) return refused(`--file ${file} is a free-form report of ${text.length} chars, over the ${LIMIT} that one normalizer agent reads.`, 'split the report into parts of at most 200,000 chars, then import each part.');
  const source = sourceOf(checked.abs);
  if (!input) return { lines: [`spawn: import ${encodePath(source)}`, `  file: ${encodePath(checked.shown)}`], changed: false };
  const lines = input().split('\n').map((l) => l.replace(/\r$/, ''));
  const after = rotateLines(ctx.state, lines, 0, NEXT);
  if (after instanceof Refusal) return after;
  const parsed = parseLens(lines.slice(after));
  if (!parsed) return { lines: ['return: no shape'], changed: true };
  // Its blocks pass the quote check of a lens return; its Files not read: list marks no unit, and
  // no unit state changes (M-018 Scope). A block on a file that the scan left out, which exists, is
  // outside the scope, as for a SARIF result (F-03); a missing one fails the quote check.
  const scanned = new Set([...ctx.state.files.map((f) => f.path), ...ctx.state.secrets]);
  for (const b of parsed.blocks) {
    const cited = quotes.path(/^(.+):(\d+)$/.exec(b.get('location')!)?.[1] ?? b.get('location')!);
    if (!scanned.has(cited) && existsSync(resolve(ctx.root, cited))) {
      tally.outside++;
      continue;
    }
    const f = lensFinding(ctx, quotes, '', b);
    if (typeof f === 'string') tally.lines.push(f);
    else if (f === undefined) tally.duplicates++;
    else add(ctx, tally, { ...f, lens: `import: ${source}`, source });
  }
  if (tally.lines.some((l) => l.startsWith('finding: '))) ctx.state.reported = false;
  return { lines: summary(tally), changed: true };
}
