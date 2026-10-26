import { readFileSync, writeFileSync, chmodSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

export interface Output {
  path: string;
  content: string;
  executable: boolean;
}

export function pluginVersion(): string {
  const manifest = JSON.parse(readFileSync(join(ROOT, 'plugin/.claude-plugin/plugin.json'), 'utf8')) as { version?: unknown };
  if (typeof manifest.version !== 'string') throw new Error('plugin.json has no version');
  return manifest.version;
}

async function bundle(entry: string, define: Record<string, string>): Promise<string> {
  const result = await esbuild.build({
    entryPoints: [join(ROOT, entry)],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'esm',
    target: 'node24',
    banner: { js: '#!/usr/bin/env node' },
    define,
    legalComments: 'none',
    logLevel: 'silent',
  });
  const [file] = result.outputFiles;
  if (!file) throw new Error(`esbuild produced no output for ${entry}`);
  return file.text;
}

// Every file the build writes, with its content. check-bundle compares these with the committed files.
export async function buildOutputs(): Promise<Output[]> {
  const version = pluginVersion();
  return [
    {
      path: 'plugin/bin/specstral',
      content: await bundle('src/cli.ts', { SPECSTRAL_VERSION: JSON.stringify(version) }),
      executable: true,
    },
    { path: 'plugin/bin/package.json', content: '{"type":"module"}\n', executable: false },
    { path: 'plugin/templates/commit-msg', content: await bundle('src/hooks/commit-msg.ts', {}), executable: true },
  ];
}

if (import.meta.main) {
  for (const out of await buildOutputs()) {
    const target = join(ROOT, out.path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, out.content);
    chmodSync(target, out.executable ? 0o755 : 0o644);
    console.log(`built ${out.path}`);
  }
}
