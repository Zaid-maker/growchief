import {
  CancellationScope,
  condition,
  getExternalWorkflowHandle,
  ParentClosePolicy,
  proxyActivities,
  setHandler,
  sleep,
  startChild,
  workflowInfo,
} from '@temporalio/workflow';
import { userWorkflowThrottler } from '@growchief/orchestrator/workflows/workflow.throttle';
import { TypedSearchAttributes } from '@temporalio/common';
import {
  botId as typedBotId,
  organizationId,
} from '@growchief/shared-backend/temporal/temporal.search.attribute';
import type { WorkflowInformationActivity } from '@growchief/orchestrator/activities/workflow.information.activity';
import { enqueue } from '@growchief/orchestrator/signals/enqueue.signal';
import { stepCompleted } from '@growchief/orchestrator/signals/step.completed.signal';
import { cancelAll } from '@growchief/orchestrator/signals/cancel.all.signal';
import { workingHoursUpdated } from '@growchief/orchestrator/signals/working.hours.signal';
import {
  getTimeUntilWorkingHours,
  isWithinWorkingHours,
} from '@growchief/shared-both/utils/time.functions';
import { makeId } from '@growchief/shared-both/utils/make.id';

const { getSteps, getWorkingHours, getTools, saveActivity } =
  proxyActivities<WorkflowInformationActivity>({
    startToCloseTimeout: '2 minute',
  });

export async function workflowBotJobs({
  botId,
  workflowId,
  nodeId,
  url,
  platform,
  leadId,
  orgId,
}: {
  botId: string;
  platform: string;
  workflowId: string;
  nodeId: string;
  leadId: string;
  url: string;
  orgId: string;
}) {
  const { workflowId: workflowIdInternal } = workflowInfo();
  const throttlerId = `user-throttler-${botId}`;

  const steps = await getSteps(workflowId, nodeId);
  if (!steps.length) {
    return;
  }

  const tools = await getTools();

  // Cache working hours to avoid fetching them for every step
  let cachedWorkingHours: {
    workingHours: number[][];
    timezone: number;
  } | null = null;
  let shouldRefetchWorkingHours = true;

  // Track total sleep time due to working hours to subtract from delays
  let totalWorkingHoursSleepTime = 0;
  // Track when we started sleeping for working hours to recalculate if needed
  let workingHoursSleepStartTime = 0;

  // Signal handler for working hours updates
  setHandler(workingHoursUpdated, () => {
    shouldRefetchWorkingHours = true;

    // If we're currently sleeping for working hours, recalculate the sleep time
    if (workingHoursSleepStartTime > 0) {
      // Remove the old sleep time calculation
      const oldSleepTime = Date.now() - workingHoursSleepStartTime;
      totalWorkingHoursSleepTime = Math.max(
        0,
        totalWorkingHoursSleepTime - oldSleepTime,
      );
      // Reset the start time so it can be recalculated with new working hours
      workingHoursSleepStartTime = 0;
    }
  });

  try {
    await startChild(userWorkflowThrottler, {
      args: [{}],
      workflowId: throttlerId,
      taskQueue: 'main',
      parentClosePolicy: ParentClosePolicy.ABANDON,
      cancellationType: 'ABANDON' as const,
      typedSearchAttributes: new TypedSearchAttributes([
        {
          key: typedBotId,
          value: botId,
        },
        {
          key: organizationId,
          value: orgId,
        },
      ]),
    });
  } catch (error) {}

  const throttler = getExternalWorkflowHandle(throttlerId);
  const scope = new CancellationScope({ cancellable: true });

  setHandler(cancelAll, () => {
    scope.cancel();
  });

  await scope.run(async () => {
    const completedSteps = new Set<string>();

    // Set up signal handler for step completion
    setHandler(stepCompleted, (stepId: string) => {
      completedSteps.add(stepId);
    });

    for (const step of steps) {
      const stepId = step.id;

      // Use a while loop to properly handle working hours rechecking for the same step
      while (true) {
        // Fetch working hours if needed (first time or after update signal)
        if (shouldRefetchWorkingHours || !cachedWorkingHours) {
          cachedWorkingHours = await getWorkingHours(botId);
          shouldRefetchWorkingHours = false;
        }

        const { workingHours, timezone } = cachedWorkingHours;

        // Check if we're within working hours before processing any step
        if (!isWithinWorkingHours(workingHours, timezone)) {
          const sleepTime = getTimeUntilWorkingHours(workingHours, timezone);

          // Track the sleep time before we start sleeping
          const sleepStartTime = Date.now();
          workingHoursSleepStartTime = sleepStartTime; // Track for signal handler

          // Use condition-based waiting that can be interrupted by working hours updates
          const sleepEndTime = Date.now() + sleepTime;

          await condition(() => {
            // Wake up if working hours were updated
            if (shouldRefetchWorkingHours) {
              return true;
            }

            // Wake up if sleep time has elapsed
            return Date.now() >= sleepEndTime;
          });

          // Calculate actual sleep time (might be less if interrupted by signal)
          const actualSleepTime = Date.now() - sleepStartTime;

          // If working hours were updated during sleep, the signal handler already adjusted totalWorkingHoursSleepTime
          // Only add the sleep time if working hours weren't updated
          if (!shouldRefetchWorkingHours) {
            totalWorkingHoursSleepTime += actualSleepTime;
          }

          // Reset the sleep start time tracking
          workingHoursSleepStartTime = 0;

          // If working hours were updated during sleep, continue the while loop to recheck this step
          if (shouldRefetchWorkingHours) {
            continue; // This continues the while loop, not the for loop
          }
        }

        // If we reach here, we're within working hours and can proceed with the step
        break; // Exit the while loop and proceed with the step
      }

      if (step.data.identifier === 'delay') {
        // Handle delays within the campaign - subtract any working hours sleep time
        const originalDelayMs = step.data.settings.hours * 60 * 60 * 1000;
        let adjustedDelayMs = originalDelayMs - totalWorkingHoursSleepTime;

        // Ensure delay is never negative
        adjustedDelayMs = Math.max(0, adjustedDelayMs);

        // Subtract the used sleep time from our total (only up to the original delay amount)
        const usedSleepTime = Math.min(
          totalWorkingHoursSleepTime,
          originalDelayMs,
        );
        totalWorkingHoursSleepTime = Math.max(
          0,
          totalWorkingHoursSleepTime - usedSleepTime,
        );

        if (adjustedDelayMs > 0) {
          await sleep(adjustedDelayMs);
        }
        // If adjustedDelayMs is 0, we skip the sleep entirely
      } else {
        const tool = tools
          .find((p) => p.identifier === platform)
          ?.tools.find((p) => p.identifier === step.data.identifier)!;

        // Queue actual LinkedIn actions through the throttler
        await throttler.signal(enqueue, {
          botId,
          orgId,
          workflowInternalId: workflowIdInternal,
          workflowId,
          date: Date.now(),
          payload: step.data,
          functionName: tool.methodName,
          url,
          stepId,
          nodeId,
          priority: tool.priority,
          leadId,
          totalRepeat: 0,
        });

        // Wait for this step to actually complete before proceeding
        await condition(() => completedSteps.has(stepId));
      }
    }

    await saveActivity(
      leadId,
      orgId,
      'completed',
      botId,
      workflowIdInternal,
      workflowId,
    );
  });
}
