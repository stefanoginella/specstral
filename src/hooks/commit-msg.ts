// Git commit-msg hook: checks the commit rules of .specstral/architecture/git.md ## Commits.
// Git runs it from .git/hooks/, where the project's package.json decides between
// ESM and CommonJS. It has no import or require, so it runs as either.
const { readFileSync } = process.getBuiltinModule('node:fs');

const MAX = 72;
const TYPES = ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore', 'revert'];
const SCISSORS = '# ------------------------ >8 ------------------------';
const TEMPLATE = '# Please enter the commit message';
const GIT_HEADER = /^(?:Merge (?:branch|remote-tracking branch|pull request|tag|commit|branches) |Revert "|Reapply ")/;
const HEADER = /^([A-Za-z]+)(?:\(([^()]*)\))?(!)?: (.*)$/;
// A body or footer line that is one token (a URL or a path) or one `git show` pointer may pass
// the cap: a pointer that wraps cannot be copied.
const POINTER = /^(?:\S+|git show [0-9a-f]{7,40}:\S+)$/;
const ID = /(?:^|[^A-Za-z0-9])(?:[IMQRB]-\d{3,}|(?:D|T|AC|F)-\d{2,})(?![A-Za-z0-9])/i;

// Returns the message lines that git keeps: no scissors part, no trailing blanks, and no
// comment lines when git's editor template shows that git strips them. The template has
// the scissors line, the English help line, or a bare "#" line (all locales). With -m or
// -F, git keeps "#" lines, so they are checked like any other line.
function clean(raw: string): string[] {
  const lines = raw.replace(/\r\n?/g, '\n').split('\n');
  const cut = lines.indexOf(SCISSORS);
  const strips = cut !== -1 || lines.some((line) => line === '#' || line.startsWith(TEMPLATE));
  const kept = (cut === -1 ? lines : lines.slice(0, cut)).filter((line) => !(strips && line.startsWith('#')));
  while (kept.length > 0 && kept[kept.length - 1]!.trim() === '') kept.pop();
  return kept;
}

function length(line: string): number {
  return [...line].length;
}

// Returns the first rule the message breaks, or null when it passes.
function check(raw: string): string | null {
  const lines = clean(raw);
  const header = lines[0];
  if (header === undefined || lines.every((line) => line.trim() === '')) {
    return 'message is empty. Next: write a header like "feat(cli): add the status verb".';
  }
  if (GIT_HEADER.test(header)) return null;

  const match = HEADER.exec(header);
  if (match === null) {
    return 'header is not "<type>[(<scope>)][!]: <description>". Next: rewrite the header in that form.';
  }
  const [, type, scope, , description] = match;
  if (!TYPES.includes(type!)) {
    return `type "${type}" is not allowed. Next: use one of ${TYPES.join(', ')}.`;
  }
  if (scope !== undefined) {
    if (scope.trim() === '') return 'scope is empty. Next: name a code area or drop the parentheses.';
    if (ID.test(scope)) {
      return `scope "${scope}" is an ID. Next: use a code area as scope and trace with a trailer (Refs: M-001.AC-03).`;
    }
  }
  if (description!.trim() === '') return 'description is empty. Next: describe the change after ": ".';
  if (length(header) > MAX) {
    return `header is ${length(header)} chars, max ${MAX}. Next: shorten the description.`;
  }

  if (lines.length > 1 && lines[1]!.trim() !== '') {
    return 'line 2 is not blank. Next: put a blank line after the header.';
  }
  for (let i = 2; i < lines.length; i++) {
    const size = length(lines[i]!);
    if (size > MAX && !POINTER.test(lines[i]!)) return `line ${i + 1} is ${size} chars, max ${MAX}. Next: wrap the line.`;
  }
  return null;
}

function main(argv: string[]): number {
  const [path] = argv;
  if (path === undefined) {
    process.stderr.write('commit-msg: no message file given. Next: run as "commit-msg <path>".\n');
    return 1;
  }
  let raw: string;
  try {
    raw = readFileSync(path, 'utf8');
  } catch {
    process.stderr.write(`commit-msg: cannot read "${path}". Next: check the path.\n`);
    return 1;
  }
  const error = check(raw);
  if (error === null) return 0;
  process.stderr.write(`commit-msg: ${error}\n`);
  return 1;
}

process.exitCode = main(process.argv.slice(2));
