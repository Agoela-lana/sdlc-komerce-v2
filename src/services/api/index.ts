export { authApi } from './auth.api';
export { kpiApi } from './kpi.api';
export { performanceApi } from './performance.api';
export type { PerformanceListParams, PerformanceTasksParams } from './performance.api';
export { productApi, userApi, roleApi } from './workspace.api';
export { taskCoreApi } from './task.api';
export { taskSubtasksApi } from './taskSubtasks.api';
export { taskRelationsApi } from './taskRelations.api';
export { tagApi } from './tag.api';
export { bugApi } from './bug.api';
export { testCaseApi } from './testCase.api';
export type { CreateTestCasePayload, TestCaseResultEntry } from './testCase.api';
export { qaApi } from './qa.api';
export { internalSprintApi } from './internalSprint.api';
export { clickupSprintApi } from './clickupSprint.api';
export { roadmapApi } from './roadmap.api';
export { prdApi } from './prd.api';
export { deploymentApi } from './deployment.api';
export { incidentApi } from './incident.api';
export { ticketApi } from './ticket.api';
export { dailyLogApi } from './dailyLog.api';
export { inboxApi } from './inbox.api';
export { uploadApi, validateUploadFile } from './upload.api';
export type { UploadFolder } from './upload.api';
export { notificationApi } from './notification.api';
export { gitlabApi } from './gitlab.api';
export type { GitlabSummaryResponse } from './gitlab.api';
export { clickupApi } from './clickup.api';
export type { ClickUpRemoteTask, ImportClickUpPayload } from './clickup.api';
export { calendarApi } from './calendar.api';
export type { CalendarEventPayload } from './calendar.api';
export { mongologApi } from './mongolog.api';
export { xenditApi } from './xendit.api';
export type { XenditListParams, XenditQrListParams } from './xendit.api';
export { monitApi } from './monit.api';
export type { MonitCardsParams, MonitTransactionsParams } from './monit.api';
export { marketingApi } from './marketing.api';

import { taskCoreApi } from './task.api';
import { taskSubtasksApi } from './taskSubtasks.api';
import { taskRelationsApi } from './taskRelations.api';
import { tagApi } from './tag.api';
import { bugApi } from './bug.api';
import { testCaseApi } from './testCase.api';
import { internalSprintApi } from './internalSprint.api';
import { clickupSprintApi } from './clickupSprint.api';
import { mongologApi } from './mongolog.api';
import { xenditApi } from './xendit.api';
import { monitApi } from './monit.api';

export const taskApi = {
  ...taskCoreApi,
  ...taskSubtasksApi,
  ...taskRelationsApi,
  ...tagApi,
  ...bugApi,
  ...testCaseApi,
};

export const sprintApi = {
  ...internalSprintApi,
  ...clickupSprintApi,
};

export const opsApi = {
  mongoCollections: mongologApi.collections,
  mongoLogs: mongologApi.logs,
  xenditInvoices: (search?: string, signal?: AbortSignal) =>
    xenditApi.invoices(search ? { search } : undefined, signal),
  monitTransactions: (signal?: AbortSignal) => monitApi.transactions(undefined, signal),
};
