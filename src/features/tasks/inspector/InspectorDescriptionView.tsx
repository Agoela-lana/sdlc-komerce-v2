import { ChevronDown, ChevronUp } from 'lucide-react';
import { RichHtmlContent } from '@/components/shared';
import { estimateRichLineCount, hasHtmlMarkup } from '@/lib/richHtml';
import { cn } from '@/lib/utils';
import {
  parseDescriptionBlocks,
  renderRichDescriptionBlock,
  type LocalFileMeta,
} from './fileBlockUtils';
import { FileAttachmentGrid } from './FileAttachmentGrid';

export function InspectorDescriptionView({
  description,
  canEdit,
  expanded,
  localFiles,
  onToggleExpand,
  onStartEdit,
  onPreviewFile,
  onRemoveFile,
}: {
  description: string;
  canEdit: boolean;
  expanded: boolean;
  localFiles: Record<string, LocalFileMeta>;
  onToggleExpand: () => void;
  onStartEdit: () => void;
  onPreviewFile: (fileName: string) => void;
  onRemoveFile: (fileIndex: number) => void;
}) {
  const parsedView = parseDescriptionBlocks(description);
  const lineCount = estimateRichLineCount(description);

  return (
    <div className="space-y-1.5">
      <div
        role={canEdit ? 'button' : undefined}
        tabIndex={canEdit ? 0 : undefined}
        onClick={canEdit ? onStartEdit : undefined}
        onKeyDown={
          canEdit
            ? (e) => {
                if (e.key === 'Enter') onStartEdit();
              }
            : undefined
        }
        className={cn(
          'relative py-1 space-y-2',
          canEdit ? 'cursor-text' : 'cursor-default',
          !expanded && lineCount > 5 && 'max-h-[120px] overflow-hidden'
        )}
      >
        {parsedView.blocks.length === 0 ? (
          <p className="text-[13.5px] text-label-tertiary leading-relaxed">
            Add description…
          </p>
        ) : (
          parsedView.blocks.map((block, bIdx) =>
            block.type === 'text' ? (
              <div key={`text-${bIdx}`}>
                {hasHtmlMarkup(block.content) ? (
                  <RichHtmlContent html={block.content} />
                ) : (
                  renderRichDescriptionBlock(block.content)
                )}
              </div>
            ) : (
              <FileAttachmentGrid
                key={`files-${bIdx}`}
                items={block.items}
                localFiles={localFiles}
                onPreview={onPreviewFile}
                onRemove={onRemoveFile}
              />
            )
          )
        )}
        {!expanded && lineCount > 5 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-surface to-transparent" />
        )}
      </div>
      {lineCount > 5 && (
        <button
          type="button"
          onClick={onToggleExpand}
          className="inline-flex items-center gap-1 text-[12px] font-medium text-sys-blue hover:underline cursor-pointer"
        >
          {expanded ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" /> Sembunyikan
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" /> Tampilkan semua ({lineCount} baris)
            </>
          )}
        </button>
      )}
    </div>
  );
}
