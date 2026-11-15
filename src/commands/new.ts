import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from '../args.ts';
import { writableProject } from '../context.ts';
import { defaultBranch, unmergedBranches } from '../git.ts';
import { allocate, type IdType } from '../ids.ts';
import { refuse, usage } from '../issues.ts';
import { contentLines, findSection, parseDoc } from '../markdown.ts';
import { OPEN_QUESTION, SLUG, SLUG_MAX, indexRow, rowProblems, type Project, type Unit } from '../project.ts';
import { renderTemplate } from '../templates.ts';

const TYPES = ['I', 'M', 'Q', 'R', 'B'];

function today(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

// The `- <id>:` lines of `## Open questions` in plan.md: the questions without the prefix,
// and the 0-based lines to remove. The whole section goes when no other line is left, also
// when it was already empty.
function openQuestions(path: string, raw: string, id: string): { questions: string[]; remove: Set<number> } {
  const doc = parseDoc(path, raw);
  const section = findSection(doc, 'Open questions');
  const remove = new Set<number>();
  if (!section) return { questions: [], remove };
  const content = contentLines(doc, section);
  const own = content.flatMap((line) => {
    const match = OPEN_QUESTION.exec(line.text);
    return match?.[1] === id ? [{ index: line.line - 1, question: match[2] ?? '' }] : [];
  });
  const lines = own.length === content.length ? Array.from({ length: section.end - section.start }, (_, i) => section.start + i) : own.map((q) => q.index);
  for (const line of lines) remove.add(line);
  return { questions: own.map((q) => q.question), remove };
}

// `new M-###`: the folder and a `planned` spec.md of a milestone row, from the row's cells
// and its open questions; then the row becomes its index row (.specstral/architecture/work-units.md ## States, .specstral/architecture/cli.md ## CLI).
function createFromRow(project: Project, id: string): string {
  const row = project.row(id);
  if (!row) throw refuse('milestone-row', `${id} has no row in ## Milestones of an initiative plan.md in this working tree.`, 'add the row with /specstral:plan, or switch to the initiative branch.');
  const other = project.units.find((u) => u.type === 'M' && u.id === id && u.parent !== row.initiative);
  if (other) throw refuse('duplicate-id', `${id} is also the folder ${project.rel(other.dir)} of another initiative.`, `allocate a new ID with specstral new M --in ${row.initiative}, and write it in the row.`);
  const folder = project.milestones(row.initiative).find((u) => u.id === id);
  if (row.index) throw refuse('milestone-row', `${id} is already an index row${folder ? `; its folder is ${project.rel(folder.dir)}` : ''}.`, folder ? `edit ${project.rel(folder.file)}.` : 'restore the folder from git (specstral check names the problem).');
  if (folder) throw refuse('milestone-row', `${id} already has the folder ${project.rel(folder.dir)}.`, `turn its row into the index row ${indexRow(id, folder.slug)}, and edit ${project.rel(folder.file)}.`);
  const initiative = project.unit(row.initiative) as Unit;
  const status = project.status(initiative);
  if (status !== 'active') throw refuse('initiative-not-active', `${initiative.id} is ${status ?? 'without a status'}; only an active initiative starts milestones.`, 'add the milestone to the active initiative with /specstral:plan.');
  const { problems } = rowProblems(row);
  if (problems.length > 0) throw refuse('milestone-row', problems.join(' '), `fix the row in ${project.rel(initiative.file)}; specstral check ${id} lists the problems.`);

  const dir = join(initiative.dir, 'milestones', `${id}-${row.slug}`);
  mkdirSync(dir, { recursive: true });
  const path = join(dir, 'spec.md');
  const raw = readFileSync(initiative.file, 'utf8');
  const { questions, remove } = openQuestions(initiative.file, raw, id);
  const values = { id, title: row.slug.replaceAll('-', ' '), type: row.type, rigor: row.rigor, status: 'planned', goal: row.goal, scope: row.scope, questions: questions.map((q) => `- ${q}`).join('\n') };
  writeFileSync(path, renderTemplate('milestone-spec.md', values), { flag: 'wx' });
  const lines = raw.split('\n');
  const old = lines[row.line - 1] ?? '';
  lines[row.line - 1] = indexRow(id, row.slug) + (old.endsWith('\r') ? '\r' : '');
  writeFileSync(initiative.file, lines.filter((_, i) => !remove.has(i)).join('\n'));
  return `${id} ${project.rel(path)}`;
}

export function runNew(argv: string[], cwd: string): string {
  const args = parse(argv, ['in']);
  const [type, slug, ...rest] = args.positionals;
  if (type !== undefined && /^M-\d{3,}$/.test(type)) {
    if (slug !== undefined) throw usage(`unexpected argument "${slug}"; ${type} takes no slug, the row holds it.`);
    if (args.in !== undefined) throw usage(`${type} takes no --in; the row names its initiative.`);
    return createFromRow(writableProject(cwd), type);
  }
  if (!type || !TYPES.includes(type)) throw usage(`the type must be one of ${TYPES.join(', ')}, or a milestone ID (M-###).`);
  if (rest.length > 0) throw usage(`unexpected argument "${rest[0]}".`);
  if (type === 'B') {
    if (slug !== undefined) throw usage('B takes no slug; the skill writes the backlog row.');
  } else if (type === 'M') {
    if (slug !== undefined) throw usage('M takes no slug: plan writes the milestone row with the ID from specstral new M --in I-###, and specstral new M-### creates its folder in define.');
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
  if (type === 'M') {
    const initiative = project.unit(args.in ?? '');
    if (!initiative || initiative.type !== 'I') throw refuse('unknown-unit', `${args.in} is not in this working tree.`, 'check the ID with specstral status, or switch to its branch.');
    const status = project.status(initiative);
    if (status !== 'active') throw refuse('initiative-not-active', `${initiative.id} is ${status ?? 'without a status'}; only an active initiative takes milestones.`, 'add the milestone to the active initiative, or run /specstral:plan.');
  }

  return allocate(project.root, type as IdType, (id) => {
    const name = `${id}-${slug}`;
    const targets: Record<string, { dir: string; file: string; template: string; status: string }> = {
      I: { dir: join(project.dir, 'initiatives', name), file: 'plan.md', template: 'initiative-plan.md', status: 'active' },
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
