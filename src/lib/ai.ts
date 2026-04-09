// src/lib/ai.ts
// Provider-agnostic AI abstraction layer.
// Swap OpenAI for Anthropic or any other provider by changing this file only.

import OpenAI from 'openai';

export type AIModel = 'gpt-4-turbo' | 'gpt-4o' | 'gpt-3.5-turbo';

export interface AIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AICompletionOptions {
  model?: AIModel;
  temperature?: number;
  maxTokens?: number;
  responseFormat?: 'text' | 'json';
}

export interface AICompletionResult {
  content: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  model: string;
}

export interface LeadClassification {
  tier: 'HOT' | 'WARM' | 'COLD';
  confidence: number;
  reasoning: string;
  suggestedAction: string;
}

export interface WorkflowRouting {
  path: string;
  confidence: number;
  reasoning: string;
}

export interface GeneratedMessage {
  subject?: string;
  body: string;
  tone: string;
}

export interface LogSummary {
  summary: string;
  keyIssues: string[];
  successRate: number;
  recommendation: string;
}

// Initialize client — swap this constructor to change AI providers
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

/**
 * Core completion function. All AI calls route through here.
 * To swap providers (e.g. Anthropic), change only this function.
 */
export async function complete(
  messages: AIMessage[],
  options: AICompletionOptions = {}
): Promise<AICompletionResult> {
  const {
    model = 'gpt-4-turbo',
    temperature = 0.3,
    maxTokens = 1000,
    responseFormat = 'text',
  } = options;

  const response = await openai.chat.completions.create({
    model,
    messages,
    temperature,
    max_tokens: maxTokens,
    response_format: responseFormat === 'json' ? { type: 'json_object' } : undefined,
  });

  const choice = response.choices[0];
  return {
    content: choice.message.content ?? '',
    usage: {
      promptTokens: response.usage?.prompt_tokens ?? 0,
      completionTokens: response.usage?.completion_tokens ?? 0,
      totalTokens: response.usage?.total_tokens ?? 0,
    },
    model: response.model,
  };
}

/**
 * Classify a lead as HOT / WARM / COLD based on input data.
 */
export async function classifyLead(leadData: Record<string, unknown>): Promise<LeadClassification> {
  const result = await complete(
    [
      {
        role: 'system',
        content: `You are a lead qualification expert. Classify the lead as HOT (ready to buy), WARM (interested but needs nurturing), or COLD (not ready). Respond in JSON format.`,
      },
      {
        role: 'user',
        content: `Classify this lead: ${JSON.stringify(leadData)}`,
      },
    ],
    { responseFormat: 'json', temperature: 0.2 }
  );

  const parsed = JSON.parse(result.content) as LeadClassification;
  return parsed;
}

/**
 * Determine which workflow branch to follow based on input data and conditions.
 */
export async function routeWorkflow(
  inputData: Record<string, unknown>,
  branches: { path: string; condition: string }[]
): Promise<WorkflowRouting> {
  const result = await complete(
    [
      {
        role: 'system',
        content: `You are a workflow routing engine. Given input data and available branches, decide which branch to follow. Respond in JSON with: { path, confidence, reasoning }`,
      },
      {
        role: 'user',
        content: `Input: ${JSON.stringify(inputData)}\nBranches: ${JSON.stringify(branches)}`,
      },
    ],
    { responseFormat: 'json', temperature: 0.1 }
  );

  return JSON.parse(result.content) as WorkflowRouting;
}

/**
 * Generate a personalized email or notification message.
 */
export async function generateMessage(
  recipientContext: Record<string, unknown>,
  messageType: 'welcome' | 'nurture' | 'followup' | 'notification',
  extraInstructions?: string
): Promise<GeneratedMessage> {
  const result = await complete(
    [
      {
        role: 'system',
        content: `You are an expert copywriter. Generate a personalized ${messageType} message. Keep it concise, human, and actionable. Respond in JSON with: { subject, body, tone }`,
      },
      {
        role: 'user',
        content: `Recipient context: ${JSON.stringify(recipientContext)}${extraInstructions ? `\nAdditional instructions: ${extraInstructions}` : ''}`,
      },
    ],
    { responseFormat: 'json', temperature: 0.7, maxTokens: 600 }
  );

  return JSON.parse(result.content) as GeneratedMessage;
}

/**
 * Summarize execution logs in plain English for dashboard display.
 */
export async function summarizeLogs(
  logs: Array<{ status: string; workflowName: string; errorMessage?: string | null; durationMs?: number | null }>
): Promise<LogSummary> {
  const successCount = logs.filter((l) => l.status === 'SUCCESS').length;
  const failCount = logs.filter((l) => l.status === 'FAILED').length;

  const result = await complete(
    [
      {
        role: 'system',
        content: `You are a DevOps monitoring assistant. Summarize workflow execution logs in plain English for a business dashboard. Be concise and actionable. Respond in JSON with: { summary, keyIssues, successRate, recommendation }`,
      },
      {
        role: 'user',
        content: `Logs summary: ${successCount} successes, ${failCount} failures out of ${logs.length} total. Errors: ${JSON.stringify(logs.filter((l) => l.status === 'FAILED').map((l) => l.errorMessage))}`,
      },
    ],
    { responseFormat: 'json', temperature: 0.4 }
  );

  return JSON.parse(result.content) as LogSummary;
}

/**
 * Assign an account manager based on customer profile.
 */
export async function assignAccountManager(
  customerProfile: Record<string, unknown>,
  capacityList: Array<{ managerId: string; name: string; currentLoad: number; specialties: string[] }>
): Promise<{ managerId: string; priority: number; reasoning: string; estimatedOnboarding: string }> {
  const result = await complete(
    [
      {
        role: 'system',
        content: `You are an account assignment AI. Match customers to the best available account manager based on profile and capacity. Respond in JSON with: { managerId, priority (1-5), reasoning, estimatedOnboarding (ISO date) }`,
      },
      {
        role: 'user',
        content: `Customer: ${JSON.stringify(customerProfile)}\nAvailable managers: ${JSON.stringify(capacityList)}`,
      },
    ],
    { responseFormat: 'json', temperature: 0.2 }
  );

  return JSON.parse(result.content);
}
