import React from 'react';
import { cn } from '@/lib/utils';

interface MarkdownBlockProps {
  content: string;
  className?: string;
}

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 mx-0.5 rounded-sm bg-muted border border-border font-mono text-[11px] text-sage"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={i} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export function MarkdownBlock({ content, className }: MarkdownBlockProps) {
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let listItems: { text: string; ordered: boolean }[] = [];

  const flushList = (key: string) => {
    if (listItems.length === 0) return;
    const isOrdered = listItems[0].ordered;
    const ListTag = isOrdered ? 'ol' : 'ul';
    elements.push(
      <ListTag
        key={key}
        className={cn(
          'space-y-1.5 pl-5 my-2 text-sm leading-relaxed',
          isOrdered ? 'list-decimal' : 'list-disc marker:text-primary'
        )}
      >
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInline(item.text)}</li>
        ))}
      </ListTag>
    );
    listItems = [];
  };

  lines.forEach((raw, idx) => {
    const line = raw.trim();
    if (!line) {
      flushList(`list-${idx}`);
      return;
    }

    if (line.startsWith('### ')) {
      flushList(`list-${idx}`);
      elements.push(
        <h4
          key={`h-${idx}`}
          className="font-serif text-base font-semibold text-foreground mt-2 first:mt-0"
        >
          {renderInline(line.slice(4))}
        </h4>
      );
      return;
    }

    if (line.startsWith('## ')) {
      flushList(`list-${idx}`);
      elements.push(
        <h3
          key={`h2-${idx}`}
          className="font-serif text-lg font-semibold text-foreground mt-2 first:mt-0"
        >
          {renderInline(line.slice(3))}
        </h3>
      );
      return;
    }

    const bullet = line.match(/^(?:•|-|\*)\s+(.*)$/);
    if (bullet) {
      listItems.push({ text: bullet[1], ordered: false });
      return;
    }

    const numbered = line.match(/^\d+\.\s+(.*)$/);
    if (numbered) {
      listItems.push({ text: numbered[1], ordered: true });
      return;
    }

    flushList(`list-${idx}`);
    elements.push(
      <p key={`p-${idx}`} className="text-sm leading-relaxed text-foreground/90">
        {renderInline(line)}
      </p>
    );
  });

  flushList('list-end');

  return <div className={cn('space-y-2', className)}>{elements}</div>;
}
