import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

// The scripted eval user: a zero-dependency MCP server with one tool, `ask`, in the input
// shape of AskUserQuestion. Eval runs have no AskUserQuestion and no user turns (tests.md).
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
  questions: Array<{ question: string; options: string[]; answer: string }>;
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
      return { question: q.question, options: q.options.map((o) => o.label), answer: hit?.answer ?? q.options[0]?.label ?? '' };
    }),
  };
}

// The result text of AskUserQuestion.
export function resultText(result: Batch): string {
  const answers = result.questions.map((q) => `"${q.question}"="${q.answer}"`).join(', ');
  return `User has answered your questions: ${answers}. You can now continue with the user's answers in mind.`;
}

function serve(cwd: string): void {
  const scriptPath = join(cwd, '.git', 'eval-user.json');
  const logPath = join(cwd, '.git', 'eval-user.jsonl');
  const entries: Entry[] = existsSync(scriptPath) ? (JSON.parse(readFileSync(scriptPath, 'utf8')) as { answers: Entry[] }).answers : [];
  const send = (message: object) => process.stdout.write(`${JSON.stringify(message)}\n`);
  let batch = 0;
  createInterface({ input: process.stdin }).on('line', (line) => {
    if (line.trim() === '') return;
    const msg = JSON.parse(line) as { id?: number | string; method?: string; params?: { protocolVersion?: string; arguments?: { questions?: unknown } } };
    if (msg.method === 'initialize') {
      send({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: msg.params?.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'user', version: '0.0.1' } } });
    } else if (msg.method === 'tools/list') {
      send({ jsonrpc: '2.0', id: msg.id, result: { tools: [TOOL] } });
    } else if (msg.method === 'tools/call') {
      const questions = msg.params?.arguments?.questions;
      const problem = invalid(questions);
      if (problem) {
        send({ jsonrpc: '2.0', id: msg.id, result: { isError: true, content: [{ type: 'text', text: `Invalid input: ${problem}` }] } });
        return;
      }
      batch += 1;
      const result = answer(entries, batch, questions as Question[]);
      appendFileSync(logPath, `${JSON.stringify(result)}\n`);
      send({ jsonrpc: '2.0', id: msg.id, result: { content: [{ type: 'text', text: resultText(result) }] } });
    } else if (msg.id !== undefined) {
      send({ jsonrpc: '2.0', id: msg.id, result: {} });
    }
  });
}

if (import.meta.main) serve(process.cwd());
