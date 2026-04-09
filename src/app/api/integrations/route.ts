// src/app/api/integrations/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, requireAuth } from '@/lib/auth';
import { encryptCredentials, decryptCredentials } from '@/lib/crypto';

const createIntegrationSchema = z.object({
  serviceName: z.string().min(1).max(50),
  displayName: z.string().min(1).max(100),
  credentials: z.record(z.unknown()),
});

export async function GET(req: NextRequest) {
  try {
    const user = requireAuth(await getSessionFromRequest(req));
    const integrations = await prisma.integration.findMany({
      where: { ownerId: user.id },
      select: { id: true, serviceName: true, displayName: true, isActive: true, lastSyncedAt: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ success: true, data: integrations });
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
    const parsed = createIntegrationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 });
    }
    const { serviceName, displayName, credentials } = parsed.data;
    const encryptedCreds = encryptCredentials(credentials);
    const integration = await prisma.integration.upsert({
      where: { ownerId_serviceName: { ownerId: user.id, serviceName } },
      create: { serviceName, displayName, encryptedCreds, ownerId: user.id, lastSyncedAt: new Date() },
      update: { encryptedCreds, isActive: true, lastSyncedAt: new Date() },
      select: { id: true, serviceName: true, displayName: true, isActive: true, lastSyncedAt: true },
    });
    return NextResponse.json({ success: true, data: integration }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    if (msg === 'UNAUTHORIZED') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
