// tests/setup.ts
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/aiflow_test';
process.env.OPENAI_API_KEY = 'sk-test-key';
process.env.JWT_SECRET = 'test-jwt-secret-min-32-chars-long!!';
process.env.ENCRYPTION_KEY = 'a'.repeat(64);
process.env.REDIS_URL = 'redis://localhost:6379';
process.env.SMTP_HOST = 'smtp.test.com';
process.env.SMTP_PORT = '587';
process.env.SMTP_USER = 'test@test.com';
process.env.SMTP_PASS = 'testpass';
