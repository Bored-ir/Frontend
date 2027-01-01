import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import manifest from '../package.json';

export const projectRoot = fileURLToPath(new URL('../', import.meta.url));

export async function run(command: string[], signal?: AbortSignal, env?: NodeJS.ProcessEnv) {
  signal?.throwIfAborted();
  console.info(`> ${command.join(' ')}`);
  const child = Bun.spawn(command, {
    cwd: projectRoot,
    env: { ...process.env, ...env },
    stdin: 'inherit',
    stdout: 'inherit',
    stderr: 'inherit',
  });
  // Playwright handles SIGINT by closing its workers and browser processes.
  const interrupt = () => child.kill('SIGINT');
  signal?.addEventListener('abort', interrupt, { once: true });
  try {
    const code = await child.exited;
    if (code !== 0) throw new Error(`${command[0]} exited with status ${code}.`);
  } finally {
    signal?.removeEventListener('abort', interrupt);
  }
}

export function assertRuntimes() {
  if (Bun.version !== manifest.engines.bun) {
    throw new Error(`Use Bun ${manifest.engines.bun}; found ${Bun.version}.`);
  }
  const node = Bun.spawnSync(['node', '--version'], { cwd: projectRoot });
  if (node.exitCode !== 0 || node.stdout.toString().trim() !== `v${manifest.engines.node}`) {
    throw new Error(`Use Node.js ${manifest.engines.node}; see .node-version.`);
  }
}

export function localBinary(path: string) {
  return resolve(projectRoot, 'node_modules', path);
}
