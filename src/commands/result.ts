import { readFileSync } from 'node:fs';
import { parse } from '../args.ts';
import { writableProject } from '../context.ts';
import { currentBranch, git, head, worktrees } from '../git.ts';
import { CliError, refuse, usage } from '../issues.ts';
import { Project, SLUG, SLUG_MAX, findRoot, type Unit } from '../project.ts';
import { LENSES, readReview } from '../results/form.ts';
import { ResultQuotes, checkFindings } from '../results/quotes.ts';
import { clean, isFirstTry, saveReview, updateResults, type Source } from '../results/state.ts';
import { clientGit, readWorkspace, shellWord, type Workspace } from '../workspace.ts';

// `specstral result` (.specstral/architecture/review-results.md): the result of a reviewer of a unit
// review, saved in files, with one short line for the session.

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

function buildingUnit(project: Project, id: string): Unit {
  const unit = project.unit(id);
  if (!unit) throw refuse('unknown-unit', `${id} is not in this working tree.`, 'check the ID with specstral status, or switch to its branch.');
  const state = project.status(unit);
  if (state !== 'building') throw refuse('result-state', `${id} is ${state ?? 'without a status'}, and result add needs it building.`, `check the ID and its state with specstral status ${id}.`);
  return unit;
}

// The commits that the agent read; none in a repo with no commit.
function commits(root: string, ws: Workspace | undefined): Pick<Source, 'head' | 'client'> {
  const hasClient = ws !== undefined && !['invalid', 'missing', 'not-repo'].includes(ws.problem?.kind ?? '');
  const client = hasClient ? clientGit(ws.dir, ['rev-parse', '--verify', '--quiet', 'HEAD']).stdout.trim() : '';
  return { head: head(root) ?? 'none', ...(client === '' ? {} : { client }) };
}

function addReview(project: Project, unit: Unit, step: string, lensSet: string): string {
  const read = readReview(readFileSync(0, 'utf8'));
  if ('problems' in read) throw refusal('result-form', read.problems.length === 1 ? 'problem' : 'problems', read.problems, 'correct each of these lines, then run the same command again with the whole result on stdin.');
  const { blocks, ...rest } = read.result;
  const ws = readWorkspace(project);
  const { findings, misses } = checkFindings(blocks, new ResultQuotes(project.root, ws));
  const source = { step, ...commits(project.root, ws) };
  // The first try is kept in the state, so its refusal is returned, not thrown.
  const out = updateResults(project, unit, (results) => {
    if (misses.length === 0 || !isFirstTry(results, step, lensSet)) return saveReview(results, source, lensSet, { ...rest, findings });
    return refusal('result-quote', misses.length === 1 ? 'quote not found' : 'quotes not found', misses, 'copy each of these quotes again from its line in the file (a removed line: <base>:<file>:<line>), keep every finding, then run the same command again with the whole result on stdin.');
  });
  if (out instanceof CliError) throw out;
  const lines = [out.saved.length > 0 ? `saved: ${out.saved.join(', ')}` : '', out.again.length > 0 ? `again: ${out.again.join(', ')}` : ''].filter((l) => l !== '');
  return lines.join('; ') || 'saved: no findings';
}

function runAdd(argv: string[], cwd: string): string {
  const [id, step, agent, lensSet, ...extra] = parse(argv, []).positionals;
  if (id === undefined || step === undefined || agent === undefined || lensSet === undefined) throw usage("result add needs <ID> <step> reviewer '<lens set>'.");
  if (!/^[MQ]-\d{3,}$/.test(id)) throw usage(`"${clean(id)}" is not a milestone or quick ID.`);
  if (!SLUG.test(step) || step.length > SLUG_MAX) throw usage(`the step "${clean(step)}" is no lowercase slug of at most ${SLUG_MAX} characters, for example review-1.`);
  if (agent !== 'reviewer') throw usage(`"${clean(agent)}" is no agent of result add: reviewer.`);
  if (!LENS_SETS.includes(lensSet)) throw usage(`"${clean(lensSet)}" is no lens set: ${LENS_SETS.join(', ')}.`);
  if (extra.length > 0) throw usage(`unexpected argument "${clean(extra[0]!)}".`);
  refuseTemporary(findRoot(cwd), id);
  const project = writableProject(cwd);
  return addReview(project, buildingUnit(project, id), step, lensSet);
}

const cleanLines = (text: string) => text.split('\n').map(clean).join('\n');

export function runResult(argv: string[], cwd: string): string {
  const [action, ...rest] = argv;
  try {
    if (action === 'add') return runAdd(rest, cwd);
    throw usage(action === undefined ? 'result needs an action: add.' : `"${clean(action)}" is no action of result: add.`);
  } catch (error) {
    // A refusal can hold text of an agent, of a file, or of the command line.
    if (error instanceof Error) error.message = cleanLines(error.message);
    if (error instanceof CliError) error.next = cleanLines(error.next);
    throw error;
  }
}
