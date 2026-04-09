// src/app/api/dashboard/stats/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, requireAuth } from '@/lib/auth';
import { summarizeLogs } from '@/lib/ai';

export async function GET(req: NextRequest) {
  try {
    const user = requireAuth(await getSessionFromRequest(req));
    const ownerFilter = user.role !== 'ADMIN' ? { ownerId: user.id } : {};
    const last7d = new Date(Date.now() - 7 * 86400000);
    const prev7d = new Date(Date.now() - 14 * 86400000);

    const [
      totalRuns, prevRuns,
      activeFlows, totalWorkflows,
      currentErrors, prevErrors,
      recentLogs, topFailures,
    ] = await Promise.all([
      prisma.executionLog.count({ where: { startedAt: { gte: last7d }, workflow: ownerFilter } }),
      prisma.executionLog.count({ where: { startedAt: { gte: prev7d, lt: last7d }, workflow: ownerFilter } }),
      prisma.workflow.count({ where: { status: 'ACTIVE', ...ownerFilter } }),
      prisma.workflow.count({ where: ownerFilter }),
      prisma.executionLog.count({ where: { status: 'FAILED', startedAt: { gte: last7d }, workflow: ownerFilter } }),
      prisma.executionLog.count({ where: { status: 'FAILED', startedAt: { gte: prev7d, lt: last7d }, workflow: ownerFilter } }),
      prisma.executionLog.findMany({
        where: { startedAt: { gte: last7d }, workflow: ownerFilter },
        include: { workflow: { select: { name: true } } },
        orderBy: { startedAt: 'desc' },
        take: 5,
      }),
      prisma.executionLog.groupBy({
        by: ['errorMessage'],
        where: { status: 'FAILED', startedAt: { gte: last7d }, workflow: ownerFilter, errorMessage: { not: null } },
        _count: true,
        orderBy: { _count: { errorMessage: 'desc' } },
        take: 5,
      }),
    ]);

    const successCount = await prisma.executionLog.count({
      where: { status: 'SUCCESS', startedAt: { gte: last7d }, workflow: ownerFilter },
    });
    const successRate = totalRuns > 0 ? (successCount / totalRuns) * 100 : 0;
    const prevSuccessCount = await prisma.executionLog.count({
      where: { status: 'SUCCESS', startedAt: { gte: prev7d, lt: last7d }, workflow: ownerFilter },
    });
    const prevSuccessRate = prevRuns > 0 ? (prevSuccessCount / prevRuns) * 100 : 0;

    // Volume by day (last 7 days)
    const volumeByDay = await prisma.$queryRaw<{ day: Date; count: bigint }[]>`
      SELECT DATE_TRUNC('day', "startedAt") as day, COUNT(*) as count
      FROM execution_logs
      WHERE "startedAt" >= ${last7d}
      GROUP BY DATE_TRUNC('day', "startedAt")
      ORDER BY day ASC
    `;

    return NextResponse.json({
      success: true,
      data: {
        stats: {
          totalRuns,
          totalRunsDelta: prevRuns > 0 ? ((totalRuns - prevRuns) / prevRuns) * 100 : 0,
          successRate: parseFloat(successRate.toFixed(1)),
          successRateDelta: parseFloat((successRate - prevSuccessRate).toFixed(1)),
          activeFlows,
          totalWorkflows,
          errors: currentErrors,
          errorsDelta: prevErrors > 0 ? ((currentErrors - prevErrors) / prevErrors) * 100 : 0,
        },
        recentActivity: recentLogs.map(l => ({
          id: l.id,
          status: l.status,
          workflowName: l.workflow.name,
          startedAt: l.startedAt,
          durationMs: l.durationMs,
        })),
        volumeByDay: volumeByDay.map(v => ({ day: v.day, count: Number(v.count) })),
        topFailures: topFailures.slice(0, 5).map(f => ({
          reason: f.errorMessage?.split(':')[0] ?? 'Unknown',
          count: f._count,
        })),
      },
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    if (msg === 'UNAUTHORIZED') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
