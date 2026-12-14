import { useQuery } from '@tanstack/react-query';
import { deploymentApi, gitlabApi } from '@/services/api';
import { queryKeys } from '@/lib/queryKeys';

export function DeploymentStatsBar({ deploymentId }: { deploymentId: number }) {
  const testStats = useQuery({
    queryKey: queryKeys.sprints.testStats('deployments', deploymentId),
    queryFn: ({ signal }) => deploymentApi.testStats(deploymentId, 'staging', signal),
  });
  const bugStats = useQuery({
    queryKey: queryKeys.sprints.bugStats('deployments', deploymentId),
    queryFn: ({ signal }) => deploymentApi.bugStats(deploymentId, signal),
  });
  const gitSummary = useQuery({
    queryKey: queryKeys.deployments.gitlabSummary(deploymentId),
    queryFn: ({ signal }) => gitlabApi.deploymentSummary(deploymentId, signal),
  });

  return (
    <div className="grid grid-cols-3 gap-2.5 text-[12px]">
      <div className="p-2.5 rounded-xl bg-surface-secondary/60 border border-separator">
        <div className="text-label-tertiary text-[11px]">QA Staging Pass</div>
        <div className="font-semibold text-[14px] tabular-nums mt-0.5">
          {testStats.data ? `${testStats.data.passed}/${testStats.data.total}` : '—'}
        </div>
      </div>
      <div className="p-2.5 rounded-xl bg-surface-secondary/60 border border-separator">
        <div className="text-label-tertiary text-[11px]">Open Bugs</div>
        <div className="font-semibold text-[14px] tabular-nums mt-0.5">
          {bugStats.data ? `${bugStats.data.open}/${bugStats.data.total}` : '—'}
        </div>
      </div>
      <div className="p-2.5 rounded-xl bg-surface-secondary/60 border border-separator">
        <div className="text-label-tertiary text-[11px]">GitLab MRs</div>
        <div className="font-semibold text-[14px] tabular-nums mt-0.5">
          {gitSummary.data ? `${gitSummary.data.merged_mrs}/${gitSummary.data.total_mrs}` : '—'}
        </div>
      </div>
    </div>
  );
}
