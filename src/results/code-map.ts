import { realpathSync, statSync } from 'node:fs';
import { isAbsolute, join, posix, relative, sep } from 'node:path';
import { done, unwrap, type Read } from './form.ts';
import { CHECK, readFields, type Entry, type Form, type Work } from './work.ts';

// The reader of the code map of an explorer: the code map part of plugin/agents/explorer.md ## Return, with the
// problem lines of .specstral/architecture/code-map.md ## Form. The caller redacts the texts and the problem lines.

export const EXPLORER = 'explorer';
// The kinds of an entry: the names of the lines of `result list`, in the order of that list.
export const MAP_KINDS = ['file', 'new file', 'doc', 'major HOW choice', 'unknown', 'tests'] as const;
export type MapKind = (typeof MAP_KINDS)[number];
// The kinds whose entries have a path, which is their name.
export const PATH_KINDS: readonly MapKind[] = ['file', 'new file', 'doc', 'tests'];

export interface CodeMap extends Pick<Work, 'texts' | 'rotate'> {
  // In the order of the input.
  entries: Entry<MapKind>[];
}

// The fields with the kind of their entries; none for the free text, which stands only in the file.
const KIND_OF: Record<string, MapKind | undefined> = { files: 'file', 'new files': 'new file', tests: 'tests', docs: 'doc', 'major HOW choices': 'major HOW choice', map: undefined, unknown: 'unknown' };
const FORM: Form = { fields: Object.keys(KIND_OF), once: Object.keys(KIND_OF), single: ['map'], whole: ['map'], optional: [] };

// True for a file below the root, also behind links that stay there. Only its metadata is read, because the path can
// be a secret file.
function isProjectFile(root: string, path: string): boolean {
  if (isAbsolute(path) || posix.normalize(path).split('/')[0] === '..') return false;
  try {
    const rel = relative(realpathSync(root), realpathSync(join(root, path)));
    return !isAbsolute(rel) && rel.split(sep)[0] !== '..' && statSync(join(root, path)).isFile();
  } catch {
    return false;
  }
}

// `client`: the path of the client repo from the root in workspace mode, without its trailing slash.
export function readCodeMap(input: string, root: string, client: string | undefined): Read<CodeMap> {
  const problems: string[] = [];
  const { values, texts, rotate } = readFields(input, FORM, problems);
  const entries: Entry<MapKind>[] = [];
  for (const { field, at, text, refused } of values) {
    const kind = KIND_OF[field];
    if (kind === undefined || refused) continue;
    if (!PATH_KINDS.includes(kind)) {
      entries.push({ kind, text });
      continue;
    }
    const [, given = '', why = ''] = CHECK.exec(text) ?? [];
    const path = unwrap(given);
    if (path === '') problems.push(`${at}: is not "<path>: <text>"`);
    else if (kind !== 'new file' && !isProjectFile(root, path)) problems.push(`${at}: ${path} is no file of the project${client === undefined ? '' : ` or of the client repo, whose files start with ${client}/`}`);
    entries.push({ kind, name: path, text: why });
  }
  return done(problems, () => ({ entries, texts, rotate }));
}
