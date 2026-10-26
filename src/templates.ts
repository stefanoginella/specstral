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

export function renderTemplate(name: string, values: Record<string, string>): string {
  const text = readFileSync(`${templatesDir()}${name}`, 'utf8');
  return text.replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match);
}
