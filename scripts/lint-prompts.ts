import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, dirname, basename } from 'node:path';
import { ROOT } from './build.ts';
import { CAPS, capLevel, capMessage, chars, type Cap } from '../src/caps.ts';

// Prompt rules of spec §2.5, plugin-file caps of spec §7.5, the user-only flags of spec
// §8.2, equal review tables, and equal major HOW lines, for the files in plugin/.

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

// Plugin caps are hard: warn at the cap, fail at 1.5× (spec §7.5).
function capIssue(file: string, cap: Cap, size: number): LintIssue | undefined {
  const level = capLevel(cap, size);
  return level && { level, file, rule: 'cap', message: `${capMessage(cap, size)} Split it or move text to a reference file.` };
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
      const issue = capIssue(file, CAPS.skillDescription, chars(description));
      if (issue) issues.push(issue);
    }
    const issue = capIssue(file, CAPS.skillBody, chars(body));
    if (issue) issues.push(issue);
  }

  if (file === join('references', 'start.md')) {
    const issue = capIssue(file, CAPS.startMd, chars(text));
    if (issue) issues.push(issue);
  }
  return issues;
}

// The Codex user-only flag next to each skill (spec §8.2).
function lintOpenAi(pluginDir: string, skill: string): LintIssue[] {
  const file = join(dirname(relative(pluginDir, skill)), 'agents', 'openai.yaml');
  const path = join(pluginDir, file);
  const text = existsSync(path) ? readFileSync(path, 'utf8').replaceAll('\r\n', '\n') : '';
  if (/^policy:[ \t]*\n(?:[ \t]+\S.*\n)*?[ \t]+allow_implicit_invocation:[ \t]*false[ \t]*$/m.test(text)) return [];
  return [{ level: 'error', file, rule: 'user-only', message: `${existsSync(path) ? 'no' : 'missing file with'} "policy: allow_implicit_invocation: false". Each command ships both user-only flags (spec §8.2).` }];
}

// One definition per key: the text after "<key> =" (or in a "| <key> | <text> |" row), up to ";" or the end.
function definitions(text: string, keys: string[], table: boolean): Map<string, string> {
  const found = new Map<string, string>();
  for (const key of keys) {
    const re = table ? new RegExp(`^\\s*\\| ${key} \\| (.+?) \\|\\s*$`, 'm') : new RegExp(`${key} = (.+?)(?:;|\\. Why:|$)`, 'm');
    const value = re.exec(text)?.[1];
    if (value) found.set(key, value.trim().replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase()));
  }
  return found;
}

// The severity and confidence definitions of review.md and the reviewer agent are equal,
// and the severity definitions of the verifier agent too (it gets no confidence).
function lintReviewTables(pluginDir: string): LintIssue[] {
  const review = join(pluginDir, 'references', 'review.md');
  if (!existsSync(review)) return [];
  const a = readFileSync(review, 'utf8');
  const line = (text: string, start: string) => text.split('\n').find((l) => l.startsWith(start)) ?? '';
  const severities = ['Critical', 'High', 'Medium', 'Low'];
  const confidences = ['`high`', '`medium`', '`low`'];
  const ours = { severity: definitions(a, severities, true), confidence: definitions(line(a, '- Confidence:'), confidences, false) };
  const agents: Array<[string, Array<'severity' | 'confidence'>]> = [['reviewer.md', ['severity', 'confidence']], ['verifier.md', ['severity']]];
  return agents.flatMap(([name, whats]) => {
    const path = join(pluginDir, 'agents', name);
    if (!existsSync(path)) return [];
    const b = readFileSync(path, 'utf8');
    const severity = /^- .*Severity, one threshold each:.*$/m.exec(b)?.[0] ?? '';
    const theirs = { severity: definitions(severity, severities, false), confidence: definitions(line(b, '- Confidence:'), confidences, false) };
    return whats.flatMap((what) => {
      const keys = what === 'severity' ? severities : confidences;
      const differ = keys.filter((k) => !ours[what].get(k) || ours[what].get(k) !== theirs[what].get(k));
      return differ.length === 0 ? [] : [{ level: 'error' as const, file: join('agents', name), rule: 'review-tables', message: `the ${what} definitions of ${differ.join(', ')} differ from references/review.md. Copy the review.md wording.` }];
    });
  });
}

// The "- Major HOW choice:" line of the define skill, build-rules.md, and the implementer agent is equal
// (spec §4.6, §4.7): each reader loads only its own file.
function lintMajorHow(pluginDir: string): LintIssue[] {
  const define = join('skills', 'define', 'SKILL.md');
  const line = (file: string) => /^- Major HOW choice: .+$/m.exec(readFileSync(join(pluginDir, file), 'utf8').replaceAll('\r\n', '\n'))?.[0];
  if (!existsSync(join(pluginDir, define))) return [];
  const ours = line(define);
  return [join('references', 'build-rules.md'), join('agents', 'implementer.md')]
    .filter((file) => existsSync(join(pluginDir, file)))
    .flatMap((file) => {
      const theirs = line(file);
      if (ours && ours === theirs) return [];
      return [{ level: 'error' as const, file, rule: 'major-how', message: `the "- Major HOW choice:" line ${ours && theirs ? 'differs from' : 'is missing here or in'} skills/define/SKILL.md. Copy the define wording.` }];
    });
}

export function lintPlugin(pluginDir: string): LintIssue[] {
  const files = walk(pluginDir).filter((path) => path.endsWith('.md'));
  const skills = files.filter((path) => basename(path) === 'SKILL.md' && relative(pluginDir, path).startsWith('skills/'));
  return [...files.flatMap((path) => lintFile(pluginDir, path)), ...skills.flatMap((path) => lintOpenAi(pluginDir, path)), ...lintReviewTables(pluginDir), ...lintMajorHow(pluginDir)];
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
