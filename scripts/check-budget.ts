import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './build.ts';
import { chars } from '../src/caps.ts';

// Commands are user-only, so the plugin adds almost no always-loaded context (.specstral/architecture/principles.md ## Artifacts and context).
// `claude plugin details` also counts user-only skill descriptions, so this cap is above the real load.
export const ALWAYS_ON_CAP = 1100;

export function parseAlwaysOn(output: string): number | undefined {
  const match = /Always-on:\s+~?([\d,]+)\s+tok/.exec(output);
  return match?.[1] === undefined ? undefined : Number(match[1].replaceAll(',', ''));
}

// The prompt load of each command and agent file (M-034 D-01 to D-03, D-07). A command's load is its SKILL.md plus
// each plugin file of its `## Read first` list that every run reads: a timing word ("before the review") counts, a
// condition ("only for a `design` milestone", "with a `workspace:` key", "in an existing project") does not. A part
// that a core file of that list names for every run of the command ("every `quick` run") counts in its row too
// (M-037 D-09). Tokens are characters ÷ 4. Each cap is the load rounded up to the next 100 tokens: the M-034 load,
// and for a command whose load dropped in M-037 (build, define, plan, quick, review, triage, uat), its M-037 load
// (M-037 D-05), and for one whose load dropped in M-038 (define, plan, setup, triage, uat), its M-038 load (M-038
// D-03), and for each command, its M-039 load after the audit (M-039 D-05), but for release, its M-046 load, for
// build and define, their Q-042 load, for plan, its Q-045 load, and for one whose load dropped in M-048 (define, plan,
// review), its M-048 load. In M-053, a review lead took over the review, so build, quick, and uat no longer read
// review.md and review-results.md in every run. In M-052, they stopped reading test-quality.md in every run, and each cap
// is its M-052 load, as for define and plan. A raise is an edit of the cap, with its reason in the commit body.
export interface CommandCap {
  // The always-read plugin files besides the SKILL.md, relative to the plugin folder.
  files: string[];
  cap: number;
}

export const COMMAND_CAPS: Record<string, CommandCap> = {
  build: { files: ['references/start.md', 'references/build-rules.md', 'references/close.md', 'references/agents.md'], cap: 12_000 },
  define: { files: ['references/start.md', 'references/interview.md', 'references/close.md', 'references/roadmap-match.md', 'references/agents.md'], cap: 11_000 },
  handoff: { files: ['references/start.md'], cap: 3_400 },
  plan: { files: ['references/start.md', 'references/interview.md', 'references/close.md', 'references/writers.md', 'references/agents.md', 'references/roadmap-match.md', 'references/roadmap-match-plan.md', 'templates/architecture.md'], cap: 14_200 },
  quick: { files: ['references/start.md', 'references/routing.md', 'references/build-rules.md', 'references/close.md', 'references/agents.md', 'references/roadmap-match.md', 'references/roadmap-match-quick.md'], cap: 17_900 },
  release: { files: ['references/start.md', 'references/close.md', 'references/release-order.md'], cap: 9_700 },
  review: { files: ['references/start.md', 'references/review.md', 'references/review-adhoc.md', 'references/agents.md'], cap: 12_200 },
  setup: { files: ['references/start.md', 'references/close.md', 'references/setup-host.md', 'references/setup-docs.md', 'templates/config.yaml', 'templates/agents-block.md'], cap: 13_200 },
  status: { files: ['references/start.md'], cap: 3_000 },
  triage: { files: ['references/start.md', 'references/roadmap-match.md', 'references/close.md', 'references/triage-merge.md'], cap: 8_800 },
  uat: { files: ['references/start.md', 'references/build-rules.md', 'references/close.md', 'references/review-uat.md', 'references/agents.md'], cap: 14_000 },
};

// The cap of each agent file, by its name in plugin/agents/: its size rounded up to the next 100 tokens
// (Q-036.AC-04).
export const AGENT_CAPS: Record<string, number> = {
  checker: 3_300,
  explorer: 3_600,
  implementer: 4_200,
  merger: 2_500,
  researcher: 1_900,
  'review-lead': 3_700,
  reviewer: 8_100,
  'test-writer': 3_800,
  verifier: 4_700,
};

// The cap of each reference file that no command row counts, by its path relative to the plugin folder (M-037 D-05,
// D-06, D-09): its size rounded up to the next 100 tokens.
export const REFERENCE_CAPS: Record<string, number> = {
  'references/ac-changes.md': 2_700,
  'references/ai-checklist.md': 1_500,
  'references/backlog-rows.md': 1_500,
  'references/baseline-review.md': 6_100,
  'references/build-types.md': 1_000,
  'references/build-workspace.md': 2_000,
  'references/code-map.md': 1_300,
  'references/define-variants.md': 800,
  'references/design.md': 6_200,
  'references/explore.md': 1_700,
  'references/live-write.md': 900,
  'references/old-problems.md': 1_900,
  'references/release-combined-workspace.md': 4_500,
  'references/release-combined.md': 4_500,
  'references/release-stopped.md': 2_600,
  'references/release-workspace.md': 4_300,
  'references/result-add.md': 1_400,
  'references/review-lead.md': 2_200,
  'references/review-merge.md': 1_500,
  'references/review-results.md': 1_000,
  'references/review-resume.md': 1_100,
  'references/review-strict.md': 400,
  'references/setup-facts.md': 1_100,
  'references/setup-workspace.md': 4_100,
  'references/skip-marker.md': 700,
  'references/test-quality.md': 1_100,
  'references/triage-ask.md': 500,
  'references/triage-check.md': 3_000,
  'references/triage-commit.md': 1_400,
  'references/triage-input.md': 1_200,
  'references/triage-vision.md': 650,
  'references/uat-done.md': 2_000,
  'references/visual-check.md': 1_700,
  'references/worker-results.md': 1_200,
  'references/workspace.md': 1_000,
};

export const tokens = (count: number): number => Math.ceil(count / 4);

export interface BudgetRow {
  // `build` for a command, `agents/reviewer.md` for an agent file, `references/design.md` for a reference file.
  name: string;
  // The files of the load, relative to the plugin folder.
  files: string[];
  load: number;
  cap: number;
}

// The plugin files that the `## Read first` section of a SKILL.md names as `${CLAUDE_PLUGIN_ROOT}/<path>`.
export function readFirstFiles(skill: string): Set<string> {
  const section = /^## Read first\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(skill.replaceAll('\r\n', '\n'))?.[1] ?? '';
  return new Set([...section.matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([A-Za-z0-9_.\/-]+[A-Za-z0-9_])/g)].map((m) => m[1]!));
}

// The parts that the `## Parts` section of a core file names, each as `- `<plugin root>/<path>`: <condition>` (M-037
// D-08), with the path relative to the plugin folder.
function namedParts(text: string): Array<{ part: string; condition: string }> {
  const section = /^## Parts\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(text.replaceAll('\r\n', '\n'))?.[1] ?? '';
  return [...section.matchAll(/^- `<plugin root>\/([A-Za-z0-9_.\/-]+[A-Za-z0-9_])`: (.*)$/gm)].map((m) => ({ part: m[1]!, condition: m[2]! }));
}

// The parts that a core file of a skill's `## Read first` list names with "every `<command>` run" as its whole
// condition (a final period allowed; "every `review` run at `strict`" is a condition, not every run), each with the
// core that names it: a command row may count them though the skill does not list them (M-037 D-09).
function everyRunParts(pluginDir: string, command: string, listed: Set<string>): Map<string, string> {
  const parts = new Map<string, string>();
  const every = `every \`${command}\` run`;
  for (const file of listed) {
    const path = join(pluginDir, file);
    if (!existsSync(path) || !statSync(path).isFile()) continue;
    for (const { part, condition } of namedParts(readFileSync(path, 'utf8'))) {
      if (condition === every || condition === `${every}.`) parts.set(part, file);
    }
  }
  return parts;
}

// Each command row that leaves out a part that a core file of its skill's `## Read first` list names for every run
// of that command, so its load would leave out text that each run reads. The script runs it besides budgetIssues,
// which only checks that a row may count such a part (D-09).
export function missingPartIssues(pluginDir: string, commands = COMMAND_CAPS): string[] {
  const issues: string[] = [];
  for (const [name, row] of Object.entries(commands)) {
    const skill = join(pluginDir, 'skills', name, 'SKILL.md');
    if (!existsSync(skill)) continue;
    for (const [part, core] of everyRunParts(pluginDir, name, readFirstFiles(readFileSync(skill, 'utf8')))) {
      if (!row.files.includes(part)) {
        issues.push(`skill ${name}: plugin/${part}, which plugin/${core} names for every \`${name}\` run, is not in its cap row. Next: add it to the row in COMMAND_CAPS of scripts/check-budget.ts.`);
      }
    }
  }
  return issues;
}

// The rows of each command, agent file, and reference file that has a cap row and whose files all exist.
export function budgetRows(pluginDir: string, commands = COMMAND_CAPS, agents = AGENT_CAPS, references = REFERENCE_CAPS): BudgetRow[] {
  const size = (files: string[]): number => tokens(files.reduce((sum, f) => sum + chars(readFileSync(join(pluginDir, f), 'utf8')), 0));
  const rows: BudgetRow[] = [];
  for (const [name, row] of Object.entries(commands)) {
    const files = [`skills/${name}/SKILL.md`, ...row.files];
    if (files.every((f) => existsSync(join(pluginDir, f)))) rows.push({ name, files, load: size(files), cap: row.cap });
  }
  for (const [name, cap] of Object.entries(agents)) {
    const file = `agents/${name}.md`;
    if (existsSync(join(pluginDir, file))) rows.push({ name: file, files: [file], load: size([file]), cap });
  }
  for (const [file, cap] of Object.entries(references)) {
    if (existsSync(join(pluginDir, file))) rows.push({ name: file, files: [file], load: size([file]), cap });
  }
  return rows;
}

// Each problem of the cap rows: a skill, agent, or reference file with no row (a reference file that a command row
// counts needs none), a row with no skill, agent, or reference file, a file of a command row that does not exist or
// is neither in that skill's `## Read first` list nor a part that a listed core file names for every run of that
// command, and a load above its cap.
export function budgetIssues(pluginDir: string, commands = COMMAND_CAPS, agents = AGENT_CAPS, references = REFERENCE_CAPS): string[] {
  const issues: string[] = [];
  const skillsDir = join(pluginDir, 'skills');
  const skills = existsSync(skillsDir) ? readdirSync(skillsDir).filter((n) => existsSync(join(skillsDir, n, 'SKILL.md'))).sort() : [];
  for (const name of skills.filter((n) => !(n in commands))) {
    issues.push(`skill ${name} has no cap row. Next: add its row to COMMAND_CAPS of scripts/check-budget.ts: its always-read files and its cap.`);
  }
  for (const [name, row] of Object.entries(commands)) {
    const skill = join(skillsDir, name, 'SKILL.md');
    if (!existsSync(skill)) {
      issues.push(`skill ${name} has a cap row but no plugin/skills/${name}/SKILL.md. Next: remove the row or fix its name.`);
      continue;
    }
    const listed = readFirstFiles(readFileSync(skill, 'utf8'));
    const parts = everyRunParts(pluginDir, name, listed);
    for (const file of row.files) {
      if (!existsSync(join(pluginDir, file))) issues.push(`skill ${name}: plugin/${file} of its cap row does not exist. Next: fix the row.`);
      else if (!listed.has(file) && !parts.has(file)) {
        issues.push(`skill ${name}: plugin/${file} of its cap row is not in its ## Read first list. Next: remove it from the row, list it in the skill, or name it with "every \`${name}\` run" in the ## Parts of a core file that the skill lists.`);
      }
    }
  }
  const referencesDir = join(pluginDir, 'references');
  const referenceFiles = existsSync(referencesDir) ? readdirSync(referencesDir).filter((n) => n.endsWith('.md')).map((n) => `references/${n}`).sort() : [];
  const counted = new Set(Object.values(commands).flatMap((row) => row.files));
  for (const file of referenceFiles.filter((f) => !counted.has(f) && !(f in references))) {
    issues.push(`reference file ${file} is in no command row and has no cap row. Next: add it to REFERENCE_CAPS of scripts/check-budget.ts at its size rounded up to the next 100 tokens.`);
  }
  for (const file of Object.keys(references).filter((f) => !existsSync(join(pluginDir, f)))) {
    issues.push(`reference file ${file} has a cap row but does not exist. Next: remove the row or fix its path.`);
  }
  const agentsDir = join(pluginDir, 'agents');
  const agentNames = existsSync(agentsDir) ? readdirSync(agentsDir).filter((n) => n.endsWith('.md')).map((n) => n.slice(0, -3)).sort() : [];
  for (const name of agentNames.filter((n) => !(n in agents))) {
    issues.push(`agent file agents/${name}.md has no cap row. Next: add it to AGENT_CAPS of scripts/check-budget.ts.`);
  }
  for (const name of Object.keys(agents).filter((n) => !agentNames.includes(n))) {
    issues.push(`agent file agents/${name}.md has a cap row but does not exist. Next: remove the row or fix its name.`);
  }
  for (const row of budgetRows(pluginDir, commands, agents, references)) {
    if (row.load > row.cap) {
      issues.push(`${row.name} loads ~${row.load} tok, cap ${row.cap}. Next: cut its text, or raise the cap in scripts/check-budget.ts with the reason in the commit body.`);
    }
  }
  return issues;
}

if (import.meta.main) {
  const pluginDir = join(ROOT, 'plugin');
  let failed = false;
  for (const row of budgetRows(pluginDir)) console.log(`budget: ${row.name} ~${row.load} tok (cap ${row.cap})`);
  for (const issue of [...budgetIssues(pluginDir), ...missingPartIssues(pluginDir)]) {
    console.error(`budget: ${issue}`);
    failed = true;
  }
  const output = execFileSync('claude', ['--plugin-dir', './plugin', 'plugin', 'details', 'specstral'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  const always = parseAlwaysOn(output);
  if (always === undefined) {
    console.error(`budget: cannot read the always-on cost. Next: fix the parser for this output:\n${output}`);
    process.exit(1);
  }
  if (always > ALWAYS_ON_CAP) {
    console.error(`budget: always-on cost is ~${always} tok, cap ${ALWAYS_ON_CAP}. Next: shorten skill descriptions or make the skill user-only.`);
    failed = true;
  } else {
    console.log(`budget: always-on ~${always} tok (cap ${ALWAYS_ON_CAP})`);
  }
  if (failed) process.exit(1);
}
