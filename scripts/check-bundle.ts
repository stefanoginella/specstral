import { readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, buildOutputs } from './build.ts';

let failed = false;
for (const out of await buildOutputs()) {
  const target = join(ROOT, out.path);
  if (!existsSync(target)) {
    console.error(`bundle: ${out.path} is missing. Next: run npm run build.`);
    failed = true;
    continue;
  }
  if (readFileSync(target, 'utf8') !== out.content) {
    console.error(`bundle: ${out.path} differs from a fresh build. Next: run npm run build and commit the result.`);
    failed = true;
  }
  const executable = (statSync(target).mode & 0o111) !== 0;
  if (executable !== out.executable) {
    console.error(`bundle: ${out.path} has the wrong exec bit. Next: run npm run build.`);
    failed = true;
  }
}
if (failed) process.exit(1);
console.log('bundle: current');
