// src/app/api/ai/classify/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionFromRequest, requireAuth } from '@/lib/auth';
import { classifyLead } from '@/lib/ai';

const schema = z.object({ leadData: z.record(z.unknown()) });

export async function POST(req: NextRequest) {
  try {
    requireAuth(await getSessionFromRequest(req));
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ success: false, error: 'Validation failed' }, { status: 400 });
    const result = await classifyLead(parsed.data.leadData);
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    if (msg === 'UNAUTHORIZED') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
