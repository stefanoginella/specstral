import { existsSync, readFileSync } from 'node:fs';
import { parse } from '../args.ts';
import { backlogRows, localToday, namesHeldRow, nextRows, type BacklogRow } from '../backlog.ts';
import { NO_SIGNATURE, batchBlobs, defaultBranch, git, gitBytes, gitLines } from '../git.ts';
import { addRoadmapRowIds } from '../ids.ts';
import { refuse, usage } from '../issues.ts';
import { parseDoc, scalar, type Doc } from '../markdown.ts';
import { Project, byId, findRoot, parseUnitName } from '../project.ts';

// The backlog rows that a triage checks (.specstral/architecture/cli.md ## CLI, "Rows to check"), read
// from the default branch through git, so an uncommitted edit or another branch changes no line.

const ROADMAP = '.specstral/roadmap.md';
const INITIATIVES = '.specstral/initiatives/';
const LIMIT = 10;
const CHECK_DAYS = 90;
const UNIT = /\b[IMQR]-\d{3,}\b/;
// The blobs of one cat-file call: it bounds the output that is held in memory.
const CHUNK = 500;

function defaultRef(project: Project): string {
  const branch = defaultBranch(project.root, project.configValue('default_branch'));
  const ref = [`refs/heads/${branch}`, `refs/remotes/origin/${branch}`].find((r) => git(project.root, ['rev-parse', '--verify', '--quiet', `${r}^{commit}`]).ok);
  if (ref === undefined) throw refuse('git', `the default branch "${branch}" has no commit here, so it has no roadmap.md to read.`, `commit the project on ${branch}, or fix default_branch in .specstral/config.yaml, then run specstral backlog again.`);
  return ref;
}

// The file of each ref, in ref order; an empty doc for a ref without it.
function docs(root: string, path: string, refs: string[]): Doc[] {
  const blobs = batchBlobs(gitBytes(root, ['cat-file', '--batch'], refs.map((r) => `${r}:${path}\n`).join('')));
  return refs.map((_, i) => parseDoc(path, (blobs[i] ?? Buffer.alloc(0)).toString('utf8')));
}

// The rows that an initiative branch removed or changed since its merge base with the default branch.
function takenRows(root: string, ref: string, branches: string[]): Set<string> {
  const taken = new Set<string>();
  for (const branch of branches) {
    const [base] = gitLines(root, ['merge-base', ref, branch]);
    if (base === undefined) continue;
    const [before, after] = docs(root, ROADMAP, [base, branch]).map((doc) => new Map(backlogRows(doc).map((r) => [r.id, r.line])));
    for (const [id, line] of before ?? []) if (after?.get(id) !== line) taken.add(id);
  }
  return taken;
}

// The milestones of the IDs that are `done` on one of the refs.
function doneMilestones(root: string, refs: string[], ids: Set<string>): Set<string> {
  const done = new Set<string>();
  if (ids.size === 0) return done;
  for (const ref of refs) {
    const listing = git(root, ['ls-tree', '-r', '-z', '--name-only', ref, '--', INITIATIVES]);
    for (const path of listing.stdout.split('\0')) {
      const [, folder = '', milestones, name = '', file, ...rest] = path.slice(INITIATIVES.length - 1).split('/');
      const id = parseUnitName(name)?.id;
      if (!parseUnitName(folder) || milestones !== 'milestones' || file !== 'spec.md' || rest.length > 0 || id === undefined || !ids.has(id)) continue;
      const [spec] = docs(root, path, [ref]);
      if (spec && scalar(spec, 'status') === 'done') done.add(id);
    }
  }
  return done;
}

// The IDs of the backlog rows of roadmap.md at each commit, in any section, so a row that moved to
// `## Backlog` keeps the commit that added it. Each file version is read once.
function idsAt(root: string, commits: string[]): Map<string, Set<string>> {
  const input = commits.map((c) => `${c}:${ROADMAP}\n`).join('');
  const shas = git(root, ['cat-file', '--batch-check=%(objectname)'], input).stdout.split('\n');
  const unique = [...new Set(commits.map((_, i) => shas[i] ?? '').filter((sha) => /^[0-9a-f]+$/.test(sha)))];
  const idsOf = new Map<string, Set<string>>();
  for (let i = 0; i < unique.length; i += CHUNK) {
    const chunk = unique.slice(i, i + CHUNK);
    const blobs = batchBlobs(gitBytes(root, ['cat-file', '--batch'], chunk.map((sha) => `${sha}\n`).join('')));
    chunk.forEach((sha, j) => {
      const ids = new Set<string>();
      addRoadmapRowIds((blobs[j] ?? Buffer.alloc(0)).toString('utf8').replaceAll('\r\n', '\n'), ids);
      idsOf.set(sha, ids);
    });
  }
  return new Map(commits.map((c, i) => [c, idsOf.get(shas[i] ?? '') ?? new Set<string>()]));
}

// The commits at the edge of a shallow clone: git hides their parents, so it does not show what they added.
function shallowCommits(root: string): Set<string> {
  const [path] = gitLines(root, ['rev-parse', '--path-format=absolute', '--git-path', 'shallow']);
  return new Set(path !== undefined && existsSync(path) ? readFileSync(path, 'utf8').split('\n') : []);
}

// The rows whose adding commit names a unit in a `Refs:` trailer. The newest commit that added the ID
// counts; a merge adds only what none of its parents holds.
function unitRows(root: string, ref: string): Set<string> {
  // --full-history: without it, git leaves out the side of a merge that ended with the same file.
  const log = gitLines(root, [...NO_SIGNATURE, 'log', '--full-history', '--topo-order', '--format=%H%x1f%P%x1f%(trailers:key=Refs,valueonly,separator=%x2C)', ref, '--', ROADMAP]);
  const commits = log.map((line) => {
    const [hash = '', parents = '', refs = ''] = line.split('\x1f');
    return { hash, parents: parents.split(' ').filter((p) => p !== ''), unit: UNIT.test(refs) };
  });
  const held = idsAt(root, [...new Set(commits.flatMap((c) => [c.hash, ...c.parents]))]);
  const shallow = shallowCommits(root);
  const found = new Map<string, boolean>();
  for (const { hash, parents, unit } of commits) {
    if (shallow.has(hash)) continue;
    for (const id of held.get(hash) ?? []) if (!found.has(id) && !parents.some((p) => held.get(p)?.has(id))) found.set(id, unit);
  }
  return new Set([...found].filter(([, unit]) => unit).map(([id]) => id));
}

function daysBefore(date: string, days: number): string {
  const at = new Date(`${date}T00:00:00Z`);
  at.setUTCDate(at.getUTCDate() - days);
  return at.toISOString().slice(0, 10);
}

export function runBacklog(argv: string[], cwd: string): string {
  const { positionals, all } = parse(argv, ['all']);
  if (positionals.length > 0) throw usage(`unexpected argument "${positionals[0]}".`);
  const project = new Project(findRoot(cwd));
  const { root } = project;
  const ref = defaultRef(project);
  const [roadmap] = docs(root, ROADMAP, [ref]);
  const today = localToday();
  const limit = daysBefore(today, CHECK_DAYS);
  const rare = (row: BacklogRow): boolean => row.text.startsWith('Rare:');
  const last = (row: BacklogRow): string => row.checked ?? row.added;
  const unused = (row: BacklogRow): boolean => rare(row) && last(row) <= limit;

  const candidates = backlogRows(roadmap).filter((row) => !/^(?:Rule:|Baseline group )/.test(row.text) && (row.checked === undefined || row.checked <= limit));
  const branches = gitLines(root, ['for-each-ref', '--format=%(refname)', `--no-merged=${ref}`, 'refs/heads/']).filter((b) => /^refs\/heads\/i-\d{3,}-/.test(b));
  const taken = takenRows(root, ref, branches);
  const waits = new Set(candidates.flatMap((row) => (row.due?.kind === 'milestone' ? [row.due.value] : [])));
  const done = doneMilestones(root, [ref, ...branches], waits);
  const due = (row: BacklogRow): boolean => row.due === undefined || (row.due.kind === 'date' && row.due.value <= today) || done.has(row.due.value);

  // 0: an unused Rare: row, 1: a row never checked, 2: a row whose check is old.
  const group = (row: BacklogRow): number => (unused(row) ? 0 : row.checked === undefined ? 1 : 2);
  const rows = candidates
    .filter((row) => due(row) && !taken.has(row.id))
    .sort((a, b) => group(a) - group(b) || last(a).localeCompare(last(b)) || byId(a, b));
  const shown = all ? rows : rows.slice(0, LIMIT);

  const fromUnit = shown.length > 0 ? unitRows(root, ref) : new Set<string>();
  const naming = [...nextRows(roadmap), ...nextRows(roadmap, 'Later')];
  const lines = shown.map((row) => {
    const user = row.text.includes(' Source: user.') || !fromUnit.has(row.id);
    const named = naming.some((n) => namesHeldRow(n, new Set([row.id])));
    return [`${row.id} added ${row.added}`, row.checked && `checked ${row.checked}`, user && 'user', named && 'named', unused(row) && 'unused'].filter(Boolean).join(' ');
  });
  return [...lines, `backlog: ${shown.length} of ${rows.length} rows to check`].join('\n');
}
