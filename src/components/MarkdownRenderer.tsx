import React from 'react';

interface MarkdownRendererProps {
  content: string;
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-slate-100">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`')) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-800/90 px-1.5 py-0.5 font-mono text-[0.85em] text-cyan-300"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      return (
        <em key={idx} className="italic text-slate-200">
          {token.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let listItems: { ordered: boolean; items: string[] } | null = null;

  const flushList = (keyPrefix: string) => {
    if (!listItems) return;
    if (listItems.ordered) {
      elements.push(
        <ol key={`${keyPrefix}-ol`} className="my-2 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-slate-300">
          {listItems.items.map((item, i) => (
            <li key={i}>{renderInlineFormatting(item)}</li>
          ))}
        </ol>,
      );
    } else {
      elements.push(
        <ul key={`${keyPrefix}-ul`} className="my-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-300">
          {listItems.items.map((item, i) => (
            <li key={i}>{renderInlineFormatting(item)}</li>
          ))}
        </ul>,
      );
    }
    listItems = null;
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`empty-${idx}`);
      return;
    }

    if (line.startsWith('### ')) {
      flushList(`h3-${idx}`);
      elements.push(
        <h4 key={idx} className="mt-3 mb-1.5 text-base font-semibold text-white first:mt-0">
          {renderInlineFormatting(line.slice(4))}
        </h4>,
      );
      return;
    }
    if (line.startsWith('## ')) {
      flushList(`h2-${idx}`);
      elements.push(
        <h3 key={idx} className="mt-3.5 mb-1.5 text-lg font-semibold text-white first:mt-0">
          {renderInlineFormatting(line.slice(3))}
        </h3>,
      );
      return;
    }
    if (line.startsWith('# ')) {
      flushList(`h1-${idx}`);
      elements.push(
        <h3 key={idx} className="mt-3 mb-2 text-lg font-bold text-white first:mt-0">
          {renderInlineFormatting(line.slice(2))}
        </h3>,
      );
      return;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      if (!listItems || listItems.ordered) {
        flushList(`ul-switch-${idx}`);
        listItems = { ordered: false, items: [] };
      }
      listItems.items.push(bulletMatch[1]);
      return;
    }

    const orderedMatch = line.match(/^\d+\.\s+(.*)$/);
    if (orderedMatch) {
      if (!listItems || !listItems.ordered) {
        flushList(`ol-switch-${idx}`);
        listItems = { ordered: true, items: [] };
      }
      listItems.items.push(orderedMatch[1]);
      return;
    }

    flushList(`p-${idx}`);
    elements.push(
      <p key={idx} className="my-1.5 text-sm leading-relaxed text-slate-300 first:mt-0">
        {renderInlineFormatting(line)}
      </p>,
    );
  });

  flushList('end');

  return <div className="space-y-1">{elements}</div>;
};
