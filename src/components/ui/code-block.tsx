import React from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
// @ts-expect-error - Type definitions for styles might be missing or path resolution issues
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { cn } from '@/lib/utils';
interface CodeBlockProps {
  code: string;
  language?: string;
  className?: string;
  showLineNumbers?: boolean;
}
export function CodeBlock({
  code,
  language = 'typescript',
  className,
  showLineNumbers = true
}: CodeBlockProps) {
  return (
    <div className={cn("text-sm h-full", className)}>
      <SyntaxHighlighter
        language={language}
        style={vscDarkPlus}
        customStyle={{
          margin: 0,
          padding: '1.5rem',
          background: '#1e1e1e',
          fontSize: '0.875rem',
          lineHeight: '1.5',
          height: '100%',
        }}
        showLineNumbers={showLineNumbers}
        wrapLines={true}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}