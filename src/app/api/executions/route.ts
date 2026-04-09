// src/app/api/executions/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, requireAuth } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = requireAuth(await getSessionFromRequest(req));
    const { searchParams } = new URL(req.url);
    const workflowId = searchParams.get('workflowId');
    const status = searchParams.get('status');
    const range = searchParams.get('range') || '24h';
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);

    // Time range filter
    const rangeMap: Record<string, number> = { '24h': 86400000, '7d': 604800000, '30d': 2592000000 };
    const since = new Date(Date.now() - (rangeMap[range] || rangeMap['24h']));

    const workflowFilter: Record<string, unknown> = {};
    if (user.role !== 'ADMIN') workflowFilter.ownerId = user.id;

    const where: Record<string, unknown> = {
      startedAt: { gte: since },
      workflow: workflowFilter,
    };
    if (workflowId) where.workflowId = workflowId;
    if (status && status !== 'ALL') where.status = status;
    if (search) {
      where.OR = [
        { id: { contains: search, mode: 'insensitive' } },
        { workflow: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [logs, total, stats] = await Promise.all([
      prisma.executionLog.findMany({
        where,
        include: { workflow: { select: { id: true, name: true } } },
        orderBy: { startedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.executionLog.count({ where }),
      prisma.executionLog.groupBy({
        by: ['status'],
        where: { startedAt: { gte: since }, workflow: workflowFilter },
        _count: true,
      }),
    ]);

    const statsMap = stats.reduce((acc, s) => ({ ...acc, [s.status]: s._count }), {} as Record<string, number>);

    return NextResponse.json({
      success: true,
      data: { logs, total, page, limit, stats: statsMap },
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    if (msg === 'UNAUTHORIZED') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
