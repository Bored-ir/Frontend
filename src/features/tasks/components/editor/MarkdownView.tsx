import type { ReactNode } from 'react';
import { parseMarkdown, type MdInline } from '../../lib/markdown';

function renderInlines(nodes: MdInline[], keyPrefix: string): ReactNode[] {
  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;
    switch (node.type) {
      case 'text':
        return <span key={key}>{node.text}</span>;
      case 'strong':
        return <strong key={key}>{renderInlines(node.children, key)}</strong>;
      case 'em':
        return <em key={key}>{renderInlines(node.children, key)}</em>;
      case 'u':
        return <u key={key}>{renderInlines(node.children, key)}</u>;
      case 's':
        return <s key={key}>{renderInlines(node.children, key)}</s>;
      case 'code':
        return (
          <code key={key} className="card-md-code">
            {renderInlines(node.children, key)}
          </code>
        );
      case 'image':
        return (
          <img
            key={key}
            src={node.src}
            alt={node.alt}
            className="card-md-image"
            loading="lazy"
          />
        );
    }
  });
}

export function MarkdownView({ value, className }: { value: string; className?: string }) {
  const blocks = parseMarkdown(value);
  if (!value.trim()) return null;
  return (
    <div className={className}>
      {blocks.map((block, index) => {
        const key = `b-${index}`;
        switch (block.type) {
          case 'heading': {
            const Tag = `h${block.level}` as 'h1' | 'h2' | 'h3';
            return (
              <Tag key={key} className={`card-md-h${block.level}`}>
                {renderInlines(block.children, key)}
              </Tag>
            );
          }
          case 'paragraph':
            return <p key={key}>{renderInlines(block.children, key)}</p>;
          case 'blockquote':
            return (
              <blockquote key={key} className="card-md-quote">
                {renderInlines(block.children, key)}
              </blockquote>
            );
          case 'code':
            return (
              <pre key={key} className="card-md-pre">
                <code>{block.text}</code>
              </pre>
            );
          case 'hr':
            return <hr key={key} className="card-md-hr" />;
          case 'list': {
            const ListTag = block.ordered ? 'ol' : 'ul';
            return (
              <ListTag key={key} className="card-md-list">
                {block.items.map((item, itemIndex) => (
                  <li key={`${key}-${itemIndex}`}>{renderInlines(item, `${key}-${itemIndex}`)}</li>
                ))}
              </ListTag>
            );
          }
          case 'table':
            return (
              <div key={key} className="card-md-table-wrap">
                <table className="card-md-table">
                  <thead>
                    <tr>
                      {block.headers.map((header) => (
                        <th key={header}>{header}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rowIndex) => (
                      <tr key={`${key}-r${rowIndex}`}>
                        {row.map((cell, cellIndex) => (
                          <td key={`${key}-c${rowIndex}-${cellIndex}`}>{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
        }
      })}
    </div>
  );
}
