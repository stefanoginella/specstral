import { readFileSync, writeFileSync } from 'node:fs';
import { AC_CHANGES, acTestCommits, acTestRepos, acs, clientTestRepo, commitShape, hasCurrentRecord, isFeature, rootPath, rootRepo, tamperIssues, testGlobs, type TestRepo } from '../ac-tests.ts';
import { QUICK_ACS } from '../caps.ts';
import { parse } from '../args.ts';
import { writableProject } from '../context.ts';
import { setFields } from '../frontmatter-edit.ts';
import { NO_SIGNATURE, git, head } from '../git.ts';
import { unitHash } from '../hash.ts';
import { escapeControl, refuse, usage, type Issue } from '../issues.ts';
import { contentLines, findSection, list, parseDoc, scalar, type Doc } from '../markdown.ts';
import { parseUnitName, type Project, type Unit } from '../project.ts';
import { refuseLinkedFile, removeResults, resultsFolder } from '../results/folder.ts';
import { ROW_RULES, rowIssues } from '../results/rows.ts';
import { STATES } from '../schema.ts';
import { clientBranch, clientChanges, clientDefault, clientGit, hasClientBranch, listedClientCommits, readWorkspace, refusedConfig, shellWord, unknownDefault, workspacePrefix } from '../workspace.ts';
import type { CheckResult } from './check.ts';

// State transitions and the approval rules of .specstral/architecture/work-units.md ## States.

export function openQuestions(type: 'M' | 'Q', doc: Doc): string[] {
  const section = type === 'M' ? findSection(doc, 'Open questions') : findSection(doc, 'Open questions', 3, findSection(doc, 'Spec'));
  return section ? contentLines(doc, section).map((l) => l.text) : [];
}

export interface Checklist {
  // False when the record file or its `## Checklist` section is missing.
  exists: boolean;
  open: string[];
  closed: string[];
  // Lines that are not "- [ ] <item>" or "- [x] <item>", subsection headings included.
  malformed: string[];
}

export function checklist(project: Project, unit: Unit): Checklist {
  const doc = project.doc(project.recordFile(unit));
  const section = doc && findSection(doc, 'Checklist');
  const list: Checklist = { exists: Boolean(section), open: [], closed: [], malformed: [] };
  if (!doc || !section) return list;
  for (const { text } of contentLines(doc, section, { subsections: true })) {
    const match = /^- \[([ xX])\] (\S.*)$/.exec(text);
    if (!match) list.malformed.push(text);
    else (match[1] === ' ' ? list.open : list.closed).push(match[2] ?? '');
  }
  return list;
}

export function checklistClosed(list: Checklist): boolean {
  return list.exists && list.open.length === 0 && list.malformed.length === 0 && list.closed.length > 0;
}

const INITIATIVES = '.specstral/initiatives/';

// A reopened milestone (.specstral/architecture/work-units.md ## States): it is defined or building,
// and a commit in the history of HEAD holds its spec.md as done. The search goes by the milestone ID,
// so a changed slug does not hide the commit. The spec.md of each commit that touches a line like the
// status is parsed, as the body can hold such a line too.
export function isReopened(project: Project, unit: Unit): boolean {
  if (unit.type !== 'M' || !['defined', 'building'].includes(project.status(unit) ?? '')) return false;
  const log = git(project.root, [...NO_SIGNATURE, 'log', '--full-history', '--no-renames', '--no-textconv', '--no-ext-diff', '--format=%H', '-G^status:.*done', 'HEAD', '--', `:(glob)${INITIATIVES}*/milestones/${unit.id}-*/spec.md`]);
  return log.stdout.split('\n').filter((c) => log.ok && c !== '').some((commit) =>
    git(project.root, ['ls-tree', '-r', '-z', '--name-only', commit, '--', INITIATIVES]).stdout.split('\0').some((path) => {
      const [, , , milestones, folder = '', file, ...deeper] = path.split('/');
      if (milestones !== 'milestones' || file !== 'spec.md' || deeper.length > 0 || parseUnitName(folder)?.id !== unit.id) return false;
      return scalar(parseDoc(path, git(project.root, ['cat-file', 'blob', `${commit}:${path}`]).stdout), 'status') === 'done';
    }),
  );
}

// The command that goes on with a milestone that is defined or building
// (.specstral/architecture/cli.md ## CLI, rows 4a, 6, and 7).
export function milestoneCommand(project: Project, unit: Unit): string {
  const doc = project.doc(unit.file);
  const uat = project.status(unit) === 'building' && checklistClosed(checklist(project, unit)) && doc && scalar(doc, 'uat') === 'yes';
  return uat || isReopened(project, unit) ? `/specstral:uat ${unit.id}` : `/specstral:build ${unit.id}`;
}

function verifyHash(project: Project, unit: Unit, type: 'M' | 'Q', raw: string, doc: Doc): void {
  const recorded = scalar(doc, 'spec_hash');
  if (recorded !== unitHash(type, raw)) {
    const file = type === 'M' ? 'spec.md' : 'the ## Spec section';
    const path = shellWord(escapeControl(project.rel(unit.file)));
    throw refuse(
      'spec-hash',
      `${unit.id} ${file} changed after approval${recorded ? '' : ' (no spec_hash recorded)'}.`,
      scalar(doc, 'status') === 'done' ? `undo the edit: git diff HEAD -- ${path} shows one that is not committed, git log -p -- ${path} a committed one; put the approved text back, then run /specstral:uat ${unit.id}. A done milestone takes no new approval.` : `undo the edit, or get the user's yes to the change (no yes for one that ${AC_CHANGES} accepts) and run specstral set ${unit.id} defined --approve.`,
    );
  }
}

// A feature unit is done only with an AC-test commit under its current approval and a
// passing tamper check (.specstral/architecture/work-units.md ## States, .specstral/architecture/cli.md ## CLI).
function acTestsDone(project: Project, unit: Unit, doc: Doc): void {
  const id = unit.id;
  if (!hasCurrentRecord(doc)) {
    throw refuse('ac-tests', `${id} has no AC-test commit recorded under its current approval (${(scalar(doc, 'spec_hash') ?? '').slice(0, 12)}).`, `commit the AC tests, see them fail, and run specstral set ${id} building --ac-tests; after an amendment, the new approval needs a new AC-test commit.`);
  }
  const issues = tamperCheck(project, unit, doc);
  const [first] = issues;
  if (first) throw refuse('tamper', issues.map((i) => `${i.path}: ${i.message}`).join(' '), `${first.next} Run specstral check ${id} for the list.`);
}

// A saved finding with no row in the record is a lost finding, and so is a failed check of the last checker
// result (.specstral/architecture/review-results.md ## Check and release, worker-results.md ## Failed checks
// at the close). The warnings of check refuse here too.
function rowsDone(project: Project, unit: Unit): void {
  const all = rowIssues(project, unit);
  for (const rule of ROW_RULES) {
    const issues = all.filter((i) => i.rule === rule);
    if (issues.length > 0) throw refuse(rule, issues.map((i) => `${i.path}: ${i.message}`).join(' '), [...new Set(issues.map((i) => i.next))].join(' '));
  }
}

// Removes the saved results of the released quick, or of each milestone of the released initiative.
// Returns one warning per folder that stays: the release is done, and nobody reads them anymore.
function removeReleased(project: Project, unit: Unit): string[] {
  const units = unit.type === 'I' ? project.milestones(unit.id) : [unit];
  return units.flatMap(({ id }) => {
    const reason = removeResults(project.root, id);
    return reason === undefined ? [] : [`warn result-files: ${resultsFolder(id)} is not removed: ${reason} Next: go on, ${unit.id} is released; delete that folder by hand, but nothing behind a symlink.`];
  });
}

function tamperCheck(project: Project, unit: Unit, doc: Doc, reopen = false): Issue[] {
  const id = unit.id;
  const globs = testGlobs(project);
  if (globs.length === 0) throw refuse('test-paths', `no globs under ## Test paths in .specstral/testing.md, and the tamper check of ${id} needs them.`, 'add one "- `<glob>`" line per test location under ## Test paths.');
  const repos = acTestRepos(project, unit, doc);
  if (repos.broken) throw refuse('workspace', `${repos.broken}, and the tamper check of ${id} reads its history.`, '/specstral:setup');
  return repos.groups.flatMap(({ repo, commits }) => tamperIssues(project, unit, doc, globs, repo, commits, reopen));
}

// The reopen of a done milestone (.specstral/architecture/work-units.md ## States, Q-043). The other
// building milestone comes before the spec and the tests: its unfinished work can be in a shared
// test file, and the next step of the tamper check would undo it.
function reopen(project: Project, unit: Unit, raw: string, doc: Doc): Record<string, string> {
  const id = unit.id;
  const initiative = unit.parent ? project.unit(unit.parent) : undefined;
  const state = initiative && project.status(initiative);
  if (state !== 'active') throw refuse('transition', `${unit.parent} of ${id} is ${state ?? 'without a status'}, and only a done milestone of an active initiative can be reopened.`, 'change released work with /specstral:quick, or with a new initiative (/specstral:plan).');
  const type = scalar(doc, 'type') ?? '';
  if (!['feature', 'guard', 'docs'].includes(type)) throw refuse('transition', `${id} is a done ${type} milestone; only a feature, guard, or docs milestone can be reopened.`, 'make the change with a new milestone (/specstral:plan).');
  const other = project.milestones(unit.parent ?? '').find((m) => m.id !== id && project.status(m) === 'building');
  if (other) throw refuse('transition', `${other.id} is building, and ${id} can be reopened only while no other milestone of ${unit.parent} is.`, `finish ${other.id} first (${milestoneCommand(project, other)}).`);
  verifyHash(project, unit, 'M', raw, doc);
  workspaceStart(project, unit, doc, false, false);
  if (isFeature(doc)) reopenTamper(project, unit, doc);
  return { status: 'building' };
}

// Next to a reopened milestone, no other one of the initiative is building (Q-043 D-02): a milestone
// goes from defined to building only when neither it nor a building one is reopened.
function startNextToReopened(project: Project, unit: Unit): void {
  const others = project.milestones(unit.parent ?? '').filter((m) => m.id !== unit.id && project.status(m) === 'building');
  const other = others.length > 0 && isReopened(project, unit) ? others[0] : others.find((m) => isReopened(project, m));
  if (other) throw refuse('transition', `${other.id} is building, and no other milestone of ${unit.parent} is building while a reopened one is.`, `finish ${other.id} first (${milestoneCommand(project, other)}).`);
}

function reopenTamper(project: Project, unit: Unit, doc: Doc): void {
  const issues = tamperCheck(project, unit, doc, true);
  // check runs no tamper check on a done unit, so the refusal gives every next step.
  if (issues.length > 0) throw refuse('tamper', issues.map((i) => `${i.path}: ${i.message}`).join(' '), [...new Set(issues.map((i) => i.next))].join(' '));
}

// The start of a unit in workspace mode (.specstral/architecture/workspace-flow.md ## The start): it
// refuses before the first client write, also on a resume and with --ac-tests (M-019 D-25), and only
// reads the client repo.
function workspaceStart(project: Project, unit: Unit, doc: Doc, acTests: boolean, named: boolean): void {
  const ws = readWorkspace(project);
  if (!ws) return;
  const id = unit.id;
  const again = `then run specstral set ${id} building${acTests ? ' --ac-tests' : ''}${named ? ' --commit <sha>' : ''} again.`;
  if (ws.problem) throw refuse('workspace', `the workspace "${ws.path}": ${ws.problem.text}.`, '/specstral:setup');
  const config = refusedConfig(ws);
  if (config.length > 0) {
    throw refuse('workspace-config', `the client repo's local git config, refs, or remote files name what the flow refuses: a program, a proxy, TLS, or cookie setting, a local remote URL or one with shell syntax, a legacy remote file, or a name with shell syntax or a leading - (one per line, with the command that fixes it):\n${config.map((c) => c.text).join('\n')}\n`, `the user fixes each one (there is no allow list); ${again}`);
  }
  const base = clientDefault(ws);
  if (base.others.length > 0) {
    const unknown = unknownDefault(ws, base);
    throw refuse('workspace-default', unknown.message, `${unknown.fix}; ${again}`);
  }
  const changes = clientChanges(ws);
  if ('error' in changes) throw refuse('workspace-changes', `the changed files of the client repo are unknown (git status failed: ${changes.error}).`, `fix git status in the client repo; ${again}`);
  if (changes.files.length > 0) {
    const prefix = workspacePrefix(ws);
    const files = changes.files.map((f) => escapeControl(`${prefix}/${f}`));
    throw refuse('workspace-changes', `the client repo has uncommitted changes, and nothing is stashed, reset, or switched over them (one file per line):\n${files.join('\n')}\n`, `the user commits, moves, or removes them; ${again}`);
  }
  const branch = clientBranch(project, unit);
  if (!branch || !hasClientBranch(ws, branch)) return;
  // The commits of the branch past the client default branch (the whole branch with none) that no
  // record of the unit lists, that are no recorded AC-test commit of the unit (M-019 D-25), and that
  // are no merge of the client default branch into the branch: a merge commit whose parents after
  // the first are each in the history of the client default branch (the sync of a quick release and
  // client step 1 of a release, M-021 D-16).
  const known = new Set([...listedClientCommits(project, unit), ...acTestCommits(doc)]);
  const past = clientGit(ws.dir, ['rev-list', '--parents', `refs/heads/${branch}`, ...(base.ref ? ['--not', base.ref] : [])]);
  const inDefault = (commit: string) => base.ref !== undefined && clientGit(ws.dir, ['merge-base', '--is-ancestor', commit, base.ref]).ok;
  const unknown = past.ok
    ? past.stdout.split('\n').flatMap((line) => {
        const [commit = '', first, ...merged] = line.split(' ');
        if (commit === '' || known.has(commit)) return [];
        return first !== undefined && merged.length > 0 && merged.every(inDefault) ? [] : [commit];
      })
    : [];
  if (!past.ok || unknown.length > 0) {
    // The slug that names the branch: the initiative's for a milestone, the quick's for a quick.
    const slug = unit.type === 'M' ? `the slug of its initiative ${unit.parent}` : `the slug of ${id}`;
    const records = unit.type === 'M' ? `the milestone records of ${unit.parent}` : `the record of ${id}`;
    const what = past.ok ? `${unknown.length === 1 ? 'a commit' : `${unknown.length} commits`} past the client default branch (${unknown.slice(0, 3).map((c) => c.slice(0, 12)).join(', ')}${unknown.length > 3 ? ', …' : ''}) that no ## Client commits of ${records} lists and that is no recorded AC-test commit of ${id}, so the unit did not make it` : `commits that git cannot list (${escapeControl(past.stderr.trim().split('\n')[0] ?? '')})`;
    throw refuse('workspace-branch', `the client branch ${branch} holds ${what}.`, `the user renames or deletes ${branch}, or changes ${slug}; ${again}`);
  }
}

// The commit that --ac-tests records, with the repo that holds it: HEAD of the root, or in workspace
// mode the client HEAD, which must be on the unit's client branch
// (.specstral/architecture/workspace-flow.md ## The start). With --commit, the named commit in its
// place, in the history of that HEAD (Q-021 D-02).
interface AcTestCommit {
  commit: string;
  repo: TestRepo;
  // The commit as a message names it: HEAD, the client HEAD, or the named commit.
  at: string;
  // The HEAD whose history holds it: HEAD, or the client HEAD in workspace mode.
  head: string;
}

function acTestHead(project: Project, unit: Unit, named: string | undefined): AcTestCommit {
  const id = unit.id;
  const ws = readWorkspace(project);
  if (!ws) {
    const commit = head(project.root);
    if (!commit) throw refuse('ac-tests', 'HEAD has no commit.', 'commit the AC tests first.');
    const repo = rootRepo(project.root);
    return named === undefined ? { commit, repo, at: 'HEAD', head: 'HEAD' } : { commit: namedCommit(unit, repo, named, 'HEAD'), repo, at: 'the named commit', head: 'HEAD' };
  }
  const branch = clientBranch(project, unit);
  const again = `then run specstral set ${id} building --ac-tests${named === undefined ? '' : ' --commit <sha>'} again.`;
  const at = clientGit(ws.dir, ['symbolic-ref', '--quiet', 'HEAD']);
  const current = at.ok ? at.stdout.trim().replace(/^refs\/heads\//, '') : undefined;
  if (current !== branch) {
    throw refuse('ac-tests', `the client HEAD is ${current ? `on ${current}` : 'detached'}, not on the client branch ${branch} of ${id}, so its commit is not the unit's AC-test commit.`, `switch the client repo to ${branch}, with the AC-test commit at its tip; ${again}`);
  }
  const commit = clientGit(ws.dir, ['rev-parse', '--verify', '--quiet', 'HEAD^{commit}']);
  if (!commit.ok) throw refuse('ac-tests', `the client branch ${branch} has no commit.`, `commit the AC tests in the client repo first; ${again}`);
  const repo = clientTestRepo(project, unit, ws);
  const client = 'the client HEAD';
  return named === undefined
    ? { commit: commit.stdout.trim(), repo, at: client, head: client }
    : { commit: namedCommit(unit, repo, named, `the client branch ${branch}`), repo, at: 'the named commit', head: client };
}

// The full SHA of the commit that --commit names, by any revision that names one commit, when it is
// in the history of the tip: HEAD in the root, the checked-out client branch in workspace mode. The
// value is untrusted, so it never reaches git as an option.
function namedCommit(unit: Unit, repo: TestRepo, named: string, tip: string): string {
  const id = unit.id;
  const shown = escapeControl(named);
  const next = `name a commit of ${tip} with specstral set ${id} building --ac-tests --commit <sha>.`;
  const resolved = named.startsWith('-') || named === '' ? undefined : repo.git(['rev-parse', '--verify', '--quiet', '--end-of-options', `${named}^{commit}`]);
  const commit = resolved?.ok ? resolved.stdout.trim() : undefined;
  if (!commit) throw refuse('ac-tests', `--commit "${shown}" names no commit${repo.prefix === '' ? '' : ' of the client repo'}.`, next);
  if (!repo.git(['merge-base', '--is-ancestor', commit, repo.tip]).ok) {
    throw refuse('ac-tests', `the named commit ${commit.slice(0, 12)} is not in the history of ${tip}, so it is not the unit's AC-test commit.`, next);
  }
  return commit;
}

// The Next text of an --ac-tests refusal of the commit: it names --commit <sha>, and also
// ## Test paths when no glob there covers the repo of the commit, none at all or in workspace mode
// none under the workspace path (Q-021 D-06).
function acTestNext(project: Project, id: string, { repo, head }: AcTestCommit, tests: string): string {
  const globs = testGlobs(project);
  const client = repo.prefix !== '';
  const prefix = escapeControl(repo.prefix);
  const covered = client ? globs.some((g) => g.startsWith(`${repo.prefix}/`)) : globs.length > 0;
  const paths = covered ? '' : `no glob under ## Test paths in .specstral/testing.md covers the ${client ? 'client repo' : 'project'}, so add one "- \`<glob>\`" line per ${client ? `client test location there, under the workspace path ${prefix}/` : 'test location there'}; then `;
  return `${paths}commit ${tests} alone and run specstral set ${id} building --ac-tests again; when the AC-test commit is already under ${head}, name it with specstral set ${id} building --ac-tests --commit <sha>.`;
}

// --ac-tests records only a commit that the tamper check accepts as an AC-test commit: one plain
// commit that touches a test file and no file outside the test paths (Q-021 D-01), and not yet
// recorded (D-07). In workspace mode, the client test paths: the globs under the workspace path.
function acTestCheck(project: Project, unit: Unit, doc: Doc, target: AcTestCommit): void {
  const id = unit.id;
  const { commit, repo, at } = target;
  // An amendment needs new AC tests, so a commit recorded under an earlier approval is no AC-test
  // commit of this one.
  if (acTestCommits(doc).includes(commit)) {
    throw refuse('ac-tests', `${at} ${commit.slice(0, 12)} is already an AC-test commit of ${id}, recorded under an earlier approval, and the new approval needs new AC tests.`, acTestNext(project, id, target, 'the new AC tests'));
  }
  const shape = commitShape(repo, testGlobs(project), commit);
  const outside = shape.outside.map((f) => escapeControl(rootPath(repo, f)));
  const what = shape.merge
    ? 'is a merge'
    : outside.length > 0
      ? `touches files outside the test paths: ${outside.slice(0, 5).join(', ')}${outside.length > 5 ? ', …' : ''}`
      : shape.tests.length === 0
        ? `touches no file under the ${repo.prefix === '' ? '' : 'client '}test paths`
        : undefined;
  if (!what) return;
  throw refuse('ac-tests', `${at} ${commit.slice(0, 12)} ${what}, so it is no AC-test commit of ${id}, which is one plain commit of test files only.`, acTestNext(project, id, target, 'the AC tests'));
}

function setInitiative(project: Project, unit: Unit, from: string, to: string): Record<string, string> {
  if (to !== 'released') throw refuse('transition', `${unit.id} cannot go to ${to}; new writes the initial state active.`, `an initiative only moves to released (/specstral:release ${unit.id}).`);
  if (from !== 'active') throw refuse('transition', `${unit.id} is ${from}, not active.`, 'run specstral status for the next command.');
  const milestones = project.milestones(unit.id);
  const rows = project.rows(unit).filter((r) => !r.index);
  if (rows.length > 0) {
    throw refuse('initiative-release', `${unit.id} has milestones that are only a row: ${rows.map((r) => r.id).join(', ')}.`, `define and build them (/specstral:define ${rows[0]?.id}), or move them out of the plan with /specstral:plan.`);
  }
  if (milestones.length === 0) throw refuse('initiative-release', `${unit.id} has no milestones.`, `plan the milestones with /specstral:plan.`);
  const open = milestones.filter((m) => project.status(m) !== 'done');
  if (open.length > 0) {
    throw refuse('initiative-release', `${unit.id} has milestones that are not done: ${open.map((m) => `${m.id} (${project.status(m) ?? 'no status'})`).join(', ')}.`, 'finish them first; specstral status names the next command.');
  }
  return { status: 'released' };
}

function setWorkUnit(project: Project, unit: Unit, type: 'M' | 'Q', raw: string, doc: Doc, from: string, to: string, approve: boolean, acTests: boolean, named: string | undefined): Record<string, string | string[]> {
  const id = unit.id;
  const verifies = ['defined', 'building'].includes(from) && !approve;
  if (verifies) verifyHash(project, unit, type, raw, doc);

  if (to === 'planned') throw refuse('transition', `planned is the initial state; new writes it.`, `re-define with /specstral:define ${id}, which approves again.`);
  if (to === 'defined') {
    if (!approve) throw refuse('approval', `${id} reaches defined only through approval.`, `after the user's yes at gate 1 or gate 3, or for a change that ${AC_CHANGES} accepts or that the user asked for in uat, run specstral set ${id} defined --approve.`);
    if (!['planned', 'defined', 'building'].includes(from)) throw refuse('transition', `${id} is ${from}; approval is allowed from planned, defined, or building.`, type === 'M' ? `make a small change with /specstral:uat ${id}, else change done work with a new milestone (/specstral:plan).` : 'change done work with a new milestone or a quick.');
    const questions = openQuestions(type, doc);
    if (questions.length > 0) throw refuse('open-questions', `${id} has ${questions.length} open question(s): ${questions.join(' ')}`, 'resolve them with the user and remove the section, then approve.');
    const count = acs(unit, doc).length;
    if (type === 'Q' && count > QUICK_ACS) throw refuse('quick-acs', `${id} has ${count} ACs; a quick has at most ${QUICK_ACS}.`, `cut the ACs to ${QUICK_ACS} with the user, or route the work to a milestone.`);
    if (type === 'M' && scalar(doc, 'uat') === undefined) throw refuse('uat', `${id} has no uat field.`, 'write uat: yes or uat: no in spec.md, then approve.');
    return { status: 'defined', spec_hash: unitHash(type, raw) };
  }
  if (to === 'building') {
    if (type === 'M' && from === 'done') {
      if (acTests) throw refuse('transition', `${id} is done; its AC-test commit is recorded, and a new one needs a new approval first.`, `/specstral:uat ${id} reopens it and takes a change through its approval.`);
      return reopen(project, unit, raw, doc);
    }
    if (!['defined', 'building'].includes(from)) throw refuse('transition', `${id} is ${from}; building needs defined (or building, for a resume).`, from === 'planned' ? `define and approve it first (/specstral:define ${id}).` : 'run specstral status for the next command.');
    if (type === 'M' && from === 'defined') startNextToReopened(project, unit);
    workspaceStart(project, unit, doc, acTests, named !== undefined);
    if (!acTests) return { status: 'building' };
    if (scalar(doc, 'type') !== 'feature') throw refuse('ac-tests', `${id} is type ${scalar(doc, 'type')}; only feature units have AC tests.`, 'drop --ac-tests.');
    const target = acTestHead(project, unit, named);
    const hash12 = (scalar(doc, 'spec_hash') ?? '').slice(0, 12);
    const recorded = list(doc, 'ac_test_commits');
    if (recorded.some((item) => item.endsWith(` ${hash12}`))) {
      throw refuse('ac-tests', `${id} already has an AC-test commit for this approval (${hash12}).`, `an AC-test fix follows ${AC_CHANGES}; after the new approval, record the new commit.`);
    }
    acTestCheck(project, unit, doc, target);
    return { status: 'building', ac_test_commits: [...recorded, `${target.commit} ${hash12}`] };
  }
  if (to === 'done') {
    if (from !== 'building') throw refuse('transition', `${id} is ${from}; done needs building.`, 'run specstral status for the next command.');
    const items = checklist(project, unit);
    const file = project.rel(project.recordFile(unit));
    if (!items.exists) throw refuse('checklist', `${file} has no ## Checklist.`, `write the checklist in ${file} and close it.`);
    if (items.malformed.length > 0) throw refuse('checklist', `${file} ## Checklist has lines that are not "- [ ] <item>" or "- [x] <item>": ${items.malformed.join('; ')}.`, 'write each item as "- [ ] <item>" or "- [x] <item>", with no subsections.');
    if (items.open.length > 0) throw refuse('checklist', `${file} has ${items.open.length} open checklist item(s): ${items.open.join('; ')}.`, 'finish them, or state a blocker and stop.');
    if (items.closed.length === 0) throw refuse('checklist', `${file} has an empty checklist.`, 'list the work items (one per AC or task, plus review and verify).');
    rowsDone(project, unit);
    if (isFeature(doc)) acTestsDone(project, unit, doc);
    return { status: 'done' };
  }
  // to === 'released' (quick only)
  if (from !== 'done') throw refuse('transition', `${id} is ${from}; released needs done.`, 'run specstral status for the next command.');
  return { status: 'released' };
}

export function runSet(argv: string[], cwd: string): string | CheckResult {
  const args = parse(argv, ['approve', 'ac-tests', 'commit']);
  const [id, to, ...rest] = args.positionals;
  if (!id || !to) throw usage('set needs <ID> and <state>.');
  if (rest.length > 0) throw usage(`unexpected argument "${rest[0]}".`);
  const match = /^([IMQ])-\d{3,}$/.exec(id);
  if (!match) throw usage(`"${id}" is not an initiative, milestone, or quick ID; only these have states.`);
  const type = match[1] as 'I' | 'M' | 'Q';
  const states: readonly string[] = STATES[type];
  if (!states.includes(to)) throw usage(`"${to}" is not a state of ${type}: ${states.join(', ')}.`);
  if (args.approve && to !== 'defined') throw usage('--approve goes only with defined.');
  if (args.acTests && to !== 'building') throw usage('--ac-tests goes only with building.');
  if (args.commit !== undefined && !args.acTests) throw usage('--commit goes only with --ac-tests.');

  const project = writableProject(cwd);
  const unit = project.unit(id);
  const row = unit ? undefined : project.row(id);
  if (row && !row.index) throw refuse('milestone-row', `${id} is a milestone row in ${project.rel(project.unit(row.initiative)?.file ?? '')}, with no folder yet.`, `run /specstral:define ${id}; it creates the folder from the row.`);
  if (!unit) throw refuse('unknown-unit', `${id} is not in this working tree.`, 'check the ID with specstral status, or switch to its branch.');
  const raw = readFileSync(unit.file, 'utf8');
  const doc = parseDoc(unit.file, raw);
  if (!doc.hasFrontmatter || doc.yamlErrors.length > 0) throw refuse('frontmatter', `${project.rel(unit.file)} has no valid frontmatter.`, `run specstral check ${id} and fix the errors.`);
  const from = scalar(doc, 'status');
  if (!from || !states.includes(from)) throw refuse('frontmatter', `${project.rel(unit.file)} has no valid status.`, `run specstral check ${id} and fix the errors.`);

  const updates = type === 'I' ? setInitiative(project, unit, from, to) : setWorkUnit(project, unit, type, raw, doc, from, to, args.approve, args.acTests, args.commit);
  if (to === 'released') refuseLinkedFile(project.root, project.rel(unit.file));
  writeFileSync(unit.file, setFields(raw, updates));
  const extra = updates.spec_hash ? ` (spec_hash ${String(updates.spec_hash).slice(0, 12)})` : args.acTests ? ` (AC-test commit ${String(updates.ac_test_commits?.at(-1)).slice(0, 12)})` : '';
  const text = `${id}: ${from} → ${to}${extra}`;
  return to === 'released' ? { text, code: 0, warning: removeReleased(project, unit).join('\n') } : text;
}
