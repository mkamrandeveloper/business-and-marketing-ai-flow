# AIFlow — AI Business Workflow Automation System
## Complete Deployment Guide

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│  Vercel (Frontend + API Routes)                                  │
│  Next.js 14 App Router — Dashboard, Workflows, Logs, Settings   │
└──────────────────────┬──────────────────────────────────────────┘
                       │ Prisma ORM
┌──────────────────────▼──────────────────────────────────────────┐
│  Neon / Supabase (PostgreSQL)                                    │
│  Users, Workflows, Triggers, Actions, ExecutionLogs, Integrations│
└──────────────────────────────────────────────────────────────────┘
                       │ BullMQ
┌──────────────────────▼──────────────────────────────────────────┐
│  Railway / Render (Worker Service)                               │
│  BullMQ Workers — Workflow Execution, Email, Webhooks            │
└──────────────────────┬──────────────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────────────┐
│  Upstash Redis (Job Queue + Cache)                               │
└──────────────────────────────────────────────────────────────────┘
```

---

## Quick Start (Local Development)

```bash
# 1. Clone and install
git clone https://github.com/your-org/aiflow.git
cd aiflow
npm install

# 2. Setup environment
cp .env.example .env
# Edit .env with your values

# 3. Generate encryption key
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Copy output → ENCRYPTION_KEY in .env

# 4. Setup database
npx prisma generate
npx prisma db push
npm run db:seed

# 5. Start development servers
npm run dev           # Next.js on :3000
npm run worker        # BullMQ worker (separate terminal)
```

**Default login:** `alex@aiflow.dev` / `Password123!`

---

## Step 1: Database — Neon (Recommended)

1. Create account at **neon.tech**
2. New project → Select region closest to users
3. Copy connection string from Dashboard
4. Add to environment:
   ```
   DATABASE_URL="postgresql://user:password@ep-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require"
   ```
5. Run migrations:
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```

**Alternative: Supabase**
1. Create project at **supabase.com**
2. Settings → Database → Connection String → URI mode
3. Same migration steps apply

---

## Step 2: Redis — Upstash

1. Create account at **upstash.com**
2. New Database → Select Redis → Choose region
3. Copy **REST URL** → not needed; copy **Redis URL** from Connect tab
4. Add to environment:
   ```
   REDIS_URL="rediss://default:PASSWORD@ENDPOINT.upstash.io:PORT"
   ```

---

## Step 3: Frontend — Vercel

1. Push code to GitHub
2. Import project at **vercel.com/new**
3. Framework Preset: **Next.js**
4. Add all environment variables from `.env.example`:
   - Go to Project Settings → Environment Variables
   - Add each variable for Production, Preview, Development
5. Deploy → Vercel auto-builds on every push to `main`

**Vercel CLI deploy:**
```bash
npm i -g vercel
vercel --prod
```

**Required Vercel env vars:**
```
DATABASE_URL
JWT_SECRET
ENCRYPTION_KEY
OPENAI_API_KEY
REDIS_URL
SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS / SMTP_FROM
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
```

---

## Step 4: Worker — Railway

The BullMQ worker must run as a separate long-lived process (not serverless).

1. Create account at **railway.app**
2. New Project → Deploy from GitHub repo
3. Add service → set **Start Command**:
   ```
   npx ts-node --project tsconfig.worker.json workers/index.ts
   ```
4. Add all same environment variables as Vercel
5. Railway auto-restarts on crash

**Alternative: Render**
1. New Web Service → Connect repo
2. Environment: **Node**
3. Build Command: `npm install && npx prisma generate`
4. Start Command: `npx ts-node workers/index.ts`
5. Add environment variables

---

## Step 5: Webhook Configuration

Workflows with webhook triggers get a unique URL:
```
POST https://your-app.vercel.app/api/webhooks/trigger/{path}
```

To secure webhooks, set `webhookSecret` in trigger config. Callers must include:
```
X-AIFlow-Signature: sha256=<HMAC-SHA256(payload, secret)>
```

**Example curl trigger:**
```bash
curl -X POST https://your-app.vercel.app/api/webhooks/trigger/support-triage \
  -H "Content-Type: application/json" \
  -H "X-AIFlow-Signature: sha256=$(echo -n '{"email":"user@example.com"}' | openssl dgst -sha256 -hmac 'whsec_test_support_triage' | awk '{print $2}')" \
  -d '{"email":"user@example.com","subject":"Help needed","priority":"high"}'
```

---

## API Reference (curl examples)

### Auth
```bash
# Login
curl -X POST https://your-app/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alex@aiflow.dev","password":"Password123!"}'

# Logout
curl -X POST https://your-app/api/auth/logout \
  -H "Cookie: aiflow_session=..."
```

### Workflows
```bash
# List workflows
curl https://your-app/api/workflows \
  -H "Cookie: aiflow_session=..."

# Create workflow
curl -X POST https://your-app/api/workflows \
  -H "Content-Type: application/json" \
  -H "Cookie: aiflow_session=..." \
  -d '{"name":"My Workflow","description":"Test","tags":["Sales"],"steps":[]}'

# Execute workflow manually
curl -X POST https://your-app/api/workflows/WORKFLOW_ID/execute \
  -H "Content-Type: application/json" \
  -H "Cookie: aiflow_session=..." \
  -d '{"inputData":{"email":"lead@company.com","company":"BigCorp"}}'

# Update workflow
curl -X PUT https://your-app/api/workflows/WORKFLOW_ID \
  -H "Content-Type: application/json" \
  -H "Cookie: aiflow_session=..." \
  -d '{"status":"ACTIVE"}'

# Delete workflow
curl -X DELETE https://your-app/api/workflows/WORKFLOW_ID \
  -H "Cookie: aiflow_session=..."
```

### Executions
```bash
# Get execution logs (last 24h)
curl "https://your-app/api/executions?range=24h" \
  -H "Cookie: aiflow_session=..."

# Filter by workflow
curl "https://your-app/api/executions?workflowId=WORKFLOW_ID&status=FAILED" \
  -H "Cookie: aiflow_session=..."
```

### AI
```bash
# Classify a lead
curl -X POST https://your-app/api/ai/classify \
  -H "Content-Type: application/json" \
  -H "Cookie: aiflow_session=..." \
  -d '{"leadData":{"email":"cto@bigcorp.com","revenue":"$50M","intent":"purchase"}}'
```

### Integrations
```bash
# List integrations
curl https://your-app/api/integrations \
  -H "Cookie: aiflow_session=..."

# Create integration
curl -X POST https://your-app/api/integrations \
  -H "Content-Type: application/json" \
  -H "Cookie: aiflow_session=..." \
  -d '{"serviceName":"slack","displayName":"Slack","credentials":{"botToken":"xoxb-...","signingSecret":"..."}}'
```

### Dashboard
```bash
# Get dashboard stats
curl https://your-app/api/dashboard/stats \
  -H "Cookie: aiflow_session=..."
```

---

## Running Tests

```bash
# All tests
npm test

# Unit tests only
npm run test:unit

# Integration tests only
npm run test:integration

# With coverage
npm test -- --coverage

# Watch mode
npm run test:watch
```

---

## Adding a New Action Type

1. Create handler file in `src/lib/engine/handlers/`:
   ```typescript
   // src/lib/engine/handlers/my-new-action.ts
   import type { StepResult } from '@/types/workflow';
   import type { ExecutionContext } from '../executor';

   export async function handleMyNewAction(
     config: Record<string, unknown>,
     context: ExecutionContext
   ): Promise<StepResult> {
     // Your logic here
     return { status: 'SUCCESS', output: { done: true } };
   }
   ```

2. Register in `src/lib/engine/executor.ts`:
   ```typescript
   import { handleMyNewAction } from './handlers/my-new-action';

   const actionHandlers = {
     // ... existing handlers
     MY_NEW_ACTION: handleMyNewAction,  // ← add this line only
   };
   ```

3. Add the type to `src/types/workflow.ts`:
   ```typescript
   export type ActionType = ... | 'MY_NEW_ACTION';
   ```

**No other files need to change.** The engine automatically picks it up.

---

## Security Checklist

- [ ] `JWT_SECRET` is at least 32 chars, randomly generated
- [ ] `ENCRYPTION_KEY` is exactly 64 hex chars, randomly generated  
- [ ] `DATABASE_URL` uses SSL (`?sslmode=require`)
- [ ] `OPENAI_API_KEY` has usage limits set in OpenAI dashboard
- [ ] Webhook secrets configured for all production triggers
- [ ] `NODE_ENV=production` in all production environments
- [ ] SMTP credentials are app-specific passwords, not your login password
- [ ] Redis is password-protected in production (Upstash handles this)
- [ ] Admin accounts use strong passwords

---

## Project Structure

```
aiflow/
├── prisma/
│   ├── schema.prisma        # Database models
│   └── seed.ts              # Seed script
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/        # Login, register, logout
│   │   │   ├── workflows/   # CRUD + execute
│   │   │   ├── executions/  # Logs
│   │   │   ├── integrations/# Integration mgmt
│   │   │   ├── ai/          # Classify, generate
│   │   │   ├── dashboard/   # Stats
│   │   │   └── webhooks/    # Inbound triggers
│   │   ├── dashboard/       # Dashboard page
│   │   ├── workflows/       # Workflows list + builder
│   │   ├── logs/            # Execution logs
│   │   ├── settings/        # Settings page
│   │   └── login/           # Auth page
│   ├── components/
│   │   └── layout/          # Sidebar, Topbar, AppLayout
│   ├── lib/
│   │   ├── ai.ts            # Provider-agnostic AI layer
│   │   ├── auth.ts          # JWT auth utilities
│   │   ├── crypto.ts        # AES-256-GCM encryption
│   │   ├── prisma.ts        # Prisma singleton
│   │   ├── queue.ts         # BullMQ setup
│   │   └── engine/
│   │       ├── executor.ts  # Core workflow engine
│   │       └── handlers/    # Action handlers (extensible)
│   └── types/
│       └── workflow.ts      # TypeScript types
├── workers/
│   ├── workflow.worker.ts   # BullMQ worker
│   └── index.ts             # Worker entry point
├── tests/
│   ├── unit/                # Unit tests
│   ├── integration/         # Integration tests
│   └── setup.ts             # Test environment
├── .env.example             # Environment template
├── next.config.js
├── tailwind.config.js
└── tsconfig.json
```
