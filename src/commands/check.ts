import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { AC_CHANGES, MAP_LINE, acTestCommits, acTestRepos, acs, isFeature, mapLines, mapProblem, referencedAcs, tamperIssues, testFiles, testGlobs, traced, unreachedCommits, type Ac, type TestRepo } from '../ac-tests.ts';
import { BLOCK_END, BLOCK_START, agentsBlock } from '../agents-block.ts';
import { parse } from '../args.ts';
import { backlogIds, dueField, namesHeldRow, nextRows, roadmapDoc } from '../backlog.ts';
import { CAPS, QUICK_ACS, REPORT_SUMMARY_OVER, SUMMARY_CAP, capLevel, capMessage, chars, type Cap } from '../caps.ts';
import { NO_SIGNATURE, isRepo } from '../git.ts';
import { unitHash } from '../hash.ts';
import { knownUnitIds } from '../ids.ts';
import { escapeControl, formatIssue, refuse, usage, type Issue } from '../issues.ts';
import { rootTokens, styleBlocks } from '../css.ts';
import { contentLines, findSection, parseTable, scalar, sections, withoutComments, type Doc, type Line, type Section } from '../markdown.ts';
import { OPEN_QUESTION, Project, ROW_HEADER, findRoot, indexRow, parseUnitName, rowProblems, sameHeader, siblingNames, statOf, type Unit } from '../project.ts';
import { validateFrontmatter, type FileKind } from '../schema.ts';
import { CLIENT_COMMIT_LINE, clientBranch, clientDefault, clientGit, hasClientBranch, readWorkspace, refusedConfig, unknownDefault, workspacePrefix, type ClientDefault, type Workspace } from '../workspace.ts';
import { FINDING_ROW, rowIssues } from '../results/rows.ts';
import { isReopened } from './set.ts';
import { isSecretFile } from './target.ts';

// The lint of .specstral/architecture/cli.md ## CLI: frontmatter, states and hash, references, duplicate IDs,
// section contracts, uat by milestone type, config.yaml keys, file and summary caps,
// area files, AC traceability, the tamper check, empty sections, template comments, and the workspace.

export interface CheckResult {
  text: string;
  code: number;
  // The text for stderr.
  warning?: string;
}

type LineRule = { kind: 'lines'; format: RegExp; example: string } | { kind: 'table'; header: string[] } | { kind: 'route' };

const lines = (format: RegExp, example: string): LineRule => ({ kind: 'lines', format, example });
const table = (...header: string[]): LineRule => ({ kind: 'table', header });

// A commit line of ## AC tests: `- <commit>: <red-run command> → <failure summary>`.
const AC_TEST_LINE = /^- [0-9a-f]{7,64}: .+ → .+$/;

const CONTRACTS = {
  checklist: lines(/^- \[[ xX]\] \S/, '- [ ] <item>'),
  blockers: lines(/^- (F-\d{2,}|Gate 3|Agent): \S/, '- F-01: <text>'),
  findings: table('ID', 'severity', 'confidence', 'pre-existing', 'lens', 'location', 'text', 'result'),
  decisions: table('ID', 'decision', 'why', 'rejected alternative'),
  acTests: lines(AC_TEST_LINE, '- <commit>: <red-run command> → <failure summary>'),
  // In workspace mode, the map lines beside the commit lines (.specstral/architecture/workspace-flow.md ## AC tests).
  acTestsWorkspace: lines(new RegExp(`${AC_TEST_LINE.source}|${MAP_LINE.source}`), '- <commit>: <red-run command> → <failure summary>, or - <full AC ID>: <client file with the workspace prefix>: <test name>'),
  clientCommits: lines(CLIENT_COMMIT_LINE, '- <commit (the full SHA)>: <subject>'),
  // The suggestion holds text of its own, so a line with an empty one fails.
  notAdded: lines(/^- [^\s:].*: \S/, '- <suggestion>: <reason>'),
  learnings: lines(/^- \S/, '- <text>'),
  acs: lines(/^- AC-\d{2,}: \S/, '- AC-01: <observable result>, when <condition>.'),
  questions: lines(/^- \S/, '- <question>'),
  amendments: lines(/^- D-\d{2,}: \S/, '- D-01: <change>'),
  route: { kind: 'route' } as LineRule,
  backlog: lines(/^- B-\d{3,}: .+ \(added \d{4}-\d{2}-\d{2}\)$/, '- B-001: <text> (added YYYY-MM-DD)'),
  manual: lines(/^- ([IMQR]-\d{3,}|setup): \S/, '- <unit ID or setup>: <action>'),
  tasks: lines(/^- T-\d{2,}: \S/, '- T-01: <task>'),
  milestones: table(...ROW_HEADER),
};

const RECORD: Record<string, LineRule> = {
  Checklist: CONTRACTS.checklist,
  Blockers: CONTRACTS.blockers,
  Findings: CONTRACTS.findings,
  Decisions: CONTRACTS.decisions,
  'AC tests': CONTRACTS.acTests,
  'Client commits': CONTRACTS.clientCommits,
  'Not added': CONTRACTS.notAdded,
  Learnings: CONTRACTS.learnings,
};

const FILE_CONTRACTS: Record<string, Record<string, LineRule>> = {
  initiative: { Milestones: CONTRACTS.milestones, 'Open questions': CONTRACTS.questions, Decisions: CONTRACTS.decisions },
  milestone: {
    'Acceptance criteria': CONTRACTS.acs,
    Decisions: CONTRACTS.decisions,
    'Open questions': CONTRACTS.questions,
    Amendments: CONTRACTS.amendments,
  },
  plan: { Tasks: CONTRACTS.tasks },
  report: RECORD,
  quick: { ...RECORD, Route: CONTRACTS.route },
  roadmap: { Backlog: CONTRACTS.backlog, 'Manual actions': CONTRACTS.manual },
};

const QUICK_SPEC: Record<string, LineRule> = {
  'Acceptance criteria': CONTRACTS.acs,
  'Open questions': CONTRACTS.questions,
  Amendments: CONTRACTS.amendments,
};

interface Context {
  project: Project;
  issues: Issue[];
  // The workspace: key is set (workspace mode), also for a broken workspace.
  workspace: boolean;
  // The client AC-test commits that check cannot reach, by unit ID (unreached).
  unreached: Map<string, { commits: string[]; off: boolean }>;
}

// The client AC-test commits of a unit that check cannot reach (M-019 report D-28), read once.
function unreached(ctx: Context, unit: Unit, doc: Doc): { commits: string[]; off: boolean } {
  let found = ctx.unreached.get(unit.id);
  if (!found) ctx.unreached.set(unit.id, (found = unreachedCommits(ctx.project, unit, doc)));
  return found;
}

function error(ctx: Context, doc: Doc | string, line: number | undefined, rule: string, message: string, next: string): void {
  const path = typeof doc === 'string' ? doc : doc.path;
  ctx.issues.push({ level: 'error', path: ctx.project.rel(path), line, rule, message, next });
}

function warn(ctx: Context, path: string, rule: string, message: string, next: string, line?: number): void {
  ctx.issues.push({ level: 'warn', path: ctx.project.rel(path), line, rule, message, next });
}

const CAP_NEXT = 'split the file or link to another file; never drop facts to fit.';
// A milestone report.md moves a section's detail to a record sibling (.specstral/architecture/file-contracts.md ## Record siblings).
const REPORT_CAP_NEXT = 'move the detail of one section to a linked report-<topic>.md: first grow the sibling of the section that the write adds to, else move the largest section that may move and has no sibling (never ## Summary, ## Checklist, ## Blockers, ## AC tests, or ## Client commits), and keep its short form with the link; never drop facts to fit.';

function checkCap(ctx: Context, path: string, cap: Cap, text: string, line?: number, next = CAP_NEXT): void {
  const size = chars(text);
  const level = capLevel(cap, size);
  if (level) ctx.issues.push({ level, path: ctx.project.rel(path), line, rule: 'cap', message: capMessage(cap, size), next });
}

const DOC_CAPS: Record<string, Cap> = {
  initiative: CAPS.initiativePlan,
  milestone: CAPS.milestoneSpec,
  plan: CAPS.milestonePlan,
  report: CAPS.report,
  quick: CAPS.quick,
  research: CAPS.research,
};

// The file cap, and the `## Summary` cap of the files that have a summary (.specstral/architecture/file-contracts.md ## Size caps).
function checkSizes(ctx: Context, doc: Doc, kind: string): void {
  const cap = DOC_CAPS[kind];
  if (cap) checkCap(ctx, doc.path, cap, doc.text, undefined, kind === 'report' ? REPORT_CAP_NEXT : CAP_NEXT);
  if (!['initiative', 'research', 'report'].includes(kind)) return;
  const summary = findSection(doc, 'Summary');
  if (summary) {
    const size = chars(doc.lines.slice(summary.start + 1, summary.end).join('\n').trim());
    if (size > SUMMARY_CAP) warn(ctx, doc.path, 'summary', `## Summary is ${size.toLocaleString('en-US')} chars, over the soft cap of ${SUMMARY_CAP.toLocaleString('en-US')}.`, 'keep the summary to what the next session needs; link to the sections for the rest.', summary.start + 1);
  } else if (kind === 'report' && chars(doc.text) > REPORT_SUMMARY_OVER) {
    warn(ctx, doc.path, 'summary', `report.md is over ${REPORT_SUMMARY_OVER.toLocaleString('en-US')} chars and has no ## Summary.`, `add a ## Summary of up to ${SUMMARY_CAP.toLocaleString('en-US')} chars at the top: what was built, the open blockers, and what the next session needs.`);
  }
}

const PROJECT_CAPS: Array<[string, Cap]> = [
  ['constitution.md', CAPS.constitution],
  ['vision.md', CAPS.vision],
  ['architecture.md', CAPS.architecture],
  ['design.md', CAPS.design],
  ['testing.md', CAPS.testing],
  ['roadmap.md', CAPS.roadmap],
  ['glossary.md', CAPS.glossary],
];

// The project files outside units, and the AGENTS.md managed block with its markers.
function checkProjectCaps(ctx: Context): void {
  const { project } = ctx;
  for (const [name, cap] of PROJECT_CAPS) {
    const doc = project.doc(join(project.dir, name));
    if (doc) checkCap(ctx, doc.path, cap, doc.text);
  }
  const block = agentsBlock(project.root);
  if (block) checkCap(ctx, join(project.root, 'AGENTS.md'), CAPS.agentsBlock, block.text, block.line);
}

// Area files (.specstral/architecture/project-files.md ## File jobs, .specstral/architecture/cli.md ## CLI): a base file of .specstral/ and the folder of its area files.
const AREA_FILES: Array<[string, string]> = [['architecture.md', 'architecture']];

const AREA_NAME = /^[a-z0-9]+(-[a-z0-9]+)*\.md$/;

// Each area file is under its cap and linked from the base file; each link names an area
// file that exists; the folder holds only `<slug>.md` files. Links in comments and fences do not count.
function checkAreaFiles(ctx: Context): void {
  const { project } = ctx;
  for (const [base, folder] of AREA_FILES) {
    const dir = join(project.dir, folder);
    const isDir = existsSync(dir) && statSync(dir).isDirectory();
    if (existsSync(dir) && !isDir) warn(ctx, dir, 'area-name', `.specstral/${folder} is a file, not the folder of the area files.`, 'move it to .specstral/assets/.');
    const files = isDir ? readdirSync(dir).filter((n) => !n.startsWith('.')) : [];
    const basePath = join(project.dir, base);
    const doc = project.doc(basePath);
    const linked = new Set<string>();
    const link = new RegExp(`\\]\\((?:\\./)?${folder}/([^)\\s#]+)[^)]*\\)`, 'g');
    for (const line of doc ? refLines(doc) : []) {
      for (const match of line.text.replace(/`[^`]*`/g, '').matchAll(link)) {
        const name = match[1] ?? '';
        const path = join(dir, name);
        linked.add(name);
        if (!AREA_NAME.test(name)) error(ctx, basePath, line.line, 'area-link', `the link to ${folder}/${name} is not an area file link (<slug>.md).`, `link an area file as [<text>](${folder}/<slug>.md).`);
        else if (!(existsSync(path) && statSync(path).isFile())) error(ctx, basePath, line.line, 'area-link', `the link to ${folder}/${name} names no file.`, `restore the area file from git, or remove the link and keep its facts in ${base}.`);
      }
    }
    for (const name of files) {
      const path = join(dir, name);
      const stat = statOf(path);
      if (!stat) continue;
      const isFile = stat.isFile();
      if (!isFile || !AREA_NAME.test(name)) warn(ctx, path, 'area-name', `"${name}" is not an area file name (<slug>.md).`, `name area files <slug>.md directly in .specstral/${folder}/; move other files to .specstral/assets/.`);
      if (!isFile || !name.endsWith('.md')) continue;
      checkCap(ctx, path, CAPS.area, readFileSync(path, 'utf8').replaceAll('\r\n', '\n'));
      if (!linked.has(name)) warn(ctx, path, 'area-link', `${base} does not link ${folder}/${name}, so no session reads it.`, `link it from the section of ${base} that it details: [<text>](${folder}/${name}).`);
    }
  }
}

// A link to a record sibling: [<text>](report-<topic>.md), with an optional ./, #anchor, and title,
// or a reference definition [<label>]: report-<topic>.md.
const SIBLING_LINK = /\]\((?:\.\/)?(report-[^)\s#/]+\.md)(?:#[^)\s]*)?(?:\s+(?:"[^"]*"|'[^']*'))?\)|^\s{0,3}\[[^\]]+\]:\s*<?(?:\.\/)?(report-[^>\s#/]+\.md)(?:#\S*)?>?(?:\s|$)/g;
// At most 2 siblings per record (.specstral/architecture/file-contracts.md ## Record siblings).
const SIBLINGS_MAX = 2;

// The record siblings of a milestone report.md: each link names a sibling that exists, each
// sibling is linked and under its cap, a sibling is the last resort, and a record has at most 2.
// Links in code spans, comments, and fences do not count.
function checkSiblings(ctx: Context, milestone: Unit): void {
  const { project } = ctx;
  const path = join(milestone.dir, 'report.md');
  const doc = project.doc(path);
  const names = siblingNames(milestone.dir);
  const linked: string[] = [];
  for (const line of doc ? refLines(doc) : []) {
    for (const match of line.text.replace(/`[^`]*`/g, '').matchAll(SIBLING_LINK)) {
      const name = match[1] ?? match[2] ?? '';
      if (!names.includes(name)) {
        error(ctx, path, line.line, 'sibling-link', `the link to ${name} names no file in the ${milestone.id} folder.`, `restore ${name} from git, or remove the link and keep the section's detail in report.md.`);
        continue;
      }
      if (linked.includes(name)) continue;
      linked.push(name);
      if (linked.length === SIBLINGS_MAX + 1) {
        warn(ctx, path, 'sibling-count', `report.md links a third sibling, ${name}; a record has at most ${SIBLINGS_MAX}.`, 'fold the detail of one sibling back into its section, or move it to the sibling closer in topic; a record that needs more is a milestone too big: split the work with /specstral:plan.', line.line);
      }
    }
  }
  const texts = names.map((name) => readFileSync(join(milestone.dir, name), 'utf8').replaceAll('\r\n', '\n'));
  const total = (doc ? chars(doc.text) : 0) + texts.reduce((sum, text) => sum + chars(text), 0);
  names.forEach((name, i) => {
    const file = join(milestone.dir, name);
    checkCap(ctx, file, CAPS.reportSibling, texts[i] ?? '');
    if (!linked.includes(name)) warn(ctx, file, 'sibling-link', `report.md does not link ${name}, so no session reads it.`, `link it from the section of report.md whose detail it holds: [<text>](${name}).`);
    if (doc && total <= CAPS.report.chars) {
      warn(ctx, file, 'sibling-needed', `${name} is not needed: report.md and its siblings hold ${total.toLocaleString('en-US')} chars, within the ${CAPS.report.chars.toLocaleString('en-US')}-char cap of report.md.`, 'fold its detail back into its section of report.md and remove the file; a sibling is the last resort.');
    }
  });
}

// Table rows, or undefined (with an error) when the section is not the contract table.
function checkTable(ctx: Context, doc: Doc, section: Section, header: string[]): Line[][] | undefined {
  const content = contentLines(doc, section);
  if (content.length === 0) return [];
  const parsed = parseTable(content);
  const expected = `| ${header.join(' | ')} |`;
  if (!parsed || !sameHeader(parsed.header, header)) {
    error(ctx, doc, content[0]?.line, 'section', `## ${section.title} must be a table with the header ${expected}.`, 'write the table header of the template.');
    return undefined;
  }
  const rows: Line[][] = [];
  for (const row of parsed.rows) {
    if (row.cells.length !== header.length) {
      error(ctx, doc, row.line, 'section', `## ${section.title} row has ${row.cells.length} cells, not ${header.length}.`, 'escape a "|" inside a cell as "\\|".');
      continue;
    }
    rows.push(row.cells.map((text) => ({ text, line: row.line })));
  }
  return rows;
}

function checkSection(ctx: Context, doc: Doc, section: Section, rule: LineRule): void {
  if (rule.kind === 'table') {
    const rows = checkTable(ctx, doc, section, rule.header) ?? [];
    const [idFormat, idForm] = section.title === 'Findings' ? [/^F-\d{2,}$/, 'F-##'] : section.title === 'Milestones' ? [/^M-\d{3,}$/, 'M-###'] : [/^D-\d{2,}$/, 'D-##'];
    for (const [id, severity] of rows) {
      if (id && !idFormat.test(id.text)) error(ctx, doc, id.line, 'section', `## ${section.title} ID "${id.text}" is not ${idForm}.`, section.title === 'Milestones' ? 'use the ID from specstral new M --in I-###.' : 'use the local ID form.');
      if (section.title === 'Findings' && severity && !/^(critical|high|medium|low)$/i.test(severity.text)) {
        error(ctx, doc, severity.line, 'section', `severity "${severity.text}" is not Critical, High, Medium, or Low.`, 'use one of those severities.');
      }
    }
    return;
  }
  const content = contentLines(doc, section);
  if (rule.kind === 'route') {
    if (content.length > 1) error(ctx, doc, content[1]?.line, 'section', '## Route has more than one line.', 'write one line: quick, or "<failed rule> → <route>".');
    const [first] = content;
    if (first && first.text !== 'quick' && !/^.+ → .+$/.test(first.text)) error(ctx, doc, first.line, 'section', `## Route line "${first.text}" is not "quick" or "<failed rule> → <route>".`, 'fix the line format.');
    return;
  }
  for (const line of content) {
    if (!rule.format.test(line.text)) {
      error(ctx, doc, line.line, 'section', `## ${section.title} line does not match "${rule.example}".`, 'fix the line format.');
      continue;
    }
    // The due field of a backlog row is a real date or an M-###; an M-### that is not known is a
    // reference error (checkRefs), so it gets no second finding here (M-026 D-07).
    const due = rule === CONTRACTS.backlog ? dueField(line) : undefined;
    if (due?.kind === 'invalid') error(ctx, doc, line.line, 'section', `## Backlog due value "${due.value}" is not a real YYYY-MM-DD date or an M-###.`, 'write a real date (YYYY-MM-DD) or a milestone ID, or remove the due field.');
  }
}

function checkContracts(ctx: Context, doc: Doc, contracts: Record<string, LineRule>, kind: string): void {
  const all = sections(doc);
  for (const [title, rule] of Object.entries(contracts)) {
    const found = all.filter((s) => s.level === 2 && s.title === title);
    if (found.length > 1) error(ctx, doc, (found[1]?.start ?? 0) + 1, 'section', `## ${title} appears ${found.length} times.`, 'merge the sections into one.');
    for (const section of found) checkSection(ctx, doc, section, rule);
  }
  // The CLI and the Stop hook read the checklist as one flat list (.specstral/architecture/file-contracts.md ## Frontmatter and section contracts).
  const checklists = 'Checklist' in contracts ? all.filter((s) => s.level === 2 && s.title === 'Checklist') : [];
  for (const sub of all.filter((s) => checklists.some((c) => s.start > c.start && s.start < c.end))) {
    error(ctx, doc, sub.start + 1, 'section', `## Checklist has the subsection "${'#'.repeat(sub.level)} ${sub.title}".`, 'remove the subsection heading; write all items as one flat "- [ ] <item>" list.');
  }
  if (kind === 'quick') {
    const spec = findSection(doc, 'Spec');
    if (!spec) return;
    for (const [title, rule] of Object.entries(QUICK_SPEC)) {
      const section = findSection(doc, title, 3, spec);
      if (section) checkSection(ctx, doc, section, rule);
    }
  }
}

// Local definitions (.specstral/architecture/work-units.md ## IDs): AC lines, Decisions and Findings ID cells, Amendments and Tasks lines.
interface Definition {
  id: string;
  doc: Doc;
  line: number;
}

function localDefinitions(doc: Doc, kind: string): Definition[] {
  const defs: Definition[] = [];
  const add = (section: Section | undefined, re: RegExp) => {
    if (!section) return;
    for (const line of contentLines(doc, section)) {
      const match = re.exec(line.text);
      if (match?.[1]) defs.push({ id: match[1], doc, line: line.line });
    }
  };
  const spec = kind === 'quick' ? findSection(doc, 'Spec') : undefined;
  const level = kind === 'quick' ? 3 : 2;
  add(findSection(doc, 'Acceptance criteria', level, spec), /^- (AC-\d{2,}):/);
  add(findSection(doc, 'Amendments', level, spec), /^- (D-\d{2,}):/);
  add(findSection(doc, 'Decisions'), /^\|\s*(D-\d{2,})\s*\|/);
  add(findSection(doc, 'Findings'), FINDING_ROW);
  if (kind === 'plan') add(findSection(doc, 'Tasks'), /^- (T-\d{2,}):/);
  return defs;
}

const FULL_REF = /\b([IMQ]-\d{3,})\.(D|T|AC|F)-(\d{2,})\b/g;
const UNIT_REF = /\b([IMQR]-\d{3,})\b/g;

// Text that can hold references: everything except HTML comments, fenced code, and the `id:` line.
function refLines(doc: Doc): Line[] {
  let fenced = false;
  return withoutComments(doc, 0, doc.lines.length).filter((line) => {
    if (/^\s*(```|~~~)/.test(line.text)) {
      fenced = !fenced;
      return false;
    }
    return !fenced && !(line.line <= doc.bodyStart && /^id:/.test(line.text));
  });
}

interface UnitFiles {
  unit: Unit;
  docs: Array<{ doc: Doc; kind: FileKind | 'plan' }>;
}

function unitFiles(project: Project, unit: Unit): UnitFiles {
  const docs: UnitFiles['docs'] = [];
  const kind: Record<string, FileKind> = { I: 'initiative', M: 'milestone', Q: 'quick', R: 'research' };
  const main = project.doc(unit.file);
  if (main) docs.push({ doc: main, kind: kind[unit.type] ?? 'research' });
  if (unit.type === 'M') {
    const plan = project.doc(join(unit.dir, 'plan.md'));
    if (plan) docs.push({ doc: plan, kind: 'plan' });
    const report = project.doc(join(unit.dir, 'report.md'));
    if (report) docs.push({ doc: report, kind: 'report' });
  }
  return { unit, docs };
}

function checkUnit(ctx: Context, files: UnitFiles): void {
  const { project } = ctx;
  const { unit, docs } = files;
  const main = project.doc(unit.file);
  if (!main) {
    error(ctx, unit.file, undefined, 'missing-file', `${unit.id} has no ${relative(unit.dir, unit.file) || 'main file'}.`, unit.type === 'M' ? 'restore spec.md, or remove the folder.' : 'restore plan.md, or remove the folder.');
    return;
  }
  for (const { doc, kind } of docs) {
    if (kind !== 'plan') {
      ctx.issues.push(...validateFrontmatter(kind, doc, project.rel(doc.path)));
      const id = scalar(doc, 'id');
      if (id !== undefined && id !== unit.id) error(ctx, doc, doc.fields.find((f) => f.key === 'id')?.line, 'id', `id is ${id}, but the path says ${unit.id}.`, `write id: ${unit.id}; IDs come only from specstral new.`);
    }
    const own = FILE_CONTRACTS[kind];
    // The map lines of a unit that check cannot reach stay valid with workspace mode off (M-019 report D-28).
    const maps = own && 'AC tests' in own && (ctx.workspace || unreached(ctx, unit, main).commits.length > 0);
    const contracts = maps ? { ...own, 'AC tests': CONTRACTS.acTestsWorkspace } : own;
    if (contracts) checkContracts(ctx, doc, contracts, kind);
    checkSizes(ctx, doc, kind);
  }

  const status = scalar(main, 'status');
  if ((unit.type === 'M' || unit.type === 'Q') && (status === 'defined' || status === 'building')) {
    const recorded = scalar(main, 'spec_hash');
    if (recorded !== undefined && recorded !== unitHash(unit.type, main.text)) {
      error(ctx, main, main.fields.find((f) => f.key === 'spec_hash')?.line, 'spec-hash', `${unit.id} is ${status}, but its spec changed after approval.`, `undo the edit, or get the user's yes (no yes for a change that ${AC_CHANGES} accepts) and run specstral set ${unit.id} defined --approve.`);
    }
  }
  const type = scalar(main, 'type');
  const uat = scalar(main, 'uat');
  const uatLine = main.fields.find((f) => f.key === 'uat')?.line;
  if (unit.type === 'M' && type === 'design' && uat !== undefined && uat !== 'yes') {
    error(ctx, main, uatLine, 'design-uat', `${unit.id} is a design milestone with uat: ${uat}.`, 'write uat: yes; design milestones always end with UAT.');
  }
  if (unit.type === 'M' && ['guard', 'spike', 'docs'].includes(type ?? '') && uat !== undefined && uat !== 'no') {
    error(ctx, main, uatLine, 'type-uat', `${unit.id} is a ${type} milestone with uat: ${uat}.`, `write uat: no; ${type} milestones have no UAT.`);
  }
  if (unit.type === 'Q') {
    const all = acs(unit, main);
    const extra = all[QUICK_ACS];
    if (extra) error(ctx, main, extra.line.line, 'quick-acs', `${unit.id} has ${all.length} ACs; a quick has at most ${QUICK_ACS}.`, `cut the ACs to ${QUICK_ACS}, or route the work to a milestone.`);
  }
  if (unit.type === 'M' && type === 'design') {
    for (const ac of acs(unit, main)) {
      const value = DESIGN_VALUE.exec(ac.line.text)?.[0];
      if (value) warn(ctx, main.path, 'design-value', `${ac.id} holds the token value ${value}.`, 'name the screen, state, or width in words (phone width, dark mode); a value the user gives is a pin.', ac.line.line);
    }
  }
  if ((unit.type === 'M' || unit.type === 'Q') && status !== undefined && status !== 'planned') {
    const questions = unit.type === 'M' ? findSection(main, 'Open questions') : findSection(main, 'Open questions', 3, findSection(main, 'Spec'));
    if (questions && contentLines(main, questions).length === 0) {
      const heading = unit.type === 'M' ? '## Open questions' : '### Open questions';
      error(ctx, main, questions.start + 1, 'section', `${heading} is empty, and ${unit.id} is ${status}.`, `remove the section; it exists only while a question is open.`);
    }
  }

  const seen = new Map<string, Definition>();
  for (const { doc, kind } of docs) {
    for (const def of localDefinitions(doc, kind)) {
      const first = seen.get(def.id);
      if (first) error(ctx, def.doc, def.line, 'duplicate-id', `${unit.id}.${def.id} is defined twice (first at ${project.rel(first.doc.path)}:${first.line}).`, 'number local IDs in sequence; give this one the next free number.');
      else seen.set(def.id, def);
    }
  }
}

// The saved findings and failed checks of a building unit against its record. A symlink above the folders
// of the units is the same for each of them, and gets one error.
function checkRecordRows(ctx: Context, unit: Unit): void {
  if (ctx.project.status(unit) !== 'building') return;
  for (const issue of rowIssues(ctx.project, unit)) {
    if (!ctx.issues.some((i) => i.rule === issue.rule && i.path === issue.path && i.message === issue.message)) ctx.issues.push(issue);
  }
}

// A token value in design.md, outside comments (.specstral/architecture/milestone-types.md): the values live in the token file.
const DESIGN_VALUE = /(?<![\w&])#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})(?![\w-])|\d+(?:\.\d+)?px\b/;

function checkDesignValues(ctx: Context): void {
  const doc = ctx.project.doc(join(ctx.project.dir, 'design.md'));
  if (!doc) return;
  for (const line of withoutComments(doc, doc.bodyStart, doc.lines.length)) {
    const value = DESIGN_VALUE.exec(line.text)?.[0];
    if (value) warn(ctx, doc.path, 'design-value', `design.md holds the token value ${value}.`, 'name the token instead; its value lives only in the token file.', line.line);
  }
}

// The `.css` token file that architecture.md `## Token file` names, from the project root.
function tokenFile(project: Project): string | undefined {
  const doc = project.doc(join(project.dir, 'architecture.md'));
  const section = doc && findSection(doc, 'Token file');
  const path = section && contentLines(doc, section).map((l) => /`([^`]+)`/.exec(l.text)?.[1]).find((p) => p !== undefined);
  return path?.endsWith('.css') ? join(project.root, path) : undefined;
}

// The `:root` custom properties of each mockup at the top of a building design milestone's
// folder equal those of the token file, in light and dark (.specstral/architecture/milestone-types.md, .specstral/architecture/cli.md ## CLI).
function checkMockupTokens(ctx: Context, milestone: Unit): void {
  const { project } = ctx;
  const doc = project.doc(milestone.file);
  if (!doc || scalar(doc, 'type') !== 'design' || scalar(doc, 'status') !== 'building') return;
  const file = tokenFile(project);
  const dir = join(project.dir, 'assets/design', `${milestone.id}-${milestone.slug}`);
  if (!file || !statOf(file)?.isFile() || !statOf(dir)?.isDirectory()) return;
  const tokens = rootTokens(readFileSync(file, 'utf8'));
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.html')).sort()) {
    const path = join(dir, name);
    if (!statOf(path)?.isFile()) continue;
    const mockup = rootTokens(styleBlocks(readFileSync(path, 'utf8')));
    const drift = [...tokens].filter(([key, token]) => mockup.get(key)?.value !== token.value).map(([, t]) => (t.scope === ':root' ? t.name : `${t.name} (${t.scope})`));
    if (drift.length > 0) warn(ctx, path, 'mockup-tokens', `the :root values of ${drift.join(', ')} are missing or differ from ${project.rel(file)}.`, `copy each value from ${project.rel(file)} into the mockup's :root block.`);
  }
}

// Empty sections and left template comments (.specstral/architecture/project-files.md ## Tree, .specstral/architecture/cli.md ## CLI), in project files and in unit
// files that are not `planned`. Comments are not content; a table with only its header is empty.
// `frozen` (0-based, end excluded) is hashed text, which only a new approval can change.
function checkLeftovers(ctx: Context, doc: Doc, frozen?: Section): void {
  const isFrozen = (i: number) => frozen !== undefined && i >= frozen.start && i < frozen.end;
  for (const section of sections(doc).filter((s) => s.level === 2 && !isFrozen(s.start))) {
    const content = contentLines(doc, section, { subsections: true });
    if (content.length === 0 || parseTable(content)?.rows.length === 0) {
      warn(ctx, doc.path, 'empty-section', `## ${section.title} has no content.`, 'fill the section, or remove it; a file has no empty section.', section.start + 1);
    }
  }
  let fenced = false;
  let inComment = false;
  for (let i = doc.bodyStart; i < doc.lines.length; i++) {
    const text = doc.lines[i] ?? '';
    if (!inComment && /^\s*(```|~~~)/.test(text)) fenced = !fenced;
    if (fenced || isFrozen(i)) continue;
    // Inline code can name a comment marker; it is not a comment.
    let rest = inComment ? text : text.replace(/`[^`]*`/g, '');
    while (rest !== '') {
      const marker = rest.indexOf(inComment ? '-->' : '<!--');
      if (marker === -1) break;
      if (!inComment) warn(ctx, doc.path, 'template-comment', 'a template comment is left in the file.', 'remove the comment once its section or file is filled; never rewrite it.', i + 1);
      rest = rest.slice(marker + (inComment ? 3 : 4));
      inComment = !inComment;
    }
  }
}

// The files of checkLeftovers: unit files and project files, without planned units, assets,
// and the spec.md of a milestone past planned (the whole file is hashed).
function leftoverFiles(project: Project, scope: Unit[], all: boolean): string[] {
  const skipped = new Set(project.units.flatMap((u) => {
    const status = project.status(u);
    if (status === 'planned') return project.unitFiles(u);
    return u.type === 'M' && status !== undefined ? [u.file] : [];
  }));
  const files = all ? allMarkdown(project.dir, project.dir).filter((p) => !relative(project.dir, p).startsWith('assets/')) : scope.flatMap((u) => project.unitFiles(u));
  return files.filter((p) => !skipped.has(p));
}

// The hashed `## Spec` of a quick past planned.
function frozenSpec(project: Project, doc: Doc): Section | undefined {
  const quick = project.units.find((u) => u.type === 'Q' && u.file === doc.path);
  const status = quick && project.status(quick);
  return status !== undefined && status !== 'planned' ? findSection(doc, 'Spec') : undefined;
}

// Milestone rows (.specstral/architecture/cli.md ## CLI): a full row has a valid slug, type, and rigor, and no folder;
// an index row has a folder with the same slug.
function checkRows(ctx: Context, initiative: Unit): void {
  const { project } = ctx;
  const doc = project.doc(initiative.file);
  if (!doc) return;
  const folders = project.milestones(initiative.id);
  // A wrong cell count is reported by the table contract.
  for (const row of project.rows(initiative).filter((r) => r.cells === ROW_HEADER.length)) {
    const folder = folders.find((u) => u.id === row.id);
    const elsewhere = project.units.find((u) => u.type === 'M' && u.id === row.id && u.parent !== initiative.id);
    if (elsewhere) error(ctx, doc, row.line, 'duplicate-id', `${row.id} is also the folder ${project.rel(elsewhere.dir)} of another initiative.`, 'allocate a new ID with specstral new M --in I-###.');
    if (row.index) {
      if (!folder) error(ctx, doc, row.line, 'milestone-row', `${row.id} is an index row, but ${initiative.id} has no ${row.id} folder.`, `restore the folder from git, or write the full row back.`);
      else if (folder.slug !== row.slug) error(ctx, doc, row.line, 'milestone-row', `${row.id} row has the slug "${row.slug}", but its folder is ${folder.id}-${folder.slug}.`, `write the folder slug in the row: ${indexRow(row.id, folder.slug)}.`);
      continue;
    }
    const { empty, problems } = rowProblems(row);
    const next = empty ? `fill every cell, or write the index row ${indexRow(row.id, row.slug)} when the folder exists.` : 'fix the cell.';
    for (const problem of problems) error(ctx, doc, row.line, 'milestone-row', problem, next);
    if (empty) continue;
    if (folder) error(ctx, doc, row.line, 'milestone-row', `${row.id} has a folder, but its row is still a full row.`, `turn it into its index row ${indexRow(row.id, folder.slug)}; spec.md holds the facts.`);
  }
}

// A `- M-###:` line in `## Open questions` of the initiative plan.md names a full row of
// this initiative (.specstral/architecture/file-contracts.md ## Frontmatter and section contracts); `- <question>` lines are a draft's and pass.
function checkOpenQuestions(ctx: Context, initiative: Unit): void {
  const { project } = ctx;
  const doc = project.doc(initiative.file);
  const section = doc && findSection(doc, 'Open questions');
  if (!doc || !section) return;
  const rows = project.rows(initiative);
  for (const line of contentLines(doc, section)) {
    const id = OPEN_QUESTION.exec(line.text)?.[1];
    if (!id) continue;
    const row = rows.find((r) => r.id === id);
    const other = row ? undefined : project.row(id);
    const folder = project.unit(id);
    if (row?.index) {
      const target = folder ? project.rel(folder.file) : 'its spec.md';
      error(ctx, doc, line.line, 'open-question', `${id} is an index row, so its open questions live in ${target}.`, `move the question into ## Open questions of ${target}, without the "${id}: " prefix.`);
    } else if (other) {
      error(ctx, doc, line.line, 'open-question', `${id} is a row of ${other.initiative}, not of ${initiative.id}.`, `move the question to ## Open questions of the ${other.initiative} plan.md, or tag it with a row of ${initiative.id}.`);
    } else if (!row) {
      error(ctx, doc, line.line, 'open-question', `${id} has no row in ## Milestones of ${project.rel(initiative.file)}.`, 'tag the question with the ID of a full row, or decide it.');
    }
  }
}

// Each milestone folder has a row in the plan.md of its initiative.
function checkFolderRow(ctx: Context, milestone: Unit): void {
  const { project } = ctx;
  const initiative = project.unit(milestone.parent ?? '');
  if (!initiative || project.rows(initiative).some((r) => r.id === milestone.id)) return;
  error(ctx, milestone.dir, undefined, 'milestone-row', `${milestone.id} has no row in ## Milestones of ${project.rel(initiative.file)}.`, `add its index row: ${indexRow(milestone.id, milestone.slug)}.`);
}

function definitionsOf(project: Project, unit: Unit): Set<string> {
  return new Set(unitFiles(project, unit).docs.flatMap(({ doc, kind }) => localDefinitions(doc, kind).map((d) => d.id)));
}

function checkRefs(ctx: Context, doc: Doc, known: () => Set<string>, cache: Map<string, Set<string>>): void {
  const { project } = ctx;
  for (const line of refLines(doc)) {
    for (const match of line.text.matchAll(UNIT_REF)) {
      const id = match[1] ?? '';
      if (!known().has(id)) error(ctx, doc, line.line, 'reference', `${id} does not exist in any worktree or branch.`, 'fix the ID; specstral status lists the units.');
    }
    for (const match of line.text.matchAll(FULL_REF)) {
      const [ref, id = '', kind, n] = match;
      const unit = project.unit(id);
      if (!unit) continue;
      if (!cache.has(id)) cache.set(id, definitionsOf(project, unit));
      if (!cache.get(id)?.has(`${kind}-${n}`)) error(ctx, doc, line.line, 'reference', `${ref} is not defined in ${id}.`, `fix the reference, or define ${kind}-${n} in ${id}.`);
    }
  }
  const blockers = findSection(doc, 'Blockers');
  if (!blockers) return;
  const findings = new Set(localDefinitions(doc, 'report').filter((d) => d.id.startsWith('F-')).map((d) => d.id));
  for (const line of contentLines(doc, blockers)) {
    const id = /^- (F-\d{2,}):/.exec(line.text)?.[1];
    if (id && !findings.has(id)) error(ctx, doc, line.line, 'reference', `blocker ${id} is not in ## Findings of this file.`, `add ${id} to ## Findings, or fix the ID.`);
  }
}

// AC traceability (.specstral/architecture/acceptance-and-tests.md ## Acceptance criteria, .specstral/architecture/cli.md ## CLI): each AC of a traced unit that is not superseded
// has a test file that names its full ID, in workspace mode a map line of ## AC tests (checkMap). A
// supersede marker names an AC of finished work, or of a reopened milestone.
// Tamper check: the AC tests of a building feature unit are as its AC-test commits left them, in
// workspace mode on the client history.
function checkAcTests(ctx: Context, scope: Unit[], withGit: boolean): void {
  const { project } = ctx;
  const work = (units: Unit[]) => units.flatMap((unit) => {
    const doc = unit.type === 'M' || unit.type === 'Q' ? project.doc(unit.file) : undefined;
    return doc ? [{ unit, doc }] : [];
  });
  const superseded = new Set(work(project.units).flatMap(({ unit, doc }) => acs(unit, doc).flatMap((ac) => ac.supersedes)));
  for (const { unit, doc } of work(scope)) {
    for (const ac of acs(unit, doc)) {
      for (const target of ac.supersedes) {
        const owner = project.unit(target.split('.')[0] ?? '');
        const status = owner && project.status(owner);
        if (owner && status !== 'done' && status !== 'released' && !isReopened(project, owner)) {
          error(ctx, doc, ac.line.line, 'supersedes', `${ac.id} supersedes ${target}, but ${owner.id} is ${status ?? 'without a status'}.`, `supersede only ACs of done or released units; change an AC of unfinished work in its own spec.`);
        }
      }
    }
  }
  const traceable = work(scope).filter(({ doc }) => traced(doc));
  const watched = work(scope).filter(({ doc }) => isFeature(doc) && scalar(doc, 'status') === 'building' && acTestCommits(doc).length > 0);
  if ((traceable.length === 0 && watched.length === 0) || !withGit) return;
  const globs = testGlobs(project);
  if (globs.length === 0) {
    const ids = [...new Set([...traceable, ...watched].map(({ unit }) => unit.id))];
    error(ctx, join(project.dir, 'testing.md'), undefined, 'test-paths', `no globs under ## Test paths, and the AC-test rules of ${ids.join(', ')} need them.`, 'add one "- `<glob>`" line per test location under ## Test paths in .specstral/testing.md.');
    return;
  }
  // A unit whose client AC-test commits check cannot reach: its client tamper check and its
  // traceability are skipped, with one warning (M-019 report D-28).
  const skipped = new Set<string>();
  const skip = (unit: Unit, doc: Doc): string[] => {
    const found = unreached(ctx, unit, doc);
    if (found.commits.length === 0 || skipped.has(unit.id)) return found.commits;
    skipped.add(unit.id);
    const shown = found.commits.map((c) => c.slice(0, 12)).join(', ');
    const why = found.off ? 'workspace mode is off' : 'its map lines name another workspace path, whose client repo is out of reach';
    const next = found.off ? 'to check them, turn workspace mode on with the client repo that holds them (/specstral:setup).' : 'to check them, point the workspace: key of config.yaml at the client repo that holds them (/specstral:setup).';
    warn(ctx, doc.path, 'workspace', `${unit.id} records the client AC-test commits ${shown}, and ${why}: check skips the client tamper check and the traceability of ${unit.id}.`, next, doc.fields.find((f) => f.key === 'ac_test_commits')?.line);
    return found.commits;
  };
  for (const { unit, doc } of watched) {
    const out = skip(unit, doc);
    // A broken workspace has its own error (rule workspace), and its client history is not read.
    for (const { repo, commits } of acTestRepos(project, unit, doc).groups) {
      const reached = commits.filter((c) => !out.includes(c));
      if (reached.length > 0) ctx.issues.push(...tamperIssues(project, unit, doc, globs, repo, reached));
    }
  }
  let referenced: Set<string> | undefined;
  for (const { unit, doc } of traceable) {
    if (skip(unit, doc).length > 0) continue;
    // A broken workspace has its own error (rule workspace), and its client repo is not read.
    const repos = acTestRepos(project, unit, doc);
    if (repos.broken) continue;
    const named = (ac: Ac) => (referenced ??= referencedAcs(project.root, testFiles(project.root, globs))).has(ac.id);
    const open = acs(unit, doc).filter((ac) => !superseded.has(ac.id));
    if (repos.client) {
      // A unit whose recorded AC-test commits the root holds keeps the root error (M-019 D-16).
      const rootOnly = repos.groups.length > 0 && repos.groups.every(({ repo }) => repo.prefix === '');
      checkMap(ctx, unit, doc, open, repos.client, named, rootOnly);
      continue;
    }
    for (const ac of open.filter((ac) => !named(ac))) rootError(ctx, doc, ac);
  }
}

function rootError(ctx: Context, doc: Doc, ac: Ac): void {
  const next = scalar(doc, 'status') === 'building' ? `a missing AC test follows ${AC_CHANGES}; after the new approval, add it in a new AC-test commit with ${ac.id} in its name or a comment.` : `write ${ac.id} in the name or a comment of the test that checks it, or tag the test that a later unit changed with its superseding AC.`;
  error(ctx, doc, ac.line.line, 'traceability', `${ac.id} has no test that names it (test paths in testing.md).`, next);
}

// AC traceability in workspace mode (.specstral/architecture/workspace-flow.md ## AC tests, M-019
// D-21): each open AC has a map line in ## AC tests of the unit record, or a root test that names
// it; each map line of it names a file that exists at the tip of the client repo (the unit's client
// branch, M-019 D-22) and holds the test name.
function checkMap(ctx: Context, unit: Unit, doc: Doc, open: Ac[], repo: TestRepo, named: (ac: Ac) => boolean, rootOnly: boolean): void {
  const path = ctx.project.recordFile(unit);
  const record = ctx.project.doc(path);
  const map = record ? mapLines(record) : [];
  const tip = repo.git(['rev-parse', '--verify', '--quiet', '--end-of-options', `${repo.tip}^{commit}`]);
  const commit = tip.ok ? tip.stdout.trim() : '';
  const form = `"- <full AC ID>: <client file with the workspace prefix>: <test name>"`;
  for (const ac of open) {
    const own = map.filter((m) => m.ac === ac.id);
    if (own.length === 0) {
      if (named(ac)) continue;
      if (rootOnly) {
        rootError(ctx, doc, ac);
        continue;
      }
      const next = scalar(doc, 'status') === 'building' ? `a missing AC test follows ${AC_CHANGES}; after the new approval, add it in a new client AC-test commit and map it under ## AC tests of ${ctx.project.rel(path)}, as ${form}.` : `map the client test that checks it under ## AC tests of ${ctx.project.rel(path)}, as ${form}.`;
      error(ctx, doc, ac.line.line, 'traceability', `${ac.id} has no map line in ## AC tests of ${ctx.project.rel(path)}.`, next);
      continue;
    }
    for (const line of own) {
      const problem = mapProblem(repo, commit, line);
      if (problem) error(ctx, path, line.line.line, 'traceability', `${ac.id} maps to a client test that is not there: ${problem}.`, `name the client file with the workspace prefix and the exact test name of the client test of ${ac.id}, as it is on ${repo.label}.`);
    }
  }
}

function strays(ctx: Context): void {
  const { project } = ctx;
  const look = (dir: string, wantDir: boolean, types: string) => {
    if (!existsSync(dir)) return;
    for (const name of readdirSync(dir).filter((n) => !n.startsWith('.'))) {
      const path = join(dir, name);
      const parsed = parseUnitName(name);
      const stat = statOf(path);
      if (!stat) continue;
      const isDir = stat.isDirectory();
      if (!parsed || !types.includes(parsed.type) || isDir !== wantDir || parsed.file === wantDir) {
        warn(ctx, path, 'unit-name', `"${name}" is not a unit name, so specstral ignores it.`, 'create units with specstral new; move other files to .specstral/assets/.');
      }
    }
  };
  look(join(project.dir, 'initiatives'), true, 'I');
  for (const unit of project.units.filter((u) => u.type === 'I')) look(join(unit.dir, 'milestones'), true, 'M');
  look(join(project.dir, 'quick'), false, 'Q');
  look(join(project.dir, 'research'), false, 'R');
}

// A broken workspace blocks every unit, so it is also checked by `check <ID>`
// (.specstral/architecture/workspace.md ## CLI).
// With an ID, a valid workspace also gets a warning when no test glob starts with the workspace
// path, the refused keys of the client's local git config (rule workspace-config), and the trace
// rule (workspace-trace), .specstral/architecture/workspace-flow.md ## Where the work goes, ## Check.
function checkWorkspace(ctx: Context, unit: Unit | undefined): void {
  const ws = readWorkspace(ctx.project);
  if (!ws) return;
  if (ws.problem) {
    error(ctx, join(ctx.project.dir, 'config.yaml'), ws.line, 'workspace', `the workspace "${ws.path}": ${ws.problem.text}.`, '/specstral:setup');
    return;
  }
  if (!unit) return;
  // The tamper check and the edit hook find the client AC test files by these globs (M-019 D-17).
  const prefix = `${workspacePrefix(ws)}/`;
  if (!testGlobs(ctx.project).some((g) => g.startsWith(prefix))) {
    warn(ctx, join(ctx.project.dir, 'testing.md'), 'test-paths', `no glob under ## Test paths starts with the workspace path ${prefix}, so no client test file is an AC test file.`, `add the client's test paths under ## Test paths with the prefix ${prefix} (for example "- \`${prefix}test/**\`").`);
  }
  for (const item of refusedConfig(ws)) {
    // The next action is the command alone, so that it copies as it is (there is no allow list).
    error(ctx, join(ws.dir, item.file), undefined, 'workspace-config', `the client repo's local git config, refs, or remote files name what the flow refuses: ${item.name}.`, item.command ?? 'the user fixes the config file so that git can read it.');
  }
  const base = clientDefault(ws);
  if (base.others.length > 0) {
    // The unit's client range is unknown, so its commits are not read (M-019 report D-29).
    const unknown = unknownDefault(ws, base);
    error(ctx, ws.dir, undefined, 'workspace-default', unknown.message, `${unknown.fix}.`);
  }
  checkTrace(ctx, ws, unit, base);
}

const TRACE_NEXT = "do not push; the user rewords or drops the commit, or renames the branch (a client history rewrite is the user's).";
// A Specstral ID in a client commit message: a unit or backlog ID, a dotted local ID, or a bare
// local ID.
const TRACE_ID = /\b(?:[IMQR]-\d{3,}(?:\.(?:AC|T|F|D)-\d{2,})?|B-\d{3,}|(?:AC|T|F|D)-\d{2,})\b/g;
// A client branch named like a root unit branch (.specstral/architecture/git.md ## Branching).
const ROOT_BRANCH = /^(?:[iqr]-\d{3,}-|specstral-setup$)/;
// A commit line of the --format of the trace reads.
const TRACE_COMMIT = /^\n?\x01([0-9a-f]{40,64})$/;

// A git log read in the client repo in the safe form: no signature check, no textconv, no external
// diff, no color; the root commit shows its diff.
function clientLog(ws: Workspace, args: string[]): string {
  return clientGit(ws.dir, [...NO_SIGNATURE, 'log', '--no-textconv', '--no-ext-diff', '--no-color', '--root', '--no-renames', ...args]).stdout;
}

// Rule workspace-trace (.specstral/architecture/workspace-flow.md ## Check, M-019 D-07): each commit
// of the unit's client range whose message or diff carries Specstral into the client repo, and each
// client branch named like a root unit branch. Only the messages, the paths, and the added lines of
// AGENTS.md and CLAUDE.md are read, never the content of another file.
function checkTrace(ctx: Context, ws: Workspace, unit: Unit, base: ClientDefault): void {
  const at = ws.dir;
  for (const ref of clientGit(ws.dir, ['for-each-ref', '--format=%(refname)', 'refs/heads/']).stdout.split('\n')) {
    const branch = ref.slice('refs/heads/'.length);
    if (ref.startsWith('refs/heads/') && ROOT_BRANCH.test(branch)) {
      error(ctx, at, undefined, 'workspace-trace', `the client branch ${escapeControl(branch)} is named like a Specstral unit branch.`, TRACE_NEXT);
    }
  }
  const branch = clientBranch(ctx.project, unit);
  if (!branch || !hasClientBranch(ws, branch) || base.others.length > 0) return;
  const tip = `refs/heads/${branch}`;
  const mergeBase = base.ref ? clientGit(ws.dir, ['merge-base', base.ref, tip]).stdout.trim().split('\n')[0] : undefined;
  const range = mergeBase ? [`${mergeBase}..${tip}`] : [tip];
  const reasons = new Map<string, string[]>();
  const add = (commit: string, reason: string) => reasons.set(commit, [...(reasons.get(commit) ?? []), reason]);

  for (const entry of clientLog(ws, ['-z', '--format=%H%n%B', '--end-of-options', ...range, '--']).split('\0')) {
    const nl = entry.indexOf('\n');
    const commit = (nl < 0 ? entry : entry.slice(0, nl)).trim();
    if (!/^[0-9a-f]{40,64}$/.test(commit)) continue;
    const text = nl < 0 ? '' : entry.slice(nl + 1);
    const ids = [...new Set(text.match(TRACE_ID) ?? [])];
    // A Refs: line counts only by the Specstral ID that it names: a client trailer such as
    // "Refs: #12" passes (M-019 D-26).
    if (ids.length > 0) add(commit, `its message holds the Specstral ID ${ids.join(', ')}`);
    if (/specstral/i.test(text)) add(commit, 'its message holds the word specstral');
  }

  let commit = '';
  for (const token of clientLog(ws, ['-z', '--name-only', '--diff-filter=A', '--format=%x01%H', '--end-of-options', ...range, '--']).split('\0')) {
    const marker = TRACE_COMMIT.exec(token);
    if (marker) {
      commit = marker[1] ?? '';
      continue;
    }
    const path = token.replace(/^\n/, '');
    if (commit === '' || path === '') continue;
    if (path.split('/').slice(0, -1).includes('.specstral')) add(commit, `its diff adds the Specstral file ${escapeControl(path)}`);
    if (isSecretFile(path)) add(commit, `its diff adds the secret file ${escapeControl(path)}`);
  }

  // -a: an attribute that marks the file binary still shows its lines; -U0: only the changed lines.
  const patch = clientLog(ws, ['-a', '-p', '-U0', '--src-prefix=a/', '--dst-prefix=b/', '--format=%x01%H', '--end-of-options', ...range, '--', ':(glob)**/AGENTS.md', ':(glob)**/CLAUDE.md']);
  commit = '';
  let file = '';
  let inHunk = false;
  const flagged = new Set<string>();
  for (const line of patch.split('\n')) {
    const marker = TRACE_COMMIT.exec(line);
    if (marker) [commit, file, inHunk] = [marker[1] ?? '', '', false];
    else if (line.startsWith('diff --git ')) [file, inHunk] = ['', false];
    else if (!inHunk && line.startsWith('+++ ')) file = line.slice(4).replace(/^"?b\//, '').replace(/"$/, '');
    else if (line.startsWith('@@')) inHunk = true;
    else if (inHunk && line.startsWith('+') && (line.includes(BLOCK_START) || line.includes(BLOCK_END)) && !flagged.has(`${commit}\0${file}`)) {
      flagged.add(`${commit}\0${file}`);
      add(commit, `its diff adds a managed-block marker line to ${escapeControl(file)}`);
    }
  }

  for (const [sha, list] of reasons) {
    error(ctx, at, undefined, 'workspace-trace', `the client commit ${sha.slice(0, 12)} on ${escapeControl(branch)} carries Specstral into the client repo: ${list.join('; ')}.`, TRACE_NEXT);
  }
}

function globalDuplicates(ctx: Context): void {
  const { project } = ctx;
  const seen = new Map<string, Unit>();
  for (const unit of project.units) {
    const first = seen.get(unit.id);
    if (first) error(ctx, unit.dir, undefined, 'duplicate-id', `${unit.id} is also ${project.rel(first.dir)}.`, 'IDs come only from specstral new; allocate a new ID for one of them.');
    else seen.set(unit.id, unit);
  }
  const rows = new Map<string, string>();
  for (const initiative of project.units.filter((u) => u.type === 'I')) {
    const doc = project.doc(initiative.file);
    for (const row of project.rows(initiative)) {
      const first = rows.get(row.id);
      if (doc && first) error(ctx, doc, row.line, 'duplicate-id', `the ${row.id} row is also at ${first}.`, 'allocate a new ID with specstral new M --in I-###.');
      else rows.set(row.id, `${project.rel(initiative.file)}:${row.line}`);
    }
  }
  const roadmap = project.doc(join(project.dir, 'roadmap.md'));
  const backlog = roadmap && findSection(roadmap, 'Backlog');
  if (!roadmap || !backlog) return;
  const backlogRows = new Map<string, number>();
  for (const line of contentLines(roadmap, backlog)) {
    const id = /^- (B-\d{3,}):/.exec(line.text)?.[1];
    if (!id) continue;
    if (backlogRows.has(id)) error(ctx, roadmap, line.line, 'duplicate-id', `${id} is also at line ${backlogRows.get(id)}.`, 'allocate a new ID with specstral new B.');
    else backlogRows.set(id, line.line);
  }
}

// The pointers of `## Next` of roadmap.md (rule `next-row`, M-029 D-03, report.md D-05): one
// warning on the row's line for each named `B-###` that `## Backlog` does not hold. A warning, not
// an error: a stale pointer loses no work, and an error would stop the close of every command.
function checkNextRows(ctx: Context): void {
  const { project } = ctx;
  const path = join(project.dir, 'roadmap.md');
  const held = backlogIds(roadmapDoc(project));
  for (const row of nextRows(roadmapDoc(project))) {
    const gone = row.ids.filter((id) => !held.has(id));
    const none = !namesHeldRow(row, held);
    const kind = row.quick ? 'the Quick: row' : 'this ## Next row';
    for (const id of gone) {
      const next = row.quick && none ? `remove the Quick: row; it names no backlog row that is left (${id} included).` : `remove ${id} from the row.`;
      warn(ctx, path, 'next-row', `${kind} names ${id}, which ## Backlog does not hold.`, next, row.line);
    }
  }
}

function allMarkdown(dir: string, base: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (relative(base, path) === '.local') return [];
    const stat = statOf(path);
    if (stat?.isDirectory()) return allMarkdown(path, base);
    return stat?.isFile() && name.endsWith('.md') ? [path] : [];
  });
}

export function runCheck(argv: string[], cwd: string): CheckResult {
  const args = parse(argv, []);
  const [id, ...rest] = args.positionals;
  if (rest.length > 0) throw usage(`unexpected argument "${rest[0]}".`);
  if (id !== undefined && !/^[IMQR]-\d{3,}$/.test(id)) throw usage(`"${id}" is not a unit ID (I, M, Q, or R).`);

  const project = new Project(findRoot(cwd));
  if (!existsSync(project.dir)) throw refuse('setup', 'no .specstral/ folder.', 'run /specstral:setup.');
  const ctx: Context = { project, issues: [], workspace: readWorkspace(project) !== undefined, unreached: new Map() };
  const withGit = isRepo(project.root);
  let knownIds: Set<string> | undefined;
  const known = () => (knownIds ??= knownUnitIds(project.root, withGit));
  const cache = new Map<string, Set<string>>();

  let scope: Unit[];
  let refDocs: string[];
  if (id !== undefined) {
    const row = project.unit(id) ? undefined : project.row(id);
    // A milestone that is only a row is checked in the initiative plan.md that holds it.
    const unit = project.unit(row?.initiative ?? id);
    if (!unit) throw refuse('unknown-unit', `${id} is not in this working tree.`, 'run specstral status, or switch to its branch.');
    scope = [unit];
    refDocs = project.unitFiles(unit);
    const doc = project.doc(unit.file);
    if (unit.type === 'M' && doc && scalar(doc, 'type') === 'design') checkDesignValues(ctx);
  } else {
    scope = project.units;
    refDocs = allMarkdown(project.dir, project.dir);
    const config = project.config();
    if (config) ctx.issues.push(...validateFrontmatter('config', config, project.rel(config.path)));
    else error(ctx, join(project.dir, 'config.yaml'), undefined, 'config', 'no config.yaml.', 'run /specstral:setup.');
    const roadmap = project.doc(join(project.dir, 'roadmap.md'));
    if (roadmap) checkContracts(ctx, roadmap, FILE_CONTRACTS.roadmap ?? {}, 'roadmap');
    checkNextRows(ctx);
    checkProjectCaps(ctx);
    checkAreaFiles(ctx);
    checkDesignValues(ctx);
    strays(ctx);
  }
  for (const unit of scope) {
    checkUnit(ctx, unitFiles(project, unit));
    if (unit.type === 'I') {
      checkRows(ctx, unit);
      checkOpenQuestions(ctx, unit);
    }
    if (unit.type === 'M' || unit.type === 'Q') checkRecordRows(ctx, unit);
    if (unit.type === 'M') {
      checkFolderRow(ctx, unit);
      checkMockupTokens(ctx, unit);
      checkSiblings(ctx, unit);
    }
  }
  checkAcTests(ctx, scope, withGit);
  for (const path of leftoverFiles(project, scope, id === undefined)) {
    const doc = project.doc(path);
    if (doc) checkLeftovers(ctx, doc, frozenSpec(project, doc));
  }
  for (const path of refDocs) {
    const doc = project.doc(path);
    if (doc) checkRefs(ctx, doc, known, cache);
  }
  globalDuplicates(ctx);
  checkWorkspace(ctx, id !== undefined ? scope[0] : undefined);

  const issues = ctx.issues.sort((a, b) => a.path.localeCompare(b.path) || (a.line ?? 0) - (b.line ?? 0));
  const errors = issues.filter((i) => i.level === 'error').length;
  const out = [...issues.map(formatIssue), `check: ${errors} errors, ${issues.length - errors} warnings`];
  return { text: out.join('\n'), code: errors > 0 ? 1 : 0 };
}
