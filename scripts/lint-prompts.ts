import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, dirname, basename } from 'node:path';
import { ROOT } from './build.ts';

// Prompt rules of spec §2.5 and plugin-file caps of spec §7.5, for the files in plugin/.

export interface LintIssue {
  level: 'error' | 'warn';
  file: string;
  line?: number;
  rule: string;
  message: string;
}

const EMPHASIS = ['MUST', 'NEVER', 'ALWAYS', 'CRITICAL', 'IMPORTANT', 'REQUIRED', 'SHALL', 'SHOULD', 'NOT', "DON'T", 'ONLY', 'WARNING'];
const EMPHASIS_RE = new RegExp(`(?<![\\w'])(${EMPHASIS.join('|')})(?![\\w'])`, 'g');

const PHRASES: Array<[RegExp, string]> = [
  [/double[- ]check/i, 'name the one concrete check instead'],
  [/verify your work/i, 'name the one concrete check instead'],
  [/think carefully/i, 'effort controls thinking; remove it'],
  [/step[- ]by[- ]step/i, 'effort controls thinking; remove it'],
];

const SKILL_OUTLINE = ['Goal', 'Read first', 'Invariants', 'Output', 'Done when', 'Stop and ask when'];
const AGENT_OUTLINE = ['Goal', 'Invariants', 'Return', 'Done when'];

// Hard caps: warn at the cap, fail at 1.5x (spec §7.5).
const CAPS = { skillBody: 10_000, startMd: 3_000, skillDescription: 250 };

function chars(text: string): number {
  return [...text].length;
}

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function splitFrontmatter(text: string): { frontmatter: string[]; body: string; bodyStart: number } {
  const lines = text.split('\n');
  if (lines[0] !== '---') return { frontmatter: [], body: text, bodyStart: 1 };
  const end = lines.indexOf('---', 1);
  if (end === -1) return { frontmatter: [], body: text, bodyStart: 1 };
  return { frontmatter: lines.slice(1, end), body: lines.slice(end + 1).join('\n'), bodyStart: end + 2 };
}

function field(frontmatter: string[], key: string): string | undefined {
  const line = frontmatter.find((l) => l.startsWith(`${key}:`));
  return line?.slice(key.length + 1).trim().replace(/^(["'])(.*)\1$/, '$2');
}

// Prose lines with code removed: fenced blocks become empty lines, inline code spans are cut.
function proseLines(body: string): string[] {
  let fenced = false;
  return body.split('\n').map((line) => {
    if (/^\s*(```|~~~)/.test(line)) {
      fenced = !fenced;
      return '';
    }
    return fenced ? '' : line.replace(/`[^`]*`/g, '');
  });
}

function capIssue(file: string, what: string, size: number, cap: number): LintIssue | undefined {
  if (size > cap * 1.5) return { level: 'error', file, rule: 'cap', message: `${what} is ${size} chars, over 1.5x the cap of ${cap}. Split it or move text to a reference file.` };
  if (size > cap) return { level: 'warn', file, rule: 'cap', message: `${what} is ${size} chars, over the cap of ${cap}.` };
  return undefined;
}

function lintFile(pluginDir: string, path: string): LintIssue[] {
  const file = relative(pluginDir, path);
  const text = readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
  const { frontmatter, body, bodyStart } = splitFrontmatter(text);
  const issues: LintIssue[] = [];

  proseLines(body).forEach((line, i) => {
    for (const match of line.matchAll(EMPHASIS_RE)) {
      issues.push({ level: 'error', file, line: bodyStart + i, rule: 'emphasis', message: `uppercase "${match[1]}". Write "Use X when…" with a reason instead.` });
    }
    for (const [re, fix] of PHRASES) {
      const match = re.exec(line);
      if (match) issues.push({ level: 'error', file, line: bodyStart + i, rule: 'phrase', message: `"${match[0]}": ${fix}.` });
    }
  });

  const isSkill = basename(path) === 'SKILL.md' && relative(pluginDir, path).startsWith('skills/');
  body.split('\n').forEach((line, i) => {
    // Claude Code replaces the variable only in SKILL.md text; other files name plugin files as `<plugin root>/…`.
    if (!isSkill && line.includes('${CLAUDE_PLUGIN_ROOT}')) {
      issues.push({ level: 'error', file, line: bodyStart + i, rule: 'plugin-root', message: '${CLAUDE_PLUGIN_ROOT} is replaced only in SKILL.md. Write "<plugin root>/…", and list the path in the Read first section of the skills that load this file.' });
    }
    if (isSkill && line.includes('<plugin root>')) {
      issues.push({ level: 'error', file, line: bodyStart + i, rule: 'plugin-root', message: 'a skill cannot resolve "<plugin root>". Write ${CLAUDE_PLUGIN_ROOT}/…; Claude Code replaces it in SKILL.md.' });
    }
    const refs = [
      ...[...line.matchAll(/(?:\$\{CLAUDE_PLUGIN_ROOT\}|<plugin root>)\/([^\s`'")\]]+)/g)].map((m) => join(pluginDir, m[1] ?? '')),
      ...[...line.matchAll(/\]\(([^)\s]+)\)/g)]
        .map((m) => m[1] ?? '')
        .filter((target) => !/^([a-z]+:|#|\$\{)/i.test(target))
        .map((target) => join(dirname(path), target.split('#')[0] ?? '')),
    ];
    for (const ref of refs) {
      const target = ref.replace(/[.,;:]+$/, '');
      if (/[<>*{}…]/.test(target)) continue;
      if (!existsSync(target)) {
        issues.push({ level: 'error', file, line: bodyStart + i, rule: 'reference', message: `${relative(pluginDir, target)} does not exist. Fix the path or add the file.` });
      }
    }
  });

  const isAgent = dirname(file) === 'agents' && file.endsWith('.md');
  if (isSkill || isAgent) {
    const outline = isSkill ? SKILL_OUTLINE : AGENT_OUTLINE;
    const headings = body.split('\n').filter((l) => l.startsWith('## ')).map((l) => l.slice(3).trim());
    const found = outline.filter((h) => headings.includes(h));
    const missing = outline.filter((h) => !headings.includes(h));
    if (missing.length > 0) {
      issues.push({ level: 'error', file, rule: 'outline', message: `missing sections: ${missing.join(', ')}. Use the outline of spec §2.5.` });
    }
    const order = found.map((h) => headings.indexOf(h));
    if (order.some((pos, i) => i > 0 && pos < (order[i - 1] ?? 0))) {
      issues.push({ level: 'error', file, rule: 'outline', message: `sections out of order. Use: ${outline.join(', ')}.` });
    }
  }

  if (isSkill) {
    if (field(frontmatter, 'disable-model-invocation') !== 'true') {
      issues.push({ level: 'error', file, rule: 'user-only', message: 'no "disable-model-invocation: true". Commands are user-only (spec §4.1).' });
    }
    const description = field(frontmatter, 'description');
    if (description === undefined) {
      issues.push({ level: 'error', file, rule: 'frontmatter', message: 'no description.' });
    } else {
      const issue = capIssue(file, 'skill description', chars(description), CAPS.skillDescription);
      if (issue) issues.push(issue);
    }
    const issue = capIssue(file, 'skill body', chars(body), CAPS.skillBody);
    if (issue) issues.push(issue);
  }

  if (file === join('references', 'start.md')) {
    const issue = capIssue(file, 'start.md', chars(text), CAPS.startMd);
    if (issue) issues.push(issue);
  }
  return issues;
}

export function lintPlugin(pluginDir: string): LintIssue[] {
  return walk(pluginDir)
    .filter((path) => path.endsWith('.md'))
    .flatMap((path) => lintFile(pluginDir, path));
}

export function formatIssue(issue: LintIssue): string {
  const at = issue.line === undefined ? issue.file : `${issue.file}:${issue.line}`;
  return `${issue.level} plugin/${at} ${issue.rule}: ${issue.message}`;
}

if (import.meta.main) {
  const issues = lintPlugin(join(ROOT, 'plugin'));
  for (const issue of issues) console.error(formatIssue(issue));
  const errors = issues.filter((i) => i.level === 'error').length;
  console.log(`prompt lint: ${errors} errors, ${issues.length - errors} warnings`);
  if (errors > 0) process.exit(1);
}
