import { parseArgs } from 'node:util';
import { usage } from './issues.ts';

export interface Args {
  positionals: string[];
  in?: string;
  approve: boolean;
  acTests: boolean;
  commit?: string;
  all: boolean;
  checks?: string;
}

// Flags are allowed per verb; anything else is a usage error.
export function parse(argv: string[], allowed: Array<'in' | 'approve' | 'ac-tests' | 'commit' | 'all' | 'checks'>): Args {
  const options = {
    in: { type: 'string' },
    approve: { type: 'boolean' },
    'ac-tests': { type: 'boolean' },
    commit: { type: 'string' },
    all: { type: 'boolean' },
    checks: { type: 'string' },
  } as const;
  let values: { in?: string; approve?: boolean; 'ac-tests'?: boolean; commit?: string; all?: boolean; checks?: string };
  let positionals: string[];
  try {
    ({ values, positionals } = parseArgs({ args: argv, options, allowPositionals: true, strict: true }));
  } catch (error) {
    throw usage((error as Error).message.split('\n')[0] ?? 'bad arguments');
  }
  for (const flag of Object.keys(values)) {
    if (!allowed.includes(flag as 'in')) throw usage(`--${flag} is not an option of this verb.`);
  }
  return { positionals, in: values.in, approve: values.approve ?? false, acTests: values['ac-tests'] ?? false, commit: values.commit, all: values.all ?? false, checks: values.checks };
}
