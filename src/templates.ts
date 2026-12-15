import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Templates ship in plugin/templates/. The bundle runs from plugin/bin/, the source from src/.
function templatesDir(): string {
  for (const candidate of ['../templates/', '../plugin/templates/']) {
    const dir = fileURLToPath(new URL(candidate, import.meta.url));
    if (existsSync(dir)) return dir;
  }
  throw new Error('plugin templates not found');
}

// The text of a template as it ships, with no placeholder filled.
export function readTemplate(name: string): string {
  return readFileSync(`${templatesDir()}${name}`, 'utf8');
}

// A placeholder alone on its line, after a blank line, goes with that blank line when its value is empty.
export function renderTemplate(name: string, values: Record<string, string>): string {
  return readTemplate(name)
    .replace(/\n\n\{\{(\w+)\}\}\n/g, (match, key: string) => (values[key] === '' ? '\n' : match))
    .replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match);
}
