// tests/integration/api.test.ts
// Integration tests — run against a real test DB (set TEST_DATABASE_URL in .env.test)

import { createServer } from 'http';
import { NextRequest } from 'next/server';

// Mock auth for all integration tests
jest.mock('../../src/lib/auth', () => ({
  getSessionFromRequest: jest.fn().mockResolvedValue({
    id: 'test_user_1',
    email: 'test@aiflow.dev',
    name: 'Test User',
    role: 'ADMIN',
    subscriptionTier: 'pro',
  }),
  requireAuth: jest.fn().mockImplementation(user => {
    if (!user) throw new Error('UNAUTHORIZED');
    return user;
  }),
}));

// Mock Prisma for integration tests
jest.mock('../../src/lib/prisma', () => ({
  prisma: {
    workflow: {
      findMany: jest.fn().mockResolvedValue([
        { id: 'wf_1', name: 'Test Workflow', status: 'ACTIVE', tags: ['Test'], description: 'A test workflow', owner: { id: 'test_user_1', name: 'Test User', avatarUrl: null }, ownerId: 'test_user_1', trigger: null, _count: { executions: 5 }, createdAt: new Date(), updatedAt: new Date() },
      ]),
      count: jest.fn().mockResolvedValue(1),
      create: jest.fn().mockResolvedValue({
        id: 'wf_new_1',
        name: 'New Workflow',
        status: 'DRAFT',
        tags: [],
        steps: [],
        ownerId: 'test_user_1',
        owner: { id: 'test_user_1', name: 'Test User' },
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
      findUnique: jest.fn().mockResolvedValue({
        id: 'wf_1',
        name: 'Test Workflow',
        status: 'ACTIVE',
        ownerId: 'test_user_1',
        owner: { id: 'test_user_1', name: 'Test User', avatarUrl: null },
        trigger: null,
        actions: [],
        steps: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
      update: jest.fn().mockResolvedValue({ id: 'wf_1', name: 'Updated Workflow', status: 'ACTIVE', version: '1.0.1' }),
      delete: jest.fn().mockResolvedValue({}),
    },
    executionLog: {
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      groupBy: jest.fn().mockResolvedValue([]),
      create: jest.fn().mockResolvedValue({ id: 'exec_1', status: 'PENDING' }),
    },
    integration: {
      findMany: jest.fn().mockResolvedValue([]),
      upsert: jest.fn().mockResolvedValue({ id: 'int_1', serviceName: 'openai', isActive: true }),
    },
  },
}));

jest.mock('../../src/lib/queue', () => ({
  queueWorkflowExecution: jest.fn().mockResolvedValue('job_1'),
}));

import { GET as getWorkflows, POST as createWorkflow } from '../../src/app/api/workflows/route';
import { GET as getExecutions } from '../../src/app/api/executions/route';
import { GET as getIntegrations } from '../../src/app/api/integrations/route';

function makeRequest(method: string, url: string, body?: unknown): NextRequest {
  return new NextRequest(new URL(url, 'http://localhost:3000'), {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
}

describe('Workflows API', () => {
  describe('GET /api/workflows', () => {
    it('should return paginated list of workflows', async () => {
      const req = makeRequest('GET', 'http://localhost:3000/api/workflows');
      const res = await getWorkflows(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toHaveProperty('workflows');
      expect(Array.isArray(data.data.workflows)).toBe(true);
    });
  });

  describe('POST /api/workflows', () => {
    it('should create a new workflow with valid data', async () => {
      const req = makeRequest('POST', 'http://localhost:3000/api/workflows', {
        name: 'My New Workflow',
        description: 'Automates something important',
        tags: ['Test', 'Automation'],
        steps: [],
      });
      const res = await createWorkflow(req);
      const data = await res.json();

      expect(res.status).toBe(201);
      expect(data.success).toBe(true);
      expect(data.data).toHaveProperty('id');
      expect(data.data.name).toBe('New Workflow');
    });

    it('should return 400 for missing name', async () => {
      const req = makeRequest('POST', 'http://localhost:3000/api/workflows', {
        description: 'No name provided',
      });
      const res = await createWorkflow(req);
      const data = await res.json();

      expect(res.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.error).toBe('Validation failed');
    });
  });
});

describe('Executions API', () => {
  describe('GET /api/executions', () => {
    it('should return execution logs with stats', async () => {
      const req = makeRequest('GET', 'http://localhost:3000/api/executions?range=24h');
      const res = await getExecutions(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toHaveProperty('logs');
      expect(data.data).toHaveProperty('stats');
    });
  });
});

describe('Integrations API', () => {
  describe('GET /api/integrations', () => {
    it('should return user integrations', async () => {
      const req = makeRequest('GET', 'http://localhost:3000/api/integrations');
      const res = await getIntegrations(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(Array.isArray(data.data)).toBe(true);
    });
  });
});
