import { expect, test } from 'vitest';
import {
  applyHeading,
  clearInlineFormatting,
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

test('wraps and prefixes markdown selections for toolbar actions', () => {
  expect(wrapSelection('hello', 0, 5, '**')).toEqual({
    value: '**hello**',
    selectionStart: 2,
    selectionEnd: 7,
  });
  expect(prefixLines('line', 0, 4, '- ').value).toBe('- line');
  expect(clearInlineFormatting('**bold**', 0, 8).value).toBe('bold');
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
