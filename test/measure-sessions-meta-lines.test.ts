import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT, tempDir, write } from './helpers.ts';

// Claude Code marks the messages of agents with isMeta, like the lines that it adds itself. The session measure
// dropped them all, so most agent returns were missing (M-047, a failed check on real sessions).

const user = (content: unknown, more: object = {}) => ({ type: 'user', message: { role: 'user', content }, ...more });
const meta = (content: unknown, more: object = {}) => user(content, { isMeta: true, ...more });
const command = (name: string) => `<command-message>specstral:${name}</command-message>\n<command-name>/specstral:${name}</command-name>`;

// A build session that starts the agent a1 with a launch result of 200 characters, and then holds the given lines.
function buildReport(...lines: object[]): string {
  const start = [
    user(command('build')),
    {
      type: 'assistant',
      message: { id: 'msg_1', model: 'claude-opus-5-6', role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_1', name: 'Agent', input: { prompt: 'Review the cart.' } }], usage: { input_tokens: 500 } },
    },
    user([{ type: 'tool_result', tool_use_id: 'toolu_1', content: 'Launched.'.padEnd(200, '.') }], { toolUseResult: { status: 'async_launched', agentId: 'a1' } }),
  ];
  const config = tempDir();
  write(config, 'projects/-home-casey-shop/session.jsonl', [...start, ...lines].map((line) => JSON.stringify(line)).join('\n'));
  // HOME is the temp folder too, so the script can never reach the real sessions.
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(ROOT, 'scripts/measure-sessions.ts')], { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: config, HOME: config } });
  assert.equal(status, 0, stderr);
  return stdout;
}

function peer(text: string, frame: number): object {
  const origin = { kind: 'peer', from: 'a1', handback: true, handbackReportText: text, handbackToolUseId: 'toolu_return' };
  return meta('Message from a1: '.padEnd(frame, '.') + text, { origin });
}

test('an agent return in a line with isMeta counts, with its frame', () => {
  const out = buildReport(peer('No findings.'.padEnd(8000, '.'), 300));
  assert.match(out, /agent returns ~2000\b/);
  // The launch result and the frame: 200 + 300.
  assert.match(out, /start and end messages ~125\b/);
});

test('a task notification of an agent in a line with isMeta counts, with its result', () => {
  const result = 'One finding.'.padEnd(4000, '.');
  const text = `<task-notification>\n<task-id>a1</task-id>\n<result>${result}</result>\n</task-notification>`;
  const out = buildReport(meta(text, { origin: { kind: 'task-notification' } }));
  assert.match(out, /agent returns ~1000\b/);
  assert.match(out, new RegExp(`start and end messages ~${Math.ceil((200 + text.length - result.length) / 4)}\\b`));
});

test('a notification that an agent still waits for its background work is no return, and counts each time (M-047 F-09)', () => {
  const waiting = 'This agent has not reported yet: it is waiting on its own background work and will deliver its report through SubagentHandback when that finishes.';
  const text = `<task-notification>\n<task-id>a1</task-id>\n<result>${waiting}</result>\n</task-notification>`;
  const line = (uuid: string) => meta(text, { uuid, origin: { kind: 'task-notification' } });
  // The third line is a copy of the second one.
  const out = buildReport(line('line-1'), line('line-2'), line('line-2'), peer('No findings.'.padEnd(400, '.'), 200));
  assert.match(out, /agent returns ~100\b/);
  assert.match(out, new RegExp(`start and end messages ~${Math.ceil((200 + 2 * text.length + 200) / 4)}\\b`));
});

test('other lines with isMeta do not count, and a command tag in one does not end the session', () => {
  const out = buildReport(
    meta([{ type: 'text', text: 'Base directory for this skill: /home/casey/tools/plugin/skills/build\n\n# build' }]),
    meta('<system-reminder>The cart changed.</system-reminder>'),
    meta('Caveat: the messages below come from local commands.'),
    meta(command('quick')),
    peer('No findings.'.padEnd(400, '.'), 200),
  );
  assert.match(out, /agent returns ~100\b/);
  assert.match(out, /start and end messages ~100\b/);
});
