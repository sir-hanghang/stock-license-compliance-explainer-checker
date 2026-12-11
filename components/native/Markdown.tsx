// Renders the approved copy's markdown: paragraphs and [text](href) links.
// Approved copy stays as written; this only puts it on the page.

import type { ReactNode } from "react";

function inline(text: string, keyPrefix: string): ReactNode[] {
  return text.split(/(\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*|`[^`]+`)/g).map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    const match = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (match) {
      return (
        <a key={key} href={match[2]}>
          {match[1]}
        </a>
      );
    }
    const bold = part.match(/^\*\*([^*]+)\*\*$/);
    if (bold) return <strong key={key}>{bold[1]}</strong>;
    const code = part.match(/^`([^`]+)`$/);
    if (code) return <code key={key}>{code[1]}</code>;
    return part;
  });
}

export function Markdown({ text, className }: { text: string; className?: string }) {
  const blocks = text.split(/\n\n+/).filter((block) => block.trim().length > 0);
  return (
    <div className={className}>
      {blocks.map((block, index) => (
        <p key={index}>{inline(block.trim(), String(index))}</p>
      ))}
    </div>
  );
}

export default Markdown;
