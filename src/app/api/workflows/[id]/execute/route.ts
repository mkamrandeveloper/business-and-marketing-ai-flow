// src/app/api/workflows/[id]/execute/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, requireAuth } from '@/lib/auth';
import { queueWorkflowExecution } from '@/lib/queue';
import { ExecutionStatus } from '@prisma/client';

const executeSchema = z.object({
  inputData: z.record(z.unknown()).default({}),
});

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = requireAuth(await getSessionFromRequest(req));
    const body = await req.json();
    const parsed = executeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Validation failed' }, { status: 400 });
    }

    const workflow = await prisma.workflow.findUnique({ where: { id: params.id } });
    if (!workflow) return NextResponse.json({ success: false, error: 'Workflow not found' }, { status: 404 });
    if (workflow.status === 'INACTIVE') return NextResponse.json({ success: false, error: 'Workflow is disabled' }, { status: 400 });

    // Create execution log entry
    const execution = await prisma.executionLog.create({
      data: {
        workflowId: params.id,
        status: ExecutionStatus.PENDING,
        inputData: parsed.data.inputData,
        stepTrace: [],
        triggeredBy: `manual:${user.id}`,
      },
    });

    // Queue for async execution
    await queueWorkflowExecution({
      workflowId: params.id,
      executionId: execution.id,
      inputData: parsed.data.inputData,
      triggeredBy: `manual:${user.id}`,
    });

    return NextResponse.json({
      success: true,
      data: { executionId: execution.id, status: 'PENDING', message: 'Workflow queued for execution' },
    }, { status: 202 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    if (msg === 'UNAUTHORIZED') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
