import React from 'react';
import { ExternalLink, Globe } from 'lucide-react';
import { Avatar, RichHtmlContent } from '@/components/shared';
import { hasHtmlMarkup } from '@/lib/richHtml';
import { formatRelativeTime } from '@/lib/utils';
import type { TaskActivityResponse } from '@/types';
import {
  extractUrls,
  getHostname,
  parseDescriptionBlocks,
  URL_REGEX,
  type LocalFileMeta,
} from './fileBlockUtils';
import { FileAttachmentGrid } from './FileAttachmentGrid';

export function CommentCard({
  activity,
  localFiles,
  linkPreviews,
  onPreviewFile,
}: {
  activity: TaskActivityResponse;
  localFiles: Record<string, LocalFileMeta>;
  linkPreviews: Record<string, { url: string; title: string }>;
  onPreviewFile: (fileName: string) => void;
}) {
  const actorName = activity.user?.name || activity.user_name || 'System';
  const actorPic = activity.user?.profile_picture || activity.profile_picture;
  const urls = extractUrls(activity.content || '');

  return (
    <div className="group/cmt rounded-[12px] p-2.5 bg-surface-secondary/50 border border-separator/80 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Avatar name={actorName} src={actorPic} size="xs" />
          <span className="text-[12.5px] font-semibold text-label-primary truncate">
            {actorName}
          </span>
        </div>
        <span className="text-[11px] text-label-tertiary shrink-0">
          {formatRelativeTime(activity.created_at)}
        </span>
      </div>

      <div className="space-y-2">
        {parseDescriptionBlocks(activity.content || '').blocks.map((block, bIdx) =>
          block.type === 'text' ? (
            hasHtmlMarkup(block.content) ? (
              <RichHtmlContent key={`ct-${bIdx}`} html={block.content} compact />
            ) : (
              <p
                key={`ct-${bIdx}`}
                className="text-[12.5px] text-label-secondary leading-relaxed whitespace-pre-wrap break-words"
              >
                {block.content.split(URL_REGEX).map((part, idx) =>
                  part.match(/^https?:\/\//) ? (
                    <a
                      key={idx}
                      href={part}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sys-blue hover:underline font-medium"
                    >
                      {part}
                    </a>
                  ) : (
                    <React.Fragment key={idx}>
                      {part.split(/(@[A-Za-z0-9_.\- ]+)/g).map((seg, j) =>
                        seg.startsWith('@') && seg.length > 1 ? (
                          <span key={j} className="text-sys-blue font-semibold">
                            {seg}
                          </span>
                        ) : (
                          seg
                        )
                      )}
                    </React.Fragment>
                  )
                )}
              </p>
            )
          ) : (
            <FileAttachmentGrid
              key={`cf-${bIdx}`}
              size="sm"
              items={block.items}
              localFiles={localFiles}
              onPreview={onPreviewFile}
            />
          )
        )}
      </div>

      {urls.length > 0 && (
        <div className="space-y-1.5 pt-0.5">
          {urls.map((u) => {
            const host = getHostname(u);
            const previewTitle = linkPreviews[u]?.title;
            return (
              <a
                key={u}
                href={u}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 p-2 rounded-lg bg-surface-secondary/65 border border-separator hover:border-sys-blue/45 transition-colors"
              >
                <div className="w-6 h-6 rounded-md bg-surface border border-separator flex items-center justify-center shrink-0">
                  <Globe className="w-3.5 h-3.5 text-label-secondary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-medium text-sys-blue truncate">
                    {previewTitle || host}
                  </p>
                  <p className="text-[10.5px] text-label-tertiary truncate">{u}</p>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-label-tertiary shrink-0" />
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
