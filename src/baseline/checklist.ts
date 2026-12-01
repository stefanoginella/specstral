import { LIMIT } from '../commands/target.ts';
import { OVER, type ScanFile, type Unit } from './state.ts';

// The class units of the AI-built-app checklist (.specstral/architecture/ai-checklist.md ## Classes,
// ## Class units; M-017 D-01 to D-03, D-05): one unit per class with a signal file, its files picked
// across areas by the class's path patterns and scan hits.

export const CLASSES = ['baas', 'client-secrets', 'spend', 'packages', 'agent-config'] as const;
export const NO_SIGNAL = 'not run: no signal file';

// The path patterns of each class, on the path in its repo, the folder of a pattern at any depth.
const PATHS: Record<(typeof CLASSES)[number], RegExp[]> = {
  baas: [
    /(?:^|\/)supabase\/migrations\/.*\.sql$/,
    /(?:^|\/)supabase\/(?:config\.toml|config\.jsonc|seed\.sql)$/,
    /(?:^|\/)(?:firebase\.json|database\.rules\.json|appwrite\.json|appwrite\.config\.json|pb_schema\.json|convex\.json)$/,
    /\.rules$/,
    /(?:^|\/)pb_migrations\/.*\.js$/,
    /(?:^|\/)convex\/(?!(?:.*\/)?_generated\/).*\.[jt]s$/,
  ],
  'client-secrets': [/(?:^|\/)\.env[^/]*$/, /(?:^|\/)(?:next|vite|nuxt|svelte|astro|webpack)\.config\.[^/]+$/, /(?:^|\/)angular\.json$/, /(?:^|\/)environments\/environment[^/]*\.ts$/, /(?:^|\/)src\/env\.[jt]s$/],
  spend: [],
  packages: [/(?:^|\/)(?:package\.json|package-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lock|pyproject\.toml|poetry\.lock|uv\.lock|Pipfile|Pipfile\.lock|pylock\.toml)$/, /(?:^|\/)requirements[^/]*\.txt$/],
  'agent-config': [/(?:^|\/)\.mcp\.json$/, /(?:^|\/)\.cursor\//, /(?:^|\/)\.vscode\/mcp\.json$/, /(?:^|\/)\.claude\/settings(?:\.local)?\.json$/],
};

// The scan hit class that also picks a class's files.
const HITS: Partial<Record<(typeof CLASSES)[number], string>> = { baas: 'baas-client', 'client-secrets': 'public-env-secret', spend: 'paid-api-call' };

export function isClass(group: string): boolean {
  return (CLASSES as readonly string[]).includes(group);
}

// The checklist class of a path in its repo, or of a scanned file with its hits.
function inClass(cls: (typeof CLASSES)[number], rel: string, hits: Record<string, number[]> = {}): boolean {
  const hit = HITS[cls];
  return PATHS[cls].some((re) => re.test(rel)) || (hit !== undefined && (hits[hit]?.length ?? 0) > 0);
}

// The checklist classes of a path in its repo, with its scan hits (none for a secret file).
export function classesOf(rel: string, hits: Record<string, number[]> = {}): (typeof CLASSES)[number][] {
  return CLASSES.filter((cls) => inClass(cls, rel, hits));
}

// The class units of the scope: per class, its signal files cut at the unit size in path order
// (`<top>@<n>#<class>` parts), a file over the size alone not run, and the secret files of the class
// on the first part; a class with no signal file is one unit not run. Paths carry the repo prefix.
export function classUnits(files: ScanFile[], secrets: string[], top: string, prefix: string): Unit[] {
  const rel = (path: string) => (prefix !== '' && path.startsWith(prefix) ? path.slice(prefix.length) : path);
  const units: Unit[] = [];
  for (const cls of CLASSES) {
    const own = files.filter((f) => inClass(cls, rel(f.path), f.hits)).sort((a, b) => (a.path < b.path ? -1 : 1));
    const named = secrets.filter((p) => inClass(cls, rel(p)));
    const base = { area: top, group: cls };
    if (own.length === 0 && named.length === 0) {
      units.push({ id: `${top}#${cls}`, ...base, files: [], status: NO_SIGNAL });
      continue;
    }
    const parts: ScanFile[][] = [];
    let total = 0;
    for (const f of own) {
      if (f.chars > LIMIT) {
        units.push({ id: `${f.path}#${cls}`, ...base, files: [f.path], status: OVER });
        continue;
      }
      if (parts.length === 0 || total + f.chars > LIMIT) {
        parts.push([]);
        total = 0;
      }
      parts.at(-1)!.push(f);
      total += f.chars;
    }
    // Only files over the size and no secret file: their own units are the class's units.
    if (parts.length === 0) {
      if (named.length === 0) continue;
      parts.push([]);
    }
    parts.forEach((p, i) => {
      const id = parts.length === 1 ? `${top}#${cls}` : `${top}@${i + 1}#${cls}`;
      units.push({ id, ...base, files: p.map((f) => f.path), ...(i === 0 && named.length > 0 ? { secrets: named } : {}), status: 'pending' });
    });
  }
  return units;
}
