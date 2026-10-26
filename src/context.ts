import { isRepo } from './git.ts';
import { refuse } from './issues.ts';
import { Project, findRoot } from './project.ts';

// `new` and `set` write files, so they need git and a configured project.
export function writableProject(cwd: string): Project {
  if (!isRepo(cwd)) throw refuse('setup', 'this folder is not a git repository.', 'run /specstral:setup.');
  const project = new Project(findRoot(cwd));
  if (!project.hasConfig) throw refuse('setup', 'no .specstral/config.yaml.', 'run /specstral:setup.');
  return project;
}
