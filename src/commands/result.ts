import { readFileSync } from 'node:fs';
import { parse } from '../args.ts';
import { writableProject } from '../context.ts';
import { currentBranch, git, head, worktrees } from '../git.ts';
import { CliError, refuse, usage } from '../issues.ts';
import { Project, SLUG, SLUG_MAX, findRoot, type Unit } from '../project.ts';
import { LENSES, METHOD_NAMES, readReview, readVote, type Method, type Vote } from '../results/form.ts';
import { ResultQuotes, checkAnswers, checkFindings, checkVote } from '../results/quotes.ts';
import { resultsFolder } from '../results/folder.ts';
import { clean, damagedRefusal, isDamaged, isFirstTry, isId, loadState, saveReview, saveVote, updateResults, type Finding, type Source, type State } from '../results/state.ts';
import { clientGit, readWorkspace, shellWord, type Workspace } from '../workspace.ts';

// `specstral result` (.specstral/architecture/review-results.md): the result of a reviewer or a verifier
// of a unit review, saved in files, with one short line for the session.

// The lens sets of plugin/agents/reviewer.md ## Invariants.
const LENS_SETS: readonly string[] = ['combined', 'guard', 'design', 'docs', ...LENSES];

// A refusal with one line per problem.
function refusal(rule: string, what: string, problems: string[], next: string): CliError {
  return refuse(rule, [`${problems.length} ${what}, nothing saved:`, ...problems.map(clean), ''].join('\n').trimEnd(), next);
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
  const [dir, common] = git(root, ['rev-parse', '--path-format=absolute', '--git-dir', '--git-common-dir']).stdout.split('\n');
  if (dir === common || currentBranch(root) !== undefined) return;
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

// The commits that are HEAD now; none in a repo with no commit.
function commits(root: string, ws: Workspace | undefined): Pick<Source, 'head' | 'client'> {
  const hasClient = ws !== undefined && !['invalid', 'missing', 'not-repo'].includes(ws.problem?.kind ?? '');
  const client = hasClient ? clientGit(ws.dir, ['rev-parse', '--verify', '--quiet', 'HEAD']).stdout.trim() : '';
  return { head: head(root) ?? 'none', ...(client === '' ? {} : { client }) };
}

const formRefusal = (problems: string[]) => refusal('result-form', problems.length === 1 ? 'problem' : 'problems', problems, 'correct each of these lines, then run the same command again with the whole result on stdin.');

const quoteRefusal = (misses: string[], keep: string) => refusal('result-quote', misses.length === 1 ? 'quote not found' : 'quotes not found', misses, `copy each of these quotes again from its line in the file (a removed line: <base>:<file>:<line>), ${keep}, then run the same command again with the whole result on stdin.`);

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
  // The first try is kept in the state, so its refusal is returned, not thrown.
  const out = updateResults(project, unit, (results) => {
    if (misses.length === 0 || !isFirstTry(results, step, lensSet)) return saveReview(results, source, lensSet, { ...rest, answers: checked.answers, findings });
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
  const line = (verdict: Vote['verdict']) => `saved: ${finding} ${method} ${verdict}`;
  // Each refusal is thrown, so that nothing is written: a vote has no second try.
  updateResults(project, unit, (results) => {
    const { findings, results: saved } = results.state;
    if (!findings.some((f) => f.id === finding)) throw refuse('result-finding', `${finding} is no saved finding of ${unit.id}.`, 'run the command as your brief gives it; when it is the same, return your full text and this error.');
    const first = saved.find((r) => r.step === step && r.vote?.finding === finding && r.vote.method === method)?.vote;
    if (first) throw refuse('result-vote', `${finding} has a saved ${method} vote in the step ${step} already, and each method counts once.`, `return this line of the saved vote as your whole result: ${line(first.verdict)}`);
    if (misses.length > 0) throw quoteRefusal(misses, 'check that your verdict still holds');
    saveVote(results, source, finding, method, vote);
  });
  return line(vote.verdict);
}

// The line of a finding: its place and text from its first report, and its highest severity.
function findingLine(f: Finding): string {
  const first = f.reports[0]!;
  const wrong = [...new Set(f.reports.flatMap((r) => r.wrong))];
  return [
    `finding: ${f.id}`,
    f.severity,
    first.confidence,
    ...(first.preExisting ? ['pre-existing'] : []),
    first.lens,
    first.location,
    `${f.bugClass}: ${first.description}`,
    ...(f.rejected === undefined ? [] : [`rejected: quote not found: ${f.rejected}`]),
    ...(wrong.length === 0 ? [] : [`wrong citation: ${wrong.join(', ')}`]),
  ].join(' | ');
}

// The short lines of one step; undefined when it has no saved result.
function stepLines(state: State, id: string, step: string, now: Pick<Source, 'head' | 'client'>): string[] | undefined {
  const results = state.results.filter((r) => r.step === step);
  if (results.length === 0) return undefined;
  const short = (commit: string) => commit.slice(0, 12);
  const severity = (finding: string) => state.findings.find((f) => f.id === finding)!.severity;
  const votes = results.flatMap((r) => (r.vote ? [r.vote] : []));
  return [
    `results: ${id} ${step}`,
    ...results.map((r) => `agent: ${r.agent} at ${short(r.head)}${r.client === undefined ? '' : ` client ${short(r.client)}`}, later commit: ${r.head === now.head && r.client === now.client ? 'no' : 'yes'}`),
    ...state.findings.filter((f) => f.reports[0]!.step === step).map(findingLine),
    ...votes.map((v) => `vote: ${v.finding} | ${v.method} | ${v.verdict} | ${v.severity}${v.test === undefined ? '' : ` | test: ${v.test}`}`),
    ...results.flatMap((r) => r.answers.map((a) => `answer: ${a.id} | ${a.text}`)),
    ...results.flatMap((r) => r.again.map((finding) => `again: ${finding} | ${r.agent} | ${severity(finding)}`)),
    ...results.flatMap((r) => r.notRead.map((file) => `not read: ${file} | ${r.agent}`)),
    ...results.flatMap((r) => r.rotate.map((text) => `rotate: ${text}`)),
    ...votes.flatMap((v) => (v.otherDefect === undefined ? [] : [`other defect: ${v.finding} ${v.method} | ${v.otherDefect}`])),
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
  const wrong = ids.find((id) => !isId(id));
  if (wrong !== undefined) throw usage(`"${clean(wrong)}" in --checks is no finding ID; write --checks F-01,F-02.`);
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

function checkUnitStep(id: string, step: string): void {
  if (!/^[MQ]-\d{3,}$/.test(id)) throw usage(`"${clean(id)}" is not a milestone or quick ID.`);
  if (!SLUG.test(step) || step.length > SLUG_MAX) throw usage(`the step "${clean(step)}" is no lowercase slug of at most ${SLUG_MAX} characters, for example review-1.`);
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
  if (isDamaged(state)) throw damagedRefusal(state);
  const lines = state && stepLines(state, id, step, commits(project.root, readWorkspace(project)));
  if (lines) return lines.join('\n');
  const steps = [...new Set(state?.results.map((r) => r.step))];
  throw refuse('result-step', `${id} has no saved result of the step ${step}.`, steps.length > 0 ? `use a step that has one: ${steps.join(', ')}.` : `no step of ${id} has one; start the agents of the step, then list it again.`);
}

function runAdd(argv: string[], cwd: string): string {
  const { positionals, checks } = parse(argv, ['checks']);
  const [id, step, agent, ...rest] = positionals;
  if (id === undefined || step === undefined || agent === undefined) throw usage("result add needs <ID> <step>, then reviewer '<lens set>' or verifier <F-##> <method>.");
  checkUnitStep(id, step);
  if (agent !== 'reviewer' && agent !== 'verifier') throw usage(`"${clean(agent)}" is no agent of result add: reviewer, verifier.`);
  const add = agent === 'reviewer' ? reviewerArgs(rest, checks) : verifierArgs(rest, checks);
  refuseTemporary(findRoot(cwd), id);
  const project = writableProject(cwd);
  return add(project, buildingUnit(project, id), step);
}

const cleanLines = (text: string) => text.split('\n').map(clean).join('\n');

export function runResult(argv: string[], cwd: string): string {
  const [action, ...rest] = argv;
  try {
    if (action === 'add') return runAdd(rest, cwd);
    if (action === 'list') return runList(rest, cwd);
    throw usage(action === undefined ? 'result needs an action: add, list.' : `"${clean(action)}" is no action of result: add, list.`);
  } catch (error) {
    // A refusal can hold text of an agent, of a file, or of the command line.
    if (error instanceof Error) error.message = cleanLines(error.message);
    if (error instanceof CliError) error.next = cleanLines(error.next);
    throw error;
  }
}
