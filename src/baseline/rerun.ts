import { fileLines } from '../commands/quote.ts';
import { LIMIT } from '../commands/target.ts';
import type { Workspace } from '../workspace.ts';
import { CLASSES, NO_SIGNAL, classesOf, isClass } from './checklist.ts';
import { fingerprint } from './record.ts';
import { resultOf } from './report.ts';
import { methodsOf } from './spawn.ts';
import { OVER, topOf, type Area, type ScanFile, type Scope, type State, type Unit } from './state.ts';
import { areaFinder, cutUnits } from './units.ts';

// A later run of a baseline scope (.specstral/architecture/baseline-rerun.md; M-020): the files
// edited, added, or removed since their units were covered, by the sha-256 of each file (a secret file
// by its name only); the units that run again, under the unit IDs of the first run; and the earlier
// findings that the run revalidates.

export const NO_FILE = 'not run: no file left';

// The cut of a unit ID (before `#`), its folder (without an `@<n>` part), and its part number.
const cutOf = (id: string) => id.slice(0, id.lastIndexOf('#'));
const folderOf = (cut: string) => cut.replace(/@\d+$/, '');
const partOf = (cut: string) => Number(/@(\d+)$/.exec(cut)?.[1] ?? 0);
const holds = (folder: string, path: string) => folder === '.' || path.startsWith(`${folder}/`);

// The file of a finding's location: the path without its line.
export const fileOf = (location: string) => location.replace(/:\d+$/, '');

const listed = (u: Unit) => [...u.files, ...(u.secrets ?? [])];

// A file of the scan to place in units; a secret file counts 0 chars.
type Entry = ScanFile & { secret?: boolean };

// The scan ran with --all-lenses when the first cut has a simplicity unit.
const allLenses = (state: State) => state.units.some((u) => u.group === 'simplicity');

export interface Changes {
  // The files of the scope edited, added, or removed since their units were covered, and the files
  // of a new unit; sorted.
  changed: string[];
  // The folders right below the scope with a new file and no area in the stored map.
  folders: string[];
  // The covered units that this scan put back.
  reopened: string[];
}

// The hashes of a unit's files from the scan.
function hashesOf(u: Unit, files: Map<string, ScanFile>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of u.files) {
    const h = files.get(p)?.hash;
    if (h !== undefined) out[p] = h;
  }
  return out;
}

// Compares the scan (state.files and state.secrets, already replaced) with the units of the state:
// each covered unit with an edited, added, or removed file goes back to pending with its count of
// changed files; each other unit gets the files added to its cut and loses the removed ones; a new
// file in a known area joins the units of the longest cut folder that holds it, or new units of
// that area; a unit with no file left is not run. A covered unit of a state with no hashes (0.6.0)
// takes as edited each file that `legacy` names (M-020 D-03), and keeps the hashes of the scan.
export function applyChanges(state: State, scope: Scope, legacy: () => Set<string> | undefined): Changes {
  const top = topOf(scope);
  const prefix = scope.repo.prefix;
  const rel = (p: string) => (prefix !== '' && p.startsWith(prefix) ? p.slice(prefix.length) : p);
  const files = new Map(state.files.map((f) => [f.path, f]));
  const secrets = new Set(state.secrets);
  const changed = new Set<string>();
  const counts = new Map<Unit, number>();
  // The edited files of each covered unit: they stay in it for its run, also out of its class.
  const edited = new Map<Unit, Set<string>>();
  const bump = (u: Unit) => counts.set(u, (counts.get(u) ?? 0) + 1);
  const had = new Map(state.units.map((u) => [u, listed(u).length]));
  let legacySet: Set<string> | undefined | null = null;
  const legacyEdited = (p: string) => {
    if (legacySet === null) legacySet = legacy();
    return legacySet === undefined || legacySet.has(p);
  };

  // Edited and removed files, and removed secret files.
  for (const u of state.units) {
    const covered = u.status === 'covered';
    const keep: string[] = [];
    for (const p of u.files) {
      const now = files.get(p);
      if (!now) {
        if (covered) {
          changed.add(p);
          bump(u);
        }
        continue;
      }
      keep.push(p);
      if (covered && (u.hashes ? u.hashes[p] !== now.hash : legacyEdited(p))) {
        changed.add(p);
        bump(u);
        edited.set(u, (edited.get(u) ?? new Set()).add(p));
      }
    }
    u.files = keep;
    if (u.secrets) {
      for (const p of u.secrets) {
        if (secrets.has(p) || !covered) continue;
        changed.add(p);
        bump(u);
      }
      const left = u.secrets.filter((p) => secrets.has(p));
      if (left.length > 0) u.secrets = left;
      else delete u.secrets;
    }
  }

  // A unit that can take a new file runs again with it; a covered one prints the file.
  const take = (u: Unit, e: Entry) => {
    if (e.secret) u.secrets = [...(u.secrets ?? []), e.path].sort();
    else u.files = [...u.files, e.path].sort();
    if (u.status === NO_FILE || u.status === NO_SIGNAL) {
      u.status = 'pending';
      u.changed = 0;
    }
    if (u.status === 'covered' || u.changed !== undefined) changed.add(e.path);
    bump(u);
  };
  const entries: Entry[] = [...state.files, ...state.secrets.map((path) => ({ path, chars: 0, hits: {}, secret: true }))];

  // The class units of the checklist: a file that a class now picks joins its last part; a file that
  // left the class leaves its unit, but an edited file of a covered unit stays for its run, so that
  // the fix that took it out of the class is revalidated (M-020 F-01).
  for (const cls of CLASSES) {
    const own = state.units.filter((u) => u.group === cls);
    for (const u of own) u.files = u.files.filter((p) => edited.get(u)?.has(p) || classesOf(rel(p), files.get(p)?.hits).includes(cls));
    const inClass = new Set(own.flatMap(listed));
    for (const e of entries) {
      if (inClass.has(e.path) || !classesOf(rel(e.path), e.hits).includes(cls)) continue;
      if (!e.secret && e.chars > LIMIT) {
        if (!state.units.some((u) => u.id === `${e.path}#${cls}`)) state.units.push({ id: `${e.path}#${cls}`, area: top, group: cls, files: [e.path], status: OVER });
        continue;
      }
      const parts = own.filter((u) => u.status !== OVER).sort((a, b) => partOf(cutOf(a.id)) - partOf(cutOf(b.id)));
      const target = e.secret ? parts[0] : parts.at(-1);
      if (target) take(target, e);
    }
  }

  // The area units: a file in no area unit goes to the units of the longest cut folder of its area
  // that holds it, else to new units of that area; a file of an unknown area waits for the map.
  const areaUnits = state.units.filter((u) => !isClass(u.group));
  const inArea = new Set(areaUnits.flatMap(listed));
  const known = new Set([...state.areas.map((a) => a.path), ...areaUnits.map((u) => u.area)]);
  const areaOf = areaFinder(state.areas, top);
  const fresh = new Map<string, Entry[]>();
  const folders = new Set<string>();
  for (const e of entries) {
    if (inArea.has(e.path)) continue;
    const area = areaOf(e.path);
    if (!known.has(area)) {
      folders.add(area);
      changed.add(e.path);
      continue;
    }
    const cuts = areaUnits.filter((u) => u.area === area && u.status !== OVER && holds(folderOf(cutOf(u.id)), e.path)).map((u) => cutOf(u.id));
    const best = cuts.sort((a, b) => folderOf(b).length - folderOf(a).length || partOf(b) - partOf(a))[0];
    if (best === undefined || (!e.secret && e.chars > LIMIT)) {
      fresh.set(area, [...(fresh.get(area) ?? []), e]);
      continue;
    }
    for (const u of areaUnits) if (u.area === area && cutOf(u.id) === best) take(u, e);
  }
  for (const [path, list] of fresh) {
    const area = state.areas.find((a) => a.path === path) ?? { path, boundaries: [], triggers: [] };
    addUnits(state, cutUnits([area], list.filter((e) => !e.secret), list.filter((e) => e.secret).map((e) => e.path), top, allLenses(state)), changed);
  }

  const reopened: string[] = [];
  for (const [u, n] of counts) {
    if (u.status === 'covered') {
      u.status = 'pending';
      u.changed = n;
      reopened.push(u.id);
    } else if (u.changed !== undefined) u.changed += n;
  }
  for (const u of state.units) {
    if (listed(u).length === 0 && (had.get(u) ?? 0) > 0 && !u.status.startsWith('not run')) {
      u.status = NO_FILE;
      delete u.changed;
    }
    if (u.status === 'covered' && !u.hashes) u.hashes = hashesOf(u, files);
  }
  return { changed: [...changed].sort(), folders: [...folders].sort(), reopened };
}

// New units of a later run: each counts its files as changed; a unit of the same ID takes them.
function addUnits(state: State, units: Unit[], changed: Set<string>): void {
  for (const nu of units) {
    for (const p of listed(nu)) changed.add(p);
    const same = state.units.find((u) => u.id === nu.id);
    if (same) {
      same.files = [...new Set([...same.files, ...nu.files])].sort();
      if (nu.secrets) same.secrets = [...new Set([...(same.secrets ?? []), ...nu.secrets])].sort();
      if (same.status === NO_FILE) same.status = 'pending';
      same.changed = (same.changed ?? 0) + listed(nu).length;
      continue;
    }
    if (nu.status === 'pending') nu.changed = listed(nu).length;
    state.units.push(nu);
  }
}

// The files of the scan in no area unit: the files of the new folders, before their map.
function unplaced(state: State): Entry[] {
  const inArea = new Set(state.units.filter((u) => !isClass(u.group)).flatMap(listed));
  return [...state.files.filter((f) => !inArea.has(f.path)), ...state.secrets.filter((p) => !inArea.has(p)).map((path) => ({ path, chars: 0, hits: {}, secret: true }))];
}

// `units` of a later run (M-020 D-04): the area lines of the recon for the new folders join the
// stored map (a line of another area changes nothing), and the files of the new folders are cut into
// new units, each with its files as changed.
export function placeNew(state: State, scope: Scope, map: Area[] | undefined): void {
  const left = unplaced(state);
  if (left.length === 0) return;
  const top = topOf(scope);
  const known = new Set([...state.areas.map((a) => a.path), ...state.units.filter((u) => !isClass(u.group)).map((u) => u.area)]);
  const areaOf = areaFinder(state.areas, top);
  const folders = [...new Set(left.map((e) => areaOf(e.path)).filter((a) => !known.has(a)))];
  for (const a of map ?? []) {
    if (!folders.some((f) => holds(f, a.path) || a.path === f) || state.areas.some((x) => x.path === a.path)) continue;
    state.areas.push(a);
  }
  addUnits(state, cutUnits(state.areas, left.filter((e) => !e.secret), left.filter((e) => e.secret).map((e) => e.path), top, allLenses(state)), new Set());
}

// The line of a finding with no verifier in its file now: the line whose fingerprint is the
// finding's; null when it has no line (a secret file or a whole file) and its file is there.
function flaggedLine(root: string, ws: Workspace | undefined, scope: Scope, file: string, bugClass: string, print: string, location: string): number | null | undefined {
  if (!/:\d+$/.test(location)) return null;
  const lines = fileLines(root, undefined, file, ws);
  if (!lines) return undefined;
  const prefix = scope.repo.prefix;
  const path = prefix !== '' && file.startsWith(prefix) ? file.slice(prefix.length) : file;
  for (let at = 1; at <= lines.length; at++) if (fingerprint(path, bugClass, lines, at) === print) return at;
  return undefined;
}

// Starts a later run (M-020): its record, and the earlier findings it revalidates. A finding of a
// removed file is fixed with no agent; each earlier Medium+ finding that is not rejected, of a unit
// that runs again (an imported one: of a changed file), gets a revalidation round; one that takes no
// verifier stays while its flagged line is in the file, else it is fixed, not verified.
// A later run with no report yet goes on: a second scan keeps its head before and its first F-## (M-020 F-02).
export function startRun(root: string, ws: Workspace | undefined, scope: Scope, state: State, changes: Changes, keep: boolean): void {
  const runs = (state.runs ??= []);
  if (!runs.at(-1)?.open) runs.push({ before: state.heads.latest, firstNew: state.nextFinding, open: true, ...(keep ? { keep: true } : {}) });
  const n = runs.length;
  const again = new Set(state.units.filter((u) => u.changed !== undefined).map((u) => u.id));
  const files = new Set(state.files.map((f) => f.path));
  const secrets = new Set(state.secrets);
  const changed = new Set(changes.changed);
  const fresh = new Set(changes.reopened);
  for (const f of state.findings) {
    if (f.closed || resultOf(f).startsWith('rejected')) continue;
    const file = fileOf(f.location);
    if (!files.has(file) && !secrets.has(file)) {
      f.closed = 'fixed: file removed';
      f.closedIn = n;
      delete f.recheck;
      continue;
    }
    if (!(f.source === undefined ? again.has(f.unit) : changed.has(file))) continue;
    if (methodsOf(f).length > 0) {
      // A scan that goes on with the run and changes the code again starts the round again (M-020 F-13).
      if (f.recheck === n && (f.source === undefined ? fresh.has(f.unit) : true)) {
        f.votes = f.votes.filter((v) => v.round !== n);
        for (const key of Object.keys(f.tries ?? {})) if (key.endsWith(`@${n}`)) delete f.tries![key];
      }
      f.recheck = n;
      continue;
    }
    const at = flaggedLine(root, ws, scope, file, f.bugClass, f.fingerprint, f.location);
    if (at === undefined) {
      f.closed = 'fixed: line gone, not verified';
      f.closedIn = n;
    } else if (at !== null) f.location = `${file}:${at}`;
  }
}
