'use client';
// src/app/workflows/page.tsx
import { useEffect, useState } from 'react';
import Link from 'next/link';
import AppLayout from '@/components/layout/AppLayout';

interface Workflow { id: string; name: string; description?: string; status: string; tags: string[]; owner: { name: string }; updatedAt: string; _count?: { executions: number } }

const MOCK_WORKFLOWS: Workflow[] = [
  { id: '1', name: 'Customer Support Triaging', description: 'Automatically routes incoming support tickets to specialized agents', status: 'ACTIVE', tags: ['Support', 'NLP'], owner: { name: 'Alex Rivera' }, updatedAt: new Date(Date.now() - 120000).toISOString() },
  { id: '2', name: 'Marketing Lead Enrichment', description: 'Extracts LinkedIn data from new leads and updates the CRM with enriched profiles', status: 'ACTIVE', tags: ['Sales', 'CRM'], owner: { name: 'Jordan Smith' }, updatedAt: new Date(Date.now() - 2700000).toISOString() },
  { id: '3', name: 'Invoice Processing Pipeline', description: 'Uses OCR to extract data from uploaded PDFs and verifies against purchase orders', status: 'ERROR', tags: ['Finance', 'OCR'], owner: { name: 'Sarah Chen' }, updatedAt: new Date(Date.now() - 7200000).toISOString() },
  { id: '4', name: 'Weekly Analytics Report', description: 'Generates a PDF summary of platform usage and emails it to stakeholders', status: 'INACTIVE', tags: ['Reporting'], owner: { name: 'Alex Rivera' }, updatedAt: new Date(Date.now() - 259200000).toISOString() },
  { id: '5', name: 'Social Media Sentiment Monitor', description: 'Monitors brand mentions across Twitter and Reddit, alerts on negative sentiment spikes', status: 'ACTIVE', tags: ['Social', 'AI'], owner: { name: 'Taylor Wong' }, updatedAt: new Date().toISOString() },
];

const OWNER_COLORS: Record<string, string> = { 'Alex Rivera': 'var(--cyan-2)', 'Jordan Smith': '#4f8ef7', 'Sarah Chen': '#ff3b6b', 'Taylor Wong': '#f59e0b' };
const STATUS_BADGE: Record<string, { bg: string; color: string; border: string; label: string }> = {
  ACTIVE: { bg: 'rgba(34,197,94,0.1)', color: '#22c55e', border: '#22c55e30', label: '⊙ Enabled' },
  INACTIVE: { bg: 'rgba(255,255,255,0.04)', color: '#555a6a', border: 'rgba(255,255,255,0.12)', label: '⊙ Disabled' },
  ERROR: { bg: 'rgba(255,59,107,0.1)', color: '#ff3b6b', border: '#ff3b6b30', label: '⊙ Error' },
  DRAFT: { bg: 'rgba(245,158,11,0.1)', color: '#f59e0b', border: '#f59e0b30', label: '⊙ Draft' },
};

export default function WorkflowsPage() {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [search, setSearch] = useState('');
  const [toggles, setToggles] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch('/api/workflows')
      .then(r => r.json())
      .then(r => { if (r.success) setWorkflows(r.data.workflows); })
      .catch(() => setWorkflows(MOCK_WORKFLOWS));
  }, []);

  const filtered = workflows.filter(w => w.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <AppLayout title="Workflows" user={{ name: 'Alex Rivera', role: 'Admin' }}>
      <div style={{ padding: 24 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.5px', color: 'var(--text)' }}>Workflows</h1>
              <span style={{ background: 'rgba(0,212,200,0.08)', color: 'var(--cyan)', border: '1px solid rgba(0,212,200,0.3)', borderRadius: 20, padding: '4px 10px', fontSize: 12 }}>{workflows.length} total</span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-3)', marginTop: 3 }}>Manage and monitor your autonomous AI-driven business processes.</p>
          </div>
          <Link href="/workflows/new" style={{ height: 34, display: 'inline-flex', alignItems: 'center', gap: 7, padding: '0 14px', borderRadius: 8, fontSize: 13, fontWeight: 500, background: 'var(--cyan)', color: '#000', textDecoration: 'none' }}>
            + Create New Workflow
          </Link>
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <div style={{ flex: 1, height: 38, background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 8, padding: '0 14px' }}>
            <span style={{ color: 'var(--text-3)', fontSize: 13 }}>🔍</span>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by workflow name or description..." style={{ background: 'none', border: 'none', outline: 'none', color: 'var(--text-2)', fontSize: 13, flex: 1 }} />
          </div>
          {['Status: All', 'Tags', 'Sorted: Recent'].map(f => (
            <button key={f} style={{ height: 38, padding: '0 14px', background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-2)', fontSize: 12.5, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>{f} ▾</button>
          ))}
        </div>

        {/* Table */}
        <div style={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '24px 1fr 180px 180px 160px 100px', gap: 16, padding: '12px 20px', borderBottom: '1px solid var(--border)' }}>
            {['', 'WORKFLOW INFO', 'CATEGORIES', 'EXECUTION METRICS', 'OWNER', 'SETTINGS'].map(h => (
              <span key={h} style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-3)', letterSpacing: '0.6px', textTransform: 'uppercase' }}>{h}</span>
            ))}
          </div>

          {filtered.map(wf => {
            const badge = STATUS_BADGE[wf.status] ?? STATUS_BADGE.DRAFT;
            const isOn = toggles[wf.id] !== undefined ? toggles[wf.id] : wf.status === 'ACTIVE';
            const initials = wf.owner.name.split(' ').map(n => n[0]).join('');
            const ownerColor = OWNER_COLORS[wf.owner.name] ?? 'var(--cyan-2)';
            const lastRun = new Date(wf.updatedAt);
            const diff = Date.now() - lastRun.getTime();
            const ago = diff < 60000 ? 'Just now' : diff < 3600000 ? `${Math.floor(diff/60000)} mins ago` : diff < 86400000 ? `${Math.floor(diff/3600000)} hours ago` : `${Math.floor(diff/86400000)} days ago`;

            return (
              <div key={wf.id} style={{ display: 'grid', gridTemplateColumns: '24px 1fr 180px 180px 160px 100px', gap: 16, alignItems: 'center', padding: '14px 20px', borderBottom: '1px solid var(--border)' }}>
                <div style={{ width: 16, height: 16, border: '1px solid rgba(255,255,255,0.2)', borderRadius: 4 }} />
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <Link href={`/workflows/${wf.id}`} style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text)', textDecoration: 'none' }}>{wf.name}</Link>
                    <span style={{ background: badge.bg, color: badge.color, border: `1px solid ${badge.border}`, borderRadius: 20, padding: '2px 8px', fontSize: 10.5, fontWeight: 500 }}>{badge.label}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 360 }}>{wf.description}</div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {wf.tags.map(t => <span key={t} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', borderRadius: 4, padding: '2px 8px', fontSize: 11, color: 'var(--text-2)' }}>{t}</span>)}
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-3)' }}>⊙ Last Run</div>
                  <div style={{ fontSize: 12.5, color: 'var(--text)', fontWeight: 600, marginTop: 2 }}>{ago}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 26, height: 26, borderRadius: '50%', background: ownerColor, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: '#000' }}>{initials}</div>
                  <span style={{ fontSize: 12.5, color: 'var(--text-2)' }}>{wf.owner.name}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end' }}>
                  <div onClick={() => setToggles(p => ({ ...p, [wf.id]: !isOn }))} style={{ width: 38, height: 20, borderRadius: 10, cursor: 'pointer', position: 'relative', background: isOn ? 'var(--cyan)' : 'var(--bg-3)', border: isOn ? 'none' : '1px solid rgba(255,255,255,0.2)', transition: 'background 0.2s', flexShrink: 0 }}>
                    <div style={{ position: 'absolute', width: 14, height: 14, borderRadius: '50%', background: '#fff', top: 3, left: isOn ? 21 : 3, transition: 'left 0.2s' }} />
                  </div>
                  <button style={{ width: 28, height: 28, borderRadius: 6, background: 'transparent', border: 'none', color: 'var(--text-3)', cursor: 'pointer', fontSize: 18 }}>⋮</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}
