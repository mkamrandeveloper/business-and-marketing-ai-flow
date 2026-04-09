// src/lib/engine/handlers/update-db.ts
import { prisma } from '../../prisma';
import type { StepResult } from '@/types/workflow';
import type { ExecutionContext } from '../executor';

export async function handleUpdateDb(
  config: Record<string, unknown>,
  _context: ExecutionContext
): Promise<StepResult> {
  const { table, where, data } = config as {
    table: string;
    where: Record<string, unknown>;
    data: Record<string, unknown>;
  };

  // Dynamic Prisma update via table name
  const tableClient = (prisma as Record<string, unknown>)[table] as {
    update: (args: { where: unknown; data: unknown }) => Promise<unknown>;
  } | undefined;

  if (!tableClient) {
    throw new Error(`Unknown table: ${table}`);
  }

  const result = await tableClient.update({ where, data });
  return {
    status: 'SUCCESS',
    output: { updated: true, table, result },
  };
}
