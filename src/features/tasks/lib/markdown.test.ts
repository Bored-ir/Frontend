import { expect, test } from 'vitest';
import {
  applyBulletList,
  applyHeading,
  applyOrderedList,
  clearInlineFormatting,
  continueListOnEnter,
  parseMarkdown,
  prefixLines,
  wrapSelection,
} from './markdown';

test('parses headings, lists, code fences and tables without HTML passthrough', () => {
  const blocks = parseMarkdown(
    '# Title\n\n- one\n- two\n\n```ts\nconst x = 1\n```\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n',
  );
  expect(blocks.some((block) => block.type === 'heading' && block.level === 1)).toBe(true);
  expect(blocks.some((block) => block.type === 'list' && !block.ordered)).toBe(true);
  expect(blocks.some((block) => block.type === 'code')).toBe(true);
  expect(blocks.some((block) => block.type === 'table')).toBe(true);
});

test('parses ordered lists as ordered blocks', () => {
  const blocks = parseMarkdown('1. alpha\n2. beta\n3. gamma');
  const list = blocks.find((block) => block.type === 'list');
  expect(list).toMatchObject({ type: 'list', ordered: true });
  expect(list?.type === 'list' ? list.items.length : 0).toBe(3);
});

test('wraps and prefixes markdown selections for toolbar actions', () => {
  expect(wrapSelection('hello', 0, 5, '**')).toEqual({
    value: '**hello**',
    selectionStart: 2,
    selectionEnd: 7,
  });
  expect(prefixLines('line', 0, 4, '- ').value).toBe('- line');
  expect(clearInlineFormatting('**bold**', 0, 8).value).toBe('bold');
});

test('bullet toolbar inserts - markers and toggles them off', () => {
  expect(applyBulletList('one\ntwo', 0, 7).value).toBe('- one\n- two');
  expect(applyBulletList('- one\n- two', 0, 11).value).toBe('one\ntwo');
  expect(applyBulletList('', 0, 0).value).toBe('- ');
});

test('numbered toolbar inserts sequential 1. 2. 3. markers', () => {
  expect(applyOrderedList('one\ntwo\nthree', 0, 13).value).toBe('1. one\n2. two\n3. three');
  expect(applyOrderedList('1. one\n2. two\n3. three', 0, 20).value).toBe('one\ntwo\nthree');
  expect(applyOrderedList('', 0, 0).value).toBe('1. ');
});

test('Enter continues numbered and bullet lists, and exits empty items', () => {
  const numbered = '1. something';
  expect(continueListOnEnter(numbered, numbered.length, numbered.length)).toEqual({
    value: '1. something\n2. ',
    selectionStart: '1. something\n2. '.length,
    selectionEnd: '1. something\n2. '.length,
  });
  expect(
    continueListOnEnter(
      '1. something\n2. ',
      '1. something\n2. '.length,
      '1. something\n2. '.length,
    ),
  ).toEqual({
    value: '1. something\n',
    selectionStart: '1. something\n'.length,
    selectionEnd: '1. something\n'.length,
  });

  const bullet = '- something';
  expect(continueListOnEnter(bullet, bullet.length, bullet.length)).toEqual({
    value: '- something\n- ',
    selectionStart: '- something\n- '.length,
    selectionEnd: '- something\n- '.length,
  });
  expect(continueListOnEnter('plain', 5, 5)).toBeNull();
});

test('applies headings only to the selected word, not the whole description', () => {
  const source = 'Add live task synchronization for clients.';
  const start = source.indexOf('synchronization');
  const end = start + 'synchronization'.length;
  const result = applyHeading(source, start, end, 1);
  expect(result.value).toBe('Add live task\n# synchronization\nfor clients.');
  expect(result.value.startsWith('# ')).toBe(false);
  expect(result.value.split('\n')).toHaveLength(3);
});

test('applies heading to the current line when the caret has no selection', () => {
  const source = 'First line\nSecond line\nThird line';
  const caret = source.indexOf('Second');
  expect(applyHeading(source, caret, caret, 2).value).toBe(
    'First line\n## Second line\nThird line',
  );
});
