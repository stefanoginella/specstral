import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { folderReads, readsTable } from '../scripts/eval-project-reads.ts';
import { ROOT, tempDir, write } from './helpers.ts';

const SCRIPT = join(ROOT, 'scripts/eval-project-reads.ts');

function toolUse(name: string, input: Record<string, unknown>, parent: string | null = null): string {
  return JSON.stringify({ type: 'assistant', parent_tool_use_id: parent, message: { content: [{ type: 'tool_use', name, input }] } });
}

// A result folder with one case of the command, and one kept trace of the given lines whose project is at `cwd`.
function resultFolder(command: string, lines: string[], cwd: string): string {
  const out = tempDir('specstral-reads-');
  const trace = join(tempDir('specstral-trace-'), 'out', 'trace.jsonl');
  write(trace.slice(0, trace.lastIndexOf('/')), 'trace.jsonl', [JSON.stringify({ type: 'system', subtype: 'init', cwd }), ...lines].join('\n'));
  write(out, `${command}-case/aggregate-result.json`, JSON.stringify({ cases: [{ name: `${command}-case`, promptMarkdown: `/specstral:${command} M-001`, arms: { with: [{ score: 1, tracePath: trace }] } }] }));
  return out;
}

test('M-034.AC-06: the reads of the session and its agents count per command and file, with the size of this repo\'s file', () => {
  const cwd = '/private/tmp/e-abc/home/cwd';
  const out = resultFolder('build', [
    toolUse('Read', { file_path: '/tmp/e-abc/home/cwd/.specstral/constitution.md' }),
    toolUse('Read', { file_path: `${cwd}/src/cli.ts` }),
    toolUse('Read', { file_path: '/Volumes/x/plugin/references/start.md' }),
    toolUse('Bash', { command: 'cat .specstral/constitution.md AGENTS.md && git diff -- .specstral/testing.md; sed -n 1,5p ./.specstral/unit/spec.md' }, 'toolu_1'),
    toolUse('Bash', { command: "cat > .specstral/.local/tmp/x.md <<'EOF'\ncat .specstral/testing.md\nEOF\necho x > AGENTS.md" }),
    toolUse('Write', { file_path: `${cwd}/.specstral/roadmap.md`, content: 'x' }),
  ], cwd);
  const reads = folderReads(out);
  assert.deepEqual(reads.map((c) => ({ ...c, files: Object.fromEntries(c.files) })), [
    { command: 'build', traces: 1, files: { '.specstral/constitution.md': 2, 'AGENTS.md': 1, '.specstral/unit/spec.md': 1 } },
  ]);
  const size = (file: string): string => String(Math.ceil([...readFileSync(join(ROOT, file), 'utf8')].length / 4));
  const table = readsTable(reads, ROOT).split('\n');
  assert.match(table[0] ?? '', /^build: 1 traces, \d+ read tok$/);
  assert.deepEqual(table.slice(2).map((l) => l.trim().split(/\s+/)), [
    ['2', size('.specstral/constitution.md'), '.specstral/constitution.md'],
    ['1', '-', '.specstral/unit/spec.md'],
    ['1', size('AGENTS.md'), 'AGENTS.md'],
  ]);
});

test('M-034.AC-06: a folder without kept traces gets a message that names the folder', () => {
  const out = resultFolder('plan', [], '/tmp/e-x/home/cwd');
  write(out, 'gone/aggregate-result.json', JSON.stringify({ cases: [{ name: 'gone', promptMarkdown: '/specstral:plan', arms: { with: [{ score: 1, tracePath: '/nonexistent/out/trace.jsonl' }] } }] }));
  const empty = tempDir('specstral-reads-empty-');
  write(empty, 'gone/aggregate-result.json', JSON.stringify({ cases: [{ name: 'gone', promptMarkdown: '/specstral:plan', arms: { with: [{ score: 1, tracePath: '/nonexistent/out/trace.jsonl' }] } }] }));
  const result = spawnSync(process.execPath, [SCRIPT, empty], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, new RegExp(`${empty.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} has no kept traces`));
  const ok = spawnSync(process.execPath, [SCRIPT, out], { encoding: 'utf8' });
  assert.equal(ok.status, 0);
  assert.match(ok.stdout, /^plan: 1 traces, 0 read tok$/m);
});
