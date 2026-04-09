// tests/unit/executor.test.ts
import { executeWorkflow } from '../../src/lib/engine/executor';

// Mock Prisma
const mockWorkflow = {
  id: 'wf_test_1',
  name: 'Test Workflow',
  status: 'ACTIVE',
  steps: [
    { id: 'step_1', type: 'CALL_API', name: 'API Call Step', order: 0, config: { url: 'https://httpbin.org/post', method: 'POST' } },
  ],
  actions: [],
};

jest.mock('../../src/lib/prisma', () => ({
  prisma: {
    workflow: {
      findUnique: jest.fn().mockResolvedValue(mockWorkflow),
    },
    executionLog: {
      update: jest.fn().mockResolvedValue({}),
    },
  },
}));

// Mock fetch for CALL_API handler
global.fetch = jest.fn().mockResolvedValue({
  ok: true,
  status: 200,
  json: async () => ({ success: true, data: 'test response' }),
}) as jest.Mock;

describe('Workflow Execution Engine', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('executeWorkflow()', () => {
    it('should execute a workflow and return SUCCESS status', async () => {
      const result = await executeWorkflow('wf_test_1', 'exec_test_1', { email: 'test@example.com' });
      expect(result.status).toBe('SUCCESS');
      expect(result.durationMs).toBeGreaterThan(0);
      expect(Array.isArray(result.stepTrace)).toBe(true);
    });

    it('should return FAILED if workflow not found', async () => {
      const { prisma } = require('../../src/lib/prisma');
      prisma.workflow.findUnique.mockResolvedValueOnce(null);

      const result = await executeWorkflow('nonexistent', 'exec_test_2', {});
      expect(result.status).toBe('FAILED');
      expect(result.errorMessage).toContain('not found');
    });

    it('should record step-level trace for each step', async () => {
      const result = await executeWorkflow('wf_test_1', 'exec_test_3', { input: 'data' });
      expect(result.stepTrace.length).toBeGreaterThan(0);
      expect(result.stepTrace[0]).toHaveProperty('stepId');
      expect(result.stepTrace[0]).toHaveProperty('status');
      expect(result.stepTrace[0]).toHaveProperty('durationMs');
    });

    it('should handle step failures gracefully and return FAILED status', async () => {
      (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Connection refused'));

      const result = await executeWorkflow('wf_test_1', 'exec_test_4', {});
      expect(result.status).toBe('FAILED');
      expect(result.errorMessage).toBeTruthy();
    });

    it('should interpolate {{variables}} in step config from input data', async () => {
      const wfWithTemplate = {
        ...mockWorkflow,
        steps: [{ id: 'step_1', type: 'CALL_API', name: 'API Call', order: 0, config: { url: 'https://api.example.com/users/{{userId}}', method: 'GET' } }],
      };
      const { prisma } = require('../../src/lib/prisma');
      prisma.workflow.findUnique.mockResolvedValueOnce(wfWithTemplate);

      await executeWorkflow('wf_test_1', 'exec_test_5', { userId: 'user_123' });

      // Verify fetch was called with interpolated URL
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('user_123'),
        expect.any(Object)
      );
    });
  });
});
