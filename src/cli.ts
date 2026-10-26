import { VERSION } from './version.ts';

const USAGE = `Usage:
  specstral new <type> [slug] [--in <unit>]
  specstral set <ID> <state> [--approve] [--ac-tests]
  specstral status [ID]
  specstral check [ID]
  specstral --version`;

export function main(argv: string[]): number {
  const [verb] = argv;
  if (verb === '--version') {
    process.stdout.write(`${VERSION}\n`);
    return 0;
  }
  if (verb === '--help' || verb === '-h') {
    process.stdout.write(`${USAGE}\n`);
    return 0;
  }
  process.stderr.write(`${verb === undefined ? 'usage: no verb given' : `usage: unknown verb "${verb}"`}\n${USAGE}\n`);
  return 2;
}

process.exitCode = main(process.argv.slice(2));
