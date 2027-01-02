import { existsSync, readFileSync, readdirSync, statSync, type Stats } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { contentLines, findSection, parseConfig, parseDoc, parseTable, scalar, type Doc } from './markdown.ts';
import { git, topLevel } from './git.ts';
import { MILESTONE_TYPES, RIGORS } from './schema.ts';
import { isClient, workspaceKey } from './workspace.ts';

// The `.specstral/` tree of .specstral/architecture/project-files.md ## Tree, read from one working tree.

export type UnitType = 'I' | 'M' | 'Q' | 'R';

export interface Unit {
  id: string;
  type: UnitType;
  slug: string;
  // The main file: initiative plan.md, milestone spec.md, Q-###.md, R-###.md.
  file: string;
  // The unit folder for I and M; the file itself for Q and R.
  dir: string;
  // The initiative ID of a milestone.
  parent?: string;
}

// A milestone row in `## Milestones` of the initiative plan.md (.specstral/architecture/file-contracts.md ## Frontmatter and section contracts). A full row
// fills every cell; an index row keeps only the ID and the slug once the folder exists.
export interface MilestoneRow {
  id: string;
  slug: string;
  type: string;
  rigor: string;
  goal: string;
  scope: string;
  index: boolean;
  // The cell count; a row with another count than the header (a raw "|") is still a row.
  cells: number;
  initiative: string;
  line: number;
}

export const ROW_HEADER = ['ID', 'Slug', 'Type', 'Rigor', 'Goal', 'Scope sketch'];
export const INDEX_GOAL = '→ spec.md';

export function sameHeader(cells: string[], header: string[]): boolean {
  return cells.map((h) => h.toLowerCase()).join('|') === header.map((h) => h.toLowerCase()).join('|');
}

// The rows of `## Milestones`, cells by header. Rows without an M-### ID are left out;
// check reports them and a wrong header.
export function milestoneRows(doc: Doc, initiative: string): MilestoneRow[] {
  const section = findSection(doc, 'Milestones');
  const table = section && parseTable(contentLines(doc, section));
  if (!table || !sameHeader(table.header, ROW_HEADER)) return [];
  return table.rows.flatMap(({ cells, line }) => {
    const [id = '', slug = '', type = '', rigor = '', goal = '', scope = ''] = cells;
    if (!/^M-\d{3,}$/.test(id)) return [];
    const index = cells.length === ROW_HEADER.length && type === '' && rigor === '' && goal === INDEX_GOAL && scope === '';
    return [{ id, slug, type, rigor, goal, scope, index, cells: cells.length, initiative, line }];
  });
}

// The problems of a row that is not an index row: empty cells, else a bad slug, type, or rigor.
export function rowProblems(row: MilestoneRow): { empty: boolean; problems: string[] } {
  if (row.cells !== ROW_HEADER.length) return { empty: true, problems: [`${row.id} row has ${row.cells} cells, not ${ROW_HEADER.length}; escape a "|" inside a cell as "\\|".`] };
  const cells = { slug: row.slug, type: row.type, rigor: row.rigor, goal: row.goal, 'scope sketch': row.scope };
  const empty = Object.entries(cells).filter(([, value]) => value === '').map(([name]) => name);
  if (empty.length > 0) return { empty: true, problems: [`${row.id} row has empty cells (${empty.join(', ')}), so it is neither a full row nor an index row.`] };
  const problems: string[] = [];
  if (!isSlug(row.slug)) problems.push(`${row.id} slug "${row.slug}" must match [a-z0-9]+(-[a-z0-9]+)* and have at most ${SLUG_MAX} chars.`);
  if (!MILESTONE_TYPES.includes(row.type)) problems.push(`${row.id} type "${row.type}" is not one of ${MILESTONE_TYPES.join(', ')}.`);
  if (!RIGORS.includes(row.rigor)) problems.push(`${row.id} rigor "${row.rigor}" is not one of ${RIGORS.join(', ')}.`);
  return { empty: false, problems };
}

export function indexRow(id: string, slug: string): string {
  return `| ${id} | ${slug} | | | ${INDEX_GOAL} | |`;
}

// An open question of a milestone row in `## Open questions` of the initiative plan.md (.specstral/architecture/file-contracts.md ## Frontmatter and section contracts).
export const OPEN_QUESTION = /^- (M-\d{3,}): (.*\S)/;

export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const SLUG_MAX = 40;
export const isSlug = (text: string) => SLUG.test(text) && text.length <= SLUG_MAX;
const UNIT_NAME = /^([IMQR])-(\d{3,})-([a-z0-9]+(?:-[a-z0-9]+)*)(\.md)?$/;

export function parseUnitName(name: string): { id: string; type: UnitType; slug: string; file: boolean } | undefined {
  const match = UNIT_NAME.exec(name);
  if (!match) return undefined;
  return { id: `${match[1]}-${match[2]}`, type: match[1] as UnitType, slug: match[3] ?? '', file: match[4] !== undefined };
}

const QUICK_DIR = '.specstral/quick/';

// The Q-###.md of a quick on a root ref, read through git (ls-tree and show, no checkout), so the
// read changes no file: its slug and doc; none when the ref does not hold it. specstral status and
// workspace release read the quicks of other branches with it.
export function quickOnRef(root: string, ref: string, id: string): { slug: string; doc: Doc } | undefined {
  const listing = git(root, ['ls-tree', '-z', '--name-only', ref, '--', QUICK_DIR]);
  // ls-tree lists only the paths under QUICK_DIR.
  const entry = (listing.ok ? listing.stdout.split('\0') : [])
    .map((path) => ({ path, name: parseUnitName(path.slice(QUICK_DIR.length)) }))
    .find((e) => e.name?.id === id && e.name.file);
  if (!entry?.name) return undefined;
  const shown = git(root, ['show', '--no-textconv', `${ref}:${entry.path}`]);
  return shown.ok ? { slug: entry.name.slug, doc: parseDoc(entry.path, shown.stdout) } : undefined;
}

// The project root: the git top level, else the nearest folder with `.specstral/`, else cwd. In
// the client repo of workspace mode, the root above it (.specstral/architecture/workspace.md ## CLI).
export function findRoot(cwd: string): string {
  const top = topLevel(cwd);
  if (top) return rootAbove(top) ?? top;
  for (let dir = cwd; ; dir = dirname(dir)) {
    if (existsSync(join(dir, '.specstral'))) return dir;
    if (dirname(dir) === dir) return cwd;
  }
}

// The repo above a git top level with no `.specstral/`, when its config.yaml names that top level
// as its workspace.
function rootAbove(top: string): string | undefined {
  if (existsSync(join(top, '.specstral')) || dirname(top) === top) return undefined;
  const root = topLevel(dirname(top));
  if (!root) return undefined;
  return isClient(workspaceKey(new Project(root)), top) ? root : undefined;
}

export class Project {
  root: string;
  dir: string;
  #units: Unit[] | undefined;
  #docs = new Map<string, Doc>();

  constructor(root: string) {
    this.root = root;
    this.dir = join(root, '.specstral');
  }

  // Scanned at the first use: the root search and the tool guard read no unit.
  get units(): Unit[] {
    return (this.#units ??= discoverUnits(this.dir));
  }

  get hasConfig(): boolean {
    return existsSync(join(this.dir, 'config.yaml'));
  }

  rel(path: string): string {
    return relative(this.root, path);
  }

  // A parsed file, cached for this run. Undefined when the file does not exist.
  doc(path: string): Doc | undefined {
    if (!this.#docs.has(path)) {
      if (!existsSync(path)) return undefined;
      const text = readFileSync(path, 'utf8');
      this.#docs.set(path, path === join(this.dir, 'config.yaml') ? parseConfig(path, text) : parseDoc(path, text));
    }
    return this.#docs.get(path);
  }

  config(): Doc | undefined {
    return this.doc(join(this.dir, 'config.yaml'));
  }

  configValue(key: string): string | undefined {
    const config = this.config();
    return config ? scalar(config, key) : undefined;
  }

  unit(id: string): Unit | undefined {
    return this.units.find((u) => u.id === id);
  }

  // The milestone folders of an initiative.
  milestones(initiative: string): Unit[] {
    return this.units.filter((u) => u.parent === initiative).sort(byId);
  }

  rows(initiative: Unit): MilestoneRow[] {
    const doc = this.doc(initiative.file);
    return doc ? milestoneRows(doc, initiative.id) : [];
  }

  // The row of a milestone ID, in any initiative of this working tree.
  row(id: string): MilestoneRow | undefined {
    return this.units.filter((u) => u.type === 'I').flatMap((i) => this.rows(i)).find((r) => r.id === id);
  }

  status(unit: Unit): string | undefined {
    const doc = this.doc(unit.file);
    return doc ? scalar(doc, 'status') : undefined;
  }

  // The file that holds the checklist and blockers: report.md of a milestone, the quick file of a quick.
  recordFile(unit: Unit): string {
    return unit.type === 'M' ? join(unit.dir, 'report.md') : unit.file;
  }

  // All files of a unit: the main file, and for a milestone its plan.md, report.md, and record siblings.
  unitFiles(unit: Unit): string[] {
    if (unit.type !== 'M') return [unit.file];
    const files = [unit.file, join(unit.dir, 'plan.md'), join(unit.dir, 'report.md')].filter((p) => existsSync(p));
    return [...files, ...siblingNames(unit.dir).map((n) => join(unit.dir, n))];
  }
}

export function idNumber(id: string): number {
  return Number(id.split('-')[1]);
}

export function byId(a: { id: string }, b: { id: string }): number {
  return a.id[0] === b.id[0] ? idNumber(a.id) - idNumber(b.id) : a.id.localeCompare(b.id);
}

// A dangling or looping symlink has no stat, so the walks skip it: a crash would hide every finding.
export function statOf(path: string): Stats | undefined {
  try {
    return statSync(path);
  } catch {
    return undefined;
  }
}

function dirs(path: string): string[] {
  if (!existsSync(path)) return [];
  return readdirSync(path).filter((name) => statOf(join(path, name))?.isDirectory());
}

function files(path: string): string[] {
  if (!existsSync(path)) return [];
  return readdirSync(path).filter((name) => statOf(join(path, name))?.isFile());
}

export function discoverUnits(dir: string): Unit[] {
  const units: Unit[] = [];
  const initiatives = join(dir, 'initiatives');
  for (const name of dirs(initiatives)) {
    const parsed = parseUnitName(name);
    if (parsed?.type !== 'I' || parsed.file) continue;
    const idir = join(initiatives, name);
    units.push({ id: parsed.id, type: 'I', slug: parsed.slug, dir: idir, file: join(idir, 'plan.md') });
    for (const mname of dirs(join(idir, 'milestones'))) {
      const m = parseUnitName(mname);
      if (m?.type !== 'M' || m.file) continue;
      const mdir = join(idir, 'milestones', mname);
      units.push({ id: m.id, type: 'M', slug: m.slug, dir: mdir, file: join(mdir, 'spec.md'), parent: parsed.id });
    }
  }
  for (const [folder, type] of [['quick', 'Q'], ['research', 'R']] as const) {
    for (const name of files(join(dir, folder))) {
      const parsed = parseUnitName(name);
      if (parsed?.type !== type || !parsed.file) continue;
      const file = join(dir, folder, name);
      units.push({ id: parsed.id, type, slug: parsed.slug, dir: file, file });
    }
  }
  return units.sort(byId);
}

// A record sibling of a milestone report.md (.specstral/architecture/file-contracts.md ## Record siblings).
const SIBLING_NAME = /^report-[^/]+\.md$/;

// The record sibling files of a milestone folder, by name.
export function siblingNames(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((n) => SIBLING_NAME.test(n) && statOf(join(dir, n))?.isFile()).sort();
}
