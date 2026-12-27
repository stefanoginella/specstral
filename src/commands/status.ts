import { agentsBlock, blockRevision } from '../agents-block.ts';
import { parse } from '../args.ts';
import { dueRows, localToday, nextRows, roadmapDoc } from '../backlog.ts';
import { NO_SIGNATURE, currentBranch, defaultBranch, git as runGit, gitLines, isRepo, unmergedBranches } from '../git.ts';
import { refuse, usage } from '../issues.ts';
import { contentLines, findSection, scalar } from '../markdown.ts';
import { Project, byId, findRoot, quickOnRef, type MilestoneRow, type Unit } from '../project.ts';
import { readTemplate } from '../templates.ts';
import { VERSION } from '../version.ts';
import { readWorkspace, workspaceKey, workspaceLine, type Workspace } from '../workspace.ts';
import { checklist, isReopened, milestoneCommand } from './set.ts';

// The derived view of .specstral/architecture/cli.md ## CLI: line 1 is the version, in workspace mode the
// workspace line, then the units, then `Next: <command>`.

const UNIT_BRANCH = /^([iqr])-(\d{3,})-/;
// The branch of a combined release (.specstral/architecture/git.md ## Branching): the quick IDs in
// lowercase, in the order given.
const RELEASE_BRANCH = /^release-q-\d{3,}(?:-q-\d{3,})+$/;

// Row 10 of the `Next:` table (.specstral/architecture/cli.md ## CLI), off an explore branch.
const OTHERWISE = '/specstral:plan, or /specstral:quick for a small change to released work';

interface Branches {
  current?: string;
  unmerged: string[];
}

function branches(project: Project): Branches | undefined {
  if (!isRepo(project.root)) return undefined;
  const base = defaultBranch(project.root, project.configValue('default_branch'));
  return {
    current: currentBranch(project.root),
    unmerged: unmergedBranches(project.root, base)
      .filter((b) => UNIT_BRANCH.test(b) || RELEASE_BRANCH.test(b) || b === 'specstral-setup')
      .sort(),
  };
}

interface DoneQuick {
  id: string;
  title: string;
}

// The `done` quicks of the unmerged `q-###-` branches that the working tree does not hold, in ID
// order. Each `Q-###.md` is read on its branch through git (ls-tree and show, no checkout), so
// status stays read-only.
function doneQuicks(project: Project, git: Branches | undefined): DoneQuick[] {
  const found: DoneQuick[] = [];
  for (const branch of git?.unmerged ?? []) {
    const match = UNIT_BRANCH.exec(branch);
    if (match?.[1] !== 'q') continue;
    const id = `Q-${match[2]}`;
    if (project.unit(id)) continue;
    const quick = quickOnRef(project.root, `refs/heads/${branch}`, id);
    if (!quick || scalar(quick.doc, 'status') !== 'done') continue;
    found.push({ id, title: scalar(quick.doc, 'title') ?? quick.slug });
  }
  return found.sort(byId);
}

export function blockers(project: Project, unit: Unit): string[] {
  const doc = project.doc(project.recordFile(unit));
  const section = doc && findSection(doc, 'Blockers');
  return doc && section ? contentLines(doc, section).map((l) => l.text) : [];
}

function activeInitiative(project: Project): Unit | undefined {
  return project.units.find((u) => u.type === 'I' && project.status(u) === 'active');
}

function openQuicks(project: Project): Unit[] {
  return project.units.filter((u) => u.type === 'Q' && project.status(u) !== 'released');
}

// The milestones of an initiative in build order (.specstral/architecture/cli.md ## CLI): the row order of
// `## Milestones`, a row with a folder as its folder and a full row without one as `planned`; then
// the folders with no row, in ID order. An index row without a folder is not a milestone.
interface Milestone {
  id: string;
  unit?: Unit;
  row?: MilestoneRow;
}

function milestoneList(project: Project, initiative: Unit): Milestone[] {
  const folders = project.milestones(initiative.id);
  const list: Milestone[] = [];
  for (const row of project.rows(initiative)) {
    if (list.some((m) => m.id === row.id)) continue;
    const unit = folders.find((u) => u.id === row.id);
    if (unit) list.push({ id: row.id, unit });
    else if (!row.index) list.push({ id: row.id, row });
  }
  for (const unit of folders) if (!list.some((m) => m.id === unit.id)) list.push({ id: unit.id, unit });
  return list;
}

function milestoneStatus(project: Project, m: Milestone): string | undefined {
  return m.unit ? project.status(m.unit) : 'planned';
}

// A reopened milestone, whatever its place in the order: only uat closes it again (row 4a).
function reopenedMilestone(project: Project, milestones: Milestone[]): Milestone | undefined {
  return milestones.find((m) => m.unit && isReopened(project, m.unit));
}

function firstOpenMilestone(project: Project, milestones: Milestone[]): Milestone | undefined {
  return milestones.find((m) => milestoneStatus(project, m) !== 'done');
}

function branchUnit(project: Project, branch: string | undefined): Unit | undefined {
  const match = UNIT_BRANCH.exec(branch ?? '');
  return match ? project.unit(`${match[1]?.toUpperCase()}-${match[2]}`) : undefined;
}

// The IDs of the units in work, in order (.specstral/architecture/compaction-hooks.md ## After): the
// units of a release that is not finished, which another branch can hold; the active initiative and its
// milestone in work; each quick that is not released. With none of them, the unit of the current branch.
export function unitsInWork(project: Project): string[] {
  const git = branches(project);
  const ids = unfinishedRelease(project, git) ?? (git ? datedRelease(project) : undefined) ?? [];
  const initiative = activeInitiative(project);
  if (initiative) {
    const milestones = milestoneList(project, initiative);
    const current = (reopenedMilestone(project, milestones) ?? firstOpenMilestone(project, milestones))?.unit;
    ids.push(initiative.id, ...(current ? [current.id] : []));
  }
  ids.push(...openQuicks(project).map((q) => q.id));
  if (ids.length > 0) return [...new Set(ids)];
  const unit = branchUnit(project, git?.current);
  return unit ? [unit.id] : [];
}

export function nextCommand(project: Project, git: Branches | undefined, workspace: Workspace | undefined, branchDone: DoneQuick[]): string {
  if (git?.unmerged.includes('specstral-setup')) return 'merge the specstral-setup PR (gate 2), then run specstral status';
  if (!project.hasConfig) return '/specstral:setup';
  if (workspace?.problem) return '/specstral:setup';
  const set = unfinishedRelease(project, git);
  if (set && set.length > 0) return `/specstral:release ${set.join(' ')}`;
  const quicks = openQuicks(project);
  const working = quicks.find((q) => ['planned', 'defined', 'building'].includes(project.status(q) ?? ''));
  if (working) return `/specstral:quick ${working.id}`;
  const initiative = activeInitiative(project);
  const milestones = initiative ? milestoneList(project, initiative) : [];
  const reopened = git && reopenedMilestone(project, milestones);
  if (reopened) return `/specstral:uat ${reopened.id}`;
  const current = firstOpenMilestone(project, milestones);
  if (current) {
    const status = milestoneStatus(project, current);
    if (status === 'planned') return `/specstral:define ${current.id}`;
    if (current.unit && (status === 'defined' || status === 'building')) return milestoneCommand(project, current.unit);
  }
  if (initiative && milestones.length > 0 && !current) return `/specstral:release ${initiative.id}`;
  const done = quicks.find((q) => project.status(q) === 'done');
  // A done quick with done quicks on other unmerged quick branches: one combined release (Q-033).
  if (done) return `/specstral:release ${[done, ...branchDone].sort(byId).map((q) => q.id).join(' ')}`;
  const resume = releaseToResume(project, git);
  if (resume) return `/specstral:release ${resume.id}`;
  const unitBranches = git?.unmerged.filter((b) => b !== 'specstral-setup') ?? [];
  if (unitBranches.length > 0 && !unitBranches.includes(git?.current ?? '')) {
    // Two or more quick branches with a `done` quick: one combined release (M-024 D-03).
    if (branchDone.length >= 2) return `/specstral:release ${branchDone.map((q) => q.id).join(' ')}`;
    // A quick comes before the initiative (rows 4, 8), and `status` sees a quick's other states
    // only on its branch.
    return `git switch ${unitBranches.find((b) => b.startsWith('q-')) ?? unitBranches[0]}`;
  }
  // On an unmerged (explore) branch the explored idea goes to plan; else a small change to
  // released work fits quick too (Q-027).
  if (unitBranches.length > 0) return '/specstral:plan';
  return OTHERWISE;
}

// The unit IDs of a release that is not finished: a combined one, else one with no tag yet.
function unfinishedRelease(project: Project, git: Branches | undefined): string[] | undefined {
  return combinedRelease(git) ?? (git ? untaggedRelease(project) : undefined);
}

// A combined release that stopped (.specstral/architecture/combined-release.md ## Resume): an
// unmerged release-q-… branch exists, from any branch (M-024 D-13); the current one first, else
// the first by name. Returns the quick IDs of its name, in order.
function combinedRelease(git: Branches | undefined): string[] | undefined {
  const releases = git?.unmerged.filter((b) => RELEASE_BRANCH.test(b)) ?? [];
  const branch = releases.find((b) => b === git?.current) ?? releases[0];
  if (branch === undefined) return undefined;
  return [...branch.matchAll(/q-(\d{3,})/g)].map((m) => `Q-${m[1]}`);
}

// A release stopped before its tag (.specstral/architecture/release-and-quick.md ## release): the latest `chore: release v<version>` commit of
// the current branch has no tag `v<version>`. Returns the ID of each of its `Refs:` trailers, in order.
function untaggedRelease(project: Project): string[] | undefined {
  const latest = latestRelease(project, 'v[0-9]', /^chore: release (v\S+)\n/);
  if (!latest || runGit(project.root, ['rev-parse', '-q', '--verify', `refs/tags/${latest.version}`]).ok) return undefined;
  return latest.ids;
}

// With `version_scheme: none`, no tag marks the end of a release: the latest dated release commit counts
// as not finished while a local branch of the release exists, because the release deletes it last. Only
// the compaction hook uses this; the `Next:` line does not name such a release.
function datedRelease(project: Project): string[] | undefined {
  if (project.configValue('version_scheme') !== 'none') return undefined;
  const ids = latestRelease(project, '[0-9]{4}-', /^chore: release (\d{4}-\d{2}-\d{2})\n/)?.ids ?? [];
  const heads = gitLines(project.root, ['for-each-ref', '--format=%(refname:lstrip=2)', 'refs/heads']);
  const isOf = (branch: string, id: string) => branch.startsWith(`${id}-`) || (RELEASE_BRANCH.test(branch) && `${branch}-`.includes(`-${id}-`));
  return heads.some((branch) => ids.some((id) => isOf(branch, id.toLowerCase()))) ? ids : undefined;
}

// The latest release commit of the current branch whose subject matches: its version or date, and the
// ID of each of its `Refs:` trailers, in order.
function latestRelease(project: Project, grep: string, subject: RegExp): { version: string; ids: string[] } | undefined {
  // The grep also matches a body line, so the subject decides; %x00 ends each commit. The
  // newest 20 matches bound the read on a long history.
  const log = runGit(project.root, [...NO_SIGNATURE, 'log', '-n', '20', '-E', `--grep=^chore: release ${grep}`, '--format=%s%n%b%x00', 'HEAD']);
  const latest = (log.ok ? log.stdout.split('\0') : []).map((c) => c.trimStart()).find((c) => subject.test(c));
  const version = latest && subject.exec(latest)?.[1];
  return latest && version ? { version, ids: [...latest.matchAll(/^Refs: ([IQ]-\d{3,})$/gm)].map((m) => m[1] as string) } : undefined;
}

// A release stopped after its `released` commit: the current branch is still unmerged (.specstral/architecture/release-and-quick.md ## release).
function releaseToResume(project: Project, git: Branches | undefined): Unit | undefined {
  const unit = git?.current !== undefined && git.unmerged.includes(git.current) ? branchUnit(project, git.current) : undefined;
  return unit && unit.type !== 'R' && project.status(unit) === 'released' ? unit : undefined;
}

function rowLine(row: MilestoneRow): string {
  return `${row.id} planned "${row.slug.replaceAll('-', ' ')}" row`;
}

function milestoneLine(project: Project, m: Milestone): string {
  return m.unit ? unitLine(project, m.unit) : rowLine(m.row as MilestoneRow);
}

function unitLine(project: Project, unit: Unit): string {
  const doc = project.doc(unit.file);
  const title = (doc && scalar(doc, 'title')) ?? unit.slug;
  const details: string[] = [];
  const uat = doc && scalar(doc, 'uat');
  if (unit.type === 'M' && uat) details.push(`uat: ${uat}`);
  const status = project.status(unit) ?? '?';
  if (unit.type !== 'I' && ['building', 'done'].includes(status)) {
    const list = checklist(project, unit);
    if (list.exists) details.push(`checklist: ${list.closed.length}/${list.closed.length + list.open.length}`);
    const count = blockers(project, unit).length;
    if (count > 0) details.push(`blockers: ${count}`);
  }
  return `${unit.id} ${status} "${title}"${details.length > 0 ? ` ${details.join(', ')}` : ''}`;
}

// The due backlog rows (.specstral/architecture/cli.md ## CLI, M-026 D-01 to D-06): a date on or
// before the local date, or a milestone that is `defined`, `building`, or `done` in the working tree. A
// reopened milestone counts as `done`: `uat` works on it, and `define` does not.
function dueLines(project: Project): string[] {
  const today = localToday();
  const lines: string[] = [];
  for (const row of dueRows(roadmapDoc(project))) {
    let command: string | undefined;
    if (row.kind === 'date' && row.value <= today) command = '/specstral:plan';
    if (row.kind === 'milestone') {
      const unit = project.unit(row.value);
      const status = unit?.type === 'M' ? project.status(unit) : undefined;
      if (unit && (status === 'done' || isReopened(project, unit))) command = '/specstral:plan';
      else if (status === 'defined' || status === 'building') command = `/specstral:define ${row.value}`;
    }
    if (command) lines.push(`Due: ${row.id} (due ${row.value}) → ${command}`);
  }
  return lines;
}

// The Roadmap line (.specstral/architecture/cli.md ## CLI, M-029 D-04): the first `## Next` row of
// roadmap.md, only when `Next:` is row 10 off an explore branch. A `Quick:` row whole and
// `/specstral:quick`; an initiative row up to its first `: ` and `/specstral:plan`.
function roadmapLine(project: Project, next: string): string | undefined {
  if (next !== OTHERWISE) return undefined;
  const [row] = nextRows(roadmapDoc(project));
  if (!row) return undefined;
  if (row.quick) return `Roadmap: ${row.text} → /specstral:quick`;
  const cut = row.text.indexOf(': ');
  return `Roadmap: ${cut < 0 ? row.text : row.text.slice(0, cut)} → /specstral:plan`;
}

// The workspace line of plugin/references/setup-workspace.md ## Block line, which setup adds to the block.
const WORKSPACE_BLOCK_LINE = '- Workspace: the client repo is at ';

// The Setup line (.specstral/architecture/cli.md ## CLI, M-035 D-06, D-10): a project with config.yaml
// whose AGENTS.md block is missing, of a lower revision than the template of the bundle, or of the same
// revision with other text, without the workspace line when config.yaml has the workspace key (setup
// adds that line only then). A block of a higher revision is newer than the bundle: no line.
function setupLine(project: Project): string | undefined {
  if (!project.hasConfig) return undefined;
  const template = readTemplate('agents-block.md').replaceAll('\r\n', '\n').trimEnd();
  const found = agentsBlock(project.root);
  const outOfDate = 'Setup: the AGENTS.md block is out of date → /specstral:setup';
  if (!found) return outOfDate;
  const [ours, theirs] = [blockRevision(found.text), blockRevision(template)];
  if (ours !== theirs) return ours < theirs ? outOfDate : undefined;
  const workspace = workspaceKey(project) !== undefined;
  const block = found.text
    .split('\n')
    .filter((l) => !(workspace && l.startsWith(WORKSPACE_BLOCK_LINE)))
    .join('\n');
  return block === template ? undefined : outOfDate;
}

export function runStatus(argv: string[], cwd: string): string {
  const args = parse(argv, []);
  const [id, ...rest] = args.positionals;
  if (rest.length > 0) throw usage(`unexpected argument "${rest[0]}".`);
  if (id !== undefined && !/^[IMQ]-\d{3,}$/.test(id)) throw usage(`"${id}" is not an initiative, milestone, or quick ID.`);

  const project = new Project(findRoot(cwd));
  const git = branches(project);
  const lines = [`specstral ${VERSION}`];
  const workspace = readWorkspace(project);
  if (workspace) lines.push(workspaceLine(workspace));
  const initiative = activeInitiative(project);
  if (initiative) {
    lines.push(unitLine(project, initiative));
    for (const m of milestoneList(project, initiative)) lines.push(`  ${milestoneLine(project, m)}`);
  }
  for (const q of openQuicks(project)) lines.push(unitLine(project, q));
  const done = doneQuicks(project, git);
  for (const q of done) lines.push(`${q.id} done "${q.title}"`);
  for (const b of git?.unmerged ?? []) lines.push(`Branch ${b}: unmerged${b === git?.current ? ' (current)' : ''}`);

  if (id !== undefined) {
    const unit = project.unit(id);
    const row = unit ? undefined : project.row(id);
    if (!unit && (!row || row.index)) throw refuse('unknown-unit', `${id} is not in this working tree.`, 'run specstral status without an ID, or switch to its branch.');
    if (!lines.some((l) => l.trimStart().startsWith(`${id} `))) lines.push(unit ? unitLine(project, unit) : rowLine(row as MilestoneRow));
    if (unit && unit.type !== 'I') {
      const list = checklist(project, unit);
      if (list.open.length > 0) lines.push(`${id} open checklist items:`, ...list.open.map((item) => `  - [ ] ${item}`));
      const open = blockers(project, unit);
      if (open.length > 0) lines.push(`${id} blockers:`, ...open.map((b) => `  ${b}`));
    }
  }
  const setup = setupLine(project);
  if (setup) lines.push(setup);
  const next = nextCommand(project, git, workspace, done);
  const roadmap = roadmapLine(project, next);
  if (roadmap) lines.push(roadmap);
  lines.push(...dueLines(project));
  lines.push(`Next: ${next}`);
  return lines.join('\n');
}
