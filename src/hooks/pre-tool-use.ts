import { readFileSync } from 'node:fs';
import { isAbsolute, relative, resolve } from 'node:path';
import { acTestFiles, acTestRepos, hasCurrentRecord, isFeature, isTestPath, rootPath, testGlobs } from '../ac-tests.ts';
import { workspaceKey, workspacePrefix } from '../workspace.ts';
import { scalar } from '../markdown.ts';
import { Project, findRoot } from '../project.ts';
import { denial, parseCall, realPath } from './input.ts';

// The PreToolUse hook of .specstral/architecture/cli.md ## Hooks. It denies a file edit of an AC test file of a
// `building` feature unit that has an AC-test commit under its current approval; in workspace
// mode, a client AC test file, by its path with the workspace prefix. Edits
// through Bash are not seen; the tamper check is the backstop. It fails open: any error
// or bad input allows the edit.

const EDIT_TOOLS = ['Edit', 'Write', 'MultiEdit', 'NotebookEdit'];

function decide(raw: string, cwd: string): string {
  const call = parseCall(raw, cwd);
  const path = call?.input.file_path ?? call?.input.notebook_path;
  if (!call || !EDIT_TOOLS.includes(call.tool) || typeof path !== 'string' || path === '') return '';
  const project = new Project(findRoot(call.cwd));
  const file = relative(realPath(project.root), realPath(resolve(call.cwd, path)));
  if (file === '' || file.startsWith('..') || isAbsolute(file)) return '';
  // No git read for a path that no test glob matches, and no client read for a path that no client
  // test glob matches (.specstral/architecture/workspace-flow.md ## AC tests).
  const globs = testGlobs(project);
  if (!isTestPath(globs, file)) return '';
  const ws = workspaceKey(project);
  const client = ws !== undefined && !ws.problem && isTestPath(globs.filter((g) => g.startsWith(`${workspacePrefix(ws)}/`)), file);
  for (const unit of project.units.filter((u) => u.type === 'M' || u.type === 'Q')) {
    const doc = project.doc(unit.file);
    if (!doc || scalar(doc, 'status') !== 'building' || !isFeature(doc) || !hasCurrentRecord(doc)) continue;
    const groups = acTestRepos(project, unit, doc, client).groups;
    if (!groups.some(({ repo, commits }) => acTestFiles(repo, globs, commits).some((f) => rootPath(repo, f) === file))) continue;
    const record = project.rel(project.recordFile(unit));
    const reason = `${file} is an AC test of ${unit.id}, locked by its AC-test commit. The builder never edits an AC test. Write "- Gate 3: <the AC-test fix and why>" in ## Blockers of ${record}, then ask the user.`;
    return denial(reason);
  }
  return '';
}

// Reads the hook input from stdin. Returns the decision JSON, or '' to allow the edit.
export function runPreToolUseHook(cwd: string): string {
  try {
    return decide(readFileSync(0, 'utf8'), cwd);
  } catch {
    return '';
  }
}
