/** Safe markdown subset → React-friendly blocks. No HTML passthrough. */

export type MdInline =
  | { type: 'text'; text: string }
  | { type: 'strong' | 'em' | 'u' | 's' | 'code'; children: MdInline[] }
  | { type: 'image'; alt: string; src: string };

export type MdBlock =
  | { type: 'heading'; level: 1 | 2 | 3; children: MdInline[] }
  | { type: 'paragraph'; children: MdInline[] }
  | { type: 'blockquote'; children: MdInline[] }
  | { type: 'code'; language: string; text: string }
  | { type: 'hr' }
  | { type: 'list'; ordered: boolean; items: MdInline[][] }
  | { type: 'table'; headers: string[]; rows: string[][] };

function parseInlines(input: string): MdInline[] {
  const nodes: MdInline[] = [];
  let rest = input;
  while (rest.length) {
    const image = rest.match(/^!\[([^\]]*)\]\(([^)\s]+)\)/);
    if (image) {
      nodes.push({ type: 'image', alt: image[1] ?? '', src: image[2] ?? '' });
      rest = rest.slice(image[0].length);
      continue;
    }
    const code = rest.match(/^`([^`]+)`/);
    if (code) {
      nodes.push({ type: 'code', children: [{ type: 'text', text: code[1] ?? '' }] });
      rest = rest.slice(code[0].length);
      continue;
    }
    const strong = rest.match(/^\*\*([^*]+)\*\*/);
    if (strong) {
      nodes.push({ type: 'strong', children: parseInlines(strong[1] ?? '') });
      rest = rest.slice(strong[0].length);
      continue;
    }
    const strike = rest.match(/^~~([^~]+)~~/);
    if (strike) {
      nodes.push({ type: 's', children: parseInlines(strike[1] ?? '') });
      rest = rest.slice(strike[0].length);
      continue;
    }
    const underline = rest.match(/^__([^_]+)__/);
    if (underline) {
      nodes.push({ type: 'u', children: parseInlines(underline[1] ?? '') });
      rest = rest.slice(underline[0].length);
      continue;
    }
    const em = rest.match(/^\*([^*]+)\*/);
    if (em) {
      nodes.push({ type: 'em', children: parseInlines(em[1] ?? '') });
      rest = rest.slice(em[0].length);
      continue;
    }
    const next = rest.search(/(!\[|`|\*\*|~~|__|\*)/);
    if (next === -1) {
      nodes.push({ type: 'text', text: rest });
      break;
    }
    if (next === 0) {
      nodes.push({ type: 'text', text: rest[0] ?? '' });
      rest = rest.slice(1);
      continue;
    }
    nodes.push({ type: 'text', text: rest.slice(0, next) });
    rest = rest.slice(next);
  }
  return nodes;
}

export function parseMarkdown(source: string): MdBlock[] {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const blocks: MdBlock[] = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index] ?? '';
    if (!line.trim()) {
      index += 1;
      continue;
    }
    if (/^---+$/.test(line.trim())) {
      blocks.push({ type: 'hr' });
      index += 1;
      continue;
    }
    const fence = line.match(/^```(\w*)\s*$/);
    if (fence) {
      const language = fence[1] ?? '';
      const body: string[] = [];
      index += 1;
      while (index < lines.length && !/^```\s*$/.test(lines[index] ?? '')) {
        body.push(lines[index] ?? '');
        index += 1;
      }
      index += 1;
      blocks.push({ type: 'code', language, text: body.join('\n') });
      continue;
    }
    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      blocks.push({
        type: 'heading',
        level: heading[1]!.length as 1 | 2 | 3,
        children: parseInlines(heading[2] ?? ''),
      });
      index += 1;
      continue;
    }
    if (line.startsWith('> ')) {
      blocks.push({ type: 'blockquote', children: parseInlines(line.slice(2)) });
      index += 1;
      continue;
    }
    if (line.includes('|') && lines[index + 1]?.includes('|') && /[-:]/.test(lines[index + 1] ?? '')) {
      const headers = line
        .split('|')
        .map((cell) => cell.trim())
        .filter(Boolean);
      index += 2;
      const rows: string[][] = [];
      while (index < lines.length && (lines[index] ?? '').includes('|')) {
        rows.push(
          (lines[index] ?? '')
            .split('|')
            .map((cell) => cell.trim())
            .filter(Boolean),
        );
        index += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }
    const bullet = line.match(/^(\s*)[-*]\s+(.*)$/);
    const ordered = line.match(/^(\s*)\d+\.\s+(.*)$/);
    if (bullet || ordered) {
      const items: MdInline[][] = [];
      const isOrdered = Boolean(ordered);
      while (index < lines.length) {
        const current = lines[index] ?? '';
        const match = isOrdered
          ? current.match(/^\s*\d+\.\s+(.*)$/)
          : current.match(/^\s*[-*]\s+(.*)$/);
        if (!match) break;
        items.push(parseInlines(match[1] ?? ''));
        index += 1;
      }
      blocks.push({ type: 'list', ordered: isOrdered, items });
      continue;
    }
    blocks.push({ type: 'paragraph', children: parseInlines(line) });
    index += 1;
  }
  return blocks;
}

export function wrapSelection(
  value: string,
  start: number,
  end: number,
  before: string,
  after = before,
): { value: string; selectionStart: number; selectionEnd: number } {
  const selected = value.slice(start, end) || 'text';
  const next = value.slice(0, start) + before + selected + after + value.slice(end);
  return {
    value: next,
    selectionStart: start + before.length,
    selectionEnd: start + before.length + selected.length,
  };
}

export function prefixLines(
  value: string,
  start: number,
  end: number,
  prefix: string,
): { value: string; selectionStart: number; selectionEnd: number } {
  const lineStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
  const lineEnd = (() => {
    const next = value.indexOf('\n', end);
    return next === -1 ? value.length : next;
  })();
  const chunk = value.slice(lineStart, lineEnd);
  const nextChunk = chunk
    .split('\n')
    .map((line) => (line.startsWith(prefix) ? line : `${prefix}${line}`))
    .join('\n');
  const next = value.slice(0, lineStart) + nextChunk + value.slice(lineEnd);
  return { value: next, selectionStart: lineStart, selectionEnd: lineStart + nextChunk.length };
}

/** Apply a markdown heading to the current selection only (not the whole document). */
export function applyHeading(
  value: string,
  start: number,
  end: number,
  level: 1 | 2 | 3,
): { value: string; selectionStart: number; selectionEnd: number } {
  const prefix = `${'#'.repeat(level)} `;
  const selected = value.slice(start, end);
  if (selected.length > 0 && !selected.includes('\n')) {
    const before = value.slice(0, start).replace(/[ \t]+$/u, '');
    const after = value.slice(end).replace(/^[ \t]+/u, '');
    const heading = `${prefix}${selected.trim()}`;
    const pieces: string[] = [];
    if (before) pieces.push(before);
    pieces.push(heading);
    if (after) pieces.push(after);
    const next = pieces.join('\n');
    const headingStart = before ? before.length + 1 : 0;
    return {
      value: next,
      selectionStart: headingStart,
      selectionEnd: headingStart + heading.length,
    };
  }
  const lineStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
  const lineEnd = (() => {
    const next = value.indexOf('\n', Math.max(end, start));
    return next === -1 ? value.length : next;
  })();
  const chunk = value.slice(lineStart, lineEnd);
  const nextChunk = chunk
    .split('\n')
    .map((line) => `${prefix}${line.replace(/^#{1,6}\s+/u, '')}`)
    .join('\n');
  const next = value.slice(0, lineStart) + nextChunk + value.slice(lineEnd);
  return { value: next, selectionStart: lineStart, selectionEnd: lineStart + nextChunk.length };
}

export function indentLines(
  value: string,
  start: number,
  end: number,
  outdent: boolean,
): { value: string; selectionStart: number; selectionEnd: number } {
  const lineStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
  const lineEnd = (() => {
    const next = value.indexOf('\n', end);
    return next === -1 ? value.length : next;
  })();
  const chunk = value.slice(lineStart, lineEnd);
  const nextChunk = chunk
    .split('\n')
    .map((line) =>
      outdent ? line.replace(/^ {1,2}/, '').replace(/^\t/, '') : `  ${line}`,
    )
    .join('\n');
  const next = value.slice(0, lineStart) + nextChunk + value.slice(lineEnd);
  return { value: next, selectionStart: lineStart, selectionEnd: lineStart + nextChunk.length };
}

export function insertAtCursor(
  value: string,
  start: number,
  end: number,
  insertion: string,
): { value: string; selectionStart: number; selectionEnd: number } {
  const next = value.slice(0, start) + insertion + value.slice(end);
  const caret = start + insertion.length;
  return { value: next, selectionStart: caret, selectionEnd: caret };
}

export function clearInlineFormatting(value: string, start: number, end: number) {
  const selected = value.slice(start, end);
  const cleared = selected
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1');
  const next = value.slice(0, start) + cleared + value.slice(end);
  return { value: next, selectionStart: start, selectionEnd: start + cleared.length };
}

/** Minimal HTML → markdown for rich-mode serialization (allowlisted tags only). */
export function htmlToMarkdown(root: HTMLElement): string {
  const walk = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
    if (!(node instanceof HTMLElement)) return '';
    const children = [...node.childNodes].map(walk).join('');
    const tag = node.tagName.toLowerCase();
    switch (tag) {
      case 'strong':
      case 'b':
        return `**${children}**`;
      case 'em':
      case 'i':
        return `*${children}*`;
      case 'u':
        return `__${children}__`;
      case 's':
      case 'strike':
      case 'del':
        return `~~${children}~~`;
      case 'code':
        return node.parentElement?.tagName.toLowerCase() === 'pre' ? children : `\`${children}\``;
      case 'pre':
        return `\n\`\`\`\n${children}\n\`\`\`\n`;
      case 'h1':
        return `\n# ${children}\n`;
      case 'h2':
        return `\n## ${children}\n`;
      case 'h3':
        return `\n### ${children}\n`;
      case 'blockquote':
        return `\n> ${children}\n`;
      case 'li':
        return `- ${children}\n`;
      case 'ul':
      case 'ol':
        return `\n${children}\n`;
      case 'br':
        return '\n';
      case 'hr':
        return '\n---\n';
      case 'img': {
        const alt = node.getAttribute('alt') ?? '';
        const src = node.getAttribute('src') ?? '';
        return src ? `![${alt}](${src})` : '';
      }
      case 'p':
      case 'div':
        return `${children}\n`;
      case 'table':
      case 'thead':
      case 'tbody':
      case 'tr':
      case 'th':
      case 'td':
        return children;
      default:
        return children;
    }
  };
  return walk(root).replace(/\n{3,}/g, '\n\n').trim();
}
