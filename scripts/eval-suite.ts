// Eval suite driver: one `claude plugin eval` invocation per case (.specstral/architecture/evals.md ## Full suite),
// in parallel lanes, with a cost cap checked before each case.
//
//   node scripts/eval-suite.ts --out eval-results/<run> --cap <usd> [--runs 3] [--lanes 3] [--tag full] [case…]
//   node scripts/eval-suite.ts --out eval-results/<run> --summary
//   node scripts/eval-suite.ts --out eval-results/<run> --clean
//   node scripts/eval-suite.ts --out eval-results/<run> --cap <usd> --reach <base> [--core] [--dry-run] [--runs n] [--tag t]
//     (with --tag smoke, the heavy cases that only broad rules reach are skipped)
//   node scripts/eval-suite.ts --out eval-results/<run> --map
// Reach and the reach map: .specstral/architecture/eval-reach.md.
import { spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, realpathSync, rmSync, closeSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { ROOT } from './build.ts';
import { addRun, loadCases, loadInputs, MAP_FILE, pluginFiles, pruneMap, reach, readMap, traceReads, writeMap, type ReachInput, type ReachMap } from './eval-reach.ts';

export const MODEL = 'claude-opus-5-6';
// The models that the agent names `opus` and `sonnet` mean in an eval session. Without them, the installed Claude Code
// decides, and an update changes the agents' model: no result file shows it, only the kept trace of a run.
export const AGENT_MODELS = { ANTHROPIC_DEFAULT_OPUS_MODEL: 'claude-opus-5-6', ANTHROPIC_DEFAULT_SONNET_MODEL: 'claude-sonnet-5-6' };
export const JUDGE = 'claude-haiku-5-5';
// Settings of Claude Code that only one case needs. A case `env` takes only `EVAL_*` keys.
const CASE_ENV: Record<string, Record<string, string>> = {
  'review-lead-no-agents': { CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH: '1' },
};
export const MIN_LEFT = 1;
// .specstral/architecture/eval-reach.md ## Files and driver.
const MAP_COMMIT_RULE = `Next: a changed ${MAP_FILE} goes in the next work commit (code or a fix round) before the push that starts CI, else in the close commit, which then has no skip marker; never in a commit of its own or an AC-test commit.`;

interface Grader { name: string; passed: boolean; scored?: boolean }
interface Run { score: number; costUsd?: number; durationSeconds?: number; startedAt?: string; error?: unknown; tracePath?: string | null; graders?: Grader[] }
interface Case { name: string; arms: { with: Run[] }; aggregates: { score: number } }
export interface Aggregate { costUsd: number | null; startedAt?: string; partial?: boolean; cases: Case[] }

// Case names: the given ones, else every folder of `evals/` with a case.yaml. An unknown name is an error.
export function listCases(evalsDir: string, names: string[]): string[] {
  const all = readdirSync(evalsDir).filter((d) => existsSync(join(evalsDir, d, 'case.yaml'))).sort();
  if (names.length === 0) {
    if (all.length === 0) throw new Error(`No eval cases found in ${evalsDir}`);
    return all;
  }
  const unknown = names.filter((n) => !all.includes(n));
  if (unknown.length > 0) throw new Error(`No eval cases found: ${unknown.join(', ')}`);
  return names;
}

// Each result folder of `out` that holds an aggregate-result.json, sorted.
export function readAggregates(out: string): { dir: string; data: Aggregate }[] {
  if (!existsSync(out)) return [];
  return readdirSync(out)
    .filter((d) => existsSync(join(out, d, 'aggregate-result.json')))
    .sort()
    .map((d) => ({ dir: d, data: JSON.parse(readFileSync(join(out, d, 'aggregate-result.json'), 'utf8')) as Aggregate }));
}

export function spent(out: string): number {
  return readAggregates(out).reduce((sum, a) => sum + (a.data.costUsd ?? 0), 0);
}

// The cost left under the cap, after the finished cases of `out`.
export function capLeft(out: string, cap: number): number {
  return Math.round((cap - spent(out)) * 100) / 100;
}

// The cost a new case may spend: what the cap leaves after the finished cases (`left`), the max cost held for each
// running case, and the max cost of each case that ended with no result, split over the free lanes. 0 stops the run.
export function caseBudget(left: number, held: number[], lost: number, lanes: number): number {
  const free = left - lost - held.reduce((a, b) => a + b, 0);
  return free <= MIN_LEFT ? 0 : free / Math.max(1, lanes - held.length);
}

// A free result folder for a case: `<case>`, else `<case>-2`, `<case>-3`… (a rerun keeps the earlier cost).
export function resultDir(out: string, name: string): string {
  if (!existsSync(join(out, name))) return name;
  let n = 2;
  while (existsSync(join(out, `${name}-${n}`))) n += 1;
  return `${name}-${n}`;
}

export function evalArgs(o: { name: string; tag: string; runs: number; model: string; maxCost: number; outputDir: string }): string[] {
  return [
    'plugin', 'eval', '.', '--tag', o.tag, '--case', o.name, '--runs', String(o.runs), '-j', String(Math.min(o.runs, 3)),
    '--ablation', 'none', '--threshold', '0.8', '--scaffold', '--allow-real-servers',
    '--allow-tools', 'Bash', 'Write', 'Edit', 'WebSearch', 'WebFetch', 'mcp__plugin_specstral-eval-tools_user__ask', 'mcp__plugin_specstral-eval-tools_user__reply',
    '--trust-plugin', '--no-publish', '--model', o.model, '--judge-model', JUDGE, '--keep-temp',
    '--max-cost-usd', o.maxCost.toFixed(2), '--output-dir', o.outputDir,
  ];
}

const r2 = (n: number): string => n.toFixed(2);

// One block per result folder: case, mean, run scores, failed graders and run errors, cost; then the sum.
export function summary(aggregates: { dir: string; data: Aggregate }[]): string {
  const lines: string[] = [];
  let sum = 0;
  for (const { dir, data } of aggregates) {
    sum += data.costUsd ?? 0;
    for (const c of data.cases) {
      const runs = c.arms.with;
      const scores = runs.map((r) => r2(r.score)).join(' ');
      lines.push(`${dir.padEnd(28)} mean ${r2(c.aggregates.score)}  runs [${scores}]  $${r2(data.costUsd ?? 0)}${data.partial ? '  PARTIAL' : ''}`);
      runs.forEach((r, i) => {
        for (const g of r.graders ?? []) if (g.scored !== false && !g.passed) lines.push(`    r${i + 1}: ${g.name}`);
        if (r.error) lines.push(`    r${i + 1}: error: ${String(typeof r.error === 'string' ? r.error : JSON.stringify(r.error)).slice(0, 100)}`);
      });
    }
  }
  // A rerun replaces the earlier result of its case: the count and "below 0.8" read the latest one.
  const latest = new Map<string, { at: string; score: number }>();
  for (const { data } of aggregates) {
    for (const c of data.cases) {
      const at = data.startedAt ?? '';
      const prev = latest.get(c.name);
      if (!prev || at >= prev.at) latest.set(c.name, { at, score: c.aggregates.score });
    }
  }
  const below = [...latest].filter(([, v]) => v.score < 0.8).map(([name]) => name).sort();
  lines.push(`cases ${latest.size}, below 0.8: ${below.length ? below.join(', ') : 'none'}, sum $${r2(sum)}`);
  return lines.join('\n');
}

// The kept run folders (`<tmp>/e-*`) of the runs at 1.00. Only folders directly under a temp root.
export function cleanTargets(aggregates: { data: Aggregate }[], tmpRoots: string[]): string[] {
  const roots = tmpRoots.map((r) => (existsSync(r) ? realpathSync(r) : resolve(r)));
  const out = new Set<string>();
  for (const { data } of aggregates) {
    for (const c of data.cases) {
      for (const r of c.arms.with) {
        if (r.score !== 1 || !r.tracePath) continue;
        const i = r.tracePath.lastIndexOf('/out/');
        if (i < 0) continue;
        const dir = r.tracePath.slice(0, i);
        if (!existsSync(dir)) continue;
        const real = realpathSync(dir);
        if (/^e-[A-Za-z0-9_-]+$/.test(basename(real)) && roots.includes(dirname(real))) out.add(real);
      }
    }
  }
  return [...out].sort();
}

// Adds each run of `out` whose kept trace still exists to the reach map; returns the count of runs added.
export function mapRuns(map: ReachMap, out: string, files: Set<string>): number {
  let added = 0;
  for (const { dir, data } of readAggregates(out)) {
    for (const c of data.cases) {
      c.arms.with.forEach((r, i) => {
        if (!r.tracePath || !existsSync(r.tracePath)) return;
        const reads = traceReads(readFileSync(r.tracePath, 'utf8'), files);
        // A run with no tool call (an infra error before the first one) records nothing.
        if (reads.files.length + reads.agents.length + reads.verbs.length === 0) return;
        addRun(map, c.name, { run: `${basename(out)}/${dir}#${i + 1}`, at: r.startedAt ?? data.startedAt ?? '', cost: r.costUsd ?? 0, secs: r.durationSeconds ?? 0, ...reads });
        added += 1;
      });
    }
  }
  return added;
}

// Adds the runs of `out` to the reach map, and prints the count and the commit that takes the changed map.
function updateMap(out: string): void {
  const path = join(ROOT, MAP_FILE);
  const map = readMap(path);
  const added = mapRuns(map, out, pluginFiles(ROOT));
  pruneMap(map, loadCases(join(ROOT, 'evals')).map((c) => c.name));
  writeMap(path, map);
  console.log(`reach map: ${added} runs added`);
  console.log(MAP_COMMIT_RULE);
}

// The reached cases, longest recorded run first (a case with no recorded run first of all), with the rules and the
// mean cost and duration of its recorded runs.
export function reachPlan(reached: Map<string, string[]>, map: ReachMap): { name: string; why: string[]; cost: number | undefined; secs: number | undefined }[] {
  const mean = (xs: number[]): number | undefined => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : undefined);
  return [...reached]
    .map(([name, why]) => {
      const runs = map.cases[name] ?? [];
      return { name, why, cost: mean(runs.map((r) => r.cost)), secs: mean(runs.map((r) => r.secs)) };
    })
    .sort((a, b) => (b.secs ?? Infinity) - (a.secs ?? Infinity) || a.name.localeCompare(b.name));
}

// A reach run (.specstral/architecture/eval-reach.md): the cases to run, in plan order, and the lines that the
// driver prints. With the tag `smoke`, the heavy cases that only broad rules reach are left out and named in a
// `skipped heavy` line with their recorded cost; `core` adds the core cases.
export function reachRun(input: ReachInput, o: { base: string; tag: string; runs: number; core: boolean }): { cases: string[]; lines: string[] } {
  const full = reach(input);
  const reached = o.tag === 'smoke' ? reach({ ...input, smoke: true }) : full;
  const skipped = reachPlan(new Map([...full].filter(([name]) => !reached.has(name))), input.map);
  if (o.core) for (const c of input.cases) if (c.tags.includes('core')) reached.set(c.name, [...(reached.get(c.name) ?? []), '--core']);
  const plan = reachPlan(reached, input.map);
  const cost = (ps: { cost: number | undefined }[]): string => r2(ps.reduce((a, p) => a + (p.cost ?? 0), 0) * o.runs);
  const lines = plan.map((p) => `${p.name.padEnd(34)} ${p.cost === undefined ? '    ?' : `$${r2(p.cost)}`}  ${p.why.join('; ')}`);
  const unknown = (ps: { cost: number | undefined }[]): string => {
    const n = ps.filter((p) => p.cost === undefined).length;
    return n ? `, ${n} with no recorded cost` : '';
  };
  lines.push(`reach: ${plan.length} cases since ${o.base}, recorded cost $${cost(plan)} for ${o.runs} run(s)${unknown(plan)}`);
  if (skipped.length > 0) lines.push(`skipped heavy: ${skipped.length} cases, recorded cost $${cost(skipped)} for ${o.runs} run(s)${unknown(skipped)}: ${skipped.map((p) => p.name).sort().join(', ')}`);
  return { cases: plan.map((p) => p.name), lines };
}

function chmodTree(path: string): void {
  try { chmodSync(path, 0o700); } catch { return; }
  if (!statSync(path).isDirectory()) return;
  for (const e of readdirSync(path, { withFileTypes: true })) {
    if (e.isSymbolicLink()) continue;
    if (e.isDirectory()) chmodTree(join(path, e.name));
    else try { chmodSync(join(path, e.name), 0o600); } catch { /* removed below anyway */ }
  }
}

export function clean(targets: string[]): void {
  for (const t of targets) {
    chmodTree(t);
    rmSync(t, { recursive: true, force: true });
  }
}

// Each case writes its prompt cache at the 5-minute TTL: no gap between two calls of an eval session
// reaches 5 minutes, and a 1-hour write costs more (B-113). `claude plugin eval` passes the
// CLAUDE_CODE_* variables and those of AGENT_MODELS to its sessions.
// CLAUDE_CODE_FORWARD_SUBAGENT_TEXT: without it, the trace holds no call of the agents that an agent starts, and the
// graders on these calls, the canary ones too, pass blind.
// CLAUDE_AUTO_BACKGROUND_TASKS: a session that starts the driver can have it. It moves each agent to the background
// after 2 minutes, which is not the default.
function runCase(name: string, args: string[], log: string): Promise<number> {
  return new Promise((done) => {
    const fd = openSync(log, 'w');
    // A setting of CASE_ENV that the caller has set must not reach the other cases: undefined leaves it out.
    const unset = Object.fromEntries(['CLAUDE_AUTO_BACKGROUND_TASKS', ...Object.values(CASE_ENV).flatMap(Object.keys)].map((key) => [key, undefined]));
    const env = { ...process.env, ...unset, ...CASE_ENV[name], ...AGENT_MODELS, CLAUDE_CODE_PROMPT_CACHE_TTL: '5m', CLAUDE_CODE_FORWARD_SUBAGENT_TEXT: '1', PATH: `${join(ROOT, 'scripts/eval-tools/bin')}:${join(ROOT, 'plugin/bin')}:${process.env.PATH ?? ''}` };
    const child = spawn('claude', args, { cwd: ROOT, env, stdio: ['ignore', fd, fd] });
    child.on('close', (code) => { closeSync(fd); done(code ?? 1); });
    child.on('error', () => { closeSync(fd); done(127); });
  });
}

// The path with its symbolic links followed and its letter case as on disk. The part that does not exist yet stays as given.
function diskPath(path: string): string {
  return existsSync(path) ? realpathSync.native(path) : join(diskPath(dirname(path)), basename(path));
}

async function drive(o: { out: string; cap: number; runs: number; lanes: number; tag: string; model: string; cases: string[] }): Promise<number> {
  mkdirSync(join(o.out, 'logs'), { recursive: true });
  const queue = [...o.cases];
  const time = (): string => new Date().toTimeString().slice(0, 8);
  let status = 0;
  // The max cost of each running case is held back, and a case that ends with no result counts at its max,
  // so the running cases and the finished ones together stay under the cap.
  const held = new Map<string, number>();
  let lost = 0;
  const lane = async (): Promise<void> => {
    for (let name = queue.shift(); name !== undefined; name = queue.shift()) {
      const maxCost = caseBudget(capLeft(o.out, o.cap), [...held.values()], lost, o.lanes);
      if (maxCost === 0) {
        console.log(`${time()} cap: stop before ${name}`);
        queue.length = 0;
        status = 3;
        return;
      }
      const dir = resultDir(o.out, name);
      held.set(dir, maxCost);
      mkdirSync(join(o.out, dir), { recursive: true });
      const log = join(o.out, 'logs', `${dir}.log`);
      console.log(`${time()} start ${dir} (max $${r2(maxCost)})`);
      const code = await runCase(name, evalArgs({ name, tag: o.tag, runs: o.runs, model: o.model, maxCost, outputDir: join(o.out, dir) }), log);
      held.delete(dir);
      if (readFileSync(log, 'utf8').includes('No eval cases found')) {
        console.log(`${time()} error: no eval case ${name} (tag ${o.tag})`);
        status = 4;
        continue;
      }
      if (!existsSync(join(o.out, dir, 'aggregate-result.json'))) lost += maxCost;
      console.log(`${time()} end ${dir} exit ${code}`);
      if (code !== 0 && status === 0) status = 1;
    }
  };
  await Promise.all(Array.from({ length: o.lanes }, lane));
  console.log(summary(readAggregates(o.out)));
  updateMap(o.out);
  return status;
}

if (import.meta.main) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      out: { type: 'string' },
      cap: { type: 'string' },
      runs: { type: 'string', default: '3' },
      lanes: { type: 'string', default: '3' },
      tag: { type: 'string', default: 'full' },
      model: { type: 'string', default: MODEL },
      summary: { type: 'boolean', default: false },
      clean: { type: 'boolean', default: false },
      map: { type: 'boolean', default: false },
      reach: { type: 'string' },
      core: { type: 'boolean', default: false },
      'dry-run': { type: 'boolean', default: false },
    },
  });
  const fail = (msg: string): never => { console.error(msg); process.exit(2); };
  if (!values.out) fail('usage: node scripts/eval-suite.ts --out eval-results/<run> (--cap <usd> [--runs n] [--lanes n] [--tag t] [--reach <base> [--core] [--dry-run] | case…] | --summary | --clean | --map)');
  const out = resolve(ROOT, values.out!);
  if (values.summary) {
    console.log(summary(readAggregates(out)));
  } else if (values.map) {
    updateMap(out);
  } else if (values.clean) {
    updateMap(out);
    const targets = cleanTargets(readAggregates(out), [tmpdir(), '/tmp']);
    clean(targets);
    console.log(`removed ${targets.length} kept run folders`);
  } else {
    const cap = Number(values.cap);
    const runs = Number(values.runs);
    const lanes = Number(values.lanes);
    let cases: string[] = [];
    // A dry run lists the reached cases only: without --reach it would run cases (B-089).
    if (values['dry-run'] && values.reach === undefined) fail('--dry-run needs --reach <base>');
    if (values.reach !== undefined) {
      if (positionals.length > 0) fail('--reach takes no case names');
      let run: { cases: string[]; lines: string[] } = { cases: [], lines: [] };
      try { run = reachRun(loadInputs(ROOT, values.reach), { base: values.reach, tag: values.tag!, runs, core: values.core! }); } catch (e) { fail((e as Error).message); }
      for (const l of run.lines) console.log(l);
      if (values['dry-run'] || run.cases.length === 0) process.exit(0);
      cases = run.cases;
    } else {
      try { cases = listCases(join(ROOT, 'evals'), positionals); } catch (e) { fail((e as Error).message); }
    }
    if (!(cap > 0) || !(runs >= 1) || !(lanes >= 1)) fail('--cap, --runs, and --lanes take positive numbers');
    if (`${diskPath(out)}/`.startsWith(`${diskPath(join(ROOT, 'evals'))}/`)) fail('--out is in evals/: claude plugin eval starts no case when that folder holds more than 20,000 entries. Next: use --out eval-results/<run>');
    process.exit(await drive({ out, cap, runs, lanes, tag: values.tag!, model: values.model!, cases }));
  }
}
