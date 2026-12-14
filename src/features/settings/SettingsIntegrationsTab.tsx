import React from 'react';
import { Copy, Key } from 'lucide-react';
import { Button, inputClass, labelClass } from '@/components/shared';

export function SettingsIntegrationsTab({
  generatedKey,
  gitlabToken,
  submitting,
  onChangeGitlabToken,
  onGenerateApiKey,
  onSaveGitlab,
  onCopyKey,
}: {
  generatedKey: string | null;
  gitlabToken: string;
  submitting: string | null;
  onChangeGitlabToken: (val: string) => void;
  onGenerateApiKey: () => void;
  onSaveGitlab: (e: React.FormEvent) => void;
  onCopyKey: (key: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="apple-card p-5 space-y-4">
        <div>
          <h3 className="text-[15px] font-semibold">MCP Server API Key</h3>
          <p className="text-[12.5px] text-label-secondary mt-0.5">
            Authenticate AI IDE agents with <span className="font-mono-code">/api/v1/mcp/sse</span>{' '}
            using <span className="font-mono-code">X-API-Key</span>.
          </p>
        </div>
        {generatedKey && (
          <div className="p-3 rounded-xl bg-sys-green/10 border border-sys-green/30 flex items-center justify-between gap-2">
            <code className="font-mono-code text-[12px] text-label-primary truncate">
              {generatedKey}
            </code>
            <button
              type="button"
              onClick={() => onCopyKey(generatedKey)}
              className="p-1.5 rounded-lg hover:bg-surface cursor-pointer"
              aria-label="Copy API key"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
        )}
        <Button loading={submitting === 'apikey'} onClick={onGenerateApiKey}>
          <Key className="w-4 h-4" /> Generate New API Key
        </Button>
      </div>

      <form onSubmit={onSaveGitlab} className="apple-card p-5 space-y-4">
        <div>
          <h3 className="text-[15px] font-semibold">GitLab Personal Access Token</h3>
          <p className="text-[12.5px] text-label-secondary mt-0.5">
            Used to create branches and Merge Requests directly from the Task Inspector.
          </p>
        </div>
        <div>
          <label className={labelClass}>Token (glpat-...)</label>
          <input
            type="password"
            value={gitlabToken}
            onChange={(e) => onChangeGitlabToken(e.target.value)}
            placeholder="Enter personal GitLab token"
            className={inputClass}
          />
        </div>
        <Button type="submit" variant="secondary" loading={submitting === 'gitlab'}>
          Save GitLab Token
        </Button>
      </form>
    </div>
  );
}
