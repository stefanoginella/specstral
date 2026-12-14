// Project-file reads of an eval result folder (M-034 D-05): per command, each project file (`.specstral/**`,
// `AGENTS.md`) that the session and its agents read in the kept traces, its read count, and its size in tokens
// (characters ÷ 4) at this repo's own file of the same path.
//
//   node scripts/eval-project-reads.ts evals/results/<run>
//
// The command of a case: the `/specstral:<command>` of its prompt in aggregate-result.json, else the first word of
// its folder name. Run it before `eval-suite.ts --clean`, which deletes the kept traces of the runs at 1.00.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { ROOT } from './build.ts';
import { chars } from '../src/caps.ts';

// The shell commands whose file arguments are reads.
const READ_VERBS = new Set(['cat', 'head', 'tail', 'sed', 'awk', 'grep', 'egrep', 'rg', 'nl', 'less', 'more', 'bat']);

// A project file as a path relative to the project folder, or undefined: `AGENTS.md` at the project root, or a
// file under `.specstral/` (its last part holds a dot, no glob).
export function projectFile(path: string, cwd: string): string | undefined {
  const strip = (p: string): string => p.replace(/^\/private(?=\/)/, '');
  let p = path.replace(/^["']|["',;:)]+$/g, '');
  if (p.startsWith('/')) {
    const root = `${strip(cwd)}/`;
    p = strip(p);
    if (!p.startsWith(root)) return undefined;
    p = p.slice(root.length);
  }
  p = posix.normalize(p);
  if (/[*?[\]{}$<>]/.test(p)) return undefined;
  if (p === 'AGENTS.md') return p;
  return p.startsWith('.specstral/') && /\.[^/]+$/.test(p.split('/').pop() ?? '') ? p : undefined;
}

// The files that one shell command reads with a read verb; the bodies of here-documents and redirect targets are
// no reads.
export function shellReads(command: string, cwd: string): string[] {
  const text = command.replace(/<<-?\s*(['"]?)(\w+)\1[^\n]*\n[\s\S]*?\n\s*\2(?=\n|$)/g, '');
  const out: string[] = [];
  for (const segment of text.split(/&&|\|\||[;|\n]/)) {
    const words = segment.trim().replace(/^[({]\s*/, '').split(/\s+/).filter(Boolean);
    while (words.length > 0 && /^[A-Za-z_][A-Za-z0-9_]*=/.test(words[0]!)) words.shift();
    if (!READ_VERBS.has(posix.basename(words[0] ?? ''))) continue;
    for (let i = 1; i < words.length; i += 1) {
      if (/^\d*>>?$|^<$/.test(words[i - 1]!) || /^\d*[<>]/.test(words[i]!)) continue;
      const file = projectFile(words[i]!, cwd);
      if (file) out.push(file);
    }
  }
  return out;
}

// Each project-file read of one trace, one entry per tool call and file: the Read tool, the Grep tool on a file,
// and the read verbs of a Bash command. Subagent calls are in the same trace.
export function traceProjectReads(trace: string): string[] {
  let cwd = '';
  const reads: string[] = [];
  for (const line of trace.split('\n')) {
    if (!cwd && line.includes('"init"')) {
      try {
        const msg = JSON.parse(line) as { type?: string; cwd?: string };
        if (msg.type === 'system' && typeof msg.cwd === 'string') cwd = msg.cwd;
      } catch { /* not JSON */ }
      continue;
    }
    if (!line.includes('"tool_use"')) continue;
    let msg: { type?: string; message?: { content?: unknown } };
    try { msg = JSON.parse(line); } catch { continue; }
    if (msg.type !== 'assistant' || !Array.isArray(msg.message?.content)) continue;
    for (const block of msg.message.content as { type?: string; name?: string; input?: Record<string, unknown> }[]) {
      if (block.type !== 'tool_use' || !block.input) continue;
      const input = block.input;
      const files: string[] = [];
      if (block.name === 'Read' && typeof input.file_path === 'string') files.push(...[projectFile(input.file_path, cwd)].flatMap((f) => (f ? [f] : [])));
      if (block.name === 'Grep' && typeof input.path === 'string') files.push(...[projectFile(input.path, cwd)].flatMap((f) => (f ? [f] : [])));
      if (block.name === 'Bash' && typeof input.command === 'string') files.push(...shellReads(input.command, cwd));
      reads.push(...new Set(files));
    }
  }
  return reads;
}

interface Aggregate { cases?: { name?: string; promptMarkdown?: string; arms?: { with?: { tracePath?: string | null }[] } }[] }

export interface CommandReads { command: string; traces: number; files: Map<string, number> }

// The reads of each command in the kept traces of a result folder, by command name.
export function folderReads(folder: string): CommandReads[] {
  const byCommand = new Map<string, CommandReads>();
  const dirs = existsSync(folder) ? readdirSync(folder).filter((d) => existsSync(join(folder, d, 'aggregate-result.json'))).sort() : [];
  for (const dir of dirs) {
    const data = JSON.parse(readFileSync(join(folder, dir, 'aggregate-result.json'), 'utf8')) as Aggregate;
    for (const c of data.cases ?? []) {
      const command = /\/specstral:([a-z-]+)/.exec(c.promptMarkdown ?? '')?.[1] ?? (c.name ?? dir).split('-')[0]!;
      for (const run of c.arms?.with ?? []) {
        if (!run.tracePath || !existsSync(run.tracePath)) continue;
        const entry = byCommand.get(command) ?? { command, traces: 0, files: new Map<string, number>() };
        entry.traces += 1;
        for (const file of traceProjectReads(readFileSync(run.tracePath, 'utf8'))) entry.files.set(file, (entry.files.get(file) ?? 0) + 1);
        byCommand.set(command, entry);
      }
    }
  }
  return [...byCommand.values()].sort((a, b) => a.command.localeCompare(b.command));
}

// The size in tokens of this repo's file at a project path, or undefined when it has none.
export function repoTokens(root: string, file: string): number | undefined {
  const path = join(root, file);
  return existsSync(path) ? Math.ceil(chars(readFileSync(path, 'utf8')) / 4) : undefined;
}

// The table: per command its trace count and read tokens (the reads × the size of each file that this repo has),
// then a row per file, the most read first.
export function readsTable(commands: CommandReads[], root: string): string {
  const lines: string[] = [];
  for (const c of commands) {
    const rows = [...c.files].map(([file, reads]) => ({ file, reads, tokens: repoTokens(root, file) }));
    rows.sort((a, b) => b.reads - a.reads || a.file.localeCompare(b.file));
    const total = rows.reduce((sum, r) => sum + r.reads * (r.tokens ?? 0), 0);
    lines.push(`${c.command}: ${c.traces} traces, ${total} read tok`);
    lines.push(`  ${'reads'.padStart(5)}  ${'tok'.padStart(6)}  file`);
    for (const r of rows) lines.push(`  ${String(r.reads).padStart(5)}  ${(r.tokens === undefined ? '-' : String(r.tokens)).padStart(6)}  ${r.file}`);
  }
  return lines.join('\n');
}

if (import.meta.main) {
  const folder = process.argv[2];
  if (!folder) {
    console.error('project reads: no result folder. Next: node scripts/eval-project-reads.ts evals/results/<run>');
    process.exit(1);
  }
  const commands = folderReads(folder);
  if (commands.length === 0) {
    console.error(`project reads: ${folder} has no kept traces. Next: run it on a result folder before eval-suite.ts --clean.`);
    process.exit(1);
  }
  console.log(readsTable(commands, ROOT));
}
