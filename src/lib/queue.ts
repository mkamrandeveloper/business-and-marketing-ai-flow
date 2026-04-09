// src/lib/queue.ts
import { Queue, Worker, QueueEvents } from 'bullmq';
import IORedis from 'ioredis';

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

// Shared Redis connection for BullMQ
export const redisConnection = new IORedis(REDIS_URL, {
  maxRetriesPerRequest: null, // Required by BullMQ
  enableReadyCheck: false,
});

export const QUEUE_NAMES = {
  WORKFLOW_EXECUTION: 'workflow-execution',
  CRON_TRIGGERS: 'cron-triggers',
  EMAIL_DELIVERY: 'email-delivery',
  WEBHOOK_DELIVERY: 'webhook-delivery',
} as const;

// Workflow execution queue
export const workflowQueue = new Queue(QUEUE_NAMES.WORKFLOW_EXECUTION, {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 500 },
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  },
});

// Email delivery queue
export const emailQueue = new Queue(QUEUE_NAMES.EMAIL_DELIVERY, {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: { count: 50 },
    removeOnFail: { count: 100 },
    attempts: 5,
    backoff: { type: 'exponential', delay: 3000 },
  },
});

// Webhook delivery queue
export const webhookQueue = new Queue(QUEUE_NAMES.WEBHOOK_DELIVERY, {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: { count: 50 },
    removeOnFail: { count: 200 },
    attempts: 3,
    backoff: { type: 'exponential', delay: 1000 },
  },
});

// Job type definitions
export interface WorkflowExecutionJob {
  workflowId: string;
  executionId: string;
  inputData: Record<string, unknown>;
  triggeredBy: string;
}

export interface EmailJob {
  to: string;
  subject: string;
  html: string;
  text?: string;
  from?: string;
}

export interface WebhookJob {
  url: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  headers?: Record<string, string>;
  payload?: Record<string, unknown>;
  secret?: string;
}

// Queue a workflow execution
export async function queueWorkflowExecution(job: WorkflowExecutionJob): Promise<string> {
  const queueJob = await workflowQueue.add('execute', job, {
    jobId: `exec_${job.executionId}`,
  });
  return queueJob.id!;
}

// Schedule a repeatable cron workflow
export async function scheduleCronWorkflow(
  workflowId: string,
  cronExpression: string
): Promise<void> {
  await workflowQueue.add(
    'execute-cron',
    { workflowId, triggeredBy: 'cron' },
    {
      repeat: { pattern: cronExpression },
      jobId: `cron_${workflowId}`,
    }
  );
}

// Remove a cron schedule
export async function removeCronWorkflow(workflowId: string): Promise<void> {
  const repeatableJobs = await workflowQueue.getRepeatableJobs();
  const job = repeatableJobs.find((j) => j.id === `cron_${workflowId}`);
  if (job) {
    await workflowQueue.removeRepeatableByKey(job.key);
  }
}

export function createQueueEvents(queueName: string): QueueEvents {
  return new QueueEvents(queueName, { connection: redisConnection });
}
