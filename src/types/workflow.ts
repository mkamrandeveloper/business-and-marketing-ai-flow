// src/types/workflow.ts

export type ActionType =
  | 'WEBHOOK'
  | 'FORM'
  | 'CRON'
  | 'SEND_EMAIL'
  | 'UPDATE_DB'
  | 'CALL_API'
  | 'SEND_NOTIFICATION'
  | 'AI_DECISION';

export type StepStatus = 'SUCCESS' | 'FAILED' | 'WARNING' | 'SKIPPED';

export interface WorkflowStep {
  id: string;
  type: ActionType;
  name: string;
  description?: string;
  order: number;
  delayMs?: number;
  config?: Record<string, unknown>;
  aiConfig?: {
    model: string;
    systemPrompt?: string;
    confidenceThreshold?: number;
    decisionType?: 'classify' | 'route' | 'generate' | 'custom';
    branches?: { path: string; condition: string }[];
  };
  branches?: {
    condition: string;
    nextStepId: string;
  }[];
}

export interface StepResult {
  stepId?: string;
  stepName?: string;
  status: StepStatus;
  durationMs?: number;
  output?: Record<string, unknown>;
  error?: string;
}

export interface WorkflowDefinition {
  id: string;
  name: string;
  description?: string;
  status: 'ACTIVE' | 'INACTIVE' | 'DRAFT' | 'ERROR';
  steps: WorkflowStep[];
  tags: string[];
  version: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExecutionLogEntry {
  id: string;
  workflowId: string;
  workflowName?: string;
  status: 'PENDING' | 'RUNNING' | 'SUCCESS' | 'FAILED' | 'WARNING';
  startedAt: string;
  completedAt?: string;
  durationMs?: number;
  inputData?: Record<string, unknown>;
  outputData?: Record<string, unknown>;
  stepTrace: StepResult[];
  errorMessage?: string;
  triggeredBy: string;
}

export interface TriggerConfig {
  webhookSecret?: string;
  cronExpression?: string;
  formId?: string;
  requiredFields?: string[];
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
