import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { project, write, commitAll, type RunResult } from './helpers.ts';

// The AI-built-app checklist of a baseline review (M-017, .specstral/architecture/baseline-review.md
// ## Units, ## Verb): one class unit per checklist class with a signal file, first in the risk order;
// three more scan hit classes; and the registry lookup of `specstral baseline lookup`, which alone
// sends a request, to the registries that SPECSTRAL_NPM_REGISTRY and SPECSTRAL_PYPI_REGISTRY point at
// here (a stub). Every step runs as a child process, so the stub answers while a step runs.

const CLI = fileURLToPath(new URL('../src/cli.ts', import.meta.url));

function step(root: string, args: string[], env: Record<string, string> = {}): Promise<RunResult> {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [CLI, 'baseline', ...args], { cwd: root, env: { ...process.env, ...env } });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d: Buffer) => (stdout += d.toString()));
    child.stderr.on('data', (d: Buffer) => (stderr += d.toString()));
    child.on('close', (status) => resolve({ status, stdout, stderr }));
  });
}

async function ok(root: string, args: string[], env: Record<string, string> = {}): Promise<string> {
  const result = await step(root, args, env);
  assert.equal(result.status, 0, `specstral baseline ${args.join(' ')}\n${result.stdout}${result.stderr}`);
  return result.stdout;
}

// A step that reads its input from an --input file in .specstral/.local/tmp/ (M-016 D-26).
let inputs = 0;
async function fed(root: string, args: string[], input: string, env: Record<string, string> = {}): Promise<string> {
  const file = `.specstral/.local/tmp/checklist-input-${++inputs}.txt`;
  write(root, file, input);
  return ok(root, [...args, '--input', file], env);
}

// A git repo with the files, .specstral/.local/ ignored as setup does, in one commit.
function repo(files: Record<string, string>): string {
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  for (const [path, content] of Object.entries(files)) write(root, path, content);
  commitAll(root, 'feat: add the app');
  return root;
}

const lines = (stdout: string) => stdout.split('\n');
const map = (...areas: string[]) => `${areas.map((a) => `area: ${a} - -`).join('\n')}\n`;

// The `  file:` lines under one `spawn: lens <id>` line of `next`.
function spawnFiles(stdout: string, id: string): string[] | undefined {
  const all = lines(stdout);
  const at = all.indexOf(`spawn: lens ${id}`);
  if (at < 0) return undefined;
  const files: string[] = [];
  for (const line of all.slice(at + 1)) {
    const m = /^ {2}file: (\S+)$/.exec(line);
    if (!m) break;
    files.push(m[1]!);
  }
  return files;
}

// A registry stub: per name, a status (and a first-publish date for 200), or `hang` (no answer).
// It counts every request, and records the names asked.
interface Stub {
  url: string;
  asked: string[];
  close: () => Promise<void>;
}

type Answer = { status: 200; created: Date } | { status: number } | 'hang';

function stub(kind: 'npm' | 'pypi', answers: Record<string, Answer>, fallback: Answer = { status: 404 }): Promise<Stub> {
  const asked: string[] = [];
  const hung: ServerResponse[] = [];
  const server = createServer((req: IncomingMessage, res: ServerResponse) => {
    const path = decodeURIComponent((req.url ?? '').split('?')[0]!);
    const name = kind === 'npm' ? path.replace(/^\//, '') : path.replace(/^\/pypi\//, '').replace(/\/json$/, '');
    asked.push(name);
    const answer = answers[name] ?? fallback;
    if (answer === 'hang') {
      hung.push(res);
      return;
    }
    res.statusCode = answer.status;
    if (answer.status !== 200 || !('created' in answer)) {
      res.end(answer.status === 404 ? '{"error":"Not found"}' : 'error');
      return;
    }
    const at = answer.created.toISOString();
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify(kind === 'npm' ? { name, modified: at, 'dist-tags': { latest: '1.0.0' }, versions: { '1.0.0': {} }, time: { created: at, modified: at, '1.0.0': at } } : { info: { name }, releases: { '1.0.0': [{ upload_time_iso_8601: at }] } }));
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo;
      resolve({
        url: `http://127.0.0.1:${port}`,
        asked,
        close: () =>
          new Promise((done) => {
            for (const res of hung) res.destroy();
            server.closeAllConnections();
            server.close(() => done());
          }),
      });
    });
  });
}

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY);

// ---------------------------------------------------------------------------------------------------
// Class units (M-017.AC-01, AC-02, D-01, D-03).

// A Supabase migration, a client file that calls Supabase, and a package.json, each in its own area.
function checklistRepo(): string {
  return repo({
    'supabase/migrations/20260101000000_init.sql': 'create table public.notes (id bigint primary key, owner uuid, body text);\n',
    'web/src/db.ts': "import { createClient } from '@supabase/supabase-js';\n\nexport const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);\n",
    'web/src/page.ts': 'export const title = (name: string) => `Notes of ${name}`;\n',
    'api/package.json': '{\n  "name": "notes-api",\n  "private": true\n}\n',
    'api/server.ts': 'export const port = 8080;\n',
  });
}

test('M-017.AC-01: baseline units prints a unit line per checklist class with a signal file, before every area unit line', async () => {
  const root = checklistRepo();
  await ok(root, ['scan']);
  const out = await fed(root, ['units'], map('supabase', 'web', 'api'));
  const units = lines(out).filter((l) => l.startsWith('unit: '));
  const ids = units.map((l) => l.split(' ')[1]!);
  assert.ok(ids.includes('.#baas'), out);
  assert.ok(ids.includes('.#packages'), out);
  const lastClass = Math.max(ids.indexOf('.#baas'), ids.indexOf('.#packages'));
  const firstArea = ids.findIndex((id) => !/^\.#(?:baas|client-secrets|spend|packages|agent-config)$/.test(id));
  assert.ok(firstArea > lastClass, `every class unit comes before every area unit\n${out}`);
  assert.ok(ids.some((id) => id.startsWith('web#')) && ids.some((id) => id.startsWith('supabase#')), `the area units still run\n${out}`);
});

test('M-017.AC-01: baseline next lists under the spawn line of a class unit its files from every area', async () => {
  const root = checklistRepo();
  await ok(root, ['scan']);
  await fed(root, ['units'], map('supabase', 'web', 'api'));
  const out = await ok(root, ['next', '--max', '20']);
  const baas = spawnFiles(out, '.#baas');
  assert.ok(baas, `a spawn line for .#baas\n${out}`);
  assert.ok(baas.includes('supabase/migrations/20260101000000_init.sql'), `the migration of the supabase area\n${out}`);
  assert.ok(baas.includes('web/src/db.ts'), `the client file of the web area that calls Supabase\n${out}`);
  assert.equal(baas.includes('web/src/page.ts'), false, `no file without a signal\n${out}`);
  const packages = spawnFiles(out, '.#packages');
  assert.deepEqual(packages, ['api/package.json'], out);
});

test('M-017.AC-02: baseline units prints a not run line for each class with no signal file, and the report lists it under Coverage', async () => {
  const root = repo({ 'src/app.ts': 'export const total = (a: number, b: number) => a + b;\n' });
  await ok(root, ['scan']);
  const out = await fed(root, ['units'], map('src'));
  for (const cls of ['baas', 'client-secrets', 'spend', 'packages', 'agent-config']) {
    assert.ok(lines(out).includes(`not run: .#${cls} no signal file`), `${cls}\n${out}`);
    assert.equal(lines(out).some((l) => l.startsWith(`unit: .#${cls} `)), false, out);
  }
  const report = await ok(root, ['report']);
  const path = /^report: (\S+)$/m.exec(report)![1]!;
  const coverage = readFileSync(join(root, path), 'utf8').split('\n## Coverage\n')[1]!.split('\n## ')[0]!;
  assert.match(coverage, /^- \.#baas: not run: no signal file$/m, coverage);
  assert.match(coverage, /^- \.#spend: not run: no signal file$/m, coverage);
  assert.match(coverage, /^- \.#agent-config: not run: no signal file$/m, coverage);
});

test('M-017.AC-02: a path scope names its class units by the scope path', async () => {
  const root = repo({ 'src/app.ts': 'export const total = (a: number, b: number) => a + b;\n', 'src/package.json': '{\n  "name": "app"\n}\n' });
  await ok(root, ['scan', 'src']);
  const out = await fed(root, ['units', 'src'], map('src'));
  assert.ok(lines(out).some((l) => l.startsWith('unit: src#packages ')), out);
  assert.ok(lines(out).includes('not run: src#baas no signal file'), out);
});

// ---------------------------------------------------------------------------------------------------
// The new scan hit classes (M-017.AC-03).

test('M-017.AC-03: baseline scan prints a hit line with its class and line for a public env secret name, an LLM or paid-API call, and a BaaS client call, never the text', async () => {
  const root = repo({
    'web/lib/env.ts': [
      "export const site = process.env.NEXT_PUBLIC_SITE_URL ?? '';",
      'export const admin = process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY;',
      'export const stripe = import.meta.env.VITE_STRIPE_SECRET;',
      '',
    ].join('\n'),
    'web/lib/ai.ts': [
      "import OpenAI from 'openai';",
      '',
      'const client = new OpenAI();',
      "export const ask = (q: string) => client.chat.completions.create({ model: 'gpt-5', messages: [{ role: 'user', content: q }] });",
      '',
    ].join('\n'),
    'web/lib/db.ts': ["import { createClient } from '@supabase/supabase-js';", '', 'export const db = createClient(supabaseUrl, supabaseKey);', ''].join('\n'),
    'jobs/mail.py': ['import resend', '', 'def send(to):', '    return resend.Emails.send({"to": to})', ''].join('\n'),
  });
  const out = await ok(root, ['scan']);
  const hit = (path: string, cls: string) => lines(out).find((l) => l.startsWith(`hit: ${path} ${cls} `));
  assert.equal(hit('web/lib/env.ts', 'public-env-secret'), 'hit: web/lib/env.ts public-env-secret 2,3', out);
  assert.match(hit('web/lib/ai.ts', 'paid-api-call') ?? '', /^hit: web\/lib\/ai\.ts paid-api-call (?:\d+,)*4(?:,\d+)*$/, out);
  assert.match(hit('jobs/mail.py', 'paid-api-call') ?? '', /^hit: jobs\/mail\.py paid-api-call 4$/, out);
  assert.equal(hit('web/lib/db.ts', 'baas-client'), 'hit: web/lib/db.ts baas-client 3', out);
  for (const text of ['SERVICE_ROLE', 'VITE_STRIPE', 'completions', 'createClient', 'Emails']) assert.equal(out.includes(text), false, `no matched text: ${text}\n${out}`);
});

// ---------------------------------------------------------------------------------------------------
// The registry lookup (M-017.AC-04 to AC-06, D-04, D-07, D-08).

const PACKAGE_JSON = [
  '{',
  '  "name": "notes-web",',
  '  "private": true,',
  '  "dependencies": {',
  '    "left-padder-pro": "^1.0.0",',
  '    "fresh-helper": "^0.1.0",',
  '    "steady-lib": "^4.2.0",',
  '    "inhouse-ui": "^2.0.0"',
  '  },',
  '  "devDependencies": {',
  '    "steady-test": "^9.0.0"',
  '  }',
  '}',
  '',
].join('\n');

// inhouse-ui comes from a private registry, by the lockfile.
const PACKAGE_LOCK = JSON.stringify(
  {
    name: 'notes-web',
    lockfileVersion: 3,
    packages: {
      '': { name: 'notes-web' },
      'node_modules/left-padder-pro': { version: '1.0.0', resolved: 'https://registry.npmjs.org/left-padder-pro/-/left-padder-pro-1.0.0.tgz' },
      'node_modules/fresh-helper': { version: '0.1.0', resolved: 'https://registry.npmjs.org/fresh-helper/-/fresh-helper-0.1.0.tgz' },
      'node_modules/steady-lib': { version: '4.2.0', resolved: 'https://registry.npmjs.org/steady-lib/-/steady-lib-4.2.0.tgz' },
      'node_modules/inhouse-ui': { version: '2.0.0', resolved: 'https://npm.internal.example/inhouse-ui/-/inhouse-ui-2.0.0.tgz' },
      'node_modules/steady-test': { version: '9.0.0', resolved: 'https://registry.npmjs.org/steady-test/-/steady-test-9.0.0.tgz', dev: true },
    },
  },
  null,
  2,
);

const REQUIREMENTS = 'requests==2.32.3\nghost-scraper==0.0.1\n';

function lookupRepo(): string {
  return repo({ 'web/package.json': PACKAGE_JSON, 'web/package-lock.json': `${PACKAGE_LOCK}\n`, 'jobs/requirements.txt': REQUIREMENTS, 'web/app.ts': 'export const app = 1;\n' });
}

async function stubs(npm: Record<string, Answer>, pypi: Record<string, Answer>, fallback?: Answer): Promise<{ npm: Stub; pypi: Stub; env: Record<string, string>; close: () => Promise<void> }> {
  const n = await stub('npm', npm, fallback);
  const p = await stub('pypi', pypi, fallback);
  return { npm: n, pypi: p, env: { SPECSTRAL_NPM_REGISTRY: n.url, SPECSTRAL_PYPI_REGISTRY: p.url, SPECSTRAL_REGISTRY_TIMEOUT_MS: '500' }, close: async () => void (await Promise.all([n.close(), p.close()])) };
}

const OLD = { status: 200 as const, created: daysAgo(900) };

test('M-017.AC-04: baseline units prints the lookup line with the count of direct dependencies and the two hosts, and no step but lookup sends a request', async () => {
  const s = await stubs({}, {}, OLD);
  try {
    const root = lookupRepo();
    await ok(root, ['scan'], s.env);
    const out = await fed(root, ['units'], map('web', 'jobs'), s.env);
    // 4 npm names (inhouse-ui comes from a private registry) and 2 PyPI names.
    assert.ok(lines(out).includes('lookup: 6 names (registry.npmjs.org 4, pypi.org 2)'), out);
    const next = await ok(root, ['next', '--max', '20'], s.env);
    assert.ok(spawnFiles(next, '.#packages'), next);
    await ok(root, ['report'], s.env);
    assert.deepEqual([...s.npm.asked, ...s.pypi.asked], [], 'no request before the lookup step');
  } finally {
    await s.close();
  }
});

test('M-017.AC-05: baseline lookup names the manifest line of a direct dependency that the registry lacks and of one first published under 30 days ago, and asks nothing for a private lockfile source', async () => {
  const s = await stubs({ 'left-padder-pro': { status: 404 }, 'fresh-helper': { status: 200, created: daysAgo(3) }, 'steady-lib': OLD, 'steady-test': OLD }, { requests: OLD, 'ghost-scraper': { status: 404 } });
  try {
    const root = lookupRepo();
    await ok(root, ['scan'], s.env);
    await fed(root, ['units'], map('web', 'jobs'), s.env);
    const out = await ok(root, ['lookup'], s.env);
    // No hint for an old package, and none for the private one.
    const hints = lines(out).filter((l) => /^hit: \S+ registry-/.test(l)).sort();
    assert.deepEqual(hints, ['hit: jobs/requirements.txt registry-missing 2', 'hit: web/package.json registry-missing 5', 'hit: web/package.json registry-new 6'], out);
    assert.equal(s.npm.asked.includes('inhouse-ui'), false, `no request for a private lockfile source: ${s.npm.asked.join(', ')}`);
    assert.ok(s.npm.asked.includes('steady-test'), 'a devDependency is a direct dependency');
    assert.equal(lines(out).some((l) => l.startsWith('unreachable: ')), false, out);
  } finally {
    await s.close();
  }
});

test('M-017.AC-06: baseline lookup prints each host it could not reach, exits 0 with no lookup hint, and the packages unit still runs', async () => {
  const s = await stubs({}, {}, 'hang');
  const err = await stub('npm', {}, { status: 503 });
  try {
    const root = lookupRepo();
    const env = { ...s.env, SPECSTRAL_NPM_REGISTRY: err.url };
    await ok(root, ['scan'], env);
    await fed(root, ['units'], map('web', 'jobs'), env);
    const out = await ok(root, ['lookup'], env);
    assert.match(out, /^unreachable: registry\.npmjs\.org\b/m, out);
    assert.match(out, /^unreachable: pypi\.org\b/m, out);
    assert.equal(lines(out).some((l) => /^hit: \S+ registry-/.test(l)), false, out);
    const next = await ok(root, ['next', '--max', '20'], env);
    assert.deepEqual(spawnFiles(next, '.#packages')?.sort(), ['jobs/requirements.txt', 'web/package-lock.json', 'web/package.json'], next);
  } finally {
    await Promise.all([s.close(), err.close()]);
  }
});

test('M-017.AC-06: a host that fails gives no hint, and the other host still gives its hints', async () => {
  const err = await stub('npm', {}, { status: 500 });
  const pypi = await stub('pypi', { requests: OLD, 'ghost-scraper': { status: 404 } });
  try {
    const root = lookupRepo();
    const env = { SPECSTRAL_NPM_REGISTRY: err.url, SPECSTRAL_PYPI_REGISTRY: pypi.url, SPECSTRAL_REGISTRY_TIMEOUT_MS: '500' };
    await ok(root, ['scan'], env);
    await fed(root, ['units'], map('web', 'jobs'), env);
    const out = await ok(root, ['lookup'], env);
    assert.match(out, /^unreachable: registry\.npmjs\.org\b/m, out);
    assert.equal(lines(out).some((l) => l.startsWith('hit: web/package.json registry-')), false, out);
    assert.ok(lines(out).includes('hit: jobs/requirements.txt registry-missing 2'), out);
  } finally {
    await Promise.all([err.close(), pypi.close()]);
  }
});

// ---------------------------------------------------------------------------------------------------
// The finding of a class unit in the report (M-017.AC-07; the eval case review-baseline-checklist runs it).

test('M-017.AC-07: a finding of a class unit is in the report with its class unit named in its Details block', async () => {
  const root = checklistRepo();
  await ok(root, ['scan']);
  await fed(root, ['units'], map('supabase', 'web', 'api'));
  const next = await ok(root, ['next', '--max', '20']);
  assert.ok(spawnFiles(next, '.#baas'), next);
  const ret = [
    'agent: lens .#baas',
    '- lens: security',
    '  location: supabase/migrations/20260101000000_init.sql:1',
    '  quote: create table public.notes',
    '  bug class: rls-missing',
    '  severity: Critical',
    '  confidence: high',
    '  pre-existing: no',
    '  description: the notes table is created with no row level security, so the anon key reads every row',
    '  threat model: any visitor with the public anon key; the Supabase REST API; RLS guards each table',
    '  rationale: no enable row level security follows the create table',
    '  fix: enable row level security on public.notes and add an owner policy',
    'Checked: security; supabase/migrations/20260101000000_init.sql, web/src/db.ts; no runs',
    'Files not read: none',
    '',
  ].join('\n');
  const recorded = await fed(root, ['record'], ret);
  assert.match(recorded, /^finding: F-01 supabase\/migrations\/20260101000000_init\.sql:1 rls-missing \(block 1\)$/m, recorded);
  await ok(root, ['report']);
  const report = readFileSync(join(root, '.specstral/.local/reviews/baseline-root/report.md'), 'utf8');
  assert.match(report, /^\| F-01 \| Critical \|[^\n]*\| supabase\/migrations\/20260101000000_init\.sql:1 \|/m, report);
  assert.match(report, /^### F-01\n\n- Location: supabase\/migrations\/20260101000000_init\.sql:1 [^\n]*\n- Unit: \.#baas$/m, report);
});
