import type { Issue } from '../issues.ts';
import { splitRow, type Doc } from '../markdown.ts';
import type { Project, Unit } from '../project.ts';
import { FolderRefusal } from './folder.ts';
import { fileOf } from './quotes.ts';
import { recordLines } from './record.ts';
import { clean } from './redact.ts';
import { Damaged, loadState, type Finding, type State } from './state.ts';
import { checkParts } from './work.ts';

// The saved results of a unit against the rows of ## Findings in its record: rule finding-row for the
// findings (.specstral/architecture/review-results.md ## Check and release), and rule failed-check for the
// last result of the checker (worker-results.md ## Failed checks at the close).

const RULE = 'finding-row';
const CHECK_RULE = 'failed-check';
export const ROW_RULES = [RULE, CHECK_RULE];

// A row of ## Findings: its ID is the first cell.
export const FINDING_ROW = /^\|\s*(F-\d{2,})\s*\|/;

// The path in the location cell of a row, beside other places too, and not as a part of a longer path.
function names(location: string, file: string): boolean {
  for (let at = location.indexOf(file); at >= 0; at = location.indexOf(file, at + 1)) {
    if (/^$|[\s,;:`("'[]$|(?:^|[\s,;:`("'[])\.\/$/.test(location.slice(0, at)) && /^(?:$|[\s,;:`)"'\]])/.test(location.slice(at + file.length))) return true;
  }
  return false;
}

// True when the row is about the finding: a row of another finding under its number hides it.
function isAbout(row: string, { bugClass, reports }: Finding): boolean {
  const [, , , , , location = '', text = ''] = splitRow(row).map(clean);
  const after = text.replace(/^[`*_]+/, '');
  return reports.some((r) => names(location, fileOf(r.location))) || (after.startsWith(bugClass) && !/^[\w-]/.test(after.slice(bugClass.length)));
}

export const findingRows = (record: Doc | undefined): string[] => (record ? recordLines(record, 'Findings').filter((l) => FINDING_ROW.test(l)) : []);
export const idOf = (row: string): string => FINDING_ROW.exec(row)![1]!;

// The row about a saved finding; undefined when it has none.
export const rowAbout = (rows: string[], f: Finding): string | undefined => rows.find((row) => idOf(row) === f.id && isAbout(row, f));

// True when the finding needs a row and has none.
export const lacksRow = (rows: string[], f: Finding): boolean => f.severity !== 'Low' && rowAbout(rows, f) === undefined;

// One warning per failed check of the newest checker result with no row of the lens checker that names it.
function failedCheckIssues({ results }: State, unit: Unit, path: string, rows: string[]): Issue[] {
  const newest = results.findLast((r) => r.agent === 'checker');
  const failed = new Set(newest?.work?.entries.flatMap(({ kind, name }) => (kind === 'fail' ? [name!] : [])));
  const locations = rows.map((row) => splitRow(row)).filter((cells) => cells[4] === 'checker').map((cells) => checkParts(cells[5] ?? ''));
  return [...failed].filter((name) => !locations.some((location) => location.includes(checkParts(name)))).map((name) => ({
    level: 'warn',
    path,
    rule: CHECK_RULE,
    message: `the check "${name}" failed in ${newest!.step}, the newest checker result of ${unit.id}, and has no row in ## Findings.`,
    next: `fix it and run the checker again, or add a row to ## Findings of ${path} with exactly these lens and location cells: | checker | ${name.replaceAll('|', '\\|')} |.`,
  }));
}

// One error per saved Medium, High, or Critical finding with no row about it, and the warnings of the failed
// checks; or one error on a damaged state file, on a symlink on the way to it, or on a file of the folder
// that git tracks: the results behind it are lost, or not ours.
export function rowIssues(project: Project, unit: Unit): Issue[] {
  let state: State | undefined | Damaged;
  try {
    state = loadState(project.root, unit.id);
  } catch (error) {
    if (!(error instanceof FolderRefusal)) throw error;
    return [{ level: 'error', path: error.path, rule: RULE, message: error.message, next: error.next }];
  }
  if (state instanceof Damaged) return [{ level: 'error', path: state.path, rule: RULE, message: `the file ${state.damaged}`, next: state.next }];
  if (state === undefined) return [];
  const file = project.recordFile(unit);
  const record = project.doc(file);
  const rows = findingRows(record);
  const path = project.rel(file);
  const findings = state.findings.flatMap((f): Issue[] => {
    if (!lacksRow(rows, f)) return [];
    const print = `specstral result list ${unit.id} ${f.reports[0]!.step} prints its line.`;
    if (rows.some((row) => idOf(row) === f.id)) {
      return [{ level: 'error', path, rule: RULE, message: `the row ${f.id} in ## Findings is not about the saved finding ${f.id} (${f.severity}) of ${unit.id}: it names neither its file nor its bug class.`, next: `give the finding of that row the next free number, then add the row of the saved ${f.id}; ${print}` }];
    }
    return [{ level: 'error', path, rule: RULE, message: `the saved finding ${f.id} (${f.severity}) of ${unit.id} has no row in ## Findings${record ? '' : ', because this file does not exist'}.`, next: `add its row to ## Findings of ${path}, also when it is rejected; ${print}` }];
  });
  return [...findings, ...failedCheckIssues(state, unit, path, rows)];
}
