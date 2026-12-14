import React, { useMemo } from 'react';
import { sanitizeRichHtml } from '@/lib/richHtml';
import { cn } from '@/lib/utils';

export function RichHtmlContent({
  html,
  compact = false,
  gherkin = false,
  className,
}: {
  html: string;
  compact?: boolean;
  gherkin?: boolean;
  className?: string;
}) {
  const cleanHtml = useMemo(() => sanitizeRichHtml(html), [html]);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('a, img')) {
      e.stopPropagation();
    }
  };

  return (
    <div
      onClick={handleClick}
      className={cn(
        'rich-html-content',
        compact && 'rich-html-compact',
        gherkin && 'rich-html-gherkin',
        className
      )}
      dangerouslySetInnerHTML={{ __html: cleanHtml }}
    />
  );
}
