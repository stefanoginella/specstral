// The registry lookup of a baseline review (.specstral/architecture/ai-checklist.md ## Registry
// lookup; M-017 D-04, D-07, D-08): the direct dependencies of the scope's manifests whose lockfile
// source is the public registry, one read-only request per name, and a hint on the manifest line of a
// name that the registry lacks or first published under 30 days before the run. No state change.

import { encodePath } from './state.ts';

export type Host = 'npm' | 'pypi';
export const HOSTS: Record<Host, string> = { npm: 'registry.npmjs.org', pypi: 'pypi.org' };
const BASES: Record<Host, { env: string; url: string }> = { npm: { env: 'SPECSTRAL_NPM_REGISTRY', url: 'https://registry.npmjs.org' }, pypi: { env: 'SPECSTRAL_PYPI_REGISTRY', url: 'https://pypi.org' } };
const NEW_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;
const PARALLEL = 8;
const TIMEOUT = 10_000;
const BUSY = 50;

// One direct dependency on one manifest line.
export interface Dep {
  host: Host;
  name: string;
  path: string;
  line: number;
}

const NPM_NAME = /^(?:@[a-z0-9][\w.~-]*\/)?[a-z0-9][\w.~-]*$/i;
const PY_NAME = /^[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?$/;
export const pyName = (name: string) => name.toLowerCase().replace(/[-_.]+/g, '-');

const base = (path: string) => path.split('/').at(-1)!;
const dir = (path: string) => path.split('/').slice(0, -1).join('/');

// An npm spec that the registry does not serve: a path, a URL, git, a workspace link, a user/repo
// shorthand; an `npm:` alias names its target.
function npmTarget(name: string, spec: unknown): string | undefined {
  if (typeof spec !== 'string') return undefined;
  const s = spec.trim();
  if (s.startsWith('npm:')) {
    const target = s.slice(4);
    const at = target.lastIndexOf('@');
    return at > 0 ? target.slice(0, at) : target;
  }
  if (/^(?:file:|link:|workspace:|portal:|patch:|git|github:|gitlab:|bitbucket:|https?:|\.|\/|~)/.test(s) || /^[^@\s:]+\/[^\s]+$/.test(s)) return undefined;
  return name;
}

function packageJson(path: string, text: string): Dep[] {
  let json: Record<string, unknown>;
  try {
    json = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return [];
  }
  const lines = text.split('\n');
  const deps: Dep[] = [];
  for (const key of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
    const section = json[key];
    if (!section || typeof section !== 'object') continue;
    const start = Math.max(0, lines.findIndex((l) => new RegExp(`^\\s*"${key}"\\s*:`).test(l)));
    for (const [name, spec] of Object.entries(section as Record<string, unknown>)) {
      const target = npmTarget(name, spec);
      if (!target || !NPM_NAME.test(target) || target.length > 214) continue;
      const quoted = JSON.stringify(name);
      let at = lines.findIndex((l, i) => i >= start && l.trimStart().startsWith(`${quoted}`) && /^\s*:/.test(l.trimStart().slice(quoted.length)));
      if (at < 0) at = lines.findIndex((l) => l.includes(quoted));
      deps.push({ host: 'npm', name: target, path, line: at + 1 });
    }
  }
  return deps;
}

// The name of a PEP 508 requirement, unless it points at a URL or a path.
function pep508(req: string): string | undefined {
  const s = req.trim();
  if (s === '' || /^[-.\/~]/.test(s) || s.includes('://') || /\s@\s|^[^\s;]+@/.test(s)) return undefined;
  const m = /^([A-Za-z0-9][A-Za-z0-9._-]*)(?=$|[\s\[<>=!~;,(])/.exec(s);
  return m && PY_NAME.test(m[1]!) ? m[1] : undefined;
}

function requirements(path: string, text: string): Dep[] {
  const lines = text.split('\n');
  // An index of another host, also an extra one (a private name can shadow a public one): no name of
  // the file goes to PyPI (M-017 F-12).
  for (const l of lines) {
    const m = /^\s*(?:-i|--index-url|--extra-index-url)(?:\s+|=)(\S+)/.exec(l);
    if (m && !m[1]!.startsWith('https://pypi.org/')) return [];
  }
  const deps: Dep[] = [];
  lines.forEach((l, i) => {
    const line = l.replace(/(?:^|\s)#.*$/, '').trim();
    if (line.startsWith('-')) return;
    const name = pep508(line);
    if (name) deps.push({ host: 'pypi', name, path, line: i + 1 });
  });
  return deps;
}

// The strings of a TOML array, with their line numbers: a scanner over the text from an offset that
// starts inside `[`, which tracks quotes and nested brackets; a string inside an inline table (a PEP
// 735 `{include-group = "lint"}`) is no value of the array (M-017 F-10).
function tomlArray(lines: string[], row: number, col: number): { values: Array<{ text: string; line: number }>; end: number } {
  const values: Array<{ text: string; line: number }> = [];
  let depth = 1;
  let quote: string | undefined;
  let current = '';
  let startLine = row;
  let quoteDepth = 1;
  for (let r = row; r < lines.length; r++) {
    const line = lines[r]!;
    for (let c = r === row ? col : 0; c < line.length; c++) {
      const ch = line[c]!;
      if (quote) {
        if (ch === quote) {
          if (quoteDepth === 1) values.push({ text: current, line: startLine + 1 });
          quote = undefined;
          current = '';
        } else current += ch;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
        startLine = r;
        quoteDepth = depth;
      } else if (ch === '#') break;
      else if (ch === '[' || ch === '{') depth++;
      else if (ch === ']' || ch === '}') {
        depth--;
        if (depth === 0) return { values, end: r };
      }
    }
  }
  return { values, end: lines.length - 1 };
}

const TABLE_DEPS = /^(?:tool\.poetry\.(?:dev-)?dependencies|tool\.poetry\.group\.[^.\]]+\.dependencies|packages|dev-packages)$/;

// The tables of a TOML file: each table header, or each entry of an array of tables, with its keys
// and their raw values.
function tomlTables(lines: string[]): Array<{ table: string; keys: Map<string, string> }> {
  const tables: Array<{ table: string; keys: Map<string, string> }> = [{ table: '', keys: new Map() }];
  for (const raw of lines) {
    const line = raw.replace(/^\s+/, '');
    const header = /^\[\[?\s*([^\]]+?)\s*\]\]?\s*(?:#.*)?$/.exec(line);
    if (header) tables.push({ table: header[1]!.replace(/["']/g, ''), keys: new Map() });
    const kv = /^("[^"]+"|'[^']+'|[A-Za-z0-9_.-]+)\s*=\s*(.*)$/.exec(line);
    if (kv) tables.at(-1)!.keys.set(kv[1]!.replace(/^["']|["']$/g, ''), kv[2]!.trim());
  }
  return tables;
}

const unquote = (value: string | undefined) => /^["']([^"']*)["']/.exec(value ?? '')?.[1];

// pyproject.toml and Pipfile: the arrays of [project] and [dependency-groups], and the key tables of
// Poetry and Pipenv. No name goes to PyPI from a file whose default index is another host (a default
// uv index, a primary Poetry source, a first Pipfile source; M-017 F-12), nor a name that
// [tool.uv.sources] or an inline table sends to a path, git, a URL, or another index.
function toml(path: string, text: string): Dep[] {
  const lines = text.split('\n');
  const tables = tomlTables(lines);
  const pypi = (url: string | undefined) => (url ?? '').startsWith('https://pypi.org/');
  const sources = new Map<string, string>();
  for (const t of tables.filter((t) => t.table === 'source' || t.table === 'tool.poetry.source' || t.table === 'tool.uv.index')) {
    const name = unquote(t.keys.get('name'));
    if (name !== undefined) sources.set(name, unquote(t.keys.get('url')) ?? '');
  }
  const privateDefault = tables.some((t) => {
    const url = unquote(t.keys.get('url'));
    if (t.table === 'tool.uv.index') return t.keys.get('default') === 'true' && !pypi(url);
    if (t.table === 'tool.poetry.source') {
      // Poetry treats a source with no priority as primary, and a primary source turns PyPI off (F-20).
      const priority = unquote(t.keys.get('priority'));
      const primary = priority === undefined ? t.keys.get('secondary') !== 'true' : priority === 'primary' || priority === 'default';
      return (primary || t.keys.get('default') === 'true') && !pypi(url);
    }
    return false;
  });
  // A Pipfile's default index is its first [[source]].
  const pipDefault = tables.find((t) => t.table === 'source');
  if (privateDefault || (pipDefault && !pypi(unquote(pipDefault.keys.get('url'))))) return [];
  const elsewhere = new Set([...(tables.find((t) => t.table === 'tool.uv.sources')?.keys.keys() ?? [])].map(pyName));
  const deps: Dep[] = [];
  const add = (name: string, line: number) => {
    if (!elsewhere.has(pyName(name))) deps.push({ host: 'pypi', name, path, line });
  };
  let table = '';
  for (let r = 0; r < lines.length; r++) {
    const line = lines[r]!.replace(/^\s+/, '');
    const header = /^\[\[?\s*([^\]]+?)\s*\]\]?\s*(?:#.*)?$/.exec(line);
    if (header) {
      table = header[1]!.replace(/["']/g, '');
      continue;
    }
    const kv = /^("[^"]+"|'[^']+'|[A-Za-z0-9_.-]+)\s*=\s*(.*)$/.exec(line);
    if (!kv) continue;
    const key = kv[1]!.replace(/^["']|["']$/g, '');
    const value = kv[2]!;
    const arrays = (table === 'project' && key === 'dependencies') || table === 'project.optional-dependencies' || table === 'dependency-groups';
    if (arrays && value.startsWith('[')) {
      const at = lines[r]!.indexOf('[', lines[r]!.indexOf('='));
      const { values, end } = tomlArray(lines, r, at + 1);
      for (const v of values) {
        const name = pep508(v.text);
        if (name) add(name, v.line);
      }
      r = end;
      continue;
    }
    if (!TABLE_DEPS.test(table) || key === 'python') continue;
    if (value.startsWith('{')) {
      if (/\b(?:path|git|url|file|editable)\s*=/.test(value)) continue;
      const index = /\b(?:index|source)\s*=\s*["']([^"']*)["']/.exec(value)?.[1];
      if (index !== undefined && index !== 'pypi' && !pypi(sources.get(index))) continue;
    }
    if (PY_NAME.test(key)) add(key, r + 1);
  }
  return deps;
}

// The direct dependencies of one manifest.
export function manifestDeps(path: string, text: string): Dep[] {
  const name = base(path);
  if (name === 'package.json') return packageJson(path, text);
  if (/^requirements[^/]*\.txt$/.test(name)) return requirements(path, text);
  if (name === 'pyproject.toml' || name === 'Pipfile') return toml(path, text);
  return [];
}

export const isManifest = (path: string) => /^(?:package\.json|pyproject\.toml|Pipfile|requirements[^/]*\.txt)$/.test(base(path));
export const isLockfile = (path: string) => /^(?:package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lock|uv\.lock|poetry\.lock|Pipfile\.lock)$/.test(base(path));

const NPM_PUBLIC = (url: string) => url.startsWith('https://registry.npmjs.org/') || url.startsWith('https://registry.yarnpkg.com/');
const PYPI_PUBLIC = (url: string) => url.startsWith('https://pypi.org/') || url.startsWith('https://files.pythonhosted.org/');
const NOT_REGISTRY = /^(?:file:|link:|workspace:|portal:|patch:|git|github:|https?:|\.)/;

// The names that a lockfile resolves from another source than the public registry.
export function privateNames(path: string, text: string): { host: Host; names: Set<string> } {
  const name = base(path);
  const names = new Set<string>();
  if (name === 'package-lock.json' || name === 'npm-shrinkwrap.json') {
    try {
      const json = JSON.parse(text) as { packages?: Record<string, { resolved?: string; link?: boolean; version?: string }>; dependencies?: Record<string, { resolved?: string; version?: string }> };
      for (const [key, entry] of Object.entries(json.packages ?? {})) {
        const m = /^node_modules\/((?:@[^/]+\/)?[^/]+)$/.exec(key);
        if (m && (entry.link === true || (entry.resolved !== undefined && !NPM_PUBLIC(entry.resolved)))) names.add(m[1]!);
      }
      for (const [key, entry] of Object.entries(json.dependencies ?? {})) {
        if ((entry.resolved !== undefined && !NPM_PUBLIC(entry.resolved)) || NOT_REGISTRY.test(entry.version ?? '')) names.add(key);
      }
    } catch {
      // Not JSON: no source to read.
    }
    return { host: 'npm', names };
  }
  if (name === 'yarn.lock') {
    for (const block of text.split(/\n\s*\n/)) {
      const header = /^("?[^\s].*):\s*$/m.exec(block);
      if (!header) continue;
      const resolved = /^\s+resolved:?\s+"?([^"\s]+)"?/m.exec(block)?.[1];
      const resolution = /^\s+resolution:\s+"?([^"\s]+)"?/m.exec(block)?.[1];
      const off = (resolved !== undefined && !NPM_PUBLIC(resolved)) || (resolution !== undefined && !/@npm:/.test(resolution));
      if (!off) continue;
      for (const entry of header[1]!.split(/,\s*/)) {
        const e = entry.replace(/^"|"$/g, '');
        const at = e.indexOf('@', 1);
        names.add(at > 0 ? e.slice(0, at) : e);
      }
    }
    return { host: 'npm', names };
  }
  if (name === 'pnpm-lock.yaml') {
    const lines = text.split('\n');
    let current: { name: string; indent: number } | undefined;
    for (const l of lines) {
      const indent = l.length - l.trimStart().length;
      const key = /^\s+'?\/?((?:@[^@/\s']+\/)?[^@/\s':]+)(?:@[^\s']*)?'?:\s*$/.exec(l);
      if (key) {
        current = { name: key[1]!, indent };
        continue;
      }
      if (!current || indent <= current.indent) continue;
      const tarball = /tarball:\s*'?([^\s,}']+)/.exec(l)?.[1];
      if (/^\s+version:\s*'?(?:link|file):/.test(l) || /type:\s*(?:git|directory)\b/.test(l) || (tarball !== undefined && !NPM_PUBLIC(tarball))) names.add(current.name);
    }
    return { host: 'npm', names };
  }
  if (name === 'bun.lock') {
    for (const m of text.matchAll(/"((?:@[^"/]+\/)?[^"/@]+)":\s*\[\s*"([^"]*)"\s*,\s*"([^"]*)"/g)) {
      const spec = m[2]!.slice(m[2]!.indexOf('@', 1) + 1);
      if (NOT_REGISTRY.test(spec) || (m[3] !== '' && !NPM_PUBLIC(m[3]!))) names.add(m[1]!);
    }
    return { host: 'npm', names };
  }
  if (name === 'uv.lock' || name === 'poetry.lock') {
    for (const block of text.split(/^\[\[package\]\]\s*$/m).slice(1)) {
      const pkg = /^name\s*=\s*"([^"]+)"/m.exec(block)?.[1];
      if (!pkg) continue;
      if (name === 'uv.lock') {
        const source = /^source\s*=\s*\{\s*(\w+)\s*=\s*"([^"]*)"/m.exec(block);
        if (source && !(source[1] === 'registry' && PYPI_PUBLIC(source[2]!))) names.add(pyName(pkg));
      } else if (/^\[package\.source\]/m.test(block)) {
        const url = /^url\s*=\s*"([^"]*)"/m.exec(block.slice(block.search(/^\[package\.source\]/m)))?.[1] ?? '';
        if (!PYPI_PUBLIC(url)) names.add(pyName(pkg));
      }
    }
    return { host: 'pypi', names };
  }
  if (name === 'Pipfile.lock') {
    try {
      const json = JSON.parse(text) as { _meta?: { sources?: Array<{ name?: string; url?: string }> }; default?: Record<string, Record<string, unknown>>; develop?: Record<string, Record<string, unknown>> };
      const urls = new Map((json._meta?.sources ?? []).map((s) => [s.name ?? '', s.url ?? '']));
      for (const entries of [json.default ?? {}, json.develop ?? {}]) {
        for (const [pkg, entry] of Object.entries(entries)) {
          const index = typeof entry.index === 'string' ? entry.index : undefined;
          if (['git', 'path', 'file', 'editable'].some((k) => k in entry) || (index !== undefined && !PYPI_PUBLIC(urls.get(index) ?? ''))) names.add(pyName(pkg));
        }
      }
    } catch {
      // Not JSON: no source to read.
    }
    return { host: 'pypi', names };
  }
  return { host: 'npm', names };
}

// The names to look up: the direct dependencies of the manifests, without the names that a lockfile
// in the manifest's folder or a folder above it resolves from another source. read gives a file's
// text, or undefined when it cannot be read.
export function lookupDeps(paths: string[], read: (path: string) => string | undefined): Dep[] {
  const locks = paths.filter(isLockfile).flatMap((path) => {
    const text = read(path);
    return text === undefined ? [] : [{ dir: dir(path), ...privateNames(path, text) }];
  });
  const deps: Dep[] = [];
  for (const path of paths.filter(isManifest).sort()) {
    const text = read(path);
    if (text === undefined) continue;
    const here = dir(path);
    const above = locks.filter((l) => l.dir === '' || here === l.dir || here.startsWith(`${l.dir}/`));
    for (const d of manifestDeps(path, text)) {
      const key = d.host === 'pypi' ? pyName(d.name) : d.name;
      if (!above.some((l) => l.host === d.host && l.names.has(key))) deps.push(d);
    }
  }
  return deps;
}

// The names per host, once each.
export function namesByHost(deps: Dep[]): Record<Host, string[]> {
  const out: Record<Host, Set<string>> = { npm: new Set(), pypi: new Set() };
  for (const d of deps) out[d.host].add(d.host === 'pypi' ? pyName(d.name) : d.name);
  return { npm: [...out.npm].sort(), pypi: [...out.pypi].sort() };
}

// The `lookup:` line of units: the count of names and each host with names.
export function lookupLine(deps: Dep[]): string | undefined {
  const by = namesByHost(deps);
  const total = by.npm.length + by.pypi.length;
  if (total === 0) return undefined;
  const hosts = (['npm', 'pypi'] as const).filter((h) => by[h].length > 0).map((h) => `${HOSTS[h]} ${by[h].length}`);
  return `lookup: ${total} names (${hosts.join(', ')})`;
}

type Verdict = 'missing' | 'new' | 'old';

class HostError extends Error {}

async function get(url: string, accept: string, timeout: number): Promise<Response> {
  try {
    return await fetch(url, { headers: { accept }, signal: AbortSignal.timeout(timeout), redirect: 'follow' });
  } catch (error) {
    throw new HostError((error as Error).name === 'TimeoutError' ? 'timeout' : 'network error');
  }
}

async function json(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch (error) {
    const name = (error as Error).name;
    throw new HostError(name === 'TimeoutError' || name === 'AbortError' ? 'timeout' : 'a body that is not JSON');
  }
}

const fresh = (iso: unknown, now: number) => typeof iso === 'string' && !Number.isNaN(Date.parse(iso)) && now - Date.parse(iso) < NEW_DAYS * DAY;

// One npm name (D-12): the abbreviated metadata, then the full document only when it changed in
// the last 30 days, for its first-publish date.
async function npm(baseUrl: string, name: string, now: number, timeout: number): Promise<Verdict> {
  const url = `${baseUrl}/${name.replace('/', '%2f')}`;
  const short = await get(url, 'application/vnd.npm.install-v1+json', timeout);
  if (short.status === 404) {
    await short.body?.cancel();
    return 'missing';
  }
  if (short.status !== 200) {
    await short.body?.cancel();
    throw new HostError(`http ${short.status}`);
  }
  const doc = (await json(short)) as { modified?: string; versions?: Record<string, unknown> };
  if (typeof doc.modified === 'string' && !fresh(doc.modified, now)) return 'old';
  // More versions than a name first published in the last 30 days can have: no full document,
  // which runs to tens of MB for the packages that publish every day (M-017 F-11, D-16).
  if (Object.keys(doc.versions ?? {}).length > BUSY) return 'old';
  const full = await get(url, 'application/json', timeout);
  if (full.status !== 200) {
    await full.body?.cancel();
    throw new HostError(`http ${full.status}`);
  }
  const created = ((await json(full)) as { time?: { created?: string } }).time?.created;
  return fresh(created, now) ? 'new' : 'old';
}

// One PyPI name: the first publish is the earliest upload time of its files.
async function pypi(baseUrl: string, name: string, now: number, timeout: number): Promise<Verdict> {
  const res = await get(`${baseUrl}/pypi/${encodeURIComponent(name)}/json`, 'application/json', timeout);
  if (res.status === 404) {
    await res.body?.cancel();
    return 'missing';
  }
  if (res.status !== 200) {
    await res.body?.cancel();
    throw new HostError(`http ${res.status}`);
  }
  const doc = (await json(res)) as { releases?: Record<string, Array<{ upload_time_iso_8601?: string; upload_time?: string }>> };
  const times = Object.values(doc.releases ?? {})
    .flat()
    .map((f) => Date.parse(f.upload_time_iso_8601 ?? f.upload_time ?? ''))
    .filter((t) => !Number.isNaN(t));
  if (times.length === 0) return 'old';
  return now - Math.min(...times) < NEW_DAYS * DAY ? 'new' : 'old';
}

// The lookup of every name, PARALLEL at a time per host; a host that fails once gets no more
// requests and gives no hint (D-13). The output: the names per host, each unreachable host, then the
// hits per manifest in path order.
export async function lookup(deps: Dep[], env: NodeJS.ProcessEnv = process.env): Promise<string[]> {
  const by = namesByHost(deps);
  const timeout = /^[1-9]\d*$/.test(env.SPECSTRAL_REGISTRY_TIMEOUT_MS ?? '') ? Number(env.SPECSTRAL_REGISTRY_TIMEOUT_MS) : TIMEOUT;
  const now = Date.now();
  const lines: string[] = [];
  const verdicts = new Map<string, Verdict>();
  const failed: string[] = [];
  await Promise.all(
    (['npm', 'pypi'] as const).map(async (host) => {
      const names = by[host];
      if (names.length === 0) return;
      const baseUrl = (env[BASES[host].env] || BASES[host].url).replace(/\/+$/, '');
      let error: string | undefined;
      let next = 0;
      const own = new Map<string, Verdict>();
      const worker = async () => {
        while (error === undefined && next < names.length) {
          const name = names[next++]!;
          try {
            own.set(name, await (host === 'npm' ? npm : pypi)(baseUrl, name, now, timeout));
          } catch (e) {
            error ??= e instanceof HostError ? e.message : 'network error';
          }
        }
      };
      await Promise.all(Array.from({ length: Math.min(PARALLEL, names.length) }, worker));
      if (error !== undefined) failed.push(`unreachable: ${HOSTS[host]} ${error}`);
      else for (const [name, v] of own) verdicts.set(`${host}\0${name}`, v);
    }),
  );
  for (const host of ['npm', 'pypi'] as const) if (by[host].length > 0) lines.push(`lookup: ${HOSTS[host]} ${by[host].length} names`);
  lines.push(...failed.sort());
  const hits = new Map<string, { missing: Set<number>; new: Set<number> }>();
  for (const d of deps) {
    const v = verdicts.get(`${d.host}\0${d.host === 'pypi' ? pyName(d.name) : d.name}`);
    if (v !== 'missing' && v !== 'new') continue;
    const entry = hits.get(d.path) ?? { missing: new Set(), new: new Set() };
    entry[v].add(d.line);
    hits.set(d.path, entry);
  }
  return [...lines, ...hitLines(hits)];
}

function hitLines(hits: Map<string, { missing: Set<number>; new: Set<number> }>): string[] {
  const out: string[] = [];
  for (const path of [...hits.keys()].sort()) {
    const h = hits.get(path)!;
    for (const [cls, set] of [['registry-missing', h.missing], ['registry-new', h.new]] as const) {
      if (set.size > 0) out.push(`hit: ${encodePath(path)} ${cls} ${[...set].sort((a, b) => a - b).join(',')}`);
    }
  }
  return out;
}
