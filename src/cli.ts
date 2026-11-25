import { CliError, refuse } from './issues.ts';
import { runNew } from './commands/new.ts';
import { runSet } from './commands/set.ts';
import { runStatus } from './commands/status.ts';
import { runCheck, type CheckResult } from './commands/check.ts';
import { runQuote } from './commands/quote.ts';
import { runTarget } from './commands/target.ts';
import { runBaseline } from './commands/baseline.ts';
import { runPreToolUseHook } from './hooks/pre-tool-use.ts';
import { runStopHook } from './hooks/stop.ts';
import { VERSION } from './version.ts';

const USAGE = `Usage:
  specstral new <type> [slug] [--in <unit>]
  specstral new M-###
  specstral set <ID> <state> [--approve] [--ac-tests]
  specstral status [ID]
  specstral check [ID]
  specstral quote < lines "[<base>:]<file>:<line> <quote>"
  specstral target [<arg>]
  specstral baseline <scan|units|next|record|report> [<path>] [--budget <n>] [--all-lenses] [--max <n>] [--input <file>]
  specstral --version`;

// Hook scripts are internal subcommands, one per event, so USAGE leaves them out (.specstral/architecture/cli.md ## CLI).
// A wrong hook command exits 1, not 2: exit 2 would block the stop or the tool call, and a
// hook fails open.
const HOOKS: Record<string, (cwd: string) => string> = {
  stop: runStopHook,
  'pre-tool-use': runPreToolUseHook,
};

function runHook(argv: string[], cwd: string): string {
  const hook = argv.length === 1 ? HOOKS[argv[0] ?? ''] : undefined;
  if (!hook) throw refuse('hook', `hook takes one name: ${Object.keys(HOOKS).join(' or ')}.`, 'fix the hook command in the skill frontmatter.');
  return hook(cwd);
}

const VERBS: Record<string, (argv: string[], cwd: string) => string | CheckResult> = {
  new: runNew,
  set: runSet,
  status: runStatus,
  check: runCheck,
  quote: runQuote,
  target: runTarget,
  baseline: runBaseline,
  hook: runHook,
};

export function main(argv: string[], cwd: string): number {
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
    const { text, code } = typeof result === 'string' ? { text: result, code: 0 } : result;
    if (text !== '') process.stdout.write(`${text}\n`);
    return code;
  } catch (error) {
    if (!(error instanceof CliError)) {
      process.stderr.write(`internal: ${(error as Error).message} Next: run specstral check; if the error stays, report it with this message.\n`);
      return 1;
    }
    process.stderr.write(`${error.rule}: ${error.message} Next: ${error.next}\n`);
    if (error.code === 2) process.stderr.write(`${USAGE}\n`);
    return error.code;
  }
}

process.exitCode = main(process.argv.slice(2), process.cwd());
