import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, literal, tempDir, write } from './helpers.ts';
import type { RunResult } from './helpers.ts';

// scripts/measure-sessions.ts (M-047): how large the saved Claude Code sessions of build, quick, and
// uat get, and what fills them. The script runs as a child process on invented session files. The tests
// read the numbers next to the names of the report, whatever the spacing and punctuation.

const SCRIPT = join(ROOT, 'scripts/measure-sessions.ts');
const OPUS = 'claude-opus-5-6';
const SONNET = 'claude-sonnet-5-6';
// The result of a notification whose return came as a peer message.
const pointer = (id: string) => `This agent's report was delivered to you as a message from "${id}" (its SubagentHandback call). Read it there; it is not repeated here.`;

// Pads a text to exactly n characters.
function fit(text: string, n: number): string {
  assert.ok(text.length <= n, `the fixture text is longer than ${n}: ${text}`);
  return text.padEnd(n, '.');
}

// A task notification of size characters, without the length of its result.
function notification(id: string, size: number, result?: string): string {
  const form = (pad: string) => `<task-notification>\n<task-id>${id}</task-id>\n<status>completed</status>\n<summary>${pad}</summary>\n${result === undefined ? '' : `<result>${result}</result>\n`}</task-notification>`;
  const pad = size + (result?.length ?? 0) - form('').length;
  assert.ok(pad >= 0, `the notification does not fit in ${size} characters`);
  return form('.'.repeat(pad));
}

const frontmatter = (id: string, rigor: string) => `---\nid: ${id}\ntitle: cart\ntype: feature\nrigor: ${rigor}\nstatus: building\n---\n\n## Goal\n\nThe cart shows a total.\n`;
const numbered = (text: string) => text.split('\n').map((line, i) => `${i + 1}\t${line}`).join('\n');
const unitFile = (id: string) => `/home/casey/shop/.specstral/${id.startsWith('Q') ? `quick/${id}-cart.md` : `initiatives/I-001-shop/milestones/${id}-cart/spec.md`}`;

interface Options {
  // null: a local plugin folder, so the skill path holds no version.
  version?: string | null;
  model?: string;
}

interface Agent {
  context?: number;
  brief?: string;
  launch?: number;
  // The return of a foreground agent: its tool result.
  result?: string;
}

interface Peer {
  frame?: number;
  // The number of the return of this agent; the same number is a copy.
  n?: number;
  as?: 'user' | 'attachment';
}

// One saved session. Each method adds the lines of one event.
class Session {
  private readonly lines: string[] = [];
  private readonly version: string | null;
  private readonly model: string;
  private last = 0;

  constructor(command: string, args?: string, options: Options = {}) {
    this.version = options.version === undefined ? '0.31.0' : options.version;
    this.model = options.model ?? OPUS;
    this.command(command, args);
  }

  raw(line: string): this {
    this.lines.push(line);
    return this;
  }

  line(value: Record<string, unknown>): this {
    this.last += 1;
    const timestamp = new Date(Date.UTC(2026, 11, 1, 10, 0, this.last)).toISOString();
    return this.raw(JSON.stringify({ uuid: `line-${this.last}`, timestamp, isSidechain: false, cwd: '/home/casey/shop', ...value }));
  }

  user(content: unknown, more: Record<string, unknown> = {}): this {
    return this.line({ type: 'user', message: { role: 'user', content }, ...more });
  }

  attachment(attachment: Record<string, unknown>, rendered?: string): this {
    return this.line({ type: 'attachment', attachment, ...(rendered === undefined ? {} : { rendered: [{ content: rendered }] }) });
  }

  // A Specstral command with its skill text. nameFirst: the tag order of some versions.
  command(name: string, args?: string, nameFirst = false): this {
    const tags = [`<command-message>specstral:${name}</command-message>`, `<command-name>/specstral:${name}</command-name>`];
    if (nameFirst) tags.reverse();
    if (args !== undefined) tags.push(`<command-args>${args}</command-args>`);
    this.user(tags.join('\n'), { origin: { kind: 'human' } });
    const plugin = this.version === null ? '/home/casey/tools/plugin' : `/home/casey/.claude/plugins/cache/specstral/specstral/${this.version}`;
    return this.user([{ type: 'text', text: `Base directory for this skill: ${plugin}/skills/${name}\n\n# ${name}` }], { isMeta: true });
  }

  // One request: one line per block, each with the same message ID and usage.
  request(context: number, options: { model?: string; blocks?: object[]; more?: Record<string, unknown> } = {}): this {
    const { model = this.model, blocks = [{ type: 'text', text: 'Working on the cart.' }], more = {} } = options;
    const id = `msg_${this.last + 1}`;
    const cached = Math.min(context, 700);
    const input = Math.min(context - cached, 2);
    const usage = { input_tokens: input, cache_creation_input_tokens: cached, cache_read_input_tokens: context - cached - input, output_tokens: 2722 };
    for (const block of blocks) this.line({ type: 'assistant', message: { id, model, role: 'assistant', content: [block], usage }, ...more });
    return this;
  }

  // A small request that calls a tool, and the tool's result.
  tool(name: string, input: object, result: string): this {
    const id = `toolu_${this.last + 1}`;
    return this.request(1000, { blocks: [{ type: 'tool_use', id, name, input }] }).user([{ type: 'tool_result', tool_use_id: id, content: result }]);
  }

  agent(id: string, { context = 1000, brief = 'Review the cart.', launch = 200, result }: Agent = {}): this {
    const call = `toolu_${id}`;
    this.request(context, { blocks: [{ type: 'tool_use', id: call, name: 'Agent', input: { description: 'Review', subagent_type: 'specstral:reviewer', model: 'opus', prompt: brief } }] });
    const content = [{ type: 'text', text: result ?? fit('Async agent launched successfully. ', launch) }];
    const toolUseResult = result === undefined ? { isAsync: true, status: 'async_launched', agentId: id, prompt: brief } : { status: 'completed', agentId: id, prompt: brief, content };
    return this.user([{ type: 'tool_result', tool_use_id: call, content }], { toolUseResult });
  }

  send(to: string, message: string): this {
    return this.tool('SendMessage', { to, message }, 'Message sent.');
  }

  // Today's return: a peer message, a frame of the given size around the return.
  peer(id: string, text: string, { frame = 200, n = 1, as = 'user' }: Peer = {}): this {
    const content = `${fit(`Message from the agent ${id}: `, frame - 5)}\n\n  ${text}\n`;
    const origin = { kind: 'peer', from: id, senderTaskId: id, body: text, handback: true, handbackReportText: text, name: 'specstral:reviewer', handbackToolUseId: `toolu_${id}_return_${n}` };
    return as === 'user' ? this.user(content, { origin }) : this.attachment({ type: 'queued_command', prompt: content, commandMode: 'prompt', origin }, content);
  }

  // With no result, the notification only points to the peer message, and size is its whole length.
  notify(id: string, size = 400, result?: string): this {
    const text = result === undefined ? notification(id, size - pointer(id).length, pointer(id)) : notification(id, size, result);
    return this.user(text, { origin: { kind: 'task-notification' } });
  }

  compact(): this {
    return this.line({ type: 'system', subtype: 'compact_boundary', compactMetadata: { trigger: 'auto', preTokens: 180000, postTokens: 20000 } });
  }

  text(): string {
    return this.lines.join('\n') + '\n';
  }
}

// A counted session with the given largest context.
const sized = (command: string, args: string, largest: number, options: Options = {}) => new Session(command, args, options).request(500).agent('a1').request(largest).request(800);

// A Claude config folder with the sessions of each project.
function saved(projects: Record<string, (Session | string)[]>): string {
  const config = tempDir();
  let n = 0;
  for (const [project, sessions] of Object.entries(projects)) {
    for (const session of sessions) {
      n += 1;
      write(config, `projects/${project}/${uuid(n)}.jsonl`, typeof session === 'string' ? session : session.text());
    }
  }
  return config;
}

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

// HOME is the temp folder too, so the script can never reach the real sessions.
function measure(config: string, ...args: string[]): RunResult {
  const { status, stdout, stderr } = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: config, HOME: config } });
  return { status, stdout, stderr };
}

function report(config: string, ...args: string[]): string {
  const result = measure(config, ...args);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

function noCrash(result: RunResult): void {
  assert.doesNotMatch(result.stdout + result.stderr, /node:internal|^\s+at |\bE[A-Z]{4,}\b|SyntaxError|TypeError/m);
}

type Command = 'build' | 'quick' | 'uat';

// The text of one command, and below it the text of each pair of rigor and model.
function section(out: string, command: Command): { total: string; pairs: Map<string, string> } {
  const lines = out.split('\n');
  const start = lines.findIndex((line) => new RegExp(`^\\W*${command}\\b`).test(line));
  assert.notEqual(start, -1, `the report does not show ${command}:\n${out}`);
  const length = lines.slice(start + 1).findIndex((line) => /^\W*(?:build|quick|uat|compactions|skipped)\b/i.test(line));
  let total = '';
  const pairs = new Map<string, string>();
  let current: string | undefined;
  for (const line of lines.slice(start, length < 0 ? undefined : start + 1 + length)) {
    const pair = /^\W*(lean|strict|unknown)\W+([\w.-]+)/.exec(line);
    if (pair) {
      current = `${pair[1]} ${pair[2]}`;
      assert.ok(!pairs.has(current), `two groups for ${current}:\n${out}`);
    }
    if (current === undefined) total += `${line}\n`;
    else pairs.set(current, `${pairs.get(current) ?? ''}${line}\n`);
  }
  return { total, pairs };
}

function found(text: string, pattern: RegExp): string[] {
  const match = pattern.exec(text);
  assert.ok(match, `no ${pattern} in:\n${text}`);
  return match.slice(1);
}

const sessions = (text: string) => Number(found(text, /\b(\d+)\s+sessions?\b/)[0]);
const largest = (text: string) => Number(found(text, /median largest context\D*(\d+)/i)[0]);
const leftOut = (text: string) => Number(found(text, /left out\D*(\d+)/i)[0]);
const size = (text: string) => ({ sessions: sessions(text), largest: largest(text) });
const pairSizes = (out: string, command: Command) => Object.fromEntries([...section(out, command).pairs].map(([pair, text]) => [pair, size(text)]));

// The five parts of a group, each number with its estimate mark.
function parts(text: string): Record<'start' | 'reading' | 'returns' | 'briefs' | 'messages', string> {
  const part = (name: string) => found(text, new RegExp(`${name}[^\\d~]*(~?)\\s*(\\d+)`, 'i')).join('');
  return { start: part('session start'), reading: part('reading before the first agent'), returns: part('agent returns'), briefs: part('briefs'), messages: part('start and end messages') };
}

const buildParts = (session: Session) => parts(section(report(saved({ '-home-casey-shop': [session] })), 'build').total);

test('M-047.AC-01: each command shows its counted sessions, their median largest context, and the sessions left out with no agent, over all projects', () => {
  const noAgent = (command: string, args: string) => new Session(command, args).request(990000);
  const out = report(
    saved({
      '-home-casey-shop': [sized('build', 'M-001', 500000), sized('build', 'M-002', 100000), noAgent('build', 'M-003'), sized('quick', 'Q-001', 900000), sized('quick', 'Q-002', 100000), noAgent('quick', 'Q-003')],
      '-home-casey-blog': [sized('build', 'M-001', 200000), sized('quick', 'Q-001', 400000), sized('quick', 'Q-002', 200000), noAgent('quick', 'Q-003'), sized('uat', 'M-001', 150000)],
    }),
  );
  const shown = (command: Command) => {
    const { total } = section(out, command);
    return { ...size(total), leftOut: leftOut(total) };
  };
  assert.deepEqual(shown('build'), { sessions: 3, largest: 200000, leftOut: 1 });
  // An even count: the mean of the two middle values.
  assert.deepEqual(shown('quick'), { sessions: 4, largest: 300000, leftOut: 2 });
  assert.deepEqual(shown('uat'), { sessions: 1, largest: 150000, leftOut: 0 });
});

test('M-047.AC-01: a command with no counted session shows 0 sessions and the sessions left out', () => {
  const out = report(saved({ '-home-casey-shop': [sized('build', 'M-001', 200000), new Session('quick', 'Q-001').request(300000)] }));
  const { total } = section(out, 'quick');
  assert.deepEqual([sessions(total), leftOut(total)], [0, 1]);
  assert.deepEqual([sessions(section(out, 'uat').total), leftOut(section(out, 'uat').total)], [0, 0]);
});

test('M-047.AC-02: each command shows the count and the median for each pair of rigor and model, with the rigor of the unit file in the session', () => {
  const read = (id: string, rigor: string) => ['Read', { file_path: unitFile(id) }, numbered(frontmatter(id, rigor))] as const;
  const out = report(
    saved({
      '-home-casey-shop': [
        sized('build', 'M-001', 100000).tool(...read('M-001', 'strict')),
        sized('build', 'M-002', 200000).tool('Bash', { command: 'cat spec.md' }, frontmatter('M-002', 'strict')),
        // The last rigor wins: the edit changes the lean of the read.
        sized('build', 'M-003', 600000)
          .tool(...read('M-003', 'lean'))
          .tool('Edit', { file_path: unitFile('M-003'), old_string: 'rigor: lean', new_string: 'rigor: strict' }, 'The file was updated.'),
        // The rigor comes from a command before the build.
        new Session('define', 'M-004').request(500).tool('Write', { file_path: unitFile('M-004'), content: frontmatter('M-004', 'lean') }, 'File created.').command('build', 'M-004').request(500).agent('a1').request(300000),
        sized('build', 'M-005', 400000, { model: SONNET }).tool(...read('M-005', 'lean')),
        sized('build', 'M-006', 500000, { model: SONNET }).tool(...read('M-006', 'lean')),
        sized('quick', 'Q-001', 250000).tool(...read('Q-001', 'lean')),
      ],
    }),
  );
  assert.deepEqual(pairSizes(out, 'build'), {
    [`strict ${OPUS}`]: { sessions: 3, largest: 200000 },
    [`lean ${OPUS}`]: { sessions: 1, largest: 300000 },
    [`lean ${SONNET}`]: { sessions: 2, largest: 450000 },
  });
  assert.deepEqual(pairSizes(out, 'quick'), { [`lean ${OPUS}`]: { sessions: 1, largest: 250000 } });
});

test('M-047.AC-02: the rigor of another unit or of a template does not count, and a session with no rigor of its own is in the group unknown', () => {
  const other = `${frontmatter('M-009', 'lean')}\nIt needs M-001.\n`;
  const out = report(
    saved({
      '-home-casey-shop': [
        sized('build', 'M-001', 100000),
        sized('build', 'M-001', 200000).tool('Read', { file_path: unitFile('M-009') }, numbered(other)),
        sized('build', 'M-001', 300000).tool('Read', { file_path: '/home/casey/tools/templates/spec.md' }, numbered(frontmatter('<M-###>', 'strict'))),
        sized('build', 'M-001', 400000).tool('Edit', { file_path: unitFile('M-009'), old_string: 'rigor: strict', new_string: 'rigor: lean' }, 'The file was updated.'),
        sized('build', 'M-001', 500000).tool('Write', { file_path: unitFile('M-009'), content: other }, 'File created.'),
        sized('build', 'M-001', 700000).tool('Read', { file_path: unitFile('M-001') }, numbered(frontmatter('M-001', 'strict'))).tool('Read', { file_path: unitFile('M-009') }, numbered(other)),
      ],
    }),
  );
  assert.deepEqual(pairSizes(out, 'build'), {
    [`unknown ${OPUS}`]: { sessions: 5, largest: 300000 },
    [`strict ${OPUS}`]: { sessions: 1, largest: 700000 },
  });
});

test('M-047.AC-02: the model of a session is the one of most requests, not of most lines, and never <synthetic>', () => {
  const blocks = Array.from({ length: 9 }, () => ({ type: 'text', text: 'A block.' }));
  const session = new Session('build', 'M-001').request(500).agent('a1').request(200000).request(900, { model: SONNET, blocks });
  for (let n = 0; n < 6; n += 1) session.request(0, { model: '<synthetic>' });
  assert.deepEqual(pairSizes(report(saved({ '-home-casey-shop': [session] })), 'build'), { [`unknown ${OPUS}`]: { sessions: 1, largest: 200000 } });
});

test('M-047.AC-03: each command and each pair shows the median of the five parts, and marks the ones computed from the text length as estimates', () => {
  const rigor = (session: Session, id: string, value: string) => session.tool('Read', { file_path: unitFile(id) }, numbered(frontmatter(id, value)));
  // The context before the first agent is largest at 90000, before the request that starts it.
  const first = new Session('build', 'M-001')
    .request(40000)
    .request(90000)
    .agent('a1', { context: 70000, brief: fit('Review the cart.', 4001), launch: 400 })
    .request(300000)
    .peer('a1', fit('No findings.', 8000), { frame: 300 })
    .notify('a1', 623)
    .attachment({ type: 'critical_system_reminder', content: notification('a1', 600), finishedAgents: true }, fit(notification('a1', 600), 700))
    .send('a1', fit('Check it again.', 1001))
    // A message to another session is no brief.
    .send('session-b', fit('The cart is done.', 9000))
    .peer('a1', fit('Still no findings.', 2000), { frame: 100, n: 2, as: 'attachment' });
  // Messages: 400 + 300 + 623 + 700 + 100 = 2123.
  // The return of a foreground agent is its tool result.
  const second = new Session('build', 'M-002')
    .request(60000)
    .agent('a1', { context: 70000, brief: fit('Test the cart.', 2000), result: fit('All tests pass.', 4000) })
    .agent('a2', { context: 95000, brief: fit('Read the cart.', 400), launch: 200 })
    .attachment({ type: 'queued_command', prompt: notification('a2', 300, fit('The cart is small.', 2000)), commandMode: 'task-notification', origin: { kind: 'task-notification' } });
  const third = new Session('build', 'M-003')
    .request(50000)
    .agent('a1', { context: 80000, brief: fit('Review the cart.', 8000), launch: 1000 })
    .peer('a1', fit('One finding.', 20000), { frame: 1000 });
  const out = report(saved({ '-home-casey-shop': [rigor(first, 'M-001', 'lean'), rigor(second, 'M-002', 'lean'), rigor(third, 'M-003', 'strict')] }));
  const { total, pairs } = section(out, 'build');
  // The sessions, in order: start 40000, 60000, 50000; reading 50000, 10000, 30000; returns 2500, 1500,
  // 5000; briefs 1251 (5002 / 4, rounded up), 600, 2000; messages 531 (2123 / 4), 125, 500.
  assert.deepEqual(parts(total), { start: '50000', reading: '30000', returns: '~2500', briefs: '~1251', messages: '~500' });
  assert.deepEqual(parts(pairs.get(`strict ${OPUS}`) ?? ''), { start: '50000', reading: '30000', returns: '~5000', briefs: '~2000', messages: '~500' });
  const { briefs, ...lean } = parts(pairs.get(`lean ${OPUS}`) ?? '');
  assert.deepEqual(lean, { start: '50000', reading: '30000', returns: '~2000', messages: '~328' });
  // The mean is 925.5: both ways to round a half are right.
  assert.match(briefs, /^~92[56]$/);
  assert.match(out, /estimate/i);
});

test('M-047.AC-04: a return counts once when the session holds copies of it', () => {
  const text = fit('One finding in the cart.', 8000);
  const start = () => new Session('build', 'M-001').request(500).agent('a1', { launch: 200 });
  const copies = start()
    .line({ type: 'queue-operation', operation: 'enqueue', content: notification('a1', 400, text) })
    .line({ type: 'queue-operation', operation: 'remove', content: notification('a1', 400, text) })
    .peer('a1', text, { frame: 200 })
    .line({ type: 'api-request-blob', content: text, messages: [{ role: 'user', content: text }] })
    .notify('a1', 600);
  // Messages: 200 + 200 + 600 = 1000. The queue lines and the blob are in no part.
  assert.deepEqual(buildParts(copies), { start: '500', reading: '500', returns: '~2000', briefs: '~4', messages: '~250' });

  const both = start().peer('a1', text).peer('a1', text, { as: 'attachment' });
  assert.equal(buildParts(both).returns, '~2000');
  const compacted = start().peer('a1', text).compact().peer('a1', text);
  assert.equal(buildParts(compacted).returns, '~2000');
});

test('M-047.AC-04: each return in the older form counts once, also a second one of the same agent', () => {
  const first = notification('a1', 300, fit('One finding.', 4000));
  const session = new Session('build', 'M-001')
    .request(500)
    .agent('a1', { launch: 200 })
    .line({ type: 'queue-operation', operation: 'enqueue', content: first })
    .user(first, { origin: { kind: 'task-notification' } })
    .send('a1', 'Check the fix.')
    .notify('a1', 300, fit('No findings now.', 1200));
  const { returns, messages } = buildParts(session);
  assert.deepEqual({ returns, messages }, { returns: '~1300', messages: '~200' });
});

test('M-047.AC-04: a second return of the same agent and the same text from two agents are returns of their own', () => {
  const same = fit('No findings.', 400);
  const session = new Session('build', 'M-001')
    .request(500)
    .agent('a1')
    .agent('a2')
    .peer('a1', same)
    .peer('a2', same)
    .send('a1', 'Check the fix.')
    .peer('a1', fit('One finding is left.', 1200), { n: 2 });
  assert.equal(buildParts(session).returns, '~500');
});

test('M-047.AC-04: the work inside an agent and the end of a background shell command do not count', () => {
  const inside = { isSidechain: true };
  const session = new Session('build', 'M-001')
    .request(500)
    .user(fit('Review the cart.', 6000), inside)
    .request(900000, { model: SONNET, more: inside })
    .request(900000, { model: SONNET, more: inside })
    .request(900000, { model: SONNET, more: inside, blocks: [{ type: 'tool_use', id: 'toolu_inner', name: 'Agent', input: { description: 'Read', prompt: fit('Read the cart.', 6000) } }] })
    .agent('a1', { context: 2000, brief: fit('Review the cart.', 400), launch: 200 })
    .request(900000, { model: SONNET, more: inside })
    .tool('Bash', { command: 'npm test', run_in_background: true }, 'Command running in background with ID: b42')
    .user(notification('b42', 5000), { origin: { kind: 'task-notification' } })
    .peer('a1', fit('No findings.', 800), { frame: 200 });
  const config = saved({ '-home-casey-shop': [session] });
  write(config, `projects/-home-casey-shop/${uuid(1)}/subagents/agent-a1.jsonl`, sized('build', 'M-001', 950000, { model: SONNET }).text());
  const out = report(config);
  const { total } = section(out, 'build');
  assert.deepEqual({ ...size(total), leftOut: leftOut(total) }, { sessions: 1, largest: 2000, leftOut: 0 });
  assert.deepEqual(pairSizes(out, 'build'), { [`unknown ${OPUS}`]: { sessions: 1, largest: 2000 } });
  assert.deepEqual(parts(total), { start: '500', reading: '1500', returns: '~200', briefs: '~100', messages: '~100' });
});

// The compaction lines of the report, as [project, unit, sessions, compactions].
function compactions(out: string): string[] {
  const text = out.slice(out.search(/^\W*compactions/im));
  return [...text.matchAll(/project\s+(\d+)\W+([\w-]+)\D*(\d+)\s+sessions?\D*(\d+)\s+compactions?/gi)].map((match) => match.slice(1).join(' ')).sort();
}

test('M-047.AC-05: each unit with a compaction shows its project number, its counted sessions, and its compactions', () => {
  const out = report(
    saved({
      // No counted session, so no project number.
      '-home-casey-a': [new Session('build', 'M-001').request(500).compact()],
      '-home-casey-b': [
        sized('build', 'M-001', 200000).compact().request(900).compact(),
        sized('build', 'M-001', 200000),
        // Started no agent, so not counted.
        new Session('build', 'M-001').request(500).compact(),
        sized('quick', 'Q-001', 200000),
        // The compactions are before and after the build.
        new Session('define', 'M-003').request(500).compact().command('build', 'M-003').request(500).agent('a1').command('uat', 'M-003').request(500).compact(),
      ],
      '-home-casey-c': [
        sized('build', 'M-001', 200000).compact(),
        // The unit comes from the first set, not from an ID that the arguments only mention.
        sized('quick', 'Fix the cart total of M-001', 200000).tool('Bash', { command: 'specstral set Q-004 building' }, 'Q-004: building').compact(),
      ],
    }),
  );
  assert.deepEqual(compactions(out), ['1 M-001 2 2', '2 M-001 1 1', '2 Q-004 1 1']);
});

test('M-047.AC-06: a session counts for its first build, quick, or uat, and only up to the next Specstral command', () => {
  const session = new Session('define', 'M-001')
    .request(800000)
    .agent('a1', { context: 800000, brief: fit('Read the shop.', 9000) })
    .command('build', 'M-001', true)
    .request(500)
    .agent('a2', { context: 1500, brief: fit('Review the cart.', 400), launch: 200 })
    .request(200000)
    .peer('a2', fit('No findings.', 800), { frame: 200 })
    .command('quick', 'Q-001')
    .request(900000)
    .agent('a3', { context: 900000, brief: fit('Fix the cart.', 9000) })
    .peer('a3', fit('Fixed.', 9000));
  const out = report(saved({ '-home-casey-shop': [session] }));
  const { total } = section(out, 'build');
  assert.deepEqual(size(total), { sessions: 1, largest: 200000 });
  assert.deepEqual(parts(total), { start: '500', reading: '1000', returns: '~200', briefs: '~100', messages: '~100' });
  const quick = section(out, 'quick').total;
  assert.deepEqual([sessions(quick), leftOut(quick)], [0, 0]);
});

test('M-047.AC-06: a session whose agents all start outside its command is left out', () => {
  const late = new Session('build', 'M-001').request(500).command('review').request(500).agent('a1');
  const early = new Session('define', 'M-001').request(500).agent('a1').command('build', 'M-001').request(500);
  const { total } = section(report(saved({ '-home-casey-shop': [late, early, sized('build', 'M-002', 200000)] })), 'build');
  assert.deepEqual({ ...size(total), leftOut: leftOut(total) }, { sessions: 1, largest: 200000, leftOut: 2 });
});

test('M-047.AC-06: a quoted command tag and a command of Claude Code neither start nor end the counted part', () => {
  const quoted = (name: string) => `<command-message>specstral:${name}</command-message>\n<command-name>/specstral:${name}</command-name>`;
  const session = new Session('define', 'M-001')
    .request(500)
    .tool('Bash', { command: 'cat old-session.txt' }, quoted('uat'))
    .user(`The old session starts with:\n${quoted('uat')}`)
    .command('build', 'M-001')
    .request(500)
    .tool('Bash', { command: 'cat old-session.txt' }, quoted('release'))
    .user(`The old session ends with:\n${quoted('release')}`)
    .user('<command-name>/compact</command-name>\n<command-message>compact</command-message>\n<command-args></command-args>')
    .agent('a1')
    .request(300000);
  const out = report(saved({ '-home-casey-shop': [session] }));
  assert.deepEqual(size(section(out, 'build').total), { sessions: 1, largest: 300000 });
  const uat = section(out, 'uat').total;
  assert.deepEqual([sessions(uat), leftOut(uat)], [0, 0]);
});

// Sessions of the versions 0.9.0, 0.10.0, 0.11.0 (known only from the status output), and unknown.
const versions = () =>
  saved({
    '-home-casey-shop': [
      sized('build', 'M-001', 100000, { version: '0.9.0' }),
      sized('build', 'M-002', 200000, { version: '0.10.0' }),
      sized('build', 'M-003', 400000, { version: null }).tool('Bash', { command: 'specstral status' }, 'specstral 0.11.0\n\nI-001 shop: active'),
      sized('build', 'M-004', 900000, { version: null }),
    ],
  });

test('M-047.AC-07: with a version, the report counts only the sessions of this version or a later one', () => {
  const config = versions();
  const build = (...args: string[]) => size(section(report(config, ...args), 'build').total);
  assert.deepEqual(build(), { sessions: 4, largest: 300000 });
  assert.deepEqual(build('--since', '0.9.0'), { sessions: 3, largest: 200000 });
  assert.deepEqual(build('--since', '0.10.0'), { sessions: 2, largest: 300000 });
  assert.deepEqual(build('--since', '0.10.0-rc.1'), { sessions: 2, largest: 300000 });
  assert.deepEqual(build('--since', '0.10.1'), { sessions: 1, largest: 400000 });
});

test('M-047.AC-07: a value that is no version gives an error and exit code 1', () => {
  const config = versions();
  for (const value of ['latest', '0.10', 'v0.10.0', '0.10.x', '0.10.0.1', '']) {
    const result = measure(config, '--since', value);
    assert.equal(result.status, 1, `"${value}": ${result.stdout}`);
    assert.notEqual(result.stderr.trim(), '', `"${value}" gives no error`);
    assert.equal(result.stdout, '', `"${value}" gives a report`);
    noCrash(result);
  }
});

// Invented words that stand for the user's projects, paths, and texts.
const PRIVATE = ['casey', 'marigold', 'quartzite', 'juniper', 'walnut', 'saffron', 'bamboo', 'lantern', 'tulip'];

function keepsPrivate(result: RunResult, config: string): void {
  const text = result.stdout + result.stderr;
  assert.notEqual(text.trim(), '');
  assert.doesNotMatch(text, new RegExp([...PRIVATE, literal(config), uuid(1).slice(0, 18)].join('|'), 'i'));
  noCrash(result);
}

// Session files whose names, paths, texts, and odd values all hold a private word.
function privateSessions(): string {
  const texts = new Session('build', 'M-001 with the quartzite cart')
    .request(500, { blocks: [{ type: 'text', text: 'The quartzite cart is next.' }] })
    .tool('Read', { file_path: '/home/casey/marigold/.specstral/spec.md' }, numbered(frontmatter('M-001', 'juniper')))
    .agent('a1', { brief: 'Review the quartzite cart in /home/casey/marigold.' })
    .request(200000)
    .peer('a1', 'The walnut price is wrong.')
    .compact()
    // The error text of a failed JSON.parse quotes the line.
    .raw('walnut {"type":"user"')
    .raw('{"type":"user","message":"walnut"}');
  const oddValues = new Session('quick', 'saffron-001', { version: 'bamboo', model: 'tulip-large' })
    .request(500)
    .tool('Bash', { command: 'specstral set Q-lantern building' }, 'lantern: building')
    .agent('a1')
    .request(100000)
    .compact();
  const oddModel = new Session('quick', 'Q-002-saffron', { model: 'claude-opus <tulip>' }).request(500).agent('a1').request(100000).compact();
  return saved({ '-home-casey-marigold': [texts, oddValues, oddModel] });
}

test('M-047.AC-08: the report holds no session text, path, or project name, and names an odd model, rigor, or unit only as other or unknown', () => {
  const config = privateSessions();
  const result = measure(config);
  assert.equal(result.status, 0, result.stderr);
  keepsPrivate(result, config);
  assert.deepEqual(pairSizes(result.stdout, 'build'), { [`unknown ${OPUS}`]: { sessions: 1, largest: 200000 } });
  assert.deepEqual(pairSizes(result.stdout, 'quick'), { 'unknown other': { sessions: 2, largest: 100000 } });
  assert.ok(compactions(result.stdout).includes('1 M-001 1 1'), result.stdout);
  keepsPrivate(measure(config, '--since', '0.1.0'), config);
});

test('M-047.AC-08: an error repeats no argument, path, or project name', () => {
  const config = privateSessions();
  for (const args of [['--marigold'], ['--since', 'marigold'], ['--since', '0.1.0', '--marigold=walnut'], ['/home/casey/marigold']]) keepsPrivate(measure(config, ...args), config);
  const missing = join(tempDir(), 'marigold');
  keepsPrivate(measure(missing), missing);
});

test('M-047.AC-08: a file or folder that cannot be read shows no path, project name, or system error', () => {
  const config = privateSessions();
  const project = join(config, 'projects/-home-casey-marigold');
  // The link fails also for a root user, who can read a file with no permissions.
  symlinkSync(join(config, 'walnut-missing'), join(project, `${uuid(8)}.jsonl`));
  write(project, `${uuid(9)}.jsonl`, sized('build', 'M-002', 100000).text());
  chmodSync(join(project, `${uuid(9)}.jsonl`), 0o000);
  write(config, `projects/-home-casey-walnut/${uuid(1)}.jsonl`, sized('build', 'M-003', 100000).text());
  chmodSync(join(config, 'projects/-home-casey-walnut'), 0o000);
  keepsPrivate(measure(config), config);
});

const skipped = (out: string) => Number(found(out, /skipped lines\D*(\d+)/i)[0]);

test('M-047.AC-09: a session with damaged lines counts from its other lines, and the report shows the number of skipped lines', () => {
  const whole = (damage: string[]) => {
    const session = new Session('build', 'M-001').line({ type: 'mode', mode: 'default' }).request(500);
    for (const line of damage) session.raw(line);
    return session.agent('a1', { context: 1500, brief: fit('Review the cart.', 400) }).peer('a1', fit('No findings.', 800)).request(200000).text();
  };
  const clean = report(saved({ '-home-casey-shop': [whole([])] }));
  assert.equal(skipped(clean), 0);

  const damage = ['{"type":"user","mess', '42', 'null', '["text"]', '{"type":"assistant","message":"text"}', '{"type":"user","message":null}'];
  // The last line is cut in the middle, as when Claude Code stops while it writes.
  const cut = JSON.stringify({ type: 'assistant', message: { id: 'msg_last', model: OPUS, role: 'assistant', content: [], usage: { input_tokens: 900000 } } }).slice(0, 60);
  const damaged = report(saved({ '-home-casey-shop': [whole(damage) + cut] }));
  assert.equal(skipped(damaged), 7);
  const { total } = section(damaged, 'build');
  assert.deepEqual(size(total), { sessions: 1, largest: 200000 });
  assert.deepEqual(parts(total), parts(section(clean, 'build').total));
});

test('M-047.AC-10: with no session to count, the script says so and exits with code 1', () => {
  const config = tempDir();
  write(config, 'settings.json', '{}\n');
  const states: Record<string, [string, ...string[]]> = {
    'no sessions folder': [config],
    'no sessions': [saved({ '-home-casey-shop': ['{"type":"mode","mode":"default"}\n'] })],
    'no agent': [saved({ '-home-casey-shop': [new Session('build', 'M-001').request(500), new Session('quick', 'Q-001').request(500)] })],
    'other commands': [saved({ '-home-casey-shop': [sized('define', 'M-001', 200000), sized('review', '', 200000)] })],
    'only older sessions': [versions(), '--since', '1.0.0'],
  };
  for (const [name, [folder, ...args]] of Object.entries(states)) {
    const result = measure(folder, ...args);
    assert.equal(result.status, 1, `${name}: ${result.stdout}`);
    noCrash(result);
    assert.match(result.stderr, /\bno\b[^\n]*\bsessions?\b/i, name);
  }
});
