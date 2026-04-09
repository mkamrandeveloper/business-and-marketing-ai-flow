'use client';
// src/app/workflows/[id]/page.tsx
import { useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';

interface Step { id: string; type: string; name: string; desc: string; iconBg: string; iconColor: string; hasAI?: boolean }

const STEPS: Step[] = [
  { id: 's1', type: 'validate', name: 'Validate Payload', desc: 'Check incoming JSON for required fields (email, name, tier)', iconBg: '#4f8ef720', iconColor: '#4f8ef7' },
  { id: 's2', type: 'db', name: 'Check User Status', desc: "Query 'users' table to ensure unique identity", iconBg: '#22c55e20', iconColor: '#22c55e' },
  { id: 's3', type: 'ai', name: 'Assign Account Manager', desc: 'AI Agent decides optimal manager based on customer profile & load', iconBg: 'var(--cyan-bg)', iconColor: 'var(--cyan)', hasAI: true },
  { id: 's4', type: 'email', name: 'Welcome Email', desc: 'Send personalized welcome sequence via SendGrid', iconBg: '#a78bfa20', iconColor: '#a78bfa' },
];

const STEP_ICONS: Record<string, string> = { validate: '<>', db: '⊙', ai: '◎', email: '✉' };

export default function WorkflowBuilderPage({ params }: { params: { id: string } }) {
  const [selectedStep, setSelectedStep] = useState<string>('s3');
  const [confThreshold, setConfThreshold] = useState(85);
  const [selectedModel, setSelectedModel] = useState('gpt4');
  const [wfName] = useState('Customer-Onboarding-Alpha');

  const selected = STEPS.find(s => s.id === selectedStep);

  return (
    <AppLayout title="Workflow Builder" user={{ name: 'Alex Rivera', role: 'Admin' }}>
      <div style={{ display: 'flex', height: 'calc(100vh - 104px)', overflow: 'hidden', flexDirection: 'column' }}>
        {/* Builder header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', background: 'var(--bg-2)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{wfName}</span>
              <span style={{ background: 'rgba(34,197,94,0.1)', color: 'var(--green)', border: '1px solid #22c55e30', borderRadius: 20, padding: '2px 8px', fontSize: 11, fontWeight: 500 }}>Active</span>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-3)' }}>Version 1.2.4 • Last saved 2m ago</div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button style={{ height: 34, display: 'inline-flex', alignItems: 'center', gap: 7, padding: '0 14px', borderRadius: 8, fontSize: 13, fontWeight: 500, background: 'var(--bg-3)', color: 'var(--text)', border: '1px solid var(--border-2)', cursor: 'pointer' }}>▶ Run Test</button>
            <div style={{ width: 1, height: 24, background: 'var(--border)' }} />
            <button style={{ height: 34, display: 'inline-flex', alignItems: 'center', gap: 7, padding: '0 14px', borderRadius: 8, fontSize: 13, fontWeight: 500, background: 'var(--bg-3)', color: 'var(--text)', border: '1px solid var(--border-2)', cursor: 'pointer' }}>💾 Save Draft</button>
            <button style={{ height: 34, display: 'inline-flex', alignItems: 'center', gap: 7, padding: '0 14px', borderRadius: 8, fontSize: 13, fontWeight: 500, background: 'var(--cyan)', color: '#000', border: 'none', cursor: 'pointer' }}>➤ Publish</button>
          </div>
        </div>

        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* Canvas */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '30px 40px', display: 'flex', flexDirection: 'column', alignItems: 'center', background: 'var(--bg)' }}>
            {/* Trigger */}
            <div style={{ background: 'var(--bg-3)', border: '1px solid var(--border-2)', borderRadius: 12, padding: '16px 20px', width: 280, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 40, height: 40, background: 'var(--cyan-bg)', border: '1px solid var(--cyan)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>⬆</div>
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-3)', letterSpacing: '0.8px', textTransform: 'uppercase' }}>Trigger</span>
              <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text)' }}>Inbound User Webhook</span>
            </div>

            {/* Steps */}
            {STEPS.map((step) => (
              <div key={step.id}>
                <div style={{ width: 2, height: 28, background: 'var(--border-2)', margin: '0 auto' }} />
                <div
                  onClick={() => setSelectedStep(step.id)}
                  style={{ width: 460, background: selectedStep === step.id ? 'rgba(0,212,200,0.04)' : 'var(--bg-2)', border: `1px solid ${selectedStep === step.id ? 'var(--cyan)' : 'var(--border)'}`, borderRadius: 10, display: 'flex', alignItems: 'center', gap: 12, padding: '13px 16px', cursor: 'pointer', transition: 'all 0.15s' }}
                >
                  <span style={{ color: 'var(--text-3)', fontSize: 14, cursor: 'grab' }}>⠿</span>
                  <div style={{ width: 32, height: 32, background: step.iconBg, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: step.iconColor, fontSize: 14, fontWeight: 600, flexShrink: 0 }}>{STEP_ICONS[step.type]}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      {step.name}
                      {step.hasAI && <span style={{ background: 'var(--cyan-bg)', color: 'var(--cyan)', border: '1px solid rgba(0,212,200,0.3)', borderRadius: 20, padding: '2px 6px', fontSize: 10, fontWeight: 500 }}>AI Logic</span>}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{step.desc}</div>
                  </div>
                </div>
              </div>
            ))}

            <div style={{ width: 2, height: 28, background: 'var(--border-2)', margin: '0 auto' }} />
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, marginTop: 4 }}>
              <button style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--bg-3)', border: '1.5px dashed var(--border-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-3)', fontSize: 20, transition: 'all 0.15s' }}>+</button>
              <span style={{ fontSize: 11, color: 'var(--text-3)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Add Step</span>
            </div>
          </div>

          {/* Config Panel */}
          <div style={{ width: 320, minWidth: 320, background: 'var(--bg-2)', borderLeft: '1px solid var(--border)', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 18px', borderBottom: '1px solid var(--border)' }}>
              <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>Step Configuration</span>
              {selected?.hasAI && <span style={{ background: 'var(--cyan-bg)', color: 'var(--cyan)', border: '1px solid rgba(0,212,200,0.3)', borderRadius: 20, padding: '3px 9px', fontSize: 11 }}>AI Logic</span>}
            </div>

            <div style={{ padding: 18, flex: 1 }}>
              {/* Basic Config */}
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', paddingBottom: 10, marginBottom: 12, borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between' }}>Basic Configuration <span>∧</span></div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 11.5, color: 'var(--text-3)', marginBottom: 5, fontWeight: 500 }}>Step Display Name</div>
                  <input defaultValue={selected?.name} style={{ width: '100%', height: 34, background: 'var(--bg-3)', border: '1px solid var(--border)', borderRadius: 7, padding: '0 10px', color: 'var(--text)', fontSize: 13, outline: 'none' }} />
                </div>
                <div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-3)', marginBottom: 5, fontWeight: 500 }}>Description (Optional)</div>
                  <textarea defaultValue={selected?.desc} style={{ width: '100%', minHeight: 68, background: 'var(--bg-3)', border: '1px solid var(--border)', borderRadius: 7, padding: '8px 10px', color: 'var(--text)', fontSize: 13, outline: 'none', resize: 'none', fontFamily: 'var(--font-sans)' }} />
                </div>
              </div>

              {selected?.hasAI && (
                <div style={{ marginBottom: 20 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--cyan)', paddingBottom: 10, marginBottom: 12, borderTop: '1px solid var(--cyan)', paddingTop: 10, display: 'flex', justifyContent: 'space-between' }}>AI Decision Engine <span>∧</span></div>
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ fontSize: 11.5, color: 'var(--text-3)', marginBottom: 8, fontWeight: 500 }}>Confidence Threshold</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <input type="range" min={0} max={100} value={confThreshold} onChange={e => setConfThreshold(Number(e.target.value))} style={{ flex: 1, accentColor: 'var(--cyan)' }} />
                      <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--cyan)', minWidth: 36, textAlign: 'right' }}>{confThreshold}%</span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 6 }}>If confidence is below this threshold, the flow will divert to the fallback action.</div>
                  </div>
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ fontSize: 11.5, color: 'var(--text-3)', marginBottom: 8, fontWeight: 500 }}>Model Provider</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      {[{ id: 'gpt4', label: '⚡ GPT-4 Turbo' }, { id: 'claude3', label: '○ Claude 3' }].map(m => (
                        <div key={m.id} onClick={() => setSelectedModel(m.id)} style={{ height: 34, background: selectedModel === m.id ? 'var(--cyan-bg)' : 'var(--bg-3)', border: `1px solid ${selectedModel === m.id ? 'var(--cyan)' : 'var(--border)'}`, borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, cursor: 'pointer', fontSize: 12.5, color: selectedModel === m.id ? 'var(--cyan)' : 'var(--text-2)' }}>{m.label}</div>
                      ))}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 12.5, color: 'var(--text-2)' }}>Explain Logic</span>
                    <div style={{ width: 32, height: 17, borderRadius: 9, background: 'var(--cyan)', position: 'relative', cursor: 'pointer' }}>
                      <div style={{ position: 'absolute', width: 12, height: 12, borderRadius: '50%', background: '#fff', top: 2.5, right: 3 }} />
                    </div>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-3)', marginBottom: 14 }}>Include AI reasoning in the execution logs for auditing.</div>
                  <div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-3)', marginBottom: 5, fontWeight: 500 }}>System Prompt</div>
                    <textarea defaultValue="Assign the customer based on [industry] and [revenue] variables. Prefer senior managers for Tier 1 enterprise users. Current capacity list: {{capacity_list}}" style={{ width: '100%', minHeight: 90, background: 'var(--bg-3)', border: '1px solid var(--border)', borderRadius: 7, padding: '8px 10px', color: 'var(--text)', fontSize: 13, outline: 'none', resize: 'none', fontFamily: 'var(--font-sans)' }} />
                  </div>
                </div>
              )}

              {/* Contextual Mapping */}
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)', paddingTop: 10, paddingBottom: 10, marginBottom: 12, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between' }}>Contextual Mapping <span>∧</span></div>
                <div style={{ fontSize: 11.5, color: 'var(--text-3)', marginBottom: 5 }}>Expected JSON Payload</div>
                <textarea defaultValue={`{\n  "manager_id": "string",\n  "priority": "integer",\n  "reasoning": "text",\n  "estimated_onboarding": "date"\n}`} style={{ width: '100%', minHeight: 90, background: '#0a0c11', border: '1px solid var(--border)', borderRadius: 7, padding: 10, color: '#a8d8a8', fontFamily: 'var(--font-mono)', fontSize: 11.5, outline: 'none', resize: 'none' }} />
                <div style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 7, padding: '10px 12px', fontSize: 12, color: 'var(--amber)', display: 'flex', alignItems: 'flex-start', gap: 8, marginTop: 14 }}>
                  <span style={{ flexShrink: 0 }}>ⓘ</span>
                  Validation: 1 mapping key missing in the next step 'Welcome Email'.
                </div>
              </div>
            </div>

            {/* Config Footer */}
            <div style={{ padding: '14px 18px', borderTop: '1px solid var(--border)', display: 'flex', gap: 10 }}>
              <button style={{ flex: 1, height: 28, background: 'var(--bg-3)', border: '1px solid var(--border-2)', borderRadius: 6, color: 'var(--text-2)', fontSize: 12, cursor: 'pointer' }}>View Logic Guide</button>
              <button style={{ flex: 1, height: 28, background: 'var(--bg-3)', border: '1px solid var(--border-2)', borderRadius: 6, color: 'var(--text-2)', fontSize: 12, cursor: 'pointer' }}>Discard Changes</button>
              <button style={{ flex: 1, height: 28, background: 'var(--cyan)', border: 'none', borderRadius: 6, color: '#000', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Apply Changes</button>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
