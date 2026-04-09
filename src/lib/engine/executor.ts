// src/lib/engine/executor.ts
// Extensible workflow execution engine.
// To add a new action type: create a new handler in ./handlers/ and register it in actionHandlers.

import { prisma } from '../prisma';
import { ExecutionStatus } from '@prisma/client';
import type { StepResult, WorkflowStep } from '@/types/workflow';

// Import all action handlers
import { handleSendEmail } from './handlers/send-email';
import { handleUpdateDb } from './handlers/update-db';
import { handleCallApi } from './handlers/call-api';
import { handleSendNotification } from './handlers/send-notification';
import { handleAiDecision } from './handlers/ai-decision';

// Handler registry — add new action types here without touching engine logic
const actionHandlers: Record<string, (config: Record<string, unknown>, context: ExecutionContext) => Promise<StepResult>> = {
  SEND_EMAIL: handleSendEmail,
  UPDATE_DB: handleUpdateDb,
  CALL_API: handleCallApi,
  SEND_NOTIFICATION: handleSendNotification,
  AI_DECISION: handleAiDecision,
};

export interface ExecutionContext {
  workflowId: string;
  executionId: string;
  inputData: Record<string, unknown>;
  stepOutputs: Record<string, unknown>; // Accumulated outputs from previous steps
  userId?: string;
}

export interface ExecutionResult {
  status: ExecutionStatus;
  stepTrace: StepResult[];
  outputData: Record<string, unknown>;
  errorMessage?: string;
  durationMs: number;
}

/**
 * Execute a workflow by running all its steps sequentially.
 * Logs progress to the database at each step.
 */
export async function executeWorkflow(
  workflowId: string,
  executionId: string,
  inputData: Record<string, unknown>
): Promise<ExecutionResult> {
  const startTime = Date.now();

  // Update execution status to RUNNING
  await prisma.executionLog.update({
    where: { id: executionId },
    data: { status: ExecutionStatus.RUNNING },
  });

  try {
    const workflow = await prisma.workflow.findUnique({
      where: { id: workflowId },
      include: { actions: { orderBy: { order: 'asc' } } },
    });

    if (!workflow) {
      throw new Error(`Workflow ${workflowId} not found`);
    }

    const steps = workflow.steps as WorkflowStep[];
    const context: ExecutionContext = {
      workflowId,
      executionId,
      inputData,
      stepOutputs: {},
    };

    const stepTrace: StepResult[] = [];
    let finalStatus: ExecutionStatus = ExecutionStatus.SUCCESS;

    // Execute each step sequentially
    for (const step of steps) {
      const stepStart = Date.now();

      // Add delay if configured
      if (step.delayMs && step.delayMs > 0) {
        await delay(step.delayMs);
      }

      try {
        const handler = actionHandlers[step.type];
        if (!handler) {
          throw new Error(`Unknown action type: ${step.type}`);
        }

        const stepConfig = (step.config as Record<string, unknown>) || {};
        // Interpolate context variables into config
        const resolvedConfig = interpolateConfig(stepConfig, context);

        const result = await handler(resolvedConfig, context);
        result.stepId = step.id;
        result.stepName = step.name;
        result.durationMs = Date.now() - stepStart;

        stepTrace.push(result);
        context.stepOutputs[step.id] = result.output;

        if (result.status === 'FAILED') {
          finalStatus = ExecutionStatus.FAILED;
          const errMsg = `Step "${step.name}" failed: ${result.error}`;
          await updateExecutionLog(executionId, {
            status: ExecutionStatus.FAILED,
            stepTrace,
            errorMessage: errMsg,
            durationMs: Date.now() - startTime,
          });
          return {
            status: ExecutionStatus.FAILED,
            stepTrace,
            outputData: context.stepOutputs,
            errorMessage: errMsg,
            durationMs: Date.now() - startTime,
          };
        }

        if (result.status === 'WARNING') {
          finalStatus = ExecutionStatus.WARNING;
        }

        // Check for AI-driven branch routing
        if (step.type === 'AI_DECISION' && result.output?.routing) {
          const routing = result.output.routing as { skipToStep?: string };
          if (routing.skipToStep) {
            // Skip to designated step (branching logic)
            break;
          }
        }
      } catch (stepError) {
        const errMsg = stepError instanceof Error ? stepError.message : String(stepError);
        stepTrace.push({
          stepId: step.id,
          stepName: step.name,
          status: 'FAILED',
          durationMs: Date.now() - stepStart,
          error: errMsg,
        });

        await updateExecutionLog(executionId, {
          status: ExecutionStatus.FAILED,
          stepTrace,
          errorMessage: `Step "${step.name}" threw: ${errMsg}`,
          durationMs: Date.now() - startTime,
        });

        return {
          status: ExecutionStatus.FAILED,
          stepTrace,
          outputData: context.stepOutputs,
          errorMessage: errMsg,
          durationMs: Date.now() - startTime,
        };
      }
    }

    const totalDuration = Date.now() - startTime;
    await updateExecutionLog(executionId, {
      status: finalStatus,
      stepTrace,
      outputData: context.stepOutputs,
      durationMs: totalDuration,
    });

    return {
      status: finalStatus,
      stepTrace,
      outputData: context.stepOutputs,
      durationMs: totalDuration,
    };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    const duration = Date.now() - startTime;

    await updateExecutionLog(executionId, {
      status: ExecutionStatus.FAILED,
      stepTrace: [],
      errorMessage: errMsg,
      durationMs: duration,
    });

    return {
      status: ExecutionStatus.FAILED,
      stepTrace: [],
      outputData: {},
      errorMessage: errMsg,
      durationMs: duration,
    };
  }
}

async function updateExecutionLog(
  executionId: string,
  data: {
    status: ExecutionStatus;
    stepTrace: StepResult[];
    outputData?: Record<string, unknown>;
    errorMessage?: string;
    durationMs: number;
  }
): Promise<void> {
  await prisma.executionLog.update({
    where: { id: executionId },
    data: {
      status: data.status,
      completedAt: new Date(),
      durationMs: data.durationMs,
      stepTrace: data.stepTrace as object[],
      outputData: data.outputData,
      errorMessage: data.errorMessage,
    },
  });
}

/**
 * Interpolate {{variable}} placeholders in config with context values.
 */
function interpolateConfig(
  config: Record<string, unknown>,
  context: ExecutionContext
): Record<string, unknown> {
  const flatContext: Record<string, unknown> = {
    ...context.inputData,
    ...Object.entries(context.stepOutputs).reduce((acc, [stepId, output]) => {
      if (typeof output === 'object' && output !== null) {
        Object.entries(output as Record<string, unknown>).forEach(([k, v]) => {
          acc[`${stepId}.${k}`] = v;
        });
      }
      return acc;
    }, {} as Record<string, unknown>),
  };

  function interpolateValue(value: unknown): unknown {
    if (typeof value === 'string') {
      return value.replace(/\{\{([^}]+)\}\}/g, (_, key: string) => {
        const trimmed = key.trim();
        return String(flatContext[trimmed] ?? `{{${trimmed}}}`);
      });
    }
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      return Object.fromEntries(
        Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, interpolateValue(v)])
      );
    }
    return value;
  }

  return interpolateValue(config) as Record<string, unknown>;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
