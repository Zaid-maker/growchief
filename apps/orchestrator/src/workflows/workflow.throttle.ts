import {
  proxyActivities,
  setHandler,
  sleep,
  condition,
  getExternalWorkflowHandle,
  continueAsNew,
} from '@temporalio/workflow';
import type { AccountsStepActivity } from '@growchief/orchestrator/activities/accounts.step.activity';
import { cancelAll } from '@growchief/orchestrator/signals/cancel.all.signal';
import { Mutex } from 'async-mutex';
import { enqueue } from '@growchief/orchestrator/signals/enqueue.signal';
import {
  removeNodesFromQueueByNodeIdSignal,
  removeNodesFromQueueByWorkflowIdSignal,
} from '@growchief/orchestrator/signals/remove.nodes.from.queue.signal';
import { botStatus } from '@growchief/orchestrator/signals/bot.active.signal';
import { WorkflowInformationActivity } from '@growchief/orchestrator/activities/workflow.information.activity';
import { stepCompleted } from '@growchief/orchestrator/signals/step.completed.signal';
import { awaitedTryCatch } from '@growchief/shared-both/utils/awaited.try.catch';

const GAP_MS = 20 * 60_000;
const PROGRESS_DEADLINE = 30 * 60 * 1000;

export type Work = {
  workflowInternalId: string;
  workflowId: string;
  date: number;
  payload: any;
  url: string;
  priority: number;
  stepId: string;
  nodeId: string;
  functionName: string;
  leadId: string;
  orgId: string;
  botId: string;
  totalRepeat: number;
};

const { saveActivity } = proxyActivities<WorkflowInformationActivity>({
  startToCloseTimeout: '2 minutes',
  retry: {
    maximumAttempts: 3,
  },
});

const { getBot } = proxyActivities<WorkflowInformationActivity>({
  startToCloseTimeout: PROGRESS_DEADLINE,
});

const { progress } = proxyActivities<AccountsStepActivity>({
  startToCloseTimeout: '30 minutes',
  retry: {
    maximumAttempts: 3,
    maximumInterval: GAP_MS,
  },
});

const sortFunction = (a: any, b: any) => {
  if (a.priority !== b.priority) {
    return a.priority - b.priority;
  }
  return a.date - b.date;
};

export async function userWorkflowThrottler({
  nextAllowedAt = 0,
}: {
  nextAllowedAt?: number;
}) {
  const q: Work[] = [];
  let currentNextAllowedAt = nextAllowedAt;
  const lock = new Mutex();
  let active = true;
  let logged = true;

  setHandler(botStatus, async (w) => {
    active = w;
  });

  setHandler(enqueue, async (w) => {
    await lock.runExclusive(async () => {
      q.push(w);
      q.sort(sortFunction);
    });
  });

  setHandler(removeNodesFromQueueByNodeIdSignal, async (w) => {
    await lock.runExclusive(async () => {
      const indexes = q.reduce((acc, item, index) => {
        if (item.nodeId === w) {
          acc.push(index);
        }
        return acc;
      }, [] as number[]);

      for (const index of indexes.reverse()) {
        q.splice(index, 1);
      }
    });
  });

  setHandler(removeNodesFromQueueByWorkflowIdSignal, async (w) => {
    await lock.runExclusive(async () => {
      const indexes = q.reduce((acc, item, index) => {
        if (item.workflowId === w) {
          acc.push(index);
        }
        return acc;
      }, [] as number[]);

      for (const index of indexes.reverse()) {
        q.splice(index, 1);
      }
    });
  });

  while (true) {
    await condition(() => q.length > 0);

    const job = { ...q[0] };

    // Enforce the gap BEFORE work, creating a durable TimerStarted
    const now = Date.now(); // deterministic in workflows
    if (now < currentNextAllowedAt) {
      await sleep(currentNextAllowedAt - now);
    }

    const botModel = await awaitedTryCatch(() => getBot(job.botId));

    if (!botModel) {
      await getExternalWorkflowHandle(job.workflowInternalId).signal(cancelAll);
    }

    logged = botModel?.logged || false;

    await condition(() => active && logged);

    const progressValue = await awaitedTryCatch(() =>
      progress({
        platform: botModel?.platform!,
        url: job.url,
        settings: job?.payload?.settings || {},
        organizationId: botModel?.organizationId!,
        botId: botModel?.id!,
        functionName: job.functionName,
        deadLine: PROGRESS_DEADLINE,
        leadId: job.leadId,
        proxyId: botModel?.proxyId || '',
      }),
    );

    const { shouldContinue, delay, repeatJob } = progressValue || {
      shouldContinue: false,
      delay: 0,
      repeatJob: false,
      loggedOut: false,
    };

    currentNextAllowedAt = Date.now() + GAP_MS;

    q.splice(0, 1);

    if (!shouldContinue || (repeatJob && job.totalRepeat >= 3 && !delay)) {
      await getExternalWorkflowHandle(job.workflowInternalId).signal(cancelAll);
    }

    if (repeatJob && (job.totalRepeat < 3 || !delay)) {
      // Create a new reference with incremented totalRepeat and current date
      const repeatedJob: Work = {
        ...job,
        totalRepeat: job.totalRepeat + 1,
        date: Date.now(),
      };

      // Add the repeated job and re-sort the queue like in enqueue handler
      await lock.runExclusive(async () => {
        q.push(repeatedJob);
        q.sort(sortFunction);
      });
    }

    // sometimes social media can lock you out, in that case we should postpone the job
    if (delay) {
      await sleep(delay);
    }

    // Notify the campaign that this work item is complete
    if (!repeatJob) {
      try {
        await saveActivity(
          job.leadId,
          job.orgId,
          job.functionName,
          job.botId,
          job.stepId,
          job.workflowId,
        );
      } catch (error) {}
      try {
        await getExternalWorkflowHandle(job.workflowInternalId).signal(
          stepCompleted,
          job.stepId,
        );
      } catch (error) {}
    }

    // Continue as new when queue is empty to prevent history buildup
    if (q.length === 0) {
      await continueAsNew({
        nextAllowedAt: currentNextAllowedAt,
      });
    }
  }
}
