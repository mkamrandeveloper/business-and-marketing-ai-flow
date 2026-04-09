// src/lib/engine/handlers/send-email.ts
import nodemailer from 'nodemailer';
import type { StepResult } from '@/types/workflow';
import type { ExecutionContext } from '../executor';

export async function handleSendEmail(
  config: Record<string, unknown>,
  _context: ExecutionContext
): Promise<StepResult> {
  const { to, subject, html, text, from } = config as {
    to: string; subject: string; html?: string; text?: string; from?: string;
  };

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: from || process.env.SMTP_FROM || 'noreply@aiflow.dev',
    to,
    subject,
    html,
    text,
  });

  return {
    status: 'SUCCESS',
    output: { sent: true, to, subject, timestamp: new Date().toISOString() },
  };
}
