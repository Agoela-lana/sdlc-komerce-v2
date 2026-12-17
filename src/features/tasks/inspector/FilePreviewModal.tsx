import { useRef } from 'react';
import { Copy, Download, FileText, X } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/shared';
import { useToast } from '@/context/ToastContext';
import { cn } from '@/lib/utils';
import {
  copyLocalFileToClipboard,
  downloadLocalFile,
  getFileVisualMeta,
  resolveFileMeta,
  splitFileToken,
  type LocalFileMeta,
} from './fileBlockUtils';

export function FilePreviewModal({
  fileName,
  localFiles,
  onClose,
}: {
  fileName: string | null;
  localFiles: Record<string, LocalFileMeta>;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const lastFileNameRef = useRef<string | null>(null);
  if (fileName) lastFileNameRef.current = fileName;
  const activeFileName = fileName ?? lastFileNameRef.current;
  if (!activeFileName) return null;

  const { name: displayName } = splitFileToken(activeFileName);
  const meta = resolveFileMeta(activeFileName, localFiles);
  const visual = getFileVisualMeta(displayName, meta?.mime);
  const isPdf = meta?.mime === 'application/pdf' || visual.ext === 'PDF';
  const isAudio =
    meta?.mime.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac)$/i.test(displayName);
  const isSafeServerUrl = Boolean(meta?.url && !meta.url.startsWith('blob:'));

  return (
    <Dialog open={Boolean(fileName)} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        hideClose
        className="w-full sm:max-w-[820px] max-h-[88vh] p-0 rounded-[20px] flex flex-col overflow-hidden gap-0"
      >
        <DialogTitle className="sr-only">File Preview: {displayName}</DialogTitle>
        <div className="px-4 py-3 border-b border-separator flex items-center justify-between gap-3 shrink-0 bg-surface">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={cn(
                'px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase shrink-0',
                visual.badgeClass
              )}
            >
              {visual.ext}
            </span>
            <span className="text-[13.5px] font-semibold text-label-primary truncate">
              {displayName}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => void copyLocalFileToClipboard(displayName, meta, toast)}
            >
              <Copy className="w-3.5 h-3.5" /> Copy file
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => downloadLocalFile(displayName, meta, toast)}
            >
              <Download className="w-3.5 h-3.5" /> Download
            </Button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close file preview"
              className="w-7 h-7 rounded-full bg-surface-secondary hover:bg-surface-tertiary flex items-center justify-center text-label-secondary cursor-pointer ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-auto p-5 bg-surface-secondary/35 flex items-center justify-center">
          {visual.kind === 'image' && meta?.url ? (
            <img
              src={meta.url}
              alt={displayName}
              className="max-w-full max-h-[70vh] rounded-xl object-contain shadow-sm"
            />
          ) : visual.kind === 'video' && meta?.url ? (
            <video
              src={meta.url}
              controls
              autoPlay
              playsInline
              className="max-w-full max-h-[70vh] rounded-xl shadow-sm bg-black"
            />
          ) : isPdf && meta?.url && isSafeServerUrl ? (
            <object
              data={meta.url}
              type="application/pdf"
              aria-label={displayName}
              className="w-full h-[70vh] rounded-xl border border-separator bg-white"
            >
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-3 bg-surface">
                <p className="text-[13px] text-label-secondary">
                  Browser tidak dapat menampilkan PDF langsung.
                </p>
                <Button type="button" size="sm" onClick={() => downloadLocalFile(displayName, meta, toast)}>
                  <Download className="w-3.5 h-3.5" /> Download PDF
                </Button>
              </div>
            </object>
          ) : isAudio && meta?.url ? (
            <div className="w-full max-w-[420px] p-6 rounded-2xl bg-surface border border-separator text-center space-y-4">
              <div className="text-[14px] font-medium text-label-primary truncate">
                {displayName}
              </div>
              <audio src={meta.url} controls className="w-full" />
            </div>
          ) : (
            <div className="w-full max-w-[360px] p-8 rounded-2xl bg-surface border border-separator text-center space-y-3">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-surface-secondary flex items-center justify-center">
                <FileText className="w-6 h-6 text-label-secondary" />
              </div>
              <div className="space-y-1">
                <div className="text-[14px] font-semibold text-label-primary break-all">
                  {displayName}
                </div>
                <p className="text-[12px] text-label-tertiary">
                  {meta?.url
                    ? 'Pratinjau langsung tidak tersedia untuk format ini.'
                    : 'File dari sesi sebelumnya — upload ulang untuk pratinjau penuh.'}
                </p>
              </div>
              {meta?.url && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => downloadLocalFile(displayName, meta, toast)}
                >
                  <Download className="w-3.5 h-3.5" /> Download file
                </Button>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
