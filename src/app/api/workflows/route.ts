// src/app/api/workflows/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, requireAuth } from '@/lib/auth';

const createWorkflowSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  tags: z.array(z.string()).default([]),
  steps: z.array(z.object({
    id: z.string(),
    type: z.string(),
    name: z.string(),
    description: z.string().optional(),
    order: z.number(),
    delayMs: z.number().optional(),
    config: z.record(z.unknown()).optional(),
    aiConfig: z.record(z.unknown()).optional(),
  })).default([]),
});

export async function GET(req: NextRequest) {
  try {
    const user = requireAuth(await getSessionFromRequest(req));
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);

    const where: Record<string, unknown> = {};
    if (user.role !== 'ADMIN') where.ownerId = user.id;
    if (status && status !== 'ALL') where.status = status;
    if (search) where.name = { contains: search, mode: 'insensitive' };

    const [workflows, total] = await Promise.all([
      prisma.workflow.findMany({
        where,
        include: {
          owner: { select: { id: true, name: true, avatarUrl: true } },
          trigger: { select: { type: true, config: true } },
          _count: { select: { executions: true } },
        },
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.workflow.count({ where }),
    ]);

    return NextResponse.json({ success: true, data: { workflows, total, page, limit } });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    if (msg === 'UNAUTHORIZED') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = requireAuth(await getSessionFromRequest(req));
    const body = await req.json();
    const parsed = createWorkflowSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 });
    }
    const workflow = await prisma.workflow.create({
      data: { ...parsed.data, ownerId: user.id, status: 'DRAFT' },
      include: { owner: { select: { id: true, name: true } } },
    });
    return NextResponse.json({ success: true, data: workflow }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    if (msg === 'UNAUTHORIZED') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
