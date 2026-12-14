import { Copy, Download, FileText, Film, Image as ImageIcon, MoreHorizontal, X } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/context/ToastContext';
import { cn } from '@/lib/utils';
import {
  copyLocalFileToClipboard,
  downloadLocalFile,
  getFileVisualMeta,
  resolveFileMeta,
  type LocalFileMeta,
} from './fileBlockUtils';

export function FileAttachmentGrid({
  items,
  localFiles,
  size = 'md',
  onPreview,
  onRemove,
}: {
  items: { name: string; path?: string; fileIndex: number }[];
  localFiles: Record<string, LocalFileMeta>;
  size?: 'md' | 'sm';
  onPreview: (fileName: string) => void;
  onRemove?: (fileIndex: number) => void;
}) {
  const { toast } = useToast();
  const isSm = size === 'sm';

  return (
    <div className={cn('flex flex-wrap', isSm ? 'gap-2' : 'gap-2.5 py-1')}>
      {items.map(({ name: fileName, path, fileIndex }) => {
        const meta = resolveFileMeta(fileName, localFiles, path);
        const previewKey = path ? `${fileName}|${path}` : fileName;
        const visual = getFileVisualMeta(fileName, meta?.mime);

        return (
          <div
            key={`${fileName}-${fileIndex}`}
            className={cn(
              'group/file relative shrink-0',
              isSm ? 'w-[84px] h-[84px]' : 'w-[104px] h-[104px]'
            )}
          >
            <div
              role="button"
              tabIndex={0}
              title={`Preview ${fileName}`}
              onClick={(e) => {
                e.stopPropagation();
                onPreview(previewKey);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  onPreview(previewKey);
                }
              }}
              className={cn(
                'w-full h-full border border-separator hover:border-sys-blue/50 bg-surface-secondary/65 overflow-hidden relative flex flex-col items-center justify-center shadow-2xs cursor-pointer transition-colors',
                isSm ? 'rounded-[12px]' : 'rounded-[14px]'
              )}
            >
              {visual.kind === 'image' && meta?.url ? (
                <>
                  <img src={meta.url} alt={fileName} className="w-full h-full object-cover" />
                  <div className="absolute inset-x-0 bottom-0 px-1.5 py-0.5 bg-gradient-to-t from-black/75 via-black/40 to-transparent">
                    <span
                      className={cn(
                        'block font-medium text-white truncate',
                        isSm ? 'text-[9.5px]' : 'text-[10px]'
                      )}
                    >
                      {fileName}
                    </span>
                  </div>
                </>
              ) : visual.kind === 'video' && meta?.url ? (
                <>
                  <video src={meta.url} muted playsInline className="w-full h-full object-cover" />
                  <div className="absolute inset-x-0 bottom-0 px-1.5 py-1 bg-gradient-to-t from-black/75 via-black/40 to-transparent flex items-center gap-1">
                    <Film className="w-2.5 h-2.5 text-white shrink-0" />
                    <span className="block text-[10px] font-medium text-white truncate">
                      {fileName}
                    </span>
                  </div>
                </>
              ) : (
                <div
                  className={cn(
                    'w-full h-full flex flex-col items-center justify-between',
                    isSm ? 'p-2' : 'p-2.5'
                  )}
                >
                  <div className="flex-1 flex flex-col items-center justify-center gap-1">
                    {visual.kind === 'image' ? (
                      <ImageIcon className={cn(isSm ? 'w-4 h-4' : 'w-5 h-5', 'text-sys-blue')} />
                    ) : visual.kind === 'video' ? (
                      <Film className={cn(isSm ? 'w-4 h-4' : 'w-5 h-5', 'text-sys-indigo')} />
                    ) : (
                      <FileText className={cn(isSm ? 'w-4 h-4' : 'w-5 h-5', 'text-label-secondary')} />
                    )}
                    <span
                      className={cn(
                        'px-1.5 py-0.5 rounded font-bold tracking-wider uppercase',
                        isSm ? 'text-[9px]' : 'text-[9.5px]',
                        visual.badgeClass
                      )}
                    >
                      {visual.ext}
                    </span>
                  </div>
                  <span
                    className={cn(
                      'w-full text-center font-medium text-label-secondary truncate',
                      isSm ? 'text-[9.5px]' : 'text-[10px]'
                    )}
                  >
                    {fileName}
                  </span>
                </div>
              )}
            </div>

            {/* Hover Overlay Controls */}
            <div
              onClick={(e) => e.stopPropagation()}
              className={cn(
                'absolute z-20 flex items-center opacity-0 group-hover/file:opacity-100 focus-within:opacity-100 transition-opacity',
                isSm ? 'top-1 right-1 gap-0.5' : 'top-1.5 right-1.5 gap-1'
              )}
            >
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={`More actions for ${fileName}`}
                    className={cn(
                      'rounded-md bg-black/65 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer backdrop-blur-xs shadow-xs',
                      isSm ? 'w-5 h-5' : 'w-5.5 h-5.5'
                    )}
                  >
                    <MoreHorizontal className={isSm ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" sideOffset={4} className="w-[148px] rounded-[12px] p-1 z-[70]">
                  <DropdownMenuItem
                    onSelect={() => void copyLocalFileToClipboard(fileName, meta, toast)}
                  >
                    <Copy className="w-3.5 h-3.5 text-label-secondary" />
                    <span>Copy file</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => downloadLocalFile(fileName, meta, toast)}>
                    <Download className="w-3.5 h-3.5 text-label-secondary" />
                    <span>Download file</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {onRemove && (
                <button
                  type="button"
                  aria-label={`Remove ${fileName}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(fileIndex);
                  }}
                  className={cn(
                    'rounded-md bg-black/65 hover:bg-sys-red text-white flex items-center justify-center cursor-pointer backdrop-blur-xs shadow-xs transition-colors',
                    isSm ? 'w-5 h-5' : 'w-5.5 h-5.5'
                  )}
                >
                  <X className={isSm ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
