import { readFileSync } from 'node:fs';
import { parse } from '../args.ts';
import { writableProject } from '../context.ts';
import { currentBranch, git, head, worktrees, type GitResult } from '../git.ts';
import { CliError, refuse, usage } from '../issues.ts';
import { Project, SLUG_MAX, findRoot, isSlug, type Unit } from '../project.ts';
import { EXPLORER, MAP_KINDS, readCodeMap, type MapKind } from '../results/code-map.ts';
import { LENS_SETS, METHOD_NAMES, NOT_ASKED, readGroups, readReview, readVote, splitOther, type Method, type Vote } from '../results/form.ts';
import { ResultQuotes, checkAnswers, checkFindings, checkVote, type Miss } from '../results/quotes.ts';
import { LEAD_KINDS, REVIEW_LEAD, readLead, type Lead, type LeadKind } from '../results/lead.ts';
import { agentTexts, reviewProblems } from '../results/lead-review.ts';
import { clean, cleanLines } from '../results/redact.ts';
import { resultsFolder } from '../results/folder.ts';
import { Damaged, damagedRefusal, groupOf, groupProblem, groupsOf, isAsked, isId, isSecondTry, loadDated, loadState, marksOf, noteTry, othersOf, saveCodeMap, saveGroups, saveLead, saveReview, saveVote, saveWork, updateResults, type Finding, type Report, type Saved, type Source, type State } from '../results/state.ts';
import { KINDS, WORK_AGENTS, cut, readWork, type Entry, type Kind, type Work, type WorkAgent } from '../results/work.ts';
import { clientGit, clientGitNoFetch, readWorkspace, shellWord, workspacePrefix, type Workspace } from '../workspace.ts';

// `specstral result` (.specstral/architecture/review-results.md, finding-groups.md, worker-results.md,
// code-map.md, review-lead.md): the result of a reviewer, a verifier, or the merger of a unit review, of the review lead
// that runs it, of a test writer, an implementer, or a checker, or of an explorer, saved in files, with one short line
// for the session.

// A refusal with one line per problem.
function refusal(rule: string, what: string, problems: string[], next: string): CliError {
  return refuse(rule, [`${problems.length} ${what}, nothing saved:`, ...problems].join('\n'), next);
}

// The folder to save from: the worktree that has the branch of the unit, else the main one.
function saveFolder(root: string, id: string): string {
  // The main worktree of a client repo is below the project root.
  const main = findRoot(worktrees(root)[0] ?? root);
  const hasBranch = (dir: string) => {
    const unit = new Project(dir).unit(id);
    return unit !== undefined && currentBranch(dir)?.startsWith(`${(unit.parent ?? id).toLowerCase()}-`) === true;
  };
  return worktrees(main).find(hasBranch) ?? main;
}

// A linked worktree with no branch is the temporary one of an agent, which removes it after its run.
function refuseTemporary(root: string, id: string): void {
  const dirs = git(root, ['rev-parse', '--path-format=absolute', '--git-dir', '--git-common-dir']);
  const [dir, common] = dirs.stdout.split('\n');
  // No git repo: writableProject refuses it.
  if (!dirs.ok || dir === common || currentBranch(root) !== undefined) return;
  throw refuse('result-worktree', 'this folder is a temporary worktree with no branch, and the result would be removed with it.', `run the same command in ${shellWord(saveFolder(root, id))}.`);
}

function knownUnit(project: Project, id: string): Unit {
  const unit = project.unit(id);
  if (!unit) throw refuse('unknown-unit', `${id} is not in this working tree.`, 'check the ID with specstral status, or switch to its branch.');
  return unit;
}

function buildingUnit(project: Project, id: string): Unit {
  const unit = knownUnit(project, id);
  const state = project.status(unit);
  if (state !== 'building') throw refuse('result-state', `${id} is ${state ?? 'without a status'}, and result add needs it building.`, `check the ID and its state with specstral status ${id}.`);
  return unit;
}

// The folder of the client repo; undefined with workspace mode off, and when no repo is there.
const clientDir = (ws: Workspace | undefined) => (ws === undefined || ['invalid', 'missing', 'not-repo'].includes(ws.problem?.kind ?? '') ? undefined : ws.dir);

// The commits that are HEAD now; none in a repo with no commit.
function commits(root: string, ws: Workspace | undefined): Pick<Source, 'head' | 'client'> {
  const dir = clientDir(ws);
  const client = dir === undefined ? '' : clientGit(dir, ['rev-parse', '--verify', '--quiet', 'HEAD']).stdout.trim();
  return { head: head(root) ?? 'none', ...(client === '' ? {} : { client }) };
}

function formRefusal(problems: string[]): CliError {
  const answer = problems.some((p) => p.endsWith(NOT_ASKED)) ? ' Do not drop an answer that is not in --checks: return your full result and this error, so that the session corrects --checks.' : '';
  return refusal('result-form', problems.length === 1 ? 'problem' : 'problems', problems, `correct each of these lines, then run the same command again with the whole result on stdin.${answer}`);
}

// A secret file is never read to correct a quote, so its form comes in place of the copy of the line.
function quoteRefusal(misses: Miss[], keep: string): CliError {
  const secret = misses.some((m) => m.secret);
  const copy = misses.every((m) => m.secret) ? '' : `copy each ${secret ? 'other quote' : 'of these quotes'} again from its line in the file, with the path from the repo root (a removed line: <base>:<file>:<line>); `;
  const cite = secret ? 'cite a secret file by its path with no line and `secret file` as its quote, and never read it; for another file with a credential, cite a line that shows the defect in a file that you can read; ' : '';
  return refusal('result-quote', misses.length === 1 ? 'quote not found' : 'quotes not found', misses.map((m) => m.line), `${copy}${cite}${keep}, then run the same command again with the whole result on stdin.`);
}

function addReview(project: Project, unit: Unit, step: string, lensSet: string, checks: string[]): string {
  const read = readReview(readFileSync(0, 'utf8'), checks);
  if ('problems' in read) throw formRefusal(read.problems);
  const { blocks, ...rest } = read.result;
  const ws = readWorkspace(project);
  const quotes = new ResultQuotes(project.root, ws);
  const { findings, misses } = checkFindings(blocks, quotes);
  const checked = checkAnswers(rest.answers, quotes);
  misses.push(...checked.misses);
  const source = { step, ...commits(project.root, ws) };
  const files = misses.map((m) => m.file);
  // A refused try is kept in the state, so its refusal is returned, not thrown.
  const out = updateResults(project, unit, (results) => {
    if (misses.length === 0 || isSecondTry(results, step, lensSet, files)) return saveReview(results, source, lensSet, { ...rest, answers: checked.answers, findings });
    noteTry(results, step, lensSet, files);
    return quoteRefusal(misses, 'keep every finding and answer');
  });
  if (out instanceof CliError) throw out;
  const lines = [out.saved.length > 0 ? `saved: ${out.saved.join(', ')}` : '', out.again.length > 0 ? `again: ${out.again.join(', ')}` : ''].filter((l) => l !== '');
  return lines.join('; ') || 'saved: no findings';
}

function addVote(project: Project, unit: Unit, step: string, finding: string, method: Method): string {
  const read = readVote(readFileSync(0, 'utf8'), method);
  if ('problems' in read) throw formRefusal(read.problems);
  const vote = read.result;
  const ws = readWorkspace(project);
  const misses = checkVote(vote, new ResultQuotes(project.root, ws));
  const source = { step, ...commits(project.root, ws) };
  const own = (verdict: Vote['verdict']) => `saved: ${finding} ${method} ${verdict}`;
  // Each refusal is thrown, so that nothing is written: a vote has no second try.
  updateResults(project, unit, (results) => {
    const { findings, results: saved } = results.state;
    const voted = findings.find((f) => f.id === finding);
    if (!voted) throw refuse('result-finding', `${finding} is no saved finding of ${unit.id}.`, 'run the command as your brief gives it; when it is the same, return your full text and this error.');
    const first = saved.find((r) => r.step === step && r.vote?.finding === finding && r.vote.method === method)?.vote;
    if (first) throw refuse('result-vote', `${finding} has a saved ${method} vote in the step ${step} already, and each method counts once.`, `return this line of the saved vote as your whole result: ${own(first.verdict)}`);
    // The number takes that finding out of the group, so a slip in it would leave a defect with no verifier.
    const { id: other } = splitOther(vote.otherDefect ?? '');
    if (other !== undefined && !othersOf(results.state, voted).some((f) => f.id === other)) throw formRefusal([`vote, other defect: ${other} is no other finding of a group of ${finding}`]);
    if (misses.length > 0) throw quoteRefusal(misses, 'check that your verdict still holds');
    saveVote(results, source, finding, method, vote);
  });
  return own(vote.verdict);
}

function addGroups(project: Project, unit: Unit, step: string): string {
  const input = readFileSync(0, 'utf8');
  const source = { step, ...commits(project.root, readWorkspace(project)) };
  const own = (groups: string[][]) => `saved: ${groups.map(([main, ...others]) => `${main} with ${others.join(', ')}`).join('; ') || 'no groups'}`;
  // Each refusal is thrown, so that nothing is written.
  return updateResults(project, unit, (results) => {
    const first = groupsOf(results.state, step);
    // Both before the form: the agent has nothing to correct.
    if (first) throw refuse('result-merger', `the step ${step} has saved groups already, and one merger counts.`, `return this line of the saved groups as your whole result: ${own(first)}`);
    if (results.state.results.some((r) => r.step === step && r.vote)) throw refuse('result-voted', `the step ${step} has a saved vote already, and groups would change what it judged.`, 'return your full result and this error, and change nothing in the project.');
    const read = readGroups(input, (id) => groupProblem(results.state, step, id));
    if ('problems' in read) throw formRefusal(read.problems);
    return own(saveGroups(results, source, read.result));
  });
}

// True for the hash, short or full, of one commit in the history of HEAD; a short one of two commits names none.
// The history is read as a whole, and git is never asked for the hash: a partial clone fetches an object that it
// does not have, and that can run a program that the client config names.
function historyOf(run: (args: string[]) => GitResult): (hash: string) => boolean {
  let commits: string[] | undefined;
  return (hash) => {
    commits ??= run(['rev-list', 'HEAD']).stdout.split('\n');
    return commits.filter((commit) => commit.startsWith(hash.toLowerCase())).length === 1;
  };
}

// Refuses a commit that is neither in the history of the project nor in the one of the client repo.
function refuseCommits(root: string, ws: Workspace | undefined, given: Work['commits']): void {
  const dir = clientDir(ws);
  const inRoot = historyOf((args) => git(root, args));
  const inClient = dir === undefined ? () => false : historyOf((args) => clientGitNoFetch(dir, args));
  const wrong = given.filter(({ hash }) => !inRoot(hash) && !inClient(hash));
  if (wrong.length === 0) return;
  const branch = dir === undefined ? '' : clientGit(dir, ['symbolic-ref', '--quiet', '--short', 'HEAD']).stdout.trim();
  const client = dir === undefined ? '' : ` or of the client ${branch === '' ? 'HEAD' : `branch ${branch}`}`;
  const what = `${wrong.length === 1 ? 'commit' : 'commits'} not in the history of ${currentBranch(root) ?? 'HEAD'}${client}`;
  throw refusal('result-commit', what, wrong.map(({ field, hash }) => `${field}: ${hash}`), 'write the full hash of each of these commits as git log prints it on that branch, then run the same command again with the whole result on stdin. When a commit is on another branch, do not move it and do not leave it out: return your full result and this error.');
}

const TO_ASK: readonly Kind[] = ['wrong AC test', 'major HOW choice', 'live write'];

function addWork(project: Project, unit: Unit, step: string, agent: WorkAgent): string {
  const read = readWork(readFileSync(0, 'utf8'), agent);
  if ('problems' in read) throw formRefusal(read.problems);
  const work = read.result;
  const ws = readWorkspace(project);
  refuseCommits(project.root, ws, work.commits);
  const source = { step, ...commits(project.root, ws) };
  updateResults(project, unit, (results) => saveWork(results, source, agent, work));
  const count = (...kinds: Kind[]) => work.entries.filter(({ kind }) => kinds.includes(kind)).length;
  return `saved: ${agent} ${step}, failed: ${count('fail')}, open: ${count('open')}, to ask: ${count(...TO_ASK)}`;
}

function addCodeMap(project: Project, unit: Unit, step: string): string {
  const ws = readWorkspace(project);
  const client = ws !== undefined && clientDir(ws) !== undefined ? workspacePrefix(ws) : undefined;
  const read = readCodeMap(readFileSync(0, 'utf8'), project.root, client);
  if ('problems' in read) throw formRefusal(read.problems);
  const source = { step, ...commits(project.root, ws) };
  updateResults(project, unit, (results) => saveCodeMap(results, source, read.result));
  const count = (kind: MapKind) => read.result.entries.filter((e) => e.kind === kind).length;
  return `saved: ${EXPLORER} ${step}, files: ${count('file')}, to ask: ${count('major HOW choice')}`;
}

function leadRefusal(problems: string[], record: string, complete: boolean): CliError {
  const missing = complete ? `start each agent that has no saved result (when a reviewer or a verifier gave none twice: save "result: stopped" with that point under "to ask"), and ` : '';
  return refusal('result-review', problems.length === 1 ? 'problem' : 'problems', problems, `${missing}correct ## Findings of ${record} (a row about a saved finding names its file, or starts its text with its bug class) or the field that a line names. Then run the same command again with the whole result on stdin. Never write a row, a result, or a lens for work that was not done.`);
}

function addLead(project: Project, unit: Unit, step: string): string {
  const input = readFileSync(0, 'utf8');
  const source = { step, ...commits(project.root, readWorkspace(project)) };
  const own = ({ result, fixed, entries }: Pick<Lead, 'result' | 'fixed' | 'entries'>) => {
    const count = (kind: LeadKind) => entries.filter((e) => e.kind === kind).length;
    return `saved: ${REVIEW_LEAD} ${step}, ${result}, fixed: ${fixed.length}, blockers: ${count('blocker')}, to ask: ${count('to ask')}`;
  };
  // Each refusal is thrown, so that nothing is written.
  return updateResults(project, unit, (results) => {
    const first = results.state.results.find((r) => r.step === step && r.lead)?.lead;
    // Before the form: the lead has nothing to correct.
    if (first) throw refuse('result-lead', `the step ${step} has a saved result of a lead already, and one counts.`, `return this line of the saved result as your whole result: ${own(first)}`);
    const read = readLead(input);
    if ('problems' in read) throw formRefusal(read.problems);
    const lead = read.result;
    const problems = reviewProblems(project, unit, results.state, lead);
    if (problems.length > 0) throw leadRefusal(problems, project.rel(project.recordFile(unit)), lead.result === 'complete');
    saveLead(results, source, lead);
    return own(lead);
  });
}

// The fields of an output line. A `|` in a field is escaped, so that no text of an agent and no file name
// adds a field, and the session copies it into a table row as it is.
const line = (...fields: string[]) => fields.map((f) => f.replaceAll('|', '\\|')).join(' | ');

const wrongCitation = (wrong: string[]) => (wrong.length === 0 ? [] : [`wrong citation: ${[...new Set(wrong)].join(', ')}`]);

// The line of a finding: its place and text from its first report, its highest severity, and the highest
// confidence of its reports. The line of a main finding has the confidence and the mark of its whole group.
function findingLine(state: State, f: Finding): string {
  const first = f.reports[0]!;
  const main = groupOf(state, f)[0]!;
  const { confidence, preExisting } = marksOf(state, f);
  return line(
    `finding: ${f.id}`,
    f.severity,
    confidence,
    ...(preExisting ? ['pre-existing'] : []),
    first.lens,
    first.location,
    `${f.bugClass}: ${first.description}`,
    ...(f.rejected === undefined ? [] : [`rejected: quote not found: ${f.rejected}`]),
    ...wrongCitation(f.reports.flatMap((r) => r.wrong)),
    ...(main === f ? [] : [`same defect as: ${main.id}`]),
  );
}

// The line of a report that came back: its own place and text, because it can be another defect.
const againLine = (f: Finding, r: Report) => line(`again: ${f.id}`, r.agent, f.severity, r.location, `${f.bugClass}: ${r.description}`, ...wrongCitation(r.wrong));

// The kinds that the list gives as a number, with the name of that line.
const COUNTED: Partial<Record<Kind, string>> = { pass: 'passed', tests: 'tests', map: 'map' };
// A passed check that has a line too: the `verify` item of the record names each one.
const isSessionCheck = ({ kind, name = '' }: Entry) => kind === 'pass' && /\bAC-\d{2,}\b/.test(name) && name.includes('session check');

// The kinds that stand in the list in full.
const IN_FULL: readonly string[] = [...TO_ASK, 'to ask'];

function entryLine({ kind, name, text }: Entry<Kind | MapKind | LeadKind>): string {
  const texts = name === undefined ? [text] : [name, text];
  const [first = '', ...rest] = IN_FULL.includes(kind) ? texts : texts.map(cut);
  return line(`${kind}: ${first}`, ...rest);
}

// The block of a test writer, an implementer, or a checker.
function workLines(id: string, { file, entries }: NonNullable<Saved['work']>): string[] {
  const ofKind = (kind: Kind) => {
    const own = entries.filter((e) => e.kind === kind);
    const counted = COUNTED[kind];
    if (counted === undefined) return own.map(entryLine);
    return [...own.filter(isSessionCheck).map(entryLine), ...(own.length === 0 ? [] : [`${counted}: ${own.length}`])];
  };
  return [`full text: ${resultsFolder(id)}/${file}`, ...KINDS.flatMap(ofKind)];
}

// The block of an explorer. Only the agents need its test files and the text of `map`, and they read the file.
function mapLines(id: string, { file, entries }: NonNullable<Saved['codeMap']>): string[] {
  const ofKind = (kind: MapKind) => {
    const own = entries.filter((e) => e.kind === kind);
    return kind === 'tests' && own.length > 0 ? [`tests: ${own.length}`] : own.map(entryLine);
  };
  return [`full text: ${resultsFolder(id)}/${file}`, ...MAP_KINDS.flatMap(ofKind)];
}

// The block of a review lead, with each suggestion of the agents of its review that it does not have.
function leadLines(id: string, { file, result, entries }: NonNullable<Saved['lead']>, suggestions: string[]): string[] {
  const kinds = LEAD_KINDS.filter((kind) => kind !== 'skipped lens');
  const own = kinds.flatMap((kind) => entries.filter((e) => e.kind === kind).map(entryLine));
  const more = new Set(suggestions.map((text) => entryLine({ kind: 'suggestion', text })).filter((l) => !own.includes(l)));
  return [`full text: ${resultsFolder(id)}/${file}`, `result: ${result}`, ...own, ...more];
}

// The short lines of one step; undefined when it has no saved result.
function stepLines(state: State, id: string, step: string, now: Pick<Source, 'head' | 'client'>): string[] | undefined {
  const results = state.results.filter((r) => r.step === step);
  if (results.length === 0) return undefined;
  const short = (commit: string) => commit.slice(0, 12);
  const again = ({ finding, report }: State['results'][number]['again'][number]) => {
    const f = state.findings.find(({ id }) => id === finding)!;
    return againLine(f, f.reports[report]!);
  };
  const votes = results.flatMap((r) => (r.vote ? [r.vote] : []));
  const lead = results.find((r) => r.lead);
  const agents = lead && agentTexts(state, lead);
  const rotate = results.flatMap((r) => r.rotate);
  return [
    `results: ${id} ${step}`,
    ...results.map((r) => `agent: ${r.agent} at ${short(r.head)}${r.client === undefined ? '' : ` client ${short(r.client)}`}, later commit: ${r.head === now.head && r.client === now.client ? 'no' : 'yes'}`),
    ...results.flatMap(({ work, codeMap, lead }) => (work ? workLines(id, work) : codeMap ? mapLines(id, codeMap) : lead ? leadLines(id, lead, agents!.suggestions) : [])),
    ...state.findings.filter((f) => f.reports[0]!.step === step).map((f) => findingLine(state, f)),
    ...votes.map((v) => line(`vote: ${v.finding}`, v.method, v.verdict, v.severity, ...(v.test === undefined ? [] : [`test: ${v.test}`]))),
    ...results.flatMap((r) => r.answers.map((a) => line(`answer: ${a.id}`, a.text))),
    ...results.flatMap((r) => r.again.map(again)),
    ...results.flatMap((r) => r.notRead.map((file) => line(`not read: ${file}`, r.agent))),
    ...(agents ? [...new Set([...rotate, ...agents.rotate])] : rotate).map((text) => line(`rotate: ${text}`)),
    ...votes.flatMap((v) => (v.otherDefect === undefined ? [] : [line(`other defect: ${v.finding} ${v.method}`, v.otherDefect)])),
    `folder: ${resultsFolder(id)}/`,
  ];
}

type Add = (project: Project, unit: Unit, step: string) => string;

function noExtra(extra: string[]): void {
  if (extra.length > 0) throw usage(`unexpected argument "${clean(extra[0]!)}".`);
}

function reviewerArgs([lensSet, ...extra]: string[], checks: string | undefined): Add {
  if (lensSet === undefined) throw usage("result add needs <ID> <step> reviewer '<lens set>'.");
  if (!LENS_SETS.includes(lensSet)) throw usage(`"${clean(lensSet)}" is no lens set: ${LENS_SETS.join(', ')}.`);
  noExtra(extra);
  const ids = checks?.split(',') ?? [];
  const wrong = ids.find((id) => !isAsked(id));
  if (wrong !== undefined) throw usage(`"${clean(wrong)}" in --checks is no finding ID and no issue; write --checks F-01,F-02, or --checks issue-1 for an issue of uat.`);
  return (project, unit, step) => addReview(project, unit, step, lensSet, ids);
}

function verifierArgs([finding, name, ...extra]: string[], checks: string | undefined): Add {
  if (finding === undefined || name === undefined) throw usage(`result add needs <ID> <step> verifier <F-##> <${METHOD_NAMES.join('|')}>.`);
  if (!isId(finding)) throw usage(`"${clean(finding)}" is no finding ID, for example F-01.`);
  const method = METHOD_NAMES.find((m) => m === name);
  if (method === undefined) throw usage(`"${clean(name)}" is no method of a verifier: ${METHOD_NAMES.join(', ')}.`);
  noExtra(extra);
  if (checks !== undefined) throw usage('--checks is an option of reviewer, not of verifier.');
  return (project, unit, step) => addVote(project, unit, step, finding, method);
}

// The arguments of an agent that takes none.
const noArgs = (agent: string, add: Add) => (extra: string[], checks: string | undefined): Add => {
  noExtra(extra);
  if (checks !== undefined) throw usage(`--checks is an option of reviewer, not of ${agent}.`);
  return add;
};

const AGENTS = new Map([
  ['reviewer', reviewerArgs],
  ['verifier', verifierArgs],
  ['merger', noArgs('merger', addGroups)],
  ...WORK_AGENTS.map((agent) => [agent, noArgs(agent, (project, unit, step) => addWork(project, unit, step, agent))] as const),
  [EXPLORER, noArgs(EXPLORER, addCodeMap)],
  [REVIEW_LEAD, noArgs(REVIEW_LEAD, addLead)],
]);

function checkUnitId(id: string): void {
  if (!/^[MQ]-\d{3,}$/.test(id)) throw usage(`"${clean(id)}" is not a milestone or quick ID.`);
}

function checkUnitStep(id: string, step: string): void {
  checkUnitId(id);
  if (!isSlug(step)) throw usage(`the step "${clean(step)}" is no lowercase slug of at most ${SLUG_MAX} characters, for example review-1.`);
}

// Reads only: no lock and no write, and the unit can have any state.
function runList(argv: string[], cwd: string): string {
  const [id, step, ...extra] = parse(argv, []).positionals;
  if (id === undefined || step === undefined) throw usage('result list needs <ID> <step>.');
  checkUnitStep(id, step);
  noExtra(extra);
  const project = writableProject(cwd);
  knownUnit(project, id);
  const state = loadState(project.root, id);
  if (state instanceof Damaged) throw damagedRefusal(state);
  const lines = state && stepLines(state, id, step, commits(project.root, readWorkspace(project)));
  if (lines) return lines.join('\n');
  const steps = [...new Set(state?.results.map((r) => r.step))];
  throw refuse('result-step', `${id} has no saved result of the step ${step}.`, `hand in the full text that an agent returned, with specstral result add. Then start the agents that have no result, or list a step that has one: ${steps.join(', ') || `none of ${id}`}.`);
}

const counted = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

// How far the review of a unit is, in one line on its newest step. Reads only, as runList.
function runProgress(argv: string[], cwd: string): string {
  const [id, ...extra] = parse(argv, []).positionals;
  if (id === undefined) throw usage('result progress needs <ID>.');
  checkUnitId(id);
  noExtra(extra);
  const project = writableProject(cwd);
  knownUnit(project, id);
  const saved = loadDated(project.root, id);
  if (saved instanceof Damaged) throw damagedRefusal(saved);
  const step = saved?.state.results.at(-1)?.step;
  if (saved === undefined || step === undefined) return `${id}: nothing saved yet`;
  const results = saved.state.results.filter((r) => r.step === step);
  const votes = results.filter((r) => r.vote).length;
  const findings = saved.state.findings.filter((f) => f.reports[0]!.step === step).length;
  const minutes = Math.floor((Date.now() - saved.changed) / 60_000);
  return `${id} ${step}: ${counted(results.length - votes, 'agent')} saved, ${counted(findings, 'finding')}, ${counted(votes, 'vote')}, last save ${minutes < 1 ? 'less than 1 minute' : counted(minutes, 'minute')} ago`;
}

function runAdd(argv: string[], cwd: string): string {
  const { positionals, checks } = parse(argv, ['checks']);
  const [id, step, agent, ...rest] = positionals;
  if (id === undefined || step === undefined || agent === undefined) throw usage("result add needs <ID> <step>, then reviewer '<lens set>', verifier <F-##> <method>, merger, test-writer, implementer, checker, explorer, or review-lead.");
  checkUnitStep(id, step);
  const argsOf = AGENTS.get(agent);
  if (!argsOf) throw usage(`"${clean(agent)}" is no agent of result add: ${[...AGENTS.keys()].join(', ')}.`);
  const add = argsOf(rest, checks);
  refuseTemporary(findRoot(cwd), id);
  const project = writableProject(cwd);
  try {
    return add(project, buildingUnit(project, id), step);
  } catch (error) {
    if (error instanceof CliError && REPAIRED.includes(error.rule)) error.next = `return your full result and this error, and change nothing in the project. The session finds the repair with specstral result list ${id} ${step} or specstral check ${id}.`;
    throw error;
  }
}

// The refusals that need a repair of the project. It is no work of the agent that runs `result add`, and
// other agents still save in the folder.
const REPAIRED = ['result-folder', 'result-files', 'result-state', 'unknown-unit'];

export function runResult(argv: string[], cwd: string): string {
  const [action, ...rest] = argv;
  try {
    if (action === 'add') return runAdd(rest, cwd);
    if (action === 'list') return runList(rest, cwd);
    if (action === 'progress') return runProgress(rest, cwd);
    throw usage(action === undefined ? 'result needs an action: add, list, progress.' : `"${clean(action)}" is no action of result: add, list, progress.`);
  } catch (error) {
    // A refusal can hold text of an agent, of a file, or of the command line.
    if (error instanceof Error) error.message = cleanLines(error.message);
    if (error instanceof CliError) error.next = cleanLines(error.next);
    throw error;
  }
}
