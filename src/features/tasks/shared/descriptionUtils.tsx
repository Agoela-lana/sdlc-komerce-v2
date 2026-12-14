import React from 'react';
import { Globe } from 'lucide-react';
import { cn } from '@/lib/utils';

export type DescSlashAction =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'link'
  | 'file'
  | 'bullet'
  | 'number'
  | 'divider';

export const DESC_SLASH_ITEMS: { id: DescSlashAction; label: string; hint: string }[] = [
  { id: 'h1', label: 'Heading 1', hint: '#' },
  { id: 'h2', label: 'Heading 2', hint: '##' },
  { id: 'h3', label: 'Heading 3', hint: '###' },
  { id: 'link', label: 'Add link', hint: 'url' },
  { id: 'file', label: 'Add file', hint: '/' },
  { id: 'bullet', label: 'Bulleted list', hint: '-' },
  { id: 'number', label: 'Numbered list', hint: '1.' },
  { id: 'divider', label: 'Divider', hint: '---' },
];

export function formatDescLinkLabel(url: string): string {
  const clean = url.replace(/^https?:\/\//i, '').replace(/^www\./i, '');
  return clean.length > 15 ? `${clean.slice(0, 15)}…` : clean;
}

export function getWebsiteFavicon(url: string): string | null {
  try {
    const host = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=32`;
  } catch {
    return null;
  }
}

export function renderTaskDescription(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    if (line.trim() === '---') {
      return <hr key={lineIdx} className="my-2 border-separator" />;
    }
    const h1 = line.match(/^#\s+(.*)$/);
    const h2 = line.match(/^##\s+(.*)$/);
    const h3 = line.match(/^###\s+(.*)$/);
    const headingText = h1?.[1] ?? h2?.[1] ?? h3?.[1];
    const headingClass = h1
      ? 'text-[18px] font-bold text-label-primary mt-1.5 mb-0.5 leading-snug'
      : h2
        ? 'text-[15.5px] font-semibold text-label-primary mt-1 mb-0.5 leading-snug'
        : h3
          ? 'text-[14px] font-semibold text-label-primary mt-1 mb-0.5 leading-snug'
          : '';

    const rawLine = headingText ?? line;
    const parts = rawLine.split(/(https?:\/\/[^\s]+)/g);

    const renderedParts = parts.map((part, idx) => {
      if (/^https?:\/\//.test(part)) {
        const favicon = getWebsiteFavicon(part);
        return (
          <a
            key={idx}
            href={part}
            target="_blank"
            rel="noreferrer"
            title={part}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1.5 px-2 py-0.5 mx-0.5 rounded-[7px] bg-sys-blue/12 text-sys-blue hover:bg-sys-blue/20 text-[12px] font-medium align-baseline transition-colors"
          >
            {favicon ? (
              <img src={favicon} alt="" className="w-3.5 h-3.5 rounded-xs shrink-0" />
            ) : (
              <Globe className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{formatDescLinkLabel(part)}</span>
          </a>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });

    if (headingText !== undefined) {
      return (
        <div key={lineIdx} className={headingClass}>
          {renderedParts}
        </div>
      );
    }

    const isNumberedLine = /^\s*\d+\.\s+/.test(line);
    return (
      <div
        key={lineIdx}
        className={cn(
          line === '' ? 'h-2' : 'leading-relaxed',
          isNumberedLine && 'font-semibold text-label-primary'
        )}
      >
        {renderedParts}
      </div>
    );
  });
}

export function autoGrowEl(el: HTMLTextAreaElement | null, minHeight = 96) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${Math.max(minHeight, el.scrollHeight)}px`;
}

export function keepCaretCentered(el: HTMLTextAreaElement | null) {
  if (!el) return;
  const scroller = el.closest('.overflow-y-auto') as HTMLElement | null;
  if (!scroller) return;
  const cursor = el.selectionStart ?? el.value.length;
  const totalLines = Math.max(1, el.value.split('\n').length);
  const currentLine = el.value.slice(0, cursor).split('\n').length;
  const ratio = currentLine / totalLines;
  const elRect = el.getBoundingClientRect();
  const scrollerRect = scroller.getBoundingClientRect();
  const caretOffsetInScroller =
    elRect.top - scrollerRect.top + scroller.scrollTop + elRect.height * ratio;
  const targetScrollTop = Math.max(0, caretOffsetInScroller - scroller.clientHeight * 0.5);
  scroller.scrollTo({ top: targetScrollTop, behavior: 'auto' });
}

export function computeSmartListContinuation(
  text: string,
  start: number,
  end: number
): { nextVal: string; nextPos: number } | null {
  const lineStart = text.lastIndexOf('\n', start - 1) + 1;
  const lineEndIdx = text.indexOf('\n', end);
  const lineEnd = lineEndIdx === -1 ? text.length : lineEndIdx;
  const beforeCursorOnLine = text.slice(lineStart, start);
  const afterCursorOnLine = text.slice(end, lineEnd);

  const bulletLine =
    beforeCursorOnLine.match(/^(\s*)(•|-)\s(.*)$/) || beforeCursorOnLine.match(/^(\s*)(•)()$/);
  const numLine =
    beforeCursorOnLine.match(/^(\s*)(\d+)\.\s(.*)$/) || beforeCursorOnLine.match(/^(\s*)(\d+)\.()$/);

  if (bulletLine) {
    if (!(bulletLine[3] || '').trim() && !afterCursorOnLine.trim()) {
      return { nextVal: `${text.slice(0, lineStart)}${text.slice(lineEnd)}`, nextPos: lineStart };
    }
    const ins = `\n${bulletLine[1]}${bulletLine[2]} `;
    return { nextVal: `${text.slice(0, start)}${ins}${text.slice(end)}`, nextPos: start + ins.length };
  }

  if (numLine) {
    if (!(numLine[3] || '').trim() && !afterCursorOnLine.trim()) {
      return { nextVal: `${text.slice(0, lineStart)}${text.slice(lineEnd)}`, nextPos: lineStart };
    }
    const ins = `\n${numLine[1]}${Number(numLine[2]) + 1}. `;
    return { nextVal: `${text.slice(0, start)}${ins}${text.slice(end)}`, nextPos: start + ins.length };
  }

  return null;
}
