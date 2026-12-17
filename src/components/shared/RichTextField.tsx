import { useEffect, useRef } from 'react';
import { Bold, Italic, List, ListOrdered, Underline } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RichTextFieldProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeightClassName?: string;
  className?: string;
}

const TOOLBAR_ACTIONS = [
  { cmd: 'bold', label: 'Bold', icon: Bold },
  { cmd: 'italic', label: 'Italic', icon: Italic },
  { cmd: 'underline', label: 'Underline', icon: Underline },
  { cmd: 'insertUnorderedList', label: 'Bullet List', icon: List },
  { cmd: 'insertOrderedList', label: 'Numbered List', icon: ListOrdered },
] as const;

/**
 * Global reusable rich-text editor with formatting toolbar (Bold, Italic,
 * Underline, Bullet List, Numbered List) outputting sanitized-ready HTML.
 */
export function RichTextField({
  value,
  onChange,
  placeholder = 'Tulis deskripsi…',
  minHeightClassName = 'min-h-[160px]',
  className,
}: RichTextFieldProps) {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (el.innerHTML !== value) {
      el.innerHTML = value || '';
    }
  }, [value]);

  const exec = (command: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(command, false);
    onChange(el.innerHTML);
  };

  return (
    <div
      className={cn(
        'rounded-[12px] border border-separator-strong bg-surface overflow-hidden focus-within:ring-2 focus-within:ring-sys-blue/35 focus-within:border-sys-blue transition-colors',
        className
      )}
    >
      <div className="flex items-center gap-1 px-2.5 py-1.5 border-b border-separator bg-surface-secondary/60">
        {TOOLBAR_ACTIONS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.cmd}
              type="button"
              title={item.label}
              aria-label={item.label}
              onMouseDown={(e) => {
                e.preventDefault();
                exec(item.cmd);
              }}
              className="p-1.5 rounded-[7px] text-label-secondary hover:bg-hover hover:text-label-primary transition-colors cursor-pointer"
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          );
        })}
      </div>

      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={(e) => onChange(e.currentTarget.innerHTML)}
        className={cn(
          'rich-html-content rich-html-gherkin px-3.5 py-2.5 outline-none overflow-y-auto max-h-[300px] empty:before:content-[attr(data-placeholder)] empty:before:text-label-tertiary',
          minHeightClassName
        )}
      />
    </div>
  );
}
