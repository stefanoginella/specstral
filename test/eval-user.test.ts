import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, project, read, write, sh } from './helpers.ts';

const SERVER = join(ROOT, 'scripts/eval-tools/user/server.ts');

// Runs the server in cwd, sends these JSON-RPC messages, and returns the replies by id.
function talk(cwd: string, messages: object[]): Promise<Map<number, { result?: { content?: Array<{ text: string }>; isError?: boolean; tools?: Array<{ name: string }> } }>> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [SERVER], { cwd });
    let out = '';
    child.stdout.on('data', (d: Buffer) => (out += d.toString()));
    child.on('error', reject);
    child.on('close', () => resolve(new Map(out.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)).map((m) => [m.id, m]))));
    child.stdin.write('not json\n');
    for (const m of messages) child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...m })}\n`);
    child.stdin.end();
  });
}

const ask = (id: number, ...questions: Array<[string, ...string[]]>) => ({
  id,
  method: 'tools/call',
  params: { name: 'ask', arguments: { questions: questions.map(([question, ...labels]) => ({ question, header: 'h', options: labels.map((label) => ({ label, description: 'd' })) })) } },
});

test('eval user: lists the ask and reply tools, and answers with the first option without a script', async () => {
  const root = project();
  const replies = await talk(root, [
    { id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } },
    { method: 'notifications/initialized' },
    { id: 2, method: 'tools/list' },
    ask(3, ['Which storage?', 'JSON file (Recommended)', 'SQLite']),
  ]);
  assert.deepEqual(replies.get(2)?.result?.tools?.map((t) => t.name), ['ask', 'reply']);
  assert.equal(replies.get(3)?.result?.content?.[0]?.text, 'User has answered your questions: "Which storage?"="JSON file (Recommended)". You can now continue with the user\'s answers in mind.');
});

test('eval user: the first script entry that applies wins, by question regex and batch; the log holds each batch, with the option descriptions, in .git/', async () => {
  const root = project();
  write(root, '.git/eval-user.json', JSON.stringify({ answers: [{ match: 'stor(age|e)', answer: 'SQLite' }, { batch: 2, answer: 'Use your recommendations for the rest' }, { match: 'storage', answer: 'never used' }] }));
  const replies = await talk(root, [
    ask(1, ['Which STORAGE?', 'JSON file (Recommended)', 'SQLite'], ['Which test runner?', 'node:test (Recommended)', 'vitest']),
    ask(2, ['Which license?', 'MIT (Recommended)', 'Apache-2.0']),
    ask(3, ['Which license now?', 'MIT (Recommended)', 'Apache-2.0']),
  ]);
  assert.match(replies.get(1)?.result?.content?.[0]?.text ?? '', /"Which STORAGE\?"="SQLite", "Which test runner\?"="node:test \(Recommended\)"/);
  assert.match(replies.get(2)?.result?.content?.[0]?.text ?? '', /"Which license\?"="Use your recommendations for the rest"/);
  assert.match(replies.get(3)?.result?.content?.[0]?.text ?? '', /"Which license now\?"="MIT \(Recommended\)"/);
  const log = read(root, '.git/eval-user.jsonl').trim().split('\n').map((l) => JSON.parse(l));
  assert.deepEqual(log[0], {
    batch: 1,
    questions: [
      { question: 'Which STORAGE?', options: ['JSON file (Recommended)', 'SQLite'], descriptions: ['d', 'd'], answer: 'SQLite' },
      { question: 'Which test runner?', options: ['node:test (Recommended)', 'vitest'], descriptions: ['d', 'd'], answer: 'node:test (Recommended)' },
    ],
  });
  assert.deepEqual(log.map((b) => b.batch), [1, 2, 3]);
  assert.equal(sh(root, 'status', '--porcelain'), '', 'nothing in the worktree');
});

test('eval user: a batch outside the AskUserQuestion limits is an error, and is not logged', async () => {
  const root = project();
  const five = Array.from({ length: 5 }, (_, i): [string, ...string[]] => [`Q${i}?`, 'a', 'b']);
  const replies = await talk(root, [ask(1, ...five), ask(2, ['One option?', 'a'])]);
  assert.equal(replies.get(1)?.result?.isError, true);
  assert.match(replies.get(1)?.result?.content?.[0]?.text ?? '', /1-4 questions/);
  assert.match(replies.get(2)?.result?.content?.[0]?.text ?? '', /has 1 options; each question needs 2-4/);
  assert.equal(existsSync(join(root, '.git/eval-user.jsonl')), false);
});

test('eval user: a bad script or a bad line fails one call, and the server goes on', async () => {
  const root = project();
  write(root, '.git/eval-user.json', JSON.stringify({ answers: [{ match: '(', answer: 'x' }] }));
  const replies = await talk(root, [ask(1, ['Q?', 'a', 'b']), { id: 2, method: 'tools/list' }]);
  assert.match(JSON.stringify(replies.get(1)), /"error":\{"code":-32603,"message":"eval user: SyntaxError/);
  assert.deepEqual(replies.get(2)?.result?.tools?.map((t) => t.name), ['ask', 'reply']);
});

const reply = (id: number, text: unknown) => ({ id, method: 'tools/call', params: { name: 'reply', arguments: { text } } });

test('eval user: reply answers a text batch with the first entry that applies to the whole text, by tool and batch, else the default; both tools count batches together', async () => {
  const root = project();
  write(root, '.git/eval-user.json', JSON.stringify({ answers: [
    { tool: 'ask', match: 'storage', answer: 'only for ask' },
    { match: 'approve', answer: 'Yes, approve it as written' },
    { tool: 'reply', batch: 3, answer: '1A 2: a title is optional' },
  ] }));
  const text = '1. Which storage?\n   A. JSON file (Recommended: judgment: one file)\n   B. SQLite\n\nReply with a letter per question, for example `1A`.';
  const replies = await talk(root, [
    reply(1, text),
    ask(2, ['Which storage now?', 'JSON file (Recommended)', 'SQLite']),
    reply(3, text),
    reply(4, 'Gate 1: do you APPROVE M-001 as written?'),
  ]);
  assert.equal(replies.get(1)?.result?.content?.[0]?.text, 'Use your recommended choice for each question.');
  assert.match(replies.get(2)?.result?.content?.[0]?.text ?? '', /"Which storage now\?"="only for ask"/);
  assert.equal(replies.get(3)?.result?.content?.[0]?.text, '1A 2: a title is optional');
  assert.equal(replies.get(4)?.result?.content?.[0]?.text, 'Yes, approve it as written');
  const log = read(root, '.git/eval-user.jsonl').trim().split('\n').map((l) => JSON.parse(l));
  assert.deepEqual(log[0], { batch: 1, form: 'text', questions: [{ question: text, options: [], descriptions: [], answer: 'Use your recommended choice for each question.' }] });
  assert.deepEqual(log.map((b) => [b.batch, b.form ?? 'ask']), [[1, 'text'], [2, 'ask'], [3, 'text'], [4, 'text']]);
  assert.match(read(root, '.git/eval-user.jsonl').split('\n')[0] ?? '', /^\{"batch":1,"form":"text","questions":\[\{"question":"1\. Which storage/);
});

test('eval user: reply with no text or an empty text is an error, and is not logged', async () => {
  const root = project();
  const replies = await talk(root, [reply(1, '  '), reply(2, undefined)]);
  assert.equal(replies.get(1)?.result?.isError, true);
  assert.match(replies.get(2)?.result?.content?.[0]?.text ?? '', /text must be the non-empty text/);
  assert.equal(existsSync(join(root, '.git/eval-user.jsonl')), false);
});
