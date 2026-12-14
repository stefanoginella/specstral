import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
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
// condition ("only for a `design` milestone", "with a `workspace:` key", "in an existing project") does not. Tokens
// are characters ÷ 4. Each cap is the M-034 load rounded up to the next 100 tokens; a raise is an edit of the cap,
// with its reason in the commit body.
export interface CommandCap {
  // The always-read plugin files besides the SKILL.md, relative to the plugin folder.
  files: string[];
  cap: number;
}

export const COMMAND_CAPS: Record<string, CommandCap> = {
  build: { files: ['references/start.md', 'references/build-rules.md', 'references/close.md', 'references/test-quality.md', 'references/review.md', 'references/agents.md'], cap: 22_400 },
  define: { files: ['references/start.md', 'references/interview.md', 'references/close.md', 'references/roadmap-match.md', 'references/agents.md'], cap: 14_600 },
  handoff: { files: ['references/start.md'], cap: 3_700 },
  plan: { files: ['references/start.md', 'references/interview.md', 'references/close.md', 'references/writers.md', 'references/agents.md', 'references/roadmap-match.md', 'templates/architecture.md'], cap: 16_300 },
  quick: { files: ['references/start.md', 'references/routing.md', 'references/build-rules.md', 'references/close.md', 'references/test-quality.md', 'references/review.md', 'references/agents.md', 'references/roadmap-match.md'], cap: 30_100 },
  release: { files: ['references/start.md', 'references/close.md', 'references/release-order.md'], cap: 10_100 },
  review: { files: ['references/start.md', 'references/review.md', 'references/agents.md'], cap: 13_500 },
  setup: { files: ['references/start.md', 'references/close.md', 'references/setup-host.md', 'references/setup-docs.md', 'templates/config.yaml', 'templates/agents-block.md'], cap: 13_600 },
  status: { files: ['references/start.md'], cap: 3_200 },
  triage: { files: ['references/start.md', 'references/roadmap-match.md', 'references/close.md', 'references/triage-merge.md'], cap: 13_000 },
  uat: { files: ['references/start.md', 'references/build-rules.md', 'references/close.md', 'references/test-quality.md', 'references/review.md', 'references/agents.md'], cap: 23_900 },
};

// The cap of each agent file, by its name in plugin/agents/.
export const AGENT_CAPS: Record<string, number> = {
  checker: 3_400,
  explorer: 2_700,
  implementer: 4_300,
  researcher: 1_900,
  reviewer: 8_300,
  'test-writer': 3_900,
  verifier: 4_800,
};

export const tokens = (count: number): number => Math.ceil(count / 4);

export interface BudgetRow {
  // `build` for a command, `agents/reviewer.md` for an agent file.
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

// The rows of each command and agent file that has a cap row and whose files all exist.
export function budgetRows(pluginDir: string, commands = COMMAND_CAPS, agents = AGENT_CAPS): BudgetRow[] {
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
  return rows;
}

// Each problem of the cap rows: a skill or agent file with no row, a row with no skill or agent file, a file of a
// command row that does not exist or is not in that skill's `## Read first` list, and a load above its cap.
export function budgetIssues(pluginDir: string, commands = COMMAND_CAPS, agents = AGENT_CAPS): string[] {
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
    for (const file of row.files) {
      if (!existsSync(join(pluginDir, file))) issues.push(`skill ${name}: plugin/${file} of its cap row does not exist. Next: fix the row.`);
      else if (!listed.has(file)) issues.push(`skill ${name}: plugin/${file} of its cap row is not in its ## Read first list. Next: remove it from the row, or list it in the skill.`);
    }
  }
  const agentsDir = join(pluginDir, 'agents');
  const agentNames = existsSync(agentsDir) ? readdirSync(agentsDir).filter((n) => n.endsWith('.md')).map((n) => n.slice(0, -3)).sort() : [];
  for (const name of agentNames.filter((n) => !(n in agents))) {
    issues.push(`agent file agents/${name}.md has no cap row. Next: add it to AGENT_CAPS of scripts/check-budget.ts.`);
  }
  for (const name of Object.keys(agents).filter((n) => !agentNames.includes(n))) {
    issues.push(`agent file agents/${name}.md has a cap row but does not exist. Next: remove the row or fix its name.`);
  }
  for (const row of budgetRows(pluginDir, commands, agents)) {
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
  for (const issue of budgetIssues(pluginDir)) {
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
