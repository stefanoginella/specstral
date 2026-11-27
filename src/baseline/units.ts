import { LIMIT } from '../commands/target.ts';
import { CLASSES, isClass } from './checklist.ts';
import { OVER, encodePath, type Area, type Budget, type ScanFile, type State, type Unit } from './state.ts';

// The coverage units of a baseline review (.specstral/architecture/baseline-review.md ## Units): one
// area × one lens group, cut at 200,000 chars, in risk order, within the budget.

// The group order of the risk order; the last three only with --all-lenses.
export const GROUPS = ['security', 'correctness', 'contract', 'performance', 'ui', 'simplicity', 'tests', 'docs'] as const;
export const TRIGGERS = ['performance', 'ui', 'tests', 'docs'] as const;
export { OVER } from './state.ts';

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

// The area of a path: the longest area path that holds it, else the first folder below the scope
// (the scope itself for a file at its top). The scope's own area holds only the files at its top.
// The areas are sorted once for all paths.
export function areaFinder(areas: Area[], scope: string): (path: string) => string {
  const byLength = [...areas].sort((a, b) => b.path.length - a.path.length);
  const prefix = scope === '.' ? '' : `${scope}/`;
  return (path) => {
    const rest = path.slice(prefix.length);
    const top = !rest.includes('/');
    const area = byLength.find((a) => (a.path === scope ? top : holds(a.path, path)))?.path;
    if (area !== undefined) return area;
    return top ? scope : `${prefix}${rest.split('/')[0]}`;
  };
}

// The files of each area.
export function assign<F extends ScanFile>(areas: Area[], files: F[], scope: string): Map<string, F[]> {
  const areaOf = areaFinder(areas, scope);
  const out = new Map<string, F[]>();
  for (const f of files) {
    const area = areaOf(f.path);
    const list = out.get(area);
    if (list) list.push(f);
    else out.set(area, [f]);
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
      const list = subs.get(sub);
      if (list) list.push(f);
      else subs.set(sub, [f]);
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
// cut, and a cut of only secret files gets one security unit that checks them by name (M-016 D-29).
export function cutUnits(areas: Area[], files: ScanFile[], secrets: string[], scope: string, allLenses: boolean): Unit[] {
  const known = new Map(areas.map((a) => [a.path, a]));
  const entries: Entry[] = [...files, ...secrets.map((path) => ({ path, chars: 0, hits: {}, secret: true }))];
  const units: Unit[] = [];
  for (const [path, own] of assign(areas, entries, scope)) {
    const area = known.get(path) ?? { path, boundaries: [], triggers: [] };
    for (const c of cut(path, own)) {
      for (const group of c.files.length === 0 ? ['security'] : groupsOf(area, allLenses)) {
        units.push({ id: `${c.base}#${group}`, area: path, group, files: c.files, ...(c.secrets.length > 0 ? { secrets: c.secrets } : {}), status: c.over ? OVER : 'pending' });
      }
    }
  }
  return units;
}

// The scan hits of each area's files: one count per area, for each of its units (M-016 D-17). A
// class unit counts the hits of its own files under its ID, not its area's (M-017).
export function areaHits(state: State): Map<string, number> {
  const byPath = new Map(state.files.map((f) => [f.path, f]));
  const counts = new Map<string, number>();
  const seen = new Set<string>();
  for (const u of state.units) {
    if (isClass(u.group)) {
      counts.set(u.id, u.files.reduce((sum, p) => sum + Object.values(byPath.get(p)?.hits ?? {}).reduce((n, lines) => n + lines.length, 0), 0));
      continue;
    }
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

// The `unit: <id> <lens> <chars> <hits>` line of units and record.
export function unitLine(u: Unit, chars: number, hits: number): string {
  return `unit: ${encodePath(u.id)} ${u.group} ${chars} ${hits}`;
}

// The hit count of a unit in areaHits: its area's, or a class unit's own.
export function hitsOf(hits: Map<string, number>, u: Unit): number {
  return hits.get(isClass(u.group) ? u.id : u.area) ?? 0;
}

// The chars of each scanned file, built once per step.
export function charsOf(state: State): Map<string, number> {
  return new Map(state.files.map((f) => [f.path, f.chars]));
}

export function unitChars(chars: Map<string, number>, unit: Unit): number {
  return unit.files.reduce((sum, p) => sum + (chars.get(p) ?? 0), 0);
}

// The risk order: the class units first, in class order (M-017 D-03); then an area with a trust
// boundary, then more hits, then the group order, then the ID.
export function riskOrder(state: State, units: Unit[], hits = areaHits(state)): Unit[] {
  const boundary = new Set(state.areas.filter((a) => a.boundaries.length > 0).map((a) => a.path));
  const cls = (u: Unit) => (isClass(u.group) ? CLASSES.indexOf(u.group as (typeof CLASSES)[number]) : CLASSES.length);
  const key = (u: Unit) => [cls(u), boundary.has(u.area) ? 0 : 1, -hitsOf(hits, u), GROUPS.indexOf(u.group as (typeof GROUPS)[number])] as const;
  return [...units].sort((a, b) => {
    const [ka, kb] = [key(a), key(b)];
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i]! - kb[i]!;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

// The budget (I-004 D-08, M-016 D-07): with n, verifiers floor(n / 3) and lens the rest; without,
// lens for every runnable unit and verifiers ceil(lens / 2), plus the verifiers due for the lens
// findings of earlier sessions (M-016 D-28), and the verifiers of the imported findings as a part
// of their own (M-018 D-03). With n, the imported findings draw from the reserve.
export function budgetOf(runnable: number, n: number | undefined, due = 0, imported = 0): Budget {
  if (n === undefined) {
    const verifiers = Math.ceil(runnable / 2) + due;
    return { set: runnable + verifiers + imported, lens: runnable, verifiers, ...(imported > 0 ? { imported } : {}) };
  }
  const verifiers = Math.floor(n / 3);
  return { set: n, lens: n - verifiers, verifiers };
}
