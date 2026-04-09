import { PrismaClient, Role, WorkflowStatus, TriggerType, ActionType, ExecutionStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Clean existing data
  await prisma.executionLog.deleteMany();
  await prisma.action.deleteMany();
  await prisma.trigger.deleteMany();
  await prisma.workflow.deleteMany();
  await prisma.integration.deleteMany();
  await prisma.user.deleteMany();

  // Create test user
  const passwordHash = await bcrypt.hash('Password123!', 12);
  const adminUser = await prisma.user.create({
    data: {
      email: 'alex@aiflow.dev',
      name: 'Alex Rivera',
      passwordHash,
      role: Role.ADMIN,
      subscriptionTier: 'pro',
    },
  });

  const memberUser = await prisma.user.create({
    data: {
      email: 'jordan@aiflow.dev',
      name: 'Jordan Smith',
      passwordHash,
      role: Role.MEMBER,
      subscriptionTier: 'free',
    },
  });

  console.log('✅ Users created');

  // Workflow 1: Lead Qualification
  const workflow1 = await prisma.workflow.create({
    data: {
      name: 'Customer Support Triaging',
      description: 'Automatically routes incoming support tickets to specialized agents using AI classification',
      status: WorkflowStatus.ACTIVE,
      tags: ['Support', 'NLP'],
      version: '1.2.4',
      ownerId: adminUser.id,
      steps: [
        { id: 'step_1', type: 'WEBHOOK', name: 'Inbound Ticket Webhook', order: 0 },
        { id: 'step_2', type: 'AI_DECISION', name: 'Classify Ticket Urgency', order: 1, aiConfig: { model: 'gpt-4-turbo', prompt: 'Classify this support ticket urgency as CRITICAL/HIGH/MEDIUM/LOW and suggest the best team to handle it.' } },
        { id: 'step_3', type: 'SEND_NOTIFICATION', name: 'Notify Agent', order: 2 },
        { id: 'step_4', type: 'UPDATE_DB', name: 'Update Ticket Status', order: 3 },
      ],
    },
  });

  await prisma.trigger.create({
    data: {
      type: TriggerType.WEBHOOK,
      config: { webhookSecret: 'whsec_test_support_triage' },
      webhookPath: '/api/webhooks/trigger/support-triage',
      workflowId: workflow1.id,
    },
  });

  await prisma.action.createMany({
    data: [
      { type: ActionType.AI_DECISION, name: 'Classify Ticket', order: 1, config: { model: 'gpt-4-turbo', temperature: 0.2 }, workflowId: workflow1.id },
      { type: ActionType.SEND_NOTIFICATION, name: 'Slack Alert', order: 2, config: { channel: '#support-urgent', template: 'New {urgency} ticket: {summary}' }, workflowId: workflow1.id },
      { type: ActionType.UPDATE_DB, name: 'Update Ticket', order: 3, config: { table: 'tickets', field: 'status', value: 'assigned' }, workflowId: workflow1.id },
    ],
  });

  // Workflow 2: Lead Enrichment
  const workflow2 = await prisma.workflow.create({
    data: {
      name: 'Marketing Lead Enrichment',
      description: 'Extracts LinkedIn data from new leads and updates CRM with enriched profiles',
      status: WorkflowStatus.ACTIVE,
      tags: ['Sales', 'CRM'],
      version: '2.0.1',
      ownerId: memberUser.id,
      steps: [
        { id: 'step_1', type: 'FORM', name: 'New Lead Form', order: 0 },
        { id: 'step_2', type: 'CALL_API', name: 'LinkedIn Enrichment', order: 1 },
        { id: 'step_3', type: 'AI_DECISION', name: 'Lead Scoring', order: 2 },
        { id: 'step_4', type: 'UPDATE_DB', name: 'Update CRM', order: 3 },
        { id: 'step_5', type: 'SEND_EMAIL', name: 'Welcome Email', order: 4 },
      ],
    },
  });

  await prisma.trigger.create({
    data: {
      type: TriggerType.FORM,
      config: { formId: 'lead_capture_form_v2', requiredFields: ['email', 'company', 'name'] },
      workflowId: workflow2.id,
    },
  });

  console.log('✅ Workflows created');

  // Create integrations
  const fakeEncryptedCreds = Buffer.from(JSON.stringify({ apiKey: 'sk-test-placeholder' })).toString('base64');
  await prisma.integration.createMany({
    data: [
      { serviceName: 'openai', displayName: 'OpenAI', encryptedCreds: fakeEncryptedCreds, isActive: true, lastSyncedAt: new Date(), ownerId: adminUser.id },
      { serviceName: 'slack', displayName: 'Slack', encryptedCreds: fakeEncryptedCreds, isActive: true, lastSyncedAt: new Date(Date.now() - 3600000), ownerId: adminUser.id },
      { serviceName: 'stripe', displayName: 'Stripe', encryptedCreds: fakeEncryptedCreds, isActive: false, ownerId: adminUser.id },
      { serviceName: 'anthropic', displayName: 'Anthropic', encryptedCreds: fakeEncryptedCreds, isActive: true, lastSyncedAt: new Date(Date.now() - 86400000), ownerId: adminUser.id },
    ],
  });

  console.log('✅ Integrations created');

  // Create 10 execution logs
  const executionStatuses = [
    ExecutionStatus.SUCCESS, ExecutionStatus.FAILED, ExecutionStatus.SUCCESS,
    ExecutionStatus.SUCCESS, ExecutionStatus.WARNING, ExecutionStatus.SUCCESS,
    ExecutionStatus.RUNNING, ExecutionStatus.SUCCESS, ExecutionStatus.SUCCESS, ExecutionStatus.FAILED,
  ];

  for (let i = 0; i < 10; i++) {
    const status = executionStatuses[i];
    const isSuccess = status === ExecutionStatus.SUCCESS;
    const wf = i % 2 === 0 ? workflow1 : workflow2;
    const startedAt = new Date(Date.now() - (i * 1800000));
    const durationMs = Math.floor(Math.random() * 5000) + 200;

    await prisma.executionLog.create({
      data: {
        workflowId: wf.id,
        status,
        startedAt,
        completedAt: status !== ExecutionStatus.RUNNING ? new Date(startedAt.getTime() + durationMs) : null,
        durationMs: status !== ExecutionStatus.RUNNING ? durationMs : null,
        inputData: { email: `user${i}@example.com`, name: `Test User ${i}`, tier: 'enterprise' },
        outputData: isSuccess ? { success: true, processedAt: startedAt.toISOString() } : null,
        stepTrace: [
          { stepId: 'step_1', stepName: 'Webhook Received', status: 'SUCCESS', durationMs: 12, output: { received: true } },
          { stepId: 'step_2', stepName: 'AI Classification', status: isSuccess ? 'SUCCESS' : 'FAILED', durationMs: isSuccess ? 1240 : 3000, output: isSuccess ? { classification: 'HOT', confidence: 0.94 } : null, error: isSuccess ? null : 'OpenAI rate limit exceeded' },
        ],
        errorMessage: status === ExecutionStatus.FAILED ? 'Step "AI Classification" failed: OpenAI rate limit exceeded' : null,
        triggeredBy: i % 3 === 0 ? 'cron' : 'webhook',
      },
    });
  }

  console.log('✅ Execution logs created');
  console.log('');
  console.log('🎉 Seed complete!');
  console.log('');
  console.log('Login credentials:');
  console.log('  Admin: alex@aiflow.dev / Password123!');
  console.log('  Member: jordan@aiflow.dev / Password123!');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
