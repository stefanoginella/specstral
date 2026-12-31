import type { Doc } from './markdown.ts';
import type { Issue } from './issues.ts';
import type { Value } from './yaml.ts';

// Frontmatter and config.yaml contracts (.specstral/architecture/file-contracts.md ## Frontmatter and section contracts, .specstral/architecture/project-files.md ## config.yaml).

export type FileKind = 'initiative' | 'milestone' | 'report' | 'quick' | 'research' | 'config';

export const STATES = {
  I: ['active', 'released'],
  M: ['planned', 'defined', 'building', 'done'],
  Q: ['planned', 'defined', 'building', 'done', 'released'],
} as const;

export const MILESTONE_TYPES = ['feature', 'guard', 'spike', 'docs', 'design'];
export const QUICK_TYPES = ['feature', 'docs', 'guard'];
export const RIGORS = ['lean', 'strict'];
export const CHANGELOG_TYPES = ['Added', 'Changed', 'Deprecated', 'Removed', 'Fixed', 'Security'];
export const AGENT_ROLES = ['lean', 'strict', 'strict_deep', 'review_lead', 'mechanical'];
export const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];

type Shape = 'scalar' | 'list' | 'map';

interface Spec {
  shape: Shape;
  // Required in every state, or in every state except `planned`.
  required?: 'always' | 'after-planned';
  // Returns an error message for a bad value.
  check?: (value: string) => string | undefined;
}

const oneOf = (values: readonly string[]) => (v: string) => (values.includes(v) ? undefined : `"${v}" is not one of ${values.join(', ')}`);
const pattern = (re: RegExp, what: string) => (v: string) => (re.test(v) ? undefined : `"${v}" is not ${what}`);

export const AC_TEST_COMMIT = /^([0-9a-f]{40}|[0-9a-f]{64}) ([0-9a-f]{12})$/;

function validDate(v: string): string | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  const date = match ? new Date(`${v}T00:00:00Z`) : undefined;
  return date && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(v) ? undefined : `"${v}" is not a YYYY-MM-DD date`;
}

const changelog = (v: string) =>
  new RegExp(`^(${CHANGELOG_TYPES.join('|')}): \\S`).test(v) ? undefined : `"${v}" is not "<Type>: <one line>" with Type one of ${CHANGELOG_TYPES.join(', ')}`;

const ID = { shape: 'scalar', required: 'always' } as const;
const TITLE = { shape: 'scalar', required: 'always' } as const;
const RIGOR = { shape: 'scalar', required: 'always', check: oneOf(RIGORS) } as const;
const SPEC_HASH = { shape: 'scalar', required: 'after-planned', check: pattern(/^[0-9a-f]{64}$/, 'a sha256 hex') } as const;
const AC_TESTS = { shape: 'list', check: pattern(AC_TEST_COMMIT, '"<commit> <hash12>"') } as const;
const CHANGELOG = { shape: 'list', check: changelog } as const;

export const SCHEMAS: Record<FileKind, Record<string, Spec>> = {
  initiative: { id: ID, title: TITLE, status: { shape: 'scalar', required: 'always', check: oneOf(STATES.I) } },
  milestone: {
    id: ID,
    title: TITLE,
    type: { shape: 'scalar', required: 'always', check: oneOf(MILESTONE_TYPES) },
    rigor: RIGOR,
    uat: { shape: 'scalar', required: 'after-planned', check: oneOf(['yes', 'no']) },
    status: { shape: 'scalar', required: 'always', check: oneOf(STATES.M) },
    spec_hash: SPEC_HASH,
    ac_test_commits: AC_TESTS,
  },
  report: { id: ID, changelog: CHANGELOG },
  quick: {
    id: ID,
    title: TITLE,
    type: { shape: 'scalar', required: 'always', check: oneOf(QUICK_TYPES) },
    rigor: RIGOR,
    status: { shape: 'scalar', required: 'always', check: oneOf(STATES.Q) },
    spec_hash: SPEC_HASH,
    ac_test_commits: AC_TESTS,
    changelog: CHANGELOG,
  },
  research: { id: ID, title: TITLE, date: { shape: 'scalar', required: 'always', check: validDate } },
  config: {
    default_branch: { shape: 'scalar', check: pattern(/^[^\s~^:?*[\\]+$/, 'a branch name') },
    default_rigor: { shape: 'scalar', check: oneOf(RIGORS) },
    version_scheme: { shape: 'scalar', check: oneOf(['semver', 'none']) },
    version_files: { shape: 'list' },
    kept_docs: { shape: 'list' },
    agents: { shape: 'map' },
    // Its value: the workspace rule of check (.specstral/architecture/workspace.md ## Layout).
    workspace: { shape: 'scalar' },
  },
};

function shapeOf(value: Value): Shape {
  if (typeof value === 'string') return 'scalar';
  return Array.isArray(value) ? 'list' : 'map';
}

function checkAgents(value: Value): string[] {
  if (typeof value === 'string' || Array.isArray(value)) return [];
  return Object.entries(value).flatMap(([role, setting]) => {
    if (!AGENT_ROLES.includes(role)) return [`agents.${role}: unknown role; roles are ${AGENT_ROLES.join(', ')}`];
    const match = typeof setting === 'string' ? /^\S+ (\S+)$/.exec(setting) : null;
    if (!match || !EFFORTS.includes(match[1] ?? '')) return [`agents.${role}: "${String(setting)}" is not "<model> <effort>" with effort one of ${EFFORTS.join(', ')}`];
    return [];
  });
}

// YAML subset errors, unknown and missing fields, wrong shapes, and bad values.
export function validateFrontmatter(kind: FileKind, doc: Doc, path: string): Issue[] {
  const issues: Issue[] = [];
  const error = (line: number | undefined, message: string, next: string) =>
    issues.push({ level: 'error', path, line, rule: kind === 'config' ? 'config' : 'frontmatter', message, next });

  for (const e of doc.yamlErrors) error(e.line, e.message, 'write the restricted YAML subset.');
  if (kind !== 'config' && !doc.hasFrontmatter && doc.yamlErrors.length === 0) {
    error(1, 'no frontmatter.', 'start the file with the "---" frontmatter of its template.');
    return issues;
  }

  const schema = SCHEMAS[kind];
  const status = doc.fields.find((f) => f.key === 'status')?.value;
  for (const f of doc.fields) {
    const spec = schema[f.key];
    if (!spec) {
      error(f.line, `unknown field "${f.key}".`, `remove it; the fields are ${Object.keys(schema).join(', ')}.`);
      continue;
    }
    if (shapeOf(f.value) !== spec.shape) {
      error(f.line, `"${f.key}" must be a ${spec.shape}.`, `write "${f.key}" as a ${spec.shape}.`);
      continue;
    }
    const values = typeof f.value === 'string' ? [f.value] : Array.isArray(f.value) ? f.value : [];
    for (const value of values) {
      const problem = spec.check?.(value);
      if (problem) error(f.line, `${f.key}: ${problem}.`, `fix the value of "${f.key}".`);
    }
    if (f.key === 'agents') for (const problem of checkAgents(f.value)) error(f.line, `${problem}.`, 'fix the agent role.');
  }
  // A YAML error hides its field, so missing fields are reported only for clean YAML.
  for (const [key, spec] of doc.yamlErrors.length > 0 ? [] : Object.entries(schema)) {
    if (doc.fields.some((f) => f.key === key)) continue;
    if (spec.required === 'always' || (spec.required === 'after-planned' && typeof status === 'string' && status !== 'planned')) {
      const owner = ['status', 'spec_hash'].includes(key) ? 'run specstral set to write it.' : `add "${key}".`;
      error(undefined, `missing field "${key}".`, owner);
    }
  }
  return issues;
}
