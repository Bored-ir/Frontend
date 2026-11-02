// @vitest-environment node
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, test } from 'vitest';

import { candidateFiles, checkHistory, git, historyArguments } from './hygiene-git.ts';

const fixtures: string[] = [];
afterEach(() => {
  for (const directory of fixtures.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'tak-ray-hygiene-'));
  fixtures.push(root);
  return root;
}

function history(root: string, changes: string[]) {
  git(root, ['init', '--quiet']);
  // Synthetic history stays in disposable repositories; the workspace index is never touched.
  const records = changes.map((change, index) => {
    const parent = index ? `from :${index}\n` : '';
    return `commit refs/heads/fixture\nmark :${index + 1}\ncommitter Fixture <fixture@example.invalid> ${index + 1} +0000\ndata 7\nfixture\n${parent}${change}\n`;
  });
  git(root, ['fast-import', '--quiet'], records.join(''));
}

const initial = 'M 100644 inline README.md\ndata 4\nbase\n';
const clean = 'M 100644 inline frontend/README.md\ndata 5\nclean\n';
const handoff = 'M 100644 inline frontend/.local/handoffs/note.md\ndata 4\nnote\n';

test('requires explicit base and head when CI requests history', () => {
  expect(() => historyArguments(['--require-history'], {})).toThrow(/both base and head/);
  expect(() => historyArguments(['--base', '--head'], {})).toThrow(/Missing value/);
  expect(historyArguments([], { HYGIENE_BASE: 'main', HYGIENE_HEAD: 'topic' })).toEqual({
    base: 'main',
    head: 'topic',
  });
});

test('history checking fails without a repository', () => {
  expect(() => checkHistory(fixture(), 'main', 'topic')).toThrow(/initialized Git/);
});

test('candidate listing supports unborn HEAD and unusual filenames', () => {
  const root = fixture();
  git(root, ['init', '--quiet']);
  // Windows forbids newlines in filenames; retain that regression on POSIX.
  const filename = process.platform === 'win32' ? 'space and یونیکد.txt' : 'line\nbreak.txt';
  writeFileSync(join(root, filename), 'fixture');
  writeFileSync(join(root, '.env.example'), '# safe\n');
  expect(candidateFiles(root).sort()).toEqual(['.env.example', filename]);
});

test('rejects a handoff added and deleted between base and head in a nested frontend', () => {
  const root = fixture();
  mkdirSync(join(root, 'frontend'));
  history(root, [initial, handoff, 'D frontend/.local/handoffs/note.md\n']);
  expect(() => checkHistory(join(root, 'frontend'), 'fixture~2', 'fixture')).toThrow(/note\.md/);
});

test('checks the candidate tree even when the handoff predates the range', () => {
  const root = fixture();
  history(root, [handoff, clean]);
  expect(() => checkHistory(root, 'fixture~1', 'fixture')).toThrow(/candidate tree/);
});

test('accepts clean frontend history and ignores unrelated sibling handoffs', () => {
  const root = fixture();
  mkdirSync(join(root, 'frontend'));
  history(root, [
    initial,
    'M 100644 inline sibling/.local/handoffs/note.md\ndata 4\nnote\n',
    clean,
  ]);
  expect(() => checkHistory(join(root, 'frontend'), 'fixture~2', 'fixture')).not.toThrow();
  expect(() => checkHistory(root, 'missing-base', 'fixture')).toThrow(/rev-parse/);
});
