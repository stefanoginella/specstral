// A check finding or a refusal. Each one names the rule and the next action (.specstral/architecture/cli.md ## CLI).

export interface Issue {
  level: 'error' | 'warn';
  path: string;
  line?: number;
  rule: string;
  message: string;
  next: string;
}

// A name as one line of output: each control character (C0, DEL, and C1, M-015 F-48) escaped as
// \xNN, so that a file or a key with a newline adds no line.
export function escapeControl(text: string): string {
  return text.replace(/[\x00-\x1f\x7f-\x9f]/g, (c) => `\\x${c.charCodeAt(0).toString(16).padStart(2, '0')}`);
}

// Text that somebody else can have written, for the inside of a tag that marks it as data: with no `<`,
// it cannot close the tag.
export function escapeTags(text: string): string {
  return text.replaceAll('<', '&lt;');
}

export function formatIssue(issue: Issue): string {
  const at = issue.line === undefined ? issue.path : `${issue.path}:${issue.line}`;
  return `${issue.level} ${at} ${issue.rule}: ${issue.message} Next: ${issue.next}`;
}

// A refused command: exit 1, or exit 2 for a usage error.
export class CliError extends Error {
  code: 1 | 2;
  rule: string;
  next: string;

  constructor(code: 1 | 2, rule: string, message: string, next: string) {
    super(message);
    this.code = code;
    this.rule = rule;
    this.next = next;
  }
}

export function refuse(rule: string, message: string, next: string): CliError {
  return new CliError(1, rule, message, next);
}

export function usage(message: string): CliError {
  return new CliError(2, 'usage', message, 'run specstral --help.');
}
