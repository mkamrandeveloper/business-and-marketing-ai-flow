// src/lib/engine/handlers/call-api.ts
import type { StepResult } from '@/types/workflow';
import type { ExecutionContext } from '../executor';

export async function handleCallApi(
  config: Record<string, unknown>,
  _context: ExecutionContext
): Promise<StepResult> {
  const { url, method = 'POST', headers = {}, payload, timeout = 10000 } = config as {
    url: string; method?: string; headers?: Record<string, string>;
    payload?: Record<string, unknown>; timeout?: number;
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
      body: payload ? JSON.stringify(payload) : undefined,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const responseData = await response.json().catch(() => ({ raw: response.statusText }));
    return {
      status: 'SUCCESS',
      output: { status: response.status, data: responseData },
    };
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}
