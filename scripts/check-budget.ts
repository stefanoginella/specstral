import { execFileSync } from 'node:child_process';
import { ROOT } from './build.ts';

// Commands are user-only, so the plugin adds almost no always-loaded context (.specstral/architecture/principles.md ## Artifacts and context).
// `claude plugin details` also counts user-only skill descriptions, so this cap is above the real load.
export const ALWAYS_ON_CAP = 1000;

export function parseAlwaysOn(output: string): number | undefined {
  const match = /Always-on:\s+~?([\d,]+)\s+tok/.exec(output);
  return match?.[1] === undefined ? undefined : Number(match[1].replaceAll(',', ''));
}

if (import.meta.main) {
  const output = execFileSync('claude', ['--plugin-dir', './plugin', 'plugin', 'details', 'specstral'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  const tokens = parseAlwaysOn(output);
  if (tokens === undefined) {
    console.error(`budget: cannot read the always-on cost. Next: fix the parser for this output:\n${output}`);
    process.exit(1);
  }
  if (tokens > ALWAYS_ON_CAP) {
    console.error(`budget: always-on cost is ~${tokens} tok, cap ${ALWAYS_ON_CAP}. Next: shorten skill descriptions or make the skill user-only.`);
    process.exit(1);
  }
  console.log(`budget: always-on ~${tokens} tok (cap ${ALWAYS_ON_CAP})`);
}
