import React from 'react';
import { Link2 } from 'lucide-react';
import { uploadApi, type UploadFolder } from '@/services/api/upload.api';

export type LocalFileMeta = {
  url: string;
  mime: string;
  file?: File;
  gcsPath?: string;
};

export function splitFileToken(rawToken: string): { name: string; path?: string } {
  const sepIdx = rawToken.indexOf('|');
  if (sepIdx === -1) return { name: rawToken.trim() };
  return {
    name: rawToken.slice(0, sepIdx).trim(),
    path: rawToken.slice(sepIdx + 1).trim() || undefined,
  };
}

export function resolveFileMeta(
  fileNameOrToken: string,
  localFiles: Record<string, LocalFileMeta>,
  explicitPath?: string
): LocalFileMeta | undefined {
  const { name, path } = splitFileToken(fileNameOrToken);
  if (localFiles[name]) return localFiles[name];
  if (localFiles[fileNameOrToken]) return localFiles[fileNameOrToken];
  const resolvedPath = explicitPath || path;
  if (!resolvedPath) return undefined;
  const previewUrl = uploadApi.getPreviewUrl(resolvedPath);
  if (!previewUrl) return undefined;
  return { url: previewUrl, mime: '', gcsPath: resolvedPath };
}

export async function uploadTaskFiles(
  files: File[],
  folder: UploadFolder,
  onError?: (fileName: string, message: string) => void
): Promise<{ meta: Record<string, LocalFileMeta>; tokens: string[]; failedCount: number }> {
  const meta: Record<string, LocalFileMeta> = {};
  const tokens: string[] = [];
  let failedCount = 0;
  for (const file of files) {
    try {
      const uploaded = await uploadApi.uploadFile(file, folder);
      const persistedPath = uploaded.path || uploaded.url;
      meta[file.name] = {
        url: uploadApi.getPreviewUrl(uploaded.url || uploaded.path),
        mime: file.type || '',
        file,
        gcsPath: uploaded.path,
      };
      tokens.push(persistedPath ? `[file:${file.name}|${persistedPath}]` : `[file:${file.name}]`);
    } catch (err) {
      failedCount += 1;
      onError?.(
        file.name,
        err instanceof Error ? err.message : 'Gagal mengunggah file ke server.'
      );
    }
  }
  return { meta, tokens, failedCount };
}

export type DescBlock =
  | { type: 'text'; content: string }
  | { type: 'files'; items: { name: string; path?: string; fileIndex: number }[] };

export const URL_REGEX = /(https?:\/\/[^\s"'<>]+)/g;
const FILE_TOKEN_SPLIT_REGEX = /(\[file:[^\]]+\])/g;
const FILE_TOKEN_SINGLE_REGEX = /^\[file:([^\]]+)\]$/;

export function extractUrls(text: string): string[] {
  const matches = (text.match(URL_REGEX) || []).map((u) =>
    u.replace(/&amp;/g, '&').replace(/[),.;]+$/, '')
  );
  return Array.from(new Set(matches.filter(Boolean)));
}

export function getHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function formatLinkLabel15(url: string): string {
  const clean = url.replace(/^https?:\/\/(www\.)?/i, '');
  return clean.length > 15 ? `${clean.slice(0, 15)}…` : clean;
}

export function parseDescriptionBlocks(raw: string): {
  blocks: DescBlock[];
  allFiles: { name: string; path?: string; fileIndex: number }[];
} {
  const blocks: DescBlock[] = [];
  const allFiles: { name: string; path?: string; fileIndex: number }[] = [];
  if (!raw) return { blocks, allFiles };

  const segments = raw.split(FILE_TOKEN_SPLIT_REGEX);
  let fileIndex = 0;

  for (const seg of segments) {
    if (!seg) continue;
    const match = seg.match(FILE_TOKEN_SINGLE_REGEX);
    if (match) {
      const { name, path } = splitFileToken(match[1]);
      if (!name) continue;
      const entry = { name, path, fileIndex: fileIndex++ };
      allFiles.push(entry);
      const last = blocks[blocks.length - 1];
      if (last && last.type === 'files') {
        last.items.push(entry);
      } else {
        blocks.push({ type: 'files', items: [entry] });
      }
    } else {
      const cleaned = seg.replace(/^\n+|\n+$/g, '');
      if (cleaned.trim()) {
        blocks.push({ type: 'text', content: cleaned });
      }
    }
  }

  return { blocks, allFiles };
}

export function removeFileTokenAtIndex(raw: string, targetIndex: number): string {
  let idx = 0;
  return raw
    .replace(/\[file:[^\]]+\]/g, (match) => {
      const current = idx++;
      return current === targetIndex ? '' : match;
    })
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function getFileExt(name: string): string {
  const parts = name.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toUpperCase().slice(0, 5) : 'FILE';
}

export function getFileVisualMeta(
  name: string,
  mime?: string
): {
  kind: 'image' | 'video' | 'other';
  ext: string;
  badgeClass: string;
} {
  const ext = getFileExt(name);
  const lower = name.toLowerCase();
  if (mime?.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/.test(lower)) {
    return { kind: 'image', ext, badgeClass: 'bg-sys-blue/15 text-sys-blue' };
  }
  if (mime?.startsWith('video/') || /\.(mp4|webm|mov|ogg|mkv)$/.test(lower)) {
    return { kind: 'video', ext, badgeClass: 'bg-sys-indigo/15 text-sys-indigo' };
  }
  if (ext === 'PDF') {
    return { kind: 'other', ext, badgeClass: 'bg-sys-red/14 text-sys-red' };
  }
  if (['XLS', 'XLSX', 'CSV'].includes(ext)) {
    return { kind: 'other', ext, badgeClass: 'bg-sys-green/14 text-sys-green' };
  }
  if (['DOC', 'DOCX', 'MD', 'TXT'].includes(ext)) {
    return { kind: 'other', ext, badgeClass: 'bg-sys-blue/14 text-sys-blue' };
  }
  if (['ZIP', 'RAR', '7Z', 'TAR', 'GZ'].includes(ext)) {
    return { kind: 'other', ext, badgeClass: 'bg-sys-orange/15 text-sys-orange' };
  }
  return {
    kind: 'other',
    ext,
    badgeClass: 'bg-surface-tertiary text-label-secondary',
  };
}

function renderDescriptionTextWithLinks(text: string): React.ReactNode {
  const parts = text.split(URL_REGEX);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (/^https?:\/\/[^\s]+$/i.test(part)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noreferrer"
          title={part}
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 px-2 py-0.5 mx-0.5 rounded-md bg-sys-blue/10 text-sys-blue hover:bg-sys-blue/18 font-medium align-middle transition-colors"
        >
          <Link2 className="w-3 h-3 shrink-0" />
          <span className="max-w-[130px] truncate">{formatLinkLabel15(part)}</span>
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function renderRichDescriptionBlock(text: string): React.ReactNode {
  const lines = text.split('\n');
  return (
    <div className="space-y-1 text-[13.5px] text-label-secondary leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (trimmed === '---') {
          return <hr key={i} className="my-2 border-t border-separator" />;
        }
        const h1 = line.match(/^#\s+(.*)$/);
        if (h1) {
          return (
            <div key={i} className="text-[18px] font-bold text-label-primary mt-1.5 mb-0.5 leading-snug break-words">
              {renderDescriptionTextWithLinks(h1[1])}
            </div>
          );
        }
        const h2 = line.match(/^##\s+(.*)$/);
        if (h2) {
          return (
            <div key={i} className="text-[15.5px] font-semibold text-label-primary mt-1 mb-0.5 leading-snug break-words">
              {renderDescriptionTextWithLinks(h2[1])}
            </div>
          );
        }
        const h3 = line.match(/^###\s+(.*)$/);
        if (h3) {
          return (
            <div key={i} className="text-[14px] font-semibold text-label-primary mt-1 mb-0.5 leading-snug break-words">
              {renderDescriptionTextWithLinks(h3[1])}
            </div>
          );
        }
        const bulletMatch = line.match(/^\s*(?:•|-)\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="text-label-tertiary select-none shrink-0">•</span>
              <span className="flex-1 break-words">{renderDescriptionTextWithLinks(bulletMatch[1])}</span>
            </div>
          );
        }
        const numMatch = line.match(/^\s*(\d+)\.\s+(.*)$/);
        if (numMatch) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1 font-semibold text-label-primary">
              <span className="text-label-secondary tabular-nums select-none shrink-0">
                {numMatch[1]}.
              </span>
              <span className="flex-1 break-words">{renderDescriptionTextWithLinks(numMatch[2])}</span>
            </div>
          );
        }
        if (!trimmed) return <div key={i} className="h-2" />;
        return (
          <p key={i} className="whitespace-pre-wrap break-words">
            {renderDescriptionTextWithLinks(line)}
          </p>
        );
      })}
    </div>
  );
}

export async function copyLocalFileToClipboard(
  fileName: string,
  meta: LocalFileMeta | undefined,
  toast: (title: string, variant?: 'success' | 'error' | 'info', description?: string) => void
) {
  try {
    if (
      meta &&
      meta.file &&
      meta.mime.startsWith('image/') &&
      typeof ClipboardItem !== 'undefined' &&
      navigator.clipboard?.write
    ) {
      const blob =
        meta.mime === 'image/png'
          ? meta.file
          : await new Promise<Blob>((resolve, reject) => {
              const img = new window.Image();
              img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.naturalWidth || 256;
                canvas.height = img.naturalHeight || 256;
                const ctx = canvas.getContext('2d');
                if (!ctx) return reject(new Error('Canvas unavailable'));
                ctx.drawImage(img, 0, 0);
                canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Blob failed'))), 'image/png');
              };
              img.onerror = () => reject(new Error('Image load failed'));
              img.src = meta.url;
            });
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      toast('File disalin ke clipboard', 'success', fileName);
      return;
    }
    await navigator.clipboard.writeText(meta?.url || fileName);
    toast('File disalin ke clipboard', 'success', fileName);
  } catch {
    try {
      await navigator.clipboard.writeText(fileName);
      toast('Nama file disalin', 'info', fileName);
    } catch {
      toast('Tidak dapat menyalin file', 'error');
    }
  }
}

export function downloadLocalFile(
  fileName: string,
  meta: LocalFileMeta | undefined,
  toast: (title: string, variant?: 'success' | 'error' | 'info', description?: string) => void
) {
  if (!meta?.url) {
    toast(
      'File tidak tersedia untuk diunduh',
      'info',
      'Upload ulang file pada sesi ini untuk mengunduh.'
    );
    return;
  }
  const a = document.createElement('a');
  a.href = meta.url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  toast('Mengunduh file…', 'success', fileName);
}
