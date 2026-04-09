// src/app/api/webhooks/trigger/[path]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { queueWorkflowExecution } from '@/lib/queue';
import { verifyWebhookSignature } from '@/lib/crypto';
import { ExecutionStatus } from '@prisma/client';

export async function POST(req: NextRequest, { params }: { params: { path: string } }) {
  try {
    const webhookPath = `/api/webhooks/trigger/${params.path}`;

    const trigger = await prisma.trigger.findFirst({
      where: { webhookPath },
      include: { workflow: true },
    });

    if (!trigger) {
      return NextResponse.json({ success: false, error: 'Webhook not found' }, { status: 404 });
    }

    if (trigger.workflow.status === 'INACTIVE') {
      return NextResponse.json({ success: false, error: 'Workflow is disabled' }, { status: 400 });
    }

    // Verify webhook signature if secret is configured
    const config = trigger.config as { webhookSecret?: string };
    if (config.webhookSecret) {
      const signature = req.headers.get('x-aiflow-signature') || req.headers.get('x-hub-signature-256');
      if (!signature) {
        return NextResponse.json({ success: false, error: 'Missing webhook signature' }, { status: 401 });
      }
      const rawBody = await req.text();
      const cleanSig = signature.replace('sha256=', '');
      if (!verifyWebhookSignature(rawBody, cleanSig, config.webhookSecret)) {
        return NextResponse.json({ success: false, error: 'Invalid webhook signature' }, { status: 401 });
      }
      const inputData = JSON.parse(rawBody);
      return await triggerExecution(trigger.workflowId, inputData);
    }

    const inputData = await req.json().catch(() => ({}));
    return await triggerExecution(trigger.workflowId, inputData);
  } catch (error) {
    console.error('Webhook trigger error:', error);
    return NextResponse.json({ success: false, error: 'Trigger failed' }, { status: 500 });
  }
}

async function triggerExecution(workflowId: string, inputData: Record<string, unknown>) {
  const execution = await prisma.executionLog.create({
    data: {
      workflowId,
      status: ExecutionStatus.PENDING,
      inputData,
      stepTrace: [],
      triggeredBy: 'webhook',
    },
  });

  await queueWorkflowExecution({ workflowId, executionId: execution.id, inputData, triggeredBy: 'webhook' });

  return NextResponse.json({
    success: true,
    data: { executionId: execution.id, status: 'PENDING' },
  }, { status: 202 });
}
