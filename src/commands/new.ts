import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from '../args.ts';
import { writableProject } from '../context.ts';
import { defaultBranch, unmergedBranches } from '../git.ts';
import { allocate, type IdType } from '../ids.ts';
import { refuse, usage } from '../issues.ts';
import { SLUG, SLUG_MAX } from '../project.ts';
import { renderTemplate } from '../templates.ts';

const TYPES = ['I', 'M', 'Q', 'R', 'B'];

function today(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function runNew(argv: string[], cwd: string): string {
  const args = parse(argv, ['in']);
  const [rawType, slug, ...rest] = args.positionals;
  const type = rawType?.toUpperCase();
  if (!type || !TYPES.includes(type)) throw usage(`the type must be one of ${TYPES.join(', ')}.`);
  if (rest.length > 0) throw usage(`unexpected argument "${rest[0]}".`);
  if (type === 'B') {
    if (slug !== undefined) throw usage('B takes no slug; the skill writes the backlog row.');
  } else {
    if (slug === undefined) throw usage(`${type} needs a slug, for example: specstral new ${type} guest-checkout.`);
    if (!SLUG.test(slug) || slug.length > SLUG_MAX) throw usage(`the slug "${slug}" must match [a-z0-9]+(-[a-z0-9]+)* and have at most ${SLUG_MAX} chars.`);
  }
  if (type === 'M' && args.in === undefined) throw usage('M needs --in I-###.');
  if (type !== 'M' && args.in !== undefined) throw usage('only M takes --in.');
  if (args.in !== undefined && !/^I-\d{3,}$/.test(args.in)) throw usage(`--in needs an initiative ID (I-###), not "${args.in}".`);

  const project = writableProject(cwd);
  const values = { title: (slug ?? '').replaceAll('-', ' '), rigor: project.configValue('default_rigor') ?? 'lean', type: 'feature' };

  if (type === 'I') {
    const active = project.units.find((u) => u.type === 'I' && project.status(u) === 'active');
    if (active) throw refuse('one-active-initiative', `${active.id} is active.`, `release ${active.id} first (/specstral:release ${active.id}).`);
    const base = defaultBranch(project.root, project.configValue('default_branch'));
    const branch = unmergedBranches(project.root, base).find((b) => /^i-\d{3,}-/.test(b));
    if (branch) throw refuse('one-active-initiative', `the initiative branch ${branch} is not merged into ${base}.`, `git switch ${branch}, then release its initiative.`);
  }
  let parentDir = '';
  if (type === 'M') {
    const initiative = project.unit(args.in ?? '');
    if (!initiative || initiative.type !== 'I') throw refuse('unknown-unit', `${args.in} is not in this working tree.`, 'check the ID with specstral status, or switch to its branch.');
    const status = project.status(initiative);
    if (status !== 'active') throw refuse('initiative-not-active', `${initiative.id} is ${status ?? 'without a status'}; only an active initiative takes milestones.`, 'add the milestone to the active initiative, or run /specstral:plan.');
    parentDir = initiative.dir;
  }

  return allocate(project.root, type as IdType, (id) => {
    const name = `${id}-${slug}`;
    const targets: Record<string, { dir: string; file: string; template: string; status: string }> = {
      I: { dir: join(project.dir, 'initiatives', name), file: 'plan.md', template: 'initiative-plan.md', status: 'active' },
      M: { dir: join(parentDir, 'milestones', name), file: 'spec.md', template: 'milestone-spec.md', status: 'planned' },
      Q: { dir: join(project.dir, 'quick'), file: `${name}.md`, template: 'quick.md', status: 'planned' },
      R: { dir: join(project.dir, 'research'), file: `${name}.md`, template: 'research.md', status: '' },
    };
    const target = targets[type];
    if (!target) return id;
    mkdirSync(target.dir, { recursive: true });
    const path = join(target.dir, target.file);
    writeFileSync(path, renderTemplate(target.template, { ...values, id, status: target.status, date: today() }), { flag: 'wx' });
    return `${id} ${project.rel(path)}`;
  });
}
