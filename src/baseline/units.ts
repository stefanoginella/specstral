import { LIMIT } from '../commands/target.ts';
import type { Area, Budget, ScanFile, State, Unit } from './state.ts';

// The coverage units of a baseline review (.specstral/architecture/baseline-review.md ## Units): one
// area × one lens group, cut at 200,000 chars, in risk order, within the budget.

// The group order of the risk order; the last three only with --all-lenses.
export const GROUPS = ['security', 'correctness', 'contract', 'performance', 'ui', 'simplicity', 'tests', 'docs'] as const;
export const TRIGGERS = ['performance', 'ui', 'tests', 'docs'] as const;
const OVER = 'not run: file over the unit size';

// The groups of an area (M-016 D-03): security, correctness, and contract always; performance and
// ui by their triggers; with --all-lenses simplicity always, tests and docs by their triggers.
export function groupsOf(area: Area, allLenses: boolean): string[] {
  const on = new Set(area.triggers);
  return GROUPS.filter((g) => {
    if (g === 'security' || g === 'correctness' || g === 'contract') return true;
    if (g === 'performance' || g === 'ui') return on.has(g);
    if (!allLenses) return false;
    return g === 'simplicity' || on.has(g);
  });
}

function holds(area: string, path: string): boolean {
  return area === '.' || path === area || path.startsWith(`${area}/`);
}

// The area of each file: the longest area path that holds it, else the first folder below the
// scope (the scope itself for a file at its top).
export function assign<F extends ScanFile>(areas: Area[], files: F[], scope: string): Map<string, F[]> {
  const byLength = [...areas].sort((a, b) => b.path.length - a.path.length);
  const prefix = scope === '.' ? '' : `${scope}/`;
  const out = new Map<string, F[]>();
  for (const f of files) {
    let area = byLength.find((a) => holds(a.path, f.path))?.path;
    if (area === undefined) {
      const rest = f.path.slice(prefix.length);
      area = rest.includes('/') ? `${prefix}${rest.split('/')[0]}` : scope;
    }
    out.set(area, [...(out.get(area) ?? []), f]);
  }
  return out;
}

interface Cut {
  base: string;
  files: string[];
  secrets: string[];
  over?: boolean;
}

// A file of a cut: a secret file counts 0 chars and goes with the files of its folder.
type Entry = ScanFile & { secret?: boolean };

const size = (files: Entry[]) => files.reduce((sum, f) => sum + f.chars, 0);

function part(base: string, entries: Entry[]): Cut {
  return { base, files: entries.filter((f) => !f.secret).map((f) => f.path), secrets: entries.filter((f) => f.secret).map((f) => f.path) };
}

// The cut of one folder's files: one part when they fit; else by subfolder, recursively, and its
// own files in path order into `@<n>` parts; a file over the limit alone is its own cut, not run.
function cut(folder: string, files: Entry[]): Cut[] {
  if (size(files) <= LIMIT) return files.length === 0 ? [] : [part(folder, files)];
  const prefix = folder === '.' ? '' : `${folder}/`;
  const own: Entry[] = [];
  const subs = new Map<string, Entry[]>();
  for (const f of files) {
    const rest = f.path.slice(prefix.length);
    if (!rest.includes('/')) own.push(f);
    else {
      const sub = `${prefix}${rest.split('/')[0]}`;
      subs.set(sub, [...(subs.get(sub) ?? []), f]);
    }
  }
  const cuts: Cut[] = [];
  for (const sub of [...subs.keys()].sort()) cuts.push(...cut(sub, subs.get(sub)!));
  const fit = own.filter((f) => f.chars <= LIMIT).sort((a, b) => (a.path < b.path ? -1 : 1));
  for (const f of own.filter((f) => f.chars > LIMIT)) cuts.push({ base: f.path, files: [f.path], secrets: [], over: true });
  if (size(fit) <= LIMIT) {
    if (fit.length > 0) cuts.push(part(folder, fit));
    return cuts;
  }
  const parts: Entry[][] = [];
  let total = 0;
  for (const f of fit) {
    if (parts.length === 0 || total + f.chars > LIMIT) {
      parts.push([]);
      total = 0;
    }
    parts.at(-1)!.push(f);
    total += f.chars;
  }
  parts.forEach((p, i) => cuts.push(part(`${folder}@${i + 1}`, p)));
  return cuts;
}

// The units of the map: per area, its cuts × its groups; each unit names the secret files of its
// cut (M-016 D-29).
export function cutUnits(areas: Area[], files: ScanFile[], secrets: string[], scope: string, allLenses: boolean): Unit[] {
  const known = new Map(areas.map((a) => [a.path, a]));
  const entries: Entry[] = [...files, ...secrets.map((path) => ({ path, chars: 0, hits: {}, secret: true }))];
  const units: Unit[] = [];
  for (const [path, own] of assign(areas, entries, scope)) {
    const area = known.get(path) ?? { path, boundaries: [], triggers: [] };
    for (const c of cut(path, own)) {
      if (c.files.length === 0) continue;
      for (const group of groupsOf(area, allLenses)) {
        units.push({ id: `${c.base}#${group}`, area: path, base: c.base, group, files: c.files, ...(c.secrets.length > 0 ? { secrets: c.secrets } : {}), status: c.over ? OVER : 'pending' });
      }
    }
  }
  return units;
}

// The units of the --all-lenses groups that a state cut without them lacks, for its areas.
export function addedGroups(state: State): Unit[] {
  const ids = new Set(state.units.map((u) => u.id));
  const added: Unit[] = [];
  const seen = new Set<string>();
  for (const u of state.units) {
    if (seen.has(u.base)) continue;
    seen.add(u.base);
    const area = state.areas.find((a) => a.path === u.area) ?? { path: u.area, boundaries: [], triggers: [] };
    for (const group of groupsOf(area, true)) {
      const id = `${u.base}#${group}`;
      if (!ids.has(id)) added.push({ ...u, id, group, status: u.status.startsWith('not run') ? u.status : 'pending' });
    }
  }
  return added;
}

// The scan hits of each area's files: one count per area, for each of its units (M-016 D-17).
export function areaHits(state: State): Map<string, number> {
  const byPath = new Map(state.files.map((f) => [f.path, f]));
  const counts = new Map<string, number>();
  const seen = new Set<string>();
  for (const u of state.units) {
    for (const path of u.files) {
      const key = `${u.area}\0${path}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const hits = Object.values(byPath.get(path)?.hits ?? {}).reduce((sum, lines) => sum + lines.length, 0);
      counts.set(u.area, (counts.get(u.area) ?? 0) + hits);
    }
  }
  return counts;
}

export function unitChars(state: State, unit: Unit): number {
  const byPath = new Map(state.files.map((f) => [f.path, f.chars]));
  return unit.files.reduce((sum, p) => sum + (byPath.get(p) ?? 0), 0);
}

// The risk order: an area with a trust boundary first, then more hits, then the group order,
// then the ID.
export function riskOrder(state: State, units: Unit[]): Unit[] {
  const hits = areaHits(state);
  const boundary = new Set(state.areas.filter((a) => a.boundaries.length > 0).map((a) => a.path));
  const key = (u: Unit) => [boundary.has(u.area) ? 0 : 1, -(hits.get(u.area) ?? 0), GROUPS.indexOf(u.group as (typeof GROUPS)[number])] as const;
  return [...units].sort((a, b) => {
    const [ka, kb] = [key(a), key(b)];
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i]! - kb[i]!;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

// The budget (I-004 D-08, M-016 D-07): with n, verifiers floor(n / 3) and lens the rest; without,
// lens for every runnable unit and verifiers ceil(lens / 2).
export function budgetOf(runnable: number, n: number | undefined): Budget {
  if (n === undefined) return { set: runnable + Math.ceil(runnable / 2), lens: runnable, verifiers: Math.ceil(runnable / 2) };
  const verifiers = Math.floor(n / 3);
  return { set: n, lens: n - verifiers, verifiers };
}
