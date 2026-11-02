import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';

import manifest from '../package.json';
import reservations from './reservations.json';

const excluded = new Set([
  '.git',
  '.agents',
  '.codex',
  '.aws',
  '.local',
  'node_modules',
  'dist',
  'coverage',
  'playwright-report',
  'test-results',
  '.vite',
  '.cache',
  '.idea',
  '.vscode',
]);

export async function sourceFiles(root: string, relative = ''): Promise<string[]> {
  const files: string[] = [];
  for (const entry of await readdir(join(root, relative), { withFileTypes: true })) {
    if (excluded.has(entry.name)) continue;
    const path = relative ? `${relative}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...(await sourceFiles(root, path)));
    else files.push(path);
  }
  return files;
}

export function forbiddenCandidate(path: string) {
  const parts = path.split('/');
  const name = parts.at(-1) ?? '';
  return (
    parts.some((part) => excluded.has(part) || part === 'handoffs') ||
    (name.startsWith('.env') && name !== '.env.example') ||
    /\.(pem|key|p12|pfx|log|tsbuildinfo)$/.test(name) ||
    /^(credentials|id_rsa|id_ed25519|\.DS_Store|Thumbs\.db)$/.test(name)
  );
}

export async function checkSourceFiles(
  root: string,
  files: string[],
  require: (ok: boolean, message: string) => void,
) {
  const competing = new Set([
    'package-lock.json',
    'npm-shrinkwrap.json',
    'yarn.lock',
    'pnpm-lock.yaml',
    'bun.lockb',
  ]);
  for (const path of files) {
    const name = path.split('/').at(-1) ?? '';
    require(!competing.has(name), `Competing lockfile: ${path}`);
    require(path === 'bun.lock' || name !== 'bun.lock', `Nested lockfile: ${path}`);
    if (name === '.gitkeep') {
      require(reservations.includes(
        path.slice(0, -'/.gitkeep'.length),
      ), `Unreserved marker: ${path}`);
    }
  }
  for (const directory of reservations) {
    let entries: string[];
    try {
      entries = await readdir(join(root, directory));
    } catch {
      require(false, `Missing reservation: ${directory}`);
      continue;
    }
    const marker = entries.includes('.gitkeep');
    const empty = entries.every((entry) => entry === '.gitkeep');
    require(empty === marker, `Expected exactly one marker only in an empty leaf: ${directory}`);
    if (marker) {
      const info = await stat(join(root, directory, '.gitkeep'));
      require(info.isFile() && info.size === 0, `Nonzero or invalid marker: ${directory}`);
    }
  }
  const record = await readFile(join(root, 'docs/dependencies.md'), 'utf8');
  const documented = new Map<string, string>();
  for (const match of record.matchAll(/^\|\s+`([^`]+)`\s+\|\s+([^|]+)\|\s+(runtime|dev)\s+\|/gm)) {
    const [, name, version, kind] = match;
    if (name && version && kind) {
      require(!documented.has(name), `Duplicate dependency record: ${name}`);
      documented.set(name, `${version.trim()}:${kind}`);
    }
  }
  for (const [kind, packages] of [
    ['runtime', manifest.dependencies],
    ['dev', manifest.devDependencies],
  ] as const) {
    for (const [name, version] of Object.entries(packages)) {
      require(/^\d+\.\d+\.\d+$/.test(version), `Unpinned direct package: ${name}`);
      require(documented.get(name) === `${version}:${kind}`, `Dependency record mismatch: ${name}`);
      documented.delete(name);
    }
  }
  require(documented.size === 0, 'Dependency record contains packages absent from the manifest.');
}

export async function checkArtifacts(
  directory: string,
  require: (ok: boolean, message: string) => void,
): Promise<void> {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    require(!['.local', 'handoffs', '.gitkeep'].includes(
      entry.name,
    ), `Forbidden build artifact: ${path}`);
    require(!entry.isSymbolicLink(), `Unexpected build symlink: ${path}`);
    if (entry.isDirectory()) await checkArtifacts(path, require);
  }
}
