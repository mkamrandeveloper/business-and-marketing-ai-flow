// tests/unit/ai.test.ts
import { classifyLead, generateMessage, summarizeLogs } from '../../src/lib/ai';

// Mock OpenAI
jest.mock('openai', () => {
  return {
    __esModule: true,
    default: jest.fn().mockImplementation(() => ({
      chat: {
        completions: {
          create: jest.fn().mockResolvedValue({
            choices: [{ message: { content: JSON.stringify({ tier: 'HOT', confidence: 0.92, reasoning: 'High intent signals', suggestedAction: 'Immediate sales call' }) } }],
            usage: { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 },
            model: 'gpt-4-turbo',
          }),
        },
      },
    })),
  };
});

describe('AI Abstraction Layer', () => {
  beforeAll(() => {
    process.env.OPENAI_API_KEY = 'test-key';
  });

  describe('classifyLead()', () => {
    it('should return a LeadClassification with tier, confidence, reasoning, suggestedAction', async () => {
      const result = await classifyLead({
        email: 'cto@bigcorp.com',
        company: 'BigCorp',
        revenue: '$50M',
        intent: 'purchase',
      });

      expect(result).toHaveProperty('tier');
      expect(['HOT', 'WARM', 'COLD']).toContain(result.tier);
      expect(result).toHaveProperty('confidence');
      expect(typeof result.confidence).toBe('number');
      expect(result).toHaveProperty('reasoning');
      expect(result).toHaveProperty('suggestedAction');
    });

    it('should return HOT for high intent lead data', async () => {
      const result = await classifyLead({ intent: 'purchase', budget: 'confirmed', revenue: '$100M' });
      expect(result.tier).toBe('HOT');
      expect(result.confidence).toBeGreaterThan(0.8);
    });
  });

  describe('generateMessage()', () => {
    beforeEach(() => {
      const openai = require('openai').default;
      openai.mockImplementation(() => ({
        chat: {
          completions: {
            create: jest.fn().mockResolvedValue({
              choices: [{ message: { content: JSON.stringify({ subject: 'Welcome to AIFlow!', body: 'Hi there, welcome aboard!', tone: 'friendly' }) } }],
              usage: { prompt_tokens: 80, completion_tokens: 40, total_tokens: 120 },
              model: 'gpt-4-turbo',
            }),
          },
        },
      }));
    });

    it('should return a GeneratedMessage with subject, body, tone', async () => {
      const result = await generateMessage({ name: 'John', company: 'Acme' }, 'welcome');
      expect(result).toHaveProperty('body');
      expect(result).toHaveProperty('tone');
      expect(typeof result.body).toBe('string');
    });
  });

  describe('summarizeLogs()', () => {
    beforeEach(() => {
      const openai = require('openai').default;
      openai.mockImplementation(() => ({
        chat: {
          completions: {
            create: jest.fn().mockResolvedValue({
              choices: [{ message: { content: JSON.stringify({ summary: '8/10 workflows succeeded', keyIssues: ['API timeout', 'Auth failure'], successRate: 80, recommendation: 'Review API rate limits' }) } }],
              usage: { prompt_tokens: 200, completion_tokens: 100, total_tokens: 300 },
              model: 'gpt-4-turbo',
            }),
          },
        },
      }));
    });

    it('should return a LogSummary with summary, keyIssues, successRate, recommendation', async () => {
      const logs = [
        { status: 'SUCCESS', workflowName: 'Test Workflow', durationMs: 1200 },
        { status: 'FAILED', workflowName: 'Failed Workflow', errorMessage: 'API timeout', durationMs: 5000 },
      ];
      const result = await summarizeLogs(logs);
      expect(result).toHaveProperty('summary');
      expect(result).toHaveProperty('keyIssues');
      expect(Array.isArray(result.keyIssues)).toBe(true);
      expect(result).toHaveProperty('successRate');
      expect(result).toHaveProperty('recommendation');
    });
  });
});
