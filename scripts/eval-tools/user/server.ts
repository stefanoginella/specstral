import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

// The scripted eval user: a zero-dependency MCP server with one tool, `ask`, in the input
// shape of AskUserQuestion. Eval runs have no AskUserQuestion and no user turns (.specstral/architecture/evals.md).
// It answers each question with the first script entry that applies, else the first option.
// Script: .git/eval-user.json in the agent's cwd. Log: .git/eval-user.jsonl, one line per batch.
// Both live in .git/: the agent does not read them, they are never committed, and graders read them.

export interface Entry {
  // A case-insensitive regex on the question text; no match field matches every question.
  match?: string;
  // Only in this batch (1-based).
  batch?: number;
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
  questions: Array<{ question: string; options: string[]; descriptions: string[]; answer: string }>;
}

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

// The problem of a batch that the AskUserQuestion schema refuses, or undefined.
export function invalid(questions: unknown): string | undefined {
  if (!Array.isArray(questions) || questions.length < 1 || questions.length > 4) return 'questions must hold 1-4 questions.';
  for (const q of questions as Question[]) {
    if (typeof q?.question !== 'string' || !Array.isArray(q.options)) return 'each question needs a question text and options.';
    if (q.options.length < 2 || q.options.length > 4) return `"${q.question}" has ${q.options.length} options; each question needs 2-4.`;
  }
  return undefined;
}

export function answer(entries: Entry[], batch: number, questions: Question[]): Batch {
  return {
    batch,
    questions: questions.map((q) => {
      const hit = entries.find((e) => (e.batch === undefined || e.batch === batch) && (e.match === undefined || new RegExp(e.match, 'i').test(q.question)));
      return { question: q.question, options: q.options.map((o) => o.label), descriptions: q.options.map((o) => o.description ?? ''), answer: hit?.answer ?? q.options[0]?.label ?? '' };
    }),
  };
}

// The result text of AskUserQuestion.
export function resultText(result: Batch): string {
  const answers = result.questions.map((q) => `"${q.question}"="${q.answer}"`).join(', ');
  return `User has answered your questions: ${answers}. You can now continue with the user's answers in mind.`;
}

// One JSON-RPC message in, at most one reply out.
function reply(line: string, state: { batch: number; cwd: string }): object | undefined {
  const msg = JSON.parse(line) as { id?: number | string; method?: string; params?: { protocolVersion?: string; arguments?: { questions?: unknown } } };
  const ok = (result: object) => ({ jsonrpc: '2.0', id: msg.id, result });
  try {
    if (msg.method === 'initialize') return ok({ protocolVersion: msg.params?.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'user', version: '0.0.1' } });
    if (msg.method === 'tools/list') return ok({ tools: [TOOL] });
    if (msg.method === 'tools/call') {
      const questions = msg.params?.arguments?.questions;
      const problem = invalid(questions);
      if (problem) return ok({ isError: true, content: [{ type: 'text', text: `Invalid input: ${problem}` }] });
      const scriptPath = join(state.cwd, '.git', 'eval-user.json');
      const entries = existsSync(scriptPath) ? (JSON.parse(readFileSync(scriptPath, 'utf8')) as { answers?: Entry[] }).answers ?? [] : [];
      const result = answer(entries, state.batch + 1, questions as Question[]);
      state.batch += 1;
      appendFileSync(join(state.cwd, '.git', 'eval-user.jsonl'), `${JSON.stringify(result)}\n`);
      return ok({ content: [{ type: 'text', text: resultText(result) }] });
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
