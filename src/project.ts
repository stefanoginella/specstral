import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { parseConfig, parseDoc, scalar, type Doc } from './markdown.ts';
import { topLevel } from './git.ts';

// The `.specstral/` tree of spec §7.1, read from one working tree.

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

export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const SLUG_MAX = 40;
export const GLOBAL_ID = /\b([IMQRB])-(\d{3,})\b/g;
const UNIT_NAME = /^([IMQR])-(\d{3,})-([a-z0-9]+(?:-[a-z0-9]+)*)(\.md)?$/;

export function parseUnitName(name: string): { id: string; type: UnitType; slug: string; file: boolean } | undefined {
  const match = UNIT_NAME.exec(name);
  if (!match) return undefined;
  return { id: `${match[1]}-${match[2]}`, type: match[1] as UnitType, slug: match[3] ?? '', file: match[4] !== undefined };
}

// The project root: the git top level, else the nearest folder with `.specstral/`, else cwd.
export function findRoot(cwd: string): string {
  const top = topLevel(cwd);
  if (top) return top;
  for (let dir = cwd; ; dir = dirname(dir)) {
    if (existsSync(join(dir, '.specstral'))) return dir;
    if (dirname(dir) === dir) return cwd;
  }
}

export class Project {
  root: string;
  dir: string;
  units: Unit[];
  #docs = new Map<string, Doc>();

  constructor(root: string) {
    this.root = root;
    this.dir = join(root, '.specstral');
    this.units = discoverUnits(this.dir);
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

  forget(path: string): void {
    this.#docs.delete(path);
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

  milestones(initiative: string): Unit[] {
    return this.units.filter((u) => u.parent === initiative).sort(byId);
  }

  status(unit: Unit): string | undefined {
    const doc = this.doc(unit.file);
    return doc ? scalar(doc, 'status') : undefined;
  }

  // The file that holds the checklist and blockers: report.md of a milestone, the quick file of a quick.
  recordFile(unit: Unit): string {
    return unit.type === 'M' ? join(unit.dir, 'report.md') : unit.file;
  }

  // All files of a unit: the main file, and for a milestone its plan.md and report.md.
  unitFiles(unit: Unit): string[] {
    if (unit.type !== 'M') return [unit.file];
    return [unit.file, join(unit.dir, 'plan.md'), join(unit.dir, 'report.md')].filter((p) => existsSync(p));
  }
}

export function idNumber(id: string): number {
  return Number(id.split('-')[1]);
}

export function byId(a: { id: string }, b: { id: string }): number {
  return a.id[0] === b.id[0] ? idNumber(a.id) - idNumber(b.id) : a.id.localeCompare(b.id);
}

function dirs(path: string): string[] {
  if (!existsSync(path)) return [];
  return readdirSync(path).filter((name) => statSync(join(path, name)).isDirectory());
}

function files(path: string): string[] {
  if (!existsSync(path)) return [];
  return readdirSync(path).filter((name) => statSync(join(path, name)).isFile());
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
