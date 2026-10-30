import { createHash } from 'node:crypto';
import { access, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import {
  checkArtifacts,
  checkSourceFiles,
  forbiddenCandidate,
  sourceFiles,
} from './hygiene-files.ts';
import {
  candidateFiles,
  checkGitIgnores,
  checkHistory,
  gitContext,
  historyArguments,
} from './hygiene-git.ts';
import { projectRoot } from './run.ts';

const failures: string[] = [];
const require = (ok: boolean, message: string) => {
  if (!ok) failures.push(message);
};
for (const path of ['package.json', 'bun.lock', 'AGENTS.md', 'docs/dependencies.md']) {
  await access(join(projectRoot, path));
}
const files = await sourceFiles(projectRoot);
await checkSourceFiles(projectRoot, files, require);
const context = gitContext(projectRoot);
const candidates = context ? candidateFiles(projectRoot) : files;
for (const path of candidates) require(!forbiddenCandidate(path), `Forbidden candidate: ${path}`);
if (context) {
  checkGitIgnores(projectRoot);
  for (const path of files.filter((file) => file.endsWith('/.gitkeep'))) {
    require(candidates.includes(path), `Marker missing from Git candidate files: ${path}`);
  }
} else {
  const ignore = await readFile(join(projectRoot, '.gitignore'), 'utf8');
  require(ignore.split(/\r?\n/).includes('.local/'), '.local/ must be ignored.');
  console.info(
    'Git is not initialized: inspected filesystem candidates; Git index/ignore checks pending.',
  );
}
const baseline = join(projectRoot, '.local/bootstrap/agents.sha256');
try {
  const expected = (await readFile(baseline, 'utf8')).trim();
  const actual = createHash('sha256')
    .update(await readFile(join(projectRoot, 'AGENTS.md')))
    .digest('hex');
  require(actual === expected, 'AGENTS.md differs from the local session baseline.');
} catch (error) {
  if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) throw error;
  console.info(
    'No local policy baseline: session preservation check unavailable on this checkout.',
  );
}
try {
  await access(join(projectRoot, 'dist'));
  await checkArtifacts(join(projectRoot, 'dist'), require);
} catch (error) {
  if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) throw error;
  console.info('No dist/: build artifact inspection pending; run build before the release gate.');
}
const history = historyArguments(process.argv.slice(2), process.env);
if (history) checkHistory(projectRoot, history.base, history.head);
else
  console.info('History not requested; CI integration must supply base/head and require history.');
if (failures.length) throw new Error(`Repository hygiene failed:\n${failures.join('\n')}`);
console.info(
  `Hygiene passed: ${candidates.length} candidate files, dependency inventory and reservations.`,
);
