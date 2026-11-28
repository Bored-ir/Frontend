import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { relative } from 'node:path';

export function git(root: string, args: string[], input?: string) {
  const result = spawnSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    ...(input === undefined ? {} : { input }),
    maxBuffer: 16 * 1024 * 1024,
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`git ${args[0]} failed: ${result.stderr.trim()}`);
  return result.stdout;
}

export function gitContext(root: string) {
  // An absent repository is valid for the initial scaffold; other Git errors are not.
  const result = spawnSync('git', ['rev-parse', '--show-toplevel'], {
    cwd: root,
    encoding: 'utf8',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    if (result.stderr.includes('not a git repository')) return undefined;
    throw new Error(result.stderr.trim());
  }
  const repository = realpathSync.native(result.stdout.trim());
  const canonicalRoot = realpathSync.native(root);
  const prefix = relative(repository, canonicalRoot).replaceAll('\\', '/');
  return { repository, prefix: prefix ? `${prefix}/` : '' };
}

export function candidateFiles(root: string) {
  return git(root, ['ls-files', '--cached', '--others', '--exclude-standard', '-z', '--', '.'])
    .split('\0')
    .filter(Boolean);
}

export function checkGitIgnores(root: string) {
  // --no-index also checks the rule when an ignored path was mistakenly tracked.
  const paths = ['.local/bootstrap/probe', 'node_modules/probe', 'dist/probe', '.env.local'];
  const ignored = new Set(
    git(root, ['check-ignore', '--no-index', '-z', '--stdin'], `${paths.join('\0')}\0`)
      .split('\0')
      .filter(Boolean),
  );
  if (paths.some((path) => !ignored.has(path)))
    throw new Error('Required ignore rules are missing.');
}

function integrationLocalPath(path: string, prefix: string) {
  if (!path.startsWith(prefix)) return false;
  const parts = path.slice(prefix.length).split('/');
  return parts.includes('.local') || parts.includes('handoffs');
}

export function checkHistory(root: string, base: string, head: string) {
  const context = gitContext(root);
  if (!context) throw new Error('History checking requires an initialized Git repository.');
  // Resolve option-like/unfetched refs safely before using revision arguments.
  const baseOid = git(root, [
    'rev-parse',
    '--verify',
    '--end-of-options',
    `${base}^{commit}`,
  ]).trim();
  const headOid = git(root, [
    'rev-parse',
    '--verify',
    '--end-of-options',
    `${head}^{commit}`,
  ]).trim();
  git(root, ['merge-base', baseOid, headOid]);
  const violations = new Set<string>();
  const tree = git(context.repository, ['ls-tree', '-r', '--name-only', '-z', headOid]).split('\0');
  for (const path of tree) {
    if (integrationLocalPath(path, context.prefix)) violations.add(`candidate tree: ${path}`);
  }
  const commits = git(root, ['rev-list', `${baseOid}..${headOid}`])
    .trim()
    .split('\n')
    .filter(Boolean);
  for (const commit of commits) {
    // Inspect every parent of merges; disable renames so new destinations are additions.
    const paths = git(context.repository, [
      'diff-tree',
      '--root',
      '-m',
      '--no-commit-id',
      '--name-only',
      '-r',
      '-z',
      '--no-renames',
      '--diff-filter=ACMT',
      commit,
    ]).split('\0');
    for (const path of paths) {
      if (integrationLocalPath(path, context.prefix)) violations.add(`${commit}: ${path}`);
    }
  }
  if (violations.size) throw new Error(`Handoff history rejected:\n${[...violations].join('\n')}`);
  console.info(
    `History checked: ${commits.length} new commit(s), frontend prefix ${context.prefix || './'}.`,
  );
}

export function historyArguments(args: string[], env: Record<string, string | undefined>) {
  if (
    args.some(
      (arg) => !['--require-history', '--base', '--head'].includes(arg) && arg.startsWith('--'),
    )
  ) {
    throw new Error('Use --base <ref> --head <ref> [--require-history].');
  }
  const value = (flag: string) => {
    const index = args.indexOf(flag);
    if (index === -1) return undefined;
    const ref = args[index + 1];
    if (!ref || ref.startsWith('--')) throw new Error(`Missing value for ${flag}.`);
    return ref;
  };
  const base = value('--base') ?? env.HYGIENE_BASE;
  const head = value('--head') ?? env.HYGIENE_HEAD;
  const required = args.includes('--require-history') || env.HYGIENE_REQUIRE_HISTORY === '1';
  if ((required || base || head) && (!base || !head)) {
    throw new Error('History checking needs both base and head refs, fetched before this check.');
  }
  return base && head ? { base, head } : undefined;
}
