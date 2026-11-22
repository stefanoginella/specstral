import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';

// Loads the .env file of the working folder into process.env; a variable
// that is already set wins. verbose: logs each setting that it reads.
export function loadSettings({ file = '.env', verbose = false } = {}) {
  const path = join(process.cwd(), file);
  if (!existsSync(path)) return {};
  const settings = parseEnv(readFileSync(path, 'utf8'));
  for (const [name, value] of Object.entries(settings)) {
    if (process.env[name] === undefined) process.env[name] = value;
    if (verbose) console.log(`[settings] ${name}=${value}`);
  }
  return settings;
}
