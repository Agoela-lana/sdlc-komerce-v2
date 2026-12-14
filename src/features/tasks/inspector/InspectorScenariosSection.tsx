import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckSquare, Square, Trash2 } from 'lucide-react';
import { taskApi } from '@/services/api';
import { RichHtmlContent } from '@/components/shared';
import { useToast } from '@/context/ToastContext';
import { useConfirm } from '@/context/ConfirmContext';
import { queryKeys } from '@/lib/queryKeys';
import { hasHtmlMarkup } from '@/lib/richHtml';

export function InspectorScenariosSection({ taskId }: { taskId: number }) {
  const { toast } = useToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();

  const scenariosQuery = useQuery({
    queryKey: queryKeys.tasks.scenarios(taskId),
    queryFn: ({ signal }) => taskApi.listScenarios(taskId, signal),
  });

  const scenarios = scenariosQuery.data ?? [];
  if (scenarios.length === 0) return null;

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.tasks.scenarios(taskId) });

  const handleToggle = async (linkId: number) => {
    try {
      await taskApi.toggleScenarioVerified(taskId, linkId);
      await invalidate();
    } catch (err) {
      toast('Failed to toggle scenario', 'error', err instanceof Error ? err.message : '');
    }
  };

  const handleUnlink = async (gherkinId: number, label?: string) => {
    await confirm({
      title: 'Lepas Gherkin Scenario?',
      description: `Skenario "${label || `#${gherkinId}`}" akan dilepas dari task ini.`,
      confirmLabel: 'Lepas',
      destructive: true,
      onConfirm: async () => {
        try {
          await taskApi.unlinkScenario(taskId, gherkinId);
          await invalidate();
          toast('Scenario unlinked', 'info');
        } catch (err) {
          toast('Failed to unlink scenario', 'error', err instanceof Error ? err.message : '');
        }
      },
    });
  };

  return (
    <div className="space-y-1.5 pt-2">
      <div className="text-[11.5px] font-semibold uppercase tracking-wider text-label-tertiary">
        Gherkin Scenarios ({scenarios.filter((s) => s.is_verified).length}/{scenarios.length} verified)
      </div>
      {scenarios.map((s) => (
        <div
          key={s.id}
          className="p-2.5 rounded-xl bg-surface-secondary/50 border border-separator flex items-start justify-between gap-2"
        >
          <div className="flex items-start gap-2 text-left min-w-0 flex-1">
            <button
              type="button"
              onClick={() => void handleToggle(s.id)}
              aria-label={s.is_verified ? 'Mark scenario unverified' : 'Mark scenario verified'}
              className="shrink-0 mt-0.5 cursor-pointer"
            >
              {s.is_verified ? (
                <CheckSquare className="w-4 h-4 text-sys-green" />
              ) : (
                <Square className="w-4 h-4 text-label-tertiary hover:text-label-primary transition-colors" />
              )}
            </button>
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => void handleToggle(s.id)}
                className="text-left text-[12.5px] font-medium text-label-primary hover:text-sys-blue transition-colors cursor-pointer"
              >
                {s.scenario}
              </button>
              {s.content &&
                (hasHtmlMarkup(s.content) ? (
                  <RichHtmlContent html={s.content} gherkin className="mt-1" />
                ) : (
                  <pre className="text-[11px] font-mono-code text-label-secondary whitespace-pre-wrap mt-1">
                    {s.content}
                  </pre>
                ))}
            </div>
          </div>
          <button
            type="button"
            title="Unlink scenario"
            onClick={() => void handleUnlink(s.gherkin_id, s.scenario)}
            className="p-1 rounded-md text-label-tertiary hover:text-sys-red hover:bg-sys-red/10 cursor-pointer shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
