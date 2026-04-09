// src/app/api/workflows/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, requireAuth } from '@/lib/auth';

const updateWorkflowSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'DRAFT', 'ERROR']).optional(),
  tags: z.array(z.string()).optional(),
  steps: z.array(z.record(z.unknown())).optional(),
});

async function getWorkflowOrFail(id: string, userId: string, isAdmin: boolean) {
  const workflow = await prisma.workflow.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, avatarUrl: true } },
      trigger: true,
      actions: { orderBy: { order: 'asc' } },
    },
  });
  if (!workflow) throw new Error('NOT_FOUND');
  if (!isAdmin && workflow.ownerId !== userId) throw new Error('FORBIDDEN');
  return workflow;
}

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = requireAuth(await getSessionFromRequest(req));
    const workflow = await getWorkflowOrFail(params.id, user.id, user.role === 'ADMIN');
    return NextResponse.json({ success: true, data: workflow });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    if (msg === 'UNAUTHORIZED') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (msg === 'NOT_FOUND') return NextResponse.json({ success: false, error: 'Workflow not found' }, { status: 404 });
    if (msg === 'FORBIDDEN') return NextResponse.json({ success: false, error: 'Access denied' }, { status: 403 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = requireAuth(await getSessionFromRequest(req));
    await getWorkflowOrFail(params.id, user.id, user.role === 'ADMIN');
    const body = await req.json();
    const parsed = updateWorkflowSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 });
    }

    // Bump version on step changes
    const current = await prisma.workflow.findUnique({ where: { id: params.id }, select: { version: true } });
    let version = current?.version ?? '1.0.0';
    if (parsed.data.steps) {
      const parts = version.split('.').map(Number);
      parts[2]++;
      version = parts.join('.');
    }

    const workflow = await prisma.workflow.update({
      where: { id: params.id },
      data: { ...parsed.data, version },
    });
    return NextResponse.json({ success: true, data: workflow });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    if (msg === 'UNAUTHORIZED') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (msg === 'NOT_FOUND') return NextResponse.json({ success: false, error: 'Workflow not found' }, { status: 404 });
    if (msg === 'FORBIDDEN') return NextResponse.json({ success: false, error: 'Access denied' }, { status: 403 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = requireAuth(await getSessionFromRequest(req));
    await getWorkflowOrFail(params.id, user.id, user.role === 'ADMIN');
    await prisma.workflow.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true, message: 'Workflow deleted' });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    if (msg === 'UNAUTHORIZED') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (msg === 'NOT_FOUND') return NextResponse.json({ success: false, error: 'Workflow not found' }, { status: 404 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
