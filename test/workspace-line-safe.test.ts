import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// M-019 D-08 (M-014 F-77, B-073): every client git command that the `- Workspace:` line names runs in
// the safe read form, the secret-file listing included, and `ls-files` takes only the modes that hash
// no file, so no client clean filter runs: -c, -o, --exclude-standard, and -z.

const COPIES = ['references/workspace.md', ...readdirSync(join(ROOT, 'plugin/agents')).filter((n) => n.endsWith('.md')).sort().map((n) => `agents/${n}`)];
const LS_FILES_MODES = ['c', 'o', 'z', 'exclude-standard'];

function workspaceLine(file: string): string {
  const line = readFileSync(join(ROOT, 'plugin', file), 'utf8').split('\n').find((l) => l.startsWith('- Workspace: '));
  assert.ok(line, `${file} has no - Workspace: line`);
  return line;
}

// The code spans of a line.
const spans = (line: string) => [...line.matchAll(/`([^`]+)`/g)].map((m) => m[1] ?? '');

// The subcommand of a git command span and the tokens after it; undefined for a span that is no git
// command or names only the global options.
function command(span: string): { global: string[]; sub: string; args: string[] } | undefined {
  const tokens = span.trim().split(/\s+/);
  if (tokens[0] !== 'git') return undefined;
  let i = 1;
  while (i < tokens.length && tokens[i]!.startsWith('-')) i += tokens[i] === '-C' || tokens[i] === '-c' ? 2 : 1;
  if (i >= tokens.length) return undefined;
  return { global: tokens.slice(1, i), sub: tokens[i]!, args: tokens.slice(i + 1) };
}

// The ls-files modes of the option tokens: each letter of a short option, and each long option name.
const modes = (args: string[]) => args.filter((a) => a.startsWith('-') && a !== '--').flatMap((a) => (a.startsWith('--') ? [a.slice(2)] : [...a.slice(1)]));

test('M-019.AC-08: each client git command of the - Workspace: line in workspace.md and each agent file carries -c core.fsmonitor=false and --no-optional-locks, the secret-file listing included', () => {
  assert.equal(COPIES.length, 10, COPIES.join(' '));
  for (const file of COPIES) {
    const commands = spans(workspaceLine(file)).flatMap((s) => {
      const c = command(s);
      return c && c.global.includes('-C') ? [{ span: s, ...c }] : [];
    });
    assert.ok(commands.some((c) => c.sub === 'ls-files'), `${file}: no secret-file listing`);
    for (const c of commands) {
      const global = c.global.join(' ');
      assert.ok(global.includes('-c core.fsmonitor=false'), `${file}: ${c.span}`);
      assert.ok(c.global.includes('--no-optional-locks'), `${file}: ${c.span}`);
    }
  }
});

test('M-019.AC-08: each ls-files of the - Workspace: line uses only the modes -c, -o, --exclude-standard, and -z, and the line names each of them', () => {
  for (const file of COPIES) {
    const line = workspaceLine(file);
    const lsFiles = spans(line).flatMap((s) => {
      const c = command(s);
      return c?.sub === 'ls-files' ? [c] : [];
    });
    assert.ok(lsFiles.length > 0, `${file}: no ls-files`);
    const named = new Set<string>();
    for (const c of lsFiles) {
      for (const mode of modes(c.args)) {
        assert.ok(LS_FILES_MODES.includes(mode), `${file}: ls-files mode ${mode}`);
        named.add(mode);
      }
    }
    for (const s of spans(line).filter((x) => /^-{1,2}[\w-]+$/.test(x))) for (const mode of modes([s])) named.add(mode);
    assert.deepEqual(LS_FILES_MODES.filter((m) => !named.has(m)), [], `${file}: the line does not name each ls-files mode`);
  }
});

// M-023.AC-05 (M-019 F-13, F-113, D-01): the - Workspace: line of workspace.md names the client ref
// reads rev-parse, symbolic-ref with one ref, and merge-base in the safe read form, and says that
// every client git command runs with -C '<path>' and none after a cd into the client folder. The
// prompt lint rule workspace keeps the agent copies equal to it.

// The sentences of a line, split at a ". " before a capital letter outside code spans.
function sentences(line: string): string[] {
  const parts = line.split(/(`[^`]*`)/);
  const out: string[] = [''];
  for (const part of parts) {
    if (part.startsWith('`')) {
      out[out.length - 1] += part;
      continue;
    }
    const pieces = part.split(/(?<=\.)\s+(?=[A-Z])/);
    out[out.length - 1] += pieces[0] ?? '';
    for (const piece of pieces.slice(1)) out.push(piece);
  }
  return out;
}

// A git span with -C '<path>' and the safe read flags.
const safeSpan = (s: string) => {
  const c = command(s);
  return c !== undefined && c.global.includes('-C') && c.global.join(' ').includes('-c core.fsmonitor=false') && c.global.includes('--no-optional-locks');
};
const safePrefix = (s: string) => s.startsWith("git -C '<path>' ") && s.includes('-c core.fsmonitor=false') && s.includes('--no-optional-locks');

test('M-023.AC-05: the - Workspace: line of workspace.md names rev-parse, symbolic-ref with one ref, and merge-base as client reads in the safe read form, and says that every client git command runs with -C and none after a cd into the client folder', () => {
  const line = workspaceLine('references/workspace.md');
  const all = sentences(line);
  // A read is in the safe form when its span is a safe git command, or when it is a bare span of a
  // sentence that holds the safe-form prefix span.
  const read = (sub: string): Array<{ span: string; sentence: string }> =>
    all.flatMap((sentence) =>
      spans(sentence).flatMap((span) => {
        const c = command(span);
        if (c?.sub === sub && safeSpan(span)) return [{ span: c.args.join(' '), sentence }];
        if (span.split(/\s+/)[0] === sub && spans(sentence).some(safePrefix)) return [{ span: span.split(/\s+/).slice(1).join(' '), sentence }];
        return [];
      }),
    );
  for (const sub of ['rev-parse', 'merge-base']) assert.ok(read(sub).length > 0, `no ${sub} read in the safe form:\n${line}`);
  const symbolic = read('symbolic-ref');
  assert.ok(symbolic.length > 0, `no symbolic-ref read in the safe form:\n${line}`);
  // Its read form: one ref (a write names two), as the span's one argument or in the words after it.
  const oneRef = ({ span, sentence }: { span: string; sentence: string }) => {
    const refs = span.split(/\s+/).filter((t) => t !== '' && !t.startsWith('-'));
    return refs.length === 1 || (refs.length === 0 && /`symbolic-ref[^`]*` with one ref\b/.test(sentence));
  };
  assert.ok(symbolic.some(oneRef), `symbolic-ref is not named with one ref:\n${line}`);
  // The -C rule and the no-cd rule, in one sentence.
  assert.ok(
    all.some((s) => /\b(every|each|all)\b[^.]*\bgit\b/i.test(s) && s.includes("-C '<path>'") && /\bcd\b/.test(s) && /\b(never|none|no|not)\b/i.test(s)),
    `the line does not say that every client git command runs with -C '<path>' and none after a cd:\n${line}`,
  );
});
