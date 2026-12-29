import type { Issue } from '../issues.ts';
import { contentLines, findSection } from '../markdown.ts';
import type { Project, Unit } from '../project.ts';
import { FolderRefusal } from './folder.ts';
import { isDamaged, loadState, type Damaged, type State } from './state.ts';

// Rule finding-row (.specstral/architecture/review-results.md ## Check and release): the saved
// findings of a unit against the rows of ## Findings in its record.

const RULE = 'finding-row';

// A row of ## Findings: its ID is the first cell.
export const FINDING_ROW = /^\|\s*(F-\d{2,})\s*\|/;

// One error per saved Medium, High, or Critical finding with no row, or one on a damaged state file. A
// symlink on the way is a warning: `result add` saves nothing through it.
export function findingRowIssues(project: Project, unit: Unit): Issue[] {
  let state: State | undefined | Damaged;
  try {
    state = loadState(project.root, unit.id);
  } catch (error) {
    if (!(error instanceof FolderRefusal)) throw error;
    return [{ level: 'warn', path: error.path, rule: RULE, message: `${error.message} No saved review result is read or written through it.`, next: 'put a real folder in its place.' }];
  }
  if (isDamaged(state)) return [{ level: 'error', path: state.path, rule: RULE, message: `the file ${state.damaged}`, next: state.next }];
  const file = project.recordFile(unit);
  const record = project.doc(file);
  const section = record && findSection(record, 'Findings');
  const rows = new Set(record && section ? contentLines(record, section).map((l) => FINDING_ROW.exec(l.text)?.[1]) : []);
  const path = project.rel(file);
  return (state?.findings ?? [])
    .filter((f) => f.severity !== 'Low' && !rows.has(f.id))
    .map((f) => ({
      level: 'error',
      path,
      rule: RULE,
      message: `the saved finding ${f.id} (${f.severity}) of ${unit.id} has no row in ## Findings${record ? '' : ', because this file does not exist'}.`,
      next: `add its row to ## Findings of ${path}, also when it is rejected; specstral result list ${unit.id} ${f.reports[0]!.step} prints its line.`,
    }));
}
