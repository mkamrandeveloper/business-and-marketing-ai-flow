// src/lib/engine/handlers/send-notification.ts
import type { StepResult } from '@/types/workflow';
import type { ExecutionContext } from '../executor';

export async function handleSendNotification(
  config: Record<string, unknown>,
  _context: ExecutionContext
): Promise<StepResult> {
  const { type = 'webhook', webhookUrl, channel, message, template } = config as {
    type?: 'webhook' | 'slack' | 'inapp';
    webhookUrl?: string;
    channel?: string;
    message?: string;
    template?: string;
  };

  const text = message || template || 'AIFlow notification';

  if (type === 'slack' || (webhookUrl && webhookUrl.includes('hooks.slack.com'))) {
    await fetch(webhookUrl!, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, channel }),
    });
  } else if (type === 'webhook' && webhookUrl) {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text, timestamp: new Date().toISOString() }),
    });
  }

  return {
    status: 'SUCCESS',
    output: { sent: true, type, channel, timestamp: new Date().toISOString() },
  };
}
