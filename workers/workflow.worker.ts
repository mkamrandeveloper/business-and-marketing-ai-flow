// workers/workflow.worker.ts
import { Worker, Job } from 'bullmq';
import { redisConnection, QUEUE_NAMES, WorkflowExecutionJob } from '../src/lib/queue';
import { executeWorkflow } from '../src/lib/engine/executor';

console.log('🚀 AIFlow Workflow Worker starting...');

const worker = new Worker<WorkflowExecutionJob>(
  QUEUE_NAMES.WORKFLOW_EXECUTION,
  async (job: Job<WorkflowExecutionJob>) => {
    const { workflowId, executionId, inputData, triggeredBy } = job.data;
    console.log(`[Worker] Processing execution ${executionId} for workflow ${workflowId} (triggered by: ${triggeredBy})`);

    const result = await executeWorkflow(workflowId, executionId, inputData);

    console.log(`[Worker] Execution ${executionId} completed: ${result.status} in ${result.durationMs}ms`);
    return result;
  },
  {
    connection: redisConnection,
    concurrency: 5,
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 500 },
  }
);

worker.on('completed', (job) => {
  console.log(`✅ Job ${job.id} completed`);
});

worker.on('failed', (job, err) => {
  console.error(`❌ Job ${job?.id} failed: ${err.message}`);
});

worker.on('error', (err) => {
  console.error('Worker error:', err);
});

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, closing worker gracefully...');
  await worker.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  await worker.close();
  process.exit(0);
});

export default worker;
