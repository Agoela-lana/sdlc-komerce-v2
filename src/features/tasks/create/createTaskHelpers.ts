import { taskApi } from '@/services/api';
import { emitAppNotification, extractMentionTargets } from '@/lib/notificationSound';
import { serializeMarketingMeta, type MarketingCategorySelection } from '@/lib/marketing';
import type { PrdResponse, TaskResponse, UserResponse } from '@/types';
import type { DraftAcceptanceCriteria, DraftSubtask } from './CreateTaskSections';
import type { DraftComment } from './CreateTaskCommentsPane';

export function buildCreateTaskDescription({
  isMarketingMode,
  baseDesc,
  startDate,
  marketingCategories,
  draftACs,
  newACTitle,
  selectedProductName,
  availablePrds,
}: {
  isMarketingMode: boolean;
  baseDesc: string;
  startDate: string | null;
  marketingCategories: MarketingCategorySelection[];
  draftACs: DraftAcceptanceCriteria[];
  newACTitle: string;
  selectedProductName?: string;
  availablePrds: PrdResponse[];
}) {
  const pendingAcList =
    !isMarketingMode && newACTitle.trim()
      ? [
          ...draftACs,
          { id: Date.now(), feature: newACTitle.trim(), product_name: selectedProductName },
        ]
      : isMarketingMode
        ? []
        : draftACs;
  const validPrdIds = new Set(availablePrds.map((p) => p.id));
  const linkedPrds = pendingAcList.filter((ac) => validPrdIds.has(ac.id));
  const manualAcItems = pendingAcList.filter((ac) => !validPrdIds.has(ac.id));
  const manualAcBlock =
    manualAcItems.length > 0
      ? `## Acceptance Criteria\n${manualAcItems.map((ac) => `- ${ac.feature}`).join('\n')}`
      : '';
  const joinedDesc = [baseDesc.trim(), manualAcBlock].filter(Boolean).join('\n\n');
  const effectiveDesc = isMarketingMode
    ? serializeMarketingMeta(joinedDesc, { startDate, categories: marketingCategories })
    : joinedDesc;
  return { effectiveDesc, linkedPrds };
}

export async function persistCreateTaskFollowups({
  created,
  draftSubtasks,
  draftComments,
  users,
}: {
  created: TaskResponse;
  draftSubtasks: DraftSubtask[];
  draftComments: DraftComment[];
  users: UserResponse[];
}) {
  let failedSubtasks = 0;
  for (const sub of draftSubtasks) {
    try {
      await taskApi.createSubtask(created.id, { title: sub.title, status: 'backlog' });
    } catch {
      failedSubtasks += 1;
    }
  }
  let failedComments = 0;
  for (const cmt of draftComments) {
    try {
      await taskApi.addActivity(created.id, cmt.content);
      const { targets } = extractMentionTargets(cmt.content, users);
      if (targets.length > 0) {
        emitAppNotification({
          kind: 'mention',
          mentionSource: 'task',
          title: `Mention ${targets.map((t) => `@${t}`).join(', ')} di #${created.task_code}`,
          subtitle: `New Task Comment · ${created.product_name || 'SDLC'}`,
          body: cmt.content,
          taskId: created.id,
        });
      }
    } catch {
      failedComments += 1;
    }
  }
  return { failedSubtasks, failedComments };
}
