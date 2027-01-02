import { CliError, refuse } from './issues.ts';
import { runBacklog } from './commands/backlog.ts';
import { runNew } from './commands/new.ts';
import { runSet } from './commands/set.ts';
import { runStatus } from './commands/status.ts';
import { runCheck, type CheckResult } from './commands/check.ts';
import { runQuote } from './commands/quote.ts';
import { runTarget } from './commands/target.ts';
import { runResult } from './commands/result.ts';
import { runBaseline } from './commands/baseline.ts';
import { runWorkspace } from './commands/workspace.ts';
import { runPreCompactHook, runSessionStartHook } from './hooks/compaction.ts';
import { runGuardClientHook, runGuardHook } from './hooks/guard.ts';
import { runPreToolUseHook } from './hooks/pre-tool-use.ts';
import { runStopHook } from './hooks/stop.ts';
import { VERSION } from './version.ts';

const USAGE = `Usage:
  specstral new <type> [slug] [--in <unit>]
  specstral new M-###
  specstral set <ID> <state> [--approve] [--ac-tests [--commit <sha>]]
  specstral status [ID]
  specstral check [ID]
  specstral backlog [--all]
  specstral quote < lines "[<base>:]<file>:<line> <quote>"
  specstral result add <ID> <step> reviewer '<lens set>' [--checks F-##,F-##] < result
  specstral result add <ID> <step> verifier <F-##> <any|reproduce|trace|spec> < result
  specstral result add <ID> <step> merger < groups
  specstral result add <ID> <step> <test-writer|implementer|checker|explorer|review-lead> < result
  specstral result list <ID> <step>
  specstral result progress <ID>
  specstral target [<arg>]
  specstral baseline <scan|units|lookup|next|record|report> [<path>] [--budget <n>] [--all-lenses] [--max <n>] [--input <file>]
  specstral workspace release <ID>
  specstral workspace release Q-### Q-### …
  specstral --version`;

// Hook scripts are internal subcommands, so USAGE leaves them out (.specstral/architecture/cli.md ## CLI).
// A wrong hook command exits 1, not 2: exit 2 would block the stop or the tool call, and a
// hook fails open.
const HOOKS: Record<string, (cwd: string) => string> = {
  stop: runStopHook,
  'pre-tool-use': runPreToolUseHook,
  guard: runGuardHook,
  'guard-client': runGuardClientHook,
  'pre-compact': runPreCompactHook,
  'session-start': runSessionStartHook,
};

function runHook(argv: string[], cwd: string): string {
  const hook = argv.length === 1 ? HOOKS[argv[0] ?? ''] : undefined;
  if (!hook) throw refuse('hook', `hook takes one name: ${Object.keys(HOOKS).join(', ')}.`, 'fix the hook command in the skill frontmatter, or in hooks/hooks.json of the plugin.');
  return hook(cwd);
}

const VERBS: Record<string, (argv: string[], cwd: string) => string | CheckResult | Promise<CheckResult>> = {
  new: runNew,
  set: runSet,
  status: runStatus,
  check: runCheck,
  backlog: runBacklog,
  quote: runQuote,
  result: runResult,
  target: runTarget,
  baseline: runBaseline,
  workspace: runWorkspace,
  hook: runHook,
};

// The error of a verb: a CliError with its rule and Next: line, else an internal error.
function failed(error: unknown): number {
  if (!(error instanceof CliError)) {
    process.stderr.write(`internal: ${(error as Error).message} Next: run specstral check; if the error stays, report it with this message.\n`);
    return 1;
  }
  process.stderr.write(`${error.rule}: ${error.message} Next: ${error.next}\n`);
  if (error.code === 2) process.stderr.write(`${USAGE}\n`);
  return error.code;
}

function written(result: string | CheckResult): number {
  const { text, code, warning = '' }: CheckResult = typeof result === 'string' ? { text: result, code: 0 } : result;
  if (text !== '') process.stdout.write(`${text}\n`);
  if (warning !== '') process.stderr.write(`${warning}\n`);
  return code;
}

// A verb that sends requests (baseline lookup) returns a promise; every other verb runs at once.
export function main(argv: string[], cwd: string): number | Promise<number> {
  const [verb, ...rest] = argv;
  if (verb === '--version') {
    process.stdout.write(`${VERSION}\n`);
    return 0;
  }
  if (verb === '--help' || verb === '-h') {
    process.stdout.write(`${USAGE}\n`);
    return 0;
  }
  const command = verb === undefined ? undefined : VERBS[verb];
  if (!command) {
    process.stderr.write(`${verb === undefined ? 'usage: no verb given' : `usage: unknown verb "${verb}"`}\n${USAGE}\n`);
    return 2;
  }
  try {
    const result = command(rest, cwd);
    return result instanceof Promise ? result.then(written, failed) : written(result);
  } catch (error) {
    return failed(error);
  }
}

// The working directory, or undefined when it cannot be read (a macOS privacy denial throws EPERM).
function workingDir(): string | undefined {
  try {
    return process.cwd();
  } catch {
    return undefined;
  }
}

// A hook fails open (.specstral/architecture/cli.md ## Hooks): without a working directory it allows
// the stop or the edit, with no output. A wrong hook command is still refused before any cwd use;
// another verb keeps the error of process.cwd().
const argv = process.argv.slice(2);
const cwd = workingDir();
const known = argv[0] === 'hook' && argv.length === 2 && Object.hasOwn(HOOKS, argv[1] ?? '');
const code = cwd !== undefined ? main(argv, cwd) : known ? 0 : main(argv, argv[0] === 'hook' ? '' : process.cwd());
if (typeof code === 'number') process.exitCode = code;
else void code.then((c) => (process.exitCode = c));
