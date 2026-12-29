import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { redact } from '../baseline/patterns.ts';
import { SEVERITIES, type Severity } from '../baseline/state.ts';
import { CliError, escapeControl, refuse } from '../issues.ts';
import { contentLines, findSection, parseDoc } from '../markdown.ts';
import { isSlug, type Project, type Unit } from '../project.ts';
import { inResultsFolder, readResultsFolder, resultsFolder, writeWhole } from './folder.ts';
import { CONFIDENCES, LENSES, LENS_SETS, METHOD_NAMES, VERDICTS, type Block, type Method, type Review, type Vote } from './form.ts';

// The saved results of one unit (.specstral/architecture/review-results.md ## Numbers and findings
// that come back, ## Files): state.json, which only the CLI reads, and one Markdown file per finding
// and per vote, which the agents read. Each text is redacted and escaped before it is stored, so the
// output of the state needs neither.

const STATE = 'state.json';

// One report of a finding: the block of a reviewer after the quote check, less its severity.
export interface Report extends Omit<Block, 'severity' | 'bugClass'> {
  step: string;
  // `reviewer 'correctness'`.
  agent: string;
  // The `<file:line>` of each quote in the rationale that is not found.
  wrong: string[];
}

export interface Finding {
  id: string;
  // The highest severity of its reports.
  severity: Severity;
  bugClass: string;
  // None when the quote of the location is not found: no flagged line is known, so nothing matches it.
  fingerprint?: string;
  // The `<file:line>` of that quote.
  rejected?: string;
  // The first one saved the finding, and gives its step, lens, location, and description.
  reports: Report[];
}

export interface SavedVote {
  finding: string;
  // The method of the command line.
  method: Method;
  verdict: Vote['verdict'];
  severity: Severity;
  test?: 'red' | 'green';
  otherDefect?: string;
}

// The result of one agent, in the order in which they were saved.
export interface Saved {
  step: string;
  // `reviewer 'correctness'` or `verifier F-03 trace`.
  agent: string;
  // The commits that were HEAD at the save: of the project, and of the client repo in workspace mode.
  head: string;
  client?: string;
  // The findings that came back in it.
  again: string[];
  answers: Review['answers'];
  checked?: string;
  notRead: string[];
  rotate: string[];
  vote?: SavedVote;
}

export interface State {
  version: 1;
  results: Saved[];
  findings: Finding[];
  // The agents whose last try was refused for a wrong quote.
  tries: { step: string; agent: string }[];
}

export interface Damaged {
  // The state file, from the project root.
  path: string;
  damaged: string;
  next: string;
}

// The step of a result, and the commits that its agent read.
export type Source = Pick<Saved, 'step' | 'head' | 'client'>;

// A finding of a reviewer after the quote check of its caller.
export type Checked = Block & Pick<Finding, 'fingerprint' | 'rejected'> & Partial<Pick<Report, 'wrong'>>;

// The open results of one unit: the state, the next number, and the texts to write.
export interface Results {
  state: State;
  next: number;
  files: Map<string, string>;
}

// A private key block as a whole; without its end line, the lines of base64 text after its first line.
const KEY_HEAD = String.raw`-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY(?: BLOCK)?-----`;
const KEY_BLOCK = new RegExp(String.raw`${KEY_HEAD}[\s\S]*?-----END (?:[A-Z0-9]+ )*PRIVATE KEY(?: BLOCK)?-----|${KEY_HEAD}(?:(?:\s|\\[nr])+[A-Za-z0-9+/=]{20,})*(?:(?:\s|\\[nr])+[A-Za-z0-9+/]+={1,2})?`, 'g');
const redacted = (text: string) => redact(text.replace(KEY_BLOCK, '[redacted]'));

// A text for one line of a file or an output: no credential, no control character.
export function clean(text: string): string {
  return escapeControl(redacted(text));
}

// The same for each text of a value; the test text of a vote has lines of its own (cleanLines).
function cleaned<T>(value: T): T {
  if (typeof value === 'string') return clean(value) as T;
  if (Array.isArray(value)) return value.map(cleaned) as T;
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, cleaned(v)])) as T;
}

const cleanLines = (text: string) => redacted(text).replace(/[^\n\t]+/g, escapeControl);

// The `agent` of a result.
const reviewer = (lensSet: string) => `reviewer '${lensSet}'`;
const verifier = (finding: string, method: Method) => `verifier ${finding} ${method}`;

// The form of a loaded state. A cloned repo can track a crafted one: an ID from it becomes a file name,
// and a step goes into a `Next:` command that agents follow. So each value that the code uses is checked
// before the cast; only the texts that `result list` prints as data are free.
type Check = (value: unknown) => boolean;
const isText: Check = (v) => typeof v === 'string';
// At most 9 digits, so that the next number is exact.
export const isId: Check = (v) => typeof v === 'string' && /^F-\d{2,9}$/.test(v);
const isStep: Check = (v) => typeof v === 'string' && isSlug(v);
const isCommit: Check = (v) => typeof v === 'string' && /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(v);
const oneOf = (values: readonly unknown[]): Check => (v) => values.includes(v);
const optional = (check: Check): Check => (v) => v === undefined || check(v);
const listOf = (check: Check): Check => (v) => Array.isArray(v) && v.every(check);
const shape = <T>(checks: Record<keyof T, Check>): Check => (v) => typeof v === 'object' && v !== null && Object.entries<Check>(checks).every(([key, check]) => check((v as Record<string, unknown>)[key]));

const isReviewer = oneOf(LENS_SETS.map(reviewer));
const isReport = shape<Required<Report>>({
  step: isStep,
  agent: isReviewer,
  lens: oneOf(LENSES),
  location: isText,
  quote: isText,
  confidence: oneOf(CONFIDENCES),
  preExisting: (v) => typeof v === 'boolean',
  description: isText,
  threatModel: optional(isText),
  rationale: isText,
  wrong: listOf(isText),
});
const isFinding = shape<Required<Finding>>({
  id: isId,
  severity: oneOf(SEVERITIES),
  bugClass: isText,
  fingerprint: optional(isText),
  rejected: optional(isText),
  reports: (v) => listOf(isReport)(v) && (v as unknown[]).length > 0,
});
const isVote = shape<Required<SavedVote>>({
  finding: isId,
  method: oneOf(METHOD_NAMES),
  verdict: oneOf(VERDICTS),
  severity: oneOf(SEVERITIES),
  test: optional(oneOf(['red', 'green'])),
  otherDefect: optional(isText),
});
const isSaved = shape<Required<Saved>>({
  step: isStep,
  // Its form depends on the vote (agentFits).
  agent: isText,
  head: (v) => v === 'none' || isCommit(v),
  client: optional(isCommit),
  again: listOf(isId),
  answers: listOf(shape<Saved['answers'][number]>({ id: isId, text: isText })),
  checked: optional(isText),
  notRead: listOf(isText),
  rotate: listOf(isText),
  vote: optional(isVote),
});
const agentFits = ({ agent, vote }: Saved) => (vote ? agent === verifier(vote.finding, vote.method) : isReviewer(agent));
const isState = shape<State>({
  version: oneOf([1]),
  results: listOf((v) => isSaved(v) && agentFits(v as Saved)),
  findings: listOf(isFinding),
  tries: listOf(shape<State['tries'][number]>({ step: isStep, agent: isReviewer })),
});

// Each finding has its own ID, and each finding that a result names is there.
function idsFit({ findings, results }: State): boolean {
  const ids = new Set(findings.map((f) => f.id));
  return ids.size === findings.length && results.every((r) => [...r.again, ...(r.vote ? [r.vote.finding] : [])].every((id) => ids.has(id)));
}

function parseState(text: string): State | string {
  let data: Partial<State> | null;
  try {
    data = JSON.parse(text) as Partial<State> | null;
  } catch {
    return 'is damaged: it is no JSON.';
  }
  if (typeof data !== 'object' || data === null) return 'is damaged: it holds no state.';
  if (typeof data.version !== 'number') return 'is damaged: its version is no number.';
  if (data.version !== 1) return `has the version ${data.version}, and this Specstral reads version 1.`;
  if (!isState(data)) return 'is damaged: a value is missing or has a wrong form.';
  // Its texts can come from another writer than this module.
  const state = cleaned(data as State);
  return idsFit(state) ? state : 'is damaged: a finding ID is there twice, or names no finding.';
}

function damagedState(id: string, damaged: string): Damaged {
  const folder = resultsFolder(id);
  return {
    path: `${folder}/${STATE}`,
    damaged,
    next: `use the Specstral version that wrote it; when the file is damaged, compare the F-##.md files of ${folder}/ with ## Findings, add each missing row, then delete that folder.`,
  };
}

// Reads the state file of the working directory, which is the results folder of the unit.
function readState(id: string): State | undefined | Damaged {
  try {
    if (!lstatSync(STATE).isFile()) return damagedState(id, 'is no file.');
    const state = parseState(readFileSync(STATE, 'utf8'));
    return typeof state === 'string' ? damagedState(id, state) : state;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    return code === 'ENOENT' || code === 'ENOTDIR' ? undefined : damagedState(id, `cannot be read: ${code}.`);
  }
}

// The state of the unit; undefined when it has none. A state can hold no result: only a refused first
// try. Throws a FolderRefusal when a folder on the way is a symlink.
export function loadState(root: string, id: string): State | undefined | Damaged {
  try {
    return readResultsFolder(root, id, () => readState(id));
  } catch (error) {
    // A folder on the way with no read permission: its findings are unknown, not absent.
    const { code } = error as NodeJS.ErrnoException;
    if (error instanceof CliError || typeof code !== 'string') throw error;
    return damagedState(id, `cannot be read: ${code}.`);
  }
}

export const isDamaged = (state: State | undefined | Damaged): state is Damaged => state !== undefined && 'damaged' in state;

export const damagedRefusal = (state: Damaged): CliError => refuse('result-files', `${state.path} ${state.damaged}`, state.next);

// The highest number that the record names in ## Findings or ## Blockers. The file is read now, not
// from the cache of the project: the session can have added a row since. A finding of another unit
// (`M-001.F-12`) does not count.
function highestInRecord(file: string): number {
  if (!existsSync(file)) return 0;
  const doc = parseDoc(file, readFileSync(file, 'utf8'));
  const lines = ['Findings', 'Blockers'].map((title) => findSection(doc, title)).flatMap((s) => (s ? contentLines(doc, s, { subsections: true }) : []));
  return Math.max(0, ...lines.flatMap((l) => [...l.text.matchAll(/(?<![\w.-])F-(\d{2,})\b/g)].map((m) => Number(m[1]))));
}

// Opens the results of the unit under their lock, runs `change`, and writes what it changed: the
// finding and vote files first, the state last. A `change` that throws writes nothing; to keep a try,
// return the refusal instead. The working directory is the results folder during `change`.
export function updateResults<T>(project: Project, unit: Unit, change: (results: Results) => T): T {
  return inResultsFolder(project.root, unit.id, () => {
    const state = readState(unit.id) ?? { version: 1, results: [], findings: [], tries: [] };
    if (isDamaged(state)) throw damagedRefusal(state);
    const highest = Math.max(highestInRecord(project.recordFile(unit)), ...state.findings.map((f) => Number(f.id.slice(2))));
    const results: Results = { state, next: highest + 1, files: new Map() };
    const out = change(results);
    for (const [name, text] of results.files) writeWhole(name, text);
    writeWhole(STATE, `${JSON.stringify(state, null, 1)}\n`);
    return out;
  });
}

// Notes a try with a wrong quote. True for the first one since the last saved result of this agent.
export function isFirstTry({ state }: Results, step: string, lensSet: string): boolean {
  const agent = reviewer(lensSet);
  if (state.tries.some((t) => t.step === step && t.agent === agent)) return false;
  state.tries.push({ step, agent });
  return true;
}

const row = (name: string, value: string | undefined) => (value === undefined ? [] : [`- ${name}: ${value}`]);

// The file of a finding. It names no confidence: a verifier that sees "high" agrees too easily.
function findingText(f: Finding): string {
  const reports = f.reports.map((r) => [
    `## ${r.step}, ${r.agent}`,
    '',
    ...row('lens', r.lens),
    ...row('location', r.location),
    ...row('quote', r.quote),
    ...row('pre-existing', r.preExisting ? 'yes' : 'no'),
    ...row('description', r.description),
    ...row('threat model', r.threatModel),
    ...row('rationale', r.rationale),
  ]);
  const head = [`# ${f.id}`, '', ...row('severity', f.severity), ...row('bug class', f.bugClass), ...row('rejected', f.rejected && `quote not found: ${f.rejected}`)];
  return `${[head, ...reports].map((lines) => lines.join('\n')).join('\n\n')}\n`;
}

function voteText(finding: string, step: string, method: Method, vote: Vote): string {
  const lines = [
    `# ${finding}, ${step}, verifier ${method}`,
    '',
    ...row('verdict', vote.verdict),
    ...row('method', vote.method),
    ...row('severity', vote.severity),
    ...row('evidence', vote.evidence),
    ...row('trigger', vote.trigger),
    ...row('other defect', vote.otherDefect ?? 'none'),
    ...row('test path', vote.test?.path),
    ...row('test result', vote.test?.result),
  ];
  if (vote.test) {
    // Longer than each run of backticks in the test, so that none of them closes the block.
    const fence = '`'.repeat(Math.max(3, ...(vote.test.text.match(/`+/g) ?? []).map((run) => run.length + 1)));
    lines.push('', '## Test text', '', fence, vote.test.text, fence);
  }
  return `${lines.join('\n')}\n`;
}

// Adds the result of a reviewer. A finding with the fingerprint of a saved one keeps its number, gets
// the new report, and has the higher severity; each other one gets the next number.
export function saveReview(results: Results, source: Source, lensSet: string, review: Omit<Review, 'blocks'> & { findings: Checked[] }): { saved: string[]; again: string[] } {
  const { state, files } = results;
  const { findings, ...rest } = cleaned(review);
  const agent = reviewer(lensSet);
  const saved: string[] = [];
  const again = new Set<string>();
  for (const { severity, bugClass, fingerprint, rejected, wrong = [], ...block } of findings) {
    const report: Report = { step: source.step, agent, ...block, wrong };
    let finding = fingerprint === undefined ? undefined : state.findings.find((f) => f.fingerprint === fingerprint);
    if (finding) {
      finding.reports.push(report);
      if (SEVERITIES.indexOf(severity) < SEVERITIES.indexOf(finding.severity)) finding.severity = severity;
      again.add(finding.id);
    } else {
      finding = { id: `F-${String(results.next++).padStart(2, '0')}`, severity, bugClass, fingerprint, rejected, reports: [report] };
      state.findings.push(finding);
      saved.push(finding.id);
    }
    files.set(`${finding.id}.md`, findingText(finding));
  }
  state.results.push({ ...source, agent, again: [...again], ...rest });
  state.tries = state.tries.filter((t) => t.step !== source.step || t.agent !== agent);
  return { saved, again: [...again] };
}

// Adds the vote of a verifier on a saved finding.
export function saveVote({ state, files }: Results, source: Source, finding: string, method: Method, vote: Vote): void {
  const { test, ...rest } = vote;
  const all: Vote = { ...cleaned(rest), ...(test && { test: { path: clean(test.path), result: clean(test.result), text: cleanLines(test.text) } }) };
  files.set(`${finding}-${source.step}-${method}.md`, voteText(finding, source.step, method, all));
  state.results.push({
    ...source,
    agent: verifier(finding, method),
    again: [],
    answers: [],
    notRead: [],
    rotate: all.rotate,
    vote: {
      finding,
      method,
      verdict: all.verdict,
      severity: all.severity,
      test: test && (/^red:/i.test(test.result) ? 'red' : 'green'),
      otherDefect: all.otherDefect,
    },
  });
}
