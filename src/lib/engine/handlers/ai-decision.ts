// src/lib/engine/handlers/ai-decision.ts
import { complete, classifyLead, routeWorkflow } from '../../ai';
import type { StepResult } from '@/types/workflow';
import type { ExecutionContext } from '../executor';

export async function handleAiDecision(
  config: Record<string, unknown>,
  context: ExecutionContext
): Promise<StepResult> {
  const {
    decisionType = 'classify',
    model = 'gpt-4-turbo',
    systemPrompt,
    confidenceThreshold = 0.7,
    branches,
  } = config as {
    decisionType?: 'classify' | 'route' | 'generate' | 'custom';
    model?: string;
    systemPrompt?: string;
    confidenceThreshold?: number;
    branches?: { path: string; condition: string }[];
  };

  let output: Record<string, unknown> = {};
  let warning: string | undefined;

  if (decisionType === 'classify') {
    const classification = await classifyLead(context.inputData);
    output = { ...classification, decisionType: 'classify' };

    if (classification.confidence < confidenceThreshold) {
      warning = `Low confidence classification: ${classification.confidence.toFixed(2)} (threshold: ${confidenceThreshold})`;
    }
  } else if (decisionType === 'route' && branches) {
    const routing = await routeWorkflow(context.inputData, branches);
    output = { ...routing, decisionType: 'route', routing: { skipToStep: routing.path } };

    if (routing.confidence < confidenceThreshold) {
      warning = `Low confidence routing: ${routing.confidence.toFixed(2)}`;
    }
  } else if (decisionType === 'custom' && systemPrompt) {
    const result = await complete(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: JSON.stringify(context.inputData) },
      ],
      { model: model as 'gpt-4-turbo', responseFormat: 'json' }
    );
    output = JSON.parse(result.content);
  }

  return {
    status: warning ? 'WARNING' : 'SUCCESS',
    output,
    error: warning,
  };
}
