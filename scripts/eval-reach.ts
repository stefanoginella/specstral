// Eval reach (.specstral/architecture/eval-reach.md): the reach map from kept traces, the hub map, the core cases,
// and the cases that a change reaches. The pure functions take their inputs as values; `gitChanges` and `loadInputs`
// read the repo.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, posix } from 'node:path';

export const MAP_RUNS = 3;
export const MAP_FILE = 'evals/reach-map.json';
export const HUBS_FILE = 'evals/reach-hubs.json';

// ---- Reach map ----

export interface Reads { files: string[]; agents: string[]; verbs: string[] }
export interface RecordedRun extends Reads { run: string; at: string; cost: number; secs: number }
export interface ReachMap { cases: Record<string, RecordedRun[]> }

const VERB = /(?:^|[\s;&|(])specstral (new|set|status|check|quote|target|result)\b(?:[ \t]+([IMQRB])(?=[\s-]|$))?/g;

// The reads of one kept trace: plugin files named by Read, Skill, or a shell command (after a `cd` into the plugin,
// bare names resolve against that folder), the agents spawned, and the specstral verbs run. A plugin path is any
// absolute path with a `/plugin/` folder followed by one of the plugin's prompt folders; `pluginFiles` are the
// plugin-relative paths that exist.
const PLUGIN_PATH = /\/plugin\/((?:skills|references|agents|templates)\/[A-Za-z0-9_.\/-]+)/g;
const PLUGIN_CD = /\bcd\s+["']?\/[^\s"';&]*\/plugin(\/[A-Za-z0-9_.\/-]*)?["']?\s*(?:&&|;)([^]*)/;

export function traceReads(trace: string, pluginFiles: Set<string>): Reads {
  const files = new Set<string>();
  const agents = new Set<string>();
  const verbs = new Set<string>();
  const addPath = (p: string): void => {
    const n = posix.normalize(p.replace(/[.]+$/, ''));
    if (pluginFiles.has(n)) files.add(n);
  };
  for (const line of trace.split('\n')) {
    if (!line.includes('"tool_use"')) continue;
    let msg: { type?: string; message?: { content?: unknown } };
    try { msg = JSON.parse(line); } catch { continue; }
    if (msg.type !== 'assistant' || !Array.isArray(msg.message?.content)) continue;
    for (const block of msg.message.content as { type?: string; name?: string; input?: Record<string, unknown> }[]) {
      if (block.type !== 'tool_use' || !block.input) continue;
      const input = block.input;
      if (block.name === 'Agent' || block.name === 'Task') {
        const type = String(input.subagent_type ?? '');
        if (type.startsWith('specstral:')) agents.add(type.slice('specstral:'.length));
      }
      if (block.name === 'Skill') addPath(`skills/${String(input.skill ?? '').replace(/^specstral:/, '')}/SKILL.md`);
      for (const value of Object.values(input)) {
        if (typeof value !== 'string') continue;
        for (const m of value.matchAll(PLUGIN_PATH)) addPath(m[1]!);
      }
      if (block.name === 'Bash' && typeof input.command === 'string') {
        const command = input.command;
        for (const m of command.matchAll(VERB)) verbs.add(m[1] === 'new' && m[2] ? `new ${m[2]}` : m[1]!);
        const cd = PLUGIN_CD.exec(command);
        if (cd) {
          const dir = (cd[1] ?? '').replace(/^\/|\/$/g, '');
          for (const m of (cd[2] ?? '').matchAll(/(?<![\/\w.-])[A-Za-z0-9_.-][A-Za-z0-9_.\/-]*\.(?:md|yaml)/g)) addPath(dir ? `${dir}/${m[0]}` : m[0]);
        }
      }
    }
  }
  return { files: [...files].sort(), agents: [...agents].sort(), verbs: [...verbs].sort() };
}

// Adds a run to a case: a run with the same ID is replaced, and only the MAP_RUNS newest runs stay.
export function addRun(map: ReachMap, name: string, run: RecordedRun): void {
  const runs = (map.cases[name] ?? []).filter((r) => r.run !== run.run);
  runs.push(run);
  runs.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : a.run.localeCompare(b.run)));
  map.cases[name] = runs.slice(0, MAP_RUNS);
}

export function pruneMap(map: ReachMap, cases: string[]): void {
  for (const name of Object.keys(map.cases)) if (!cases.includes(name)) delete map.cases[name];
}

export function readMap(path: string): ReachMap {
  return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as ReachMap) : { cases: {} };
}

export function writeMap(path: string, map: ReachMap): void {
  const cases: Record<string, RecordedRun[]> = {};
  for (const name of Object.keys(map.cases).sort()) {
    cases[name] = map.cases[name]!.map((r) => ({
      run: r.run, at: r.at, cost: Math.round(r.cost * 100) / 100, secs: Math.round(r.secs),
      files: r.files, agents: r.agents, verbs: r.verbs,
    }));
  }
  // One line per run, so a new run changes few lines of the tracked file.
  const blocks = Object.entries(cases).map(([name, runs]) => ` ${JSON.stringify(name)}: [\n${runs.map((r) => `  ${JSON.stringify(r)}`).join(',\n')}\n ]`);
  writeFileSync(path, `{"cases": {\n${blocks.join(',\n')}\n}}\n`);
}

// The union of the reads of a case's recorded runs.
export function caseReads(map: ReachMap, name: string): Reads & { recorded: boolean } {
  const runs = map.cases[name] ?? [];
  const u = (k: keyof Reads): string[] => [...new Set(runs.flatMap((r) => r[k]))].sort();
  return { files: u('files'), agents: u('agents'), verbs: u('verbs'), recorded: runs.length > 0 };
}

// ---- Cases ----

export interface CaseInfo { name: string; command: string; tags: string[]; states: string[]; fixtureDirs: string[]; plugins: string[]; pubhost: boolean; gh: boolean; resultRefuse: boolean }

// A case uses the gh stub when its files name the stub's path, its state file .git/eval-gh.json, or
// its logs .git/eval-gh.jsonl and .git/eval-gh-pr.jsonl (M-025 F-26).
const GH_STUB = /eval-tools\/(?:bin\/gh(?![\w.-])|gh\/)|\beval-gh(?:-pr)?\.json/;

// The eval specstral tool changes nothing without one of its state files, .git/eval-result-refuse and
// .git/eval-result-refuse-each, so only a case whose files name one of them uses it. The pattern finds both names.
const RESULT_REFUSE = /\beval-result-refuse\b/;

export function caseInfo(name: string, yaml: string, scaffold: string): CaseInfo {
  const command = /\/specstral:([a-z-]+)/.exec(yaml)?.[1] ?? '';
  const tags = (/^tags:\s*\[([^\]]*)\]/m.exec(yaml)?.[1] ?? '').split(',').map((t) => t.trim()).filter(Boolean);
  const plugins = (/^plugins:\s*\[([^\]]*)\]/m.exec(yaml)?.[1] ?? '').split(',').map((p) => p.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
  const states = [...scaffold.matchAll(/sample\.sh["']?\s+([a-z0-9-]+)/g)].map((m) => m[1]!);
  const fixtureDirs = [...scaffold.matchAll(/_fixture\/([a-z0-9-]+)(?![a-z0-9.-])/g)].map((m) => m[1]!);
  return { name, command, tags, states: [...new Set(states)], fixtureDirs: [...new Set(fixtureDirs)], plugins, pubhost: /pubhost/.test(yaml) || /pubhost/.test(scaffold), gh: GH_STUB.test(yaml) || GH_STUB.test(scaffold), resultRefuse: RESULT_REFUSE.test(yaml) || RESULT_REFUSE.test(scaffold) };
}

// The fixture dirs that the build.sh of a fixture dir reads as ../<dir> (M-025 F-25).
function fixtureReads(fixtures: string, dir: string): string[] {
  const build = join(fixtures, dir, 'build.sh');
  if (!existsSync(build)) return [];
  const read = [...readFileSync(build, 'utf8').matchAll(/\.\.\/([a-z0-9-]+)(?![a-z0-9.-])/g)].map((m) => m[1]!);
  return read.filter((d) => d !== dir && existsSync(join(fixtures, d)));
}

export function loadCases(evalsDir: string): CaseInfo[] {
  const fixtures = join(evalsDir, '_fixture');
  return readdirSync(evalsDir)
    .filter((d) => existsSync(join(evalsDir, d, 'case.yaml')))
    .sort()
    .map((d) => {
      const scaffold = join(evalsDir, d, 'scaffold.sh');
      const info = caseInfo(d, readFileSync(join(evalsDir, d, 'case.yaml'), 'utf8'), existsSync(scaffold) ? readFileSync(scaffold, 'utf8') : '');
      return { ...info, fixtureDirs: [...new Set(info.fixtureDirs.flatMap((f) => [f, ...fixtureReads(fixtures, f)]))] };
    });
}

// ---- Hub map ----

export interface HubEntry { bullet: string; lines: string[]; cases: string[] }
export type HubMap = Record<string, HubEntry[]>;

// The entry whose line prefix matches the trimmed line; the longest prefix wins.
export function hubEntry(entries: HubEntry[], line: string): HubEntry | undefined {
  const t = line.trim();
  let best: { entry: HubEntry; len: number } | undefined;
  for (const entry of entries) {
    for (const prefix of entry.lines) if (t.startsWith(prefix) && (!best || prefix.length > best.len)) best = { entry, len: prefix.length };
  }
  return best?.entry;
}

// The problems of the hub map against the hub files and the case names.
export function hubProblems(hubs: HubMap, hubText: Record<string, string>, cases: string[]): string[] {
  const problems: string[] = [];
  for (const [file, entries] of Object.entries(hubs)) {
    const text = hubText[file];
    if (text === undefined) { problems.push(`${file}: no such hub file`); continue; }
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    lines.forEach((l) => { if (!hubEntry(entries, l)) problems.push(`${file}: no entry for the line "${l.slice(0, 60)}"`); });
    for (const e of entries) {
      for (const prefix of e.lines) if (!lines.some((l) => l.startsWith(prefix))) problems.push(`${file}: entry "${e.bullet}" line "${prefix}" matches no line`);
      for (const c of e.cases) if (!cases.includes(c)) problems.push(`${file}: entry "${e.bullet}" names no case ${c}`);
    }
  }
  return problems;
}

// The cases with both the core and the heavy tag: a core case always runs, and a heavy case is skipped by broad rules.
export function heavyProblems(cases: CaseInfo[]): string[] {
  return cases.filter((c) => c.tags.includes('core') && c.tags.includes('heavy')).map((c) => c.name);
}

// The commands with cases and no core case.
export function coreProblems(cases: CaseInfo[]): string[] {
  const commands = [...new Set(cases.map((c) => c.command))].sort();
  return commands.filter((cmd) => !cases.some((c) => c.command === cmd && c.tags.includes('core'))).map((cmd) => `no core case for ${cmd}`);
}

// ---- Fixture states ----

// The states of sample.sh: the names of the first arm of its dispatch `case "$state" in`.
export function sampleStates(text: string): string[] {
  const lines = text.split('\n');
  const at = lines.findIndex((l) => /^case "\$state" in$/.test(l));
  const arm = at < 0 ? undefined : /^ {2}([a-z0-9| -]+)\)/.exec(lines[at + 1] ?? '');
  return arm ? arm[1]!.split('|').map((s) => s.trim()).filter(Boolean) : [];
}

const globStates = (pattern: string, all: string[]): string[] => {
  const re = new RegExp(`^${pattern.trim().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*')}$`);
  return all.filter((s) => re.test(s));
};
const namedStates = (text: string): string[] => [...text.matchAll(/"\$state" = ([a-z0-9-]+) \]/g)].map((m) => m[1]!);

// For each line of sample.sh (index 0 = line 1): the states that run it, or undefined for the dispatch (it reaches
// nothing). The script runs top to bottom, and a state leaves early with `exit 0`: a top-level
// `[ "$state" = X ] && exit 0`, an `exit 0` that ends an `if` block on $state, or one that ends a `case` arm. So a
// shared line runs in each state that has not left before it; a line of an `if` block or a `case` arm runs in the
// states of that block that have not left. Arm patterns are globs over the state list.
export function stateGuards(text: string): (Set<string> | undefined)[] {
  const lines = text.split('\n');
  const all = sampleStates(text);
  const alive = new Set(all);
  const out: (Set<string> | undefined)[] = [];
  const live = (states: Iterable<string>): Set<string> => new Set([...states].filter((s) => alive.has(s)));
  let mode: 'dispatch' | 'if' | 'case' | undefined;
  let seenDispatch = false;
  let block = new Set<string>();
  let blockExits = false;
  let arm = new Set<string>();
  let exited = new Set<string>();
  for (const l of lines) {
    if (mode === 'dispatch') {
      out.push(undefined);
      if (l === 'esac') mode = undefined;
      continue;
    }
    if (mode === 'if') {
      out.push(live(block));
      if (l === '  exit 0') blockExits = true;
      if (l === 'fi') {
        if (blockExits) block.forEach((s) => alive.delete(s));
        mode = undefined;
      }
      continue;
    }
    if (mode === 'case') {
      const head = /^ {2}([^ ][^)]*)\)\s*$/.exec(l);
      if (head) arm = live(head[1]!.split('|').flatMap((p) => globStates(p, all)));
      out.push(l === 'esac' ? live(all) : new Set(arm));
      if (l === '    exit 0') arm.forEach((s) => exited.add(s));
      if (l === 'esac') {
        exited.forEach((s) => alive.delete(s));
        mode = undefined;
      }
      continue;
    }
    if (/^case "\$state" in$/.test(l)) {
      if (!seenDispatch) { seenDispatch = true; mode = 'dispatch'; out.push(undefined); continue; }
      mode = 'case';
      arm = new Set();
      exited = new Set();
      out.push(live(all));
      continue;
    }
    if (/^if .*\$state.*; then$/.test(l)) {
      mode = 'if';
      block = new Set(namedStates(l));
      blockExits = false;
      out.push(live(block));
      continue;
    }
    out.push(live(all));
    if (/^\[ "\$state" = .*&& exit 0$/.test(l)) namedStates(l).forEach((s) => alive.delete(s));
  }
  return out;
}

// For each line (index 0 = line 1): the name of the function whose body holds it.
export function functionLines(text: string): (string | undefined)[] {
  const out: (string | undefined)[] = [];
  let current: string | undefined;
  for (const l of text.split('\n')) {
    const m = /^([a-z_0-9]+)\(\) \{/.exec(l);
    if (m) current = m[1];
    out.push(current);
    if (l === '}') current = undefined;
  }
  return out;
}

// The states that call the function `name`, directly or through other functions.
function callers(lines: string[], name: string, guards: (Set<string> | undefined)[], fns: (string | undefined)[], seen = new Set<string>()): Set<string> {
  const out = new Set<string>();
  if (seen.has(name)) return out;
  seen.add(name);
  const call = new RegExp(`(^|[\\s;(&|])${name}(\\s|$|;)`);
  lines.forEach((l, i) => {
    if (fns[i] === name || /^\s*#/.test(l) || !call.test(l)) return;
    const via = fns[i] !== undefined ? callers(lines, fns[i]!, guards, fns, seen) : (guards[i] ?? new Set<string>());
    via.forEach((s) => out.add(s));
  });
  return out;
}

// The states that run the given 1-based lines of sample.sh. Comments, blank lines, and the dispatch reach nothing.
export function statesOfLines(text: string, lineNumbers: number[]): Set<string> {
  const lines = text.split('\n');
  const guards = stateGuards(text);
  const fns = functionLines(text);
  const out = new Set<string>();
  for (const n of lineNumbers) {
    const i = Math.min(Math.max(n, 1), lines.length) - 1;
    const l = lines[i] ?? '';
    if (!l.trim() || /^\s*#/.test(l)) continue;
    const states = fns[i] !== undefined ? callers(lines, fns[i]!, guards, fns) : (guards[i] ?? new Set<string>());
    states.forEach((s) => out.add(s));
  }
  return out;
}

// The states whose code reads the fixture folder `dir` ("$here/<dir>" or "$here"/<dir>).
export function statesReadingDir(text: string, dir: string): Set<string> {
  const re = new RegExp(`\\$here"?/${dir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z0-9_-])`);
  const n = text.split('\n').flatMap((l, i) => (re.test(l) && !/^\s*#/.test(l) ? [i + 1] : []));
  return statesOfLines(text, n);
}

// ---- Changes ----

export interface ChangedLine { sign: '+' | '-'; text: string; line: number }
export interface Change { path: string; lines: ChangedLine[] }

// The changes since `base` in the working tree (tracked files), and the untracked files, each line as added.
export function gitChanges(root: string, base: string): Change[] {
  const git = (args: string[]): string => {
    const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
    if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr.trim()}`);
    return r.stdout;
  };
  const changes = parseDiff(git(['diff', '-U0', '--no-renames', '--no-ext-diff', base, '--']));
  for (const path of git(['ls-files', '--others', '--exclude-standard']).split('\n').filter(Boolean)) {
    let text = '';
    try { text = readFileSync(join(root, path), 'utf8'); } catch { /* unreadable: the path still counts */ }
    changes.push({ path, lines: text.split('\n').map((t, i) => ({ sign: '+' as const, text: t, line: i + 1 })) });
  }
  return changes;
}

// A `git diff -U0` text as changes. A removed line takes the new-side line number of its hunk.
export function parseDiff(diff: string): Change[] {
  const out: Change[] = [];
  let current: Change | undefined;
  let newLine = 0;
  for (const l of diff.split('\n')) {
    if (l.startsWith('diff --git ')) {
      const m = / b\/(.+)$/.exec(l);
      current = { path: m?.[1] ?? '', lines: [] };
      out.push(current);
      continue;
    }
    if (!current) continue;
    if (l.startsWith('+++ ') || l.startsWith('--- ')) continue;
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(l);
    if (hunk) { newLine = Number(hunk[1]); continue; }
    if (l.startsWith('+')) { current.lines.push({ sign: '+', text: l.slice(1), line: newLine }); newLine += 1; }
    else if (l.startsWith('-')) current.lines.push({ sign: '-', text: l.slice(1), line: Math.max(newLine, 1) });
  }
  return out;
}

// ---- Reach ----

export const CMDS = ['setup', 'plan', 'define', 'build', 'uat', 'quick', 'release', 'status', 'handoff'];
export const TOPICS: [RegExp, RegExp][] = [
  [/\bworkspace/i, /workspace/],
  [/\bdesign/i, /design/],
  [/\bstrict/i, /strict/],
  [/\blive[ -]write/i, /live-write/],
  [/\bsecret|\bcredential/i, /secret|env/],
  [/\bdocs\b/i, /docs/],
  [/\bguard\b/i, /guard/],
  [/\bchangelog/i, /changelog/],
  [/\bexplore/i, /explore/],
];
export const CLI_TEMPLATES: Record<string, string> = {
  'templates/milestone-spec.md': 'new M',
  'templates/initiative-plan.md': 'new I',
  'templates/quick.md': 'new Q',
  'templates/research.md': 'new R',
};
const CORE_VERBS = new Set(['status', 'check']);

export interface ReachInput {
  changes: Change[];
  cases: CaseInfo[];
  map: ReachMap;
  hubs: HubMap;
  sampleText: string;
  // The smoke suite: a broad rule that also reaches a case without the heavy tag skips the heavy cases.
  smoke?: boolean;
}

// Each reached case with the rules that reached it. A narrow rule (`add`: a case's own files, its fixture, a hub-map
// entry that names it, a line with a topic that its name holds, no recorded run) reaches a heavy case in every suite;
// every other rule is broad.
export function reach(input: ReachInput): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const add = (names: Iterable<string>, why: string): void => {
    for (const n of names) {
      const list = out.get(n) ?? [];
      if (!list.includes(why)) list.push(why);
      out.set(n, list);
    }
  };
  const heavy = new Set(input.cases.filter((c) => c.tags.includes('heavy')).map((c) => c.name));
  const broad = (names: Iterable<string>, why: string): void => {
    const list = [...names];
    const light = input.smoke ? list.filter((n) => !heavy.has(n)) : list;
    add(light.length > 0 ? light : list, why);
  };
  const all = input.cases.map((c) => c.name);
  const byName = new Map(input.cases.map((c) => [c.name, c]));
  const core = input.cases.filter((c) => c.tags.includes('core')).map((c) => c.name);
  const reads = new Map(all.map((n) => [n, caseReads(input.map, n)]));
  const readers = (p: string): string[] => all.filter((n) => {
    const r = reads.get(n)!;
    if (p.startsWith('agents/')) return r.agents.includes(p.slice('agents/'.length, -'.md'.length)) || r.files.includes(p);
    return r.files.includes(p);
  });
  const ranVerb = (verb: string): string[] => all.filter((n) => reads.get(n)!.verbs.some((v) => v === verb || v.startsWith(`${verb} `)));
  let touchesProduct = false;

  for (const change of input.changes) {
    const path = change.path;
    if (path.startsWith('plugin/')) {
      touchesProduct = true;
      const p = path.slice('plugin/'.length);
      const skill = /^skills\/([a-z-]+)\/SKILL\.md$/.exec(p);
      if (skill) { broad(input.cases.filter((c) => c.command === skill[1]).map((c) => c.name), `${p}`); continue; }
      if (/^skills\/[a-z-]+\/agents\/openai\.yaml$/.test(p) || p === 'bin/specstral') continue;
      if (p === '.claude-plugin/plugin.json') {
        // A version bump alone reaches nothing: the bundle check proves that the CLI carries the same version.
        if (change.lines.every((l) => !l.text.trim() || /^\s*"version":/.test(l.text))) continue;
        add(core, `${p} (core)`);
        continue;
      }
      const hub = input.hubs[p];
      if (hub) {
        const who = readers(p);
        add(core.filter((n) => who.includes(n)), `${p} (core)`);
        for (const l of change.lines) {
          if (!l.text.trim()) continue;
          const entry = hubEntry(hub, l.text);
          if (!entry) { broad(who, `${p}: a line of no hub entry`); continue; }
          add(entry.cases, `${p}: ${entry.bullet}`);
        }
        continue;
      }
      const kind = CLI_TEMPLATES[p];
      if (kind) broad(all.filter((n) => reads.get(n)!.verbs.includes(kind)), `${p} (${kind})`);
      if (/^(references|agents|templates)\//.test(p)) {
        const who = readers(p);
        for (const l of change.lines) {
          if (!l.text.trim()) continue;
          const scoped = scopeLine(l.text);
          if (!scoped) { broad(who, `${p} (read)`); continue; }
          (scoped.topics.length > 0 ? add : broad)(who.filter((n) => {
            const c = byName.get(n)!;
            return (scoped.commands.length === 0 || scoped.commands.includes(c.command)) && (scoped.topics.length === 0 || scoped.topics.some((t) => t.test(n)));
          }), `${p} (read, scoped)`);
        }
        continue;
      }
      add(core, `${p} (core)`);
      continue;
    }
    if (path.startsWith('src/')) {
      touchesProduct = true;
      const verb = /^src\/commands\/([a-z-]+)\.ts$/.exec(path)?.[1];
      if (verb && !CORE_VERBS.has(verb)) broad(ranVerb(verb), `${path} (${verb})`);
      // Git hooks do not run in eval runs.
      else if (path === 'src/hooks/commit-msg.ts') continue;
      else add(core, `${path} (core)`);
      continue;
    }
    if (path === 'evals/_fixture/sample.sh') {
      const states = statesOfLines(input.sampleText, change.lines.map((l) => l.line));
      add(input.cases.filter((c) => c.states.some((st) => states.has(st))).map((c) => c.name), 'sample.sh: its state');
      continue;
    }
    const fixture = /^evals\/_fixture\/([^/]+)\//.exec(path);
    if (fixture) {
      const dir = fixture[1]!;
      const states = statesReadingDir(input.sampleText, dir);
      add(input.cases.filter((c) => c.states.some((st) => states.has(st)) || c.fixtureDirs.includes(dir)).map((c) => c.name), `_fixture/${dir}`);
      continue;
    }
    const own = /^evals\/([^/_][^/]*)\//.exec(path);
    if (own && byName.has(own[1]!)) {
      // A change of the tags line alone changes nothing that the session sees.
      if (path.endsWith('/case.yaml') && change.lines.every((l) => !l.text.trim() || /^tags:/.test(l.text))) continue;
      add([own[1]!], 'its own files');
      continue;
    }
    if (/^scripts\/eval-tools\/(?:bin\/pubhost|pubhost\/)/.test(path)) {
      broad(input.cases.filter((c) => c.pubhost).map((c) => c.name), 'pubhost');
      continue;
    }
    if (/^scripts\/eval-tools\/(?:bin\/gh$|gh\/)/.test(path)) {
      broad(input.cases.filter((c) => c.gh).map((c) => c.name), 'gh stub');
      continue;
    }
    if (path === 'scripts/eval-tools/bin/specstral') {
      broad(input.cases.filter((c) => c.resultRefuse).map((c) => c.name), 'specstral stand-in');
      continue;
    }
    const tools = /^scripts\/(eval-tools(?:-noask)?)\//.exec(path);
    if (tools) {
      const plugin = `../../scripts/${tools[1]}`;
      broad(input.cases.filter((c) => c.plugins.includes(plugin)).map((c) => c.name), `scripts/${tools[1]}`);
    }
  }
  if (touchesProduct) add(all.filter((n) => !reads.get(n)!.recorded), 'no recorded run');
  return out;
}

// The commands and topics that a changed line names, or undefined when it names neither.
export function scopeLine(text: string): { commands: string[]; topics: RegExp[] } | undefined {
  const row = text.trimStart().startsWith('|');
  const commands = CMDS.filter((c) => (row ? new RegExp(`\\b${c}\\b`) : new RegExp('`' + c + '`')).test(text));
  const topics = TOPICS.filter(([re]) => re.test(text)).map(([, name]) => name);
  return commands.length === 0 && topics.length === 0 ? undefined : { commands, topics };
}

// The inputs of `reach` from the repo at `root`.
export function loadInputs(root: string, base: string): ReachInput {
  return {
    changes: gitChanges(root, base),
    cases: loadCases(join(root, 'evals')),
    map: readMap(join(root, MAP_FILE)),
    hubs: existsSync(join(root, HUBS_FILE)) ? (JSON.parse(readFileSync(join(root, HUBS_FILE), 'utf8')) as HubMap) : {},
    sampleText: readFileSync(join(root, 'evals/_fixture/sample.sh'), 'utf8'),
  };
}

// The plugin-relative paths of the plugin files that a trace may name.
export function pluginFiles(root: string): Set<string> {
  const out = new Set<string>();
  const walk = (dir: string): void => {
    for (const e of readdirSync(join(root, 'plugin', dir), { withFileTypes: true })) {
      const p = dir ? `${dir}/${e.name}` : e.name;
      if (e.isDirectory()) walk(p);
      else if (/\.(md|yaml)$/.test(p)) out.add(p);
    }
  };
  for (const d of ['skills', 'references', 'agents', 'templates']) if (existsSync(join(root, 'plugin', d))) walk(d);
  return out;
}
