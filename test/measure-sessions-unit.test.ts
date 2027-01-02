import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT, tempDir, write } from './helpers.ts';

// A quick takes free text, so its text can start with the ID of another unit. The session measure filed such a quick
// under that unit, with the rigor unknown (M-047 F-01).

const UNIT_FILE = '---\nid: Q-004\ntitle: cart total\nrigor: lean\nstatus: defined\n---\n';

// The report of one compacted quick session with an agent, which runs the given shell commands.
function quickReport(args: string, ...commands: string[]): string {
  const user = (content: unknown) => ({ type: 'user', message: { role: 'user', content } });
  const call = (id: string, name: string, input: object) => ({
    type: 'assistant',
    message: { id: `msg_${id}`, model: 'claude-opus-5-6', role: 'assistant', content: [{ type: 'tool_use', id, name, input }], usage: { input_tokens: 500 } },
  });
  const result = (id: string, content: string) => user([{ type: 'tool_result', tool_use_id: id, content }]);
  const lines = [
    user(`<command-message>specstral:quick</command-message>\n<command-name>/specstral:quick</command-name>\n<command-args>${args}</command-args>`),
    ...commands.flatMap((command, i) => [call(`toolu_set_${i}`, 'Bash', { command }), result(`toolu_set_${i}`, 'Done.')]),
    call('toolu_cat', 'Bash', { command: 'cat quick.md' }),
    result('toolu_cat', UNIT_FILE),
    call('toolu_agent', 'Agent', { prompt: 'Fix the cart.' }),
    { type: 'system', subtype: 'compact_boundary' },
  ];
  const config = tempDir();
  write(config, 'projects/-home-casey-shop/session.jsonl', lines.map((line) => JSON.stringify(line)).join('\n'));
  // HOME is the temp folder too, so the script can never reach the real sessions.
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(ROOT, 'scripts/measure-sessions.ts')], { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: config, HOME: config } });
  assert.equal(status, 0, stderr);
  return stdout;
}

function isLeanQuick(out: string): void {
  assert.match(out, /^ *project 1, Q-004: 1 session, 1 compaction$/m);
  assert.doesNotMatch(out, /M-001/);
  assert.match(out, /^ *lean, claude-opus-5-6: 1 session,/m);
}

test('a quick whose text starts with the ID of a milestone counts for its own unit (M-047 F-01)', () => {
  isLeanQuick(quickReport('M-001 shows a wrong total', 'specstral set Q-004 defined --approve'));
});

test('a quick that first sets a milestone counts for its own unit (M-047 F-01)', () => {
  isLeanQuick(quickReport('Fix the total', 'specstral set M-001 building', 'specstral set Q-004 defined --approve'));
});
