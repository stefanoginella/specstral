import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';
import { project, write, commitAll, type RunResult } from './helpers.ts';

// The helpers of the registry lookup tests (M-017, .specstral/architecture/ai-checklist.md ## Registry
// lookup): a baseline step as a child process, so a stub registry in this process answers while it
// runs, and the stub itself.

const CLI = fileURLToPath(new URL('../src/cli.ts', import.meta.url));

export function step(root: string, args: string[], env: Record<string, string> = {}): Promise<RunResult> {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [CLI, 'baseline', ...args], { cwd: root, env: { ...process.env, ...env } });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d: Buffer) => (stdout += d.toString()));
    child.stderr.on('data', (d: Buffer) => (stderr += d.toString()));
    child.on('close', (status) => resolve({ status, stdout, stderr }));
  });
}

export async function ok(root: string, args: string[], env: Record<string, string> = {}): Promise<string> {
  const result = await step(root, args, env);
  assert.equal(result.status, 0, `specstral baseline ${args.join(' ')}\n${result.stdout}${result.stderr}`);
  return result.stdout;
}

let inputs = 0;
export async function fed(root: string, args: string[], input: string, env: Record<string, string> = {}): Promise<string> {
  const file = `.specstral/.local/tmp/registry-input-${++inputs}.txt`;
  write(root, file, input);
  return ok(root, [...args, '--input', file], env);
}

// A git repo with the files, .specstral/.local/ ignored as setup does, in one commit.
export function repo(files: Record<string, string>): string {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  for (const [path, content] of Object.entries(files)) write(root, path, content);
  commitAll(root, 'feat: add the app');
  return root;
}

export const map = (...areas: string[]) => `${areas.map((a) => `area: ${a} - -`).join('\n')}\n`;

// modified: the abbreviated npm `modified` date, the first-publish date when not given.
export type Answer = { status: 200; created: Date; modified?: Date; versions?: number } | { status: number };

// A registry stub: per name, a status, and for 200 a first-publish date and a version count. It
// records each request as `<name>` or, for an npm full document, `<name> full`.
export interface Stub {
  url: string;
  asked: string[];
  close: () => Promise<void>;
}

const DAY = 24 * 60 * 60 * 1000;
export const daysAgo = (n: number) => new Date(Date.now() - n * DAY);
export const OLD: Answer = { status: 200, created: daysAgo(900) };

export function stub(kind: 'npm' | 'pypi', answers: Record<string, Answer>, fallback: Answer = OLD): Promise<Stub> {
  const asked: string[] = [];
  const server = createServer((req: IncomingMessage, res: ServerResponse) => {
    const path = decodeURIComponent((req.url ?? '').split('?')[0]!);
    const name = kind === 'npm' ? path.replace(/^\//, '') : path.replace(/^\/pypi\//, '').replace(/\/json$/, '');
    const full = kind === 'npm' && !(req.headers.accept ?? '').includes('install-v1');
    asked.push(full ? `${name} full` : name);
    const answer = answers[name] ?? fallback;
    res.statusCode = answer.status;
    if (answer.status !== 200 || !('created' in answer)) {
      res.end('{"error":"Not found"}');
      return;
    }
    const at = answer.created.toISOString();
    const versions = Object.fromEntries(Array.from({ length: answer.versions ?? 1 }, (_, i) => [`1.0.${i}`, {}]));
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify(kind === 'npm' ? { name, modified: (answer.modified ?? answer.created).toISOString(), versions, time: { created: at } } : { info: { name }, releases: { '1.0.0': [{ upload_time_iso_8601: at }] } }));
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo;
      resolve({ url: `http://127.0.0.1:${port}`, asked, close: () => new Promise((done) => server.close(() => done())) });
    });
  });
}

// scan, units, and lookup of a repo against two stubs; the names that each stub was asked.
export async function lookupOf(files: Record<string, string>, npm: Record<string, Answer> = {}, pypi: Record<string, Answer> = {}): Promise<{ out: string; units: string; npm: string[]; pypi: string[] }> {
  const n = await stub('npm', npm);
  const p = await stub('pypi', pypi);
  try {
    const env = { SPECSTRAL_NPM_REGISTRY: n.url, SPECSTRAL_PYPI_REGISTRY: p.url, SPECSTRAL_REGISTRY_TIMEOUT_MS: '2000' };
    const root = repo(files);
    await ok(root, ['scan'], env);
    const units = await fed(root, ['units'], map('.'), env);
    const out = await ok(root, ['lookup'], env);
    return { out, units, npm: [...n.asked].sort(), pypi: [...p.asked].sort() };
  } finally {
    await Promise.all([n.close(), p.close()]);
  }
}
