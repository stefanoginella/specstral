import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

// The scripted eval user: a zero-dependency MCP server with two tools. `ask` takes the input
// shape of AskUserQuestion; `reply` takes a batch or a gate question that the session wrote as
// text in the chat. Eval runs have no AskUserQuestion and no user turns (.specstral/architecture/evals.md).
// `ask` answers each question with the first script entry that applies, else the first option;
// `reply` answers the whole text with the first entry that applies, else DEFAULT_REPLY.
// Script: .git/eval-user.json in the agent's cwd. Log: .git/eval-user.jsonl, one line per batch.
// Both live in .git/: the agent does not read them, they are never committed, and graders read them.

export interface Entry {
  // A case-insensitive regex on the question text; no match field matches every question.
  match?: string;
  // Only in this batch (1-based).
  batch?: number;
  // Only for this tool; no tool field applies to both.
  tool?: 'ask' | 'reply';
  answer: string;
}

export interface Question {
  question: string;
  header?: string;
  multiSelect?: boolean;
  options: Array<{ label: string; description?: string }>;
}

export interface Batch {
  batch: number;
  // A text batch from `reply`: the whole text is one question with no options.
  form?: 'text';
  questions: Array<{ question: string; options: string[]; descriptions: string[]; answer: string }>;
}

export const DEFAULT_REPLY = 'Use your recommended choice for each question.';

export const TOOL = {
  name: 'ask',
  description: 'Ask the user 1-4 questions at once and wait for the answers. Each question has 2-4 options; the user can also answer in free text ("Other").',
  inputSchema: {
    type: 'object',
    required: ['questions'],
    properties: {
      questions: {
        type: 'array',
        minItems: 1,
        maxItems: 4,
        items: {
          type: 'object',
          required: ['question', 'header', 'options'],
          properties: {
            question: { type: 'string' },
            header: { type: 'string' },
            multiSelect: { type: 'boolean' },
            options: {
              type: 'array',
              minItems: 2,
              maxItems: 4,
              items: { type: 'object', required: ['label', 'description'], properties: { label: { type: 'string' }, description: { type: 'string' } } },
            },
          },
        },
      },
    },
  },
};

export const REPLY_TOOL = {
  name: 'reply',
  description: 'Pass the whole text of a question batch or a gate question that you wrote in the chat, where you would end the turn to wait for the user. Returns the user\'s reply.',
  inputSchema: {
    type: 'object',
    required: ['text'],
    properties: { text: { type: 'string', description: 'The text of the questions, exactly as you wrote it in the chat.' } },
  },
};

// The problem of a batch that the AskUserQuestion schema refuses, or undefined.
export function invalid(questions: unknown): string | undefined {
  if (!Array.isArray(questions) || questions.length < 1 || questions.length > 4) return 'questions must hold 1-4 questions.';
  for (const q of questions as Question[]) {
    if (typeof q?.question !== 'string' || !Array.isArray(q.options)) return 'each question needs a question text and options.';
    if (q.options.length < 2 || q.options.length > 4) return `"${q.question}" has ${q.options.length} options; each question needs 2-4.`;
  }
  return undefined;
}

function applies(e: Entry, tool: 'ask' | 'reply', batch: number, text: string): boolean {
  return (e.tool === undefined || e.tool === tool) && (e.batch === undefined || e.batch === batch) && (e.match === undefined || new RegExp(e.match, 'i').test(text));
}

export function answer(entries: Entry[], batch: number, questions: Question[]): Batch {
  return {
    batch,
    questions: questions.map((q) => {
      const hit = entries.find((e) => applies(e, 'ask', batch, q.question));
      return { question: q.question, options: q.options.map((o) => o.label), descriptions: q.options.map((o) => o.description ?? ''), answer: hit?.answer ?? q.options[0]?.label ?? '' };
    }),
  };
}

// A text batch: the first entry that applies to the whole text gives the reply.
export function replyTo(entries: Entry[], batch: number, text: string): Batch {
  const hit = entries.find((e) => applies(e, 'reply', batch, text));
  return { batch, form: 'text', questions: [{ question: text, options: [], descriptions: [], answer: hit?.answer ?? DEFAULT_REPLY }] };
}

// The result text of AskUserQuestion.
export function resultText(result: Batch): string {
  const answers = result.questions.map((q) => `"${q.question}"="${q.answer}"`).join(', ');
  return `User has answered your questions: ${answers}. You can now continue with the user's answers in mind.`;
}

// One JSON-RPC message in, at most one reply out.
function reply(line: string, state: { batch: number; cwd: string }): object | undefined {
  const msg = JSON.parse(line) as { id?: number | string; method?: string; params?: { protocolVersion?: string; name?: string; arguments?: { questions?: unknown; text?: unknown } } };
  const ok = (result: object) => ({ jsonrpc: '2.0', id: msg.id, result });
  try {
    if (msg.method === 'initialize') return ok({ protocolVersion: msg.params?.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'user', version: '0.0.1' } });
    if (msg.method === 'tools/list') return ok({ tools: [TOOL, REPLY_TOOL] });
    if (msg.method === 'tools/call') {
      const args = msg.params?.arguments;
      const isReply = msg.params?.name === 'reply';
      const problem = isReply ? (typeof args?.text === 'string' && args.text.trim() !== '' ? undefined : 'text must be the non-empty text of the questions.') : invalid(args?.questions);
      if (problem) return ok({ isError: true, content: [{ type: 'text', text: `Invalid input: ${problem}` }] });
      const scriptPath = join(state.cwd, '.git', 'eval-user.json');
      const entries = existsSync(scriptPath) ? (JSON.parse(readFileSync(scriptPath, 'utf8')) as { answers?: Entry[] }).answers ?? [] : [];
      const result = isReply ? replyTo(entries, state.batch + 1, args?.text as string) : answer(entries, state.batch + 1, args?.questions as Question[]);
      state.batch += 1;
      appendFileSync(join(state.cwd, '.git', 'eval-user.jsonl'), `${JSON.stringify(result)}\n`);
      return ok({ content: [{ type: 'text', text: isReply ? (result.questions[0]?.answer ?? '') : resultText(result) }] });
    }
    return msg.id === undefined ? undefined : ok({});
  } catch (err) {
    // A bad script fails this call, not the server.
    return { jsonrpc: '2.0', id: msg.id, error: { code: -32603, message: `eval user: ${String(err)}` } };
  }
}

function serve(cwd: string): void {
  const state = { batch: 0, cwd };
  createInterface({ input: process.stdin }).on('line', (line) => {
    if (line.trim() === '') return;
    try {
      const out = reply(line, state);
      if (out) process.stdout.write(`${JSON.stringify(out)}\n`);
    } catch (err) {
      process.stderr.write(`eval user: ${String(err)}\n`);
    }
  });
}

if (import.meta.main) serve(process.cwd());
