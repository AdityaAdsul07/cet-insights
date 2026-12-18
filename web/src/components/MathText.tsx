'use client';

import React from 'react';
import { BlockMath, InlineMath } from 'react-katex';

interface MathTextProps {
  text: string;
  className?: string;
}

/**
 * Splits a string containing $$...$$ (display) and $...$ (inline) LaTeX segments
 * and renders them with react-katex while preserving line breaks cleanly.
 */
export function MathText({ text, className = '' }: MathTextProps) {
  if (!text) return null;

  const lines = text.split('\n');

  return (
    <span className={className}>
      {lines.map((line, lineIdx) => (
        <React.Fragment key={lineIdx}>
          {renderLine(line)}
          {lineIdx < lines.length - 1 && <br />}
        </React.Fragment>
      ))}
    </span>
  );
}

function renderLine(line: string): React.ReactNode[] {
  const tokens = line.split(/(\$\$[^$]+\$\$|\$[^$\n]+\$)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('$$') && token.endsWith('$$') && token.length > 4) {
      const math = token.slice(2, -2).trim();
      return (
        <span key={idx} className="my-2 block overflow-x-auto">
          <BlockMath math={math} renderError={() => <span>{token}</span>} />
        </span>
      );
    }
    if (token.startsWith('$') && token.endsWith('$') && token.length > 2) {
      const math = token.slice(1, -1).trim();
      return (
        <InlineMath
          key={idx}
          math={math}
          renderError={() => <span>{token}</span>}
        />
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}
